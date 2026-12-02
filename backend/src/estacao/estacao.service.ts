import { Injectable } from '@nestjs/common';
import { erro } from '../common/erro';
import { proximoStatus } from '../domain/regras';
import { ComandaService } from '../comanda/comanda.service';
import { EventosService } from '../eventos/eventos.service';
import { PrismaService } from '../prisma/prisma.service';

export const ESTACOES = { cozinha: 'COZINHA', bar: 'BAR' } as const;
export type NomeEstacao = keyof typeof ESTACOES;

@Injectable()
export class EstacaoService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly eventos: EventosService,
    private readonly comandas: ComandaService,
  ) {}

  /** Comanda totalmente paga: nada mais pode ser cancelado ou alterado. */
  private async exigirAberta(comandaId: string) {
    const conta = await this.comandas.conta(comandaId);
    if (conta.pagamentos.length > 0 && conta.saldoCents === 0) throw erro(409, 'COMANDA_PAGA', 'Esta comanda já foi paga e não pode mais ser alterada.');
  }

  private estacao(nome: string) {
    const e = ESTACOES[nome as NomeEstacao];
    if (!e) throw erro(404, 'ESTACAO_INVALIDA', 'Tela inexistente.');
    return e;
  }

  async listar(nome: string) {
    const estacao = this.estacao(nome);
    const incluir = { itens: true, comanda: true, pedido: true };
    const abertos = await this.prisma.ticket.findMany({
      where: { estacao, status: { in: ['NOVO', 'CONFIRMADO'] } },
      orderBy: { criadoEm: 'asc' },
      include: incluir,
    });
    const saiu = await this.prisma.ticket.findMany({ where: { estacao, status: 'SAIU' }, orderBy: { saiuEm: 'desc' }, take: 10, include: incluir });
    const cancelados = await this.prisma.ticket.findMany({ where: { estacao, status: 'CANCELADO' }, orderBy: { canceladoEm: 'desc' }, take: 10, include: incluir });
    const fmt = (t: (typeof abertos)[number]) => ({
      id: t.id,
      status: t.status,
      mesa: t.comanda.mesa,
      cliente: t.comanda.clienteNome,
      pedidoNumero: t.pedido.numero,
      criadoEm: t.criadoEm,
      confirmadoEm: t.confirmadoEm,
      saiuEm: t.saiuEm,
      canceladoEm: t.canceladoEm,
      itens: t.itens.map((i) => ({ id: i.id, nome: i.nome, qtd: i.qtd, cancelada: t.status === 'CANCELADO' ? i.qtd : i.qtdCancelada, incluso: i.incluso })),
    });
    return {
      novos: abertos.filter((t) => t.status === 'NOVO').map(fmt),
      confirmados: abertos.filter((t) => t.status === 'CONFIRMADO').map(fmt),
      sairam: saiu.map(fmt),
      cancelados: cancelados.map(fmt),
    };
  }

  async avancar(ticketId: string, acao: 'confirmar' | 'saiu') {
    const ticket = await this.prisma.ticket.findUnique({ where: { id: ticketId }, include: { comanda: true } });
    if (!ticket) throw erro(404, 'TICKET_INEXISTENTE', 'Pedido não encontrado.');
    const novo = proximoStatus(ticket.status, acao);
    if (!novo) throw erro(409, 'STATUS_INVALIDO', 'Esse pedido já mudou de etapa. Atualize a tela.');

    // troca condicional: duas telas tocando juntas não pulam etapa
    const agora = new Date();
    const r = await this.prisma.ticket.updateMany({
      where: { id: ticketId, status: ticket.status },
      data: novo === 'CONFIRMADO' ? { status: novo, confirmadoEm: agora } : { status: novo, saiuEm: agora },
    });
    if (r.count === 0) throw erro(409, 'STATUS_INVALIDO', 'Esse pedido já mudou de etapa. Atualize a tela.');

    await this.eventos.registrar({
      tipo: novo === 'CONFIRMADO' ? 'pedido_confirmado' : 'pedido_saiu',
      comandaId: ticket.comandaId,
      mesa: ticket.comanda.mesa,
      pedidoId: ticket.pedidoId,
      ticketId,
      tela: ticket.estacao === 'BAR' ? 'bar' : 'cozinha',
    });
    return { id: ticketId, status: novo };
  }

  /** Cancelamento feito pela equipe (cozinha/bar). Vale em qualquer etapa, inclusive depois de "saiu" (regra provisória da demo). */
  async cancelar(ticketId: string) {
    const ticket = await this.prisma.ticket.findUnique({ where: { id: ticketId }, include: { comanda: true } });
    if (!ticket) throw erro(404, 'TICKET_INEXISTENTE', 'Pedido não encontrado.');
    if (ticket.status === 'CANCELADO') throw erro(409, 'STATUS_INVALIDO', 'Esse pedido já foi cancelado. Atualize a tela.');
    await this.exigirAberta(ticket.comandaId);
    const r = await this.prisma.ticket.updateMany({
      where: { id: ticketId, status: { not: 'CANCELADO' } },
      data: { status: 'CANCELADO', canceladoEm: new Date() },
    });
    if (r.count === 0) throw erro(409, 'STATUS_INVALIDO', 'Esse pedido já foi cancelado. Atualize a tela.');
    await this.eventos.registrar({
      tipo: 'pedido_cancelado',
      comandaId: ticket.comandaId,
      mesa: ticket.comanda.mesa,
      pedidoId: ticket.pedidoId,
      ticketId,
      tela: ticket.estacao === 'BAR' ? 'bar' : 'cozinha',
      dados: { statusAnterior: ticket.status },
    });
    return { id: ticketId, status: 'CANCELADO' as const };
  }

  /** Cancela uma quantidade de um item do pedido (ex.: 2 de 5 Budweisers). Se tudo foi cancelado, o ticket vira CANCELADO. */
  async cancelarItem(pedidoItemId: string, qtd: number) {
    const q = Math.floor(Number(qtd));
    if (!Number.isFinite(q) || q < 1) throw erro(400, 'QTD_INVALIDA', 'Informe quantas unidades cancelar.');
    const it = await this.prisma.pedidoItem.findUnique({ where: { id: pedidoItemId }, include: { ticket: true } });
    if (it) await this.exigirAberta(it.ticket.comandaId);
    return this.prisma.$transaction(async (tx) => {
      const item = await tx.pedidoItem.findUnique({ where: { id: pedidoItemId }, include: { ticket: { include: { comanda: true } } } });
      if (!item) throw erro(404, 'ITEM_INEXISTENTE', 'Item não encontrado.');
      if (item.ticket.status === 'CANCELADO') throw erro(409, 'STATUS_INVALIDO', 'Esse pedido já foi cancelado. Atualize a tela.');
      const restante = item.qtd - item.qtdCancelada;
      if (q > restante) throw erro(409, 'QTD_INVALIDA', `Só restam ${restante} unidade(s) desse item.`);
      await tx.pedidoItem.update({ where: { id: item.id }, data: { qtdCancelada: { increment: q } } });
      const todos = await tx.pedidoItem.findMany({ where: { ticketId: item.ticketId } });
      const tudo = todos.every((i) => i.qtdCancelada + (i.id === item.id ? q : 0) >= i.qtd);
      if (tudo) await tx.ticket.update({ where: { id: item.ticketId }, data: { status: 'CANCELADO', canceladoEm: new Date() } });
      await this.eventos.registrar({
        tipo: 'pedido_item_cancelado',
        comandaId: item.ticket.comandaId,
        mesa: item.ticket.comanda.mesa,
        pedidoId: item.pedidoId,
        ticketId: item.ticketId,
        tela: item.ticket.estacao === 'BAR' ? 'bar' : 'cozinha',
        dados: { nome: item.nome, qtd: q, ticketCancelado: tudo },
      }, tx);
      return { ok: true, ticketCancelado: tudo };
    });
  }
}
