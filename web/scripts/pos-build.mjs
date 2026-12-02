// Ajusta o index.html gerado pelo Expo: idioma, ícone da aba (o mesmo do cardápio do Marreco) e cor do tema.
import fs from 'node:fs';
const arq = new URL('../dist/index.html', import.meta.url);
const ICONE = 'https://static.nossomenu.app/img/logomarca_25_1777398674.png';
let html = fs.readFileSync(arq, 'utf8');
html = html.replace('<html lang="en">', '<html lang="pt-BR">');
if (!html.includes('rel="icon"')) {
  html = html.replace('</title>', `</title>\n    <link rel="icon" type="image/png" href="${ICONE}" />\n    <link rel="apple-touch-icon" href="${ICONE}" />\n    <meta name="theme-color" content="#526758" />`);
}
fs.writeFileSync(arq, html);
console.log('index.html ajustado');
