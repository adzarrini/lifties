import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Button, Field, FormPage, Message } from '@/components/Form';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { useTheme } from '@/lib/theme';

/** First sign-in: a display name and lb or kg. Creates the profile row. */
export function Setup() {
  const t = useTheme();
  const { reloadProfile } = useAuth();
  const [name, setName] = useState('');
  const [unit, setUnit] = useState<'lb' | 'kg'>('lb');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    if (!name.trim()) return setError('Enter a name.');
    setBusy(true); setError(null);
    const { error } = await supabase.from('profiles').insert({ display_name: name.trim(), unit });
    setBusy(false);
    if (error) setError(error.message);
    else await reloadProfile();
  }

  return (
    <FormPage title="Welcome!" subtitle="Two quick things before your first workout.">
      <Field label="Your name" value={name} onChangeText={setName} autoComplete="given-name" placeholder="First name" />
      <View style={{ gap: 6 }}>
        <Text style={{ color: t.muted, fontSize: 13, fontWeight: '600' }}>Weights in</Text>
        <View style={styles.segments}>
          {(['lb', 'kg'] as const).map(u => (
            <Pressable key={u} onPress={() => setUnit(u)}
              style={[styles.segment, { borderColor: t.line, backgroundColor: unit === u ? t.accent : t.bg }]}>
              <Text style={{ color: unit === u ? '#fff' : t.text, fontWeight: '700' }}>{u === 'lb' ? 'Pounds (lb)' : 'Kilograms (kg)'}</Text>
            </Pressable>
          ))}
        </View>
      </View>
      <Message text={error} kind="error" />
      <Button title="Start lifting" onPress={save} busy={busy} />
    </FormPage>
  );
}

const styles = StyleSheet.create({
  segments: { flexDirection: 'row', gap: 8 },
  segment: { flex: 1, paddingVertical: 11, borderRadius: 12, borderWidth: 1, alignItems: 'center' },
});
