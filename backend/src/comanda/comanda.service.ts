import { Injectable } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { Prisma } from '../generated/prisma/client';
import { erro } from '../common/erro';
import { ITENS_POR_PESSOA_NA_LEVA, BLOQUEIO_MINUTOS, MAX_TENTATIVAS, calcularConta, limiteDaLeva, statusGeral, validarPedido, type ItemCatalogo, type ItemSolicitado } from '../domain/regras';
import { EventosService } from '../eventos/eventos.service';
import { PrismaService } from '../prisma/prisma.service';
import menu from '../demo/menu.json';

type Tx = Prisma.TransactionClient;

// Fotos e ordem/imagem das categorias vêm do cardápio do site (menu.json), sem passar pelo banco.
const FOTOS = new Map((menu.itens as { id: string; foto?: string }[]).filter((i) => i.foto).map((i) => [i.id, i.foto as string]));
const CATEGORIAS = menu.categorias as { nome: string; ordem: number; imagem: string }[];
const RODIZIO_IMAGEM = menu.rodizioImagem;

// Número da comanda impressa/escaneada (fictício na demonstração; no produto vem do cadastro da comanda).
const NUMERO_COMANDA_DEMO = 173;

@Injectable()
export class ComandaService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly eventos: EventosService,
  ) {}

  /** Rodízio de cada pessoa da comanda (null = não consome rodízio). Comandas antigas sem a lista usam o perfil único. */
  async pessoasDaComanda(db: Tx | PrismaService, comandaId: string) {
    const lista = await db.comandaPessoa.findMany({ where: { comandaId }, orderBy: { ordem: 'asc' }, include: { perfil: true } });
    if (lista.length > 0) return lista.map((p) => ({ perfilId: p.perfilId, perfil: p.perfil }));
    const c = await db.comanda.findUniqueOrThrow({ where: { id: comandaId }, include: { perfil: true } });
    return Array.from({ length: Math.max(1, c.pessoas) }, () => ({ perfilId: c.perfilId, perfil: c.perfil }));
  }

  /** QR escaneado: só confirma que o QR existe e registra o evento. Não revela dados da comanda. */
  async abrirQr(qrToken: string) {
    const comanda = await this.prisma.comanda.findUnique({ where: { qrToken } });
    if (!comanda) throw erro(404, 'QR_INVALIDO', 'Esse QR não é de uma comanda válida.');
    await this.eventos.registrar({ tipo: 'qr_escaneado', comandaId: comanda.id, mesa: comanda.mesa, tela: 'cliente' });
    return this.situacaoBloqueio(comanda);
  }

  private situacaoBloqueio(c: { tentativasErradas: number; bloqueadaAte: Date | null }) {
    const agora = Date.now();
    const bloqueada = !!c.bloqueadaAte && c.bloqueadaAte.getTime() > agora;
    return {
      bloqueada,
      bloqueadaAte: bloqueada ? c.bloqueadaAte!.toISOString() : null,
      tentativasRestantes: Math.max(0, MAX_TENTATIVAS - c.tentativasErradas),
    };
  }

  async validar(qrToken: string, digitos: string) {
    const comanda = await this.prisma.comanda.findUnique({ where: { qrToken } });
    if (!comanda) throw erro(404, 'QR_INVALIDO', 'Esse QR não é de uma comanda válida.');
    const base = { comandaId: comanda.id, mesa: comanda.mesa, tela: 'cliente' as const };

    const sit = this.situacaoBloqueio(comanda);
    if (sit.bloqueada) {
      throw erro(423, 'BLOQUEADA', 'Comanda bloqueada por tentativas erradas. Chame o atendente.');
    }
    if (typeof digitos !== 'string' || !/^\d{4}$/.test(digitos)) {
      throw erro(400, 'DIGITOS_INVALIDOS', 'Digite os 4 últimos dígitos do telefone.');
    }

    if (digitos !== comanda.telefoneFinal) {
      const tentativas = comanda.tentativasErradas + 1;
      const bloquear = tentativas >= MAX_TENTATIVAS;
      await this.prisma.comanda.update({
        where: { id: comanda.id },
        data: { tentativasErradas: tentativas, bloqueadaAte: bloquear ? new Date(Date.now() + BLOQUEIO_MINUTOS * 60_000) : null },
      });
      await this.eventos.registrar({ ...base, tipo: bloquear ? 'comanda_bloqueada' : 'validacao_erro', dados: { tentativa: tentativas } });
      if (bloquear) throw erro(423, 'BLOQUEADA', 'Comanda bloqueada por tentativas erradas. Chame o atendente.');
      throw erro(401, 'DIGITOS_ERRADOS', `Número incorreto. Restam ${MAX_TENTATIVAS - tentativas} tentativas.`);
    }

    await this.prisma.comanda.update({ where: { id: comanda.id }, data: { tentativasErradas: 0, bloqueadaAte: null } });
    const token = randomBytes(24).toString('hex');
    await this.prisma.sessao.create({ data: { token, comandaId: comanda.id } });
    await this.eventos.registrar({ ...base, tipo: 'validacao_ok' });
    return { sessao: token };
  }

  async cardapio(comandaId: string) {
    const pessoas = await this.pessoasDaComanda(this.prisma, comandaId);
    const rodizios = pessoas.filter((p) => p.perfil).map((p) => p.perfil!);
    const ids = rodizios.map((r) => r.id);
    const itens = await this.prisma.item.findMany({ orderBy: [{ ordemCategoria: 'asc' }, { ordem: 'asc' }] });

    const base = (i: (typeof itens)[number]) => ({ nome: i.nome, descricao: i.descricao, categoria: i.categoria, precoCents: i.precoCents, foto: FOTOS.get(i.id) ?? null });
    // Itens avulsos das categorias: sempre cobrados pelo preço (item sem preço só existe dentro do rodízio).
    const avulsos = itens
      .filter((i) => i.precoCents !== null)
      .map((i) => ({ id: i.id, ...base(i), incluso: false, maxPorPessoaRodizio: null as number | null }));
    // Itens da aba do rodízio: outro item, com id próprio ("r:<id>"), sem custo extra e com vaga na leva.
    const doRodizio = itens
      .filter((i) => ids.some((p) => i.perfisIncluso.includes(p)))
      .map((i) => ({ id: `r:${i.id}`, ...base(i), incluso: true, maxPorPessoaRodizio: i.maxPorPessoaRodizio }));

    const categoriasDe = (lista: typeof avulsos) => CATEGORIAS.map((c) => ({
      nome: c.nome,
      imagem: c.imagem,
      itens: lista.filter((i) => i.categoria === c.nome),
    })).filter((c) => c.itens.length > 0);
    const categorias = categoriasDe(avulsos);

    // Aba do rodízio: só o que está incluso no perfil deste cliente, separado por tipo.
    const fritas = ids.length > 0 && ids.every((p) => p === 'mini-fritas');
    const titulo = (cat: string) =>
      cat === 'Mini-Burgers' ? 'Mini-Burgers' : cat === 'Entradinhas' ? (fritas ? 'Fritas inclusas' : 'Entradinhas inclusas') : cat === 'Pastéis' ? 'Pastéis inclusos' : `${cat} inclusos`;
    const secoes = categoriasDe(doRodizio)
      .map((c) => ({ titulo: titulo(c.nome), itens: c.itens }))
      .filter((sec) => sec.itens.length > 0);

    return {
      rodizio: {
        perfilId: ids[0] ?? null,
        nome: [...new Set(rodizios.map((r) => r.nome))].join(' + ') || 'Sem rodízio',
        precoCents: rodizios[0]?.precoCents ?? 0,
        varios: new Set(rodizios.map((r) => r.id)).size > 1,
        imagem: RODIZIO_IMAGEM,
        secoes,
      },
      categorias,
    };
  }

  /** itens do rodízio ainda não entregues: cada um ocupa uma vaga (cancelados e "saiu" liberam a vaga) */
  private async vagasOcupadas(db: Tx | PrismaService, comandaId: string) {
    const soma = async (status: 'NOVO' | 'CONFIRMADO') => {
      const r = await db.pedidoItem.aggregate({ _sum: { qtd: true, qtdCancelada: true }, where: { incluso: true, pedido: { comandaId }, ticket: { status } } });
      return (r._sum.qtd ?? 0) - (r._sum.qtdCancelada ?? 0);
    };
    const novos = await soma('NOVO');
    const confirmados = await soma('CONFIRMADO');
    return { novos, confirmados, emPreparo: novos + confirmados };
  }

  async estado(comandaId: string) {
    const comanda = await this.prisma.comanda.findUniqueOrThrow({ where: { id: comandaId } });
    const pessoasLista = await this.pessoasDaComanda(this.prisma, comandaId);
    const rodizios = pessoasLista.filter((p) => p.perfil);
    const pedidos = await this.prisma.pedido.findMany({
      where: { comandaId },
      orderBy: { numero: 'desc' },
      include: { itens: true, tickets: true },
    });
    const { novos, confirmados, emPreparo } = await this.vagasOcupadas(this.prisma, comandaId);
    const limite = rodizios.length * ITENS_POR_PESSOA_NA_LEVA; // só quem consome rodízio tem vagas
    return {
      numero: comanda.numero ?? NUMERO_COMANDA_DEMO,
      mesa: comanda.mesa,
      cliente: comanda.clienteNome,
      perfil: rodizios[0]?.perfil ? { id: rodizios[0].perfil.id, nome: rodizios[0].perfil.nome } : null,
      pessoas: pessoasLista.length,
      rodizioPessoas: rodizios.length,
      leva: { limite, emPreparo, novos, confirmados, disponiveis: Math.max(0, limite - emPreparo) },
      pedidos: pedidos.map((p) => ({
        id: p.id,
        numero: p.numero,
        criadoEm: p.criadoEm,
        temRodizio: p.temRodizio,
        status: statusGeral(p.tickets.map((t) => t.status)),
        tickets: p.tickets.map((t) => ({ estacao: t.estacao, status: t.status })),
        itens: p.itens.map((i) => ({ itemId: i.itemId, nome: i.nome, qtd: i.qtd, cancelada: p.tickets.find((t) => t.id === i.ticketId)?.status === 'CANCELADO' ? i.qtd : i.qtdCancelada, incluso: i.incluso, status: p.tickets.find((t) => t.id === i.ticketId)?.status ?? 'NOVO', cancelado: p.tickets.find((t) => t.id === i.ticketId)?.status === 'CANCELADO' })),
      })),
    };
  }

  async conta(comandaId: string, registrarEvento = false) {
    const comanda = await this.prisma.comanda.findUniqueOrThrow({ where: { id: comandaId } });
    const pessoasLista = await this.pessoasDaComanda(this.prisma, comandaId);
    const itens = await this.prisma.pedidoItem.findMany({ where: { pedido: { comandaId }, ticket: { status: { not: 'CANCELADO' } } }, orderBy: { pedido: { numero: 'asc' } } });
    // agrupa por item + condição para a conta ficar enxuta
    const mapa = new Map<string, { nome: string; qtd: number; precoUnitCents: number; incluso: boolean }>();
    for (const i of itens) {
      const k = `${i.itemId}|${i.incluso}`;
      const atual = mapa.get(k);
      const q = i.qtd - i.qtdCancelada;
      if (q <= 0) continue;
      if (atual) atual.qtd += q;
      else mapa.set(k, { nome: i.nome, qtd: q, precoUnitCents: i.precoUnitCents, incluso: i.incluso });
    }
    const conta = calcularConta(pessoasLista.filter((x) => x.perfil).map((x) => x.perfil!), pessoasLista.length, [...mapa.values()], comanda.taxaServicoPct);
    if (registrarEvento) {
      await this.eventos.registrar({ tipo: 'conta_consultada', comandaId, mesa: comanda.mesa, tela: 'cliente', dados: { totalCents: conta.totalCents } });
    }
    const pagamentos = await this.prisma.pagamento.findMany({ where: { comandaId }, orderBy: { criadoEm: 'asc' } });
    const pagoCents = pagamentos.reduce((s, p) => s + p.valorCents, 0);
    return {
      ...conta,
      pagoCents,
      saldoCents: Math.max(0, conta.totalCents - pagoCents),
      pagamentos: pagamentos.map((p) => ({ id: p.id, forma: p.forma, valorCents: p.valorCents, descricao: p.descricao, criadoEm: p.criadoEm })),
    };
  }

  async criarPedido(comandaId: string, pedidos: ItemSolicitado[], origem: 'cliente' | 'atendente' = 'cliente') {
    // o cardápio entrega os itens da aba do rodízio com id "r:<id>"
    const solicitados = (Array.isArray(pedidos) ? pedidos : []).map((s) =>
      s && typeof s.itemId === 'string' && s.itemId.startsWith('r:') ? { ...s, itemId: s.itemId.slice(2), rodizio: true } : s,
    );
    const res = await this.prisma.$transaction(async (tx) => {
      // trava a comanda: se dois celulares enviarem juntos, o primeiro vence e o segundo vê as vagas já ocupadas
      await tx.$queryRaw`SELECT id FROM "Comanda" WHERE id = ${comandaId} FOR UPDATE`;
      const comanda = await tx.comanda.findUniqueOrThrow({ where: { id: comandaId } });
      const pago = await tx.pagamento.aggregate({ where: { comandaId }, _sum: { valorCents: true } });
      if ((pago._sum.valorCents ?? 0) > 0) {
        const c = await this.conta(comandaId);
        if (c.saldoCents === 0) throw erro(409, 'COMANDA_PAGA', 'Esta comanda já foi paga e não aceita mais pedidos.');
      }

      const ids = [...new Set((Array.isArray(solicitados) ? solicitados : []).map((s) => String(s?.itemId)))];
      const rows = await tx.item.findMany({ where: { id: { in: ids } } });
      const catalogo = new Map<string, ItemCatalogo>(rows.map((r) => [r.id, r]));

      const anteriores = await tx.pedidoItem.groupBy({
        by: ['itemId'],
        where: { pedido: { comandaId }, incluso: true, ticket: { status: { not: 'CANCELADO' } } },
        _sum: { qtd: true, qtdCancelada: true },
      });
      const jaPedidoRodizio = Object.fromEntries(anteriores.map((a) => [a.itemId, (a._sum.qtd ?? 0) - (a._sum.qtdCancelada ?? 0)]));

      const r = validarPedido(solicitados, catalogo, {
        perfis: (await this.pessoasDaComanda(tx, comandaId)).flatMap((x) => (x.perfilId ? [x.perfilId] : [])),
        emPreparo: (await this.vagasOcupadas(tx, comandaId)).emPreparo,
        jaPedidoRodizio,
      });
      if (!r.ok) return { recusa: r, mesa: comanda.mesa };

      const numero = (await tx.pedido.count({ where: { comandaId } })) + 1;
      const pedido = await tx.pedido.create({ data: { comandaId, numero, temRodizio: r.rodizioQtd > 0 } });

      // um ticket por tela (cozinha e/ou bar), cada um com o seu status
      const estacaoDe = new Map(rows.map((x) => [x.id, x.estacao]));
      const porEstacao = new Map<'COZINHA' | 'BAR', typeof r.itens>();
      for (const i of r.itens) {
        const est = estacaoDe.get(i.itemId)!;
        porEstacao.set(est, [...(porEstacao.get(est) ?? []), i]);
      }
      for (const [estacao, itens] of porEstacao) {
        const ticket = await tx.ticket.create({ data: { pedidoId: pedido.id, comandaId, estacao } });
        await tx.pedidoItem.createMany({
          data: itens.map((i) => ({
            pedidoId: pedido.id,
            ticketId: ticket.id,
            itemId: i.itemId,
            nome: i.nome,
            qtd: i.qtd,
            precoUnitCents: i.precoUnitCents,
            incluso: i.incluso,
            estacao,
          })),
        });
      }

      const base = { comandaId, mesa: comanda.mesa, pedidoId: pedido.id, tela: origem };
      if (r.rodizioQtd > 0) {
        await this.eventos.registrar({ ...base, tipo: 'leva_enviada', dados: { qtd: r.rodizioQtd, itens: r.itens.filter((i) => i.incluso).map((i) => ({ nome: i.nome, qtd: i.qtd })) } }, tx);
      }
      const fora = r.itens.filter((i) => !i.incluso);
      if (fora.length > 0) {
        await this.eventos.registrar({ ...base, tipo: 'item_fora_enviado', dados: { itens: fora.map((i) => ({ nome: i.nome, qtd: i.qtd, precoUnitCents: i.precoUnitCents })) } }, tx);
      }
      return { pedidoId: pedido.id, numero };
    });
    if ('recusa' in res && res.recusa && !res.recusa.ok) {
      // fora da transação: o rollback não pode apagar o registro da recusa
      const { recusa, mesa } = res;
      await this.eventos.registrar({ tipo: 'pedido_recusado', comandaId, mesa, tela: origem, dados: { codigo: recusa.codigo } });
      throw erro(recusa.codigo === 'LEVA_CHEIA' ? 409 : 422, recusa.codigo, recusa.mensagem);
    }
    return res;
  }
}
