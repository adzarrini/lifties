#!/bin/bash
# Run the app against the local Supabase in Docker (start it first: npm run db:start).
# Reads the local API address and publishable key from `supabase status`, so nothing is hard-coded.
set -euo pipefail
cd "$(dirname "$0")/.."

if ! STATUS=$(npx supabase status -o env 2>/dev/null); then
  echo "Local Supabase isn't running. Start it with: npm run db:start" >&2
  exit 1
fi
value() { echo "$STATUS" | sed -n "s/^$1=\"\{0,1\}\([^\"]*\)\"\{0,1\}$/\1/p" | head -1; }
URL=$(value API_URL)
KEY=$(value PUBLISHABLE_KEY)
[ -n "$KEY" ] || KEY=$(value ANON_KEY)
if [ -z "$URL" ] || [ -z "$KEY" ]; then
  echo "Couldn't read the local API address and key from 'supabase status'." >&2
  exit 1
fi

echo "Using local Supabase at $URL (demo logins: demo@lifties.test / friend@lifties.test, password lifties-demo)"
EXPO_PUBLIC_SUPABASE_URL="$URL" EXPO_PUBLIC_SUPABASE_KEY="$KEY" exec npx expo start --web --port 8082 --clear "$@"
