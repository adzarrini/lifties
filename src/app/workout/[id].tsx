import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { DemoCredit, DemoThumb } from '@/components/Demo';
import { dayTitle, EXERCISES, PROGRAM } from '@/data/program';
import { useAuth } from '@/lib/auth';
import { newId, store, useStore, type WorkoutSet } from '@/lib/store';
import { DAY_COLORS, useTheme, type Theme } from '@/lib/theme';
import { formatWeight, parseReps, parseWeight, type Unit } from '@/lib/units';
import { formatDate, lastTime, setsOf } from '@/lib/workouts';

/**
 * Logging a workout: each exercise of the day with its demo and target, and a row per set. Each row
 * is prefilled with that set's weight and reps from last time; tap ✓ to log it. Changes save on the
 * device at once and sync in the background.
 */
export default function WorkoutScreen() {
  const t = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const data = useStore();
  const { profile } = useAuth();
  const unit: Unit = profile?.unit ?? 'lb';
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const workout = data.workouts[id];
  const day = PROGRAM.days.find(d => d.day === workout?.program_day);

  if (!workout || workout.deleted || !day) {
    return (
      <View style={styles.page}>
        <Stack.Screen options={{ title: 'Workout' }} />
        <Text style={{ color: t.text }}>This workout isn't here. It may have been discarded.</Text>
      </View>
    );
  }

  const color = DAY_COLORS[(day.day - 1) % DAY_COLORS.length];
  const logged = Object.values(data.sets).filter(s => s.workout_id === id && !s.deleted).length;
  const planned = day.exercises.reduce((n, e) => n + e.sets, 0);

  function finish() {
    store.saveWorkout({ ...workout, finished_at: new Date().toISOString() });
    goHome();
  }

  function discard() {
    if (!confirmDiscard) return setConfirmDiscard(true);
    store.deleteWorkout(id);
    goHome();
  }

  return (
    <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: `Day ${day.day}` }} />
      <View style={{ gap: 2 }}>
        <Text style={[styles.kicker, { color }]}>
          Day {day.day} · Week {workout.block_week ?? 1} of {PROGRAM.weeks}
        </Text>
        <Text style={[styles.heading, { color: t.text }]}>{dayTitle(day)}</Text>
        <Text style={{ color: t.muted }}>
          {formatDate(workout.date)} · {logged} of {planned} sets logged
          {workout.finished_at ? ' · finished' : ''}
        </Text>
      </View>

      {day.exercises.map((pe, i) => (
        <ExerciseCard
          key={pe.exercise}
          index={i + 1}
          workoutId={id}
          exerciseId={pe.exercise}
          targetSets={pe.sets}
          targetReps={pe.reps}
          unit={unit}
          t={t}
        />
      ))}

      {workout.finished_at ? (
        <Pressable onPress={goHome} style={[styles.primary, { backgroundColor: t.accent }]}>
          <Text style={styles.primaryText}>Done</Text>
        </Pressable>
      ) : (
        <Pressable onPress={finish} style={[styles.primary, { backgroundColor: t.accent }]}>
          <Text style={styles.primaryText}>Finish workout</Text>
        </Pressable>
      )}
      <Pressable onPress={discard} style={{ alignSelf: 'center', padding: 8 }}>
        <Text style={{ color: '#D92D20', fontWeight: '600' }}>
          {confirmDiscard ? 'Tap again to discard this workout and its sets' : 'Discard workout'}
        </Text>
      </Pressable>
      <DemoCredit />
    </ScrollView>
  );
}

/** Back to the home screen already underneath, rather than stacking a new one on top. */
function goHome() {
  if (router.canDismiss()) router.dismissAll();
  else router.replace('/');
}

function ExerciseCard({ index, workoutId, exerciseId, targetSets, targetReps, unit, t }: {
  index: number; workoutId: string; exerciseId: string; targetSets: number; targetReps: number; unit: Unit; t: Theme;
}) {
  const data = useStore();
  const ex = EXERCISES[exerciseId];
  const logged = setsOf(data, workoutId, exerciseId);
  const last = lastTime(data, exerciseId, workoutId);
  const [extra, setExtra] = useState(0);
  const bodyweight = ex.equipment === 'body only';
  const rows = Math.max(targetSets, ...logged.map(s => s.set_number)) + extra;
  const done = logged.length;

  return (
    <View style={[styles.card, { backgroundColor: t.card, borderColor: t.line }]}>
      <Pressable
        onPress={() => router.push(`/exercise/${exerciseId}?sets=${targetSets}&reps=${targetReps}`)}
        style={styles.cardHead}
      >
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={[styles.exName, { color: t.text }]}>
            <Text style={{ color: t.muted }}>{index}. </Text>
            {ex.name}
          </Text>
          <Text style={{ color: t.accent, fontWeight: '700' }}>
            {targetSets} × {targetReps}
            <Text style={{ color: t.muted, fontWeight: '400' }}>
              {'  '}
              {done >= targetSets ? '✓ done' : `${done}/${targetSets}`}
            </Text>
          </Text>
          {last && (
            <Text style={{ color: t.muted, fontSize: 12 }} numberOfLines={1}>
              Last ({formatDate(last.workout.date)}):{' '}
              {last.sets.map(s => (bodyweight && !s.weight_kg ? `${s.reps}` : `${formatWeight(s.weight_kg, unit)}×${s.reps ?? '–'}`)).join(', ')}
            </Text>
          )}
        </View>
        <DemoThumb slug={exerciseId} size={56} />
      </Pressable>

      <View style={styles.colHeads}>
        <Text style={[styles.colSet, styles.colHead, { color: t.muted }]}>Set</Text>
        <Text style={[styles.colInput, styles.colHead, { color: t.muted }]}>{bodyweight ? `+${unit}` : unit}</Text>
        <Text style={[styles.colInput, styles.colHead, { color: t.muted }]}>Reps</Text>
        <View style={styles.colCheck} />
      </View>
      {Array.from({ length: rows }, (_, i) => i + 1).map(n => (
        <SetRow
          // Remount when the logged set appears or goes, e.g. from a sync, so the inputs show it.
          key={`${n}-${logged.find(s => s.set_number === n)?.id ?? 'new'}`}
          workoutId={workoutId}
          exerciseId={exerciseId}
          setNumber={n}
          existing={logged.find(s => s.set_number === n)}
          last={last?.sets.find(s => s.set_number === n) ?? last?.sets[last.sets.length - 1]}
          targetReps={targetReps}
          unit={unit}
          bodyweight={bodyweight}
          t={t}
        />
      ))}
      <Pressable onPress={() => setExtra(e => e + 1)} style={{ alignSelf: 'flex-start', paddingVertical: 4 }}>
        <Text style={{ color: t.accent, fontWeight: '600' }}>+ Add set</Text>
      </Pressable>
    </View>
  );
}

function SetRow({ workoutId, exerciseId, setNumber, existing, last, targetReps, unit, bodyweight, t }: {
  workoutId: string; exerciseId: string; setNumber: number; existing?: WorkoutSet; last?: WorkoutSet;
  targetReps: number; unit: Unit; bodyweight: boolean; t: Theme;
}) {
  // Prefill: what's logged, else this set from last time, else the target reps.
  const [weight, setWeight] = useState(() => formatWeight(existing?.weight_kg ?? last?.weight_kg ?? null, unit));
  const [reps, setReps] = useState(() => String(existing?.reps ?? last?.reps ?? targetReps));
  const isLogged = !!existing;

  function save(w = weight, r = reps) {
    store.saveSet({
      id: existing?.id ?? newId(), workout_id: workoutId, exercise_id: exerciseId, set_number: setNumber,
      weight_kg: parseWeight(w, unit) ?? (bodyweight ? null : 0), reps: parseReps(r),
    });
  }

  function toggle() {
    if (existing) store.deleteSet(existing.id);
    else save();
  }

  // Editing a logged set updates it straight away.
  const onWeight = (v: string) => { setWeight(v); if (isLogged) save(v, reps); };
  const onReps = (v: string) => { setReps(v); if (isLogged) save(weight, v); };

  const inputStyle = [styles.input, { color: t.text, borderColor: isLogged ? '#12B76A' : t.line, backgroundColor: t.bg }];
  return (
    <View style={[styles.setRow, isLogged && { backgroundColor: '#12B76A1A' }]}>
      <Text style={[styles.colSet, { color: t.muted, fontWeight: '700' }]}>{setNumber}</Text>
      <TextInput
        value={weight}
        onChangeText={onWeight}
        inputMode="decimal"
        keyboardType="decimal-pad"
        placeholder={bodyweight ? 'BW' : '–'}
        placeholderTextColor={t.muted}
        selectTextOnFocus
        style={[styles.colInput, ...inputStyle]}
        accessibilityLabel={`Set ${setNumber} weight in ${unit}`}
      />
      <TextInput
        value={reps}
        onChangeText={onReps}
        inputMode="numeric"
        keyboardType="number-pad"
        placeholder={String(targetReps)}
        placeholderTextColor={t.muted}
        selectTextOnFocus
        style={[styles.colInput, ...inputStyle]}
        accessibilityLabel={`Set ${setNumber} reps`}
      />
      <Pressable
        onPress={toggle}
        style={[styles.colCheck, styles.check, { backgroundColor: isLogged ? '#12B76A' : t.bg, borderColor: isLogged ? '#12B76A' : t.line }]}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: isLogged }}
        accessibilityLabel={`Log set ${setNumber}`}
      >
        <Text style={{ color: isLogged ? '#fff' : t.muted, fontWeight: '800', fontSize: 16 }}>✓</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, gap: 14, maxWidth: 640, width: '100%', alignSelf: 'center' },
  kicker: { fontSize: 13, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.5 },
  heading: { fontSize: 26, fontWeight: '800' },
  card: { borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, padding: 12, gap: 6 },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 4 },
  exName: { fontSize: 16, fontWeight: '700' },
  colHeads: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 4 },
  colHead: { fontSize: 11, fontWeight: '700', textTransform: 'uppercase', textAlign: 'center' },
  setRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 4, paddingVertical: 3, borderRadius: 10 },
  colSet: { width: 28, textAlign: 'center' },
  // flexBasis/minWidth 0: web text inputs otherwise keep a built-in width and overflow the row.
  colInput: { flex: 1, flexBasis: 0, minWidth: 0 },
  colCheck: { width: 44 },
  input: { borderWidth: 1, borderRadius: 10, paddingVertical: 8, paddingHorizontal: 8, fontSize: 17, fontWeight: '600', textAlign: 'center' },
  check: { height: 40, borderRadius: 10, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  primary: { borderRadius: 14, paddingVertical: 15, alignItems: 'center', marginTop: 4 },
  primaryText: { color: '#fff', fontSize: 17, fontWeight: '800' },
});
