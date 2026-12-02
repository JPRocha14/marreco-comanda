import { ScrollView, useWindowDimensions, View } from 'react-native';
import { api, Conta, EstadoComanda, useAtualizando } from '../src/api';
import { Esqueleto } from '../src/Esqueleto';
import { brl } from '../src/format';
import { Nav } from '../src/Nav';
import { cor, raio, sombra } from '../src/theme';
import { useTema } from '../src/tema';
import { Text } from '../src/ui';
import { useExigirSessao } from '../src/useSessao';

const ROTULO = { NOVO: 'Enviado', CONFIRMADO: 'Em preparo', SAIU: 'Saiu' } as const;
const corStatus = () => ({ NOVO: cor.suave, CONFIRMADO: cor.alerta, SAIU: cor.ok }) as const;

export default function Pedidos() {
  useTema();
  const { width: largura } = useWindowDimensions();
  const comanda = useAtualizando(() => api<EstadoComanda>('/api/comanda'), 2500);
  // A conta é só leitura. Consultá-la também registra o evento "conta_consultada".
  const conta = useAtualizando(() => api<Conta>('/api/conta'), 15000);
  useExigirSessao(comanda.erro ?? conta.erro);
  const c = conta.dados;

  return (
    <View style={{ flex: 1, backgroundColor: cor.fundo }}>
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14, maxWidth: 640, width: '100%', alignSelf: 'center' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <Text numberOfLines={1} style={{ flexShrink: 1, fontSize: largura < 360 ? 15 : 17, fontWeight: '800', color: cor.tinta }}>{comanda.dados?.cliente ?? ''} · Comanda {comanda.dados?.numero ?? '–'}</Text>
          <View style={{ flexShrink: 0, paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8, backgroundColor: cor.cartao }}>
            <Text numberOfLines={1} style={{ fontSize: 12, color: cor.suave }}>Mesa {comanda.dados?.mesa ?? '–'}</Text>
          </View>
        </View>

        <Text style={titulo()}>Pedidos</Text>
        {!comanda.dados ? <Esqueleto linhas={2} /> : comanda.dados.pedidos.length === 0 ? (
          <Text style={{ color: cor.suave }}>Nenhum pedido ainda. Vá ao cardápio para fazer o primeiro.</Text>
        ) : comanda.dados.pedidos.map((p) => (
          <View key={p.id} style={{ backgroundColor: cor.cartao, borderRadius: raio, padding: 14, ...sombra }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={{ fontWeight: '800', color: cor.tinta }}>Pedido {p.numero}</Text>
              <Text style={{ fontWeight: '800', color: corStatus()[p.status] }}>{ROTULO[p.status]}</Text>
            </View>
            {p.itens.map((i, k) => (
              <Text key={k} style={{ color: cor.suave, marginTop: 4 }}>{i.qtd}× {i.nome}{i.incluso ? '' : '  (fora do rodízio)'}</Text>
            ))}
          </View>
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
