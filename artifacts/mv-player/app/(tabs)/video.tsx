import React, { useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity, TextInput, SectionList, Platform,
} from 'react-native';
import { useColors } from '@/hooks/useColors';
import { useMediaLibrary } from '@/contexts/MediaLibraryContext';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { VideoCard } from '@/components/VideoCard';
import { EmptyState } from '@/components/EmptyState';

export default function VideoScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { videoFolders, isScanning, hasPermission, requestPermission } = useMediaLibrary();
  const [query, setQuery] = useState('');

  const webTop = Platform.OS === 'web' ? 67 : 0;
  const webBottom = Platform.OS === 'web' ? 34 : 0;
  const headerHeight = insets.top + webTop + 56 + 52;

  const filteredFolders = query
    ? videoFolders
        .map((f) => ({
          ...f,
          videos: f.videos.filter((v) => v.title.toLowerCase().includes(query.toLowerCase())),
        }))
        .filter((f) => f.videos.length > 0)
    : videoFolders;

  if (hasPermission === false) {
    return (
      <View style={[styles.flex, { backgroundColor: colors.background }]}>
        <EmptyState
          icon="videocam-outline"
          title="Sem acesso"
          subtitle="Permite o acesso à galeria para ver os teus vídeos."
          actionLabel="Conceder Acesso"
          onAction={requestPermission}
        />
      </View>
    );
  }

  const totalVideos = videoFolders.reduce((acc, f) => acc + f.videos.length, 0);

  const sections = filteredFolders.map((folder) => ({
    title: folder.name,
    data: [folder.videos] as VideoCard_Data[][],
    count: folder.videos.length,
  }));

  type VideoCard_Data = import('@/contexts/MediaLibraryContext').VideoItem;

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      {/* Fixed Header */}
      <View
        style={[
          styles.header,
          { backgroundColor: colors.background, paddingTop: insets.top + webTop + 12, borderBottomColor: colors.border },
        ]}
      >
        <Text style={[styles.title, { color: colors.foreground }]}>Vídeos</Text>
        <View style={[styles.searchBar, { backgroundColor: colors.muted, borderColor: colors.border }]}>
          <Ionicons name="search" size={18} color={colors.mutedForeground} />
          <TextInput
            style={[styles.searchInput, { color: colors.foreground }]}
            placeholder="Pesquisar vídeos..."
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
      </View>

      {totalVideos === 0 && !isScanning ? (
        <View style={[styles.flex, { paddingTop: headerHeight }]}>
          <EmptyState
            icon="videocam-outline"
            title="Sem vídeos"
            subtitle="Nenhum ficheiro de vídeo encontrado no dispositivo."
          />
        </View>
      ) : (
        <SectionList
          sections={filteredFolders.map((folder) => ({
            key: folder.name,
            title: folder.name,
            count: folder.videos.length,
            data: folder.videos,
          }))}
          keyExtractor={(item) => item.id}
          stickySectionHeadersEnabled={false}
          renderSectionHeader={({ section }: any) => (
            <View style={[styles.folderHeader, { backgroundColor: colors.background }]}>
              <Ionicons name="folder" size={18} color={colors.primary} />
              <Text style={[styles.folderName, { color: colors.foreground }]}>{section.title}</Text>
              <Text style={[styles.folderCount, { color: colors.mutedForeground }]}>{section.count} vídeos</Text>
            </View>
          )}
          renderItem={({ item }) => (
            <View style={styles.cardWrapper}>
              <VideoCard video={item} compact />
            </View>
          )}
          contentContainerStyle={{ paddingTop: headerHeight, paddingBottom: 140 + webBottom, paddingHorizontal: 16 }}
          showsVerticalScrollIndicator={false}
        />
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
    paddingBottom: 12,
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
  folderHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 14,
  },
  folderName: { flex: 1, fontSize: 15, fontFamily: 'Inter_600SemiBold' },
  folderCount: { fontSize: 12, fontFamily: 'Inter_400Regular' },
  cardWrapper: { marginBottom: 0 },
});
