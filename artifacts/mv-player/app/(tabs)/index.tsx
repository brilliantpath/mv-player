import React from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Platform,
} from 'react-native';
import { useColors } from '@/hooks/useColors';
import { useMediaLibrary } from '@/contexts/MediaLibraryContext';
import { usePlayer } from '@/contexts/PlayerContext';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { TrackItem } from '@/components/TrackItem';
import { VideoCard } from '@/components/VideoCard';
import { EmptyState } from '@/components/EmptyState';

function formatMs(ms: number) {
  const s = Math.floor(ms / 1000);
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, '0')}`;
}

function StatCard({ label, value, icon }: { label: string; value: string | number; icon: keyof typeof Ionicons.glyphMap }) {
  const colors = useColors();
  return (
    <View style={[styles.statCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
      <Ionicons name={icon} size={20} color={colors.primary} />
      <Text style={[styles.statValue, { color: colors.foreground }]}>{value}</Text>
      <Text style={[styles.statLabel, { color: colors.mutedForeground }]}>{label}</Text>
    </View>
  );
}

export default function DashboardScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { tracks, videos, albums, isScanning, hasPermission, requestPermission, recentlyAdded } = useMediaLibrary();
  const { recentlyPlayed, currentTrack } = usePlayer();

  const webInsetTop = Platform.OS === 'web' ? 67 : 0;
  const webInsetBottom = Platform.OS === 'web' ? 34 : 0;

  if (hasPermission === false) {
    return (
      <View style={[styles.flex, { backgroundColor: colors.background, paddingTop: insets.top + webInsetTop }]}>
        <EmptyState
          icon="musical-notes-outline"
          title="Acesso à biblioteca"
          subtitle="Permite o acesso à tua biblioteca de media para começar."
          actionLabel="Conceder Acesso"
          onAction={requestPermission}
        />
      </View>
    );
  }

  const continueListening = recentlyPlayed.slice(0, 5);
  const recentVideos = videos.slice(0, 4);

  return (
    <ScrollView
      style={[styles.flex, { backgroundColor: colors.background }]}
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top + webInsetTop + 12, paddingBottom: 140 + webInsetBottom },
      ]}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.topRow}>
        <View>
          <Text style={[styles.greeting, { color: colors.mutedForeground }]}>Bem-vindo</Text>
          <Text style={[styles.appName, { color: colors.primary }]}>MV Player</Text>
        </View>
        <View style={styles.headerBtns}>
          <TouchableOpacity
            style={[styles.searchBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
            onPress={() => router.push('/search')}
          >
            <Ionicons name="search" size={20} color={colors.foreground} />
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.searchBtn, { backgroundColor: colors.card, borderColor: colors.border }]}
            onPress={() => router.push('/settings')}
          >
            <Ionicons name="settings-outline" size={20} color={colors.foreground} />
          </TouchableOpacity>
        </View>
      </View>

      {isScanning && (
        <View style={[styles.scanRow, { backgroundColor: colors.muted }]}>
          <ActivityIndicator size="small" color={colors.primary} />
          <Text style={[styles.scanText, { color: colors.mutedForeground }]}>A analisar biblioteca…</Text>
        </View>
      )}

      {/* Stats */}
      <View style={styles.statsRow}>
        <StatCard label="Faixas" value={tracks.length} icon="musical-notes" />
        <StatCard label="Álbuns" value={albums.length} icon="disc" />
        <StatCard label="Vídeos" value={videos.length} icon="videocam" />
      </View>

      {/* Continue listening */}
      {continueListening.length > 0 && (
        <>
          <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Continuar a ouvir</Text>
          <View style={[styles.sectionCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            {continueListening.map((track) => (
              <TrackItem key={track.id} track={track} queue={continueListening} />
            ))}
          </View>
        </>
      )}

      {/* Recently Added */}
      {recentlyAdded.length > 0 && (
        <>
          <View style={styles.sectionRow}>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Adicionados Recentemente</Text>
            <TouchableOpacity onPress={() => router.push('/(tabs)/music')}>
              <Text style={[styles.seeAll, { color: colors.primary }]}>Ver tudo</Text>
            </TouchableOpacity>
          </View>
          <View style={[styles.sectionCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            {recentlyAdded.slice(0, 6).map((track) => (
              <TrackItem key={track.id} track={track} queue={recentlyAdded} />
            ))}
          </View>
        </>
      )}

      {/* Recent Videos */}
      {recentVideos.length > 0 && (
        <>
          <View style={styles.sectionRow}>
            <Text style={[styles.sectionTitle, { color: colors.foreground }]}>Vídeos Recentes</Text>
            <TouchableOpacity onPress={() => router.push('/(tabs)/video')}>
              <Text style={[styles.seeAll, { color: colors.primary }]}>Ver tudo</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.videoGrid}>
            {recentVideos.map((v) => (
              <VideoCard key={v.id} video={v} />
            ))}
          </View>
        </>
      )}

      {tracks.length === 0 && !isScanning && (
        <View style={{ marginTop: 40 }}>
          <EmptyState
            icon="folder-open-outline"
            title="Sem ficheiros encontrados"
            subtitle="Não foram encontrados ficheiros de áudio ou vídeo no dispositivo."
            actionLabel="Atualizar"
            onAction={requestPermission}
          />
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingHorizontal: 16 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 20 },
  headerBtns: { flexDirection: 'row', gap: 8 },
  greeting: { fontSize: 13, fontFamily: 'Inter_400Regular' },
  appName: { fontSize: 28, fontFamily: 'Inter_700Bold', letterSpacing: -0.5 },
  searchBtn: {
    width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center', borderWidth: 1,
  },
  scanRow: {
    flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 10, marginBottom: 16,
  },
  scanText: { fontSize: 13, fontFamily: 'Inter_400Regular' },
  statsRow: { flexDirection: 'row', gap: 10, marginBottom: 24 },
  statCard: {
    flex: 1, borderRadius: 12, padding: 14, alignItems: 'center', gap: 4, borderWidth: 1,
  },
  statValue: { fontSize: 22, fontFamily: 'Inter_700Bold' },
  statLabel: { fontSize: 11, fontFamily: 'Inter_400Regular' },
  sectionTitle: { fontSize: 17, fontFamily: 'Inter_700Bold', marginBottom: 10 },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  seeAll: { fontSize: 13, fontFamily: 'Inter_500Medium' },
  sectionCard: { borderRadius: 14, borderWidth: 1, overflow: 'hidden', marginBottom: 24 },
  videoGrid: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 24, margin: -4 },
});
