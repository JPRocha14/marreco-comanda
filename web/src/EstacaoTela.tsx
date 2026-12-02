import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { api, ErroApi, TicketView, useAtualizando } from './api';
import { Confirmacao } from './Confirmacao';
import { Esqueleto } from './Esqueleto';
import { cronometro, hora } from './format';
import { cor, raio, sombra } from './theme';

type Estacao = 'cozinha' | 'bar';

export function EstacaoTela({ estacao }: { estacao: Estacao }) {
  const { dados, erro, recarregar } = useAtualizando(
    () => api<{ novos: TicketView[]; confirmados: TicketView[]; sairam: TicketView[]; cancelados: TicketView[] }>(`/api/estacoes/${estacao}/tickets`),
    2000,
  );
  const [aviso, setAviso] = useState<string | null>(null);
  const [agora, setAgora] = useState(Date.now());
  const [cancelando, setCancelando] = useState<string | null>(null);
  const [pendente, setPendente] = useState<{ id: string; qtd: number; nome: string } | null>(null);
  const [aberto, setAberto] = useState<string | null>(null);
  const [sel, setSel] = useState<Record<string, number>>({});
  useEffect(() => {
    const id = setInterval(() => setAgora(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const todos = [...(dados?.novos ?? []), ...(dados?.confirmados ?? []), ...(dados?.sairam ?? []), ...(dados?.cancelados ?? [])];
  const tAberto = todos.find((x) => x.id === aberto) ?? null;
  const destaque = estacao === 'cozinha' ? cor.cozinha : cor.bar;

  async function avancar(t: TicketView) {
    try {
      await api(`/api/tickets/${t.id}/${t.status === 'NOVO' ? 'confirmar' : 'saiu'}`, { metodo: 'POST' });
      setAviso(null);
    } catch (e) {
      setAviso((e as ErroApi).message);
    }
    recarregar();
  }

  async function cancelar(t: TicketView) {
    try {
      await api(`/api/tickets/${t.id}/cancelar`, { metodo: 'POST' });
      setAviso(null);
    } catch (e) {
      setAviso((e as ErroApi).message);
    }
    setCancelando(null);
    recarregar();
  }

  async function cancelarItem(id: string, qtd: number) {
    try {
      await api(`/api/itens/${id}/cancelar`, { metodo: 'POST', corpo: { qtd } });
      setAviso(null);
      setSel((x) => ({ ...x, [id]: 1 }));
    } catch (e) {
      setAviso((e as ErroApi).message);
    }
    recarregar();
  }

  async function reiniciar() {
    await api('/api/demo/reiniciar', { metodo: 'POST' });
    recarregar();
  }

  const coluna = (titulo: string, lista: TicketView[] | undefined, acao: string | null) => (
    <View style={{ flex: 1, minWidth: 300 }}>
      <Text style={{ fontSize: 16, fontWeight: '900', color: cor.tinta, marginBottom: 10 }}>{titulo} {lista ? `(${lista.length})` : ''}</Text>
      {!lista ? <Esqueleto linhas={2} /> : lista.length === 0 ? <Text style={{ color: cor.suave }}>Nada por aqui.</Text> : lista.map((t) => {
        const ms = (iso: string) => new Date(iso).getTime();
        const fim = t.status === 'SAIU' && t.saiuEm ? ms(t.saiuEm) : t.status === 'CANCELADO' && t.canceladoEm ? ms(t.canceladoEm) : agora;
        const total = (fim - ms(t.criadoEm)) / 1000;
        // alerta: Novos conta desde o pedido (2/3 min); Em preparo conta desde a confirmação (7/10 min)
        const base = t.status === 'NOVO' ? total : t.status === 'CONFIRMADO' && t.confirmadoEm ? (agora - ms(t.confirmadoEm)) / 1000 : 0;
        const [amarelo, vermelho] = t.status === 'NOVO' ? [120, 180] : [420, 600];
        const ativo = t.status === 'NOVO' || t.status === 'CONFIRMADO';
        const corTempo = ativo && base >= vermelho ? cor.erro : ativo && base >= amarelo ? cor.alerta : cor.suave;
        const fundoTempo = ativo && base >= vermelho ? cor.erroFundo : ativo && base >= amarelo ? cor.alertaFundo : 'transparent';
        return (
          <Pressable key={t.id} onPress={() => setAberto(t.id)} style={{ backgroundColor: cor.cartao, borderRadius: raio, padding: 16, marginBottom: 12, borderLeftWidth: 6, borderLeftColor: t.status === 'CANCELADO' ? cor.erro : destaque, opacity: t.status === 'CANCELADO' ? 0.8 : 1, ...sombra }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <Text style={{ fontSize: 24, fontWeight: '900', color: cor.tinta }}>Mesa {t.mesa}</Text>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={{ color: cor.suave, fontSize: 13 }}>Pedido às {hora(t.criadoEm)}</Text>
                <Text style={{ color: corTempo, backgroundColor: fundoTempo, fontWeight: '900', fontSize: 20, paddingHorizontal: 8, borderRadius: 8, fontVariant: ['tabular-nums'], marginTop: 6 }}>{cronometro(total)}</Text>
                {t.status !== 'CANCELADO' ? (
                  <Pressable onPress={() => setCancelando(t.id)} accessibilityLabel="Cancelar pedido" style={{ backgroundColor: cor.erroSuave, borderRadius: 8, paddingVertical: 3, paddingHorizontal: 10, marginTop: 8 }}>
                      <Text style={{ color: cor.erroTexto, fontWeight: '600', fontSize: 12 }}>Cancelar pedido</Text>
                    </Pressable>
                ) : null}
              </View>
            </View>
            <Text style={{ color: cor.suave, marginBottom: 8 }}>{t.cliente} · pedido {t.pedidoNumero}</Text>
            {t.itens.map((i, k) => (
              <View key={k}>
                {i.qtd - i.cancelada > 0 ? <Text style={{ fontSize: 18, fontWeight: '700', color: cor.tinta, marginTop: 2 }}>{i.qtd - i.cancelada}× {i.nome}</Text> : null}
                {i.cancelada > 0 ? (
                  <Text style={{ marginTop: 2, color: cor.erroTexto }}>
                    <Text style={{ textDecorationLine: 'line-through', fontSize: 16 }}>{i.cancelada}× {i.nome}</Text>
                    <Text style={{ fontSize: 13 }}>  (cancelado)</Text>
                  </Text>
                ) : null}
              </View>
            ))}
            {acao ? (
              <Pressable onPress={() => avancar(t)} style={{ backgroundColor: destaque, borderRadius: 12, padding: 14, marginTop: 14, alignItems: 'center' }}>
                <Text style={{ color: '#fff', fontWeight: '900', fontSize: 16 }}>{acao}</Text>
              </Pressable>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );

  return (
    <View style={{ flex: 1 }}>
      <View style={{ backgroundColor: destaque, padding: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text style={{ color: '#fff', fontSize: 22, fontWeight: '900' }}>{estacao === 'cozinha' ? 'Cozinha' : 'Bar'} · O Marreco</Text>
        {erro ? <Text style={{ color: '#fff' }}>Sem conexão…</Text> : null}
      </View>
      {aviso ? <View style={{ backgroundColor: '#FEE4E2', padding: 10 }}><Text style={{ color: cor.erro, fontWeight: '700' }}>{aviso}</Text></View> : null}
      <ScrollView contentContainerStyle={{ padding: 16, flexDirection: 'row', flexWrap: 'wrap', gap: 20, alignItems: 'flex-start' }}>
        {coluna('Novos', dados?.novos, 'Confirmar pedido')}
        {coluna('Em preparo', dados?.confirmados, 'Entregar pedido')}
        {coluna('Saíram (últimos)', dados?.sairam, null)}
        {coluna('Cancelados', dados?.cancelados, null)}
      </ScrollView>
      <Modal visible={!!tAberto} transparent animationType="fade" onRequestClose={() => setAberto(null)}>
        <Pressable onPress={() => setAberto(null)} style={[{ flex: 1, backgroundColor: 'rgba(0,0,0,0.3)', justifyContent: 'center', padding: 20 }]}>
          <Pressable onPress={() => {}} style={{ backgroundColor: cor.cartao, borderRadius: raio, padding: 18, maxWidth: 480, width: '100%', alignSelf: 'center', maxHeight: '88%', ...sombra }}>
            {tAberto ? (
              <>
                <Text style={{ fontSize: 20, fontWeight: '900', color: cor.tinta }}>Mesa {tAberto.mesa} · pedido {tAberto.pedidoNumero}</Text>
                <Text style={{ color: cor.suave, marginTop: 2 }}>{tAberto.cliente}</Text>
                <ScrollView style={{ marginTop: 10 }}>
                  {tAberto.itens.map((i) => {
                    const ativa = i.qtd - i.cancelada;
                    const n = Math.min(sel[i.id] ?? 1, Math.max(1, ativa));
                    return (
                      <View key={i.id} style={{ paddingVertical: 10, borderTopWidth: 1, borderTopColor: cor.linha }}>
                        {ativa > 0 ? <Text style={{ fontSize: 17, fontWeight: '700', color: cor.tinta }}>{ativa}× {i.nome}</Text> : null}
                        {i.cancelada > 0 ? (
                          <Text style={{ marginTop: 2, color: cor.erroTexto }}>
                            <Text style={{ textDecorationLine: 'line-through' }}>{i.cancelada}× {i.nome}</Text>
                            <Text>  (cancelado)</Text>
                          </Text>
                        ) : null}
                        {ativa > 0 && tAberto.status !== 'CANCELADO' ? (
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 }}>
                            {ativa > 1 ? (
                              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                                <Pressable onPress={() => setSel((x) => ({ ...x, [i.id]: Math.max(1, n - 1) }))} style={{ width: 30, height: 30, borderRadius: 15, borderWidth: 1, borderColor: cor.linha, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: cor.tinta, fontWeight: '800' }}>−</Text></Pressable>
                                <Text style={{ minWidth: 18, textAlign: 'center', fontWeight: '800', color: cor.tinta }}>{n}</Text>
                                <Pressable onPress={() => setSel((x) => ({ ...x, [i.id]: Math.min(ativa, n + 1) }))} style={{ width: 30, height: 30, borderRadius: 15, borderWidth: 1, borderColor: cor.linha, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: cor.tinta, fontWeight: '800' }}>+</Text></Pressable>
                              </View>
                            ) : null}
                            <Pressable onPress={() => setPendente({ id: i.id, qtd: n, nome: i.nome })} style={{ backgroundColor: cor.erroSuave, borderRadius: 8, paddingVertical: 5, paddingHorizontal: 12 }}>
                              <Text style={{ color: cor.erroTexto, fontWeight: '600', fontSize: 13 }}>{ativa > 1 ? `Cancelar ${n}` : 'Cancelar item'}</Text>
                            </Pressable>
                          </View>
                        ) : null}
                      </View>
                    );
                  })}
                </ScrollView>
              </>
            ) : null}
            <Pressable onPress={() => setAberto(null)} style={{ marginTop: 12, padding: 12, borderRadius: 12, borderWidth: 1, borderColor: cor.linha, alignItems: 'center' }}>
              <Text style={{ fontWeight: '800', color: cor.tinta }}>Fechar</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
      <Confirmacao
        aberto={!!pendente}
        titulo="Cancelar item?"
        texto={pendente ? `Deseja realmente cancelar ${pendente.qtd}× ${pendente.nome}? O cliente verá o item como cancelado e ele sairá da conta.` : ''}
        sim="Sim, cancelar"
        voltar="Voltar"
        aoConfirmar={() => { const p = pendente; setPendente(null); if (p) cancelarItem(p.id, p.qtd); }}
        aoFechar={() => setPendente(null)}
      />
      <Confirmacao
        aberto={!!cancelando}
        titulo="Cancelar o pedido INTEIRO?"
        texto="Isso cancela todos os itens abaixo. Para cancelar só alguns, toque no pedido e use o cancelamento por item."
        lista={(() => { const t = [...(dados?.novos ?? []), ...(dados?.confirmados ?? []), ...(dados?.sairam ?? [])].find((x) => x.id === cancelando); return t ? t.itens.filter((i) => i.qtd - i.cancelada > 0).map((i) => `${i.qtd - i.cancelada}× ${i.nome}`) : []; })()}
        sim="Sim, cancelar tudo"
        voltar="Voltar"
        aoConfirmar={() => { const t = [...(dados?.novos ?? []), ...(dados?.confirmados ?? []), ...(dados?.sairam ?? [])].find((x) => x.id === cancelando); if (t) cancelar(t); }}
        aoFechar={() => setCancelando(null)}
      />
      {estacao === 'cozinha' ? (
        <Pressable onPress={reiniciar} style={{ padding: 12, alignItems: 'center' }}>
          <Text style={{ color: cor.suave, textDecorationLine: 'underline' }}>Reiniciar demo</Text>
        </Pressable>
      ) : null}
    </View>
  );
}
