import { Modal, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import type { ItemCardapio } from './api';
import { brl } from './format';
import { Foto } from './Foto';
import { Icone } from './Icone';
import { useI18n } from './i18n';
import { cor } from './theme';
import { useCompartilhar } from './Topo';
import { Text } from './ui';

/** Detalhe do item, como no cardápio oficial: folha que sobe de baixo, foto ampliada, descrição completa e preço. */
export function ItemDetalhe({ item, qtd, mudar, fechar, erro }: { item: ItemCardapio | null; qtd: number; mudar: (d: number) => void; fechar: () => void; erro?: string | null }) {
  const { t } = useI18n();
  const { width, height } = useWindowDimensions();
  const compartilhar = useCompartilhar();
  const larg = Math.min(width, 640);
  return (
    <Modal visible={!!item} transparent animationType="slide" onRequestClose={fechar}>
      <View style={{ flex: 1, justifyContent: 'flex-end', alignItems: 'center' }}>
        <Pressable onPress={fechar} accessibilityLabel={t('fechar')} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)' }} />
        {item ? (
          <View style={{ width: larg, maxHeight: height * 0.92, backgroundColor: cor.cartao, borderTopLeftRadius: 24, borderTopRightRadius: 24, overflow: 'hidden' }}>
            <ScrollView bounces={false}>
              <View>
                {item.foto ? <Foto arquivo={item.foto} style={{ width: '100%', aspectRatio: 1.5 }} /> : <View style={{ height: 24 }} />}
                <Pressable onPress={fechar} accessibilityLabel={t('fechar')} style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 36, alignItems: 'center', justifyContent: 'center' }}>
                  <View style={{ width: 60, height: 5, borderRadius: 3, backgroundColor: item.foto ? '#fff' : cor.linha }} />
                </Pressable>
              </View>
              <View style={{ padding: 20, paddingBottom: 16 }}>
                <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
                  <Text style={{ flex: 1, fontSize: 24, fontWeight: '800', color: cor.tinta }}>{item.nome}</Text>
                  <Pressable onPress={compartilhar} accessibilityLabel={t('compartilhar')} style={{ width: 44, height: 44, borderRadius: 22, borderWidth: 1.5, borderColor: cor.suave, alignItems: 'center', justifyContent: 'center' }}>
                    <Icone nome="share" tam={20} cor={cor.suave} />
                  </Pressable>
                </View>
                {item.descricao ? <Text style={{ marginTop: 12, fontSize: 16, lineHeight: 24, color: cor.suave }}>{item.descricao}</Text> : null}
                <View style={{ marginTop: 16, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
                  {item.precoCents !== null ? (
                    <View style={{ paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20, backgroundColor: cor.fundo, borderWidth: 1, borderColor: cor.linha }}>
                      <Text style={{ fontSize: 16, fontWeight: '800', color: cor.tinta }}>{brl(item.precoCents)}</Text>
                    </View>
                  ) : null}
                  {item.incluso ? <Text style={{ fontSize: 15, fontWeight: '800', color: cor.ok }}>{t('incluso')}</Text> : null}
                </View>
              </View>
            </ScrollView>
            {erro ? <Text style={{ color: cor.erro, fontWeight: '700', paddingHorizontal: 20, paddingTop: 10, textAlign: 'center' }}>{erro}</Text> : null}
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 20, padding: 14, borderTopWidth: 1, borderTopColor: cor.linha }}>
              {qtd > 0 ? (
                <Pressable onPress={() => mudar(-1)} accessibilityLabel="−" style={{ width: 46, height: 46, borderRadius: 23, borderWidth: 1, borderColor: cor.linha, alignItems: 'center', justifyContent: 'center' }}>
                  <Text style={{ fontSize: 26, fontWeight: '800', color: cor.tinta, marginTop: -3 }}>−</Text>
                </Pressable>
              ) : null}
              {qtd > 0 ? <Text style={{ fontSize: 20, fontWeight: '900', color: cor.tinta, minWidth: 24, textAlign: 'center' }}>{qtd}</Text> : null}
              <Pressable onPress={() => mudar(1)} accessibilityLabel="+" style={{ minWidth: 46, height: 46, borderRadius: 23, paddingHorizontal: qtd > 0 ? 0 : 28, backgroundColor: cor.primaria, alignItems: 'center', justifyContent: 'center', width: qtd > 0 ? 46 : undefined }}>
                <Text style={{ fontSize: qtd > 0 ? 26 : 16, fontWeight: '800', color: '#fff', marginTop: qtd > 0 ? -3 : 0 }}>{qtd > 0 ? '+' : `+ ${t('adicionar')}`}</Text>
              </Pressable>
            </View>
          </View>
        ) : null}
      </View>
    </Modal>
  );
}
