import jsQR from 'jsqr';
import React, { useEffect, useRef, useState } from 'react';
import { Modal, Pressable, View } from 'react-native';
import { cor, raio } from './theme';
import { Text } from './ui';

/** Leitor de QR Code pela câmera (navegador). Precisa de HTTPS ou localhost. */
export function QrScanner({ aberto, aoLer, aoFechar }: { aberto: boolean; aoLer: (texto: string) => void; aoFechar: () => void }) {
  const video = useRef<HTMLVideoElement | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!aberto) return;
    let parar = false;
    let stream: MediaStream | null = null;
    let raf = 0;
    setMsg(null);
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
        if (parar) { stream.getTracks().forEach((t) => t.stop()); return; }
        const v = video.current!;
        v.srcObject = stream;
        await v.play();
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
        const ler = () => {
          if (parar) return;
          if (v.videoWidth > 0) {
            canvas.width = v.videoWidth; canvas.height = v.videoHeight;
            ctx.drawImage(v, 0, 0);
            const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const r = jsQR(img.data, img.width, img.height, { inversionAttempts: 'dontInvert' });
            if (r?.data) { parar = true; aoLer(r.data); return; }
          }
          raf = requestAnimationFrame(ler);
        };
        ler();
      } catch {
        setMsg('Não foi possível abrir a câmera. Libere o acesso à câmera no navegador ou digite o número da comanda.');
      }
    })();
    return () => { parar = true; cancelAnimationFrame(raf); stream?.getTracks().forEach((t) => t.stop()); };
  }, [aberto]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Modal visible={aberto} transparent animationType="fade" onRequestClose={aoFechar}>
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.75)', justifyContent: 'center', padding: 16 }}>
        <View style={{ backgroundColor: cor.cartao, borderRadius: raio, padding: 14, maxWidth: 460, width: '100%', alignSelf: 'center', gap: 10 }}>
          <Text style={{ fontWeight: '900', fontSize: 18, color: cor.tinta }}>Escanear QR Code</Text>
          <Text style={{ color: cor.suave }}>Aponte a câmera para o QR atrás do cartão da comanda.</Text>
          {msg ? <Text style={{ color: cor.erro, fontWeight: '700' }}>{msg}</Text> : (
            React.createElement('video', { ref: video, playsInline: true, muted: true, style: { width: '100%', borderRadius: 12, background: '#000', aspectRatio: '1 / 1', objectFit: 'cover' } })
          )}
          <Pressable onPress={aoFechar} style={{ padding: 12, borderRadius: 12, borderWidth: 1, borderColor: cor.linha, alignItems: 'center' }}>
            <Text style={{ fontWeight: '800', color: cor.tinta }}>Fechar</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}
