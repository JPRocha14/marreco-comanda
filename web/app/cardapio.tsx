import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { api, Categoria, ErroApi, EstadoComanda, useAtualizando } from '../src/api';
import { Esqueleto } from '../src/Esqueleto';
import { brl } from '../src/format';
import { Nav } from '../src/Nav';
import { cor, raio, sombra } from '../src/theme';
import { useExigirSessao } from '../src/useSessao';

export default function Cardapio() {
  const router = useRouter();
  const cardapio = useAtualizando(() => api<{ categorias: Categoria[] }>('/api/cardapio'), 60000);
  const comanda = useAtualizando(() => api<EstadoComanda>('/api/comanda'), 3000);
  useExigirSessao(cardapio.erro ?? comanda.erro);
  const [carrinho, setCarrinho] = useState<Record<string, number>>({});
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const itens = useMemo(() => new Map((cardapio.dados?.categorias ?? []).flatMap((c) => c.itens.map((i) => [i.id, i] as const))), [cardapio.dados]);
  const leva = comanda.dados?.leva;
  const pessoas = comanda.dados?.pessoas ?? 1;
  const naLeva = Object.entries(carrinho).reduce((s, [id, q]) => s + (itens.get(id)?.incluso ? q : 0), 0);
  const total = Object.values(carrinho).reduce((s, q) => s + q, 0);
  const foraCents = Object.entries(carrinho).reduce((s, [id, q]) => s + (itens.get(id)?.incluso ? 0 : (itens.get(id)?.precoCents ?? 0) * q), 0);

  function mudar(id: string, d: number) {
    const item = itens.get(id)!;
    const atual = carrinho[id] ?? 0;
    const novo = Math.max(0, atual + d);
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

  return (
    <View style={{ flex: 1 }}>
      <View style={{ padding: 16, backgroundColor: cor.cartao, borderBottomWidth: 1, borderBottomColor: cor.linha }}>
        <Text style={{ fontSize: 13, color: cor.suave }}>Mesa {comanda.dados?.mesa ?? '–'} · {comanda.dados?.cliente ?? ''}</Text>
        <Text style={{ fontSize: 17, fontWeight: '800', color: cor.tinta }}>{comanda.dados?.perfil.nome ?? 'Cardápio'}</Text>
        {leva ? (
          <View style={{ marginTop: 8, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <View style={{ backgroundColor: leva.aberta ? '#FEF0C7' : '#DCFAE6', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 }}>
              <Text style={{ fontWeight: '700', color: leva.aberta ? cor.alerta : cor.ok, fontSize: 13 }}>
                {leva.aberta ? 'Leva em andamento' : 'Leva liberada'}
              </Text>
            </View>
            <Text style={{ color: cor.suave, fontSize: 13 }}>Nesta leva: {naLeva} de {leva.limite}</Text>
          </View>
        ) : null}
      </View>

      {erro ? (
        <View style={{ backgroundColor: '#FEE4E2', padding: 12 }}>
          <Text style={{ color: cor.erro, fontWeight: '700' }}>{erro}</Text>
        </View>
      ) : null}

      <ScrollView contentContainerStyle={{ paddingBottom: 24, maxWidth: 640, width: '100%', alignSelf: 'center' }}>
        {!cardapio.dados ? <Esqueleto linhas={6} /> : cardapio.dados.categorias.map((cat) => (
          <View key={cat.nome}>
            <Text style={{ fontSize: 15, fontWeight: '900', color: cor.primaria, textTransform: 'uppercase', letterSpacing: 0.6, paddingHorizontal: 16, paddingTop: 20, paddingBottom: 8 }}>{cat.nome}</Text>
            {cat.itens.map((i) => {
              const q = carrinho[i.id] ?? 0;
              return (
                <View key={i.id} style={{ backgroundColor: cor.cartao, marginHorizontal: 12, marginBottom: 8, borderRadius: raio, padding: 14, flexDirection: 'row', alignItems: 'center', ...sombra }}>
                  <View style={{ flex: 1, paddingRight: 10 }}>
                    <Text style={{ fontSize: 16, fontWeight: '700', color: cor.tinta }}>{i.nome}</Text>
                    {i.descricao ? <Text numberOfLines={2} style={{ color: cor.suave, fontSize: 13, marginTop: 2 }}>{i.descricao}</Text> : null}
                    <Text style={{ marginTop: 6, fontWeight: '800', color: i.incluso ? cor.ok : cor.tinta }}>
                      {i.incluso ? 'Incluso no rodízio' : brl(i.precoCents ?? 0)}
                    </Text>
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    {q > 0 ? (
                      <>
                        <Pressable onPress={() => mudar(i.id, -1)} style={botao(false)}><Text style={txtBotao(false)}>−</Text></Pressable>
                        <Text style={{ fontSize: 17, fontWeight: '800', minWidth: 18, textAlign: 'center' }}>{q}</Text>
                      </>
                    ) : null}
                    <Pressable onPress={() => mudar(i.id, 1)} style={botao(true)}><Text style={txtBotao(true)}>+</Text></Pressable>
                  </View>
                </View>
              );
            })}
          </View>
        ))}
      </ScrollView>

      {total > 0 ? (
        <Pressable
          disabled={enviando}
          onPress={enviar}
          style={{ backgroundColor: enviando ? cor.suave : cor.primaria, margin: 12, padding: 16, borderRadius: raio, flexDirection: 'row', justifyContent: 'space-between', ...sombra }}
        >
          <Text style={{ color: '#fff', fontWeight: '900', fontSize: 16 }}>{enviando ? 'Enviando…' : `Enviar pedido · ${total} ${total === 1 ? 'item' : 'itens'}`}</Text>
          {foraCents > 0 ? <Text style={{ color: '#fff', fontWeight: '700' }}>+ {brl(foraCents)}</Text> : null}
        </Pressable>
      ) : null}
      <Nav />
    </View>
  );
}

const botao = (cheio: boolean) => ({ width: 38, height: 38, borderRadius: 19, alignItems: 'center' as const, justifyContent: 'center' as const, backgroundColor: cheio ? cor.primaria : cor.fundo, borderWidth: cheio ? 0 : 1, borderColor: cor.linha });
const txtBotao = (cheio: boolean) => ({ fontSize: 22, fontWeight: '800' as const, color: cheio ? '#fff' : cor.tinta, marginTop: -2 });
