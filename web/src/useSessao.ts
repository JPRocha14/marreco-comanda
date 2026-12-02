import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { ErroApi, sessao } from './api';

/** Se a sessão faltar ou expirar, volta para o início (o cliente reescaneia o QR). */
export function useExigirSessao(erro: ErroApi | null) {
  const router = useRouter();
  useEffect(() => {
    if (!sessao.get() || (erro && erro.status === 401)) { sessao.limpar(); router.replace('/'); }
  }, [erro, router]);
}
