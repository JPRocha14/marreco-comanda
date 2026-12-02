import { StyleSheet, Text as RNText, TextProps } from 'react-native';
import { useTema } from './tema';

/** Text que respeita o tamanho de texto escolhido em "Aa" (A−, A, A+). */
export function Text({ style, ...resto }: TextProps) {
  const { escala } = useTema();
  const flat = StyleSheet.flatten(style) ?? {};
  const tam = (flat.fontSize ?? 14) * escala;
  return <RNText {...resto} style={[style, { fontSize: tam, lineHeight: flat.lineHeight ? flat.lineHeight * escala : undefined }]} />;
}
