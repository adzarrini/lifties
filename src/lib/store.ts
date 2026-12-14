// Workouts and sets, saved on the device first and synced to Supabase in the background, so
// logging never waits on gym signal.
//
// - Every change is written to localStorage at once and marked pending.
// - Pending rows are upserted to Supabase shortly after (and again on reconnect, and every 30 s
//   while any are left). Row-level security makes sure they can only land in your own account.
// - On start, rows changed on the server since the last pull are merged in; a row with an unsent
//   local change keeps the local version.
// - Deletes are soft (`deleted: true`), so they sync like any other change.
// In testing mode there's no account: everything stays in this browser.
import { useSyncExternalStore } from 'react';
import { supabase } from './supabase';

export type Workout = {
  id: string;
  user_id: string;
  date: string; // YYYY-MM-DD, local
  program_id: string | null;
  program_day: number | null;
  block_week: number | null;
  notes: string | null;
  started_at: string | null;
  finished_at: string | null;
  updated_at: string;
  deleted: boolean;
};

export type WorkoutSet = {
  id: string;
  user_id: string;
  workout_id: string;
  exercise_id: string;
  set_number: number;
  reps: number | null;
  weight_kg: number | null;
  warmup: boolean;
  updated_at: string;
  deleted: boolean;
};

type Table = 'workouts' | 'workout_sets';
type State = {
  workouts: Record<string, Workout>;
  sets: Record<string, WorkoutSet>;
  /** Rows changed here and not yet confirmed by the server, as "table:id". */
  pending: string[];
  /** updated_at of the newest server row seen, for incremental pulls. */
  pulledUpTo: string | null;
};

const EMPTY: State = { workouts: {}, sets: {}, pending: [], pulledUpTo: null };
const FLUSH_DELAY_MS = 800;
const RETRY_MS = 30_000;

export function newId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

class Store {
  private state: State = EMPTY;
  private listeners = new Set<() => void>();
  private userId: string | null = null;
  private syncing = false;
  private flushTimer: ReturnType<typeof setTimeout> | null = null;
  /** How many times each pending row has changed, so a change made mid-upload isn't marked sent. */
  private versions: Record<string, number> = {};
  private retryTimer: ReturnType<typeof setInterval> | null = null;
  private sync = true;
  /** Last sync problem, for a small "not synced" note in the app; null when all is sent. */
  syncError: string | null = null;

  /** Load the signed-in person's data. `sync: false` is testing mode (this browser only). */
  open(userId: string, { sync }: { sync: boolean }) {
    if (this.userId === userId) return;
    this.close();
    this.userId = userId;
    this.sync = sync;
    try {
      const raw = globalThis.localStorage?.getItem(this.key());
      this.state = raw ? { ...EMPTY, ...JSON.parse(raw) } : EMPTY;
    } catch {
      this.state = EMPTY;
    }
    this.emit();
    if (sync) {
      void this.pull().then(() => this.flush());
      globalThis.addEventListener?.('online', this.onOnline);
      this.retryTimer = setInterval(() => this.state.pending.length && this.flush(), RETRY_MS);
    }
  }

  close() {
    globalThis.removeEventListener?.('online', this.onOnline);
    if (this.retryTimer) clearInterval(this.retryTimer);
    if (this.flushTimer) clearTimeout(this.flushTimer);
    this.retryTimer = this.flushTimer = null;
    this.userId = null;
    this.versions = {};
    this.state = EMPTY;
    this.emit();
  }

  /** Remove this person's saved copy from the browser, e.g. on sign-out. */
  forget(userId: string) {
    globalThis.localStorage?.removeItem(`lifties:${userId}`);
  }

  get snapshot() {
    return this.state;
  }

  subscribe = (fn: () => void) => {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  };

  // --- changes ---

  saveWorkout(w: Omit<Workout, 'user_id' | 'updated_at' | 'deleted'> & Partial<Pick<Workout, 'deleted'>>) {
    const prev = this.state.workouts[w.id];
    const row: Workout = { ...prev, ...w, user_id: this.userId!, deleted: w.deleted ?? prev?.deleted ?? false, updated_at: new Date().toISOString() };
    this.commit({ workouts: { ...this.state.workouts, [row.id]: row } }, `workouts:${row.id}`);
    return row;
  }

  saveSet(s: Omit<WorkoutSet, 'user_id' | 'updated_at' | 'deleted' | 'warmup'> & Partial<Pick<WorkoutSet, 'deleted' | 'warmup'>>) {
    const prev = this.state.sets[s.id];
    const row: WorkoutSet = {
      ...prev, ...s, user_id: this.userId!, warmup: s.warmup ?? prev?.warmup ?? false,
      deleted: s.deleted ?? false, updated_at: new Date().toISOString(),
    };
    this.commit({ sets: { ...this.state.sets, [row.id]: row } }, `workout_sets:${row.id}`);
    return row;
  }

  deleteSet(id: string) {
    const s = this.state.sets[id];
    if (s) this.saveSet({ ...s, deleted: true });
  }

  /** Discard a workout and its sets. */
  deleteWorkout(id: string) {
    const w = this.state.workouts[id];
    if (!w) return;
    for (const s of Object.values(this.state.sets)) if (s.workout_id === id && !s.deleted) this.deleteSet(s.id);
    this.saveWorkout({ ...w, deleted: true });
  }

  // --- internals ---

  private key = () => `lifties:${this.userId}`;

  private commit(patch: Partial<State>, pendingKey: string) {
    this.versions[pendingKey] = (this.versions[pendingKey] ?? 0) + 1;
    const pending = this.state.pending.includes(pendingKey) ? this.state.pending : [...this.state.pending, pendingKey];
    this.state = { ...this.state, ...patch, pending };
    this.persist();
    this.emit();
    if (this.sync) {
      if (this.flushTimer) clearTimeout(this.flushTimer);
      this.flushTimer = setTimeout(() => this.flush(), FLUSH_DELAY_MS);
    }
  }

  private persist() {
    try {
      globalThis.localStorage?.setItem(this.key(), JSON.stringify(this.state));
    } catch {
      // Storage full or unavailable: the data still syncs while the page stays open.
    }
  }

  private emit() {
    for (const fn of this.listeners) fn();
  }

  private onOnline = () => void this.flush();

  /** Send pending rows: workouts first, since sets point at them. */
  async flush() {
    if (!this.sync || this.syncing || !this.userId || !this.state.pending.length) return;
    this.syncing = true;
    const sending = [...this.state.pending];
    const sentVersions = Object.fromEntries(sending.map(k => [k, this.versions[k] ?? 0]));
    try {
      for (const table of ['workouts', 'workout_sets'] as Table[]) {
        const source = table === 'workouts' ? this.state.workouts : this.state.sets;
        const rows = sending.filter(k => k.startsWith(table + ':')).map(k => source[k.slice(table.length + 1)]).filter(Boolean);
        if (!rows.length) continue;
        const { error } = await supabase.from(table).upsert(rows, { onConflict: 'id' });
        if (error) throw error;
      }
      // Rows changed again while sending stay pending.
      const stillPending = this.state.pending.filter(k => !(k in sentVersions) || (this.versions[k] ?? 0) !== sentVersions[k]);
      for (const k of sending) if (!stillPending.includes(k)) delete this.versions[k];
      this.state = { ...this.state, pending: stillPending };
      this.syncError = null;
      this.persist();
      this.emit();
    } catch (e) {
      this.syncError = e instanceof Error ? e.message : 'Not synced yet';
      this.state = { ...this.state }; // a new snapshot, so screens showing the sync note redraw
      this.emit();
    } finally {
      this.syncing = false;
    }
  }

  /** Merge in rows changed on the server since the last pull. */
  async pull() {
    if (!this.sync || !this.userId) return;
    const since = this.state.pulledUpTo;
    let newest = since;
    try {
      for (const table of ['workouts', 'workout_sets'] as Table[]) {
        let q = supabase.from(table).select('*').order('updated_at').limit(10000);
        if (since) q = q.gt('updated_at', since);
        const { data, error } = await q;
        if (error) throw error;
        const target = { ...(table === 'workouts' ? this.state.workouts : this.state.sets) } as Record<string, Workout | WorkoutSet>;
        for (const row of (data ?? []) as (Workout | WorkoutSet)[]) {
          if (!this.state.pending.includes(`${table}:${row.id}`)) {
            // Postgres numeric arrives as a string.
            target[row.id] = 'weight_kg' in row && row.weight_kg != null ? { ...row, weight_kg: Number(row.weight_kg) } : row;
          }
          if (!newest || row.updated_at > newest) newest = row.updated_at;
        }
        this.state = { ...this.state, [table === 'workouts' ? 'workouts' : 'sets']: target };
      }
      this.state = { ...this.state, pulledUpTo: newest };
      this.syncError = null;
    } catch (e) {
      this.syncError = e instanceof Error ? e.message : 'Could not load from the server';
    }
    this.persist();
    this.emit();
  }
}

export const store = new Store();

/** The current workouts and sets; re-renders on every change. */
export function useStore(): State {
  return useSyncExternalStore(store.subscribe, () => store.snapshot, () => store.snapshot);
}
