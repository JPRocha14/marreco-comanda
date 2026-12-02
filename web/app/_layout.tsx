import { Stack } from 'expo-router';
import { I18nProvider } from '../src/i18n';
import { TemaProvider, useTema } from '../src/tema';
import { cor } from '../src/theme';

function Pilha() {
  useTema();
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: cor.fundo } }} />;
}

export default function Layout() {
  return (
    <TemaProvider>
      <I18nProvider>
        <Pilha />
      </I18nProvider>
    </TemaProvider>
  );
}
