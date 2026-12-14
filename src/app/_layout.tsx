import { useColorScheme } from 'react-native';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useTheme } from '@/lib/theme';

export default function Layout() {
  const t = useTheme();
  const base = useColorScheme() === 'dark' ? DarkTheme : DefaultTheme;
  const navTheme = {
    ...base,
    colors: { ...base.colors, background: t.bg, card: t.card, text: t.text, border: t.line, primary: t.accent },
  };
  return (
    <ThemeProvider value={navTheme}>
      <StatusBar style="auto" />
      <Stack screenOptions={{ contentStyle: { backgroundColor: t.bg }, headerTintColor: t.accent, headerTitleStyle: { color: t.text } }}>
        <Stack.Screen name="index" options={{ title: 'Lifties' }} />
        <Stack.Screen name="day/[n]" options={{ title: '' }} />
        <Stack.Screen name="exercise/[slug]" options={{ title: '' }} />
      </Stack>
    </ThemeProvider>
  );
}
