import { Link, usePathname } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { cor } from './theme';

export function Nav() {
  const rota = usePathname();
  const aba = (href: '/cardapio' | '/pedidos', rotulo: string) => (
    <Link href={href} replace asChild>
      <Pressable style={{ flex: 1, paddingVertical: 14, alignItems: 'center', borderTopWidth: 3, borderTopColor: rota === href ? cor.primaria : 'transparent' }}>
        <Text style={{ fontWeight: '800', color: rota === href ? cor.primaria : cor.suave }}>{rotulo}</Text>
      </Pressable>
    </Link>
  );
  return (
    <View style={{ flexDirection: 'row', backgroundColor: cor.cartao, borderTopWidth: 1, borderTopColor: cor.linha }}>
      {aba('/cardapio', 'Cardápio')}
      {aba('/pedidos', 'Pedidos e conta')}
    </View>
  );
}
