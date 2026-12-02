import { Linking, Modal, Pressable, ScrollView, View } from 'react-native';
import { useI18n } from './i18n';
import { MARRECO } from './marreco';
import { cor } from './theme';
import { Logo, useCompartilhar } from './Topo';
import { Text } from './ui';

/** Menu lateral (esquerda), com o mesmo conteúdo do cardápio oficial. */
export function MenuLateral({ aberto, fechar, irCardapio }: { aberto: boolean; fechar: () => void; irCardapio: () => void }) {
  const { t } = useI18n();
  const compartilhar = useCompartilhar();
  const abrir = (url: string) => { Linking.openURL(url); };
  const item = (rotulo: string, onPress: () => void, sub?: string) => (
    <Pressable onPress={onPress} style={{ paddingVertical: 14, paddingHorizontal: 20, borderBottomWidth: 1, borderBottomColor: cor.linha }}>
      <Text style={{ fontSize: 16, fontWeight: '700', color: cor.tinta }}>{rotulo}</Text>
      {sub ? <Text style={{ fontSize: 13, color: cor.suave, marginTop: 2 }}>{sub}</Text> : null}
    </Pressable>
  );
  return (
    <Modal visible={aberto} transparent animationType="fade" onRequestClose={fechar}>
      <View style={{ flex: 1, flexDirection: 'row' }}>
        <View style={{ width: '82%', maxWidth: 340, backgroundColor: cor.cartao, height: '100%' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16 }}>
            <Logo altura={44} />
            <Pressable onPress={fechar} accessibilityLabel={t('fechar')} style={{ padding: 8 }}><Text style={{ fontSize: 22, color: cor.tinta }}>✕</Text></Pressable>
          </View>
          <ScrollView>
            {item(t('cardapio'), () => { fechar(); irCardapio(); })}
            {item(t('reservas'), () => abrir(MARRECO.reservas))}
            {item(t('delivery'), () => abrir(MARRECO.delivery))}
            {item(t('infoWhats'), () => abrir(MARRECO.whatsappInfo))}
            {item(t('endereco'), () => abrir(MARRECO.mapa), MARRECO.endereco)}
            {item(t('localizacao'), () => abrir(MARRECO.mapa), MARRECO.cidade)}
            {item(t('instagram'), () => abrir(MARRECO.instagram), MARRECO.instagramUsuario)}
            {item(t('compartilhar'), compartilhar)}
            <View style={{ padding: 20 }}>
              <Text style={{ fontSize: 14, fontWeight: '800', color: cor.tinta, marginBottom: 8 }}>{t('horarios')}</Text>
              {MARRECO.horarios.map((h, i) => (
                <View key={i} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 3 }}>
                  <Text style={{ color: cor.suave, fontSize: 14 }}>{t('d' + i)}</Text>
                  <Text style={{ color: cor.tinta, fontSize: 14 }}>{h}</Text>
                </View>
              ))}
              <Text style={{ color: cor.suave, fontSize: 13, marginTop: 16 }}>{MARRECO.frase}</Text>
            </View>
          </ScrollView>
        </View>
        <Pressable onPress={fechar} style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)' }} accessibilityLabel={t('fechar')} />
      </View>
    </Modal>
  );
}
