import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ChangePassword } from '@/components/auth/ChangePassword';
import { Button, Field, Message } from '@/components/Form';
import { useAuth } from '@/lib/auth';
import { TEST_MODE } from '@/lib/config';
import { store } from '@/lib/store';
import { supabase } from '@/lib/supabase';
import { useTheme } from '@/lib/theme';

/** Name, units, password and sign-out. Export, import and delete account come with milestone 7 (PLAN.md). */
export default function Settings() {
  const t = useTheme();
  const { session, profile, reloadProfile } = useAuth();
  const [name, setName] = useState(profile?.display_name ?? '');
  const [unit, setUnit] = useState<'lb' | 'kg'>(profile?.unit ?? 'lb');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; kind: 'error' | 'info' } | null>(null);
  const changed = name.trim() !== profile?.display_name || unit !== profile?.unit;

  async function save() {
    if (TEST_MODE) return setMessage({ text: "Testing mode: changes aren't saved.", kind: 'info' });
    if (!name.trim()) return setMessage({ text: 'Enter a name.', kind: 'error' });
    setBusy(true);
    const { error } = await supabase.from('profiles').update({ display_name: name.trim(), unit }).eq('user_id', profile!.user_id);
    setBusy(false);
    if (error) return setMessage({ text: error.message, kind: 'error' });
    setMessage({ text: 'Saved.', kind: 'info' });
    await reloadProfile();
  }

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <View style={[styles.card, { backgroundColor: t.card, borderColor: t.line }]}>
        <Text style={[styles.h2, { color: t.text }]}>Profile</Text>
        <Text style={{ color: t.muted }}>Signed in as {session?.user.email}</Text>
        <Field label="Name" value={name} onChangeText={setName} />
        <View style={styles.segments}>
          {(['lb', 'kg'] as const).map(u => (
            <Pressable key={u} onPress={() => setUnit(u)}
              style={[styles.segment, { borderColor: t.line, backgroundColor: unit === u ? t.accent : t.bg }]}>
              <Text style={{ color: unit === u ? '#fff' : t.text, fontWeight: '700' }}>{u}</Text>
            </Pressable>
          ))}
        </View>
        <Message text={message?.text ?? null} kind={message?.kind ?? 'info'} />
        {changed && <Button title="Save" onPress={save} busy={busy} />}
      </View>
      {!TEST_MODE && <ChangePassword />}
      <View style={[styles.card, { backgroundColor: t.card, borderColor: t.line }]}>
        <Text style={[styles.h2, { color: t.text }]}>Your data</Text>
        <Text style={{ color: t.muted }}>Only you can see your workouts and body data. They're saved on this device and synced to your account. Export and delete account are coming soon.</Text>
      </View>
      {!TEST_MODE && (
        <Button
          title="Sign out"
          kind="danger"
          onPress={async () => {
            // Unsynced sets would be lost, so send them first; then remove this browser's copy.
            await store.flush();
            if (profile) store.forget(profile.user_id);
            await supabase.auth.signOut();
          }}
        />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, gap: 14, maxWidth: 640, width: '100%', alignSelf: 'center' },
  card: { padding: 16, borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, gap: 12 },
  h2: { fontSize: 17, fontWeight: '700' },
  segments: { flexDirection: 'row', gap: 8 },
  segment: { flex: 1, paddingVertical: 10, borderRadius: 12, borderWidth: 1, alignItems: 'center' },
});
