import { useState } from 'react';
import { Button, Field, FormPage, Message } from '@/components/Form';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';

const MIN_LENGTH = 8;

/** After an invite or password-reset email link: choose a password. */
export function SetPassword() {
  const { passwordSet } = useAuth();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    if (password.length < MIN_LENGTH) return setError(`Use at least ${MIN_LENGTH} characters.`);
    if (password !== confirm) return setError("The passwords don't match.");
    setBusy(true); setError(null);
    const { error } = await supabase.auth.updateUser({ password, data: { password_set: true } });
    setBusy(false);
    if (error) setError(error.message);
    else passwordSet();
  }

  return (
    <FormPage title="Choose a password" subtitle="You'll use it with your email to sign in.">
      <Field label="New password" value={password} onChangeText={setPassword} secureTextEntry autoComplete="new-password" />
      <Field label="Confirm password" value={confirm} onChangeText={setConfirm} secureTextEntry autoComplete="new-password"
        onSubmitEditing={save} />
      <Message text={error} kind="error" />
      <Button title="Save password" onPress={save} busy={busy} />
    </FormPage>
  );
}
