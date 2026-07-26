import React, { useState, useMemo } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity, TextInput, Platform,
} from 'react-native';
import { useColors } from '@/hooks/useColors';
import { useMediaLibrary } from '@/contexts/MediaLibraryContext';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { TrackItem } from '@/components/TrackItem';
import { VideoCard } from '@/components/VideoCard';
import { EmptyState } from '@/components/EmptyState';

export default function SearchScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { tracks, videos, albums, artists } = useMediaLibrary();
  const [query, setQuery] = useState('');

  const webTop = Platform.OS === 'web' ? 67 : 0;
  const webBottom = Platform.OS === 'web' ? 34 : 0;

  const results = useMemo(() => {
    if (!query.trim()) return null;
    const q = query.toLowerCase();
    return {
      tracks: tracks.filter(
        (t) => t.title.toLowerCase().includes(q) || t.artist.toLowerCase().includes(q) || t.album.toLowerCase().includes(q),
      ).slice(0, 8),
      videos: videos.filter((v) => v.title.toLowerCase().includes(q) || v.filename.toLowerCase().includes(q)).slice(0, 4),
      artists: artists.filter((a) => a.name.toLowerCase().includes(q)).slice(0, 4),
      albums: albums.filter((a) => a.title.toLowerCase().includes(q) || a.artist.toLowerCase().includes(q)).slice(0, 4),
    };
  }, [query, tracks, videos, artists, albums]);

  const hasResults = results && (results.tracks.length + results.videos.length + results.artists.length + results.albums.length) > 0;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View
        style={[
          styles.header,
          { paddingTop: insets.top + webTop + 12, backgroundColor: colors.background, borderBottomColor: colors.border },
        ]}
      >
        <View style={[styles.searchBar, { backgroundColor: colors.muted, borderColor: colors.border }]}>
          <Ionicons name="search" size={18} color={colors.mutedForeground} />
          <TextInput
            style={[styles.searchInput, { color: colors.foreground }]}
            placeholder="Faixas, artistas, álbuns, vídeos..."
            placeholderTextColor={colors.mutedForeground}
            value={query}
            onChangeText={setQuery}
            autoFocus
            returnKeyType="search"
          />
          {query.length > 0 && (
            <TouchableOpacity onPress={() => setQuery('')}>
              <Ionicons name="close-circle" size={18} color={colors.mutedForeground} />
            </TouchableOpacity>
          )}
        </View>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={[styles.cancelText, { color: colors.primary }]}>Cancelar</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={[1]}
        renderItem={() => (
          <View style={{ paddingBottom: 120 + webBottom }}>
            {!query.trim() && (
              <View style={styles.hintContainer}>
                <Ionicons name="search-outline" size={56} color={colors.mutedForeground} />
                <Text style={[styles.hintText, { color: colors.mutedForeground }]}>
                  Pesquisa por nome, artista ou tipo de ficheiro (ex: .mp4)
                </Text>
              </View>
            )}

            {query.trim() && !hasResults && (
              <View style={styles.hintContainer}>
                <EmptyState
                  icon="search-outline"
                  title="Sem resultados"
                  subtitle={`Nenhum resultado para "${query}"`}
                />
              </View>
            )}

            {results && results.tracks.length > 0 && (
              <>
                <Text style={[styles.section, { color: colors.mutedForeground }]}>FAIXAS</Text>
                <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
                  {results.tracks.map((track) => (
                    <TrackItem key={track.id} track={track} queue={results.tracks} />
                  ))}
                </View>
              </>
            )}

            {results && results.artists.length > 0 && (
              <>
                <Text style={[styles.section, { color: colors.mutedForeground }]}>ARTISTAS</Text>
                <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
                  {results.artists.map((a) => (
                    <View key={a.id} style={[styles.listItem, { borderBottomColor: colors.border }]}>
                      <View style={[styles.avatar, { backgroundColor: `hsl(${a.name.charCodeAt(0) * 3 % 360}, 50%, 30%)` }]}>
                        <Ionicons name="person" size={20} color="#fff" />
                      </View>
                      <View style={styles.listInfo}>
                        <Text style={[styles.listTitle, { color: colors.foreground }]}>{a.name}</Text>
                        <Text style={[styles.listSub, { color: colors.mutedForeground }]}>{a.tracks.length} faixas</Text>
                      </View>
                    </View>
                  ))}
                </View>
              </>
            )}

            {results && results.albums.length > 0 && (
              <>
                <Text style={[styles.section, { color: colors.mutedForeground }]}>ÁLBUNS</Text>
                <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
                  {results.albums.map((a) => (
                    <View key={a.id} style={[styles.listItem, { borderBottomColor: colors.border }]}>
                      <View style={[styles.avatar, { backgroundColor: `hsl(${a.title.charCodeAt(0) * 5 % 360}, 50%, 25%)` }]}>
                        <Ionicons name="disc" size={20} color="#fff" />
                      </View>
                      <View style={styles.listInfo}>
                        <Text style={[styles.listTitle, { color: colors.foreground }]}>{a.title}</Text>
                        <Text style={[styles.listSub, { color: colors.mutedForeground }]}>{a.artist} · {a.trackCount} faixas</Text>
                      </View>
                    </View>
                  ))}
                </View>
              </>
            )}

            {results && results.videos.length > 0 && (
              <>
                <Text style={[styles.section, { color: colors.mutedForeground }]}>VÍDEOS</Text>
                {results.videos.map((v) => (
                  <View key={v.id} style={styles.videoItem}>
                    <VideoCard video={v} compact />
                  </View>
                ))}
              </>
            )}
          </View>
        )}
        keyExtractor={() => 'main'}
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: insets.top + webTop + 80 }}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    position: 'absolute', top: 0, left: 0, right: 0, zIndex: 10,
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 16, paddingBottom: 12,
    borderBottomWidth: 1, gap: 12,
  },
  searchBar: {
    flex: 1, flexDirection: 'row', alignItems: 'center',
    borderRadius: 12, paddingHorizontal: 12, paddingVertical: 9, gap: 8, borderWidth: 1,
  },
  searchInput: { flex: 1, fontSize: 15, fontFamily: 'Inter_400Regular' },
  cancelText: { fontSize: 15, fontFamily: 'Inter_500Medium' },
  hintContainer: { paddingTop: 60, alignItems: 'center' },
  hintText: { fontSize: 14, fontFamily: 'Inter_400Regular', textAlign: 'center', maxWidth: 260, lineHeight: 20, marginTop: 12 },
  section: { fontSize: 11, fontFamily: 'Inter_600SemiBold', letterSpacing: 1, marginBottom: 8, marginTop: 20 },
  card: { borderRadius: 14, borderWidth: 1, overflow: 'hidden' },
  listItem: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 14, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, gap: 12,
  },
  avatar: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  listInfo: { flex: 1 },
  listTitle: { fontSize: 14, fontFamily: 'Inter_500Medium' },
  listSub: { fontSize: 12, fontFamily: 'Inter_400Regular', marginTop: 2 },
  videoItem: { marginBottom: 0 },
});
