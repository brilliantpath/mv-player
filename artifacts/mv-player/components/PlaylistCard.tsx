import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useColors } from '@/hooks/useColors';
import { Playlist } from '@/contexts/PlaylistContext';

interface Props {
  playlist: Playlist;
  trackCount?: number;
  onPress: () => void;
  icon?: keyof typeof Ionicons.glyphMap;
  smart?: boolean;
  description?: string;
}

const PLAYLIST_COLORS = [
  '#1a3a2a', '#1a2a3a', '#2a1a3a', '#3a1a1a', '#2a3a1a',
  '#1a3a3a', '#3a2a1a', '#3a1a2a',
];

function getColor(name: string) {
  const idx = name.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0) % PLAYLIST_COLORS.length;
  return PLAYLIST_COLORS[idx];
}

export function PlaylistCard({ playlist, trackCount, onPress, icon, smart, description }: Props) {
  const colors = useColors();
  const bg = getColor(playlist.name);

  return (
    <TouchableOpacity
      style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}
      onPress={onPress}
      activeOpacity={0.8}
    >
      <View style={[styles.icon, { backgroundColor: bg }]}>
        <Ionicons
          name={icon ?? 'musical-notes'}
          size={22}
          color={smart ? colors.primary : '#ffffff'}
        />
      </View>
      <View style={styles.info}>
        <Text style={[styles.name, { color: colors.foreground }]} numberOfLines={1}>
          {playlist.name}
        </Text>
        <Text style={[styles.sub, { color: colors.mutedForeground }]} numberOfLines={1}>
          {description ?? `${trackCount ?? playlist.trackIds.length} faixas`}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.mutedForeground} />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 8,
    gap: 12,
  },
  icon: {
    width: 48,
    height: 48,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: { flex: 1 },
  name: { fontSize: 15, fontFamily: 'Inter_600SemiBold' },
  sub: { fontSize: 12, fontFamily: 'Inter_400Regular', marginTop: 2 },
});
