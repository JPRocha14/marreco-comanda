// Paleta extraída da logo do Marreco: verde-musgo #526758, mostarda #CEB330, off-white #DBD9CA.
// `cor` é mutável: o modo claro/escuro troca os valores e as telas se redesenham (ver tema.tsx).
const claro = {
  fundo: '#F5F3EA', cartao: '#FFFFFF', tinta: '#1F2A23', suave: '#6B756D', linha: '#DBD9CA',
  primaria: '#526758', primariaTexto: '#526758', destaque: '#CEB330',
  ok: '#2E7D4F', alerta: '#B45309', erro: '#B42318',
  okFundo: '#DCFAE6', alertaFundo: '#FEF0C7', erroFundo: '#FEE4E2', bolaNova: '#4A7FB5', bolaConfirmada: '#E3B505', erroSuave: '#FDF1F0', erroTexto: '#C4574D',
  cozinha: '#526758', bar: '#8A6D12', sobreVerde: '#E8EDE9', sobreImagem: 'rgba(31,42,35,0.55)',
};
const escuro: typeof claro = {
  fundo: '#14191A', cartao: '#1D2426', tinta: '#EDEFE9', suave: '#9AA59C', linha: '#2D3835',
  primaria: '#526758', primariaTexto: '#8FB59B', destaque: '#CEB330',
  ok: '#6FCF97', alerta: '#F2B35E', erro: '#F28B82',
  okFundo: '#1C3326', alertaFundo: '#3A2E12', erroFundo: '#3B1D1B', bolaNova: '#7FB0E0', bolaConfirmada: '#F5C842', erroSuave: '#2A1F1E', erroTexto: '#D9928C',
  cozinha: '#526758', bar: '#8A6D12', sobreVerde: '#E8EDE9', sobreImagem: 'rgba(10,14,12,0.6)',
};
export type Modo = 'claro' | 'escuro';
export const cor = { ...claro };
export function aplicarModo(modo: Modo) { Object.assign(cor, modo === 'escuro' ? escuro : claro); }
export const raio = 16;
export const sombra = { shadowColor: '#000', shadowOpacity: 0.07, shadowRadius: 10, shadowOffset: { width: 0, height: 3 } } as const;
