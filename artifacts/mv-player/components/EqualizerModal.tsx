import React, { useState, useRef } from 'react';
import {
  View, Text, StyleSheet, Modal, TouchableOpacity, PanResponder, ScrollView,
} from 'react-native';
import { useColors } from '@/hooks/useColors';
import { Ionicons } from '@expo/vector-icons';

const BANDS = ['60', '170', '310', '600', '1K', '3K', '6K', '12K', '14K', '16K'];
const PRESETS: Record<string, number[]> = {
  Normal:    [0,  0,  0,  0,  0,  0,  0,  0,  0,  0],
  Pop:       [-1, 2,  4,  4,  1, -1, -1, -1, -1, -1],
  Rock:      [4,  3,  1, -1, -2, 1,  4,  5,  5,  4],
  Jazz:      [0,  0,  0,  2,  3,  3,  2,  0,  1,  2],
  Classical: [0,  0,  0,  0,  0,  0, -4, -4, -4, -5],
  'Bass Boost': [6,  5,  4,  2,  0,  0,  0,  0,  0,  0],
  Acústico:  [3,  3,  2,  0,  1,  1,  2,  3,  3,  3],
};

interface BandSliderProps {
  value: number; // -10 to 10
  onChange: (v: number) => void;
  band: string;
}

function BandSlider({ value, onChange, band }: BandSliderProps) {
  const colors = useColors();
  const heightRef = useRef(0);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (e) => {
        const y = e.nativeEvent.locationY;
        const newVal = 10 - (y / heightRef.current) * 20;
        onChange(Math.max(-10, Math.min(10, newVal)));
      },
      onPanResponderMove: (e) => {
        const y = e.nativeEvent.locationY;
        const newVal = 10 - (y / heightRef.current) * 20;
        onChange(Math.max(-10, Math.min(10, newVal)));
      },
    })
  ).current;

  const fillPercent = ((value + 10) / 20) * 100;
  const isPositive = value >= 0;

  return (
    <View style={styles.bandContainer}>
      <Text style={[styles.bandValue, { color: isPositive ? colors.primary : colors.destructive }]}>
        {value > 0 ? '+' : ''}{value}
      </Text>
      <View
        style={[styles.bandTrack, { backgroundColor: colors.border }]}
        onLayout={(e) => { heightRef.current = e.nativeEvent.layout.height; }}
        {...panResponder.panHandlers}
      >
        <View style={[styles.bandFill, { height: `${fillPercent}%`, backgroundColor: isPositive ? colors.primary : colors.destructive }]} />
        <View style={[styles.bandThumb, { bottom: `${fillPercent}%`, backgroundColor: colors.primary }]} />
        <View style={[styles.centerLine, { backgroundColor: colors.border }]} />
      </View>
      <Text style={[styles.bandLabel, { color: colors.mutedForeground }]}>{band}</Text>
    </View>
  );
}

interface Props {
  visible: boolean;
  onClose: () => void;
}

export function EqualizerModal({ visible, onClose }: Props) {
  const colors = useColors();
  const [bands, setBands] = useState<number[]>(PRESETS.Normal.slice());
  const [preset, setPreset] = useState('Normal');

  const applyPreset = (name: string) => {
    setPreset(name);
    setBands(PRESETS[name].slice());
  };

  const updateBand = (idx: number, val: number) => {
    const rounded = Math.round(val);
    setBands((prev) => { const n = [...prev]; n[idx] = rounded; return n; });
    setPreset('Custom');
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={[styles.modal, { backgroundColor: colors.background }]}>
        <View style={styles.header}>
          <Text style={[styles.headerTitle, { color: colors.foreground }]}>Equalizador</Text>
          <TouchableOpacity onPress={onClose}>
            <Ionicons name="close" size={24} color={colors.foreground} />
          </TouchableOpacity>
        </View>

        {/* Presets */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.presetsRow} contentContainerStyle={styles.presetsContent}>
          {Object.keys(PRESETS).map((name) => (
            <TouchableOpacity
              key={name}
              style={[styles.presetChip, { backgroundColor: preset === name ? colors.primary : colors.card, borderColor: colors.border }]}
              onPress={() => applyPreset(name)}
            >
              <Text style={[styles.presetText, { color: preset === name ? colors.primaryForeground : colors.foreground }]}>
                {name}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* EQ Sliders */}
        <View style={styles.eqContainer}>
          <Text style={[styles.dbLabel, { color: colors.mutedForeground }]}>+10 dB</Text>
          <View style={styles.bands}>
            {BANDS.map((band, i) => (
              <BandSlider key={band} value={bands[i]} onChange={(v) => updateBand(i, v)} band={band} />
            ))}
          </View>
          <Text style={[styles.dbLabel, { color: colors.mutedForeground }]}>-10 dB</Text>
        </View>

        <TouchableOpacity
          style={[styles.applyBtn, { backgroundColor: colors.primary }]}
          onPress={onClose}
        >
          <Text style={[styles.applyText, { color: colors.primaryForeground }]}>Aplicar</Text>
        </TouchableOpacity>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modal: { flex: 1, padding: 20 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  headerTitle: { fontSize: 20, fontFamily: 'Inter_700Bold' },
  presetsRow: { maxHeight: 48, marginBottom: 24 },
  presetsContent: { gap: 8, paddingHorizontal: 0 },
  presetChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1 },
  presetText: { fontSize: 13, fontFamily: 'Inter_500Medium' },
  eqContainer: { flex: 1, justifyContent: 'space-between' },
  dbLabel: { fontSize: 12, fontFamily: 'Inter_400Regular', textAlign: 'right' },
  bands: { flex: 1, flexDirection: 'row', justifyContent: 'space-around', paddingVertical: 8 },
  bandContainer: { alignItems: 'center', flex: 1, gap: 6 },
  bandValue: { fontSize: 10, fontFamily: 'Inter_500Medium' },
  bandTrack: { flex: 1, width: 18, borderRadius: 9, justifyContent: 'flex-end', overflow: 'hidden', position: 'relative' },
  bandFill: { width: '100%', borderRadius: 9 },
  bandThumb: { position: 'absolute', width: 14, height: 14, borderRadius: 7, left: 2 },
  centerLine: { position: 'absolute', height: 1, left: 0, right: 0, top: '50%' },
  bandLabel: { fontSize: 10, fontFamily: 'Inter_400Regular' },
  applyBtn: { padding: 16, borderRadius: 12, alignItems: 'center', marginTop: 20 },
  applyText: { fontSize: 16, fontFamily: 'Inter_600SemiBold' },
});
