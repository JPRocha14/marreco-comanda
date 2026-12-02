import type React from 'react';
import { useRouter } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useWindowDimensions, LayoutChangeEvent, NativeScrollEvent, NativeSyntheticEvent, Pressable, ScrollView, View } from 'react-native';
import { api, CardapioResp, ErroApi, EstadoComanda, ItemCardapio, useAtualizando } from '../src/api';
import { Aviso } from '../src/Aviso';
import { Carrossel } from '../src/Carrossel';
import { Link } from 'expo-router';
import { Confirmacao } from '../src/Confirmacao';
import { Esqueleto } from '../src/Esqueleto';
import { Foto } from '../src/Foto';
import { brl } from '../src/format';
import { useI18n } from '../src/i18n';
import { ItemDetalhe } from '../src/ItemDetalhe';
import { MenuLateral } from '../src/MenuLateral';
import { Nav } from '../src/Nav';
import { useTema } from '../src/tema';
import { cor, raio, sombra } from '../src/theme';
import { Topo } from '../src/Topo';
import { Text } from '../src/ui';
import { useExigirSessao } from '../src/useSessao';

const RODIZIO = '__rodizio__';
// Lembra onde o cliente estava (rolagem, aba, carrinho) ao ir para "Pedidos" e voltar.
const memoria = { y: 0, aba: RODIZIO as string, carrinho: {} as Record<string, number> };

export default function Cardapio() {
  const router = useRouter();
  useTema(); // redesenha ao trocar claro/escuro
  const { t, cat } = useI18n();
  const { width: largura } = useWindowDimensions();
  const [busca, setBusca] = useState('');
  const [menuAberto, setMenuAberto] = useState(false);
  const [aberto, setAberto] = useState<string | null>(null);
  const cardapio = useAtualizando(() => api<CardapioResp>('/api/cardapio'), 60000);
  const comanda = useAtualizando(() => api<EstadoComanda>('/api/comanda'), 3000);
  useExigirSessao(cardapio.erro ?? comanda.erro);
  const [aba, setAba] = useState(memoria.aba);
  // Cardápio contínuo: a barra de cima acompanha a rolagem (scroll-spy) e também leva ao trecho tocado.
  const lista = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const barra = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const yDaSecao = useRef<Record<string, number>>({});
  const xDaAba = useRef<Record<string, { x: number; w: number }>>({});
  const travaAte = useRef(0);
  const abaRef = useRef(memoria.aba);
  const bodyY = useRef(0);
  const stickyH = useRef(0);
  const restaurado = useRef(false);
  const [carrinho, setCarrinhoState] = useState<Record<string, number>>(memoria.carrinho);
  const setCarrinho = (f: Record<string, number> | ((c: Record<string, number>) => Record<string, number>)) => setCarrinhoState((c) => { const n = typeof f === 'function' ? f(c) : f; memoria.carrinho = n; return n; });
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const dados = cardapio.dados;
  const itens = useMemo(() => {
    const m = new Map<string, ItemCardapio>();
    dados?.rodizio.secoes.forEach((sec) => sec.itens.forEach((i) => m.set(i.id, i)));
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
      if (leva && naLeva >= leva.disponiveis) { setErro(leva.disponiveis === 0 ? t('cheio') : t('limiteLeva', { n: leva.disponiveis })); return; }
      if (item.maxPorPessoaRodizio && novo > item.maxPorPessoaRodizio * pessoas) { setErro(t('maxPessoa', { nome: item.nome, n: item.maxPorPessoaRodizio })); return; }
    }
    setErro(null);
    setCarrinho((c) => { const n = { ...c, [id]: novo }; if (novo === 0) delete n[id]; return n; });
  }

  const [confirmar, setConfirmar] = useState(false);

  async function enviar() {
    setConfirmar(false);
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
    memoria.aba = id;
    setAba(id);
    const a = xDaAba.current[id];
    if (a) barra.current?.scrollTo({ x: Math.max(0, a.x - 12), animated: true });
  }

  const topoDa = (id: string) => bodyY.current + yDaSecao.current[id] - stickyH.current;

  function aoRolar(e: NativeSyntheticEvent<NativeScrollEvent>) {
    const { contentOffset, layoutMeasurement, contentSize } = e.nativeEvent;
    if (restaurado.current) { memoria.y = contentOffset.y; }
    if (Date.now() < travaAte.current) return; // rolagem causada por toque na barra
    const ids = Object.keys(yDaSecao.current).sort((a, b) => yDaSecao.current[a] - yDaSecao.current[b]);
    if (ids.length === 0) return;
    const fim = contentOffset.y + layoutMeasurement.height >= contentSize.height - 4;
    let ativa = ids[0];
    for (const id of ids) if (topoDa(id) <= contentOffset.y + 24) ativa = id;
    marcarAba(fim ? ids[ids.length - 1] : ativa);
  }

  function irPara(id: string) {
    setErro(null);
    if (yDaSecao.current[id] === undefined) return;
    travaAte.current = Date.now() + 700;
    marcarAba(id);
    lista.current?.scrollTo({ y: Math.max(0, topoDa(id)), animated: true });
  }

  // volta exatamente para onde o cliente estava (aba e rolagem)
  useEffect(() => {
    if (!dados || restaurado.current) return;
    const timer = setTimeout(() => {
      if (memoria.y > 0) lista.current?.scrollTo({ y: memoria.y, animated: false });
      const a = xDaAba.current[memoria.aba];
      if (a) barra.current?.scrollTo({ x: Math.max(0, a.x - 12), animated: false });
      restaurado.current = true;
    }, 150);
    return () => clearTimeout(timer);
  }, [dados]);

  const aoMedir = (id: string) => (e: LayoutChangeEvent) => { yDaSecao.current[id] = e.nativeEvent.layout.y; };

  const linha = (i: ItemCardapio) => {
    const q = carrinho[i.id] ?? 0;
    return (
      <Pressable key={i.id} onPress={() => setAberto(i.id)} accessibilityLabel={i.nome} style={{ backgroundColor: cor.cartao, marginHorizontal: 12, marginBottom: 8, borderRadius: raio, padding: 10, flexDirection: 'row', alignItems: 'center', ...sombra }}>
        {i.foto ? <Foto arquivo={i.foto} style={{ width: 84, height: 84, borderRadius: 12, marginRight: 12 }} /> : null}
        <View style={{ flex: 1, paddingRight: 8 }}>
          <Text style={{ fontSize: 16, fontWeight: '700', color: cor.tinta }}>{i.nome}</Text>
          {i.descricao ? <Text numberOfLines={2} style={{ color: cor.suave, fontSize: 13, marginTop: 2 }}>{i.descricao}</Text> : null}
          <View style={{ marginTop: 6, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 8, rowGap: 2 }}>
            {i.precoCents !== null ? <Text style={{ fontWeight: '800', color: cor.tinta, fontSize: 14 }}>{brl(i.precoCents)}</Text> : null}
            {i.incluso ? <Text numberOfLines={1} style={{ fontWeight: '800', color: cor.ok, fontSize: 13, flexShrink: 0 }}>{t('incluso')}</Text> : null}
          </View>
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
      </Pressable>
    );
  };

  const termo = busca.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const buscando = termo.length > 0;
  const achados = useMemo(() => {
    if (!buscando || !dados) return [];
    const norm = (x: string) => x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    return [...dados.rodizio.secoes.flatMap((sec) => sec.itens), ...dados.categorias.flatMap((c) => c.itens)].filter((i) => norm(i.nome).includes(termo) || norm(i.descricao ?? '').includes(termo));
  }, [buscando, dados, termo]);

  const abas = dados ? [...(dados.rodizio.secoes.length > 0 ? [{ id: RODIZIO, nome: dados.rodizio.nome, imagem: dados.rodizio.imagem }] : []), ...dados.categorias.map((c) => ({ id: c.nome, nome: c.nome, imagem: c.imagem }))] : [];

  const estrutura = (
    <View
      onLayout={(e) => { stickyH.current = e.nativeEvent.layout.height; }}
      style={{ backgroundColor: cor.cartao, borderBottomWidth: 1, borderBottomColor: cor.linha, zIndex: 10 }}
    >
      <View style={{ paddingHorizontal: 16, paddingTop: 10, paddingBottom: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <Text numberOfLines={1} style={{ flexShrink: 1, fontSize: largura < 360 ? 15 : 17, fontWeight: '800', color: cor.tinta }}>{comanda.dados?.cliente ?? ''} · {t('comanda')} {comanda.dados?.numero ?? '–'}</Text>
          <View style={{ flexShrink: 0, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8, backgroundColor: cor.fundo }}>
            <Text numberOfLines={1} style={{ fontSize: 12, color: cor.suave }}>{t('mesa')} {comanda.dados?.mesa ?? '–'}</Text>
          </View>
        </View>
        {leva && leva.limite > 0 ? (
          <View style={{ marginTop: 6 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'nowrap' }}>
              <Text numberOfLines={1} style={{ color: cor.tinta, fontSize: 14, fontWeight: '800', flexShrink: 1 }}>{t('preparo')}: {leva.emPreparo} {t('de')} {leva.limite}</Text>
              <View style={{ flex: 1, minWidth: 0 }} />
              <View style={{ flexDirection: 'row', gap: 3, flexShrink: 0 }}>
                {Array.from({ length: leva.limite }).map((_, k) => {
                  const novos = leva.novos ?? 0;
                  const estado = k < novos ? 'novo' : k < leva.emPreparo ? 'confirmado' : k < leva.emPreparo + naLeva ? 'carrinho' : 'livre';
                  const preench = estado === 'novo' ? cor.bolaNova : estado === 'confirmado' ? cor.bolaConfirmada : estado === 'carrinho' ? cor.bolaNova + '55' : 'transparent';
                  const borda = estado === 'confirmado' ? cor.bolaConfirmada : estado === 'livre' ? cor.suave : cor.bolaNova;
                  const d = leva.limite <= 4 ? 11 : leva.limite <= 8 ? 8 : 6;
                  return <View key={k} style={{ width: d, height: d, borderRadius: d / 2, borderWidth: 1.5, borderColor: borda, backgroundColor: preench }} />;
                })}
              </View>
              <Link href="/pedidos" replace asChild>
                <Pressable style={{ paddingHorizontal: 7, paddingVertical: 2, borderRadius: 10, borderWidth: 1, borderColor: cor.primariaTexto, flexShrink: 0 }}>
                  <Text numberOfLines={1} style={{ fontSize: 11, fontWeight: '800', color: cor.primariaTexto }}>{t('verPedidos')}</Text>
                </Pressable>
              </Link>
            </View>
            <Text style={{ marginTop: 4, fontSize: largura < 360 ? 13 : 14, lineHeight: largura < 360 ? 17 : 19, flexShrink: 1, fontWeight: '800', color: leva.disponiveis === 0 ? cor.alerta : cor.ok }}>
              {leva.disponiveis === 0 ? t('cheio') : (() => { const n = Math.max(0, leva.disponiveis - naLeva); return n === 1 ? t('vaga1') : t('vagas', { n }); })()}
            </Text>
          </View>
        ) : null}
      </View>

      {/* Rolagem lateral dos tópicos, como no cardápio do site */}
      <View style={{ borderTopWidth: 1, borderTopColor: cor.linha, display: buscando ? 'none' : 'flex' }}>
        <ScrollView ref={barra} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ padding: 10, gap: 8 }}>
          {abas.length === 0 ? <View style={{ height: 78, width: 300 }} /> : abas.map((a) => {
            const ativa = a.id === aba;
            return (
              <Pressable key={a.id} onPress={() => irPara(a.id)} onLayout={(e) => { xDaAba.current[a.id] = { x: e.nativeEvent.layout.x, w: e.nativeEvent.layout.width }; }} style={{ width: a.id === RODIZIO ? 190 : 150, height: 78, borderRadius: 14, overflow: 'hidden', borderWidth: 3, borderColor: ativa ? cor.destaque : 'transparent', backgroundColor: cor.primaria, justifyContent: 'flex-end' }}>
                <Foto arquivo={a.imagem} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />
                <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: ativa ? 'rgba(31,42,35,0.35)' : 'rgba(31,42,35,0.55)' }} />
                <Text numberOfLines={2} style={{ color: '#fff', fontWeight: '800', fontSize: 14, padding: 8 }}>{a.id === RODIZIO ? a.nome : cat(a.nome)}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: cor.fundo }}>
      <ItemDetalhe item={aberto ? itens.get(aberto) ?? null : null} qtd={aberto ? carrinho[aberto] ?? 0 : 0} mudar={(d) => aberto && mudar(aberto, d)} fechar={() => { setAberto(null); setErro(null); }} erro={erro} />
      <MenuLateral aberto={menuAberto} fechar={() => setMenuAberto(false)} irCardapio={() => { setBusca(''); lista.current?.scrollTo({ y: 0, animated: true }); }} />
      <ScrollView
        ref={lista}
        onScroll={aoRolar}
        scrollEventThrottle={16}
        stickyHeaderIndices={[2]}
        contentContainerStyle={{ paddingBottom: 360 }}
        style={{ flex: 1 }}
      >
        {/* 0 · topo (rola junto com a página) */}
        <View style={{ zIndex: 30 }}><Topo busca={busca} setBusca={setBusca} abrirMenu={() => setMenuAberto(true)} /></View>
        {/* 1 · fotos do restaurante (rola junto; arrastar para o lado, sem clique) */}
        <View>{buscando ? null : <Carrossel />}</View>
        {/* 2 · FIXO: cliente, mesa, vagas e tópicos */}
        {estrutura}
        {/* 3 · corpo */}
        <View onLayout={(e) => { bodyY.current = e.nativeEvent.layout.y; }}>
          {erro ? <View style={{ backgroundColor: cor.erroFundo, padding: 12 }}><Text style={{ color: cor.erro, fontWeight: '700' }}>{erro}</Text></View> : null}
          <View style={{ maxWidth: 640, width: '100%', alignSelf: 'center' }}>
          {!dados ? <Esqueleto linhas={6} /> : buscando ? (
            <>
              <Text style={tituloSecao()}>{t('resultados')}</Text>
              {achados.length === 0 ? <Text style={{ padding: 16, color: cor.suave }}>{t('nenhum')}</Text> : achados.map(linha)}
            </>
          ) : (
            <>
              <View onLayout={aoMedir(RODIZIO)}>
                <Aviso />
                {dados.rodizio.secoes.length > 0 ? (
                  <View style={{ margin: 12, padding: 16, borderRadius: raio, backgroundColor: cor.primaria }}>
                    <Text style={{ color: '#fff', fontSize: 20, fontWeight: '900' }}>{dados.rodizio.nome}</Text>
                    {dados.rodizio.varios ? null : <Text style={{ color: '#E8EDE9', marginTop: 4 }}>{brl(dados.rodizio.precoCents)} {t('rodizioInfo')}</Text>}
                  </View>
                ) : null}
                {dados.rodizio.secoes.map((sec) => (
                  <View key={sec.titulo}>
                    <Text style={tituloSecao()}>{sec.titulo}</Text>
                    {sec.itens.map(linha)}
                  </View>
                ))}
              </View>
              {dados.categorias.map((c) => (
                <View key={c.nome} onLayout={aoMedir(c.nome)}>
                  <Text style={[tituloSecao(), { fontSize: 18, paddingTop: 28 }]}>{cat(c.nome)}</Text>
                  {c.itens.map(linha)}
                </View>
              ))}
            </>
          )}
        </View>

        </View>
      </ScrollView>

      {total > 0 ? (
        <Pressable disabled={enviando} onPress={() => setConfirmar(true)} style={{ backgroundColor: enviando ? cor.suave : cor.primaria, margin: 12, padding: 16, borderRadius: raio, flexDirection: 'row', justifyContent: 'space-between', ...sombra }}>
          <Text style={{ color: '#fff', fontWeight: '900', fontSize: 16 }}>{enviando ? t('enviando') : `${t('enviar')} · ${total} ${total === 1 ? t('item') : t('itens')}`}</Text>
          {foraCents > 0 ? <Text style={{ color: '#fff', fontWeight: '700' }}>+ {brl(foraCents)}</Text> : null}
        </Pressable>
      ) : null}
      <Confirmacao aberto={confirmar} titulo={t('confTitulo')} texto={t('confTexto')} sim={t('sim')} voltar={t('voltar')} lista={Object.entries(carrinho).map(([id, q]) => `${q}× ${itens.get(id)?.nome ?? ''}`)} aoConfirmar={enviar} aoFechar={() => setConfirmar(false)} />
      <Nav />
    </View>
  );
}

const tituloSecao = () => ({ fontSize: 15, fontWeight: '900' as const, color: cor.primariaTexto, textTransform: 'uppercase' as const, letterSpacing: 0.6, paddingHorizontal: 16, paddingTop: 14, paddingBottom: 8 });
const botao = (cheio: boolean) => ({ width: 38, height: 38, borderRadius: 19, alignItems: 'center' as const, justifyContent: 'center' as const, backgroundColor: cheio ? cor.primaria : cor.fundo, borderWidth: cheio ? 0 : 1, borderColor: cor.linha });
const txtBotao = (cheio: boolean) => ({ fontSize: 22, fontWeight: '800' as const, color: cheio ? '#fff' : cor.tinta, marginTop: -2 });
