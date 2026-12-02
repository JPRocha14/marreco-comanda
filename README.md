# O Marreco · Comanda digital (MVP de demonstração)

Casca funcional para apresentar a comanda digital do rodízio de mini burger. Dados fictícios: Mesa 14, João Pedro, telefone final **4444**, perfil Rodízio Mini Burger + Entradinhas.

Stack (a mesma do DoaMed): Expo (React Native web) + NestJS + Prisma + Postgres. Um serviço só: a API também entrega as telas.

## Rodar localmente
```bash
# 1) Postgres (qualquer um) e a variável de conexão
export DATABASE_URL=postgresql://usuario:senha@localhost:5432/marreco

# 2) Telas
cd web && npm install && npm run fotos && npm run build

# 3) API (aplica as migrações, carrega cardápio e comanda demo, serve as telas)
cd ../backend && npm install && npm run build && npm run start:render
```
Abra `http://localhost:3000` (página do apresentador). `/qr` mostra o QR da comanda; `/cozinha` e `/bar` são as telas de preparo.

## Roteiro da demo
1. Escanear o QR (`/qr`) no celular → 2. digitar `4444` → 3. cardápio do rodízio → 4. pedir 4 itens →
5. a cozinha (notebook) vê o pedido → 6. pedir mais → erro "aguarde o pedido anterior" →
7. cozinha confirma e marca **Saiu** → leva liberada → 8. pedir de novo e ver a conta (R$ 91,19) →
9. pedir um item fora do rodízio (ex.: Pepsi Lata) → conta sobe para R$ 102,08 e o pedido vai para a tela do **bar**.

"Reiniciar demo" (rodapé da cozinha) volta a comanda ao começo. Teste do roteiro pela API: `bash backend/scripts/roteiro.sh`.

## Regras implementadas
Leva = 4 itens × pessoas · próxima leva liberada quando a cozinha marca "saiu" · primeiro pedido enviado vence (1 pessoa, vários celulares) · taxa de serviço de 10% · linguiça de costela: 1 por pessoa · 5 tentativas erradas bloqueiam (15 min, a confirmar) · itens fora do rodízio nunca são bloqueados · roteamento cozinha/bar por categoria.

## Registro de eventos
Cada ação grava uma linha em `Evento` (qr_escaneado, validacao_ok/erro, leva_enviada, item_fora_enviado, pedido_recusado, pedido_confirmado, pedido_saiu, conta_consultada) com mesa, comanda, tela e horário. Sem painel e sem dado pessoal; base para o plano de dados pós-MVP.

## Pendências
nomes dos 4 pastéis doces (provisórios) · duração do bloqueio · se "saiu" libera a próxima leva · hospedagem (`render.yaml` pronto; Neon para o banco).

## Fotos e ícone
As fotos dos itens são as do cardápio do Marreco (137 itens têm foto; os demais não têm no site). `cd web && npm run fotos` baixa os arquivos originais, sem recomprimir, para `web/public/fotos`; sem esse passo a tela busca as fotos direto do site. O ícone da aba é a logomarca do cardápio.
