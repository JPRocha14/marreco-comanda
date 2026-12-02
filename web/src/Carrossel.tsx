import { useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { Foto } from './Foto';
import { MARRECO } from './marreco';
import { cor } from './theme';
import { Text } from './ui';

/** Fotos do ambiente e das pessoas (não clicáveis), com setas e troca automática, como no site. */
export function Carrossel() {
  const fotos = MARRECO.carrossel;
  const [i, setI] = useState(0);
  const ref = useRef(i);
  ref.current = i;
  useEffect(() => { const t = setInterval(() => setI((x) => (x + 1) % fotos.length), 5000); return () => clearInterval(t); }, [fotos.length]);
  const seta = (lado: 'left' | 'right', d: number, txt: string) => (
    <Pressable onPress={() => setI((x) => (x + d + fotos.length) % fotos.length)} style={{ position: 'absolute', top: '50%', marginTop: -18, [lado]: 8, width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(0,0,0,0.4)', alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ color: '#fff', fontSize: 20, fontWeight: '800' }}>{txt}</Text>
    </Pressable>
  );
  return (
    <View style={{ marginHorizontal: 12, marginTop: 12, borderRadius: 16, overflow: 'hidden', aspectRatio: 16 / 9, backgroundColor: cor.linha }} pointerEvents="box-none">
      <Foto arquivo={fotos[i]} style={{ width: '100%', height: '100%' }} />
      {seta('left', -1, '‹')}
      {seta('right', 1, '›')}
      <View style={{ position: 'absolute', bottom: 8, left: 0, right: 0, flexDirection: 'row', justifyContent: 'center', gap: 6 }}>
        {fotos.map((_, k) => <View key={k} style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: k === i ? '#fff' : 'rgba(255,255,255,0.5)' }} />)}
      </View>
    </View>
  );
}
