// Regras de negócio do MVP, em funções puras (sem banco), para testar fácil.
// Referências: RN-xx no documento "Marreco: Comanda Digital, requisitos do MVP de demonstração".

export const ITENS_POR_PESSOA_NA_LEVA = 4; // RN: leva = 4 itens por pessoa da comanda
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
  perfilId: string;
  pessoas: number;
  /** existe leva do rodízio cujo item ainda não foi marcado como "saiu" pela cozinha */
  levaAberta: boolean;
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
  // junta linhas repetidas do mesmo item
  const somado = new Map<string, number>();
  for (const s of solicitados) {
    if (!s || typeof s.itemId !== 'string' || !Number.isInteger(s.qtd) || s.qtd < 1 || s.qtd > QTD_MAXIMA_POR_ITEM) {
      return { ok: false, codigo: 'QTD_INVALIDA', mensagem: 'Quantidade inválida.' };
    }
    somado.set(s.itemId, (somado.get(s.itemId) ?? 0) + s.qtd);
  }

  const itens: ItemResolvido[] = [];
  let rodizioQtd = 0;
  for (const [itemId, qtd] of somado) {
    const item = catalogo.get(itemId);
    if (!item) return { ok: false, codigo: 'ITEM_INEXISTENTE', mensagem: 'Item não encontrado no cardápio.' };
    const incluso = item.perfisIncluso.includes(ctx.perfilId);
    if (item.precoCents === null && !incluso) {
      return { ok: false, codigo: 'ITEM_INDISPONIVEL', mensagem: `${item.nome} só está disponível no rodízio.` };
    }
    if (incluso && item.maxPorPessoaRodizio !== null) {
      const total = (ctx.jaPedidoRodizio[itemId] ?? 0) + qtd;
      const maximo = item.maxPorPessoaRodizio * ctx.pessoas;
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
    if (ctx.levaAberta) {
      return {
        ok: false,
        codigo: 'LEVA_ABERTA',
        mensagem: 'Aguarde o pedido anterior para pedir mais do rodízio.',
      };
    }
    const limite = limiteDaLeva(ctx.pessoas);
    if (rodizioQtd > limite) {
      return {
        ok: false,
        codigo: 'LEVA_EXCEDIDA',
        mensagem: `A leva tem no máximo ${limite} itens do rodízio.`,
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

export interface Conta {
  rodizioNome: string;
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
  perfil: { nome: string; precoCents: number },
  pessoas: number,
  itens: { nome: string; qtd: number; precoUnitCents: number; incluso: boolean }[],
  taxaPct: number,
): Conta {
  const baseCents = perfil.precoCents * pessoas; // PREMISSA: valor do rodízio × pessoas da comanda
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
    rodizioNome: perfil.nome,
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

export function proximoStatus(atual: 'NOVO' | 'CONFIRMADO' | 'SAIU', acao: 'confirmar' | 'saiu') {
  if (acao === 'confirmar') return atual === 'NOVO' ? 'CONFIRMADO' : null;
  return atual === 'CONFIRMADO' ? 'SAIU' : null;
}
