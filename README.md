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
7. cozinha confirma e marca **Saiu** → vaga liberada → 8. pedir de novo e ver a conta (R$ 91,19) →
9. pedir um item fora do rodízio (ex.: Pepsi Lata) → conta sobe para R$ 102,08 e o pedido vai para a tela do **bar**.

"Reiniciar demo" (rodapé da cozinha) volta a comanda ao começo. Teste do roteiro pela API: `bash backend/scripts/roteiro.sh`.

## Regras implementadas
Vagas = 4 itens em preparo × pessoas, pedidas aos poucos (1 agora, mais depois); cada item que a cozinha marca "saiu" libera uma vaga · primeiro pedido enviado vence (1 pessoa, vários celulares) · taxa de serviço de 10% · linguiça de costela: 1 por pessoa · 5 tentativas erradas bloqueiam (15 min, a confirmar) · itens fora do rodízio nunca são bloqueados · roteamento cozinha/bar por categoria.

## Registro de eventos
Cada ação grava uma linha em `Evento` (qr_escaneado, validacao_ok/erro, leva_enviada, item_fora_enviado, pedido_recusado, pedido_confirmado, pedido_saiu, conta_consultada) com mesa, comanda, tela e horário. Sem painel e sem dado pessoal; base para o plano de dados pós-MVP.

## Pendências
nomes dos 4 pastéis doces (provisórios) · duração do bloqueio · se "saiu" libera uma vaga por item (regra atual) · hospedagem (`render.yaml` pronto; Neon para o banco).

## Fotos e ícone
As fotos dos itens são as do cardápio do Marreco (137 itens têm foto; os demais não têm no site). `cd web && npm run fotos` baixa os arquivos originais, sem recomprimir, para `web/public/fotos`; sem esse passo a tela busca as fotos direto do site. O ícone da aba é a logomarca do cardápio.

## Cabeçalho e menu lateral (igual ao site do cardápio)
Logo, ☰ à esquerda da busca, busca de produtos, Aa (tamanho do texto, claro/escuro), idioma (pt-BR, pt-PT, en, es, fr, de), Instagram e compartilhar (no celular ficam no menu lateral), carrossel de fotos e menu lateral com Cardápio, Reservas, Delivery, WhatsApp, endereço, localização e horários. Tradução cobre a interface e os nomes das categorias; nomes e descrições dos itens ficam no texto original. Rode `npm run fotos` para baixar o carrossel e a logo.

## Cancelamento, cronômetro e migration 0002
- Cozinha e bar: cronômetro mm:ss por pedido (amarelo/vermelho: Novos 2/3 min; Em preparo 7/10 min após confirmar), botão "Cancelar pedido" (vale até em "Saíram") e coluna "Cancelados".
- Cancelado sai da conta, libera a vaga do rodízio e aparece como "Cancelado" para o cliente. Só a equipe cancela.
- Cliente: "Repetir pedido" e pop-up de confirmação ao enviar/repetir.
- **Banco:** rode `npx prisma migrate deploy` (migration `0002_cancelamento`).

- **Migration 0003** (`0003_cancelar_item`): cancelamento parcial por item (ex.: 2 de 5). Na cozinha/bar, clicar no pedido abre os itens com "Cancelar" e seletor de quantidade.

## Maquineta: SDK e cadastro (migration 0004)
- `sdk/` — SDK TypeScript (`@marreco/pos-sdk`) do atendente: cadastro, leitura de cartão (QR ou número), pessoas, pedidos, conta e pagamento. Sem tela.
- `/maquineta` — app web que simula a maquineta e usa o SDK.
- Cartão físico: número na frente; o QR atrás deve apontar para `PUBLIC_URL/c/c-<número>` (ex.: `/c/c-12`). O cliente entra com os 4 últimos dígitos do celular cadastrado.
- O celular completo é guardado no cadastro (o cliente continua validando com os 4 últimos dígitos).
- Pagamento: crédito, débito, Pix ou dinheiro; conta toda, partes iguais ou por itens; serviço de 10% pode ser retirado. Cartão quitado é liberado quando lido de novo para um novo cadastro.
- Rodar a migration: `npx prisma migrate deploy` (no Render é automático).
- **Migration 0006**: rodízio por pessoa dentro da comanda (cada pessoa com seu rodízio ou sem rodízio). No `/maquineta`: leitor de QR pela câmera (HTTPS ou localhost), máscaras de celular/mesa/nome e pagamento por valor escolhido.

## Painel de comandas (maquineta)
Tela **Comandas** na maquineta (`/maquineta`): mostra os cartões 1–10 (`TOTAL_CARTOES`, padrão 10), ativos e livres, com filtro. Na demonstração, as comandas 4 e 7 vêm ativas (clientes fictícios) e as outras 8 livres. Comanda totalmente paga já aparece como livre. Tocar numa ativa abre a comanda; numa livre abre o cadastro. API: `GET /api/pos/comandas`; SDK: `listarComandas()`.

## Item do rodízio × item avulso
O mesmo produto (ex.: Mini Burger Lord) existe em dois lugares do cardápio e são itens diferentes: na aba do rodízio (id `r:<id>`, sem custo extra, ocupa vaga da leva e respeita os limites) e na aba de categoria (id `<id>`, sempre cobrado pelo preço, não ocupa vaga). Itens sem preço (só existem no rodízio) não aparecem nas categorias. O cliente sem rodízio só vê os itens avulsos.
