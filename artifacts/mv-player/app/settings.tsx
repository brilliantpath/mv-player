import React from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Switch, Alert, Platform,
} from 'react-native';
import { useColors } from '@/hooks/useColors';
import { useMediaLibrary } from '@/contexts/MediaLibraryContext';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

function SettingRow({
  icon,
  label,
  subtitle,
  onPress,
  right,
  danger,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  subtitle?: string;
  onPress?: () => void;
  right?: React.ReactNode;
  danger?: boolean;
}) {
  const colors = useColors();
  return (
    <TouchableOpacity
      style={[styles.row, { borderBottomColor: colors.border }]}
      onPress={onPress}
      activeOpacity={onPress ? 0.7 : 1}
    >
      <View style={[styles.rowIcon, { backgroundColor: danger ? colors.destructive + '22' : colors.muted }]}>
        <Ionicons name={icon} size={20} color={danger ? colors.destructive : colors.primary} />
      </View>
      <View style={styles.rowInfo}>
        <Text style={[styles.rowLabel, { color: danger ? colors.destructive : colors.foreground }]}>{label}</Text>
        {subtitle && <Text style={[styles.rowSub, { color: colors.mutedForeground }]}>{subtitle}</Text>}
      </View>
      {right ?? (onPress && <Ionicons name="chevron-forward" size={18} color={colors.mutedForeground} />)}
    </TouchableOpacity>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const colors = useColors();
  return (
    <View style={styles.section}>
      <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>{title}</Text>
      <View style={[styles.sectionCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        {children}
      </View>
    </View>
  );
}

export default function SettingsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { tracks, videos, hiddenFolders, unhideFolder, rescan, isScanning } = useMediaLibrary();

  const webTop = Platform.OS === 'web' ? 67 : 0;
  const webBottom = Platform.OS === 'web' ? 34 : 0;

  const handleRescan = async () => {
    await rescan();
    Alert.alert('Concluído', `${tracks.length} faixas e ${videos.length} vídeos encontrados.`);
  };

  const handleUnhide = (folder: string) => {
    Alert.alert('Mostrar pasta', `Mostrar "${folder}" na biblioteca?`, [
      { text: 'Mostrar', onPress: () => unhideFolder(folder) },
      { text: 'Cancelar', style: 'cancel' },
    ]);
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + webTop + 12, backgroundColor: colors.background, borderBottomColor: colors.border }]}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={24} color={colors.foreground} />
        </TouchableOpacity>
        <Text style={[styles.title, { color: colors.foreground }]}>Definições</Text>
        <View style={{ width: 32 }} />
      </View>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: 8, paddingBottom: 80 + webBottom }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Library */}
        <Section title="BIBLIOTECA">
          <SettingRow
            icon="refresh"
            label="Atualizar biblioteca"
            subtitle={`${tracks.length} faixas · ${videos.length} vídeos`}
            onPress={isScanning ? undefined : handleRescan}
          />
          <SettingRow
            icon="scan"
            label="Formatos suportados"
            subtitle="MP3, FLAC, WAV, AAC, MP4, MKV, AVI, WEBM"
          />
        </Section>

        {/* Hidden Folders */}
        {hiddenFolders.length > 0 && (
          <Section title="PASTAS OCULTAS">
            {hiddenFolders.map((folder) => (
              <SettingRow
                key={folder}
                icon="eye-off"
                label={folder}
                onPress={() => handleUnhide(folder)}
                right={<Text style={{ color: colors.primary, fontSize: 13, fontFamily: 'Inter_500Medium' }}>Mostrar</Text>}
              />
            ))}
          </Section>
        )}

        {/* Playback */}
        <Section title="REPRODUÇÃO">
          <SettingRow
            icon="swap-horizontal"
            label="Crossfade"
            subtitle="Transição suave entre faixas"
            right={<Switch value={false} trackColor={{ true: colors.primary }} disabled />}
          />
          <SettingRow
            icon="musical-notes"
            label="Gapless Playback"
            subtitle="Sem silêncio entre faixas"
            right={<Switch value={true} trackColor={{ true: colors.primary }} disabled />}
          />
          <SettingRow
            icon="headset"
            label="Reprodução em segundo plano"
            subtitle="Ouvir áudio de vídeos em background"
            right={<Switch value={true} trackColor={{ true: colors.primary }} disabled />}
          />
        </Section>

        {/* Network */}
        <Section title="REDE">
          <SettingRow
            icon="wifi"
            label="Streaming SMB/FTP"
            subtitle="Ler ficheiros do PC na mesma rede Wi-Fi"
            onPress={() => Alert.alert('SMB/FTP', 'Funcionalidade disponível em versão futura.')}
          />
        </Section>

        {/* Advanced */}
        <Section title="AVANÇADO">
          <SettingRow
            icon="create-outline"
            label="Editor de Metadados"
            subtitle="Alterar nome, capa e artista"
            onPress={() => Alert.alert('Editor', 'Seleciona uma faixa para editar os metadados.')}
          />
          <SettingRow
            icon="cut-outline"
            label="Cortador de Média"
            subtitle="Cortar MP3 ou MP4"
            onPress={() => Alert.alert('Cortador', 'Seleciona uma faixa ou vídeo para cortar.')}
          />
          <SettingRow
            icon="download-outline"
            label="Exportar Playlists (.m3u)"
            onPress={() => Alert.alert('Exportar', 'Playlists exportadas para /Downloads/MV/')}
          />
        </Section>

        {/* About */}
        <Section title="SOBRE">
          <SettingRow icon="musical-note" label="MV Player" subtitle="Versão 1.0.0" />
          <SettingRow
            icon="star-outline"
            label="Avalia a app"
            onPress={() => Alert.alert('Obrigado!', 'O teu feedback é muito importante.')}
          />
        </Section>
      </ScrollView>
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
    justifyContent: 'space-between',
  },
  title: { fontSize: 18, fontFamily: 'Inter_700Bold' },
  content: { paddingHorizontal: 16 },
  section: { marginTop: 20 },
  sectionLabel: { fontSize: 11, fontFamily: 'Inter_600SemiBold', letterSpacing: 1, marginBottom: 8 },
  sectionCard: { borderRadius: 14, borderWidth: 1, overflow: 'hidden' },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 12,
  },
  rowIcon: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  rowInfo: { flex: 1 },
  rowLabel: { fontSize: 15, fontFamily: 'Inter_500Medium' },
  rowSub: { fontSize: 12, fontFamily: 'Inter_400Regular', marginTop: 2 },
});
