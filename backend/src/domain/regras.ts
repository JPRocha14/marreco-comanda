// Regras de negócio do MVP, em funções puras (sem banco), para testar fácil.
// Referências: RN-xx no documento "Marreco: Comanda Digital, requisitos do MVP de demonstração".

export const ITENS_POR_PESSOA_NA_LEVA = 4; // RN: até 4 itens do rodízio em preparo por pessoa; cada item que sai libera uma vaga
export const MAX_TENTATIVAS = 5; // RN: 5 erros bloqueiam a comanda
export const BLOQUEIO_MINUTOS = 15; // PREMISSA a validar com o Marreco (duração do bloqueio)
export const QTD_MAXIMA_POR_ITEM = 20;

export interface ItemCatalogo {
  id: string;
  nome: string;
  precoCents: number | null;
  perfisIncluso: string[];
  maxPorPessoaRodizio: number | null;
}

export interface ItemSolicitado {
  itemId: string;
  qtd: number;
  /** true = pedido pela aba do rodízio (sem custo extra, ocupa vaga); false/ausente = item avulso, cobrado pelo preço */
  rodizio?: boolean;
}

export interface ItemResolvido {
  itemId: string;
  nome: string;
  qtd: number;
  precoUnitCents: number;
  incluso: boolean;
}

export type ResultadoPedido =
  | { ok: true; itens: ItemResolvido[]; rodizioQtd: number }
  | { ok: false; codigo: string; mensagem: string };

export function limiteDaLeva(pessoas: number): number {
  return Math.max(1, pessoas) * ITENS_POR_PESSOA_NA_LEVA;
}

export interface ContextoPedido {
  /** um perfil de rodízio por pessoa que consome rodízio (quem não consome rodízio fica de fora) */
  perfis: string[];
  /** itens do rodízio já pedidos que a cozinha ainda não marcou como "saiu" (ocupam vaga) */
  emPreparo: number;
  /** quanto de cada item incluso já foi pedido na comanda (para o limite por pessoa) */
  jaPedidoRodizio: Record<string, number>;
}

export function validarPedido(
  solicitados: ItemSolicitado[],
  catalogo: Map<string, ItemCatalogo>,
  ctx: ContextoPedido,
): ResultadoPedido {
  if (!Array.isArray(solicitados) || solicitados.length === 0) {
    return { ok: false, codigo: 'PEDIDO_VAZIO', mensagem: 'Escolha ao menos um item.' };
  }
  // junta linhas repetidas; o item do rodízio e o item avulso são itens diferentes
  const somado = new Map<string, { itemId: string; rodizio: boolean; qtd: number }>();
  for (const s of solicitados) {
    if (!s || typeof s.itemId !== 'string' || !Number.isInteger(s.qtd) || s.qtd < 1 || s.qtd > QTD_MAXIMA_POR_ITEM) {
      return { ok: false, codigo: 'QTD_INVALIDA', mensagem: 'Quantidade inválida.' };
    }
    const rodizio = s.rodizio === true;
    const chave = `${rodizio ? 'r' : 'p'}:${s.itemId}`;
    const atual = somado.get(chave);
    somado.set(chave, { itemId: s.itemId, rodizio, qtd: (atual?.qtd ?? 0) + s.qtd });
  }

  const itens: ItemResolvido[] = [];
  let rodizioQtd = 0;
  for (const { itemId, qtd, rodizio } of somado.values()) {
    const item = catalogo.get(itemId);
    if (!item) return { ok: false, codigo: 'ITEM_INEXISTENTE', mensagem: 'Item não encontrado no cardápio.' };
    const quemInclui = ctx.perfis.filter((p) => item.perfisIncluso.includes(p)).length;
    if (rodizio && quemInclui === 0) {
      return { ok: false, codigo: 'ITEM_FORA_DO_RODIZIO', mensagem: `${item.nome} não faz parte do rodízio desta comanda.` };
    }
    const incluso = rodizio;
    if (item.precoCents === null && !incluso) {
      return { ok: false, codigo: 'ITEM_INDISPONIVEL', mensagem: `${item.nome} só está disponível no rodízio.` };
    }
    if (incluso && item.maxPorPessoaRodizio !== null) {
      const total = (ctx.jaPedidoRodizio[itemId] ?? 0) + qtd;
      const maximo = item.maxPorPessoaRodizio * quemInclui;
      if (total > maximo) {
        return {
          ok: false,
          codigo: 'LIMITE_DO_ITEM',
          mensagem: `${item.nome} tem limite de ${item.maxPorPessoaRodizio} por pessoa no rodízio.`,
        };
      }
    }
    if (incluso) rodizioQtd += qtd;
    itens.push({ itemId, nome: item.nome, qtd, precoUnitCents: incluso ? 0 : (item.precoCents as number), incluso });
  }

  if (rodizioQtd > 0) {
    const limite = limiteDaLeva(ctx.perfis.length);
    const vagas = Math.max(0, limite - ctx.emPreparo);
    if (rodizioQtd > vagas) {
      return {
        ok: false,
        codigo: 'LEVA_CHEIA',
        mensagem:
          vagas === 0
            ? `Você já tem ${limite} itens do rodízio em preparo. Assim que algum sair, você pode pedir mais.`
            : `Você pode pedir mais ${vagas} ${vagas === 1 ? 'item' : 'itens'} do rodízio agora (${ctx.emPreparo} em preparo).`,
      };
    }
  }
  return { ok: true, itens, rodizioQtd };
}

export interface LinhaConta {
  nome: string;
  qtd: number;
  valorCents: number;
  incluso: boolean;
}

export interface LinhaRodizio {
  nome: string;
  qtd: number;
  precoCents: number;
}

export interface Conta {
  rodizioNome: string;
  rodizios: LinhaRodizio[];
  pessoas: number;
  baseCents: number;
  extrasCents: number;
  subtotalCents: number;
  taxaPct: number;
  taxaCents: number;
  totalCents: number;
  linhas: LinhaConta[];
}

export function calcularConta(
  /** um perfil por pessoa que consome rodízio */
  perfisRodizio: { nome: string; precoCents: number }[],
  pessoas: number,
  itens: { nome: string; qtd: number; precoUnitCents: number; incluso: boolean }[],
  taxaPct: number,
): Conta {
  const porNome = new Map<string, LinhaRodizio>();
  for (const p of perfisRodizio) {
    const atual = porNome.get(p.nome);
    if (atual) atual.qtd += 1;
    else porNome.set(p.nome, { nome: p.nome, qtd: 1, precoCents: p.precoCents });
  }
  const rodizios = [...porNome.values()];
  const baseCents = perfisRodizio.reduce((s, p) => s + p.precoCents, 0); // cada pessoa paga o rodízio que escolheu
  const linhas: LinhaConta[] = [];
  let extrasCents = 0;
  for (const i of itens) {
    const valorCents = i.incluso ? 0 : i.precoUnitCents * i.qtd;
    extrasCents += valorCents;
    linhas.push({ nome: i.nome, qtd: i.qtd, valorCents, incluso: i.incluso });
  }
  const subtotalCents = baseCents + extrasCents;
  const taxaCents = Math.round((subtotalCents * taxaPct) / 100);
  return {
    rodizioNome: rodizios.length === 0 ? 'Sem rodízio' : rodizios.map((r) => (r.qtd > 1 ? `${r.qtd}× ${r.nome}` : r.nome)).join(' + '),
    rodizios,
    pessoas,
    baseCents,
    extrasCents,
    subtotalCents,
    taxaPct,
    taxaCents,
    totalCents: subtotalCents + taxaCents,
    linhas,
  };
}

export function proximoStatus(atual: 'NOVO' | 'CONFIRMADO' | 'SAIU' | 'CANCELADO', acao: 'confirmar' | 'saiu') {
  if (acao === 'confirmar') return atual === 'NOVO' ? 'CONFIRMADO' : null;
  return atual === 'CONFIRMADO' ? 'SAIU' : null;
}

/** Status do pedido para o cliente. Tickets cancelados não contam; se todos foram cancelados, o pedido é "CANCELADO". */
export function statusGeral(status: ('NOVO' | 'CONFIRMADO' | 'SAIU' | 'CANCELADO')[]): 'NOVO' | 'CONFIRMADO' | 'SAIU' | 'CANCELADO' {
  const ativos = status.filter((s) => s !== 'CANCELADO');
  if (status.length > 0 && ativos.length === 0) return 'CANCELADO';
  if (ativos.every((s) => s === 'SAIU')) return 'SAIU';
  if (ativos.every((s) => s === 'NOVO')) return 'NOVO';
  return 'CONFIRMADO';
}

/** Valor de uma fatia igual da conta; nunca passa do saldo restante. */
export function valorParteIgual(totalCents: number, partes: number, saldoCents: number): number {
  return Math.min(saldoCents, Math.round(totalCents / Math.max(1, partes)));
}

/** Valor dos itens escolhidos para pagar (já com o serviço). Cada seleção: preço unitário × quantidade. */
export function valorDosItens(selecao: { precoUnitCents: number; qtd: number }[], taxaPct: number): number {
  const sub = selecao.reduce((s, i) => s + i.precoUnitCents * i.qtd, 0);
  return sub + Math.round((sub * taxaPct) / 100);
}
