import { ScrollView, useWindowDimensions, View } from 'react-native';
import { Foto } from './Foto';
import { MARRECO } from './marreco';
import { cor } from './theme';

/** Fotos do restaurante: faixa que rola para o lado (sem setas, sem troca automática, sem clique), como no site. */
export function Carrossel() {
  const { width } = useWindowDimensions();
  const largura = Math.min(width, 640);
  const w = Math.round(largura * 0.88);
  const h = Math.round(w / 2.1);
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} snapToInterval={w + 12} decelerationRate="fast" contentContainerStyle={{ paddingHorizontal: 12, paddingVertical: 12, gap: 12 }} style={{ backgroundColor: cor.fundo }}>
      {MARRECO.carrossel.map((f) => (
        <View key={f} pointerEvents="none" style={{ width: w, height: h, borderRadius: 20, overflow: 'hidden', backgroundColor: cor.linha }}>
          <Foto arquivo={f} style={{ width: '100%', height: '100%' }} />
        </View>
      ))}
    </ScrollView>
  );
}
