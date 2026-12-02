export const soNumeros = (v: string, max = 99) => v.replace(/\D/g, '').slice(0, max);
/** só letras (com acento), espaço, apóstrofo, ponto e hífen */
export const soLetras = (v: string) => v.replace(/[^\p{L}'.\- ]/gu, '').replace(/^[^\p{L}]+/u, '');
/** (71) 99999-1234 — até 11 dígitos */
export function mascaraCelular(v: string) {
  const d = soNumeros(v, 11);
  if (d.length === 0) return '';
  if (d.length <= 2) return `(${d}`;
  if (d.length <= 7) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}
export const celularValido = (v: string) => /^\d{2}9\d{8}$/.test(soNumeros(v, 11));
