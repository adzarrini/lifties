-- Demo data for the LOCAL database only (`npm run db:start` / `npm run db:reset`). Supabase loads
-- this file locally after the migrations; it is never applied to the real project.
--
-- Two demo accounts, password `lifties-demo`:
--   demo@lifties.test    "Demo Lifter", lb, 4 weeks of the 4-Day Split and daily body weight
--   friend@lifties.test  "Demo Friend", kg, 2 weeks, to check that the two never see each other's data

-- Logins. GoTrue expects these token columns to be '' rather than null.
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
                        raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
                        confirmation_token, recovery_token, email_change_token_new, email_change)
select '00000000-0000-0000-0000-000000000000', u.id, 'authenticated', 'authenticated', u.email,
       extensions.crypt('lifties-demo', extensions.gen_salt('bf')), now(),
       '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', ''
from (values ('d0000000-0000-0000-0000-000000000001'::uuid, 'demo@lifties.test'),
             ('d0000000-0000-0000-0000-000000000002'::uuid, 'friend@lifties.test')) as u (id, email);

insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
select gen_random_uuid(), u.id, u.id::text,
       jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true),
       'email', now(), now(), now()
from auth.users u where u.email like '%@lifties.test';

insert into public.profiles (user_id, display_name, unit) values
  ('d0000000-0000-0000-0000-000000000001', 'Demo Lifter', 'lb'),
  ('d0000000-0000-0000-0000-000000000002', 'Demo Friend', 'kg');

-- Workouts: the 4-Day Split on Mon, Tue, Thu and Fri, ending this week. Weights start at a typical
-- working weight per exercise and rise ~2.5% a week, with set-to-set and day-to-day noise; reps are
-- the target, sometimes one short on the last set. Bodyweight moves log weight 0.
do $$
declare
  start_kg constant jsonb := '{
    "smith-machine-front-press": 30, "seated-dumbbell-lateral-raise": 8, "cable-face-pull": 20,
    "machine-shoulder-press": 35, "standing-cable-tricep-pushdown-rope": 22, "reverse-grip-tricep-pushdown": 18,
    "overhead-dumbbell-tricep-extension": 16, "ab-machine-crunch": 30,
    "dumbbell-bench-press": 24, "incline-smith-machine-press": 40, "decline-dumbbell-fly": 12,
    "high-cable-crossover": 12, "seated-cable-row": 45, "lat-pulldown-front": 50,
    "single-arm-machine-row-h-grip": 30, "push-ups": 0,
    "barbell-bicep-curl": 25, "alternating-dumbbell-curl": 12, "high-cable-bicep-curl": 10,
    "dumbbell-hammer-curl": 12, "barbell-front-press": 35, "dumbbell-lateral-raise": 8, "pull-ups": 0,
    "leg-extension": 45, "lying-leg-curl": 35, "hip-abductor-machine": 55, "seated-calf-raise": 40,
    "captain-s-chair-leg-raise": 0, "cable-crunch": 35, "leg-press": 120
  }';
  who record;
  wk int;
  dow int;
  day_no int;
  wdate date;
  wid uuid;
  ex record;
  s int;
  base numeric;
  kg numeric;
begin
  for who in
    select * from (values ('d0000000-0000-0000-0000-000000000001'::uuid, 4, 1.0),
                          ('d0000000-0000-0000-0000-000000000002'::uuid, 2, 0.8)) as w (id, weeks, strength)
  loop
    for wk in 1..who.weeks loop
      foreach dow in array array[1, 2, 4, 5] loop   -- Mon, Tue, Thu, Fri
        day_no := array_position(array[1, 2, 4, 5], dow);
        wdate := date_trunc('week', current_date)::date - (who.weeks - wk) * 7 + (dow - 1);
        continue when wdate > current_date;
        wid := gen_random_uuid();
        insert into public.workouts (id, user_id, date, program_id, program_day, block_week, started_at, finished_at)
        values (wid, who.id, wdate, '4-day-split', day_no, wk,
                wdate + time '17:30', wdate + time '18:35');
        for ex in
          select exercise_id, sets, reps from public.program_day_exercises
          where program_id = '4-day-split' and day = day_no order by position
        loop
          base := (start_kg ->> ex.exercise_id)::numeric * who.strength * (1 + 0.025 * (wk - 1));
          for s in 1..ex.sets loop
            kg := case when base = 0 then 0
                       else round((base * (0.97 + 0.06 * random()) + (s - 1) * base * 0.02) / 1.25) * 1.25 end;
            insert into public.workout_sets (id, user_id, workout_id, exercise_id, set_number, reps, weight_kg)
            values (gen_random_uuid(), who.id, wid, ex.exercise_id, s,
                    ex.reps - case when s = ex.sets and random() < 0.3 then 1 else 0 end, kg);
          end loop;
        end loop;
      end loop;
    end loop;
  end loop;
end $$;

-- Body readings: daily weight for 28 days drifting down ~0.1 kg/day with water noise, and a weekly
-- waist and body fat for the demo account; a few weights for the friend.
insert into public.body_readings (id, user_id, date, type, value)
select gen_random_uuid(), 'd0000000-0000-0000-0000-000000000001', current_date - n, 'weight',
       round((84 + n * 0.1 + (random() - 0.5) * 1.2)::numeric, 1)
from generate_series(0, 27) n;

insert into public.body_readings (id, user_id, date, type, value)
select gen_random_uuid(), 'd0000000-0000-0000-0000-000000000001', current_date - n * 7, t.type,
       round((t.start - (3 - n) * t.step)::numeric, 1)
from generate_series(0, 3) n,
     (values ('waist', 88.0, 0.5), ('body_fat', 19.5, 0.4)) as t (type, start, step);

insert into public.body_readings (id, user_id, date, type, value)
select gen_random_uuid(), 'd0000000-0000-0000-0000-000000000002', current_date - n * 3, 'weight',
       round((68 + (random() - 0.5))::numeric, 1)
from generate_series(0, 4) n;
