import { useCallback, useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, TextInput, View } from 'react-native';
import { celularValido, mascaraCelular, soLetras, soNumeros } from '../src/mascaras';
import { QrScanner } from '../src/QrScanner';
import { Confirmacao } from '../src/Confirmacao';
import { brl } from '../src/format';
import { useAtualizando } from '../src/api';
import { CartaoDoPainel, ComandaDetalhada, FormaPagamento, MarrecoErro, Perfil, Pessoa, pos, Cardapio, ItemCardapio } from '../src/pos';
import { useTema } from '../src/tema';
import { cor, raio, sombra } from '../src/theme';
import { Text } from '../src/ui';

// Demonstração do app da maquineta. Toda a conversa com o servidor passa pelo SDK (src/pos.ts → ../sdk).
const FORMAS: { id: FormaPagamento; nome: string }[] = [
  { id: 'CREDITO', nome: 'Crédito' }, { id: 'DEBITO', nome: 'Débito' }, { id: 'PIX', nome: 'Pix' }, { id: 'DINHEIRO', nome: 'Dinheiro' },
];
const ROTULO = { NOVO: 'Enviado à cozinha', CONFIRMADO: 'Em preparo', SAIU: 'Indo até o cliente', CANCELADO: 'Cancelado' } as const;

type Tela = { nome: 'inicio' } | { nome: 'painel' } | { nome: 'cadastro'; codigo: string; mesa?: number; aviso?: string } | { nome: 'comanda'; id: string };

export default function Maquineta() {
  useTema();
  const [tela, setTela] = useState<Tela>({ nome: 'inicio' });
  return (
    <View style={{ flex: 1, backgroundColor: cor.fundo }}>
      <View style={{ backgroundColor: cor.primaria, padding: 14, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text style={{ color: '#fff', fontWeight: '900', fontSize: 18 }}>Maquineta · Atendente</Text>
        <View style={{ flexDirection: 'row', gap: 16 }}>
          {tela.nome !== 'painel' ? <Pressable onPress={() => setTela({ nome: 'painel' })}><Text style={{ color: '#fff', fontWeight: '700' }}>Comandas</Text></Pressable> : null}
          {tela.nome !== 'inicio' ? <Pressable onPress={() => setTela({ nome: 'inicio' })}><Text style={{ color: '#fff', fontWeight: '700' }}>Nova leitura</Text></Pressable> : null}
        </View>
      </View>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14, maxWidth: 560, width: '100%', alignSelf: 'center' }}>
        {tela.nome === 'inicio' ? <Inicio ir={setTela} /> : null}
        {tela.nome === 'painel' ? <Painel ir={setTela} /> : null}
        {tela.nome === 'cadastro' ? <Cadastro tela={tela} ir={setTela} /> : null}
        {tela.nome === 'comanda' ? <ComandaTela id={tela.id} /> : null}
      </ScrollView>
    </View>
  );
}

function Campo({ rotulo, valor, onChange, teclado, dica, max }: { rotulo: string; valor: string; onChange: (v: string) => void; teclado?: 'numeric' | 'phone-pad'; dica?: string; max?: number }) {
  return (
    <View style={{ gap: 4 }}>
      <Text style={{ fontWeight: '700', color: cor.tinta, fontSize: 13 }}>{rotulo}</Text>
      <TextInput value={valor} onChangeText={onChange} keyboardType={teclado} inputMode={teclado === 'numeric' ? 'numeric' : teclado === 'phone-pad' ? 'tel' : undefined} maxLength={max} placeholder={dica} placeholderTextColor={cor.suave}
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

function Chave({ ligado, onChange }: { ligado: boolean; onChange: (v: boolean) => void }) {
  return (
    <Pressable onPress={() => onChange(!ligado)} accessibilityRole="switch" accessibilityState={{ checked: ligado }} style={{ width: 48, height: 28, borderRadius: 14, backgroundColor: ligado ? cor.primaria : cor.linha, padding: 3, justifyContent: 'center' }}>
      <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: '#fff', alignSelf: ligado ? 'flex-end' : 'flex-start' }} />
    </Pressable>
  );
}

/** Estado do editor: perfilId '' = rodízio ligado mas ainda sem tipo escolhido; null = não consome rodízio. */
export type PessoaEdit = { perfilId: string | null };
const completo = (l: PessoaEdit[]) => l.every((p) => p.perfilId !== '');

function Rodizio({ rotulo, p, perfis, onChange }: { rotulo: string; p: PessoaEdit; perfis: Perfil[]; onChange: (p: PessoaEdit) => void }) {
  const ligado = p.perfilId !== null;
  return (
    <View style={{ gap: 8, padding: 12, borderRadius: 12, backgroundColor: cor.cartao, borderWidth: 1, borderColor: cor.linha }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
        <Text style={{ flex: 1, fontWeight: '700', color: cor.tinta }}>{rotulo}</Text>
        <Chave ligado={ligado} onChange={(v) => onChange({ perfilId: v ? '' : null })} />
      </View>
      {!ligado ? <Text style={{ color: cor.suave, fontSize: 12 }}>Não consome rodízio (paga só o que pedir).</Text> : perfis.map((x) => (
        <Pressable key={x.id} onPress={() => onChange({ perfilId: x.id })} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8, padding: 10, borderRadius: 10, borderWidth: 2, borderColor: p.perfilId === x.id ? cor.primariaTexto : cor.linha }}>
          <Text style={{ flex: 1, color: cor.tinta, fontWeight: '700' }}>{x.nome}</Text>
          <Text style={{ color: cor.tinta, fontWeight: '900' }}>{brl(x.precoCents)}</Text>
        </Pressable>
      ))}
    </View>
  );
}

/** Titular, quantidade de pessoas e o tipo (rodízio ou não) de cada uma. */
function PessoasEditor({ perfis, valor, onChange }: { perfis: Perfil[]; valor: PessoaEdit[]; onChange: (l: PessoaEdit[]) => void }) {
  const mudarQtd = (n: number) => onChange(n > valor.length ? [...valor, ...Array.from({ length: n - valor.length }, () => ({ perfilId: null }))] : valor.slice(0, n));
  const set = (i: number, p: PessoaEdit) => onChange(valor.map((x, k) => (k === i ? p : x)));
  return (
    <>
      <Rodizio rotulo="Este cliente é de rodízio?" p={valor[0]} perfis={perfis} onChange={(p) => set(0, p)} />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
        <View style={{ flex: 1 }}>
          <Text style={{ fontWeight: '700', color: cor.tinta }}>Pessoas nesta comanda</Text>
          <Text style={{ color: cor.suave, fontSize: 12 }}>Quem divide esta comanda. Quem quiser comanda própria: cadastre à parte.</Text>
        </View>
        <Passo valor={valor.length} onChange={mudarQtd} />
      </View>
      {valor.slice(1).map((p, i) => <Rodizio key={i} rotulo={`Pessoa ${i + 2}: é de rodízio?`} p={p} perfis={perfis} onChange={(x) => set(i + 1, x)} />)}
    </>
  );
}

/* ───────────── 0. painel de comandas (ativas e livres) ───────────── */
function Painel({ ir }: { ir: (t: Tela) => void }) {
  const { dados, erro } = useAtualizando(() => pos.listarComandas(), 4000);
  const [filtro, setFiltro] = useState<'todas' | 'ativas' | 'livres'>('todas');
  const [busca, setBusca] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [buscando, setBuscando] = useState(false);
  if (!dados) return <Text style={{ color: cor.suave }}>{erro ? erro.message : 'Carregando…'}</Text>;
  const q = busca.trim().replace(/^0+/, '');
  const lista = dados.cartoes.filter((k) => (filtro === 'todas' || (filtro === 'ativas') === k.ativa) && (!q || String(k.numero).includes(q)));
  const foraDoPainel = !!q && !dados.cartoes.some((k) => String(k.numero) === q);
  async function abrirNumero() {
    setBuscando(true); setMsg(null);
    try {
      const c = await pos.buscarComanda(q);
      ir(c.quitada ? { nome: 'cadastro', codigo: String(c.numero), aviso: `A comanda ${c.numero} já foi paga. Cadastre o novo cliente para liberar o cartão.` } : { nome: 'comanda', id: c.id });
    } catch (e) {
      if (e instanceof MarrecoErro && e.codigo === 'COMANDA_NAO_CADASTRADA') ir({ nome: 'cadastro', codigo: String(e.detalhes?.numero ?? q) });
      else setMsg((e as Error).message);
    } finally { setBuscando(false); }
  }
  return (
    <>
      <Text style={{ fontSize: 20, fontWeight: '900', color: cor.tinta }}>Comandas</Text>
      <Text style={{ color: cor.suave }}>{dados.ativas} {dados.ativas === 1 ? 'ativa' : 'ativas'} · {dados.livres} {dados.livres === 1 ? 'livre' : 'livres'}</Text>
      <Campo rotulo="Pesquisar pelo número" valor={busca} onChange={(v) => { setBusca(soNumeros(v, 6)); setMsg(null); }} teclado="numeric" dica="Ex.: 7" max={6} />
      <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
        {(['todas', 'ativas', 'livres'] as const).map((f) => (
          <Pressable key={f} onPress={() => setFiltro(f)} style={{ paddingVertical: 8, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1, borderColor: cor.primaria, backgroundColor: filtro === f ? cor.primaria : 'transparent' }}>
            <Text style={{ color: filtro === f ? '#fff' : cor.primaria, fontWeight: '700', textTransform: 'capitalize' }}>{f}</Text>
          </Pressable>
        ))}
      </View>
      {lista.map((k) => <CartaoComanda key={k.numero} k={k} ir={ir} />)}
      {q && lista.length === 0 && !foraDoPainel ? <Text style={{ color: cor.suave }}>Nenhuma comanda encontrada nesse filtro.</Text> : null}
      {foraDoPainel ? (
        <>
          <Text style={{ color: cor.suave }}>A comanda {q} não está na lista acima.</Text>
          <Msg t={msg} />
          <Botao t={buscando ? 'Buscando…' : `Buscar comanda ${q}`} onPress={abrirNumero} desligado={buscando} />
        </>
      ) : null}
    </>
  );
}

function CartaoComanda({ k, ir }: { k: CartaoDoPainel; ir: (t: Tela) => void }) {
  const ativa = k.ativa;
  return (
    <Pressable
      onPress={() => ir(k.ativa ? { nome: 'comanda', id: k.comandaId } : { nome: 'cadastro', codigo: String(k.numero) })}
      style={{ backgroundColor: cor.cartao, borderRadius: raio, padding: 14, borderWidth: 1, borderColor: ativa ? cor.primaria : cor.linha, opacity: ativa ? 1 : 0.75, gap: 4, ...sombra }}
    >
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text style={{ fontWeight: '900', fontSize: 18, color: cor.tinta }}>Comanda {k.numero}</Text>
        <View style={{ paddingVertical: 3, paddingHorizontal: 10, borderRadius: 999, backgroundColor: ativa ? cor.primaria : cor.linha }}>
          <Text style={{ color: ativa ? '#fff' : cor.suave, fontWeight: '700', fontSize: 12 }}>{ativa ? 'Ativa' : 'Livre'}</Text>
        </View>
      </View>
      {k.ativa ? (
        <>
          <Text style={{ color: cor.tinta }}>{k.cliente} · Mesa {k.mesa} · {k.pessoas} {k.pessoas === 1 ? 'pessoa' : 'pessoas'}</Text>
          <Text style={{ color: cor.suave }}>{k.qtdPedidos} {k.qtdPedidos === 1 ? 'pedido' : 'pedidos'} · Conta {brl(k.totalCents)}{k.saldoCents !== k.totalCents ? ` · Falta ${brl(k.saldoCents)}` : ''}</Text>
        </>
      ) : <Text style={{ color: cor.suave }}>Disponível · toque para cadastrar um cliente</Text>}
    </Pressable>
  );
}

/* ───────────── 1. ler o cartão ───────────── */
function Inicio({ ir }: { ir: (t: Tela) => void }) {
  const [codigo, setCodigo] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [buscando, setBuscando] = useState(false);
  const [lendo, setLendo] = useState(false);
  async function buscar(valor: string) {
    setBuscando(true); setMsg(null);
    try {
      const c = await pos.buscarComanda(valor);
      ir(c.quitada ? { nome: 'cadastro', codigo: String(c.numero), aviso: `A comanda ${c.numero} já foi paga. Cadastre o novo cliente para liberar o cartão.` } : { nome: 'comanda', id: c.id });
    } catch (e) {
      if (e instanceof MarrecoErro && e.codigo === 'COMANDA_NAO_CADASTRADA') ir({ nome: 'cadastro', codigo: String(e.detalhes?.numero ?? valor) });
      else setMsg((e as Error).message);
    } finally { setBuscando(false); }
  }
  return (
    <>
      <Text style={{ fontSize: 20, fontWeight: '900', color: cor.tinta }}>Ler comanda</Text>
      <Botao t="Escanear QR Code" onPress={() => setLendo(true)} />
      <Text style={{ color: cor.suave, textAlign: 'center' }}>ou digite o número da comanda</Text>
      <Campo rotulo="Número da comanda" valor={codigo} onChange={(v) => setCodigo(soNumeros(v, 6))} teclado="numeric" dica="Ex.: 12" max={6} />
      <Msg t={msg} />
      <Botao t={buscando ? 'Buscando…' : 'Buscar comanda'} leve onPress={() => buscar(codigo)} desligado={!codigo.trim() || buscando} />
      <Botao t="Ver todas as comandas" leve onPress={() => ir({ nome: 'painel' })} />
      <Text style={{ color: cor.suave, fontSize: 12 }}>Para ver uma comanda já com pedidos, use 173 (a da demonstração).</Text>
      <QrScanner aberto={lendo} aoFechar={() => setLendo(false)} aoLer={(txt) => { setLendo(false); buscar(txt); }} />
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
  const [pessoas, setPessoas] = useState<PessoaEdit[]>([{ perfilId: null }]);
  const [msg, setMsg] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(tela.aviso ?? null);
  const [salvando, setSalvando] = useState(false);
  const [lendo, setLendo] = useState(false);
  useEffect(() => { pos.perfis().then(setPerfis).catch((e) => setMsg(e.message)); }, []);

  async function salvar(outra: boolean) {
    setSalvando(true); setMsg(null);
    try {
      const c = await pos.cadastrarCliente({ codigo, nome, telefone: tel, mesa: Number(mesa), pessoas: pessoas as Pessoa[] });
      if (outra) {
        setOk(`Comanda ${c.numero} cadastrada para ${c.cliente}. Cadastre a próxima pessoa (comanda individual) na mesma mesa.`);
        setCodigo(''); setNome(''); setTel(''); setPessoas([{ perfilId: null }]);
      } else ir({ nome: 'comanda', id: c.id });
    } catch (e) { setMsg((e as Error).message); } finally { setSalvando(false); }
  }
  const pronto = codigo.trim() && nome.trim().length >= 2 && celularValido(tel) && mesa.trim() && completo(pessoas);
  return (
    <>
      <Text style={{ fontSize: 20, fontWeight: '900', color: cor.tinta }}>Cadastrar cliente</Text>
      {ok ? <View style={{ backgroundColor: cor.okFundo, padding: 10, borderRadius: 10 }}><Text style={{ color: cor.ok, fontWeight: '700' }}>{ok}</Text></View> : null}
      <Campo rotulo="Número da comanda" valor={codigo} onChange={(v) => setCodigo(soNumeros(v, 6))} teclado="numeric" dica="Ex.: 12" max={6} />
      <Botao t="Escanear QR Code do cartão" leve onPress={() => setLendo(true)} />
      <Campo rotulo="Nome do cliente" valor={nome} onChange={(v) => setNome(soLetras(v))} max={60} />
      <Campo rotulo="Celular" valor={tel} onChange={(v) => setTel(mascaraCelular(v))} teclado="phone-pad" dica="(71) 99999-1234" max={15} />
      {tel && !celularValido(tel) ? <Text style={{ color: cor.erro, fontSize: 12 }}>Celular com DDD e 9 dígitos: (71) 99999-1234.</Text> : null}
      <Campo rotulo="Mesa" valor={mesa} onChange={(v) => setMesa(soNumeros(v, 3))} teclado="numeric" max={3} />
      <PessoasEditor perfis={perfis} valor={pessoas} onChange={setPessoas} />
      <Msg t={msg} />
      <Botao t={salvando ? 'Salvando…' : 'Cadastrar e abrir comanda'} onPress={() => salvar(false)} desligado={!pronto || salvando} />
      <Botao t="Cadastrar e adicionar outra pessoa (comanda individual)" leve onPress={() => salvar(true)} desligado={!pronto || salvando} />
      <QrScanner aberto={lendo} aoFechar={() => setLendo(false)} aoLer={(txt) => { setLendo(false); setCodigo(soNumeros(txt.split(/[/?#]/).filter(Boolean).pop()?.replace(/^c-/, '') ?? '', 6)); }} />
    </>
  );
}

/* ───────────── 3. comanda ───────────── */
function ComandaTela({ id }: { id: string }) {
  const { dados: c, erro, recarregar } = useAtualizando(() => pos.comanda(id), 3000);
  const [aba, setAba] = useState<'pedidos' | 'lancar' | 'conta'>('pedidos');
  const [editando, setEditando] = useState(false);
  if (!c) return <Text style={{ color: cor.suave }}>{erro ? erro.message : 'Carregando…'}</Text>;
  const paga = c.quitada;
  return (
    <>
      <View style={{ backgroundColor: cor.cartao, borderRadius: raio, padding: 14, gap: 6, ...sombra }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <Text style={{ fontSize: 18, fontWeight: '900', color: cor.tinta }}>{c.cliente} · Comanda {c.numero}</Text>
          <Text style={{ color: cor.suave }}>Mesa {c.mesa}</Text>
        </View>
        <Text style={{ color: cor.suave }}>{c.pessoas === 1 ? '1 pessoa' : `${c.pessoas} pessoas`}</Text>
        {c.pessoasLista.map((p, i) => <Text key={i} style={{ color: cor.tinta, fontSize: 13 }}>{i === 0 ? 'Titular' : `Pessoa ${i + 1}`}: {p.perfilNome ?? 'sem rodízio'}</Text>)}
        {paga ? <Text style={{ color: cor.ok, fontWeight: '800', fontSize: 13 }}>Comanda paga · somente leitura</Text> : <Pressable onPress={() => setEditando(true)}><Text style={{ color: cor.primariaTexto, fontWeight: '800', fontSize: 13, paddingVertical: 4 }}>Alterar pessoas e tipo de rodízio</Text></Pressable>}
      </View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {(['pedidos', 'lancar', 'conta'] as const).filter((a) => !(paga && a === 'lancar')).map((a) => (
          <Pressable key={a} onPress={() => setAba(a)} style={{ flex: 1, padding: 10, borderRadius: 10, alignItems: 'center', backgroundColor: aba === a ? cor.primaria : cor.cartao, borderWidth: 1, borderColor: aba === a ? cor.primaria : cor.linha }}>
            <Text style={{ fontWeight: '800', color: aba === a ? '#fff' : cor.tinta }}>{a === 'pedidos' ? 'Pedidos' : a === 'lancar' ? 'Lançar pedido' : 'Conta'}</Text>
          </Pressable>
        ))}
      </View>
      {editando ? <EditarPessoas c={c} fechar={() => { setEditando(false); recarregar(); }} /> : null}
      {aba === 'pedidos' ? <Pedidos c={c} /> : null}
      {aba === 'lancar' && !paga ? <Lancar c={c} depois={() => { recarregar(); setAba('pedidos'); }} /> : null}
      {aba === 'conta' ? <ContaAba c={c} recarregar={recarregar} /> : null}
    </>
  );
}

function Pedidos({ c }: { c: ComandaDetalhada }) {
  const { leva, pedidos } = c.estado;
  return (
    <>
      {leva.limite > 0 ? <Text style={{ color: cor.suave }}>Vagas do rodízio: {leva.emPreparo} de {leva.limite} em preparo · {leva.disponiveis === 1 ? '1 vaga livre' : `${leva.disponiveis} vagas livres`}</Text> : null}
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
  // o cardápio depende do rodízio de cada pessoa: recarrega sempre que isso muda
  const tipos = c.pessoasLista.map((p) => p.perfilId ?? '-').join('|');
  useEffect(() => {
    pos.cardapio(c.id).then((r) => {
      setCard(r);
      setCar({}); // itens escolhidos antes podem ter mudado de "incluso" para pago (ou o contrário)
      setCat((atual) => (atual === '__rodizio' && r.rodizio.secoes.length > 0) || r.categorias.some((x) => x.nome === atual) ? atual : r.rodizio.secoes.length ? '__rodizio' : r.categorias[0]?.nome ?? '');
    }).catch((e) => setMsg(e.message));
  }, [c.id, tipos]);
  const itens = useMemo(() => new Map([...(card?.rodizio.secoes ?? []).flatMap((x) => x.itens), ...(card?.categorias ?? []).flatMap((x) => x.itens)].map((i) => [i.id, i] as const)), [card]);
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
      {c.estado.leva.limite > 0 ? <Text style={{ color: cor.suave }}>{vagas === 1 ? '1 vaga' : `${vagas} vagas`} do rodízio livre{vagas === 1 ? '' : 's'} · mesmas regras do cliente.</Text> : null}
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
  const [pagando, setPagando] = useState(false);
  // resposta imediata: a chave muda na hora e a conta é recalculada aqui; o servidor confirma em seguida
  const [otimista, setOtimista] = useState<number | null>(null);
  useEffect(() => { setOtimista(null); }, [c.conta.taxaPct]);
  const paga = c.quitada;
  const pct = otimista ?? c.conta.taxaPct;
  const taxaCents = Math.round((c.conta.subtotalCents * pct) / 100);
  const totalCents = c.conta.subtotalCents + taxaCents;
  const k = { ...c.conta, taxaPct: pct, taxaCents, totalCents, saldoCents: totalCents - c.conta.pagoCents };
  async function servico(v: 0 | 10) {
    setOtimista(v);
    try { await pos.definirServico(c.id, v); } catch { setOtimista(null); }
    recarregar();
  }
  return (
    <>
      <View style={{ backgroundColor: cor.cartao, borderRadius: raio, padding: 16, ...sombra, gap: 2 }}>
        {k.rodizios.length === 0 ? <Linha t="Sem rodízio" v={brl(0)} /> : k.rodizios.map((r) => <Linha key={r.nome} t={`${r.qtd > 1 ? `${r.qtd}× ` : ''}${r.nome}`} v={brl(r.precoCents * r.qtd)} />)}
        {k.linhas.filter((l) => !l.incluso).map((l, i) => <Linha key={i} t={`${l.qtd}× ${l.nome}`} v={brl(l.valorCents)} />)}
        <View style={{ height: 1, backgroundColor: cor.linha, marginVertical: 8 }} />
        <Linha t="Subtotal" v={brl(k.subtotalCents)} />
        <Linha t={k.taxaPct ? `Serviço (${k.taxaPct}%)` : 'Serviço (isento)'} v={brl(k.taxaCents)} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10, paddingVertical: 4 }}>
          <Text style={{ color: cor.tinta, fontWeight: '700', flex: 1 }}>Cobrar os 10% de serviço</Text>
          {paga ? <Text style={{ color: cor.suave, fontWeight: '700' }}>{k.taxaPct > 0 ? 'Cobrado' : 'Isento'}</Text> : <Chave ligado={k.taxaPct > 0} onChange={(v) => servico(v ? 10 : 0)} />}
        </View>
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
  const [modo, setModo] = useState<'total' | 'partes' | 'valor' | 'itens'>('total');
  const [valorEsc, setValorEsc] = useState(0);
  const [partes, setPartes] = useState(2);
  const linhas = useMemo(() => [
    ...k.rodizios.map((r) => ({ nome: r.nome, max: r.qtd, unit: r.precoCents })),
    ...k.linhas.filter((l) => !l.incluso && l.qtd > 0).map((l) => ({ nome: l.nome, max: l.qtd, unit: Math.round(l.valorCents / l.qtd) })),
  ], [k]);
  const [sel, setSel] = useState<Record<string, number>>({});
  const [msg, setMsg] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const itens = linhas.filter((l) => (sel[l.nome] ?? 0) > 0).map((l) => ({ nome: l.nome, qtd: sel[l.nome], precoUnitCents: l.unit }));
  const sub = itens.reduce((s, i) => s + i.precoUnitCents * i.qtd, 0);
  const valor = modo === 'total' ? k.saldoCents : modo === 'partes' ? Math.min(k.saldoCents, Math.round(k.totalCents / partes)) : modo === 'valor' ? valorEsc : Math.min(k.saldoCents, sub + Math.round((sub * k.taxaPct) / 100));
  const confirmar = useCallback(async () => {
    if (!forma) return;
    setEnviando(true); setMsg(null);
    try {
      await pos.pagar(c.id, modo === 'total' ? { forma, modo } : modo === 'partes' ? { forma, modo, partes } : modo === 'valor' ? { forma, modo, valorCents: valorEsc } : { forma, modo, itens });
      fechar();
    } catch (e) { setMsg((e as Error).message); } finally { setEnviando(false); }
  }, [forma, modo, partes, valorEsc, itens, c.id, fechar]);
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
              {chip(modo === 'valor', 'Escolher valor', () => setModo('valor'))}
              {chip(modo === 'itens', 'Por itens', () => setModo('itens'))}
            </View>
            {modo === 'partes' ? <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}><Text style={{ color: cor.tinta }}>Dividir em quantas partes?</Text><Passo valor={partes} min={2} onChange={setPartes} /></View> : null}
            {modo === 'valor' ? (
              <View style={{ gap: 4 }}>
                <Text style={{ fontWeight: '700', color: cor.tinta, fontSize: 13 }}>Valor a pagar agora (falta {brl(k.saldoCents)})</Text>
                <TextInput value={valorEsc ? brl(valorEsc) : ''} placeholder="R$ 0,00" placeholderTextColor={cor.suave} keyboardType="numeric" inputMode="numeric"
                  onChangeText={(v) => setValorEsc(Math.min(k.saldoCents, Number(soNumeros(v, 9) || 0)))}
                  style={{ backgroundColor: cor.cartao, borderWidth: 1, borderColor: cor.linha, borderRadius: 12, padding: 12, fontSize: 18, color: cor.tinta }} />
                <Text style={{ color: cor.suave, fontSize: 12 }}>O restante fica na comanda para outra pessoa ou outra forma de pagamento.</Text>
              </View>
            ) : null}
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

function EditarPessoas({ c, fechar }: { c: ComandaDetalhada; fechar: () => void }) {
  const [perfis, setPerfis] = useState<Perfil[]>([]);
  const [lista, setLista] = useState<PessoaEdit[]>(c.pessoasLista.map((p) => ({ perfilId: p.perfilId })));
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => { pos.perfis().then(setPerfis).catch((e) => setMsg(e.message)); }, []);
  async function salvar() {
    try { await pos.definirPessoas(c.id, lista as Pessoa[]); fechar(); } catch (e) { setMsg((e as Error).message); }
  }
  return (
    <Modal transparent animationType="fade" onRequestClose={fechar}>
      <Pressable onPress={fechar} style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.3)', justifyContent: 'center', padding: 16 }}>
        <Pressable onPress={() => {}} style={{ backgroundColor: cor.fundo, borderRadius: raio, padding: 16, maxHeight: '92%', maxWidth: 520, width: '100%', alignSelf: 'center', ...sombra }}>
          <ScrollView contentContainerStyle={{ gap: 12 }}>
            <Text style={{ fontSize: 18, fontWeight: '900', color: cor.tinta }}>Pessoas e tipo de rodízio</Text>
            <PessoasEditor perfis={perfis} valor={lista} onChange={setLista} />
            <Msg t={msg} />
            <Botao t="Salvar" onPress={salvar} desligado={!completo(lista)} />
            <Botao t="Cancelar" leve onPress={fechar} />
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
