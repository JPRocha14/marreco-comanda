import { View } from 'react-native';
import { cor } from './theme';

// Carregamento em "esqueleto" (mesmo padrão do DoaMed), em vez de spinner.
export function Esqueleto({ linhas = 4 }: { linhas?: number }) {
  return (
    <View style={{ padding: 16, gap: 12 }}>
      {Array.from({ length: linhas }).map((_, i) => (
        <View key={i} style={{ height: 72, borderRadius: 14, backgroundColor: cor.linha, opacity: 0.6 }} />
      ))}
    </View>
  );
}
