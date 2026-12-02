/**
 * SDK do atendente — O Marreco.
 *
 * Pacote sem tela: quem tem a tela (o app da maquineta) importa este SDK e chama as funções.
 * Só depende de `fetch`, que existe em navegadores, Android WebView e React Native.
 *
 *   const pos = new MarrecoPOS({ baseUrl: 'https://marreco-comanda.onrender.com' });
 *   const comanda = await pos.cadastrarCliente({ codigo: '12', nome: 'Maria', telefone: '71999991234', mesa: 7, perfilId: 'mini-fritas' });
 */

export type FormaPagamento = 'CREDITO' | 'DEBITO' | 'PIX' | 'DINHEIRO';
export type StatusPedido = 'NOVO' | 'CONFIRMADO' | 'SAIU' | 'CANCELADO';

export interface Perfil { id: string; nome: string; precoCents: number }

export interface LinhaConta { nome: string; qtd: number; valorCents: number; incluso: boolean }
export interface PagamentoRegistrado { id: string; forma: FormaPagamento; valorCents: number; descricao: string | null; criadoEm?: string }
export interface LinhaRodizio { nome: string; qtd: number; precoCents: number }
export interface Conta {
  rodizioNome: string; rodizios: LinhaRodizio[]; pessoas: number; baseCents: number; extrasCents: number; subtotalCents: number;
  taxaPct: number; taxaCents: number; totalCents: number; linhas: LinhaConta[];
  pagoCents: number; saldoCents: number; pagamentos: PagamentoRegistrado[];
}

/** Uma pessoa da comanda. `perfilId` vazio = não consome rodízio. */
export interface Pessoa { perfilId: string | null }
export interface PessoaDaComanda extends Pessoa { perfilNome: string | null; precoCents: number }

export interface Comanda {
  id: string; numero: number; qrToken: string; mesa: number; cliente: string; telefoneFinal: string; telefone: string | null;
  pessoas: number; pessoasLista: PessoaDaComanda[]; taxaPct: number; qtdPedidos: number; conta: Conta;
  /** true quando já foi paga por inteiro: ler o cartão de novo permite cadastrar outro cliente */
  quitada: boolean;
}

export type CartaoDoPainel =
  | { numero: number; ativa: false }
  | { numero: number; ativa: true; comandaId: string; cliente: string; mesa: number; pessoas: number; totalCents: number; saldoCents: number; quitada: boolean; qtdPedidos: number; desde: string };
export interface Painel { totalCartoes: number; ativas: number; livres: number; cartoes: CartaoDoPainel[] }

export interface ItemCardapio {
  id: string; nome: string; descricao: string | null; categoria: string; precoCents: number | null;
  incluso: boolean; maxPorPessoaRodizio: number | null; foto: string | null;
}
export interface Cardapio {
  rodizio: { perfilId: string | null; nome: string; precoCents: number; secoes: { titulo: string; itens: ItemCardapio[] }[] };
  categorias: { nome: string; itens: ItemCardapio[] }[];
}

export interface PedidoDaComanda {
  id: string; numero: number; status: StatusPedido;
  itens: { itemId: string; nome: string; qtd: number; cancelada: number; incluso: boolean; status: StatusPedido }[];
}
export interface ComandaDetalhada extends Comanda {
  estado: { leva: { limite: number; emPreparo: number; novos: number; confirmados: number; disponiveis: number }; pedidos: PedidoDaComanda[] };
}

export interface NovoCadastro {
  /** número impresso no cartão ("12") ou o conteúdo lido no QR (link ou "c-12") */
  codigo: string; nome: string; telefone: string; mesa: number;
  /** a primeira pessoa é o titular; cada uma com o seu rodízio (ou nenhum) */
  pessoas: Pessoa[];
}
export interface ItemPedido { itemId: string; qtd: number }
export type Pagamento =
  | { forma: FormaPagamento; modo: 'total' }
  | { forma: FormaPagamento; modo: 'partes'; partes: number }
  | { forma: FormaPagamento; modo: 'valor'; valorCents: number }
  | { forma: FormaPagamento; modo: 'itens'; itens: { nome: string; qtd: number; precoUnitCents: number }[] };

export class MarrecoErro extends Error {
  constructor(public readonly codigo: string, mensagem: string, public readonly status: number, public readonly detalhes?: Record<string, unknown>) {
    super(mensagem);
    this.name = 'MarrecoErro';
  }
}

export interface Opcoes {
  baseUrl: string;
  /** para testes ou ambientes sem `fetch` global */
  fetch?: typeof fetch;
}

export class MarrecoPOS {
  private readonly base: string;
  private readonly f: typeof fetch;

  constructor(op: Opcoes) {
    this.base = op.baseUrl.replace(/\/+$/, '');
    this.f = op.fetch ?? ((...a) => fetch(...a));
  }

  private async chamar<T>(metodo: string, caminho: string, corpo?: unknown): Promise<T> {
    let r: Response;
    try {
      r = await this.f(`${this.base}/api/pos${caminho}`, {
        method: metodo,
        headers: corpo ? { 'content-type': 'application/json' } : undefined,
        body: corpo ? JSON.stringify(corpo) : undefined,
      });
    } catch {
      throw new MarrecoErro('SEM_CONEXAO', 'Sem conexão com o servidor.', 0);
    }
    const dados = await r.json().catch(() => ({}));
    if (!r.ok) throw new MarrecoErro(dados.codigo ?? 'ERRO', dados.mensagem ?? dados.message ?? 'Erro inesperado.', r.status, dados);
    return dados as T;
  }

  /** Painel: todos os cartões de comanda, ativos e livres. */
  listarComandas() { return this.chamar<Painel>('GET', '/comandas'); }

  /** Tipos de rodízio disponíveis para o cadastro. */
  perfis() { return this.chamar<Perfil[]>('GET', '/perfis'); }

  /**
   * Lê o cartão (QR ou número). Se o cartão ainda não tem cliente, lança MarrecoErro com
   * `codigo === 'COMANDA_NAO_CADASTRADA'` e `detalhes.numero`, para abrir o cadastro.
   */
  buscarComanda(codigo: string) { return this.chamar<Comanda>('GET', `/comandas/buscar?codigo=${encodeURIComponent(codigo)}`); }

  /** Cadastra o cliente e vincula ao cartão. Cartão já quitado é liberado para o novo cliente. */
  cadastrarCliente(c: NovoCadastro) { return this.chamar<Comanda>('POST', '/comandas', c); }

  comanda(id: string) { return this.chamar<ComandaDetalhada>('GET', `/comandas/${id}`); }

  /** Define quem está na comanda e o rodízio de cada um (muda o tipo de cliente, soma ou tira pessoas). */
  definirPessoas(id: string, pessoas: Pessoa[]) { return this.chamar<Comanda>('PATCH', `/comandas/${id}`, { pessoas }); }

  /** Cobra ou isenta os 10% de serviço. */
  definirServico(id: string, taxaPct: 0 | 10) { return this.chamar<Comanda>('PATCH', `/comandas/${id}`, { taxaPct }); }

  cardapio(id: string) { return this.chamar<Cardapio>('GET', `/comandas/${id}/cardapio`); }

  /** Lança um pedido pelo atendente. Vale a mesma regra de vagas do rodízio que vale para o cliente. */
  lancarPedido(id: string, itens: ItemPedido[]) { return this.chamar<{ pedidoId: string; numero: number }>('POST', `/comandas/${id}/pedidos`, { itens }); }

  /** Registra um pagamento (conta toda, partes iguais ou itens escolhidos). A comanda segue aberta enquanto houver consumo. */
  pagar(id: string, p: Pagamento) { return this.chamar<{ pagamento: PagamentoRegistrado; resumo: Comanda }>('POST', `/comandas/${id}/pagamentos`, p); }
}
