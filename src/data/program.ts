// The 4-Day Split from the workout sheets (data/program.json) and its exercises.
import raw from '../../data/program.json';

export type Exercise = {
  name: string;
  /** Animated demo on Angels Model, the program's source (shown from their site, not copied). */
  gif: string;
  /** free-exercise-db entry the how-to steps come from, and its name there. */
  demo: string;
  demoName: string;
  equipment: string;
  primaryMuscles: string[];
  instructions: string[];
};
export type ProgramExercise = { exercise: string; sets: number; reps: number };
export type ProgramDay = { day: number; name: string; exercises: ProgramExercise[] };
export type Program = { name: string; weeks: number; days: ProgramDay[]; /** Where the program comes from. */ source: string };

export const PROGRAM = raw.program as Program;
export const EXERCISES = raw.exercises as Record<string, Exercise>;

/** "Day 1: Triceps & Shoulders" → "Triceps & Shoulders". */
export const dayTitle = (d: ProgramDay) => d.name.replace(/^Day \d+:\s*/, '');
