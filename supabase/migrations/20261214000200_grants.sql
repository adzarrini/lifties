-- Table access for signed-in users. Newer Supabase projects don't grant the API roles access to new
-- tables automatically, so it's granted here explicitly. Row-level security (20261214000000_schema.sql)
-- still decides which rows each person can reach. Signed-out visitors (anon) get nothing.

grant usage on schema public to authenticated;

-- Each person's own data.
grant select, insert, update, delete on public.profiles, public.workouts, public.workout_sets,
  public.body_readings to authenticated;

-- Exercises: read the shared list; add, edit and delete only their own (row-level security).
grant select, insert, update, delete on public.exercises to authenticated;

-- The program: read-only.
grant select on public.programs, public.program_days, public.program_day_exercises to authenticated;

revoke all on public.profiles, public.workouts, public.workout_sets, public.body_readings,
  public.exercises, public.programs, public.program_days, public.program_day_exercises from anon;
