import { Stack } from 'expo-router';
import { cor } from '../src/theme';

export default function Layout() {
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: cor.fundo } }} />;
}
