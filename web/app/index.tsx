import { Link } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { cor, raio, sombra } from '../src/theme';

const BASE = process.env.EXPO_PUBLIC_API_URL ?? '';

function Atalho({ href, titulo, sub }: { href: string; titulo: string; sub: string }) {
  return (
    <Link href={href as never} asChild>
      <Pressable style={{ backgroundColor: cor.cartao, borderRadius: raio, padding: 18, marginBottom: 12, ...sombra }}>
        <Text style={{ fontSize: 18, fontWeight: '800', color: cor.tinta }}>{titulo}</Text>
        <Text style={{ color: cor.suave, marginTop: 2 }}>{sub}</Text>
      </Pressable>
    </Link>
  );
}

// Página do apresentador: não faz parte do fluxo do cliente.
export default function Apresentador() {
  return (
    <ScrollView contentContainerStyle={{ padding: 24, maxWidth: 520, width: '100%', alignSelf: 'center' }}>
      <Text style={{ fontSize: 30, fontWeight: '900', color: cor.primaria }}>O Marreco</Text>
      <Text style={{ fontSize: 16, color: cor.suave, marginBottom: 24 }}>Comanda digital · demonstração</Text>
      <Atalho href="/c/demo-mesa-14" titulo="Abrir comanda da mesa 14" sub="Mesmo destino do QR · últimos 4 dígitos: 4444" />
      <Atalho href="/cozinha" titulo="Tela da cozinha" sub="Abra no notebook (simula o tablet)" />
      <Atalho href="/bar" titulo="Tela do bar" sub="Bebidas e drinks" />
      <Pressable
        onPress={() => { window.location.href = BASE + '/qr'; }}
        style={{ backgroundColor: cor.tinta, borderRadius: raio, padding: 18, ...sombra }}
      >
        <View>
          <Text style={{ fontSize: 18, fontWeight: '800', color: '#fff' }}>Mostrar QR da comanda</Text>
          <Text style={{ color: '#d6cdbd', marginTop: 2 }}>Para escanear com o celular da apresentação</Text>
        </View>
      </Pressable>
    </ScrollView>
  );
}
