import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { api, ErroApi, TicketView, useAtualizando } from './api';
import { Esqueleto } from './Esqueleto';
import { hora, minutosDesde } from './format';
import { cor, raio, sombra } from './theme';

type Estacao = 'cozinha' | 'bar';

export function EstacaoTela({ estacao }: { estacao: Estacao }) {
  const { dados, erro, recarregar } = useAtualizando(
    () => api<{ novos: TicketView[]; confirmados: TicketView[]; sairam: TicketView[] }>(`/api/estacoes/${estacao}/tickets`),
    2000,
  );
  const [aviso, setAviso] = useState<string | null>(null);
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

  async function reiniciar() {
    await api('/api/demo/reiniciar', { metodo: 'POST' });
    recarregar();
  }

  const coluna = (titulo: string, lista: TicketView[] | undefined, acao: string | null) => (
    <View style={{ flex: 1, minWidth: 300 }}>
      <Text style={{ fontSize: 16, fontWeight: '900', color: cor.tinta, marginBottom: 10 }}>{titulo} {lista ? `(${lista.length})` : ''}</Text>
      {!lista ? <Esqueleto linhas={2} /> : lista.length === 0 ? <Text style={{ color: cor.suave }}>Nada por aqui.</Text> : lista.map((t) => {
        const min = minutosDesde(t.criadoEm);
        return (
          <View key={t.id} style={{ backgroundColor: cor.cartao, borderRadius: raio, padding: 16, marginBottom: 12, borderLeftWidth: 6, borderLeftColor: destaque, ...sombra }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <Text style={{ fontSize: 24, fontWeight: '900', color: cor.tinta }}>Mesa {t.mesa}</Text>
              <Text style={{ color: min >= 10 ? cor.erro : cor.suave, fontWeight: '700' }}>{hora(t.criadoEm)} · {min} min</Text>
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
        {coluna('Novos', dados?.novos, 'Confirmar')}
        {coluna('Em preparo', dados?.confirmados, 'Saiu')}
        {coluna('Saíram (últimos)', dados?.sairam, null)}
      </ScrollView>
      {estacao === 'cozinha' ? (
        <Pressable onPress={reiniciar} style={{ padding: 12, alignItems: 'center' }}>
          <Text style={{ color: cor.suave, textDecorationLine: 'underline' }}>Reiniciar demo</Text>
        </Pressable>
      ) : null}
    </View>
  );
}
