import { describe, expect, it } from 'vitest';
import { calcularConta, limiteDaLeva, proximoStatus, validarPedido, type ItemCatalogo } from './regras';

const ENT = 'mini-entradinhas';
const cat = new Map<string, ItemCatalogo>(
  [
    { id: 'lord', nome: 'Mini Burger Lord', precoCents: 1320, perfisIncluso: [ENT, 'mini-fritas'], maxPorPessoaRodizio: null },
    { id: 'chimi', nome: 'Mini Burger Chimi', precoCents: 1200, perfisIncluso: [ENT, 'mini-fritas'], maxPorPessoaRodizio: null },
    { id: 'lingu', nome: 'Linguiça Angus', precoCents: 3300, perfisIncluso: [ENT], maxPorPessoaRodizio: 1 },
    { id: 'nutella', nome: 'Pastel de Nutella', precoCents: null, perfisIncluso: [ENT], maxPorPessoaRodizio: null },
    { id: 'pepsi', nome: 'Pepsi Lata', precoCents: 990, perfisIncluso: [], maxPorPessoaRodizio: null },
  ].map((i) => [i.id, i]),
);
const base = { perfis: [ENT], emPreparo: 0, jaPedidoRodizio: {} as Record<string, number> };

describe('validarPedido', () => {
  it('aceita 4 itens do rodízio com repetição', () => {
    const r = validarPedido([{ itemId: 'lord', qtd: 3, rodizio: true }, { itemId: 'chimi', qtd: 1, rodizio: true }], cat, base);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.rodizioQtd).toBe(4);
      expect(r.itens.every((i) => i.incluso && i.precoUnitCents === 0)).toBe(true);
    }
  });
  it('recusa mais de 4 itens por pessoa na leva', () => {
    const r = validarPedido([{ itemId: 'lord', qtd: 5, rodizio: true }], cat, base);
    expect(r).toMatchObject({ ok: false, codigo: 'LEVA_CHEIA' });
  });
  it('limite sobe com o número de pessoas (N×4)', () => {
    expect(limiteDaLeva(2)).toBe(8);
    expect(validarPedido([{ itemId: 'lord', qtd: 8, rodizio: true }], cat, { ...base, perfis: [ENT, ENT] }).ok).toBe(true);
  });
  it('permite pedir aos poucos: 1 item agora, mais 3 depois, até fechar 4 em preparo', () => {
    expect(validarPedido([{ itemId: 'lord', qtd: 1, rodizio: true }], cat, { ...base, emPreparo: 0 }).ok).toBe(true);
    expect(validarPedido([{ itemId: 'lord', qtd: 1, rodizio: true }], cat, { ...base, emPreparo: 1 }).ok).toBe(true);
    expect(validarPedido([{ itemId: 'lord', qtd: 2, rodizio: true }], cat, { ...base, emPreparo: 2 }).ok).toBe(true);
    expect(validarPedido([{ itemId: 'lord', qtd: 3, rodizio: true }], cat, { ...base, emPreparo: 2 })).toMatchObject({ ok: false, codigo: 'LEVA_CHEIA' });
  });
  it('com 4 em preparo recusa rodízio; quando um sai (3 em preparo) libera 1; item de fora sempre passa', () => {
    expect(validarPedido([{ itemId: 'lord', qtd: 1, rodizio: true }], cat, { ...base, emPreparo: 4 })).toMatchObject({ ok: false, codigo: 'LEVA_CHEIA' });
    expect(validarPedido([{ itemId: 'lord', qtd: 1, rodizio: true }], cat, { ...base, emPreparo: 3 }).ok).toBe(true);
    expect(validarPedido([{ itemId: 'lord', qtd: 2, rodizio: true }], cat, { ...base, emPreparo: 3 })).toMatchObject({ ok: false, codigo: 'LEVA_CHEIA' });
    const fora = validarPedido([{ itemId: 'pepsi', qtd: 1 }], cat, { ...base, emPreparo: 4 });
    expect(fora.ok).toBe(true);
    if (fora.ok) expect(fora.itens[0]).toMatchObject({ incluso: false, precoUnitCents: 990 });
  });
  it('linguiça tem limite de 1 por pessoa no total da comanda', () => {
    expect(validarPedido([{ itemId: 'lingu', qtd: 1, rodizio: true }], cat, base).ok).toBe(true);
    expect(validarPedido([{ itemId: 'lingu', qtd: 1, rodizio: true }], cat, { ...base, jaPedidoRodizio: { lingu: 1 } })).toMatchObject({
      ok: false,
      codigo: 'LIMITE_DO_ITEM',
    });
  });
  it('item exclusivo do rodízio não vale para outro perfil', () => {
    expect(validarPedido([{ itemId: 'nutella', qtd: 1, rodizio: true }], cat, base).ok).toBe(true);
    expect(validarPedido([{ itemId: 'nutella', qtd: 1, rodizio: true }], cat, { ...base, perfis: ['mini-fritas'] })).toMatchObject({
      ok: false,
      codigo: 'ITEM_FORA_DO_RODIZIO',
    });
  });
  it('o mesmo item avulso (aba de categoria) é cobrado e não ocupa vaga do rodízio', () => {
    const r = validarPedido([{ itemId: 'lord', qtd: 2 }], cat, { ...base, emPreparo: 4 });
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.rodizioQtd).toBe(0);
      expect(r.itens[0]).toMatchObject({ incluso: false, precoUnitCents: 1320 });
    }
  });
  it('item do rodízio e o mesmo item avulso no mesmo pedido são linhas diferentes', () => {
    const r = validarPedido([{ itemId: 'lord', qtd: 1, rodizio: true }, { itemId: 'lord', qtd: 1 }], cat, base);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.itens).toHaveLength(2);
      expect(r.itens.map((i) => i.precoUnitCents).sort()).toEqual([0, 1320]);
    }
  });
  it('quem não tem o rodízio não consegue pedir o item como rodízio', () => {
    expect(validarPedido([{ itemId: 'pepsi', qtd: 1, rodizio: true }], cat, base)).toMatchObject({ ok: false, codigo: 'ITEM_FORA_DO_RODIZIO' });
  });
  it('recusa pedido vazio, item inexistente e quantidade inválida', () => {
    expect(validarPedido([], cat, base)).toMatchObject({ codigo: 'PEDIDO_VAZIO' });
    expect(validarPedido([{ itemId: 'x', qtd: 1 }], cat, base)).toMatchObject({ codigo: 'ITEM_INEXISTENTE' });
    expect(validarPedido([{ itemId: 'lord', qtd: 0, rodizio: true }], cat, base)).toMatchObject({ codigo: 'QTD_INVALIDA' });
  });
});

describe('calcularConta', () => {
  const perfil = { nome: 'Rodízio Mini Burger + Entradinhas', precoCents: 8290 };
  it('conta inicial: R$ 82,90 + 10% = R$ 91,19', () => {
    const c = calcularConta([perfil], 1, [], 10);
    expect(c.taxaCents).toBe(829);
    expect(c.totalCents).toBe(9119);
  });
  it('com Pepsi: 82,90 + 9,90 + 10% = R$ 102,08', () => {
    const c = calcularConta([perfil], 1, [{ nome: 'Pepsi Lata', qtd: 1, precoUnitCents: 990, incluso: false }, { nome: 'Lord', qtd: 4, precoUnitCents: 0, incluso: true }], 10);
    expect(c.extrasCents).toBe(990);
    expect(c.taxaCents).toBe(928);
    expect(c.totalCents).toBe(10208);
  });
});

describe('proximoStatus', () => {
  it('só avança na ordem NOVO → CONFIRMADO → SAIU', () => {
    expect(proximoStatus('NOVO', 'confirmar')).toBe('CONFIRMADO');
    expect(proximoStatus('NOVO', 'saiu')).toBeNull();
    expect(proximoStatus('CONFIRMADO', 'saiu')).toBe('SAIU');
    expect(proximoStatus('SAIU', 'confirmar')).toBeNull();
  });
});

import { valorDosItens, valorParteIgual } from './regras';
describe('pagamento', () => {
  it('parte igual nunca passa do saldo', () => {
    expect(valorParteIgual(10000, 3, 10000)).toBe(3333);
    expect(valorParteIgual(10000, 2, 4000)).toBe(4000);
  });
  it('itens escolhidos levam o serviço', () => {
    expect(valorDosItens([{ precoUnitCents: 1000, qtd: 2 }], 10)).toBe(2200);
    expect(valorDosItens([{ precoUnitCents: 1000, qtd: 2 }], 0)).toBe(2000);
  });
});

describe('rodízio misto na mesma comanda', () => {
  const fritas = { nome: 'Rodízio Mini Burger + Fritas', precoCents: 7290 };
  const ent = { nome: 'Rodízio Mini Burger + Entradinhas', precoCents: 8290 };
  it('cada pessoa paga o rodízio que escolheu; quem não consome rodízio não paga base', () => {
    const c = calcularConta([ent, fritas], 3, [], 0);
    expect(c.baseCents).toBe(15580);
    expect(c.rodizios).toHaveLength(2);
    expect(calcularConta([], 2, [], 10).baseCents).toBe(0);
  });
  it('sem ninguém no rodízio, item do rodízio não passa; o limite é por pessoa de rodízio', () => {
    expect(validarPedido([{ itemId: 'lord', qtd: 1 }], cat, { ...base, perfis: [] })).toMatchObject({ ok: true, rodizioQtd: 0 });
    expect(validarPedido([{ itemId: 'lord', qtd: 1, rodizio: true }], cat, { ...base, perfis: [] })).toMatchObject({ ok: false, codigo: 'ITEM_FORA_DO_RODIZIO' });
    expect(validarPedido([{ itemId: 'lord', qtd: 9, rodizio: true }], cat, { ...base, perfis: [ENT, ENT] })).toMatchObject({ ok: false, codigo: 'LEVA_CHEIA' });
  });
});
