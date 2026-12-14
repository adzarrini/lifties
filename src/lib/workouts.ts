// Reading workouts: what's next in the rotation, what's in progress, and last time's numbers.
import { PROGRAM } from '@/data/program';
import { newId, store, type Workout, type WorkoutSet } from './store';

type Data = { workouts: Record<string, Workout>; sets: Record<string, WorkoutSet> };

/** Today as YYYY-MM-DD in the phone's own time zone. */
export function today(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** "2026-12-14" → "Mon, Dec 14" (adds the year when it isn't this year). */
export function formatDate(date: string): string {
  const [y, m, d] = date.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const sameYear = y === new Date().getFullYear();
  return dt.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', ...(sameYear ? {} : { year: 'numeric' }) });
}

/** Newest first: by date, then by when it started. */
function byRecent(a: Workout, b: Workout) {
  return b.date.localeCompare(a.date) || (b.started_at ?? '').localeCompare(a.started_at ?? '');
}

export function workoutList(data: Data): Workout[] {
  return Object.values(data.workouts).filter(w => !w.deleted).sort(byRecent);
}

/** The newest workout that's started but not finished, if any. */
export function inProgress(data: Data): Workout | undefined {
  return workoutList(data).find(w => !w.finished_at);
}

/** The next day in the rotation, and the week of the 4-week block it falls in. After Day 4 comes
 *  Day 1 of the next week; after week 4, week 1 of a new block. */
export function nextUp(data: Data): { day: number; week: number } {
  const last = workoutList(data).find(w => w.finished_at && w.program_day);
  if (!last || !last.program_day) return { day: 1, week: 1 };
  const days = PROGRAM.days.length;
  const day = (last.program_day % days) + 1;
  const week = last.program_day === days ? ((last.block_week ?? 1) % PROGRAM.weeks) + 1 : last.block_week ?? 1;
  return { day, week };
}

/** Logged (not deleted) sets of one exercise in one workout, by set number. */
export function setsOf(data: Data, workoutId: string, exerciseId: string): WorkoutSet[] {
  return Object.values(data.sets)
    .filter(s => s.workout_id === workoutId && s.exercise_id === exerciseId && !s.deleted)
    .sort((a, b) => a.set_number - b.set_number);
}

export function setCount(data: Data, workoutId: string): number {
  return Object.values(data.sets).filter(s => s.workout_id === workoutId && !s.deleted).length;
}

/** The exercise's sets from the most recent other workout that has any, to prefill from. */
export function lastTime(data: Data, exerciseId: string, excludeWorkoutId: string): { workout: Workout; sets: WorkoutSet[] } | null {
  for (const w of workoutList(data)) {
    if (w.id === excludeWorkoutId) continue;
    const sets = setsOf(data, w.id, exerciseId);
    if (sets.length) return { workout: w, sets };
  }
  return null;
}

/** Start a program day today; returns the new workout's id. */
export function startWorkout(day: number, week: number): string {
  const id = newId();
  store.saveWorkout({
    id, date: today(), program_id: '4-day-split', program_day: day, block_week: week,
    notes: null, started_at: new Date().toISOString(), finished_at: null,
  });
  return id;
}
