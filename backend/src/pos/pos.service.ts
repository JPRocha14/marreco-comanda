import { HttpException, Injectable } from '@nestjs/common';
import { erro } from '../common/erro';
import { ComandaService } from '../comanda/comanda.service';
import { valorDosItens, valorParteIgual, type ItemSolicitado } from '../domain/regras';
import { EventosService } from '../eventos/eventos.service';
import { PrismaService } from '../prisma/prisma.service';

type Forma = 'CREDITO' | 'DEBITO' | 'PIX' | 'DINHEIRO';
const FORMAS: Forma[] = ['CREDITO', 'DEBITO', 'PIX', 'DINHEIRO'];

export interface Cadastro {
  codigo: string; nome: string; telefone: string; mesa: number; perfilId: string; pessoas?: number;
}
export type PedidoPagamento =
  | { forma: Forma; modo: 'total' }
  | { forma: Forma; modo: 'partes'; partes: number }
  | { forma: Forma; modo: 'itens'; itens: { nome: string; qtd: number; precoUnitCents: number }[] };

/** Interpreta o que o atendente leu/digitou: número do cartão, "c-12" ou o link do QR (…/c/c-12). */
export function lerCodigo(bruto: string): { numero: number | null; token: string } {
  const t = String(bruto ?? '').trim();
  const fim = t.split(/[/?#]/).filter(Boolean).pop() ?? '';
  if (/^\d{1,6}$/.test(fim)) return { numero: Number(fim), token: `c-${Number(fim)}` };
  const m = /^c-(\d{1,6})$/.exec(fim);
  if (m) return { numero: Number(m[1]), token: fim };
  return { numero: null, token: fim };
}

@Injectable()
export class PosService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly comandas: ComandaService,
    private readonly eventos: EventosService,
  ) {}

  perfis() {
    return this.prisma.perfil.findMany({ orderBy: { precoCents: 'desc' } });
  }

  private async ativaPorCodigo(codigo: string) {
    const { numero, token } = lerCodigo(codigo);
    if (!token) throw erro(400, 'CODIGO_INVALIDO', 'Informe o número da comanda ou escaneie o QR.');
    const comanda = await this.prisma.comanda.findFirst({
      where: { encerradaEm: null, OR: [{ qrToken: token }, ...(numero !== null ? [{ numero }] : [])] },
    });
    return { comanda, numero, token };
  }

  private async resumo(id: string) {
    const comanda = await this.prisma.comanda.findUniqueOrThrow({ where: { id }, include: { perfil: true } });
    const conta = await this.comandas.conta(id);
    const qtdPedidos = await this.prisma.pedido.count({ where: { comandaId: id } });
    return {
      id: comanda.id,
      numero: comanda.numero ?? 173,
      qrToken: comanda.qrToken,
      mesa: comanda.mesa,
      cliente: comanda.clienteNome,
      telefoneFinal: comanda.telefoneFinal,
      telefone: comanda.telefone,
      perfil: { id: comanda.perfil.id, nome: comanda.perfil.nome, precoCents: comanda.perfil.precoCents },
      pessoas: comanda.pessoas,
      taxaPct: comanda.taxaServicoPct,
      qtdPedidos,
      conta,
      quitada: conta.pagamentos.length > 0 && conta.saldoCents === 0,
    };
  }

  /** Leitura do cartão (QR ou número). Se não houver comanda ativa, devolve 404 com o número para abrir o cadastro. */
  async buscar(codigo: string) {
    const { comanda, numero, token } = await this.ativaPorCodigo(codigo);
    if (!comanda) {
      throw new HttpException({ codigo: 'COMANDA_NAO_CADASTRADA', mensagem: 'Esse cartão ainda não tem cliente. Faça o cadastro.', numero, token }, 404);
    }
    return this.resumo(comanda.id);
  }

  async cadastrar(c: Cadastro) {
    const nome = String(c?.nome ?? '').trim();
    const digitos = String(c?.telefone ?? '').replace(/\D/g, '');
    const mesa = Math.floor(Number(c?.mesa));
    const pessoas = Math.floor(Number(c?.pessoas ?? 1));
    if (nome.length < 2) throw erro(400, 'NOME_INVALIDO', 'Informe o nome do cliente.');
    if (digitos.length < 10) throw erro(400, 'TELEFONE_INVALIDO', 'Informe o celular com DDD.');
    if (!Number.isFinite(mesa) || mesa < 1) throw erro(400, 'MESA_INVALIDA', 'Informe o número da mesa.');
    if (!Number.isFinite(pessoas) || pessoas < 1 || pessoas > 30) throw erro(400, 'PESSOAS_INVALIDAS', 'Número de pessoas inválido.');
    const perfil = await this.prisma.perfil.findUnique({ where: { id: String(c?.perfilId) } });
    if (!perfil) throw erro(400, 'PERFIL_INVALIDO', 'Escolha o tipo de rodízio.');

    const { numero, token } = lerCodigo(c?.codigo);
    if (numero === null) throw erro(400, 'CODIGO_INVALIDO', 'Informe o número do cartão (ou escaneie o QR dele).');

    const id = await this.prisma.$transaction(async (tx) => {
      const atual = await tx.comanda.findFirst({ where: { encerradaEm: null, numero } });
      if (atual) {
        const pagos = await tx.pagamento.aggregate({ _sum: { valorCents: true }, where: { comandaId: atual.id } });
        const quitada = (pagos._sum.valorCents ?? 0) > 0 && (await this.saldo(atual.id)) === 0;
        if (!quitada) throw erro(409, 'CARTAO_EM_USO', `A comanda ${numero} ainda está em uso por ${atual.clienteNome}.`);
        // cartão já pago e lido de novo: libera para o novo cliente
        await tx.comanda.update({ where: { id: atual.id }, data: { encerradaEm: new Date(), qrToken: `${atual.qrToken}-enc-${atual.id.slice(0, 8)}` } });
      }
      const nova = await tx.comanda.create({
        data: { numero, qrToken: token, mesa, clienteNome: nome, telefoneFinal: digitos.slice(-4), telefone: digitos, perfilId: perfil.id, pessoas },
      });
      await this.eventos.registrar({ tipo: 'comanda_cadastrada', comandaId: nova.id, mesa, tela: 'atendente', dados: { numero, perfilId: perfil.id, pessoas } }, tx);
      return nova.id;
    });
    return this.resumo(id);
  }

  private async saldo(comandaId: string) {
    const conta = await this.comandas.conta(comandaId);
    return conta.saldoCents;
  }

  async alterar(id: string, dados: { pessoas?: number; taxaPct?: number }) {
    const comanda = await this.prisma.comanda.findFirst({ where: { id, encerradaEm: null } });
    if (!comanda) throw erro(404, 'COMANDA_INEXISTENTE', 'Comanda não encontrada.');
    const data: { pessoas?: number; taxaServicoPct?: number } = {};
    if (dados.pessoas !== undefined) {
      const p = Math.floor(Number(dados.pessoas));
      if (!Number.isFinite(p) || p < 1 || p > 30) throw erro(400, 'PESSOAS_INVALIDAS', 'Número de pessoas inválido.');
      data.pessoas = p;
    }
    if (dados.taxaPct !== undefined) {
      if (![0, 10].includes(Number(dados.taxaPct))) throw erro(400, 'TAXA_INVALIDA', 'O serviço é de 10% ou isento.');
      data.taxaServicoPct = Number(dados.taxaPct);
    }
    await this.prisma.comanda.update({ where: { id }, data });
    await this.eventos.registrar({ tipo: 'pessoas_alteradas', comandaId: id, mesa: comanda.mesa, tela: 'atendente', dados });
    return this.resumo(id);
  }

  async comanda(id: string) {
    const r = await this.resumo(id);
    return { ...r, estado: await this.comandas.estado(id) };
  }

  cardapio(id: string) {
    return this.comandas.cardapio(id);
  }

  async pedido(id: string, itens: ItemSolicitado[]) {
    const c = await this.prisma.comanda.findFirst({ where: { id, encerradaEm: null } });
    if (!c) throw erro(404, 'COMANDA_INEXISTENTE', 'Comanda não encontrada.');
    return this.comandas.criarPedido(id, itens, 'atendente');
  }

  async pagar(id: string, p: PedidoPagamento) {
    const comanda = await this.prisma.comanda.findFirst({ where: { id, encerradaEm: null } });
    if (!comanda) throw erro(404, 'COMANDA_INEXISTENTE', 'Comanda não encontrada.');
    if (!FORMAS.includes(p?.forma)) throw erro(400, 'FORMA_INVALIDA', 'Escolha a forma de pagamento.');
    const conta = await this.comandas.conta(id);
    if (conta.saldoCents <= 0) throw erro(409, 'SEM_SALDO', 'Não há nada a pagar nesta comanda.');

    let valor = 0;
    let descricao = 'Conta toda';
    if (p.modo === 'total') {
      valor = conta.saldoCents;
    } else if (p.modo === 'partes') {
      const n = Math.floor(Number(p.partes));
      if (!Number.isFinite(n) || n < 2 || n > 30) throw erro(400, 'PARTES_INVALIDAS', 'Informe em quantas partes dividir (2 ou mais).');
      valor = valorParteIgual(conta.totalCents, n, conta.saldoCents);
      descricao = `1 de ${n} partes iguais`;
    } else if (p.modo === 'itens') {
      const sel = (Array.isArray(p.itens) ? p.itens : []).filter((i) => i && i.qtd > 0);
      if (sel.length === 0) throw erro(400, 'SEM_ITENS', 'Escolha os itens que serão pagos.');
      valor = valorDosItens(sel.map((i) => ({ precoUnitCents: Math.max(0, Math.floor(i.precoUnitCents)), qtd: Math.floor(i.qtd) })), conta.taxaPct);
      descricao = `Itens: ${sel.map((i) => `${i.qtd}× ${i.nome}`).join(', ')}`.slice(0, 200);
    } else {
      throw erro(400, 'MODO_INVALIDO', 'Modo de pagamento inválido.');
    }
    if (valor <= 0) throw erro(400, 'VALOR_INVALIDO', 'Valor inválido.');
    if (valor > conta.saldoCents) valor = conta.saldoCents; // última parte absorve a diferença de centavos

    const pg = await this.prisma.pagamento.create({ data: { comandaId: id, forma: p.forma, valorCents: valor, descricao } });
    await this.eventos.registrar({ tipo: 'pagamento_registrado', comandaId: id, mesa: comanda.mesa, tela: 'atendente', dados: { forma: p.forma, valorCents: valor, modo: p.modo } });
    return { pagamento: { id: pg.id, forma: pg.forma, valorCents: pg.valorCents, descricao: pg.descricao }, resumo: await this.resumo(id) };
  }
}
