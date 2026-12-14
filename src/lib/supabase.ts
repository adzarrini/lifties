import { createClient } from '@supabase/supabase-js';
import Constants from 'expo-constants';
import { SUPABASE_KEY, SUPABASE_URL } from './config';

// An invite or password-reset email link lands with `#...&type=invite|recovery` in the URL. Read it
// before the client consumes and clears it, so the app knows to ask for a new password.
const hash = new URLSearchParams(typeof window !== 'undefined' ? window.location.hash.slice(1) : '');
const hashType = hash.get('type');
export const arrivedToSetPassword = hashType === 'invite' || hashType === 'recovery';

/** An email link that didn't work (most often: expired, or already used), to explain on sign-in. */
export const linkError: string | null = hash.get('error')
  ? hash.get('error_code') === 'otp_expired'
    ? 'That link has expired or was already used. Ask for a new invite, or use "Forgot password?" below.'
    : hash.get('error_description')?.replace(/\+/g, ' ') ?? 'That link didn\'t work.'
  : null;
if (linkError && typeof window !== 'undefined') {
  // Tidy the address bar so a reload doesn't show the message again.
  window.history.replaceState(null, '', window.location.pathname + window.location.search);
}

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
});

/** Where email links should send people back to: this site, under its base path (e.g. /lifties/). */
export function siteUrl(): string {
  const base = (Constants.expoConfig?.experiments?.baseUrl ?? '').replace(/\/$/, '');
  return typeof window !== 'undefined' ? `${window.location.origin}${base}/` : 'https://adzarrini.github.io/lifties/';
}
