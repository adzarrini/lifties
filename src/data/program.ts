// The 4-Day Split from the workout sheets (data/program.json) and its exercises.
import raw from '../../data/program.json';

export type Exercise = {
  name: string;
  /** free-exercise-db id the demo photos come from. */
  demo: string;
  /** That entry's own name. */
  demoName: string;
  /** True when the demo is the closest version available rather than this exact exercise. */
  demoIsClosest: boolean;
  equipment: string;
  primaryMuscles: string[];
  instructions: string[];
};
export type ProgramExercise = { exercise: string; sets: number; reps: number };
export type ProgramDay = { day: number; name: string; exercises: ProgramExercise[] };
export type Program = { name: string; weeks: number; days: ProgramDay[] };

export const PROGRAM = raw.program as Program;
export const EXERCISES = raw.exercises as Record<string, Exercise>;

/** "Day 1: Triceps & Shoulders" → "Triceps & Shoulders". */
export const dayTitle = (d: ProgramDay) => d.name.replace(/^Day \d+:\s*/, '');
