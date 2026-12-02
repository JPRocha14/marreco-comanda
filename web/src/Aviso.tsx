import { View } from 'react-native';
import { cor } from './theme';
import { useTema } from './tema';
import { Text } from './ui';

// Aviso "Em destaque" do cardápio oficial do Marreco (o site mostra este texto em português em todos os idiomas).
export const AVISO = 'Alguns itens são preparados em óleo compartilhado com frutos do mar. Se você possui alergia alimentar, por favor informe nossa equipe antes de fazer o pedido.';

export function Aviso() {
  const { modo } = useTema();
  const escuro = modo === 'escuro';
  return (
    <View style={{ marginTop: 16, marginHorizontal: 10, marginBottom: 20, borderRadius: 14, borderWidth: 1, borderColor: escuro ? cor.linha : '#E8E5DF', backgroundColor: cor.cartao, shadowColor: '#1E1A14', shadowOpacity: 0.05, shadowRadius: 18, shadowOffset: { width: 0, height: 4 } }}>
      <View style={{ padding: 20, gap: 12 }}>
        <Text style={{ fontSize: 11, fontWeight: '700', letterSpacing: 1.32, textTransform: 'uppercase', color: escuro ? '#C9B58A' : '#78674C' }}>Em destaque</Text>
        <Text style={{ fontSize: 15, lineHeight: 24.75, fontWeight: '500', color: cor.tinta }}>{AVISO}</Text>
      </View>
    </View>
  );
}
