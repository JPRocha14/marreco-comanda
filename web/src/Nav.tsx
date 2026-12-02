import { Link, usePathname } from 'expo-router';
import { Pressable, View } from 'react-native';
import { useI18n } from './i18n';
import { useTema } from './tema';
import { cor } from './theme';
import { Text } from './ui';

export function Nav() {
  const rota = usePathname();
  useTema();
  const { t } = useI18n();
  const aba = (href: '/cardapio' | '/pedidos', rotulo: string) => (
    <Link href={href} replace asChild>
      <Pressable style={{ flex: 1, paddingVertical: 14, alignItems: 'center', borderTopWidth: 3, borderTopColor: rota === href ? cor.primariaTexto : 'transparent' }}>
        <Text style={{ fontWeight: '800', color: rota === href ? cor.primariaTexto : cor.suave }}>{rotulo}</Text>
      </Pressable>
    </Link>
  );
  return (
    <View style={{ flexDirection: 'row', backgroundColor: cor.cartao, borderTopWidth: 1, borderTopColor: cor.linha }}>
      {aba('/cardapio', t('cardapio'))}
      {aba('/pedidos', t('pedidosConta'))}
    </View>
  );
}
