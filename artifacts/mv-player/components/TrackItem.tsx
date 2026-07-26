import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useColors } from '@/hooks/useColors';
import { Track } from '@/contexts/MediaLibraryContext';
import { usePlayer } from '@/contexts/PlayerContext';

function formatMs(ms: number) {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function getTrackColor(title: string) {
  const hue = title.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0) % 360;
  return `hsl(${hue}, 55%, 32%)`;
}

interface Props {
  track: Track;
  queue: Track[];
  showIndex?: number;
  onLongPress?: (track: Track) => void;
}

export function TrackItem({ track, queue, showIndex, onLongPress }: Props) {
  const colors = useColors();
  const { currentTrack, isPlaying, playTrack, togglePlayPause } = usePlayer();
  const isActive = currentTrack?.id === track.id;

  const handlePress = async () => {
    if (isActive) {
      await togglePlayPause();
    } else {
      await playTrack(track, queue);
    }
  };

  return (
    <TouchableOpacity
      style={[styles.container, isActive && { backgroundColor: colors.muted }]}
      onPress={handlePress}
      onLongPress={() => onLongPress?.(track)}
      activeOpacity={0.7}
    >
      {showIndex !== undefined ? (
        <View style={styles.indexContainer}>
          {isActive ? (
            <Ionicons name={isPlaying ? 'volume-high' : 'pause'} size={16} color={colors.primary} />
          ) : (
            <Text style={[styles.index, { color: colors.mutedForeground }]}>{showIndex + 1}</Text>
          )}
        </View>
      ) : (
        <View style={[styles.artwork, { backgroundColor: getTrackColor(track.title) }]}>
          {isActive ? (
            <Ionicons name={isPlaying ? 'volume-high' : 'pause'} size={14} color="#fff" />
          ) : (
            <Ionicons name="musical-note" size={14} color="#fff" />
          )}
        </View>
      )}

      <View style={styles.info}>
        <Text
          style={[styles.title, { color: isActive ? colors.primary : colors.foreground }]}
          numberOfLines={1}
        >
          {track.title}
        </Text>
        <Text style={[styles.sub, { color: colors.mutedForeground }]} numberOfLines={1}>
          {track.artist} {track.album !== 'Unknown Album' ? `• ${track.album}` : ''}
        </Text>
      </View>

      <View style={styles.right}>
        <Text style={[styles.duration, { color: colors.mutedForeground }]}>{formatMs(track.duration)}</Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 12,
  },
  artwork: {
    width: 44,
    height: 44,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  indexContainer: {
    width: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  index: { fontSize: 14, fontFamily: 'Inter_400Regular' },
  info: { flex: 1 },
  title: { fontSize: 14, fontFamily: 'Inter_500Medium' },
  sub: { fontSize: 12, fontFamily: 'Inter_400Regular', marginTop: 2 },
  right: { alignItems: 'flex-end' },
  duration: { fontSize: 12, fontFamily: 'Inter_400Regular' },
});
