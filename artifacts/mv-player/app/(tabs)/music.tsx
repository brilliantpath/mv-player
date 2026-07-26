import React, { useState, useMemo } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity, TextInput, Platform, ScrollView,
} from 'react-native';
import { useColors } from '@/hooks/useColors';
import { useMediaLibrary } from '@/contexts/MediaLibraryContext';
import { usePlayer } from '@/contexts/PlayerContext';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TrackItem } from '@/components/TrackItem';
import { EmptyState } from '@/components/EmptyState';

type Tab = 'tracks' | 'artists' | 'albums' | 'genres';

const TABS: { key: Tab; label: string }[] = [
  { key: 'tracks', label: 'Faixas' },
  { key: 'artists', label: 'Artistas' },
  { key: 'albums', label: 'Álbuns' },
  { key: 'genres', label: 'Géneros' },
];

function getTrackColor(s: string) {
  const hue = s.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0) % 360;
  return `hsl(${hue}, 55%, 30%)`;
}

function formatMs(ms: number) {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export default function MusicScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { tracks, artists, albums, genres } = useMediaLibrary();
  const { playTrack } = usePlayer();
  const [activeTab, setActiveTab] = useState<Tab>('tracks');
  const [query, setQuery] = useState('');

  const webTop = Platform.OS === 'web' ? 67 : 0;
  const webBottom = Platform.OS === 'web' ? 34 : 0;

  const filteredTracks = useMemo(() => {
    if (!query) return tracks;
    const q = query.toLowerCase();
    return tracks.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.artist.toLowerCase().includes(q) ||
        t.album.toLowerCase().includes(q),
    );
  }, [tracks, query]);

  const filteredArtists = useMemo(
    () => (query ? artists.filter((a) => a.name.toLowerCase().includes(query.toLowerCase())) : artists),
    [artists, query],
  );

  const filteredAlbums = useMemo(
    () => (query ? albums.filter((a) => a.title.toLowerCase().includes(query.toLowerCase())) : albums),
    [albums, query],
  );

  const filteredGenres = useMemo(
    () => (query ? genres.filter((g) => g.toLowerCase().includes(query.toLowerCase())) : genres),
    [genres, query],
  );

  const headerHeight = insets.top + webTop + 56 + 52; // top + searchbar + tabs

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      {/* Fixed Header */}
      <View
        style={[
          styles.header,
          { backgroundColor: colors.background, paddingTop: insets.top + webTop + 12, borderBottomColor: colors.border },
        ]}
      >
        <Text style={[styles.title, { color: colors.foreground }]}>Música</Text>

        {/* Search Bar */}
        <View style={[styles.searchBar, { backgroundColor: colors.muted, borderColor: colors.border }]}>
          <Ionicons name="search" size={18} color={colors.mutedForeground} />
          <TextInput
            style={[styles.searchInput, { color: colors.foreground }]}
            placeholder="Pesquisar..."
            placeholderTextColor={colors.mutedForeground}
            value={query}
            onChangeText={setQuery}
          />
          {query.length > 0 && (
            <TouchableOpacity onPress={() => setQuery('')}>
              <Ionicons name="close-circle" size={18} color={colors.mutedForeground} />
            </TouchableOpacity>
          )}
        </View>

        {/* Top Tabs */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabsRow}>
          {TABS.map(({ key, label }) => (
            <TouchableOpacity
              key={key}
              style={[
                styles.tab,
                activeTab === key && { borderBottomColor: colors.primary, borderBottomWidth: 2 },
              ]}
              onPress={() => setActiveTab(key)}
            >
              <Text
                style={[
                  styles.tabText,
                  { color: activeTab === key ? colors.primary : colors.mutedForeground },
                ]}
              >
                {label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Content */}
      {activeTab === 'tracks' && (
        filteredTracks.length === 0 ? (
          <EmptyState icon="musical-notes-outline" title="Sem faixas" subtitle="Nenhuma faixa encontrada." />
        ) : (
          <FlatList
            data={filteredTracks}
            keyExtractor={(item) => item.id}
            renderItem={({ item, index }) => (
              <TrackItem track={item} queue={filteredTracks} showIndex={index} />
            )}
            contentContainerStyle={{ paddingTop: headerHeight, paddingBottom: 140 + webBottom }}
            showsVerticalScrollIndicator={false}
          />
        )
      )}

      {activeTab === 'artists' && (
        filteredArtists.length === 0 ? (
          <View style={[styles.flex, { paddingTop: headerHeight }]}>
            <EmptyState icon="person-outline" title="Sem artistas" />
          </View>
        ) : (
          <FlatList
            data={filteredArtists}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={[styles.listItem, { borderBottomColor: colors.border }]}
                onPress={() => playTrack(item.tracks[0], item.tracks)}
                activeOpacity={0.7}
              >
                <View style={[styles.avatar, { backgroundColor: getTrackColor(item.name) }]}>
                  <Ionicons name="person" size={20} color="#fff" />
                </View>
                <View style={styles.listInfo}>
                  <Text style={[styles.listTitle, { color: colors.foreground }]}>{item.name}</Text>
                  <Text style={[styles.listSub, { color: colors.mutedForeground }]}>
                    {item.albums.length} álbum{item.albums.length !== 1 ? 's' : ''} · {item.tracks.length} faixas
                  </Text>
                </View>
                <Ionicons name="play-circle" size={28} color={colors.primary} />
              </TouchableOpacity>
            )}
            contentContainerStyle={{ paddingTop: headerHeight, paddingBottom: 140 + webBottom }}
            showsVerticalScrollIndicator={false}
          />
        )
      )}

      {activeTab === 'albums' && (
        filteredAlbums.length === 0 ? (
          <View style={[styles.flex, { paddingTop: headerHeight }]}>
            <EmptyState icon="disc-outline" title="Sem álbuns" />
          </View>
        ) : (
          <FlatList
            data={filteredAlbums}
            keyExtractor={(item) => item.id}
            numColumns={2}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={[styles.albumCard, { backgroundColor: colors.card, borderColor: colors.border }]}
                onPress={() => playTrack(item.tracks[0], item.tracks)}
                activeOpacity={0.8}
              >
                <View style={[styles.albumArt, { backgroundColor: getTrackColor(item.title) }]}>
                  <Ionicons name="disc" size={36} color="rgba(255,255,255,0.6)" />
                </View>
                <View style={styles.albumInfo}>
                  <Text style={[styles.albumTitle, { color: colors.foreground }]} numberOfLines={1}>
                    {item.title}
                  </Text>
                  <Text style={[styles.albumSub, { color: colors.mutedForeground }]} numberOfLines={1}>
                    {item.artist}
                  </Text>
                  <Text style={[styles.albumCount, { color: colors.mutedForeground }]}>
                    {item.trackCount} faixas
                  </Text>
                </View>
              </TouchableOpacity>
            )}
            contentContainerStyle={{ paddingTop: headerHeight, paddingBottom: 140 + webBottom, paddingHorizontal: 8 }}
            showsVerticalScrollIndicator={false}
          />
        )
      )}

      {activeTab === 'genres' && (
        filteredGenres.length === 0 ? (
          <View style={[styles.flex, { paddingTop: headerHeight }]}>
            <EmptyState icon="musical-notes-outline" title="Sem géneros" />
          </View>
        ) : (
          <FlatList
            data={filteredGenres}
            keyExtractor={(item) => item}
            renderItem={({ item }) => {
              const genreTracks = tracks.filter((t) => t.genre === item);
              return (
                <TouchableOpacity
                  style={[styles.listItem, { borderBottomColor: colors.border }]}
                  onPress={() => playTrack(genreTracks[0], genreTracks)}
                  activeOpacity={0.7}
                >
                  <View style={[styles.avatar, { backgroundColor: getTrackColor(item) }]}>
                    <Ionicons name="musical-notes" size={20} color="#fff" />
                  </View>
                  <View style={styles.listInfo}>
                    <Text style={[styles.listTitle, { color: colors.foreground }]}>{item}</Text>
                    <Text style={[styles.listSub, { color: colors.mutedForeground }]}>
                      {genreTracks.length} faixas
                    </Text>
                  </View>
                  <Ionicons name="play-circle" size={28} color={colors.primary} />
                </TouchableOpacity>
              );
            }}
            contentContainerStyle={{ paddingTop: headerHeight, paddingBottom: 140 + webBottom }}
            showsVerticalScrollIndicator={false}
          />
        )
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    gap: 10,
    paddingBottom: 0,
  },
  title: { fontSize: 28, fontFamily: 'Inter_700Bold', letterSpacing: -0.5 },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 8,
    borderWidth: 1,
  },
  searchInput: { flex: 1, fontSize: 15, fontFamily: 'Inter_400Regular' },
  tabsRow: { flexDirection: 'row', gap: 0 },
  tab: { paddingHorizontal: 16, paddingVertical: 12 },
  tabText: { fontSize: 14, fontFamily: 'Inter_600SemiBold' },

  // List
  listItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 14,
  },
  avatar: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  listInfo: { flex: 1 },
  listTitle: { fontSize: 15, fontFamily: 'Inter_500Medium' },
  listSub: { fontSize: 12, fontFamily: 'Inter_400Regular', marginTop: 2 },

  // Albums
  albumCard: {
    flex: 1,
    margin: 6,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
  },
  albumArt: { height: 120, alignItems: 'center', justifyContent: 'center' },
  albumInfo: { padding: 10, gap: 2 },
  albumTitle: { fontSize: 13, fontFamily: 'Inter_600SemiBold' },
  albumSub: { fontSize: 11, fontFamily: 'Inter_400Regular' },
  albumCount: { fontSize: 11, fontFamily: 'Inter_400Regular' },
});
