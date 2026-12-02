import Svg, { Path } from 'react-native-svg';
import { BI } from './biIcons';

/** Ícone do Bootstrap Icons (o mesmo conjunto do cardápio oficial). */
export function Icone({ nome, tam = 20, cor }: { nome: keyof typeof BI; tam?: number; cor: string }) {
  return (
    <Svg width={tam} height={tam} viewBox="0 0 16 16" fill={cor}>
      {BI[nome].map((p, i) => <Path key={i} d={p.d} fillRule={p.evenodd ? 'evenodd' : undefined} />)}
    </Svg>
  );
}

export function Hamburguer({ tam = 24, cor }: { tam?: number; cor: string }) {
  return (
    <Svg width={tam} height={tam} viewBox="0 0 24 24" fill="none">
      <Path d="M4 6h16M4 12h16M4 18h16" stroke={cor} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

/** Ícones de traço (24×24) usados nos links do menu lateral, copiados do cardápio oficial. */
const TRACO: Record<string, string[]> = {
  cardapio: ['M6 4h12M6 8h12M6 12h8', 'M6 16h12M6 20h12'],
  reservas: ['M16 3v4M8 3v4M3 10h18', 'M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01'],
  delivery: ['M6 8h12l-1 12H7L6 8z', 'M9 8a3 3 0 116 0'],
  local: ['M12 21s-6-4.35-6-10a6 6 0 1112 0c0 5.65-6 10-6 10z'],
  site: ['M3 12h18', 'M12 3a15 15 0 010 18', 'M12 3a15 15 0 000 18'],
};
export function IconeTraco({ nome, tam = 22, cor }: { nome: 'cardapio' | 'reservas' | 'delivery' | 'local' | 'site' | 'instagram'; tam?: number; cor: string }) {
  if (nome === 'instagram') {
    return (
      <Svg width={tam} height={tam} viewBox="0 0 24 24" fill="none" stroke={cor} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
        <Path d="M8 3h8a5 5 0 015 5v8a5 5 0 01-5 5H8a5 5 0 01-5-5V8a5 5 0 015-5z" />
        <Path d="M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
        <Path d="M17.5 6.5h.01" />
      </Svg>
    );
  }
  return (
    <Svg width={tam} height={tam} viewBox="0 0 24 24" fill="none" stroke={cor} strokeWidth={1.9} strokeLinecap="round" strokeLinejoin="round">
      {nome === 'reservas' ? <Path d="M6 5h12a3 3 0 013 3v10a3 3 0 01-3 3H6a3 3 0 01-3-3V8a3 3 0 013-3z" /> : null}
      {nome === 'site' ? <Path d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /> : null}
      {nome === 'local' ? <Path d="M14.5 11a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z" /> : null}
      {TRACO[nome].map((d, i) => <Path key={i} d={d} />)}
    </Svg>
  );
}

export function IconeWhats({ tam = 22, cor }: { tam?: number; cor: string }) {
  return (
    <Svg width={tam} height={tam} viewBox="0 0 24 24" fill={cor}>
      <Path d="M20.52 3.48A11.82 11.82 0 0012.05 0C5.52 0 .21 5.31.21 11.84c0 2.08.54 4.11 1.57 5.9L0 24l6.43-1.69a11.83 11.83 0 005.62 1.43h.01c6.53 0 11.84-5.31 11.84-11.84 0-3.16-1.23-6.13-3.38-8.42zM12.06 21.7h-.01a9.8 9.8 0 01-4.99-1.36l-.36-.21-3.82 1 1.02-3.72-.24-.38a9.77 9.77 0 01-1.5-5.19c0-5.41 4.4-9.81 9.81-9.81 2.62 0 5.08 1.02 6.93 2.88a9.73 9.73 0 012.87 6.93c0 5.41-4.4 9.81-9.81 9.81zm5.38-7.34c-.29-.15-1.74-.86-2.01-.96-.27-.1-.47-.15-.67.15-.2.29-.77.96-.94 1.16-.17.2-.35.22-.64.08-.29-.15-1.23-.45-2.35-1.43-.87-.77-1.46-1.72-1.63-2.01-.17-.29-.02-.45.13-.59.13-.13.29-.35.44-.52.15-.17.2-.29.3-.49.1-.2.05-.37-.02-.52-.08-.15-.67-1.61-.91-2.2-.24-.57-.49-.49-.67-.5h-.57c-.2 0-.52.08-.79.37-.27.29-1.04 1.01-1.04 2.46 0 1.45 1.07 2.86 1.22 3.06.15.2 2.09 3.19 5.05 4.47.71.31 1.27.49 1.71.62.72.23 1.37.2 1.88.12.57-.08 1.74-.71 1.98-1.4.25-.69.25-1.28.17-1.4-.07-.12-.27-.2-.56-.35z" />
    </Svg>
  );
}
