import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { api, ErroApi, TicketView, useAtualizando } from './api';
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
  useEffect(() => {
    const id = setInterval(() => setAgora(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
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
          <View key={t.id} style={{ backgroundColor: cor.cartao, borderRadius: raio, padding: 16, marginBottom: 12, borderLeftWidth: 6, borderLeftColor: t.status === 'CANCELADO' ? cor.erro : destaque, opacity: t.status === 'CANCELADO' ? 0.8 : 1, ...sombra }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <Text style={{ fontSize: 24, fontWeight: '900', color: cor.tinta }}>Mesa {t.mesa}</Text>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={{ color: cor.suave, fontSize: 13 }}>Pedido às {hora(t.criadoEm)}</Text>
                <Text style={{ color: corTempo, backgroundColor: fundoTempo, fontWeight: '900', fontSize: 20, paddingHorizontal: 8, borderRadius: 8, fontVariant: ['tabular-nums'], marginTop: 6 }}>{cronometro(total)}</Text>
                {t.status !== 'CANCELADO' ? (
                  cancelando === t.id ? (
                    <View style={{ flexDirection: 'row', gap: 6, marginTop: 6 }}>
                      <Pressable onPress={() => cancelar(t)} style={{ backgroundColor: cor.erroFundo, borderRadius: 8, paddingVertical: 4, paddingHorizontal: 10 }}>
                        <Text style={{ color: cor.erro, fontWeight: '800', fontSize: 12 }}>Sim, cancelar</Text>
                      </Pressable>
                      <Pressable onPress={() => setCancelando(null)} style={{ borderRadius: 8, paddingVertical: 4, paddingHorizontal: 8 }}>
                        <Text style={{ color: cor.suave, fontSize: 12 }}>Voltar</Text>
                      </Pressable>
                    </View>
                  ) : (
                    <Pressable onPress={() => setCancelando(t.id)} accessibilityLabel="Cancelar pedido" style={{ backgroundColor: cor.erroSuave, borderRadius: 8, paddingVertical: 3, paddingHorizontal: 10, marginTop: 8 }}>
                      <Text style={{ color: cor.erroTexto, fontWeight: '600', fontSize: 12 }}>Cancelar pedido</Text>
                    </Pressable>
                  )
                ) : null}
              </View>
            </View>
            <Text style={{ color: cor.suave, marginBottom: 8 }}>{t.cliente} · pedido {t.pedidoNumero}</Text>
            {t.itens.map((i, k) => (
              <Text key={k} style={{ fontSize: 18, fontWeight: '700', color: cor.tinta, marginTop: 2 }}>{i.qtd}× {i.nome}</Text>
            ))}
            {acao ? (
              <Pressable onPress={() => avancar(t)} style={{ backgroundColor: destaque, borderRadius: 12, padding: 14, marginTop: 14, alignItems: 'center' }}>
                <Text style={{ color: '#fff', fontWeight: '900', fontSize: 16 }}>{acao}</Text>
              </Pressable>
            ) : null}
          </View>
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
      {estacao === 'cozinha' ? (
        <Pressable onPress={reiniciar} style={{ padding: 12, alignItems: 'center' }}>
          <Text style={{ color: cor.suave, textDecorationLine: 'underline' }}>Reiniciar demo</Text>
        </Pressable>
      ) : null}
    </View>
  );
}
