import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Demo } from '@/components/Demo';
import { dayTitle, PROGRAM } from '@/data/program';
import { DAY_COLORS, useTheme } from '@/lib/theme';

/** The program's four days. Logging, accounts and the calendar come next (see PLAN.md). */
export default function Home() {
  const t = useTheme();
  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Text style={[styles.program, { color: t.muted }]}>{PROGRAM.name} · {PROGRAM.weeks}-week blocks</Text>
      {PROGRAM.days.map(d => (
          <Pressable
            key={d.day}
            onPress={() => router.push(`/day/${d.day}`)}
            style={[styles.card, { backgroundColor: t.card, borderColor: t.line }]}
          >
            <View style={[styles.badge, { backgroundColor: DAY_COLORS[(d.day - 1) % DAY_COLORS.length] }]}>
              <Text style={styles.badgeText}>{d.day}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.title, { color: t.text }]}>{dayTitle(d)}</Text>
              <Text style={[styles.sub, { color: t.muted }]}>
                {d.exercises.length} exercises · {d.exercises.reduce((n, e) => n + e.sets, 0)} sets
              </Text>
            </View>
            <Demo slug={d.exercises[0].exercise} size="small" />
          </Pressable>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, gap: 12, maxWidth: 640, width: '100%', alignSelf: 'center' },
  program: { fontSize: 13, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 16, borderWidth: StyleSheet.hairlineWidth },
  badge: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  badgeText: { color: '#fff', fontWeight: '800', fontSize: 16 },
  title: { fontSize: 17, fontWeight: '700' },
  sub: { fontSize: 13, marginTop: 2 },
});
