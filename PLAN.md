# Lifties — plan

A workout tracker for the phone, a sibling app to [Freshies](https://github.com/adzarrini/freshies). In ski slang, the lifties run the lifts; here, you do the lifting.

Follow the 4-day program, log each set's reps × weight, see your workout days on a calendar, graph your progress, and track body weight and other measurements. Every exercise shows a looping demo of how to do it. Friends use it too, each with their own account and private data. It's free and not for sale.

**Address:** https://adzarrini.github.io/lifties/

## Decisions

- **App: the same stack as Freshies.**
  - Expo, React Native (web), TypeScript and Expo Router, deployed to GitHub Pages the same way (`scripts/deploy-web.sh` builds to the `gh-pages` branch).
  - People add it to their home screen from Safari (Share → Add to Home Screen) and it opens full-screen with its own icon. Nothing to install or re-sign every 7 days.
  - No widgets for now. A native iPhone app stays possible later from the same code.
- **Database and logins: Supabase, free plan.**
  - GitHub Pages only serves fixed files. The app runs in each person's browser and talks directly to Supabase: a hosted Postgres database with built-in logins.
  - **Row-level security** on every table: a row can only be read or written by its owner (`user_id = auth.uid()`). Privacy is enforced by the database, so even a bug in the app can't show one friend another's data.
  - The app holds only Supabase's public "anon" key, which is safe in a public site because of those rules. The secret "service role" key is never put in the app or the repo.
- **Accounts with a login (Supabase Auth).**
  - Email and password, with "forgot password" reset emails. Supabase stores the passwords hashed; the app never sees them.
  - Optional later: Sign in with Google.
  - **Invite-only.** Public sign-ups are turned off, and I invite friends by email from the Supabase dashboard. Strangers who find the URL can't create accounts.
  - The first sign-in asks for a display name and lb or kg. Sign-out is in Settings.
- **Friends can't see each other's data.**
  - Everything a person logs (workouts, sets, body readings, their own exercises) is private to them.
  - Only the program and the exercise list are shared, read-only.
  - A Strava-style community feature can come later; it would be opt-in, and nothing would be visible to others unless the person turns it on.
- **Offline-first.** Gyms often have bad signal.
  - Sets are saved in the browser first (IndexedDB) and synced to Supabase when online, so logging never waits on the network.
  - Every row has an ID made on the device (UUID) and an `updated` time; the latest edit wins.
- **Keep-alive.** Supabase pauses free projects after a period without activity (about a week). A daily GitHub Actions job makes one small request so it never pauses, the same trick Freshies uses. Check the current free-plan terms when setting up.
- **Units.** lb or kg per person. Weights are stored in kg, so both units convert exactly.

## The program

From the four workout sheets, in `data/program.json`: **4-Day Split**, run in 4-week blocks.

| Day | Exercises |
|---|---|
| Day 1: Triceps & Shoulders | Smith Machine Front Press, Seated Dumbbell Lateral Raise, Cable Face Pull, Machine Shoulder Press, Standing Cable Tricep Pushdown (Rope), Reverse Grip Tricep Pushdown, Overhead Dumbbell Tricep Extension, Ab Machine Crunch |
| Day 2: Chest & Back | Dumbbell Bench Press, Incline Smith Machine Press, Decline Dumbbell Fly, High Cable Crossover, Seated Cable Row, Lat Pulldown (Front), Single-Arm Machine Row (H-Grip), Push-Ups |
| Day 3: Biceps & Shoulders | Barbell Bicep Curl, Alternating Dumbbell Curl, High Cable Bicep Curl, Dumbbell Hammer Curl, Machine Shoulder Press, Barbell Front Press, Dumbbell Lateral Raise, Pull-Ups |
| Day 4: Legs & Core | Leg Extension, Lying Leg Curl, Hip Abductor Machine, Seated Calf Raise, Captain's Chair Leg Raise, Cable Crunch, Leg Press |

Each exercise has its target sets × reps (mostly 4 × 8–12; core and finishers 3–4 × 15). The sheets track a weight per set for each of 4 weeks; the app does the same:
- Starting a workout picks the next day in the rotation (or any day you choose).
- It lays out the target sets, each prefilled with the reps and weight you did for that set last time.
- It shows which week of the 4-week block you're in.

## Exercise demos

**Source: [free-exercise-db](https://github.com/yuhonas/free-exercise-db)** (887 exercises, released into the public domain under the Unlicense).
- Each exercise has two real gym photos, the start and end position, plus step-by-step instructions.
- The app alternates the two photos every ~0.8 s, so it plays like a GIF showing the movement. Tap to pause; the instructions are underneath.
- All 30 exercises have a demo:
  - **26 match exactly.**
  - **4 are the closest version available:**
    - Captain's Chair Leg Raise → Hanging Leg Raise
    - Single-Arm Machine Row (H-Grip) → Leverage Iso Row
    - Lat Pulldown (Front) → Wide-Grip Lat Pulldown
    - High Cable Crossover → Cable Crossover
- The images (60 JPGs, resized for phones) are copied into the app, so demos load fast and keep working even if the source repo changes.
- Each exercise also has a **"Watch a video"** link that opens a YouTube search for it, for a real moving demo.
- A demo can be replaced by your own photos or a GIF later.
- License note: the database is labelled public domain, but someone has asked the maintainers where the photos originally came from ([issue #12](https://github.com/yuhonas/free-exercise-db/issues/12)). That's fine for a free app among friends; recheck before anything commercial or public.
- Rejected: ExerciseDB and similar GIF sets. They have true animations, but the GIFs are owned by a third party, or no license is stated.

## Data model (Postgres in Supabase)

| Table | Fields | Who can read / write |
|---|---|---|
| `profile` | user id (= `auth.users.id`), display name, unit (`lb`/`kg`), created | owner only |
| `exercise` | id, owner (null = shared list), name, muscle groups, equipment, demo id, instructions | shared rows: everyone reads; own rows: owner only |
| `program`, `program_day`, `program_day_exercise` | the 4-Day Split: days, order, target sets × reps | everyone reads; changed only through migrations |
| `workout` | id, user, date, program day, week of block (1–4), notes, started, finished | owner only |
| `workout_set` | id, workout, exercise, set number, reps, weight (kg), warm-up flag | owner only (through its workout) |
| `body_reading` | id, user, date, type, value | owner only |

- Body reading types include weight, body fat %, waist, chest, arms, thighs, hips and resting heart rate.
- Every owned table also has `updated` and `deleted` (a soft delete) for syncing.
- Deleting a user cascades to all their rows.
- The schema lives in `supabase/migrations/*.sql` in the repo, so the database can be rebuilt from scratch.

## Features, in build order

### 1. Accounts
- Sign in, first-time setup (name and units), sign-out, and password reset.

### 2. Logging
- **Today** screen: the next day in the rotation, with a start button.
- **Workout screen:**
  - The day's exercises in order.
  - Each exercise shows its demo and its target sets × reps.
  - Each set is prefilled from last time; enter or adjust the weight and reps and tap ✓.
  - Last session's numbers are shown faintly beside each set.
- Add an extra set or exercise, skip one, or reorder. Mark warm-up sets; they're left out of the graphs.

### 3. Calendar
- A month view with a dot on every workout day, coloured by program day (Day 1–4).
- Tap a day to see that workout.
- At the top: current streak, workouts this week and this month.

### 4. Progress graphs
- For each exercise, graphed over time:
  - **Heaviest set**: the most weight lifted.
  - **Estimated one-rep max**: Epley formula, `weight × (1 + reps / 30)`.
  - **Volume**: Σ reps × weight per session.
- Personal records are marked on the graph and listed on the exercise page.
- A week-by-week view per exercise, like the spreadsheets: weeks 1–4 × sets 1–4.
- Ranges: 1 month, 3 months, 1 year, all.

### 5. Body tracking
- Quick entry of today's weight and other readings.
- A graph per reading type, with a 7-day average line for body weight, since daily weight swings with water.

### 6. Your data: export and delete
- **Export**: everything as one JSON file, plus a CSV of every set for spreadsheets.
- **Import**: restore from an export file.
- **Delete account**: type your email to confirm. A database function (`delete_my_account()`) deletes your login and, by cascade, every row you own, then signs you out.

### Later ideas
- An opt-in, Strava-style community: see friends' workouts and personal records, with kudos.
- Rest timer between sets.
- Plate calculator.
- Goals ("bench 225 by June") shown on the graphs.
- Editing the program in the app, and other people's programs.
- Sign in with Google, widgets, a native iPhone app, Apple Health import.

## Screens

- **Today**: the next workout and a start button; recent personal records.
- **Workout**: the logging screen.
- **Calendar**: the month view, then the selected day's workout.
- **Progress**: the exercise list, then each exercise's graphs, personal records and week-by-week table.
- **Body**: latest readings, graphs, add a reading.
- **Settings**: name, units, export, import, delete account, sign out.

## Milestones

1. **Scaffold.**
   - Expo app with web export to GitHub Pages at `/lifties`.
   - Supabase project, schema migration with row-level security, and the program and exercise seed.
   - The 60 demo images resized and bundled.
2. **Accounts.** Login, first-time setup, invite-only sign-up, password reset.
3. **Logging**, with offline saving and sync.
4. **Calendar.**
5. **Progress graphs.**
6. **Body tracking.**
7. **Export, import and delete account.**
8. **Launch for friends.**
   - Deploy.
   - Daily keep-alive job.
   - Invite friends by email.
   - A short "add it to your home screen" page.

## What I need to do (can't be automated)

- **Create the Supabase account and project** (free plan) at supabase.com.
- **Send two values:** the project URL and the **anon (public) key**, from Project Settings → API. Never paste the **service_role** key anywhere.
- **Invite friends** from Authentication → Users → Invite.

## Open questions

- Should a workout always follow the rotation (1 → 2 → 3 → 4), or do you pick the day each time? Planned: it suggests the next day, and you can pick another.
- After week 4, start a new block at week 1 automatically?
