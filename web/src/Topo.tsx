import type React from 'react';
import { useRef, useState } from 'react';
import { Image, Linking, Platform, Pressable, TextInput, useWindowDimensions, View } from 'react-native';
import { Hamburguer, Icone } from './Icone';
import { IDIOMAS, useI18n } from './i18n';
import { MARRECO } from './marreco';
import { useTema } from './tema';
import { cor, raio, sombra } from './theme';
import { Text } from './ui';

const REMOTO = 'https://static.nossomenu.app/img/';

/** Logo do restaurante (arquivo local; se faltar, o original do cardápio). */
export function Logo({ arquivo = MARRECO.logomarca, tam = 48 }: { arquivo?: string; tam?: number }) {
  const [remoto, setRemoto] = useState(false);
  return <Image source={{ uri: remoto ? REMOTO + arquivo : `/fotos/${arquivo}` }} onError={() => setRemoto(true)} resizeMode="contain" style={{ width: tam, height: tam, backgroundColor: cor.primaria }} accessibilityLabel={MARRECO.nome} />;
}

export const Bandeira = ({ pais, larg = 22 }: { pais: string; larg?: number }) => (
  <Image source={{ uri: `https://flagcdn.com/w40/${pais}.png` }} style={{ width: larg, height: larg * 0.75, borderRadius: 2 }} resizeMode="cover" />
);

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

const caixa = (c = false) => ({ height: c ? 40 : 44, minWidth: c ? 38 : 44, paddingHorizontal: c ? 6 : 8, borderRadius: 12, borderWidth: 1, borderColor: cor.linha, backgroundColor: cor.cartao, alignItems: 'center' as const, justifyContent: 'center' as const, flexDirection: 'row' as const, gap: 6 });

/** Cabeçalho igual ao do cardápio oficial. Única diferença pedida: ☰ à esquerda da busca. */
export function Topo({ busca, setBusca, abrirMenu }: { busca: string; setBusca: (s: string) => void; abrirMenu: () => void }) {
  const { t, idioma, setIdioma } = useI18n();
  const { modo, setModo, maior, menor, restaurar } = useTema();
  const [painel, setPainel] = useState<null | 'aa' | 'idioma'>(null);
  const [copiado, setCopiado] = useState(false);
  const campo = useRef<React.ComponentRef<typeof TextInput>>(null);
  const { width } = useWindowDimensions();
  const compacto = width < 360; // celulares estreitos (até 320 px): caixas menores para a busca caber
  const largo = width >= 768; // Instagram no topo só em tela larga; no celular fica no menu lateral (como no site)
  const compartilhar = useCompartilhar(() => { setCopiado(true); setTimeout(() => setCopiado(false), 2000); });
  const atual = IDIOMAS.find((i) => i.id === idioma) ?? IDIOMAS[0];
  const alternar = (p: 'aa' | 'idioma') => setPainel((x) => (x === p ? null : p));

  return (
    <View style={{ backgroundColor: cor.cartao, zIndex: 20 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: compacto ? 6 : 8, paddingVertical: 8, gap: compacto ? 4 : 6 }}>
        <Logo tam={compacto ? 40 : 48} />
        <Pressable onPress={abrirMenu} accessibilityLabel={t('menu')} style={[caixa(compacto), { width: compacto ? 38 : 44, paddingHorizontal: 0 }]}>
          <Hamburguer cor={cor.tinta} />
        </Pressable>
        <Pressable onPress={() => campo.current?.focus()} style={[caixa(compacto), { flex: 1, minWidth: 0, justifyContent: 'flex-start', paddingHorizontal: 10 }]}>
          <Icone nome="search" tam={18} cor={cor.suave} />
          <TextInput
            ref={campo} returnKeyType="search" autoCorrect={false} autoCapitalize="none"
            value={busca} onChangeText={setBusca} placeholder={t('buscar')} placeholderTextColor={cor.suave}
            style={{ flex: 1, minWidth: 0, color: cor.tinta, fontSize: 14, fontWeight: '600', outlineStyle: 'none' } as object}
          />
          {busca ? <Pressable onPress={() => setBusca('')} accessibilityLabel={t('fechar')}><Icone nome="x-lg" tam={14} cor={cor.suave} /></Pressable> : null}
        </Pressable>
        {largo ? (
          <Pressable onPress={() => { Linking.openURL(MARRECO.instagram); }} accessibilityLabel={t('instagram')} style={caixa(compacto)}>
            <Icone nome="instagram" tam={20} cor={cor.tinta} />
          </Pressable>
        ) : null}
        <Pressable onPress={compartilhar} accessibilityLabel={t('compartilhar')} style={caixa(compacto)}>
          <Icone nome="share" tam={20} cor={cor.suave} />
        </Pressable>
        <Pressable onPress={() => alternar('aa')} accessibilityLabel={t('acessibilidade')} style={caixa(compacto)}>
          <Text style={{ fontSize: 16, fontWeight: '800', color: cor.suave }}>Aa</Text>
        </Pressable>
        <Pressable onPress={() => alternar('idioma')} accessibilityLabel={t('idioma')} style={caixa(compacto)}>
          <Bandeira pais={atual.pais} />
          <Icone nome="caret-down-fill" tam={10} cor={cor.tinta} />
        </Pressable>
      </View>

      {painel ? <Pressable onPress={() => setPainel(null)} accessibilityLabel={t('fechar')} style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 25 } as object} /> : null}

      {painel === 'aa' ? (
        <View style={{ position: 'absolute', top: 60, right: 8, width: 260, zIndex: 30, backgroundColor: cor.cartao, borderRadius: raio, padding: 14, borderWidth: 1, borderColor: cor.linha, ...sombra }}>
          <Text style={{ fontWeight: '800', color: cor.tinta, marginBottom: 8 }}>{t('tamanhoTexto')}</Text>
          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 14 }}>
            <Pressable onPress={menor} accessibilityLabel="A−" style={btn()}><Text style={{ color: cor.tinta, fontWeight: '800' }}>A−</Text></Pressable>
            <Pressable onPress={restaurar} accessibilityLabel="A" style={btn()}><Text style={{ color: cor.tinta, fontWeight: '800' }}>A</Text></Pressable>
            <Pressable onPress={maior} accessibilityLabel="A+" style={btn()}><Text style={{ color: cor.tinta, fontWeight: '800' }}>A+</Text></Pressable>
          </View>
          <Text style={{ fontWeight: '800', color: cor.tinta, marginBottom: 8 }}>{t('aparencia')}</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Pressable onPress={() => setModo('claro')} accessibilityLabel={t('claro')} style={[btn(), modo === 'claro' && ativoBtn()]}><Icone nome="sun" tam={20} cor={cor.tinta} /></Pressable>
            <Pressable onPress={() => setModo('escuro')} accessibilityLabel={t('escuro')} style={[btn(), modo === 'escuro' && ativoBtn()]}><Icone nome="moon-stars" tam={20} cor={cor.tinta} /></Pressable>
          </View>
        </View>
      ) : null}

      {painel === 'idioma' ? (
        <View style={{ position: 'absolute', top: 60, right: 8, width: 200, zIndex: 30, backgroundColor: cor.cartao, borderRadius: raio, paddingVertical: 6, borderWidth: 1, borderColor: cor.linha, ...sombra }}>
          {IDIOMAS.map((i) => (
            <Pressable key={i.id} onPress={() => { setIdioma(i.id); setPainel(null); }} accessibilityLabel={i.nome} style={{ paddingHorizontal: 14, paddingVertical: 11, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Bandeira pais={i.pais} />
              <Text style={{ color: cor.tinta, fontWeight: '600', flex: 1 }}>{i.nome}</Text>
              {i.id === idioma ? <Icone nome="check-lg" tam={16} cor={cor.ok} /> : null}
            </Pressable>
          ))}
        </View>
      ) : null}
      {copiado ? <View style={{ position: 'absolute', top: 60, alignSelf: 'center', backgroundColor: cor.tinta, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20 }}><Text style={{ color: cor.cartao, fontWeight: '700' }}>{t('linkCopiado')}</Text></View> : null}
    </View>
  );
}
const btn = () => ({ flex: 1, height: 40, borderRadius: 12, alignItems: 'center' as const, justifyContent: 'center' as const, borderWidth: 1, borderColor: cor.linha });
const ativoBtn = () => ({ backgroundColor: cor.linha, borderColor: cor.primaria });
