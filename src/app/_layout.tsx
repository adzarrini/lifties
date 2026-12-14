import { useEffect } from 'react';
import { ActivityIndicator, Image, Platform, Pressable, Text, useColorScheme, View } from 'react-native';
import { DarkTheme, DefaultTheme, router, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SetPassword } from '@/components/auth/SetPassword';
import { Setup } from '@/components/auth/Setup';
import { SignIn } from '@/components/auth/SignIn';
import { AuthProvider, useAuth } from '@/lib/auth';
import { TEST_MODE, USING_LOCAL_DB } from '@/lib/config';
import { store } from '@/lib/store';
import { siteUrl } from '@/lib/supabase';
import { useTheme } from '@/lib/theme';

const LOGO = require('../../assets/logo.png');

// Home-screen app: Add to Home Screen gives an app with this icon and name that opens full screen
// (iOS reads these when you tap Add).
if (Platform.OS === 'web' && typeof document !== 'undefined') {
  const add = (tag: 'link' | 'meta', attrs: Record<string, string>) => {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
    document.head.appendChild(el);
  };
  add('link', { rel: 'apple-touch-icon', href: `${siteUrl()}apple-touch-icon.png` });
  add('link', { rel: 'manifest', href: `${siteUrl()}manifest.json` });
  add('meta', { name: 'apple-mobile-web-app-capable', content: 'yes' });
  add('meta', { name: 'mobile-web-app-capable', content: 'yes' });
  add('meta', { name: 'apple-mobile-web-app-title', content: 'Lifties' });
  add('meta', { name: 'apple-mobile-web-app-status-bar-style', content: 'black' });
}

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
      <ModeBanner />
      <AuthProvider>
        <Gate />
      </AuthProvider>
    </ThemeProvider>
  );
}

/** Signed out → sign in. From an invite or reset link → choose a password. First visit → setup. */
function Gate() {
  const t = useTheme();
  const { loading, session, profile, needsPassword } = useAuth();
  const userId = profile?.user_id;
  // Load this person's workouts (saved on the device, synced with Supabase) once they're signed in.
  useEffect(() => {
    if (!userId) return;
    store.open(userId, { sync: !TEST_MODE });
    return () => store.close();
  }, [userId]);
  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: t.bg }}>
        <ActivityIndicator color={t.accent} />
      </View>
    );
  }
  if (!session) return <SignIn />;
  if (needsPassword) return <SetPassword />;
  if (!profile) return <Setup />;
  return (
    <Stack screenOptions={{ contentStyle: { backgroundColor: t.bg }, headerTintColor: t.accent, headerTitleStyle: { color: t.text } }}>
      <Stack.Screen
        name="index"
        options={{
          title: 'Lifties',
          headerTitle: () => (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Image source={LOGO} style={{ width: 44, height: 36 }} resizeMode="contain" accessibilityIgnoresInvertColors />
              <Text style={{ color: t.text, fontSize: 20, fontWeight: '800' }}>Lifties</Text>
            </View>
          ),
          headerRight: () => (
            <Pressable onPress={() => router.push('/settings')} accessibilityLabel="Settings" style={{ paddingHorizontal: 12 }}>
              <Text style={{ color: t.accent, fontWeight: '600' }}>{profile.display_name}</Text>
            </Pressable>
          ),
        }}
      />
      <Stack.Screen name="day/[n]" options={{ title: '' }} />
      <Stack.Screen name="exercise/[slug]" options={{ title: '' }} />
      <Stack.Screen name="workout/[id]" options={{ title: 'Workout' }} />
      <Stack.Screen name="settings" options={{ title: 'Settings' }} />
    </Stack>
  );
}

/** A strip at the top when not using the real database, so test data is never mistaken for real. */
function ModeBanner() {
  const text = TEST_MODE
    ? 'Testing mode · pretend account · saved only in this browser'
    : USING_LOCAL_DB
      ? 'Local database · demo data'
      : null;
  if (!text) return null;
  return (
    <View style={{ backgroundColor: TEST_MODE ? '#A15C07' : '#0E9384', paddingVertical: 4 }}>
      <Text style={{ color: '#fff', textAlign: 'center', fontSize: 12, fontWeight: '700' }}>{text}</Text>
    </View>
  );
}
