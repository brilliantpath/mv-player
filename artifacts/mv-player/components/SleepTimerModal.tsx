import React from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity } from 'react-native';
import { useColors } from '@/hooks/useColors';
import { Ionicons } from '@expo/vector-icons';
import { usePlayer } from '@/contexts/PlayerContext';

const OPTIONS = [5, 10, 15, 20, 30, 45, 60, 90];

interface Props {
  visible: boolean;
  onClose: () => void;
}

function formatSeconds(s: number) {
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${m}:${String(sec).padStart(2, '0')}`;
}

export function SleepTimerModal({ visible, onClose }: Props) {
  const colors = useColors();
  const { sleepTimerMinutes, sleepTimerRemaining, setSleepTimer } = usePlayer();

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="formSheet" onRequestClose={onClose} transparent>
      <View style={styles.overlay}>
        <View style={[styles.sheet, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <Ionicons name="moon" size={22} color={colors.primary} />
            <Text style={[styles.title, { color: colors.foreground }]}>Sleep Timer</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={22} color={colors.mutedForeground} />
            </TouchableOpacity>
          </View>

          {sleepTimerRemaining !== null && (
            <View style={[styles.activeTimer, { backgroundColor: colors.muted, borderColor: colors.primary }]}>
              <Ionicons name="time-outline" size={18} color={colors.primary} />
              <Text style={[styles.activeText, { color: colors.foreground }]}>
                Desliga em {formatSeconds(sleepTimerRemaining)}
              </Text>
              <TouchableOpacity
                onPress={() => { setSleepTimer(null); onClose(); }}
                style={[styles.cancelBtn, { backgroundColor: colors.destructive }]}
              >
                <Text style={[styles.cancelText, { color: colors.destructiveForeground }]}>Cancelar</Text>
              </TouchableOpacity>
            </View>
          )}

          <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>Selecionar duração</Text>

          <View style={styles.grid}>
            {OPTIONS.map((min) => (
              <TouchableOpacity
                key={min}
                style={[
                  styles.option,
                  { backgroundColor: sleepTimerMinutes === min ? colors.primary : colors.muted, borderColor: colors.border },
                ]}
                onPress={() => { setSleepTimer(min); onClose(); }}
                activeOpacity={0.8}
              >
                <Text style={[styles.optionNum, { color: sleepTimerMinutes === min ? colors.primaryForeground : colors.foreground }]}>
                  {min}
                </Text>
                <Text style={[styles.optionUnit, { color: sleepTimerMinutes === min ? colors.primaryForeground : colors.mutedForeground }]}>
                  min
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <TouchableOpacity
            style={[styles.trackEndBtn, { backgroundColor: colors.muted, borderColor: colors.border }]}
            onPress={() => { setSleepTimer(null); onClose(); }}
          >
            <Ionicons name="musical-note" size={18} color={colors.foreground} />
            <Text style={[styles.trackEndText, { color: colors.foreground }]}>Ao terminar esta faixa</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)' },
  sheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderWidth: 1,
    padding: 24,
    gap: 16,
  },
  handle: { width: 40, height: 4, borderRadius: 2, backgroundColor: '#555', alignSelf: 'center', marginBottom: 4 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  title: { flex: 1, fontSize: 18, fontFamily: 'Inter_700Bold' },
  activeTimer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  activeText: { flex: 1, fontSize: 14, fontFamily: 'Inter_500Medium' },
  cancelBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
  cancelText: { fontSize: 13, fontFamily: 'Inter_600SemiBold' },
  subtitle: { fontSize: 13, fontFamily: 'Inter_400Regular' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  option: {
    width: '22%',
    aspectRatio: 1,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionNum: { fontSize: 20, fontFamily: 'Inter_700Bold' },
  optionUnit: { fontSize: 11, fontFamily: 'Inter_400Regular' },
  trackEndBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
  },
  trackEndText: { fontSize: 14, fontFamily: 'Inter_500Medium' },
});
