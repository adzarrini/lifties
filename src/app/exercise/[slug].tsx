import { Stack, useLocalSearchParams } from 'expo-router';
import { Linking, Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { Demo } from '@/components/Demo';
import { EXERCISES } from '@/data/program';
import { useTheme } from '@/lib/theme';

/** An exercise: its looping demo, target, how-to steps and a link to video demos. */
export default function ExerciseScreen() {
  const t = useTheme();
  const { slug, sets, reps } = useLocalSearchParams<{ slug: string; sets?: string; reps?: string }>();
  const ex = EXERCISES[slug];
  if (!ex) return <Text style={{ color: t.text, padding: 16 }}>No such exercise.</Text>;
  const video = `https://www.youtube.com/results?search_query=${encodeURIComponent(`${ex.name} proper form`)}`;
  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Stack.Screen options={{ title: ex.name }} />
      <Demo slug={slug} />
      {ex.demoIsClosest && <Text style={[styles.note, { color: t.muted }]}>Demo shows the closest version: {ex.demoName}</Text>}
      <Text style={[styles.name, { color: t.text }]}>{ex.name}</Text>
      <Text style={[styles.meta, { color: t.muted }]}>
        {[sets && reps ? `${sets} × ${reps}` : null, ex.primaryMuscles.join(', '), ex.equipment].filter(Boolean).join(' · ')}
      </Text>
      <Pressable onPress={() => Linking.openURL(video)} style={[styles.video, { backgroundColor: t.accentSoft }]}>
        <Text style={[styles.videoText, { color: t.accent }]}>▶ Watch a video</Text>
      </Pressable>
      <Text style={[styles.h2, { color: t.text }]}>How to do it</Text>
      {ex.instructions.map((step, i) => (
        <Text key={i} style={[styles.step, { color: t.text }]}>
          <Text style={{ color: t.accent, fontWeight: '700' }}>{i + 1}. </Text>
          {step}
        </Text>
      ))}
      <Text style={[styles.credit, { color: t.muted }]}>Demo photos and steps: free-exercise-db (public domain).</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, gap: 10, maxWidth: 640, width: '100%', alignSelf: 'center' },
  note: { fontSize: 12, fontStyle: 'italic' },
  name: { fontSize: 24, fontWeight: '800', marginTop: 4 },
  meta: { fontSize: 14, textTransform: 'capitalize' },
  video: { alignSelf: 'flex-start', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999 },
  videoText: { fontWeight: '700' },
  h2: { fontSize: 17, fontWeight: '700', marginTop: 8 },
  step: { fontSize: 15, lineHeight: 22 },
  credit: { fontSize: 12, marginTop: 12 },
});
