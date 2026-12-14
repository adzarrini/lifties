import { useState } from 'react';
import { Image, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { EXERCISES, PROGRAM } from '@/data/program';
import { useTheme } from '@/lib/theme';

/**
 * The exercise's animated demo from the program's source, Angels Model. Their GIFs are shown
 * straight from their site, not copied into this app, and credited with a link back. If one fails
 * to load (offline, or moved), the box links to their program page instead.
 */
export function Demo({ slug }: { slug: string }) {
  const t = useTheme();
  const [failed, setFailed] = useState(false);
  const gif = EXERCISES[slug]?.gif;
  const openSource = () => Linking.openURL(PROGRAM.source);

  return (
    <View style={{ gap: 6 }}>
      <View style={[styles.box, { borderColor: t.line }]}>
        {gif && !failed ? (
          <Image
            source={{ uri: gif }}
            style={styles.gif}
            resizeMode="contain"
            accessibilityLabel={`${EXERCISES[slug].name} demo`}
            onError={() => setFailed(true)}
          />
        ) : (
          <Pressable onPress={openSource} style={styles.fallback}>
            <Text style={{ color: '#555', textAlign: 'center' }}>Demo unavailable.{'\n'}Tap to see it on Angels Model.</Text>
          </Pressable>
        )}
      </View>
      <Pressable onPress={openSource} style={{ alignSelf: 'center' }}>
        <Text style={[styles.credit, { color: t.muted }]}>Demo: Angels Model ↗</Text>
      </Pressable>
    </View>
  );
}

/** A small playing GIF for list rows, at the GIF's own size or less so it stays sharp. Shows
 *  nothing if the GIF can't load; the row still works. */
export function DemoThumb({ slug, size = 64 }: { slug: string; size?: number }) {
  const t = useTheme();
  const [failed, setFailed] = useState(false);
  const gif = EXERCISES[slug]?.gif;
  if (!gif || failed) return null;
  return (
    <View style={[styles.thumb, { width: size, height: size, borderColor: t.line }]}>
      <Image source={{ uri: gif }} style={styles.gif} resizeMode="contain" onError={() => setFailed(true)}
        accessibilityLabel={`${EXERCISES[slug].name} demo`} />
    </View>
  );
}

/** The credit line, for screens that show GIFs. */
export function DemoCredit() {
  const t = useTheme();
  return (
    <Pressable onPress={() => Linking.openURL(PROGRAM.source)} style={{ alignSelf: 'center', padding: 4 }}>
      <Text style={[styles.credit, { color: t.muted }]}>Demos: Angels Model ↗</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  thumb: { backgroundColor: '#fff', borderRadius: 10, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  // The GIFs are 150 px squares on white, so they sit on a white card at up to 2×.
  box: {
    width: '100%', maxWidth: 300, aspectRatio: 1, alignSelf: 'center', backgroundColor: '#fff',
    borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden',
  },
  gif: { width: '100%', height: '100%' },
  fallback: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 16 },
  credit: { fontSize: 12 },
});
