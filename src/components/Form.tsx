import { ReactNode } from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, TextInput, TextInputProps, View } from 'react-native';
import { useTheme } from '@/lib/theme';

/** A centred card for the sign-in and setup screens. */
export function FormPage({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  const t = useTheme();
  return (
    <View style={[styles.page, { backgroundColor: t.bg }]}>
      <View style={[styles.card, { backgroundColor: t.card, borderColor: t.line }]}>
        <View style={styles.brandRow}>
          <Image source={require('../../assets/logo.png')} style={styles.logo} resizeMode="contain" accessibilityLabel="Lifties logo" />
          <Text style={[styles.brand, { color: t.accent }]}>Lifties</Text>
        </View>
        <Text style={[styles.title, { color: t.text }]}>{title}</Text>
        {subtitle ? <Text style={[styles.subtitle, { color: t.muted }]}>{subtitle}</Text> : null}
        {children}
      </View>
    </View>
  );
}

export function Field({ label, ...props }: TextInputProps & { label: string }) {
  const t = useTheme();
  return (
    <View style={{ gap: 6 }}>
      <Text style={[styles.label, { color: t.muted }]}>{label}</Text>
      <TextInput
        placeholderTextColor={t.muted}
        {...props}
        style={[styles.input, { color: t.text, borderColor: t.line, backgroundColor: t.bg }]}
      />
    </View>
  );
}

export function Button({ title, onPress, busy, kind = 'primary' }: {
  title: string; onPress: () => void; busy?: boolean; kind?: 'primary' | 'link' | 'danger';
}) {
  const t = useTheme();
  if (kind === 'link') {
    return (
      <Pressable onPress={onPress} style={{ alignSelf: 'center', padding: 6 }}>
        <Text style={{ color: t.accent, fontWeight: '600' }}>{title}</Text>
      </Pressable>
    );
  }
  return (
    <Pressable
      onPress={busy ? undefined : onPress}
      style={[styles.button, { backgroundColor: kind === 'danger' ? '#D92D20' : t.accent, opacity: busy ? 0.6 : 1 }]}
    >
      {busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>{title}</Text>}
    </Pressable>
  );
}

export function Message({ text, kind }: { text: string | null; kind: 'error' | 'info' }) {
  if (!text) return null;
  return <Text style={{ color: kind === 'error' ? '#D92D20' : '#12B76A', fontSize: 14 }}>{text}</Text>;
}

const styles = StyleSheet.create({
  page: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 16 },
  card: { width: '100%', maxWidth: 420, padding: 24, borderRadius: 20, borderWidth: StyleSheet.hairlineWidth, gap: 14 },
  brandRow: { alignItems: 'center', gap: 4, marginBottom: 4 },
  logo: { width: 180, height: 146 },
  brand: { fontSize: 22, fontWeight: '900', letterSpacing: 1.5, textTransform: 'uppercase' },
  title: { fontSize: 24, fontWeight: '800' },
  subtitle: { fontSize: 14, marginTop: -6 },
  label: { fontSize: 13, fontWeight: '600' },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16 },
  button: { borderRadius: 12, paddingVertical: 13, alignItems: 'center' },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
