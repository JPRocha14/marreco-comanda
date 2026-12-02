import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { aplicarModo, Modo } from './theme';

const lerLS = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const gravarLS = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* sem storage */ } };

// Mesma ideia do cardápio do site: escala do texto (A−, A, A+) e aparência clara/escura, lembradas no aparelho.
const PASSOS = [0.85, 1, 1.15, 1.3, 1.5];
interface Ctx { modo: Modo; setModo: (m: Modo) => void; escala: number; maior: () => void; menor: () => void; restaurar: () => void }
const TemaCtx = createContext<Ctx>({ modo: 'claro', setModo: () => {}, escala: 1, maior: () => {}, menor: () => {}, restaurar: () => {} });

export function TemaProvider({ children }: { children: ReactNode }) {
  const inicial = (lerLS('marreco.modo') as Modo) === 'escuro' ? 'escuro' : 'claro';
  aplicarModo(inicial); // antes do primeiro desenho
  const [modo, setModoState] = useState<Modo>(inicial);
  const [passo, setPasso] = useState(() => { const n = Number(lerLS('marreco.fonte')); return PASSOS.includes(n) ? PASSOS.indexOf(n) : 1; });

  const setModo = useCallback((m: Modo) => { aplicarModo(m); gravarLS('marreco.modo', m); setModoState(m); }, []);
  const mudarPasso = (p: number) => { const q = Math.max(0, Math.min(PASSOS.length - 1, p)); gravarLS('marreco.fonte', String(PASSOS[q])); setPasso(q); };

  useEffect(() => { if (typeof document !== 'undefined') document.body.style.backgroundColor = modo === 'escuro' ? '#14191A' : '#F5F3EA'; }, [modo]);

  const valor = useMemo<Ctx>(() => ({
    modo, setModo, escala: PASSOS[passo],
    maior: () => mudarPasso(passo + 1), menor: () => mudarPasso(passo - 1), restaurar: () => mudarPasso(1),
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [modo, passo, setModo]);
  return <TemaCtx.Provider value={valor}>{children}</TemaCtx.Provider>;
}

/** Quem chama este hook se redesenha quando o tema ou o tamanho do texto mudam. */
export const useTema = () => useContext(TemaCtx);
