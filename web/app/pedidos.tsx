import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { api, Conta, ErroApi, EstadoComanda, PedidoView, useAtualizando } from '../src/api';
import { Confirmacao } from '../src/Confirmacao';
import { useI18n } from '../src/i18n';
import { Esqueleto } from '../src/Esqueleto';
import { brl } from '../src/format';
import { Nav } from '../src/Nav';
import { cor, raio, sombra } from '../src/theme';
import { useTema } from '../src/tema';
import { Text } from '../src/ui';
import { useExigirSessao } from '../src/useSessao';

const CHAVE = { NOVO: 'stNovo', CONFIRMADO: 'stPreparo', SAIU: 'stIndo', CANCELADO: 'stCancelado' } as const;
const corStatus = () => ({ NOVO: cor.suave, CONFIRMADO: cor.alerta, SAIU: cor.ok, CANCELADO: cor.erro }) as const;

export default function Pedidos() {
  useTema();
  const { t } = useI18n();
  const [repetindo, setRepetindo] = useState<PedidoView | null>(null);
  const [vendo, setVendo] = useState<string | null>(null);
  const [erroRep, setErroRep] = useState<string | null>(null);
  const { width: largura } = useWindowDimensions();
  const comanda = useAtualizando(() => api<EstadoComanda>('/api/comanda'), 1500);
  // A conta é só leitura. Consultá-la também registra o evento "conta_consultada".
  const conta = useAtualizando(() => api<Conta>('/api/conta'), 15000);
  useExigirSessao(comanda.erro ?? conta.erro);
  // a conta é recalculada assim que algo muda nos pedidos (cancelamento, etc.), sem esperar o ciclo de 15s
  const assinatura = (comanda.dados?.pedidos ?? []).map((p) => `${p.id}:${p.status}:${p.itens.map((i) => (i.cancelado ? 'c' : 'o')).join('')}`).join('|');
  useEffect(() => { if (assinatura) conta.recarregar(); }, [assinatura]);
  const c = conta.dados;
  const pedidoAberto = comanda.dados?.pedidos.find((p) => p.id === vendo) ?? null;

  async function repetir() {
    const p = repetindo;
    setRepetindo(null);
    if (!p) return;
    try {
      await api('/api/pedidos', { metodo: 'POST', corpo: { itens: (p.itens.some((i) => i.qtd - i.cancelada > 0) ? p.itens.filter((i) => i.qtd - i.cancelada > 0) : p.itens).map((i) => ({ itemId: i.itemId, qtd: Math.max(1, i.qtd - i.cancelada) })) } });
      setErroRep(null);
    } catch (e) {
      setErroRep((e as ErroApi).message);
    }
    comanda.recarregar();
    conta.recarregar();
  }

  return (
    <View style={{ flex: 1, backgroundColor: cor.fundo }}>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14, maxWidth: 640, width: '100%', alignSelf: 'center' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <Text numberOfLines={1} style={{ flexShrink: 1, fontSize: largura < 360 ? 15 : 17, fontWeight: '800', color: cor.tinta }}>{comanda.dados?.cliente ?? ''} · Comanda {comanda.dados?.numero ?? '–'}</Text>
          <View style={{ flexShrink: 0, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8, backgroundColor: cor.cartao }}>
            <Text numberOfLines={1} style={{ fontSize: 12, color: cor.suave }}>Mesa {comanda.dados?.mesa ?? '–'}</Text>
          </View>
        </View>

        {erroRep ? <View style={{ backgroundColor: cor.erroFundo, padding: 10, borderRadius: 10 }}><Text style={{ color: cor.erro, fontWeight: '700' }}>{erroRep}</Text></View> : null}
        <Text style={titulo()}>Pedidos</Text>
        {!comanda.dados ? <Esqueleto linhas={2} /> : comanda.dados.pedidos.length === 0 ? (
          <Text style={{ color: cor.suave }}>Nenhum pedido ainda. Vá ao cardápio para fazer o primeiro.</Text>
        ) : comanda.dados.pedidos.map((p) => (
          <Pressable key={p.id} onPress={() => setVendo(p.id)} style={{ backgroundColor: cor.cartao, borderRadius: raio, padding: 14, ...sombra }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ fontWeight: '800', color: cor.tinta }}>Pedido {p.numero}</Text>
              <Text style={{ fontWeight: '800', color: corStatus()[p.status] }}>{t(CHAVE[p.status])}</Text>
            </View>
            {p.itens.map((i, k) => <LinhaItem key={k} i={i} t={t} />)}
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10, marginTop: 12 }}>
              <Pressable onPress={() => setVendo(p.id)} style={{ flex: 1, alignItems: 'center', paddingVertical: 9, borderRadius: 10, backgroundColor: cor.okFundo }}>
                <Text numberOfLines={1} style={{ fontSize: 13, fontWeight: '700', color: cor.primariaTexto }}>{t('verPedido')}</Text>
              </Pressable>
              <Pressable onPress={() => setRepetindo(p)} style={{ flex: 1, alignItems: 'center', paddingVertical: 9, borderRadius: 10, borderWidth: 1, borderColor: cor.primariaTexto }}>
                <Text numberOfLines={1} style={{ fontSize: 13, fontWeight: '800', color: cor.primariaTexto }}>{t('repetir')}</Text>
              </Pressable>
            </View>
          </Pressable>
        ))}

        <Text style={[titulo(), { marginTop: 8 }]}>Minha conta</Text>
        {!c ? <Esqueleto linhas={2} /> : (
          <View style={{ backgroundColor: cor.cartao, borderRadius: raio, padding: 16, ...sombra }}>
            <Linha t={`${c.rodizioNome}${c.pessoas > 1 ? ` × ${c.pessoas}` : ''}`} v={brl(c.baseCents)} forte />
            {c.linhas.filter((l) => !l.incluso).map((l, k) => <Linha key={k} t={`${l.qtd}× ${l.nome}`} v={brl(l.valorCents)} />)}
            <View style={{ height: 1, backgroundColor: cor.linha, marginVertical: 10 }} />
            <Linha t="Subtotal" v={brl(c.subtotalCents)} />
            <Linha t={`Serviço (${c.taxaPct}%)`} v={brl(c.taxaCents)} />
            <View style={{ height: 1, backgroundColor: cor.linha, marginVertical: 10 }} />
            <Linha t="Total" v={brl(c.totalCents)} forte grande />
            <Text style={{ color: cor.suave, fontSize: 12, marginTop: 10 }}>Para fechar a conta ou fazer alterações, chame o atendente.</Text>
          </View>
        )}
      </ScrollView>
      <Modal visible={!!pedidoAberto} transparent animationType="fade" onRequestClose={() => setVendo(null)}>
        <Pressable onPress={() => setVendo(null)} style={[{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 }, { backdropFilter: 'blur(5px)' } as object]}>
          <Pressable onPress={() => {}} style={{ backgroundColor: cor.cartao, borderRadius: raio, padding: 18, maxWidth: 440, width: '100%', alignSelf: 'center', maxHeight: '85%', ...sombra }}>
            {pedidoAberto ? (
              <>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <Text style={{ fontSize: 18, fontWeight: '900', color: cor.tinta }}>Pedido {pedidoAberto.numero}</Text>
                  <Text style={{ fontWeight: '800', color: corStatus()[pedidoAberto.status] }}>{t(CHAVE[pedidoAberto.status])}</Text>
                </View>
                <ScrollView style={{ marginTop: 10 }}>
                  {pedidoAberto.itens.map((i, k) => (
                    <View key={k} style={{ paddingVertical: 10, borderTopWidth: k === 0 ? 0 : 1, borderTopColor: cor.linha }}>
                      {i.qtd - i.cancelada > 0 ? (
                        <>
                          <Text style={{ fontWeight: '700', color: cor.tinta }}>{i.qtd - i.cancelada}× {i.nome}</Text>
                          <Text style={{ marginTop: 2, fontSize: 13, fontWeight: '800', color: corStatus()[i.status === 'CANCELADO' ? 'NOVO' : i.status] }}>{t(CHAVE[i.status === 'CANCELADO' ? 'NOVO' : i.status])}</Text>
                        </>
                      ) : null}
                      {i.cancelada > 0 ? <CanceladoLinha i={i} t={t} /> : null}
                    </View>
                  ))}
                </ScrollView>
              </>
            ) : null}
            <Pressable onPress={() => setVendo(null)} style={{ marginTop: 12, padding: 12, borderRadius: 12, borderWidth: 1, borderColor: cor.linha, alignItems: 'center' }}>
              <Text style={{ fontWeight: '800', color: cor.tinta }}>{t('fechar')}</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
      <Confirmacao aberto={!!repetindo} titulo={t('repTitulo')} texto={t('repTexto')} sim={t('sim')} voltar={t('voltar')} aoConfirmar={repetir} aoFechar={() => setRepetindo(null)} />
      <Nav />
    </View>
  );
}

const titulo = () => ({ fontSize: 20, fontWeight: '900' as const, color: cor.tinta });

function Linha({ t, v, forte, grande }: { t: string; v: string; forte?: boolean; grande?: boolean }) {
  const f = { fontWeight: forte ? ('800' as const) : ('500' as const), color: cor.tinta, fontSize: grande ? 20 : 15 };
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 3 }}>
      <Text style={[f, { flex: 1, paddingRight: 8 }]}>{t}</Text>
      <Text style={f}>{v}</Text>
    </View>
  );
}

type ItemV = PedidoView['itens'][number];

function CanceladoLinha({ i, t }: { i: ItemV; t: (k: string) => string }) {
  return (
    <Text style={{ marginTop: 4, color: cor.erroTexto }}>
      <Text style={{ textDecorationLine: 'line-through', color: cor.erroTexto }}>{i.cancelada}× {i.nome}</Text>
      <Text style={{ fontWeight: '400', color: cor.erroTexto }}>  ({t('stCancelado').toLowerCase()})</Text>
    </Text>
  );
}

function LinhaItem({ i, t }: { i: ItemV; t: (k: string) => string }) {
  const ativa = i.qtd - i.cancelada;
  return (
    <View>
      {ativa > 0 ? <Text style={{ color: cor.suave, marginTop: 4 }}>{ativa}× {i.nome}{i.incluso ? '' : '  (fora do rodízio)'}</Text> : null}
      {i.cancelada > 0 ? <CanceladoLinha i={i} t={t} /> : null}
    </View>
  );
}
