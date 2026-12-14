#!/usr/bin/env python3
"""Write supabase/migrations/*_program_seed.sql from data/program.json: the shared exercise list and
the 4-Day Split. Re-running it rewrites the same migration; for later changes, make a new migration."""
import json, os

os.chdir(os.path.join(os.path.dirname(__file__), '..'))
data = json.load(open('data/program.json'))
q = lambda s: "'" + str(s).replace("'", "''") + "'"
arr = lambda xs: 'array[' + ', '.join(q(x) for x in xs) + ']::text[]' if xs else "'{}'::text[]"

out = ['-- Generated from data/program.json by scripts/gen-seed.py.',
       '-- The shared exercise list and the 4-Day Split. Upserts, so it can be re-applied safely.', '']
out.append('insert into public.exercises (id, owner, name, equipment, muscles, gif, steps_source, instructions) values')
rows = [f"  ({q(k)}, null, {q(x['name'])}, {q(x['equipment'])}, {arr(x['primaryMuscles'])}, {q(x['gif'])}, "
        f"{q(x['demo'])}, {arr(x['instructions'])})" for k, x in data['exercises'].items()]
out.append(',\n'.join(rows))
out.append('on conflict (id) do update set name = excluded.name, equipment = excluded.equipment, muscles = excluded.muscles,\n'
           '  gif = excluded.gif, steps_source = excluded.steps_source, instructions = excluded.instructions;\n')

p = data['program']
pid = '4-day-split'
out.append(f"insert into public.programs (id, name, weeks) values ({q(pid)}, {q(p['name'])}, {p['weeks']})")
out.append('on conflict (id) do update set name = excluded.name, weeks = excluded.weeks;\n')
out.append('insert into public.program_days (program_id, day, name) values')
out.append(',\n'.join(f"  ({q(pid)}, {d['day']}, {q(d['name'])})" for d in p['days']))
out.append('on conflict (program_id, day) do update set name = excluded.name;\n')
out.append(f'delete from public.program_day_exercises where program_id = {q(pid)};')
out.append('insert into public.program_day_exercises (program_id, day, position, exercise_id, sets, reps) values')
out.append(',\n'.join(f"  ({q(pid)}, {d['day']}, {i + 1}, {q(e['exercise'])}, {e['sets']}, {e['reps']})"
                      for d in p['days'] for i, e in enumerate(d['exercises'])))
out.append(';')
open('supabase/migrations/20261214000100_program_seed.sql', 'w').write('\n'.join(out) + '\n')
print('wrote', len(data['exercises']), 'exercises,', sum(len(d['exercises']) for d in p['days']), 'program entries')
