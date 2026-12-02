import type React from 'react';
import { useRouter } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { LayoutChangeEvent, NativeScrollEvent, NativeSyntheticEvent, Pressable, ScrollView, Text, View } from 'react-native';
import { api, CardapioResp, ErroApi, EstadoComanda, ItemCardapio, useAtualizando } from '../src/api';
import { Esqueleto } from '../src/Esqueleto';
import { Foto } from '../src/Foto';
import { brl } from '../src/format';
import { Nav } from '../src/Nav';
import { cor, raio, sombra } from '../src/theme';
import { useExigirSessao } from '../src/useSessao';

const RODIZIO = '__rodizio__';

export default function Cardapio() {
  const router = useRouter();
  const cardapio = useAtualizando(() => api<CardapioResp>('/api/cardapio'), 60000);
  const comanda = useAtualizando(() => api<EstadoComanda>('/api/comanda'), 3000);
  useExigirSessao(cardapio.erro ?? comanda.erro);
  const [aba, setAba] = useState(RODIZIO);
  // Cardápio contínuo: a barra de cima acompanha a rolagem (scroll-spy) e também leva ao trecho tocado.
  const lista = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const barra = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const yDaSecao = useRef<Record<string, number>>({});
  const xDaAba = useRef<Record<string, { x: number; w: number }>>({});
  const travaAte = useRef(0);
  const abaRef = useRef(RODIZIO);
  const [carrinho, setCarrinho] = useState<Record<string, number>>({});
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const dados = cardapio.dados;
  const itens = useMemo(() => {
    const m = new Map<string, ItemCardapio>();
    dados?.categorias.forEach((c) => c.itens.forEach((i) => m.set(i.id, i)));
    return m;
  }, [dados]);
  const leva = comanda.dados?.leva;
  const pessoas = comanda.dados?.pessoas ?? 1;
  const naLeva = Object.entries(carrinho).reduce((s, [id, q]) => s + (itens.get(id)?.incluso ? q : 0), 0);
  const total = Object.values(carrinho).reduce((s, q) => s + q, 0);
  const foraCents = Object.entries(carrinho).reduce((s, [id, q]) => s + (itens.get(id)?.incluso ? 0 : (itens.get(id)?.precoCents ?? 0) * q), 0);

  function mudar(id: string, d: number) {
    const item = itens.get(id)!;
    const novo = Math.max(0, (carrinho[id] ?? 0) + d);
    if (d > 0 && item.incluso) {
      if (leva && naLeva >= leva.limite) { setErro(`A leva tem no máximo ${leva.limite} itens.`); return; }
      if (item.maxPorPessoaRodizio && novo > item.maxPorPessoaRodizio * pessoas) { setErro(`${item.nome}: no máximo ${item.maxPorPessoaRodizio} por pessoa.`); return; }
    }
    setErro(null);
    setCarrinho((c) => { const n = { ...c, [id]: novo }; if (novo === 0) delete n[id]; return n; });
  }

  async function enviar() {
    setEnviando(true);
    setErro(null);
    try {
      await api('/api/pedidos', { metodo: 'POST', corpo: { itens: Object.entries(carrinho).map(([itemId, qtd]) => ({ itemId, qtd })) } });
      setCarrinho({});
      router.replace('/pedidos');
    } catch (e) {
      setErro((e as ErroApi).message);
      comanda.recarregar();
    } finally {
      setEnviando(false);
    }
  }

  function marcarAba(id: string) {
    if (abaRef.current === id) return;
    abaRef.current = id;
    setAba(id);
    const a = xDaAba.current[id];
    if (a) barra.current?.scrollTo({ x: Math.max(0, a.x - 12), animated: true });
  }

  function aoRolar(e: NativeSyntheticEvent<NativeScrollEvent>) {
    if (Date.now() < travaAte.current) return; // rolagem causada por toque na barra
    const { contentOffset, layoutMeasurement, contentSize } = e.nativeEvent;
    const ids = Object.keys(yDaSecao.current).sort((a, b) => yDaSecao.current[a] - yDaSecao.current[b]);
    if (ids.length === 0) return;
    const fim = contentOffset.y + layoutMeasurement.height >= contentSize.height - 4;
    let ativa = ids[0];
    for (const id of ids) if (yDaSecao.current[id] <= contentOffset.y + 24) ativa = id;
    marcarAba(fim ? ids[ids.length - 1] : ativa);
  }

  function irPara(id: string) {
    setErro(null);
    const y = yDaSecao.current[id];
    if (y === undefined) return;
    travaAte.current = Date.now() + 700;
    marcarAba(id);
    lista.current?.scrollTo({ y, animated: true });
  }

  const aoMedir = (id: string) => (e: LayoutChangeEvent) => { yDaSecao.current[id] = e.nativeEvent.layout.y; };

  const linha = (i: ItemCardapio) => {
    const q = carrinho[i.id] ?? 0;
    return (
      <View key={i.id} style={{ backgroundColor: cor.cartao, marginHorizontal: 12, marginBottom: 8, borderRadius: raio, padding: 10, flexDirection: 'row', alignItems: 'center', ...sombra }}>
        {i.foto ? <Foto arquivo={i.foto} style={{ width: 84, height: 84, borderRadius: 12, marginRight: 12 }} /> : null}
        <View style={{ flex: 1, paddingRight: 8 }}>
          <Text style={{ fontSize: 16, fontWeight: '700', color: cor.tinta }}>{i.nome}</Text>
          {i.descricao ? <Text numberOfLines={2} style={{ color: cor.suave, fontSize: 13, marginTop: 2 }}>{i.descricao}</Text> : null}
          <Text style={{ marginTop: 6, fontWeight: '800', color: i.incluso ? cor.ok : cor.tinta }}>
            {i.incluso ? 'Incluso no rodízio' : brl(i.precoCents ?? 0)}
          </Text>
        </View>
        <View style={{ alignItems: 'center', gap: 6 }}>
          <Pressable onPress={() => mudar(i.id, 1)} style={botao(true)}><Text style={txtBotao(true)}>+</Text></Pressable>
          {q > 0 ? (
            <>
              <Text style={{ fontSize: 16, fontWeight: '800' }}>{q}</Text>
              <Pressable onPress={() => mudar(i.id, -1)} style={botao(false)}><Text style={txtBotao(false)}>−</Text></Pressable>
            </>
          ) : null}
        </View>
      </View>
    );
  };

  const abas = dados ? [{ id: RODIZIO, nome: dados.rodizio.nome, imagem: dados.rodizio.imagem }, ...dados.categorias.map((c) => ({ id: c.nome, nome: c.nome, imagem: c.imagem }))] : [];

  return (
    <View style={{ flex: 1 }}>
      <View style={{ padding: 16, backgroundColor: cor.cartao }}>
        <Text style={{ fontSize: 13, color: cor.suave }}>Mesa {comanda.dados?.mesa ?? '–'} · {comanda.dados?.cliente ?? ''}</Text>
        {leva ? (
          <View style={{ marginTop: 6, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View style={{ backgroundColor: leva.aberta ? '#FEF0C7' : '#DCFAE6', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 }}>
              <Text style={{ fontWeight: '700', color: leva.aberta ? cor.alerta : cor.ok, fontSize: 13 }}>{leva.aberta ? 'Leva em andamento' : 'Leva liberada'}</Text>
            </View>
            <Text style={{ color: cor.suave, fontSize: 13 }}>Nesta leva: {naLeva} de {leva.limite}</Text>
          </View>
        ) : null}
      </View>

      {/* Rolagem lateral dos tópicos, como no cardápio do site */}
      <View style={{ backgroundColor: cor.cartao, borderBottomWidth: 1, borderBottomColor: cor.linha }}>
        <ScrollView ref={barra} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ padding: 10, gap: 8 }}>
          {abas.length === 0 ? <View style={{ height: 78, width: 300 }} /> : abas.map((a) => {
            const ativa = a.id === aba;
            return (
              <Pressable key={a.id} onPress={() => irPara(a.id)} onLayout={(e) => { xDaAba.current[a.id] = { x: e.nativeEvent.layout.x, w: e.nativeEvent.layout.width }; }} style={{ width: a.id === RODIZIO ? 190 : 150, height: 78, borderRadius: 14, overflow: 'hidden', borderWidth: 3, borderColor: ativa ? cor.destaque : 'transparent', backgroundColor: cor.primaria, justifyContent: 'flex-end' }}>
                <Foto arquivo={a.imagem} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />
                <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: ativa ? 'rgba(31,42,35,0.35)' : 'rgba(31,42,35,0.55)' }} />
                <Text numberOfLines={2} style={{ color: '#fff', fontWeight: '800', fontSize: 14, padding: 8 }}>{a.nome}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {erro ? <View style={{ backgroundColor: '#FEE4E2', padding: 12 }}><Text style={{ color: cor.erro, fontWeight: '700' }}>{erro}</Text></View> : null}

      <ScrollView
        ref={lista}
        onScroll={aoRolar}
        scrollEventThrottle={16}
        contentContainerStyle={{ paddingBottom: 360 }}
        style={{ flex: 1 }}
      >
        <View style={{ maxWidth: 640, width: '100%', alignSelf: 'center' }}>
          {!dados ? <Esqueleto linhas={6} /> : (
            <>
              <View onLayout={aoMedir(RODIZIO)}>
                <View style={{ margin: 12, padding: 16, borderRadius: raio, backgroundColor: cor.primaria }}>
                  <Text style={{ color: '#fff', fontSize: 20, fontWeight: '900' }}>{dados.rodizio.nome}</Text>
                  <Text style={{ color: '#E8EDE9', marginTop: 4 }}>{brl(dados.rodizio.precoCents)} por pessoa · até 4 itens por pessoa em cada leva. Tudo abaixo está incluso.</Text>
                </View>
                {dados.rodizio.secoes.map((sec) => (
                  <View key={sec.titulo}>
                    <Text style={tituloSecao}>{sec.titulo}</Text>
                    {sec.itens.map(linha)}
                  </View>
                ))}
              </View>
              {dados.categorias.map((c) => (
                <View key={c.nome} onLayout={aoMedir(c.nome)}>
                  <Text style={[tituloSecao, { fontSize: 18, paddingTop: 28 }]}>{c.nome}</Text>
                  {c.itens.map(linha)}
                </View>
              ))}
            </>
          )}
        </View>
      </ScrollView>

      {total > 0 ? (
        <Pressable disabled={enviando} onPress={enviar} style={{ backgroundColor: enviando ? cor.suave : cor.primaria, margin: 12, padding: 16, borderRadius: raio, flexDirection: 'row', justifyContent: 'space-between', ...sombra }}>
          <Text style={{ color: '#fff', fontWeight: '900', fontSize: 16 }}>{enviando ? 'Enviando…' : `Enviar pedido · ${total} ${total === 1 ? 'item' : 'itens'}`}</Text>
          {foraCents > 0 ? <Text style={{ color: '#fff', fontWeight: '700' }}>+ {brl(foraCents)}</Text> : null}
        </Pressable>
      ) : null}
      <Nav />
    </View>
  );
}

const tituloSecao = { fontSize: 15, fontWeight: '900' as const, color: cor.primaria, textTransform: 'uppercase' as const, letterSpacing: 0.6, paddingHorizontal: 16, paddingTop: 14, paddingBottom: 8 };
const botao = (cheio: boolean) => ({ width: 38, height: 38, borderRadius: 19, alignItems: 'center' as const, justifyContent: 'center' as const, backgroundColor: cheio ? cor.primaria : cor.fundo, borderWidth: cheio ? 0 : 1, borderColor: cor.linha });
const txtBotao = (cheio: boolean) => ({ fontSize: 22, fontWeight: '800' as const, color: cheio ? '#fff' : cor.tinta, marginTop: -2 });
