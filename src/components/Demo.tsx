import { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { DEMOS } from '@/data/demos';
import { useTheme } from '@/lib/theme';

const FRAME_MS = 900;

/** An exercise's start and end photos, alternated so they play like a GIF. Tap to pause. */
export function Demo({ slug, size = 'large' }: { slug: string; size?: 'large' | 'small' }) {
  const t = useTheme();
  const frames = DEMOS[slug];
  const [frame, setFrame] = useState(0);
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => setFrame(f => 1 - f), FRAME_MS);
    return () => clearInterval(id);
  }, [playing]);

  if (!frames) return null;
  const small = size === 'small';
  return (
    <Pressable
      onPress={() => setPlaying(p => !p)}
      accessibilityRole="button"
      accessibilityLabel={playing ? 'Pause demo' : 'Play demo'}
      style={[styles.box, small ? styles.small : styles.large, { backgroundColor: t.line }]}
    >
      {/* Both frames stay mounted so switching doesn't flash while an image loads. */}
      {frames.map((src, i) => (
        <Image key={i} source={src} resizeMode="cover" style={[StyleSheet.absoluteFill, { opacity: frame === i ? 1 : 0 }]} />
      ))}
      {!playing && !small && (
        <View style={styles.paused}>
          <Text style={styles.pausedText}>Paused · tap to play</Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  box: { overflow: 'hidden' },
  large: { width: '100%', aspectRatio: 3 / 2, borderRadius: 14 },
  small: { width: 72, height: 48, borderRadius: 8 },
  paused: { position: 'absolute', bottom: 8, right: 8, backgroundColor: '#000a', borderRadius: 8, paddingHorizontal: 8, paddingVertical: 4 },
  pausedText: { color: '#fff', fontSize: 12, fontWeight: '600' },
});
