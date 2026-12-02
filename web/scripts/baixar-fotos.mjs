// Baixa as fotos originais do cardápio do Marreco para web/public/fotos (sem recomprimir).
// Uso (na pasta web):  npm run fotos      · depois:  npx expo export --platform web
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const aqui = path.dirname(fileURLToPath(import.meta.url));
const menu = JSON.parse(fs.readFileSync(path.join(aqui, '../../backend/src/demo/menu.json'), 'utf8'));
const BASE = 'https://static.nossomenu.app/img/';
const destino = path.join(aqui, '../public/fotos');

const arquivos = new Set([menu.rodizioImagem, ...menu.categorias.map((c) => c.imagem), ...menu.itens.map((i) => i.foto).filter(Boolean)]);
const extras = [...menu.carrossel, menu.logo, 'logomarca_25_1777398674.png'];
const lista = [...new Set([...arquivos, ...extras])];

let ok = 0, existentes = 0;
const falhas = [];
async function baixar(arq) {
  const alvo = path.join(destino, arq);
  if (fs.existsSync(alvo) && fs.statSync(alvo).size > 0) { existentes++; return; }
  fs.mkdirSync(path.dirname(alvo), { recursive: true });
  const r = await fetch(BASE + arq);
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  fs.writeFileSync(alvo, Buffer.from(await r.arrayBuffer()));
  ok++;
}
const fila = [...lista];
await Promise.all(Array.from({ length: 6 }, async () => {
  while (fila.length) {
    const arq = fila.shift();
    try { await baixar(arq); } catch (e) { falhas.push(`${arq} (${e.message})`); }
  }
}));
console.log(`Fotos: ${ok} baixadas, ${existentes} já existiam, ${falhas.length} falhas, de ${lista.length}.`);
if (falhas.length) console.log('Falhas:\n' + falhas.join('\n'));
