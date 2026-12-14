# Lifties

A workout tracker, a sibling app to [Freshies](https://github.com/adzarrini/freshies): follow the 4-Day Split from [Angels Model](https://angelsmodel.com/%D8%A8%D8%B1%D9%86%D8%A7%D9%85%D9%87-%D8%A8%D8%AF%D9%86%D8%B3%D8%A7%D8%B2%DB%8C/), log each set's reps × weight, and see your progress. Every exercise has an animated demo and how-to steps.

Will be served at https://adzarrini.github.io/lifties/. See [PLAN.md](PLAN.md) for the full plan.

## Run it

```bash
npm install
npm run web          # dev server in the browser, against the real database
npm run web:test     # testing mode: no login, pretend account, nothing saved
npm run db:start     # local Supabase in Docker, with demo accounts (password lifties-demo)
npm run web:local    # the app against the local database
npm run db:reset     # wipe the local database back to the demo data
npm run typecheck
npm run deploy:web   # build and publish to GitHub Pages
```

## Data

- `data/program.json`: the program (days, exercises, sets × reps), made from the four workout sheets, and each exercise's demo and steps.
- Exercise demos are the animated GIFs from the program's source, [Angels Model](https://angelsmodel.com/%D8%A8%D8%B1%D9%86%D8%A7%D9%85%D9%87-%D8%A8%D8%AF%D9%86%D8%B3%D8%A7%D8%B2%DB%8C/). They're shown from their site with a credit link, not copied into this repo. How-to steps come from [free-exercise-db](https://github.com/yuhonas/free-exercise-db) (public domain).
- `supabase/`: the database (tables and privacy rules in `migrations/`; local demo data in `seed.sql`). `scripts/gen-seed.py` regenerates the program migration from `data/program.json`.
