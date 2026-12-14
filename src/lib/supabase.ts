import { createClient } from '@supabase/supabase-js';
import Constants from 'expo-constants';
import { SUPABASE_KEY, SUPABASE_URL } from './config';

// An invite or password-reset email link lands with `#...&type=invite|recovery` in the URL. Read it
// before the client consumes and clears it, so the app knows to ask for a new password.
const hashType =
  typeof window !== 'undefined' ? new URLSearchParams(window.location.hash.slice(1)).get('type') : null;
export const arrivedToSetPassword = hashType === 'invite' || hashType === 'recovery';

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
});

/** Where email links should send people back to: this site, under its base path (e.g. /lifties/). */
export function siteUrl(): string {
  const base = (Constants.expoConfig?.experiments?.baseUrl ?? '').replace(/\/$/, '');
  return typeof window !== 'undefined' ? `${window.location.origin}${base}/` : 'https://adzarrini.github.io/lifties/';
}
