import { useState } from 'react';
import { Button, Field, FormPage, Message } from '@/components/Form';
import { linkError, siteUrl, supabase } from '@/lib/supabase';

/** Email and password sign-in, and "forgot password". Accounts are invite-only, so there's no sign-up. */
export function SignIn() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(linkError);
  const [info, setInfo] = useState<string | null>(null);
  const [forgot, setForgot] = useState(false);

  async function signIn() {
    setBusy(true); setError(null);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    if (error) setError(error.message === 'Invalid login credentials' ? 'Wrong email or password.' : error.message);
  }

  async function sendReset() {
    if (!email.trim()) return setError('Enter your email first.');
    setBusy(true); setError(null);
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: siteUrl() });
    setBusy(false);
    if (error) setError(error.message);
    else setInfo('If that email has an account, a reset link is on its way.');
  }

  return (
    <FormPage
      title={forgot ? 'Reset your password' : 'Sign in'}
      subtitle={forgot ? "We'll email you a link to choose a new one." : 'Lifties is invite-only. Ask whoever shared it with you for an invite.'}
    >
      <Field label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" autoComplete="email"
        keyboardType="email-address" inputMode="email" placeholder="you@example.com" />
      {!forgot && (
        <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry
          autoComplete="current-password" onSubmitEditing={signIn} />
      )}
      <Message text={error} kind="error" />
      <Message text={info} kind="info" />
      {forgot ? (
        <>
          <Button title="Send reset link" onPress={sendReset} busy={busy} />
          <Button kind="link" title="Back to sign in" onPress={() => { setForgot(false); setInfo(null); setError(null); }} />
        </>
      ) : (
        <>
          <Button title="Sign in" onPress={signIn} busy={busy} />
          <Button kind="link" title="Forgot password?" onPress={() => { setForgot(true); setError(null); }} />
        </>
      )}
    </FormPage>
  );
}
