import React from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Alert, Platform } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useColors } from '@/hooks/useColors';
import { usePlaylists } from '@/contexts/PlaylistContext';
import { useMediaLibrary } from '@/contexts/MediaLibraryContext';
import { usePlayer } from '@/contexts/PlayerContext';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TrackItem } from '@/components/TrackItem';
import { EmptyState } from '@/components/EmptyState';

export default function PlaylistDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { playlists, getPlaylistTracks, removeFromPlaylist, deletePlaylist } = usePlaylists();
  const { tracks } = useMediaLibrary();
  const { playTrack } = usePlayer();

  const webTop = Platform.OS === 'web' ? 67 : 0;
  const webBottom = Platform.OS === 'web' ? 34 : 0;

  const playlist = playlists.find((p) => p.id === id);
  if (!playlist) {
    router.back();
    return null;
  }

  const playlistTracks = getPlaylistTracks(playlist, tracks);

  const handlePlay = () => {
    if (playlistTracks.length > 0) playTrack(playlistTracks[0], playlistTracks);
  };

  const handleDelete = () => {
    Alert.alert('Eliminar playlist', `Eliminar "${playlist.name}"?`, [
      { text: 'Eliminar', style: 'destructive', onPress: () => { deletePlaylist(playlist.id); router.back(); } },
      { text: 'Cancelar', style: 'cancel' },
    ]);
  };

  const handleLongPress = (track: any) => {
    Alert.alert(track.title, 'O que queres fazer?', [
      { text: 'Remover da playlist', style: 'destructive', onPress: () => removeFromPlaylist(playlist.id, track.id) },
      { text: 'Cancelar', style: 'cancel' },
    ]);
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + webTop + 12, borderBottomColor: colors.border, backgroundColor: colors.background }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={24} color={colors.foreground} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: colors.foreground }]} numberOfLines={1}>{playlist.name}</Text>
        <TouchableOpacity onPress={handleDelete}>
          <Ionicons name="trash-outline" size={22} color={colors.destructive} />
        </TouchableOpacity>
      </View>

      {/* Stats & Play */}
      <View style={[styles.statsBar, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <Text style={[styles.statsText, { color: colors.mutedForeground }]}>
          {playlistTracks.length} faixas
        </Text>
        {playlistTracks.length > 0 && (
          <TouchableOpacity
            style={[styles.playAllBtn, { backgroundColor: colors.primary }]}
            onPress={handlePlay}
            activeOpacity={0.8}
          >
            <Ionicons name="play" size={16} color={colors.primaryForeground} />
            <Text style={[styles.playAllText, { color: colors.primaryForeground }]}>Reproduzir tudo</Text>
          </TouchableOpacity>
        )}
      </View>

      {playlistTracks.length === 0 ? (
        <EmptyState
          icon="musical-notes-outline"
          title="Playlist vazia"
          subtitle="Adiciona faixas à playlist a partir da biblioteca de música."
        />
      ) : (
        <FlatList
          data={playlistTracks}
          keyExtractor={(item) => item.id}
          renderItem={({ item, index }) => (
            <TrackItem
              track={item}
              queue={playlistTracks}
              showIndex={index}
              onLongPress={handleLongPress}
            />
          )}
          contentContainerStyle={{ paddingBottom: 120 + webBottom }}
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    gap: 12,
  },
  backBtn: { padding: 4 },
  title: { flex: 1, fontSize: 18, fontFamily: 'Inter_700Bold' },
  statsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    marginHorizontal: 16,
    marginVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  statsText: { fontSize: 14, fontFamily: 'Inter_400Regular' },
  playAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
  playAllText: { fontSize: 14, fontFamily: 'Inter_600SemiBold' },
});
