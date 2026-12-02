import { useState } from 'react';
import { Image, Linking, Platform, Pressable, TextInput, useWindowDimensions, View } from 'react-native';
import { IDIOMAS, useI18n } from './i18n';
import { MARRECO } from './marreco';
import { useTema } from './tema';
import { cor, raio, sombra } from './theme';
import { Text } from './ui';

const REMOTO = 'https://static.nossomenu.app/img/';

export function Logo({ altura = 36 }: { altura?: number }) {
  const [remoto, setRemoto] = useState(false);
  return <Image source={{ uri: remoto ? REMOTO + MARRECO.logo : `/fotos/${MARRECO.logo}` }} onError={() => setRemoto(true)} resizeMode="contain" style={{ height: altura, width: altura * 2.2 }} accessibilityLabel={MARRECO.nome} />;
}

/** Compartilhar: folha nativa do celular; se não houver, copia o link. */
export function useCompartilhar(aoCopiar?: () => void) {
  return async () => {
    const url = Platform.OS === 'web' ? window.location.origin : MARRECO.siteCardapio;
    try {
      if (typeof navigator !== 'undefined' && (navigator as Navigator & { share?: unknown }).share) { await navigator.share({ title: MARRECO.nome, url }); return; }
      await navigator.clipboard.writeText(url);
      aoCopiar?.();
    } catch { /* cancelado */ }
  };
}

const icone = { width: 40, height: 40, borderRadius: 20, alignItems: 'center' as const, justifyContent: 'center' as const };

/** Cabeçalho do cardápio: ☰ (à ESQUERDA da busca), busca, Instagram, compartilhar, Aa (texto/aparência) e idioma. */
export function Topo({ busca, setBusca, abrirMenu }: { busca: string; setBusca: (s: string) => void; abrirMenu: () => void }) {
  const { t, idioma, setIdioma } = useI18n();
  const { modo, setModo, maior, menor, restaurar, escala } = useTema();
  const [painel, setPainel] = useState<null | 'aa' | 'idioma'>(null);
  const [copiado, setCopiado] = useState(false);
  const alternar = (p: 'aa' | 'idioma') => setPainel((x) => (x === p ? null : p));

  const { width } = useWindowDimensions();
  const largo = width >= 560; // no celular, Instagram e compartilhar ficam no menu lateral
  const compartilhar = useCompartilhar(() => { setCopiado(true); setTimeout(() => setCopiado(false), 2000); });

  const G = (txt: string, onPress: () => void, rotulo: string, ativo = false) => (
    <Pressable onPress={onPress} accessibilityLabel={rotulo} style={[icone, ativo && { backgroundColor: cor.linha }]}>
      <Text style={{ fontSize: 18, color: cor.tinta, fontWeight: '800' }}>{txt}</Text>
    </Pressable>
  );

  return (
    <View style={{ backgroundColor: cor.cartao, zIndex: 20 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingVertical: 8, gap: 2 }}>
        {G('☰', abrirMenu, t('menu'))}
        <View style={{ flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', backgroundColor: cor.fundo, borderRadius: 20, paddingHorizontal: 12, height: 40, marginHorizontal: 4, borderWidth: 1, borderColor: cor.linha }}>
          <Text style={{ color: cor.suave, marginRight: 6 }}>🔍</Text>
          <TextInput
            value={busca} onChangeText={setBusca} placeholder={t('buscar')} placeholderTextColor={cor.suave}
            style={{ flex: 1, minWidth: 0, color: cor.tinta, fontSize: 15, outlineStyle: 'none' } as object}
          />
          {busca ? <Pressable onPress={() => setBusca('')} accessibilityLabel={t('fechar')}><Text style={{ color: cor.suave, fontSize: 16 }}>✕</Text></Pressable> : null}
        </View>
        {largo ? G('◎', () => { Linking.openURL(MARRECO.instagram); }, t('instagram')) : null}
        {largo ? G('⤴', compartilhar, t('compartilhar')) : null}
        {G('Aa', () => alternar('aa'), t('acessibilidade'), painel === 'aa')}
        {G('🌐', () => alternar('idioma'), t('idioma'), painel === 'idioma')}
      </View>

      {painel === 'aa' ? (
        <View style={{ position: 'absolute', top: 56, right: 8, width: 260, backgroundColor: cor.cartao, borderRadius: raio, padding: 14, borderWidth: 1, borderColor: cor.linha, ...sombra }}>
          <Text style={{ fontWeight: '800', color: cor.tinta, marginBottom: 8 }}>{t('tamanhoTexto')}</Text>
          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 14 }}>
            <Pressable onPress={menor} style={btn()}><Text style={{ color: cor.tinta, fontWeight: '800' }}>A−</Text></Pressable>
            <Pressable onPress={restaurar} style={btn()}><Text style={{ color: cor.tinta, fontWeight: '800' }}>{Math.round(escala * 100)}%</Text></Pressable>
            <Pressable onPress={maior} style={btn()}><Text style={{ color: cor.tinta, fontWeight: '800' }}>A+</Text></Pressable>
          </View>
          <Text style={{ fontWeight: '800', color: cor.tinta, marginBottom: 8 }}>{t('aparencia')}</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Pressable onPress={() => setModo('claro')} style={[btn(), modo === 'claro' && ativoBtn()]}><Text style={{ color: cor.tinta, fontWeight: '700' }}>☀ {t('claro')}</Text></Pressable>
            <Pressable onPress={() => setModo('escuro')} style={[btn(), modo === 'escuro' && ativoBtn()]}><Text style={{ color: cor.tinta, fontWeight: '700' }}>☾ {t('escuro')}</Text></Pressable>
          </View>
        </View>
      ) : null}

      {painel === 'idioma' ? (
        <View style={{ position: 'absolute', top: 56, right: 8, width: 240, backgroundColor: cor.cartao, borderRadius: raio, paddingVertical: 6, borderWidth: 1, borderColor: cor.linha, ...sombra }}>
          {IDIOMAS.map((i) => (
            <Pressable key={i.id} onPress={() => { setIdioma(i.id); setPainel(null); }} style={{ paddingHorizontal: 14, paddingVertical: 11, flexDirection: 'row', gap: 10, backgroundColor: i.id === idioma ? cor.linha : 'transparent' }}>
              <Text>{i.bandeira}</Text>
              <Text style={{ color: cor.tinta, fontWeight: i.id === idioma ? '800' : '500' }}>{i.nome}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}
      {copiado ? <View style={{ position: 'absolute', top: 56, alignSelf: 'center', backgroundColor: cor.tinta, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20 }}><Text style={{ color: cor.cartao, fontWeight: '700' }}>{t('linkCopiado')}</Text></View> : null}
    </View>
  );
}
const btn = () => ({ flex: 1, height: 40, borderRadius: 12, alignItems: 'center' as const, justifyContent: 'center' as const, borderWidth: 1, borderColor: cor.linha });
const ativoBtn = () => ({ backgroundColor: cor.linha, borderColor: cor.primaria });
