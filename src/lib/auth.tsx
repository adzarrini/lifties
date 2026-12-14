import type { Session } from '@supabase/supabase-js';
import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from 'react';
import { TEST_MODE } from './config';
import { arrivedToSetPassword, supabase } from './supabase';

export type Profile = { user_id: string; display_name: string; unit: 'lb' | 'kg' };

type Auth = {
  /** True until the saved session (if any) has been read. */
  loading: boolean;
  session: Session | null;
  /** Null when signed in but not set up yet (first sign-in). */
  profile: Profile | null;
  /** Arrived from an invite or reset email, or was invited and never chose a password: ask for
   *  one before anything else. */
  needsPassword: boolean;
  passwordSet: () => void;
  reloadProfile: () => Promise<void>;
};

const AuthContext = createContext<Auth | null>(null);

/** Testing mode's pretend account (see config.ts). Nothing is read from or saved to a database. */
const TEST_AUTH: Auth = {
  loading: false,
  session: { user: { id: 'test-user', email: 'tester@lifties.test' } } as Session,
  profile: { user_id: 'test-user', display_name: 'Tester', unit: 'lb' },
  needsPassword: false,
  passwordSet: () => {},
  reloadProfile: async () => {},
};

export function AuthProvider({ children }: { children: ReactNode }) {
  if (TEST_MODE) return <AuthContext.Provider value={TEST_AUTH}>{children}</AuthContext.Provider>;
  return <RealAuthProvider>{children}</RealAuthProvider>;
}

function RealAuthProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [needsPassword, setNeedsPassword] = useState(arrivedToSetPassword);

  const loadProfile = useCallback(async (s: Session | null) => {
    if (!s) return setProfile(null);
    const { data } = await supabase.from('profiles').select('user_id, display_name, unit').maybeSingle();
    setProfile((data as Profile | null) ?? null);
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      setSession(data.session);
      // Opened an invite link but left before choosing a password: without one they could never sign
      // in anywhere else (like the home-screen app), so ask again.
      const u = data.session?.user;
      if (u?.invited_at && !u.user_metadata?.password_set) setNeedsPassword(true);
      await loadProfile(data.session);
      setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      if (event === 'PASSWORD_RECOVERY') setNeedsPassword(true);
      setSession(s);
      // Supabase's docs warn against awaiting other Supabase calls inside this callback.
      setTimeout(() => loadProfile(s), 0);
    });
    return () => sub.subscription.unsubscribe();
  }, [loadProfile]);

  return (
    <AuthContext.Provider
      value={{
        loading,
        session,
        profile,
        needsPassword,
        passwordSet: () => setNeedsPassword(false),
        reloadProfile: () => loadProfile(session),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): Auth {
  const a = useContext(AuthContext);
  if (!a) throw new Error('useAuth outside AuthProvider');
  return a;
}
