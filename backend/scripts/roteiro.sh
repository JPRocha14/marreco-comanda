#!/usr/bin/env bash
# Roteiro da demo pela API. Uso: bash scripts/roteiro.sh [http://localhost:3000]
B=${1:-http://localhost:3000}
j() { node -e "let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{const o=JSON.parse(s);console.log(eval('o'+process.argv[1]))})" "$1"; }
post() { curl -s -X POST "$B$1" -H 'content-type: application/json' ${S:+-H "x-sessao: $S"} -d "$2"; }
get() { curl -s "$B$1" ${S:+-H "x-sessao: $S"}; }
echo "0 reiniciar:  $(post /api/demo/reiniciar '{}')"
echo "1 QR:         $(get /api/qr/demo-mesa-14)"
echo "2 dígitos errados: $(post /api/validar '{"qrToken":"demo-mesa-14","digitos":"1111"}')"
S=$(post /api/validar '{"qrToken":"demo-mesa-14","digitos":"4444"}' | j .sessao); echo "2 validado:   sessão ${S:0:8}…"
echo "3 cardápio:   $(get /api/cardapio | j '.categorias.length') categorias; 1ª = $(get /api/cardapio | j '.categorias[0].nome')"
M=$(get /api/cardapio | j '.rodizio.secoes[0].itens.slice(0,2).map(i=>i.id).join(",")'); A=${M%,*}; Bm=${M#*,}
echo "4 pede só 1:   $(post /api/pedidos "{\"itens\":[{\"itemId\":\"$A\",\"qtd\":1}]}")"
echo "5 cozinha:    $(get /api/estacoes/cozinha/tickets | j '.novos.map(t=>"mesa "+t.mesa+" "+t.cliente+": "+t.itens.map(i=>i.qtd+"x "+i.nome).join(", ")).join(" | ")')"
echo "6 depois pede mais 3: $(post /api/pedidos "{\"itens\":[{\"itemId\":\"$Bm\",\"qtd\":3}]}" | j .numero)  vagas: $(get /api/comanda | j '.leva.disponiveis') (esperado 0)"
echo "6 com 4 em preparo, pedir mais: $(post /api/pedidos "{\"itens\":[{\"itemId\":\"$A\",\"qtd\":1}]}" | j .codigo)  (esperado LEVA_CHEIA)"
T=$(get /api/estacoes/cozinha/tickets | j '.novos[0].id')
echo "7 confirma:   $(post /api/tickets/$T/confirmar '{}')"
echo "7 saiu (1 item): $(post /api/tickets/$T/saiu '{}')  vagas: $(get /api/comanda | j '.leva.disponiveis') (esperado 1)"
echo "8 pede 1 que liberou: $(post /api/pedidos "{\"itens\":[{\"itemId\":\"$A\",\"qtd\":1}]}" | j .numero)"
echo "8 conta:      $(get /api/conta)"
PEPSI=$(get /api/cardapio | j '.categorias.find(c=>c.nome=="Não Alcoólicos").itens.find(i=>/pepsi/i.test(i.nome)).id')
echo "9 fora do rodízio: $(post /api/pedidos "{\"itens\":[{\"itemId\":\"$PEPSI\",\"qtd\":1}]}")"
echo "9 conta:      $(get /api/conta | j '.totalCents')  (esperado 10208)"
echo "bar:          $(get /api/estacoes/bar/tickets | j '.novos.map(t=>t.itens.map(i=>i.nome).join()).join("|")')"
TB=$(get /api/estacoes/bar/tickets | j '.novos[0].id')
echo "10 cancela a Pepsi (bar): $(post /api/tickets/$TB/cancelar '{}')"
echo "10 conta sem a Pepsi: $(get /api/conta | j '.totalCents')  (esperado 9119, volta ao valor sem a Pepsi)"
echo "10 cliente vê: $(get /api/comanda | j '.pedidos.map(p=>p.numero+":"+p.status).join(" ")')"
echo "10 coluna Cancelados do bar: $(get /api/estacoes/bar/tickets | j '.cancelados.length')"
echo "11 cancela de novo (erro): $(post /api/tickets/$TB/cancelar '{}' | j .codigo)"
