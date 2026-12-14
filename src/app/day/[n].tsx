import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { DemoCredit, DemoThumb } from '@/components/Demo';
import { dayTitle, EXERCISES, PROGRAM } from '@/data/program';
import { useStore } from '@/lib/store';
import { useTheme } from '@/lib/theme';
import { inProgress, nextUp, startWorkout } from '@/lib/workouts';

/** One program day: its exercises in order, each with its target sets × reps. With a small demo GIF; tap for the full demo and steps. */
export default function Day() {
  const t = useTheme();
  const { n } = useLocalSearchParams<{ n: string }>();
  const data = useStore();
  const day = PROGRAM.days.find(d => String(d.day) === n);
  if (!day) return <Text style={{ color: t.text, padding: 16 }}>No such day.</Text>;
  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Stack.Screen options={{ title: `Day ${day.day}` }} />
      <Text style={[styles.heading, { color: t.text }]}>{dayTitle(day)}</Text>
      <Pressable
        onPress={() => {
          // Continue an unfinished workout of this day; otherwise start one, in the current block week.
          const current = inProgress(data);
          const id = current?.program_day === day.day ? current.id : startWorkout(day.day, nextUp(data).week);
          router.push(`/workout/${id}`);
        }}
        style={[styles.start, { backgroundColor: t.accent }]}
      >
        <Text style={styles.startText}>
          {inProgress(data)?.program_day === day.day ? 'Continue this workout' : `Start Day ${day.day}`}
        </Text>
      </Pressable>
      {day.exercises.map((pe, i) => {
        const ex = EXERCISES[pe.exercise];
        return (
            <Pressable
              key={pe.exercise}
              onPress={() => router.push(`/exercise/${pe.exercise}?sets=${pe.sets}&reps=${pe.reps}`)}
              style={[styles.row, { backgroundColor: t.card, borderColor: t.line }]}
            >
              <Text style={[styles.num, { color: t.muted }]}>{i + 1}</Text>
              <View style={{ flex: 1 }}>
                <Text style={[styles.name, { color: t.text }]}>{ex.name}</Text>
                <Text style={[styles.target, { color: t.accent }]}>{pe.sets} × {pe.reps}</Text>
              </View>
              <DemoThumb slug={pe.exercise} />
            </Pressable>
        );
      })}
      <DemoCredit />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, gap: 10, maxWidth: 640, width: '100%', alignSelf: 'center' },
  heading: { fontSize: 24, fontWeight: '800', marginBottom: 4 },
  start: { borderRadius: 14, paddingVertical: 13, alignItems: 'center', marginBottom: 4 },
  startText: { color: '#fff', fontSize: 16, fontWeight: '800' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, borderRadius: 14, borderWidth: StyleSheet.hairlineWidth },
  num: { width: 16, textAlign: 'center', fontWeight: '700' },
  name: { fontSize: 15, fontWeight: '600' },
  target: { fontSize: 14, fontWeight: '700', marginTop: 2 },
});
