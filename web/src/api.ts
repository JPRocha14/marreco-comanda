import { useCallback, useEffect, useRef, useState } from 'react';

// Mesmo endereço do site em produção; em desenvolvimento aponte EXPO_PUBLIC_API_URL para a API.
const BASE = process.env.EXPO_PUBLIC_API_URL ?? '';
const CHAVE = 'marreco.sessao';

export const sessao = {
  get: () => { try { return localStorage.getItem(CHAVE); } catch { return null; } },
  set: (v: string) => { try { localStorage.setItem(CHAVE, v); } catch { /* sem storage */ } },
  limpar: () => { try { localStorage.removeItem(CHAVE); } catch { /* sem storage */ } },
};

export class ErroApi extends Error {
  constructor(public status: number, public codigo: string, mensagem: string) { super(mensagem); }
}

export async function api<T>(caminho: string, opts: { metodo?: 'GET' | 'POST'; corpo?: unknown } = {}): Promise<T> {
  const s = sessao.get();
  let r: Response;
  try {
    r = await fetch(BASE + caminho, {
      method: opts.metodo ?? 'GET',
      headers: { 'content-type': 'application/json', ...(s ? { 'x-sessao': s } : {}) },
      body: opts.corpo === undefined ? undefined : JSON.stringify(opts.corpo),
    });
  } catch {
    throw new ErroApi(0, 'SEM_REDE', 'Sem conexão com o servidor.');
  }
  const txt = await r.text();
  const dados = txt ? JSON.parse(txt) : null;
  if (!r.ok) throw new ErroApi(r.status, dados?.codigo ?? 'ERRO', dados?.mensagem ?? 'Algo deu errado.');
  return dados as T;
}

/** Atualiza a tela a cada poucos segundos (a demo não usa websocket). */
export function useAtualizando<T>(buscar: () => Promise<T>, ms = 2500) {
  const [dados, setDados] = useState<T | null>(null);
  const [erro, setErro] = useState<ErroApi | null>(null);
  const ref = useRef(buscar);
  ref.current = buscar;
  const recarregar = useCallback(async () => {
    try { setDados(await ref.current()); setErro(null); } catch (e) { setErro(e as ErroApi); }
  }, []);
  useEffect(() => {
    recarregar();
    const t = setInterval(recarregar, ms);
    return () => clearInterval(t);
  }, [recarregar, ms]);
  return { dados, erro, recarregar };
}

export interface ItemCardapio {
  id: string; nome: string; descricao: string | null; categoria: string; precoCents: number | null;
  incluso: boolean; maxPorPessoaRodizio: number | null; foto: string | null;
}
export interface Categoria { nome: string; imagem: string; itens: ItemCardapio[] }
export interface Rodizio { perfilId: string | null; varios?: boolean; nome: string; precoCents: number; imagem: string; secoes: { titulo: string; itens: ItemCardapio[] }[] }
export interface CardapioResp { rodizio: Rodizio; categorias: Categoria[] }
export interface PedidoView {
  id: string; numero: number; temRodizio: boolean; status: 'NOVO' | 'CONFIRMADO' | 'SAIU' | 'CANCELADO';
  itens: { itemId: string; nome: string; qtd: number; incluso: boolean; cancelada: number; status: 'NOVO' | 'CONFIRMADO' | 'SAIU' | 'CANCELADO'; cancelado: boolean }[];
}
export interface EstadoComanda {
  numero: number; mesa: number; cliente: string; perfil: { id: string; nome: string }; pessoas: number;
  leva: { limite: number; emPreparo: number; novos: number; confirmados: number; disponiveis: number }; pedidos: PedidoView[];
}
export interface Conta {
  rodizioNome: string; rodizios?: { nome: string; qtd: number; precoCents: number }[]; pessoas: number; baseCents: number; extrasCents: number; subtotalCents: number;
  taxaPct: number; taxaCents: number; totalCents: number;
  linhas: { nome: string; qtd: number; valorCents: number; incluso: boolean }[];
}
export interface TicketView {
  id: string; status: 'NOVO' | 'CONFIRMADO' | 'SAIU' | 'CANCELADO'; mesa: number; cliente: string; pedidoNumero: number;
  criadoEm: string; confirmadoEm: string | null; saiuEm: string | null; canceladoEm: string | null;
  itens: { id: string; nome: string; qtd: number; cancelada: number; incluso: boolean }[];
}
