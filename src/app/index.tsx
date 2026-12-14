import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { dayTitle, PROGRAM } from '@/data/program';
import { store, useStore } from '@/lib/store';
import { DAY_COLORS, useTheme } from '@/lib/theme';
import { formatDate, inProgress, nextUp, setCount, startWorkout, workoutList } from '@/lib/workouts';

const RECENT = 8;

/** Today: continue or start the next workout, the program's days, and recent workouts. */
export default function Home() {
  const t = useTheme();
  const data = useStore();
  const current = inProgress(data);
  const next = nextUp(data);
  const nextDay = PROGRAM.days.find(d => d.day === next.day)!;
  const recent = workoutList(data).filter(w => w.finished_at).slice(0, RECENT);
  const colorOf = (day: number) => DAY_COLORS[(day - 1) % DAY_COLORS.length];

  return (
    <ScrollView contentContainerStyle={styles.page}>
      {store.syncError && (
        <Text style={[styles.sync, { color: t.muted }]}>Saved on this phone; will sync when the connection's back.</Text>
      )}

      {current ? (
        <Pressable onPress={() => router.push(`/workout/${current.id}`)}
          style={[styles.hero, { backgroundColor: colorOf(current.program_day ?? 1) }]}>
          <Text style={styles.heroKicker}>In progress · {formatDate(current.date)}</Text>
          <Text style={styles.heroTitle}>
            Day {current.program_day}: {dayTitle(PROGRAM.days.find(d => d.day === current.program_day)!)}
          </Text>
          <Text style={styles.heroSub}>{setCount(data, current.id)} sets logged</Text>
          <View style={styles.heroButton}><Text style={[styles.heroButtonText, { color: colorOf(current.program_day ?? 1) }]}>Continue</Text></View>
        </Pressable>
      ) : (
        <Pressable onPress={() => router.push(`/workout/${startWorkout(next.day, next.week)}`)}
          style={[styles.hero, { backgroundColor: colorOf(next.day) }]}>
          <Text style={styles.heroKicker}>Next up · Week {next.week} of {PROGRAM.weeks}</Text>
          <Text style={styles.heroTitle}>Day {next.day}: {dayTitle(nextDay)}</Text>
          <Text style={styles.heroSub}>
            {nextDay.exercises.length} exercises · {nextDay.exercises.reduce((n, e) => n + e.sets, 0)} sets
          </Text>
          <View style={styles.heroButton}><Text style={[styles.heroButtonText, { color: colorOf(next.day) }]}>Start workout</Text></View>
        </Pressable>
      )}

      <Text style={[styles.section, { color: t.muted }]}>{PROGRAM.name}</Text>
      {PROGRAM.days.map(d => (
        <Pressable key={d.day} onPress={() => router.push(`/day/${d.day}`)}
          style={[styles.card, { backgroundColor: t.card, borderColor: t.line }]}>
          <View style={[styles.badge, { backgroundColor: colorOf(d.day) }]}>
            <Text style={styles.badgeText}>{d.day}</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.title, { color: t.text }]}>{dayTitle(d)}</Text>
            <Text style={[styles.sub, { color: t.muted }]}>
              {d.exercises.length} exercises · {d.exercises.reduce((n, e) => n + e.sets, 0)} sets
            </Text>
          </View>
          <Text style={{ color: t.muted, fontSize: 18 }}>›</Text>
        </Pressable>
      ))}

      {recent.length > 0 && <Text style={[styles.section, { color: t.muted }]}>Recent workouts</Text>}
      {recent.map(w => (
        <Pressable key={w.id} onPress={() => router.push(`/workout/${w.id}`)}
          style={[styles.recent, { backgroundColor: t.card, borderColor: t.line }]}>
          <View style={[styles.dot, { backgroundColor: colorOf(w.program_day ?? 1) }]} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.recentTitle, { color: t.text }]}>
              Day {w.program_day}: {dayTitle(PROGRAM.days.find(d => d.day === w.program_day)!)}
            </Text>
            <Text style={[styles.sub, { color: t.muted }]}>
              {formatDate(w.date)} · Week {w.block_week} · {setCount(data, w.id)} sets
            </Text>
          </View>
          <Text style={{ color: t.muted, fontSize: 18 }}>›</Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, gap: 12, maxWidth: 640, width: '100%', alignSelf: 'center' },
  sync: { fontSize: 12, textAlign: 'center' },
  hero: { borderRadius: 20, padding: 18, gap: 4 },
  heroKicker: { color: '#ffffffcc', fontSize: 13, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5 },
  heroTitle: { color: '#fff', fontSize: 22, fontWeight: '800' },
  heroSub: { color: '#ffffffdd', fontSize: 14 },
  heroButton: { marginTop: 10, backgroundColor: '#fff', borderRadius: 12, paddingVertical: 12, alignItems: 'center' },
  heroButtonText: { fontSize: 16, fontWeight: '800' },
  section: { fontSize: 13, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.5, marginTop: 8 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 16, borderWidth: StyleSheet.hairlineWidth },
  badge: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  badgeText: { color: '#fff', fontWeight: '800', fontSize: 16 },
  title: { fontSize: 17, fontWeight: '700' },
  sub: { fontSize: 13, marginTop: 2 },
  recent: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 14, borderWidth: StyleSheet.hairlineWidth },
  dot: { width: 10, height: 10, borderRadius: 5 },
  recentTitle: { fontSize: 15, fontWeight: '600' },
});
