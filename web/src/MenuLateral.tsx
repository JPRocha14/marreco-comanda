import type React from 'react';
import { Linking, Modal, Pressable, ScrollView, View } from 'react-native';
import { Icone, IconeTraco, IconeWhats } from './Icone';
import { IDIOMAS, Idioma, useI18n } from './i18n';
import { MARRECO } from './marreco';
import { cor } from './theme';
import { Bandeira, Logo } from './Topo';
import { Text } from './ui';
import { useState } from 'react';

type Rot = Record<string, string>;
const PT: Rot = { idioma: 'Selecione o idioma', siga: 'Siga-nos', links: 'Links úteis', cardapio: 'Cardápio', reservas: 'Reservas', delivery: 'Delivery', whats: 'Informações via WhatsApp', chegar: 'Como chegar?', insta: 'Instagram', site: 'Site Oficial', end: 'Endereço:', loc: 'Localização:', mapa: 'Ver no Google Maps', hor: 'Horário de funcionamento:', dias: 'Seg,Ter,Qua,Qui,Sex,Sáb,Dom' };
const ROT: Record<Idioma, Rot> = {
  'pt-BR': PT, 'pt-PT': PT,
  en: { idioma: 'Select language', siga: 'Follow us', links: 'Useful links', cardapio: 'Menu', reservas: 'Reservations', delivery: 'Delivery', whats: 'Information via WhatsApp', chegar: 'How to get there?', insta: 'Instagram', site: 'Official Website', end: 'Address:', loc: 'Location:', mapa: 'View on Google Maps', hor: 'Opening hours:', dias: 'Mon,Tue,Wed,Thu,Fri,Sat,Sun' },
  es: { idioma: 'Selecciona el idioma', siga: 'Síguenos', links: 'Enlaces útiles', cardapio: 'Carta', reservas: 'Reservas', delivery: 'Delivery', whats: 'Información por WhatsApp', chegar: '¿Cómo llegar?', insta: 'Instagram', site: 'Sitio Oficial', end: 'Dirección:', loc: 'Ubicación:', mapa: 'Ver en Google Maps', hor: 'Horario de atención:', dias: 'Lun,Mar,Mié,Jue,Vie,Sáb,Dom' },
  fr: { idioma: 'Choisir la langue', siga: 'Suivez-nous', links: 'Liens utiles', cardapio: 'Carte', reservas: 'Réservations', delivery: 'Livraison', whats: 'Informations via WhatsApp', chegar: 'Comment venir ?', insta: 'Instagram', site: 'Site Officiel', end: 'Adresse :', loc: 'Localisation :', mapa: 'Voir sur Google Maps', hor: 'Horaires d’ouverture :', dias: 'Lun,Mar,Mer,Jeu,Ven,Sam,Dim' },
  de: { idioma: 'Sprache wählen', siga: 'Folgen Sie uns', links: 'Nützliche Links', cardapio: 'Speisekarte', reservas: 'Reservierungen', delivery: 'Lieferung', whats: 'Informationen per WhatsApp', chegar: 'Anfahrt?', insta: 'Instagram', site: 'Offizielle Website', end: 'Adresse:', loc: 'Standort:', mapa: 'Auf Google Maps ansehen', hor: 'Öffnungszeiten:', dias: 'Mo,Di,Mi,Do,Fr,Sa,So' },
};

/** Menu lateral igual ao do cardápio oficial (offcanvas à esquerda). */
export function MenuLateral({ aberto, fechar, irCardapio }: { aberto: boolean; fechar: () => void; irCardapio: () => void }) {
  const { t, idioma, setIdioma } = useI18n();
  const r = ROT[idioma];
  const [lista, setLista] = useState(false);
  const atual = IDIOMAS.find((i) => i.id === idioma) ?? IDIOMAS[0];
  const abrir = (url: string) => { Linking.openURL(url); };
  const slate = cor.suave;

  const card = (icone: React.ReactNode, rotulo: string, onPress: () => void) => (
    <Pressable onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 56, paddingVertical: 10, paddingHorizontal: 16, borderWidth: 1, borderColor: cor.linha, borderRadius: 12, backgroundColor: cor.cartao, marginBottom: 10, gap: 14 }}>
      {icone}
      <Text style={{ flex: 1, fontSize: 15, fontWeight: '700', color: cor.tinta }}>{rotulo}</Text>
      <Icone nome="box-arrow-up-right" tam={16} cor={slate} />
    </Pressable>
  );

  return (
    <Modal visible={aberto} transparent animationType="fade" onRequestClose={fechar}>
      <View style={{ flex: 1, flexDirection: 'row' }}>
        <View style={{ width: '80%', maxWidth: 320, backgroundColor: cor.cartao, height: '100%' }}>
          <View style={{ alignItems: 'center', paddingTop: 28, paddingBottom: 18, borderBottomWidth: 1, borderBottomColor: cor.linha }}>
            <Pressable onPress={fechar} accessibilityLabel={t('fechar')} style={{ position: 'absolute', top: 16, right: 16, padding: 6, zIndex: 2 }}>
              <Icone nome="x-lg" tam={20} cor={slate} />
            </Pressable>
            <Logo arquivo={MARRECO.logo} tam={78} />
            <Text style={{ marginTop: 12, fontSize: 16, fontWeight: '800', color: cor.tinta }}>{MARRECO.nome}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 }}>
              <Icone nome="geo-alt" tam={14} cor={slate} />
              <Text style={{ fontSize: 14, color: slate }}>{MARRECO.cidade}</Text>
            </View>
          </View>

          <ScrollView>
            <View style={{ padding: 24, paddingBottom: 12 }}>
              <View style={{ flexDirection: 'row', gap: 24, alignItems: 'flex-start' }}>
                <View style={{ flex: 1, zIndex: 5 }}>
                  <Text style={{ fontSize: 13, color: slate, marginBottom: 8 }}>{r.idioma}</Text>
                  <Pressable onPress={() => setLista((x) => !x)} accessibilityLabel={r.idioma} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, height: 40, paddingHorizontal: 10, borderWidth: 1, borderColor: cor.linha, borderRadius: 8 }}>
                    <Bandeira pais={atual.pais} />
                    <Text style={{ flex: 1, fontSize: 13, fontWeight: '600', color: cor.tinta }}>{atual.nome}</Text>
                    <Icone nome="caret-down-fill" tam={9} cor={cor.tinta} />
                  </Pressable>
                  {lista ? (
                    <View style={{ borderWidth: 1, borderColor: cor.linha, borderRadius: 8, marginTop: 4, backgroundColor: cor.cartao }}>
                      {IDIOMAS.map((i) => (
                        <Pressable key={i.id} onPress={() => { setIdioma(i.id); setLista(false); }} accessibilityLabel={i.nome} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 10, paddingVertical: 10 }}>
                          <Bandeira pais={i.pais} />
                          <Text style={{ flex: 1, fontSize: 13, color: cor.tinta }}>{i.nome}</Text>
                          {i.id === idioma ? <Icone nome="check-lg" tam={14} cor={cor.ok} /> : null}
                        </Pressable>
                      ))}
                    </View>
                  ) : null}
                </View>
                <View>
                  <Text style={{ fontSize: 13, color: slate, marginBottom: 8 }}>{r.siga}</Text>
                  <Pressable onPress={() => abrir(MARRECO.instagram)} accessibilityLabel={r.insta} style={{ height: 40, width: 40, alignItems: 'center', justifyContent: 'center' }}>
                    <IconeTraco nome="instagram" tam={26} cor={cor.tinta} />
                  </Pressable>
                </View>
              </View>

              <Text style={{ fontSize: 13, color: slate, marginTop: 22, marginBottom: 12 }}>{r.links}</Text>
              {card(<IconeTraco nome="cardapio" cor={slate} />, r.cardapio, () => { fechar(); irCardapio(); })}
              {card(<IconeTraco nome="reservas" cor={slate} />, r.reservas, () => abrir(MARRECO.reservas))}
              {card(<IconeTraco nome="delivery" cor={slate} />, r.delivery, () => abrir(MARRECO.delivery))}
              {card(<IconeWhats cor={slate} />, r.whats, () => abrir(MARRECO.whatsappInfo))}
              {card(<IconeTraco nome="local" cor={slate} />, r.chegar, () => abrir(MARRECO.mapa))}
              {card(<IconeTraco nome="instagram" cor={slate} />, r.insta, () => abrir(MARRECO.instagram))}
              {card(<IconeTraco nome="site" cor={slate} />, r.site, () => abrir(MARRECO.siteOficial))}
            </View>

            <View style={{ backgroundColor: cor.fundo, padding: 24, gap: 18 }}>
              <View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Icone nome="geo-alt-fill" tam={15} cor="#DC3545" />
                  <Text style={{ fontSize: 14, fontWeight: '800', color: cor.tinta }}>{r.end}</Text>
                </View>
                <Pressable onPress={() => abrir(MARRECO.mapa)}><Text style={{ marginTop: 8, marginLeft: 23, fontSize: 14, color: cor.suave }}>{MARRECO.endereco}</Text></Pressable>
              </View>
              <View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Icone nome="map-fill" tam={15} cor="#0DCAF0" />
                  <Text style={{ fontSize: 14, fontWeight: '800', color: cor.tinta }}>{r.loc}</Text>
                </View>
                <Pressable onPress={() => abrir(MARRECO.mapa)}><Text style={{ marginTop: 8, marginLeft: 23, fontSize: 14, color: cor.suave }}>{r.mapa}</Text></Pressable>
              </View>
              <View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Icone nome="clock" tam={15} cor={slate} />
                  <Text style={{ fontSize: 14, fontWeight: '800', color: cor.tinta }}>{r.hor}</Text>
                </View>
                <View style={{ marginTop: 10, marginLeft: 23 }}>
                  {MARRECO.horarios.map((h, i) => (
                    <View key={i} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 5 }}>
                      <Text style={{ color: cor.suave, fontSize: 13 }}>{r.dias.split(',')[i]}</Text>
                      <Text style={{ color: cor.suave, fontSize: 13 }}>{h}</Text>
                    </View>
                  ))}
                </View>
              </View>
            </View>
          </ScrollView>
        </View>
        <Pressable onPress={fechar} style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.45)' }} accessibilityLabel={t('fechar')} />
      </View>
    </Modal>
  );
}
