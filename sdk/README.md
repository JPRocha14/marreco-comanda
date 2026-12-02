# @marreco/pos-sdk

SDK do atendente (maquineta) do O Marreco. Não tem tela: o app da maquineta o importa.

```ts
import { MarrecoPOS, MarrecoErro } from '@marreco/pos-sdk';

const pos = new MarrecoPOS({ baseUrl: 'https://SEU-APP.onrender.com' });

// 1. ler o cartão (QR ou número)
try {
  const comanda = await pos.buscarComanda('12');
} catch (e) {
  if (e instanceof MarrecoErro && e.codigo === 'COMANDA_NAO_CADASTRADA') {
    // abrir o cadastro com e.detalhes.numero
  }
}

// 2. cadastrar o cliente
const c = await pos.cadastrarCliente({ codigo: '12', nome: 'Maria', telefone: '71999991234', mesa: 7, pessoas: [{ perfilId: 'mini-fritas' }, { perfilId: null }] }); // 2 pessoas: uma com rodízio, outra sem

// 3. lançar pedido, ver a conta e pagar
const cardapio = await pos.cardapio(c.id);
await pos.lancarPedido(c.id, [{ itemId: cardapio.rodizio.secoes[0].itens[0].id, qtd: 2 }]);
await pos.pagar(c.id, { forma: 'PIX', modo: 'valor', valorCents: 10000 }); // também: 'total', 'partes', 'itens'
```

Funções: `listarComandas`, `perfis`, `buscarComanda`, `cadastrarCliente`, `comanda`, `definirPessoas`, `definirServico`, `cardapio`, `lancarPedido`, `pagar`.
Erros vêm como `MarrecoErro` com `codigo` (ex.: `CARTAO_EM_USO`, `LEVA_CHEIA`, `SEM_SALDO`).

Na demo o app web `/maquineta` usa este SDK. Em uma maquineta real o SDK seria embutido no app Android do adquirente; a cobrança no cartão é feita pelo SDK do adquirente (a definir).
