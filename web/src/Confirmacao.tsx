import { Modal, Pressable, ScrollView, View } from 'react-native';
import { cor, raio, sombra } from './theme';
import { Text } from './ui';

export function Confirmacao({ aberto, titulo, texto, sim, voltar, lista, aoConfirmar, aoFechar }: {
  aberto: boolean; titulo: string; texto: string; sim: string; voltar: string; lista?: string[]; aoConfirmar: () => void; aoFechar: () => void;
}) {
  return (
    <Modal visible={aberto} transparent animationType="fade" onRequestClose={aoFechar}>
      <Pressable onPress={aoFechar} style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 24 }}>
        <Pressable onPress={() => {}} style={{ backgroundColor: cor.cartao, borderRadius: raio, padding: 20, maxWidth: 420, width: '100%', alignSelf: 'center', ...sombra }}>
          <Text style={{ fontSize: 18, fontWeight: '900', color: cor.tinta }}>{titulo}</Text>
          <Text style={{ color: cor.suave, marginTop: 8 }}>{texto}</Text>
          {lista && lista.length > 0 ? (
            <View style={{ marginTop: 12, paddingVertical: 8, paddingHorizontal: 12, borderRadius: 10, backgroundColor: cor.fundo, maxHeight: 180 }}>
              <ScrollView>{lista.map((l, k) => <Text key={k} style={{ color: cor.tinta, fontWeight: '700', paddingVertical: 2 }}>{l}</Text>)}</ScrollView>
            </View>
          ) : null}
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 18 }}>
            <Pressable onPress={aoFechar} style={{ flex: 1, padding: 13, borderRadius: 12, borderWidth: 1, borderColor: cor.linha, alignItems: 'center' }}>
              <Text style={{ fontWeight: '800', color: cor.tinta }}>{voltar}</Text>
            </Pressable>
            <Pressable onPress={aoConfirmar} style={{ flex: 1, padding: 13, borderRadius: 12, backgroundColor: cor.primaria, alignItems: 'center' }}>
              <Text style={{ fontWeight: '900', color: '#fff' }}>{sim}</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
