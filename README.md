# Lifties

A workout tracker, a sibling app to [Freshies](https://github.com/adzarrini/freshies): follow the 4-Day Split, log each set's reps × weight, and see your progress. Every exercise has a looping demo and how-to steps.

Will be served at https://adzarrini.github.io/lifties/. See [PLAN.md](PLAN.md) for the full plan.

## Run it

```bash
npm install
npm run web          # dev server in the browser
npm run typecheck
npm run deploy:web   # build and publish to GitHub Pages
```

## Data

- `data/program.json`: the program (days, exercises, sets × reps), made from the four workout sheets, and each exercise's demo and steps.
- `assets/demos/`: start and end photos of each exercise, from [free-exercise-db](https://github.com/yuhonas/free-exercise-db) (public domain), resized for phones. After adding an exercise, run `scripts/gen-demos.py` to fetch its photos and regenerate `src/data/demos.ts`.
