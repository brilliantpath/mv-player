import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert, Modal, Platform,
} from 'react-native';
import { useColors } from '@/hooks/useColors';
import { usePlaylists } from '@/contexts/PlaylistContext';
import { useMediaLibrary } from '@/contexts/MediaLibraryContext';
import { usePlayer } from '@/contexts/PlayerContext';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { PlaylistCard } from '@/components/PlaylistCard';
import { EmptyState } from '@/components/EmptyState';

export default function PlaylistsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { playlists, createPlaylist, deletePlaylist } = usePlaylists();
  const { tracks, recentlyAdded } = useMediaLibrary();
  const { playCounts, favorites, recentlyPlayed, playTrack } = usePlayer();
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState('');

  const webTop = Platform.OS === 'web' ? 67 : 0;
  const webBottom = Platform.OS === 'web' ? 34 : 0;

  const mostPlayed = [...tracks]
    .filter((t) => (playCounts[t.id] ?? 0) > 0)
    .sort((a, b) => (playCounts[b.id] ?? 0) - (playCounts[a.id] ?? 0))
    .slice(0, 50);

  const favoriteTracks = tracks.filter((t) => favorites.includes(t.id));

  const neverPlayed = tracks.filter((t) => !playCounts[t.id]).slice(0, 50);

  const handleCreate = () => {
    if (!newName.trim()) return;
    createPlaylist(newName.trim());
    setNewName('');
    setShowCreate(false);
  };

  const handleLongPressPlaylist = (id: string, name: string) => {
    Alert.alert('Playlist', name, [
      { text: 'Eliminar', style: 'destructive', onPress: () => deletePlaylist(id) },
      { text: 'Cancelar', style: 'cancel' },
    ]);
  };

  return (
    <ScrollView
      style={[styles.flex, { backgroundColor: colors.background }]}
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top + webTop + 12, paddingBottom: 140 + webBottom },
      ]}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.headerRow}>
        <Text style={[styles.title, { color: colors.foreground }]}>Playlists</Text>
        <TouchableOpacity
          style={[styles.createBtn, { backgroundColor: colors.primary }]}
          onPress={() => setShowCreate(true)}
          activeOpacity={0.8}
        >
          <Ionicons name="add" size={20} color={colors.primaryForeground} />
        </TouchableOpacity>
      </View>

      {/* Smart Playlists */}
      <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>Automáticas</Text>

      {favorites.length > 0 && (
        <PlaylistCard
          playlist={{ id: 'favorites', name: 'Favoritos', trackIds: favorites, createdAt: 0, updatedAt: 0 }}
          icon="heart"
          smart
          description={`${favorites.length} faixas favoritas`}
          onPress={() => {
            if (favoriteTracks.length > 0) playTrack(favoriteTracks[0], favoriteTracks);
          }}
        />
      )}

      {mostPlayed.length > 0 && (
        <PlaylistCard
          playlist={{ id: 'most-played', name: 'Mais Tocadas', trackIds: mostPlayed.map((t) => t.id), createdAt: 0, updatedAt: 0 }}
          icon="trending-up"
          smart
          description={`${mostPlayed.length} faixas mais tocadas`}
          onPress={() => playTrack(mostPlayed[0], mostPlayed)}
        />
      )}

      {recentlyAdded.length > 0 && (
        <PlaylistCard
          playlist={{ id: 'recently-added', name: 'Adicionados Recentemente', trackIds: recentlyAdded.map((t) => t.id), createdAt: 0, updatedAt: 0 }}
          icon="time"
          smart
          description={`${recentlyAdded.length} faixas recentes`}
          onPress={() => playTrack(recentlyAdded[0], recentlyAdded)}
        />
      )}

      {neverPlayed.length > 0 && (
        <PlaylistCard
          playlist={{ id: 'never-played', name: 'Nunca Reproduzidas', trackIds: neverPlayed.map((t) => t.id), createdAt: 0, updatedAt: 0 }}
          icon="radio-button-off"
          smart
          description={`${neverPlayed.length} faixas não ouvidas`}
          onPress={() => playTrack(neverPlayed[0], neverPlayed)}
        />
      )}

      {recentlyPlayed.length > 0 && (
        <PlaylistCard
          playlist={{ id: 'recently-played', name: 'Histórico', trackIds: recentlyPlayed.map((t) => t.id), createdAt: 0, updatedAt: 0 }}
          icon="time-outline"
          smart
          description={`${recentlyPlayed.length} faixas`}
          onPress={() => playTrack(recentlyPlayed[0], recentlyPlayed)}
        />
      )}

      {/* User Playlists */}
      <View style={styles.sectionRow}>
        <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>As minhas playlists</Text>
      </View>

      {playlists.length === 0 ? (
        <View style={[styles.emptyBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Ionicons name="list" size={32} color={colors.mutedForeground} />
          <Text style={[styles.emptyText, { color: colors.mutedForeground }]}>
            Cria a tua primeira playlist
          </Text>
          <TouchableOpacity
            style={[styles.emptyCreateBtn, { borderColor: colors.primary }]}
            onPress={() => setShowCreate(true)}
          >
            <Text style={[styles.emptyCreateText, { color: colors.primary }]}>Criar playlist</Text>
          </TouchableOpacity>
        </View>
      ) : (
        playlists.map((pl) => (
          <PlaylistCard
            key={pl.id}
            playlist={pl}
            onPress={() => router.push({ pathname: '/playlist/[id]', params: { id: pl.id } })}
            icon="musical-notes"
          />
        ))
      )}

      {/* Create Modal */}
      <Modal visible={showCreate} animationType="fade" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalBox, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.modalTitle, { color: colors.foreground }]}>Nova playlist</Text>
            <TextInput
              style={[styles.modalInput, { backgroundColor: colors.muted, color: colors.foreground, borderColor: colors.border }]}
              placeholder="Nome da playlist..."
              placeholderTextColor={colors.mutedForeground}
              value={newName}
              onChangeText={setNewName}
              autoFocus
              onSubmitEditing={handleCreate}
            />
            <View style={styles.modalBtns}>
              <TouchableOpacity
                style={[styles.modalBtn, { backgroundColor: colors.muted }]}
                onPress={() => { setShowCreate(false); setNewName(''); }}
              >
                <Text style={[styles.modalBtnText, { color: colors.foreground }]}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalBtn, { backgroundColor: colors.primary }]}
                onPress={handleCreate}
              >
                <Text style={[styles.modalBtnText, { color: colors.primaryForeground }]}>Criar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingHorizontal: 16 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  title: { fontSize: 28, fontFamily: 'Inter_700Bold', letterSpacing: -0.5 },
  createBtn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  sectionLabel: { fontSize: 12, fontFamily: 'Inter_600SemiBold', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8, marginTop: 4 },
  sectionRow: { marginTop: 16 },
  emptyBox: {
    borderRadius: 14, borderWidth: 1, padding: 32,
    alignItems: 'center', gap: 10, marginTop: 4,
  },
  emptyText: { fontSize: 14, fontFamily: 'Inter_400Regular' },
  emptyCreateBtn: { marginTop: 4, paddingHorizontal: 20, paddingVertical: 8, borderRadius: 20, borderWidth: 1 },
  emptyCreateText: { fontSize: 14, fontFamily: 'Inter_500Medium' },
  // Modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', alignItems: 'center', padding: 24 },
  modalBox: { width: '100%', borderRadius: 20, padding: 24, borderWidth: 1, gap: 16 },
  modalTitle: { fontSize: 18, fontFamily: 'Inter_700Bold' },
  modalInput: {
    borderRadius: 10, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 10,
    fontSize: 15, fontFamily: 'Inter_400Regular',
  },
  modalBtns: { flexDirection: 'row', gap: 12 },
  modalBtn: { flex: 1, padding: 12, borderRadius: 10, alignItems: 'center' },
  modalBtnText: { fontSize: 15, fontFamily: 'Inter_600SemiBold' },
});
