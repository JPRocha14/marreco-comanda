import { useState } from 'react';
import { Image, StyleProp, View, ViewStyle } from 'react-native';
import { cor } from './theme';

const REMOTO = 'https://static.nossomenu.app/img/';

/**
 * Foto do item: usa a cópia local (/fotos/…, baixada por `npm run fotos`) e, se ela não existir,
 * cai para o arquivo original no cardápio do Marreco. Os arquivos não são recomprimidos.
 */
export function Foto({ arquivo, style }: { arquivo: string | null; style: StyleProp<ViewStyle> }) {
  const [etapa, setEtapa] = useState(0); // 0 local · 1 original · 2 sem imagem
  if (!arquivo || etapa > 1) return <View style={[{ backgroundColor: cor.linha }, style]} />;
  const uri = etapa === 0 ? `/fotos/${arquivo}` : REMOTO + arquivo;
  return (
    <Image
      source={{ uri }}
      resizeMode="cover"
      onError={() => setEtapa((e) => e + 1)}
      style={[{ backgroundColor: cor.linha }, style as object]}
    />
  );
}
