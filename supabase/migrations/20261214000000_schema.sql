-- Lifties schema. Every table has row-level security: a person can only read and write their own
-- rows. The program and the shared exercise list are readable by anyone signed in, and change only
-- through migrations.

-- Profiles: one per login, made on first sign-in.
create table public.profiles (
  user_id      uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 60),
  unit         text not null default 'lb' check (unit in ('lb', 'kg')),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- Exercises: owner null = the shared list (seeded from the program); otherwise a person's own.
create table public.exercises (
  id           text primary key,
  owner        uuid references auth.users (id) on delete cascade,
  name         text not null,
  equipment    text,
  muscles      text[] not null default '{}',
  gif          text,          -- animated demo, shown from the program's source site
  steps_source text,          -- free-exercise-db id the how-to steps come from
  instructions text[] not null default '{}',
  updated_at   timestamptz not null default now(),
  deleted      boolean not null default false
);

-- The program: days, and each day's exercises with target sets × reps.
create table public.programs (
  id    text primary key,
  name  text not null,
  weeks int  not null check (weeks > 0)
);

create table public.program_days (
  program_id text not null references public.programs (id) on delete cascade,
  day        int  not null,
  name       text not null,
  primary key (program_id, day)
);

create table public.program_day_exercises (
  program_id  text not null,
  day         int  not null,
  position    int  not null,
  exercise_id text not null references public.exercises (id),
  sets        int  not null check (sets > 0),
  reps        int  not null check (reps > 0),
  primary key (program_id, day, position),
  foreign key (program_id, day) references public.program_days (program_id, day) on delete cascade
);

-- Workouts and their sets. IDs are made on the device, so a workout logged offline keeps its ID
-- when it syncs. `deleted` is a soft delete, so deletions sync too.
create table public.workouts (
  id          uuid primary key,
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  date        date not null,
  program_id  text references public.programs (id),
  program_day int,
  block_week  int check (block_week between 1 and 52),
  notes       text,
  started_at  timestamptz,
  finished_at timestamptz,
  updated_at  timestamptz not null default now(),
  deleted     boolean not null default false
);
create index workouts_user_date on public.workouts (user_id, date);

create table public.workout_sets (
  id          uuid primary key,
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  workout_id  uuid not null references public.workouts (id) on delete cascade,
  exercise_id text not null references public.exercises (id),
  set_number  int  not null check (set_number > 0),
  reps        int  check (reps >= 0),
  weight_kg   numeric(6, 2) check (weight_kg >= 0),
  warmup      boolean not null default false,
  updated_at  timestamptz not null default now(),
  deleted     boolean not null default false
);
create index workout_sets_user_exercise on public.workout_sets (user_id, exercise_id);
create index workout_sets_workout on public.workout_sets (workout_id);

-- Body readings: weight, body fat %, waist, chest, arms, thighs, hips, resting heart rate, ...
create table public.body_readings (
  id         uuid primary key,
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  date       date not null,
  type       text not null,
  value      numeric(8, 2) not null,
  updated_at timestamptz not null default now(),
  deleted    boolean not null default false
);
create index body_readings_user_type_date on public.body_readings (user_id, type, date);

-- Keep updated_at current on every change, so sync can tell which edit is newer.
create function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

create trigger touch before update on public.profiles      for each row execute function public.touch_updated_at();
create trigger touch before update on public.exercises     for each row execute function public.touch_updated_at();
create trigger touch before update on public.workouts      for each row execute function public.touch_updated_at();
create trigger touch before update on public.workout_sets  for each row execute function public.touch_updated_at();
create trigger touch before update on public.body_readings for each row execute function public.touch_updated_at();

-- Row-level security.
alter table public.profiles              enable row level security;
alter table public.exercises             enable row level security;
alter table public.programs              enable row level security;
alter table public.program_days          enable row level security;
alter table public.program_day_exercises enable row level security;
alter table public.workouts              enable row level security;
alter table public.workout_sets          enable row level security;
alter table public.body_readings         enable row level security;

-- Own rows only. (select auth.uid()) is evaluated once per query rather than per row.
create policy "own profile" on public.profiles for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own workouts" on public.workouts for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "own sets" on public.workout_sets for all to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.workouts w where w.id = workout_id and w.user_id = (select auth.uid()))
  );
create policy "own body readings" on public.body_readings for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Exercises: everyone signed in reads the shared list; people manage only their own.
create policy "read shared and own exercises" on public.exercises for select to authenticated
  using (owner is null or owner = (select auth.uid()));
create policy "add own exercises" on public.exercises for insert to authenticated
  with check (owner = (select auth.uid()));
create policy "edit own exercises" on public.exercises for update to authenticated
  using (owner = (select auth.uid())) with check (owner = (select auth.uid()));
create policy "delete own exercises" on public.exercises for delete to authenticated
  using (owner = (select auth.uid()));

-- The program: read-only for everyone signed in.
create policy "read programs" on public.programs for select to authenticated using (true);
create policy "read program days" on public.program_days for select to authenticated using (true);
create policy "read program exercises" on public.program_day_exercises for select to authenticated using (true);

-- Delete account: removes the caller's login, and with it (on delete cascade) every row they own.
create function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then
    raise exception 'not signed in';
  end if;
  delete from auth.users where id = auth.uid();
end $$;

revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
