import type React from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, TextInput, View } from 'react-native';
import { api, ErroApi, sessao } from '../../src/api';
import { Text } from '../../src/ui';
import { cor, raio, sombra } from '../../src/theme';

export default function Validacao() {
  const { token } = useLocalSearchParams<{ token: string }>();
  const router = useRouter();
  const [digitos, setDigitos] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [bloqueada, setBloqueada] = useState(false);
  const [carregando, setCarregando] = useState(true);
  const [enviando, setEnviando] = useState(false);
  const input = useRef<React.ComponentRef<typeof TextInput>>(null);

  useEffect(() => {
    api<{ bloqueada: boolean }>(`/api/qr/${token}`)
      .then((r) => { setBloqueada(r.bloqueada); if (r.bloqueada) setMsg('Comanda bloqueada por tentativas erradas. Chame o atendente.'); })
      .catch((e: ErroApi) => { setBloqueada(true); setMsg(e.message); })
      .finally(() => setCarregando(false));
  }, [token]);

  async function entrar(valor: string) {
    if (enviando) return;
    setEnviando(true);
    try {
      const r = await api<{ sessao: string }>('/api/validar', { metodo: 'POST', corpo: { qrToken: token, digitos: valor } });
      sessao.set(r.sessao);
      router.replace('/cardapio');
    } catch (e) {
      const err = e as ErroApi;
      setMsg(err.message);
      if (err.codigo === 'BLOQUEADA') setBloqueada(true);
      setDigitos('');
      input.current?.focus();
    } finally {
      setEnviando(false);
    }
  }

  function mudar(t: string) {
    const v = t.replace(/\D/g, '').slice(0, 4);
    setDigitos(v);
    if (v.length === 4) entrar(v);
  }

  if (carregando) return <View style={{ flex: 1, justifyContent: 'center' }}><ActivityIndicator color={cor.primaria} /></View>;

  return (
    <View style={{ flex: 1, justifyContent: 'center', padding: 24, maxWidth: 420, width: '100%', alignSelf: 'center' }}>
      <Text style={{ fontSize: 34, fontWeight: '900', color: cor.primaria, textAlign: 'center' }}>O Marreco</Text>
      <View style={{ backgroundColor: cor.cartao, borderRadius: raio, padding: 24, marginTop: 24, ...sombra }}>
        <Text style={{ fontSize: 20, fontWeight: '800', color: cor.tinta }}>Confirme que é a sua comanda</Text>
        <Text style={{ color: cor.suave, marginTop: 6 }}>Digite os 4 últimos dígitos do telefone cadastrado.</Text>
        <Pressable onPress={() => input.current?.focus()} style={{ flexDirection: 'row', justifyContent: 'center', gap: 10, marginTop: 20 }}>
          {[0, 1, 2, 3].map((i) => (
            <View key={i} style={{ width: 54, height: 64, borderRadius: 12, borderWidth: 2, borderColor: digitos.length === i ? cor.primaria : cor.linha, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontSize: 28, fontWeight: '800', color: cor.tinta }}>{digitos[i] ?? ''}</Text>
            </View>
          ))}
        </Pressable>
        <TextInput
          ref={input}
          autoFocus
          value={digitos}
          onChangeText={mudar}
          keyboardType="number-pad"
          inputMode="numeric"
          maxLength={4}
          editable={!bloqueada}
          style={{ position: 'absolute', opacity: 0, height: 1, width: 1 }}
        />
        {msg ? <Text style={{ color: cor.erro, marginTop: 16, textAlign: 'center', fontWeight: '600' }}>{msg}</Text> : null}
        {enviando ? <ActivityIndicator style={{ marginTop: 12 }} color={cor.primaria} /> : null}
      </View>
    </View>
  );
}
