// Which Supabase the app talks to, and testing mode. Expo inlines EXPO_PUBLIC_* variables at build
// time, so these are set by the npm scripts (see package.json), never at runtime.

/** The real project. Public by design: the publishable key only allows what the database's
 *  row-level security rules allow (supabase/migrations). Never put the secret key in the app. */
const PRODUCTION = {
  url: 'https://wbaxonqrgfvvscfotgwu.supabase.co',
  key: 'sb_publishable_jNwLPAYqpI9XEtqFodpHjg_jK5cH8im',
};

/** `npm run web:local` points the app at the local Supabase in Docker (`npm run db:start`). */
export const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL || PRODUCTION.url;
export const SUPABASE_KEY = process.env.EXPO_PUBLIC_SUPABASE_KEY || PRODUCTION.key;
export const USING_LOCAL_DB = SUPABASE_URL !== PRODUCTION.url;

/** `npm run web:test`: skip the login and use a pretend account, to look at screens without a
 *  database. Only possible on the dev server: __DEV__ is false in the deployed build. */
export const TEST_MODE = __DEV__ && process.env.EXPO_PUBLIC_TEST_MODE === '1';
