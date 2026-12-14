import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Button, Field, Message } from '@/components/Form';
import { useAuth } from '@/lib/auth';
import { TEST_MODE } from '@/lib/config';
import { supabase } from '@/lib/supabase';
import { useTheme } from '@/lib/theme';

const MIN_LENGTH = 8;

/** Settings card: change your password, e.g. the temporary one someone set up for you. */
export function ChangePassword() {
  const t = useTheme();
  const { session } = useAuth();
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; kind: 'error' | 'info' } | null>(null);

  function reset() {
    setCurrent(''); setNext(''); setConfirm(''); setOpen(false);
  }

  async function save() {
    if (TEST_MODE) return setMessage({ text: "Testing mode: there's no real password to change.", kind: 'info' });
    if (!current) return setMessage({ text: 'Enter your current password.', kind: 'error' });
    if (next.length < MIN_LENGTH) return setMessage({ text: `Use at least ${MIN_LENGTH} characters for the new one.`, kind: 'error' });
    if (next !== confirm) return setMessage({ text: "The new passwords don't match.", kind: 'error' });
    if (next === current) return setMessage({ text: 'The new password is the same as the current one.', kind: 'error' });
    setBusy(true); setMessage(null);
    // Check the current password first, so a phone left signed in can't be used to take the account.
    const check = await supabase.auth.signInWithPassword({ email: session!.user.email!, password: current });
    if (check.error) {
      setBusy(false);
      return setMessage({
        text: check.error.message === 'Invalid login credentials' ? "That isn't your current password." : check.error.message,
        kind: 'error',
      });
    }
    const { error } = await supabase.auth.updateUser({ password: next, data: { password_set: true } });
    setBusy(false);
    if (error) return setMessage({ text: error.message, kind: 'error' });
    reset();
    setMessage({ text: 'Password changed. Use the new one next time you sign in.', kind: 'info' });
  }

  return (
    <View style={[styles.card, { backgroundColor: t.card, borderColor: t.line }]}>
      <Text style={[styles.h2, { color: t.text }]}>Password</Text>
      {open ? (
        <>
          <Field label="Current password" value={current} onChangeText={setCurrent} secureTextEntry autoComplete="current-password" />
          <Field label="New password" value={next} onChangeText={setNext} secureTextEntry autoComplete="new-password"
            placeholder={`At least ${MIN_LENGTH} characters`} />
          <Field label="Confirm new password" value={confirm} onChangeText={setConfirm} secureTextEntry
            autoComplete="new-password" onSubmitEditing={save} />
          <Message text={message?.text ?? null} kind={message?.kind ?? 'info'} />
          <Button title="Change password" onPress={save} busy={busy} />
          <Button title="Cancel" kind="link" onPress={() => { reset(); setMessage(null); }} />
        </>
      ) : (
        <>
          <Message text={message?.text ?? null} kind={message?.kind ?? 'info'} />
          <Button title="Change password" kind="link" onPress={() => { setOpen(true); setMessage(null); }} />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { padding: 16, borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, gap: 12 },
  h2: { fontSize: 17, fontWeight: '700' },
});
