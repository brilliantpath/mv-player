import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Platform,
} from 'react-native';

// Cross-platform card shadow
const cardShadow = Platform.select({
  ios: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
  },
  android: { elevation: 8 },
  default: { boxShadow: '0 4px 12px rgba(0,0,0,0.35)' },
}) as object;
import { useColors } from '@/hooks/useColors';
import { usePlayer } from '@/contexts/PlayerContext';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { useAnimatedStyle, withSpring } from 'react-native-reanimated';

const TAB_BAR_HEIGHT = 56;

function formatMs(ms: number): string {
  const s = Math.floor(ms / 1000);
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${m}:${sec.toString().padStart(2, '0')}`;
}

function TrackColorDot({ title }: { title: string }) {
  const colors = useColors();
  const hue = (title.charCodeAt(0) * 137 + title.charCodeAt(1 % title.length) * 31) % 360;
  const bg = `hsl(${hue}, 60%, 35%)`;
  return (
    <View style={[styles.dot, { backgroundColor: bg }]}>
      <Ionicons name="musical-note" size={14} color="#fff" />
    </View>
  );
}

export function AudioPlayerBar() {
  const colors = useColors();
  const { currentTrack, isPlaying, togglePlayPause, skipNext, position, duration } = usePlayer();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  if (!currentTrack) return null;

  const progress = duration > 0 ? position / duration : 0;
  const bottomOffset = TAB_BAR_HEIGHT + (Platform.OS === 'ios' ? insets.bottom : 0);

  return (
    <Animated.View
      style={[
        styles.container,
        {
          backgroundColor: colors.card,
          borderColor: colors.border,
          bottom: bottomOffset + 8,
          left: 12,
          right: 12,
        },
      ]}
    >
      {/* Progress strip */}
      <View style={[styles.progressTrack, { backgroundColor: colors.border }]}>
        <View
          style={[styles.progressFill, { width: `${progress * 100}%`, backgroundColor: colors.primary }]}
        />
      </View>

      <TouchableOpacity
        style={styles.inner}
        onPress={() => router.push('/player/audio')}
        activeOpacity={0.9}
      >
        <TrackColorDot title={currentTrack.title} />

        <View style={styles.info}>
          <Text style={[styles.title, { color: colors.foreground }]} numberOfLines={1}>
            {currentTrack.title}
          </Text>
          <Text style={[styles.artist, { color: colors.mutedForeground }]} numberOfLines={1}>
            {currentTrack.artist}
          </Text>
        </View>

        <View style={styles.controls}>
          <TouchableOpacity
            onPress={togglePlayPause}
            style={[styles.playBtn, { backgroundColor: colors.primary }]}
            activeOpacity={0.8}
          >
            <Ionicons name={isPlaying ? 'pause' : 'play'} size={18} color={colors.primaryForeground} />
          </TouchableOpacity>
          <TouchableOpacity onPress={skipNext} style={styles.nextBtn}>
            <Ionicons name="play-skip-forward" size={20} color={colors.foreground} />
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    borderRadius: 16,
    borderWidth: 1,
    overflow: 'hidden',
    ...cardShadow,
  },
  progressTrack: {
    height: 2,
    width: '100%',
  },
  progressFill: {
    height: 2,
  },
  inner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 12,
  },
  dot: {
    width: 40,
    height: 40,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: { flex: 1 },
  title: { fontSize: 14, fontFamily: 'Inter_600SemiBold' },
  artist: { fontSize: 12, fontFamily: 'Inter_400Regular', marginTop: 1 },
  controls: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  playBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nextBtn: { padding: 4 },
});
