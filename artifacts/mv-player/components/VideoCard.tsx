import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useColors } from '@/hooks/useColors';
import { VideoItem } from '@/contexts/MediaLibraryContext';
import { useRouter } from 'expo-router';

function formatMs(ms: number) {
  const s = Math.floor(ms / 1000);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  return `${m}:${String(sec).padStart(2, '0')}`;
}

function formatSize(bytes: number) {
  if (bytes > 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
  if (bytes > 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / 1024).toFixed(0)} KB`;
}

function getVideoColor(title: string) {
  const hue = title.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0) % 360;
  return `hsl(${hue}, 40%, 20%)`;
}

interface Props {
  video: VideoItem;
  compact?: boolean;
}

export function VideoCard({ video, compact = false }: Props) {
  const colors = useColors();
  const router = useRouter();

  const handlePress = () => {
    router.push({ pathname: '/video-player', params: { id: video.id, uri: video.uri, title: video.title } });
  };

  if (compact) {
    return (
      <TouchableOpacity style={[styles.compactContainer, { backgroundColor: colors.card, borderColor: colors.border }]} onPress={handlePress} activeOpacity={0.8}>
        <View style={[styles.compactThumb, { backgroundColor: getVideoColor(video.title) }]}>
          <Ionicons name="play-circle" size={24} color="rgba(255,255,255,0.8)" />
          <View style={styles.durationBadge}>
            <Text style={styles.durationText}>{formatMs(video.duration)}</Text>
          </View>
        </View>
        <View style={styles.compactInfo}>
          <Text style={[styles.compactTitle, { color: colors.foreground }]} numberOfLines={2}>{video.title}</Text>
          <Text style={[styles.compactSub, { color: colors.mutedForeground }]}>{formatSize(video.size)}</Text>
        </View>
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]} onPress={handlePress} activeOpacity={0.8}>
      <View style={[styles.thumbnail, { backgroundColor: getVideoColor(video.title) }]}>
        <Ionicons name="play-circle" size={36} color="rgba(255,255,255,0.85)" />
        <View style={styles.durationBadge}>
          <Text style={styles.durationText}>{formatMs(video.duration)}</Text>
        </View>
        {video.width && video.height && (
          <View style={styles.resBadge}>
            <Text style={styles.resText}>{video.height >= 1080 ? 'HD' : video.height >= 720 ? '720p' : 'SD'}</Text>
          </View>
        )}
      </View>
      <View style={styles.cardInfo}>
        <Text style={[styles.cardTitle, { color: colors.foreground }]} numberOfLines={2}>{video.title}</Text>
        <Text style={[styles.cardSub, { color: colors.mutedForeground }]}>{formatSize(video.size)}</Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    flex: 1,
    margin: 4,
  },
  thumbnail: {
    height: 100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  durationBadge: {
    position: 'absolute',
    bottom: 6,
    right: 6,
    backgroundColor: 'rgba(0,0,0,0.7)',
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  durationText: { color: '#fff', fontSize: 11, fontFamily: 'Inter_500Medium' },
  resBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
    backgroundColor: 'rgba(0,200,83,0.85)',
    borderRadius: 4,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  resText: { color: '#000', fontSize: 9, fontFamily: 'Inter_700Bold' },
  cardInfo: { padding: 8 },
  cardTitle: { fontSize: 12, fontFamily: 'Inter_500Medium' },
  cardSub: { fontSize: 11, fontFamily: 'Inter_400Regular', marginTop: 2 },

  // Compact
  compactContainer: {
    flexDirection: 'row',
    borderRadius: 10,
    overflow: 'hidden',
    borderWidth: 1,
    marginBottom: 8,
    alignItems: 'center',
  },
  compactThumb: {
    width: 80,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
  },
  compactInfo: { flex: 1, padding: 10 },
  compactTitle: { fontSize: 13, fontFamily: 'Inter_500Medium' },
  compactSub: { fontSize: 11, fontFamily: 'Inter_400Regular', marginTop: 2 },
});
