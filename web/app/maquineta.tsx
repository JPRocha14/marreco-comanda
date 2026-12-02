import { useCallback, useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, TextInput, View } from 'react-native';
import { Confirmacao } from '../src/Confirmacao';
import { brl } from '../src/format';
import { useAtualizando } from '../src/api';
import { ComandaDetalhada, FormaPagamento, MarrecoErro, Perfil, pos, Cardapio, ItemCardapio } from '../src/pos';
import { useTema } from '../src/tema';
import { cor, raio, sombra } from '../src/theme';
import { Text } from '../src/ui';

// Demonstração do app da maquineta. Toda a conversa com o servidor passa pelo SDK (src/pos.ts → ../sdk).
const FORMAS: { id: FormaPagamento; nome: string }[] = [
  { id: 'CREDITO', nome: 'Crédito' }, { id: 'DEBITO', nome: 'Débito' }, { id: 'PIX', nome: 'Pix' }, { id: 'DINHEIRO', nome: 'Dinheiro' },
];
const ROTULO = { NOVO: 'Enviado à cozinha', CONFIRMADO: 'Em preparo', SAIU: 'Indo até o cliente', CANCELADO: 'Cancelado' } as const;

type Tela = { nome: 'inicio' } | { nome: 'cadastro'; codigo: string; mesa?: number; aviso?: string } | { nome: 'comanda'; id: string };

export default function Maquineta() {
  useTema();
  const [tela, setTela] = useState<Tela>({ nome: 'inicio' });
  return (
    <View style={{ flex: 1, backgroundColor: cor.fundo }}>
      <View style={{ backgroundColor: cor.primaria, padding: 14, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text style={{ color: '#fff', fontWeight: '900', fontSize: 18 }}>Maquineta · Atendente</Text>
        {tela.nome !== 'inicio' ? (
          <Pressable onPress={() => setTela({ nome: 'inicio' })}><Text style={{ color: '#fff', fontWeight: '700' }}>Nova leitura</Text></Pressable>
        ) : null}
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14, maxWidth: 560, width: '100%', alignSelf: 'center' }}>
        {tela.nome === 'inicio' ? <Inicio ir={setTela} /> : null}
        {tela.nome === 'cadastro' ? <Cadastro tela={tela} ir={setTela} /> : null}
        {tela.nome === 'comanda' ? <ComandaTela id={tela.id} /> : null}
      </ScrollView>
    </View>
  );
}

function Campo({ rotulo, valor, onChange, teclado, dica }: { rotulo: string; valor: string; onChange: (v: string) => void; teclado?: 'numeric' | 'phone-pad'; dica?: string }) {
  return (
    <View style={{ gap: 4 }}>
      <Text style={{ fontWeight: '700', color: cor.tinta, fontSize: 13 }}>{rotulo}</Text>
      <TextInput value={valor} onChangeText={onChange} keyboardType={teclado} placeholder={dica} placeholderTextColor={cor.suave}
        style={{ backgroundColor: cor.cartao, borderWidth: 1, borderColor: cor.linha, borderRadius: 12, padding: 12, fontSize: 16, color: cor.tinta }} />
    </View>
  );
}

const Botao = ({ t, onPress, leve, desligado }: { t: string; onPress: () => void; leve?: boolean; desligado?: boolean }) => (
  <Pressable disabled={desligado} onPress={onPress} style={{ opacity: desligado ? 0.5 : 1, padding: 14, borderRadius: 12, alignItems: 'center', backgroundColor: leve ? 'transparent' : cor.primaria, borderWidth: leve ? 1 : 0, borderColor: cor.primariaTexto }}>
    <Text style={{ fontWeight: '900', color: leve ? cor.primariaTexto : '#fff' }}>{t}</Text>
  </Pressable>
);

function Passo({ valor, onChange, min = 1, max = 30 }: { valor: number; onChange: (n: number) => void; min?: number; max?: number }) {
  const b = (s: string, d: number) => (
    <Pressable onPress={() => onChange(Math.min(max, Math.max(min, valor + d)))} style={{ width: 34, height: 34, borderRadius: 17, borderWidth: 1, borderColor: cor.linha, alignItems: 'center', justifyContent: 'center', backgroundColor: cor.cartao }}>
      <Text style={{ fontWeight: '900', color: cor.tinta }}>{s}</Text>
    </Pressable>
  );
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>{b('−', -1)}<Text style={{ minWidth: 22, textAlign: 'center', fontWeight: '900', color: cor.tinta, fontSize: 16 }}>{valor}</Text>{b('+', 1)}</View>;
}

function Msg({ t }: { t: string | null }) {
  return t ? <View style={{ backgroundColor: cor.erroFundo, padding: 10, borderRadius: 10 }}><Text style={{ color: cor.erro, fontWeight: '700' }}>{t}</Text></View> : null;
}

/* ───────────── 1. ler o cartão ───────────── */
function Inicio({ ir }: { ir: (t: Tela) => void }) {
  const [codigo, setCodigo] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [buscando, setBuscando] = useState(false);
  async function buscar() {
    setBuscando(true); setMsg(null);
    try {
      const c = await pos.buscarComanda(codigo);
      ir(c.quitada ? { nome: 'cadastro', codigo, aviso: `A comanda ${c.numero} já foi paga. Cadastre o novo cliente para liberar o cartão.` } : { nome: 'comanda', id: c.id });
    } catch (e) {
      if (e instanceof MarrecoErro && e.codigo === 'COMANDA_NAO_CADASTRADA') ir({ nome: 'cadastro', codigo: String(e.detalhes?.numero ?? codigo) });
      else setMsg((e as Error).message);
    } finally { setBuscando(false); }
  }
  return (
    <>
      <Text style={{ fontSize: 20, fontWeight: '900', color: cor.tinta }}>Ler comanda</Text>
      <Text style={{ color: cor.suave }}>Escaneie o QR do cartão (aqui simulado: cole o link do QR) ou digite o número da comanda.</Text>
      <Campo rotulo="Número da comanda ou QR" valor={codigo} onChange={setCodigo} dica="Ex.: 12 ou 173" />
      <Msg t={msg} />
      <Botao t={buscando ? 'Buscando…' : 'Buscar comanda'} onPress={buscar} desligado={!codigo.trim() || buscando} />
      <Text style={{ color: cor.suave, fontSize: 12 }}>Para ver uma comanda já com pedidos, use 173 (a da demonstração).</Text>
    </>
  );
}

/* ───────────── 2. cadastro ───────────── */
function Cadastro({ tela, ir }: { tela: Extract<Tela, { nome: 'cadastro' }>; ir: (t: Tela) => void }) {
  const [perfis, setPerfis] = useState<Perfil[]>([]);
  const [codigo, setCodigo] = useState(tela.codigo);
  const [nome, setNome] = useState('');
  const [tel, setTel] = useState('');
  const [mesa, setMesa] = useState(tela.mesa ? String(tela.mesa) : '');
  const [perfil, setPerfil] = useState('');
  const [pessoas, setPessoas] = useState(1);
  const [msg, setMsg] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(tela.aviso ?? null);
  const [salvando, setSalvando] = useState(false);
  useEffect(() => { pos.perfis().then(setPerfis).catch((e) => setMsg(e.message)); }, []);

  async function salvar(outra: boolean) {
    setSalvando(true); setMsg(null);
    try {
      const c = await pos.cadastrarCliente({ codigo, nome, telefone: tel, mesa: Number(mesa), perfilId: perfil, pessoas });
      if (outra) {
        setOk(`Comanda ${c.numero} cadastrada para ${c.cliente}. Cadastre a próxima pessoa (comanda individual) na mesma mesa.`);
        setCodigo(''); setNome(''); setTel(''); setPessoas(1);
      } else ir({ nome: 'comanda', id: c.id });
    } catch (e) { setMsg((e as Error).message); } finally { setSalvando(false); }
  }
  const pronto = codigo.trim() && nome.trim() && tel.trim() && mesa.trim() && perfil;
  return (
    <>
      <Text style={{ fontSize: 20, fontWeight: '900', color: cor.tinta }}>Cadastrar cliente</Text>
      {ok ? <View style={{ backgroundColor: cor.okFundo, padding: 10, borderRadius: 10 }}><Text style={{ color: cor.ok, fontWeight: '700' }}>{ok}</Text></View> : null}
      <Campo rotulo="Número da comanda (ou QR)" valor={codigo} onChange={setCodigo} dica="Ex.: 12" />
      <Campo rotulo="Nome do cliente" valor={nome} onChange={setNome} />
      <Campo rotulo="Celular (com DDD)" valor={tel} onChange={setTel} teclado="phone-pad" dica="71 99999-1234" />
      <Campo rotulo="Mesa" valor={mesa} onChange={setMesa} teclado="numeric" />
      <Text style={{ fontWeight: '700', color: cor.tinta, fontSize: 13 }}>Tipo de rodízio</Text>
      {perfis.map((p) => (
        <Pressable key={p.id} onPress={() => setPerfil(p.id)} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8, padding: 12, borderRadius: 12, borderWidth: 2, borderColor: perfil === p.id ? cor.primariaTexto : cor.linha, backgroundColor: cor.cartao }}>
          <Text style={{ flex: 1, color: cor.tinta, fontWeight: '700' }}>{p.nome}</Text>
          <Text style={{ color: cor.tinta, fontWeight: '900' }}>{brl(p.precoCents)}</Text>
        </Pressable>
      ))}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <View style={{ flex: 1 }}>
          <Text style={{ fontWeight: '700', color: cor.tinta }}>Pessoas nesta comanda</Text>
          <Text style={{ color: cor.suave, fontSize: 12 }}>Quem vem junto e divide a comanda. Cada um com comanda própria: use “cadastrar outra pessoa”.</Text>
        </View>
        <Passo valor={pessoas} onChange={setPessoas} />
      </View>
      <Msg t={msg} />
      <Botao t={salvando ? 'Salvando…' : 'Cadastrar e abrir comanda'} onPress={() => salvar(false)} desligado={!pronto || salvando} />
      <Botao t="Cadastrar e adicionar outra pessoa (comanda individual)" leve onPress={() => salvar(true)} desligado={!pronto || salvando} />
    </>
  );
}

/* ───────────── 3. comanda ───────────── */
function ComandaTela({ id }: { id: string }) {
  const { dados: c, erro, recarregar } = useAtualizando(() => pos.comanda(id), 3000);
  const [aba, setAba] = useState<'pedidos' | 'lancar' | 'conta'>('pedidos');
  if (!c) return <Text style={{ color: cor.suave }}>{erro ? erro.message : 'Carregando…'}</Text>;
  async function pessoas(n: number) { try { await pos.definirPessoas(id, n); } catch { /* mostra no próximo ciclo */ } recarregar(); }
  return (
    <>
      <View style={{ backgroundColor: cor.cartao, borderRadius: raio, padding: 14, gap: 6, ...sombra }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <Text style={{ fontSize: 18, fontWeight: '900', color: cor.tinta }}>{c.cliente} · Comanda {c.numero}</Text>
          <Text style={{ color: cor.suave }}>Mesa {c.mesa}</Text>
        </View>
        <Text style={{ color: cor.suave }}>{c.perfil.nome}</Text>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Text style={{ color: cor.tinta, fontWeight: '700' }}>Pessoas na comanda</Text>
          <Passo valor={c.pessoas} onChange={pessoas} />
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {(['pedidos', 'lancar', 'conta'] as const).map((a) => (
          <Pressable key={a} onPress={() => setAba(a)} style={{ flex: 1, padding: 10, borderRadius: 10, alignItems: 'center', backgroundColor: aba === a ? cor.primaria : cor.cartao, borderWidth: 1, borderColor: aba === a ? cor.primaria : cor.linha }}>
            <Text style={{ fontWeight: '800', color: aba === a ? '#fff' : cor.tinta }}>{a === 'pedidos' ? 'Pedidos' : a === 'lancar' ? 'Lançar pedido' : 'Conta'}</Text>
          </Pressable>
        ))}
      </View>
      {aba === 'pedidos' ? <Pedidos c={c} /> : null}
      {aba === 'lancar' ? <Lancar c={c} depois={() => { recarregar(); setAba('pedidos'); }} /> : null}
      {aba === 'conta' ? <ContaAba c={c} recarregar={recarregar} /> : null}
    </>
  );
}

function Pedidos({ c }: { c: ComandaDetalhada }) {
  const { leva, pedidos } = c.estado;
  return (
    <>
      <Text style={{ color: cor.suave }}>Vagas do rodízio: {leva.emPreparo} de {leva.limite} em preparo · {leva.disponiveis === 1 ? '1 vaga livre' : `${leva.disponiveis} vagas livres`}</Text>
      {pedidos.length === 0 ? <Text style={{ color: cor.suave }}>Nenhum pedido ainda.</Text> : pedidos.map((p) => (
        <View key={p.id} style={{ backgroundColor: cor.cartao, borderRadius: raio, padding: 14, ...sombra }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={{ fontWeight: '800', color: cor.tinta }}>Pedido {p.numero}</Text>
            <Text style={{ fontWeight: '800', color: p.status === 'SAIU' ? cor.ok : p.status === 'CANCELADO' ? cor.erro : cor.alerta }}>{ROTULO[p.status]}</Text>
          </View>
          {p.itens.map((i, k) => (
            <View key={k}>
              {i.qtd - i.cancelada > 0 ? <Text style={{ color: cor.suave, marginTop: 4 }}>{i.qtd - i.cancelada}× {i.nome} · {ROTULO[i.status === 'CANCELADO' ? 'NOVO' : i.status]}</Text> : null}
              {i.cancelada > 0 ? <Text style={{ color: cor.erroTexto, marginTop: 4 }}><Text style={{ textDecorationLine: 'line-through', color: cor.erroTexto }}>{i.cancelada}× {i.nome}</Text>  (cancelado)</Text> : null}
            </View>
          ))}
        </View>
      ))}
    </>
  );
}

function Lancar({ c, depois }: { c: ComandaDetalhada; depois: () => void }) {
  const [card, setCard] = useState<Cardapio | null>(null);
  const [cat, setCat] = useState<string>('');
  const [busca, setBusca] = useState('');
  const [car, setCar] = useState<Record<string, number>>({});
  const [msg, setMsg] = useState<string | null>(null);
  const [conf, setConf] = useState(false);
  useEffect(() => { pos.cardapio(c.id).then((r) => { setCard(r); setCat(r.rodizio.secoes.length ? '__rodizio' : r.categorias[0]?.nome ?? ''); }).catch((e) => setMsg(e.message)); }, [c.id]);
  const itens = useMemo(() => new Map((card?.categorias ?? []).flatMap((x) => x.itens).map((i) => [i.id, i] as const)), [card]);
  const total = Object.values(car).reduce((s, q) => s + q, 0);
  const naLeva = Object.entries(car).reduce((s, [id, q]) => s + (itens.get(id)?.incluso ? q : 0), 0);
  const vagas = c.estado.leva.disponiveis;
  function mudar(i: ItemCardapio, d: number) {
    const novo = Math.max(0, (car[i.id] ?? 0) + d);
    if (d > 0 && i.incluso && naLeva >= vagas) { setMsg(vagas === 0 ? 'Todos os itens do rodízio estão em preparo. Assim que algum sair, libera.' : `Só cabem mais ${vagas} item(ns) do rodízio agora.`); return; }
    setMsg(null);
    setCar((x) => { const n = { ...x, [i.id]: novo }; if (!novo) delete n[i.id]; return n; });
  }
  async function enviar() {
    setConf(false);
    try { await pos.lancarPedido(c.id, Object.entries(car).map(([itemId, qtd]) => ({ itemId, qtd }))); setCar({}); depois(); } catch (e) { setMsg((e as Error).message); }
  }
  if (!card) return <Text style={{ color: cor.suave }}>{msg ?? 'Carregando cardápio…'}</Text>;
  const abas = [...(card.rodizio.secoes.length ? [{ id: '__rodizio', nome: 'Rodízio' }] : []), ...card.categorias.map((x) => ({ id: x.nome, nome: x.nome }))];
  const q = busca.trim().toLowerCase();
  const lista: ItemCardapio[] = q ? [...itens.values()].filter((i) => i.nome.toLowerCase().includes(q)) : cat === '__rodizio' ? card.rodizio.secoes.flatMap((s) => s.itens) : card.categorias.find((x) => x.nome === cat)?.itens ?? [];
  return (
    <>
      <Text style={{ color: cor.suave }}>{vagas === 1 ? '1 vaga' : `${vagas} vagas`} do rodízio livre{vagas === 1 ? '' : 's'} · mesmas regras do cliente.</Text>
      <TextInput value={busca} onChangeText={setBusca} placeholder="Buscar item" placeholderTextColor={cor.suave} style={{ backgroundColor: cor.cartao, borderWidth: 1, borderColor: cor.linha, borderRadius: 12, padding: 10, color: cor.tinta }} />
      {!q ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {abas.map((a) => (
              <Pressable key={a.id} onPress={() => setCat(a.id)} style={{ paddingHorizontal: 12, paddingVertical: 7, borderRadius: 16, backgroundColor: cat === a.id ? cor.primaria : cor.cartao, borderWidth: 1, borderColor: cat === a.id ? cor.primaria : cor.linha }}>
                <Text style={{ fontWeight: '700', color: cat === a.id ? '#fff' : cor.tinta }}>{a.nome}</Text>
              </Pressable>
            ))}
          </View>
        </ScrollView>
      ) : null}
      <Msg t={msg} />
      {lista.map((i) => (
        <View key={i.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: cor.cartao, borderRadius: 12, padding: 12 }}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontWeight: '700', color: cor.tinta }}>{i.nome}</Text>
            <Text style={{ color: i.incluso ? cor.ok : cor.suave, fontSize: 13, fontWeight: i.incluso ? '800' : '400' }}>{i.incluso ? 'Incluso no rodízio' : i.precoCents !== null ? brl(i.precoCents) : ''}</Text>
          </View>
          <Passo valor={car[i.id] ?? 0} min={0} max={20} onChange={(n) => mudar(i, n - (car[i.id] ?? 0))} />
        </View>
      ))}
      <Botao t={`Lançar pedido · ${total} ${total === 1 ? 'item' : 'itens'}`} onPress={() => setConf(true)} desligado={total === 0} />
      <Confirmacao aberto={conf} titulo="Lançar pedido?" texto={`Enviar para a cozinha e o bar, na comanda ${c.numero}?`} sim="Sim, lançar" voltar="Voltar"
        lista={Object.entries(car).map(([id, q2]) => `${q2}× ${itens.get(id)?.nome ?? ''}`)} aoConfirmar={enviar} aoFechar={() => setConf(false)} />
    </>
  );
}

/* ───────────── 4. conta e pagamento ───────────── */
function ContaAba({ c, recarregar }: { c: ComandaDetalhada; recarregar: () => void }) {
  const k = c.conta;
  const [pagando, setPagando] = useState(false);
  async function servico(v: 0 | 10) { try { await pos.definirServico(c.id, v); } catch { /* ignora */ } recarregar(); }
  return (
    <>
      <View style={{ backgroundColor: cor.cartao, borderRadius: raio, padding: 16, ...sombra, gap: 2 }}>
        <Linha t={`${k.rodizioNome}${k.pessoas > 1 ? ` × ${k.pessoas}` : ''}`} v={brl(k.baseCents)} />
        {k.linhas.filter((l) => !l.incluso).map((l, i) => <Linha key={i} t={`${l.qtd}× ${l.nome}`} v={brl(l.valorCents)} />)}
        <View style={{ height: 1, backgroundColor: cor.linha, marginVertical: 8 }} />
        <Linha t="Subtotal" v={brl(k.subtotalCents)} />
        <Linha t={k.taxaPct ? `Serviço (${k.taxaPct}%)` : 'Serviço (isento)'} v={brl(k.taxaCents)} />
        <Pressable onPress={() => servico(k.taxaPct ? 0 : 10)}><Text style={{ color: cor.primariaTexto, fontWeight: '700', fontSize: 13, paddingVertical: 4 }}>{k.taxaPct ? 'Retirar os 10% de serviço' : 'Cobrar os 10% de serviço'}</Text></Pressable>
        <View style={{ height: 1, backgroundColor: cor.linha, marginVertical: 8 }} />
        <Linha t="Total" v={brl(k.totalCents)} forte />
        {k.pagamentos.map((p) => <Linha key={p.id} t={`Pago · ${FORMAS.find((f) => f.id === p.forma)?.nome} (${p.descricao ?? ''})`} v={`− ${brl(p.valorCents)}`} />)}
        <Linha t="Falta pagar" v={brl(k.saldoCents)} forte />
      </View>
      {k.saldoCents > 0 ? <Botao t="Receber pagamento" onPress={() => setPagando(true)} /> : <Text style={{ color: cor.ok, fontWeight: '800' }}>Conta paga. O cartão fica livre quando for lido de novo para um novo cadastro.</Text>}
      {pagando ? <Pagar c={c} fechar={() => { setPagando(false); recarregar(); }} /> : null}
    </>
  );
}

function Linha({ t, v, forte }: { t: string; v: string; forte?: boolean }) {
  const f = { fontWeight: forte ? ('900' as const) : ('500' as const), color: cor.tinta, fontSize: forte ? 18 : 15 };
  return <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 2 }}><Text style={[f, { flex: 1, paddingRight: 8 }]}>{t}</Text><Text style={f}>{v}</Text></View>;
}

function Pagar({ c, fechar }: { c: ComandaDetalhada; fechar: () => void }) {
  const k = c.conta;
  const [forma, setForma] = useState<FormaPagamento | null>(null);
  const [modo, setModo] = useState<'total' | 'partes' | 'itens'>('total');
  const [partes, setPartes] = useState(2);
  const linhas = useMemo(() => [
    { nome: k.rodizioNome, max: k.pessoas, unit: c.perfil.precoCents },
    ...k.linhas.filter((l) => !l.incluso && l.qtd > 0).map((l) => ({ nome: l.nome, max: l.qtd, unit: Math.round(l.valorCents / l.qtd) })),
  ], [k, c.perfil.precoCents]);
  const [sel, setSel] = useState<Record<string, number>>({});
  const [msg, setMsg] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const itens = linhas.filter((l) => (sel[l.nome] ?? 0) > 0).map((l) => ({ nome: l.nome, qtd: sel[l.nome], precoUnitCents: l.unit }));
  const sub = itens.reduce((s, i) => s + i.precoUnitCents * i.qtd, 0);
  const valor = modo === 'total' ? k.saldoCents : modo === 'partes' ? Math.min(k.saldoCents, Math.round(k.totalCents / partes)) : Math.min(k.saldoCents, sub + Math.round((sub * k.taxaPct) / 100));
  const confirmar = useCallback(async () => {
    if (!forma) return;
    setEnviando(true); setMsg(null);
    try {
      await pos.pagar(c.id, modo === 'total' ? { forma, modo } : modo === 'partes' ? { forma, modo, partes } : { forma, modo, itens });
      fechar();
    } catch (e) { setMsg((e as Error).message); } finally { setEnviando(false); }
  }, [forma, modo, partes, itens, c.id, fechar]);
  const chip = (ativo: boolean, t: string, on: () => void) => (
    <Pressable onPress={on} style={{ paddingHorizontal: 14, paddingVertical: 9, borderRadius: 18, backgroundColor: ativo ? cor.primaria : cor.cartao, borderWidth: 1, borderColor: ativo ? cor.primaria : cor.linha }}>
      <Text style={{ fontWeight: '800', color: ativo ? '#fff' : cor.tinta }}>{t}</Text>
    </Pressable>
  );
  return (
    <Modal transparent animationType="fade" onRequestClose={fechar}>
      <Pressable onPress={fechar} style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.3)', justifyContent: 'center', padding: 16 }}>
        <Pressable onPress={() => {}} style={{ backgroundColor: cor.fundo, borderRadius: raio, padding: 16, maxHeight: '92%', maxWidth: 520, width: '100%', alignSelf: 'center', ...sombra }}>
          <ScrollView contentContainerStyle={{ gap: 12 }}>
            <Text style={{ fontSize: 18, fontWeight: '900', color: cor.tinta }}>Receber pagamento</Text>
            <Text style={{ fontWeight: '700', color: cor.tinta }}>Forma de pagamento</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{FORMAS.map((f) => chip(forma === f.id, f.nome, () => setForma(f.id)))}</View>
            <Text style={{ fontWeight: '700', color: cor.tinta }}>O que será pago</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {chip(modo === 'total', 'Conta toda', () => setModo('total'))}
              {chip(modo === 'partes', 'Partes iguais', () => setModo('partes'))}
              {chip(modo === 'itens', 'Por itens', () => setModo('itens'))}
            </View>
            {modo === 'partes' ? <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><Text style={{ color: cor.tinta }}>Dividir em quantas partes?</Text><Passo valor={partes} min={2} onChange={setPartes} /></View> : null}
            {modo === 'itens' ? linhas.map((l) => (
              <View key={l.nome} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Text style={{ flex: 1, color: cor.tinta }}>{l.nome} · {brl(l.unit)}</Text>
                <Passo valor={sel[l.nome] ?? 0} min={0} max={l.max} onChange={(n) => setSel((x) => ({ ...x, [l.nome]: n }))} />
              </View>
            )) : null}
            <View style={{ backgroundColor: cor.cartao, borderRadius: 12, padding: 12 }}>
              <Linha t="Valor desta cobrança" v={brl(valor)} forte />
              {modo === 'itens' && k.taxaPct ? <Text style={{ color: cor.suave, fontSize: 12 }}>Inclui {k.taxaPct}% de serviço.</Text> : null}
            </View>
            <Msg t={msg} />
            <Botao t={enviando ? 'Registrando…' : `Confirmar ${brl(valor)}`} onPress={confirmar} desligado={!forma || valor <= 0 || enviando} />
            <Botao t="Cancelar" leve onPress={fechar} />
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
