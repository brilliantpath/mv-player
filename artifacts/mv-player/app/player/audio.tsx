import React, { useState, useRef } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, PanResponder, ScrollView, Platform,
} from 'react-native';
import { useColors } from '@/hooks/useColors';
import { usePlayer } from '@/contexts/PlayerContext';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { EqualizerModal } from '@/components/EqualizerModal';
import { SleepTimerModal } from '@/components/SleepTimerModal';
import * as Haptics from 'expo-haptics';

function formatMs(ms: number) {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function getTrackColor(title: string): [string, string] {
  const hue = title.split('').reduce((acc, c) => acc + c.charCodeAt(0), 0) % 360;
  return [`hsl(${hue}, 55%, 18%)`, `hsl(${hue}, 45%, 8%)`];
}

interface ProgressBarProps {
  position: number;
  duration: number;
  onSeek: (ms: number) => void;
}

function ProgressBar({ position, duration, onSeek }: ProgressBarProps) {
  const colors = useColors();
  const widthRef = useRef(0);
  const isSeeking = useRef(false);
  const [displayPos, setDisplayPos] = useState<number | null>(null);

  const currentPos = isSeeking.current ? (displayPos ?? position) : position;
  const progress = duration > 0 ? Math.min(1, currentPos / duration) : 0;

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (e) => {
        isSeeking.current = true;
        const x = Math.max(0, Math.min(e.nativeEvent.locationX, widthRef.current));
        setDisplayPos((x / widthRef.current) * duration);
      },
      onPanResponderMove: (e) => {
        const x = Math.max(0, Math.min(e.nativeEvent.locationX, widthRef.current));
        setDisplayPos((x / widthRef.current) * duration);
      },
      onPanResponderRelease: (e) => {
        const x = Math.max(0, Math.min(e.nativeEvent.locationX, widthRef.current));
        const ms = (x / widthRef.current) * duration;
        onSeek(ms);
        isSeeking.current = false;
        setDisplayPos(null);
      },
    })
  ).current;

  return (
    <View style={styles.progressContainer}>
      <View
        style={[styles.progressTrack, { backgroundColor: 'rgba(255,255,255,0.15)' }]}
        onLayout={(e) => { widthRef.current = e.nativeEvent.layout.width; }}
        {...panResponder.panHandlers}
      >
        <View style={[styles.progressFill, { width: `${progress * 100}%`, backgroundColor: colors.primary }]} />
        <View style={[styles.progressThumb, { left: `${progress * 100}%`, backgroundColor: colors.primary }]} />
      </View>
      <View style={styles.timeRow}>
        <Text style={styles.timeText}>{formatMs(currentPos)}</Text>
        <Text style={styles.timeText}>{formatMs(duration)}</Text>
      </View>
    </View>
  );
}

interface VolumeBarProps {
  value: number;
  onChange: (v: number) => void;
}

function VolumeBar({ value, onChange }: VolumeBarProps) {
  const colors = useColors();
  const widthRef = useRef(0);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (e) => {
        const x = Math.max(0, Math.min(e.nativeEvent.locationX, widthRef.current));
        onChange(x / widthRef.current);
      },
      onPanResponderMove: (e) => {
        const x = Math.max(0, Math.min(e.nativeEvent.locationX, widthRef.current));
        onChange(x / widthRef.current);
      },
    })
  ).current;

  return (
    <View style={styles.volumeRow}>
      <Ionicons name="volume-low" size={18} color="rgba(255,255,255,0.5)" />
      <View
        style={[styles.volumeTrack, { backgroundColor: 'rgba(255,255,255,0.15)' }]}
        onLayout={(e) => { widthRef.current = e.nativeEvent.layout.width; }}
        {...panResponder.panHandlers}
      >
        <View style={[styles.volumeFill, { width: `${value * 100}%`, backgroundColor: colors.primary }]} />
      </View>
      <Ionicons name="volume-high" size={18} color="rgba(255,255,255,0.5)" />
    </View>
  );
}

export default function AudioPlayerScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const {
    currentTrack, isPlaying, position, duration, repeatMode, isShuffle, volume,
    togglePlayPause, seekTo, skipNext, skipPrev, setRepeatMode, setIsShuffle, setVolume,
    toggleFavorite, isFavorite, sleepTimerRemaining,
  } = usePlayer();
  const [showEq, setShowEq] = useState(false);
  const [showSleep, setShowSleep] = useState(false);

  const webTop = Platform.OS === 'web' ? 67 : 0;

  // Navigate back in an effect, never during render
  React.useEffect(() => {
    if (!currentTrack) router.back();
  }, [currentTrack]);

  if (!currentTrack) {
    return <View style={[styles.container, { backgroundColor: '#050505', paddingTop: insets.top }]} />;
  }

  const [color1, color2] = getTrackColor(currentTrack.title);
  const fav = isFavorite(currentTrack.id);

  const handleFav = () => {
    toggleFavorite(currentTrack.id);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const handlePlayPause = () => {
    togglePlayPause();
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  };

  const cycleRepeat = () => {
    const modes: Array<typeof repeatMode> = ['none', 'all', 'one'];
    const next = modes[(modes.indexOf(repeatMode) + 1) % modes.length];
    setRepeatMode(next);
  };

  const repeatIcon = repeatMode === 'one' ? 'repeat-once' : 'repeat';
  const repeatActive = repeatMode !== 'none';

  return (
    <View style={[styles.container, { paddingTop: insets.top + webTop }]}>
      <LinearGradient colors={[color1, color2, '#050505']} style={StyleSheet.absoluteFill} locations={[0, 0.5, 1]} />

      <ScrollView
        style={styles.flex}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Bar */}
        <View style={styles.topBar}>
          <TouchableOpacity onPress={() => router.back()} style={styles.iconBtn}>
            <Ionicons name="chevron-down" size={28} color="#fff" />
          </TouchableOpacity>
          <View style={styles.topCenter}>
            <Text style={styles.topLabel}>A reproduzir</Text>
            {sleepTimerRemaining !== null && (
              <Text style={styles.sleepBadge}>
                <Ionicons name="moon" size={11} /> {Math.floor(sleepTimerRemaining / 60)}:{String(sleepTimerRemaining % 60).padStart(2, '0')}
              </Text>
            )}
          </View>
          <TouchableOpacity onPress={handleFav} style={styles.iconBtn}>
            <Ionicons name={fav ? 'heart' : 'heart-outline'} size={24} color={fav ? colors.primary : '#fff'} />
          </TouchableOpacity>
        </View>

        {/* Album Art */}
        <View style={styles.artContainer}>
          <View style={[styles.artwork, { backgroundColor: color1 }]}>
            <Ionicons name="musical-notes" size={80} color="rgba(255,255,255,0.3)" />
          </View>
        </View>

        {/* Track Info */}
        <View style={styles.trackInfo}>
          <Text style={styles.trackTitle} numberOfLines={2}>{currentTrack.title}</Text>
          <Text style={styles.trackArtist}>{currentTrack.artist}</Text>
          <Text style={styles.trackAlbum}>{currentTrack.album}</Text>
        </View>

        {/* Progress */}
        <ProgressBar position={position} duration={duration} onSeek={seekTo} />

        {/* Controls */}
        <View style={styles.controls}>
          <TouchableOpacity
            onPress={() => setIsShuffle(!isShuffle)}
            style={[styles.controlBtn, isShuffle && styles.activeControl]}
          >
            <Ionicons name="shuffle" size={24} color={isShuffle ? colors.primary : 'rgba(255,255,255,0.6)'} />
          </TouchableOpacity>

          <TouchableOpacity onPress={skipPrev} style={styles.controlBtn}>
            <Ionicons name="play-skip-back" size={30} color="#fff" />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.playBtn, { backgroundColor: colors.primary }]}
            onPress={handlePlayPause}
            activeOpacity={0.8}
          >
            <Ionicons name={isPlaying ? 'pause' : 'play'} size={32} color={colors.primaryForeground} />
          </TouchableOpacity>

          <TouchableOpacity onPress={skipNext} style={styles.controlBtn}>
            <Ionicons name="play-skip-forward" size={30} color="#fff" />
          </TouchableOpacity>

          <TouchableOpacity onPress={cycleRepeat} style={[styles.controlBtn, repeatActive && styles.activeControl]}>
            <MaterialCommunityIcons
              name={repeatIcon}
              size={24}
              color={repeatActive ? colors.primary : 'rgba(255,255,255,0.6)'}
            />
          </TouchableOpacity>
        </View>

        {/* Volume */}
        <VolumeBar value={volume} onChange={setVolume} />

        {/* Action Row */}
        <View style={styles.actionRow}>
          <TouchableOpacity style={styles.actionBtn} onPress={() => setShowEq(true)}>
            <Ionicons name="options" size={22} color="rgba(255,255,255,0.7)" />
            <Text style={styles.actionLabel}>Equalizador</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionBtn} onPress={() => setShowSleep(true)}>
            <Ionicons name="moon-outline" size={22} color="rgba(255,255,255,0.7)" />
            <Text style={styles.actionLabel}>Sleep Timer</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionBtn}>
            <Ionicons name="mic-outline" size={22} color="rgba(255,255,255,0.7)" />
            <Text style={styles.actionLabel}>Letra</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.actionBtn}>
            <Ionicons name="list" size={22} color="rgba(255,255,255,0.7)" />
            <Text style={styles.actionLabel}>Fila</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      <EqualizerModal visible={showEq} onClose={() => setShowEq(false)} />
      <SleepTimerModal visible={showSleep} onClose={() => setShowSleep(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#050505' },
  flex: { flex: 1 },
  content: { paddingHorizontal: 24, gap: 0 },

  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 16 },
  topCenter: { alignItems: 'center' },
  topLabel: { color: 'rgba(255,255,255,0.5)', fontSize: 12, fontFamily: 'Inter_500Medium' },
  sleepBadge: { color: '#00E676', fontSize: 11, fontFamily: 'Inter_500Medium', marginTop: 2 },
  iconBtn: { padding: 8 },

  artContainer: { alignItems: 'center', paddingVertical: 32 },
  artwork: {
    width: 240,
    height: 240,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 12 }, shadowOpacity: 0.5, shadowRadius: 24 },
      android: { elevation: 16 },
      default: { boxShadow: '0 12px 32px rgba(0,0,0,0.55)' },
    }),
  },

  trackInfo: { alignItems: 'center', gap: 4, marginBottom: 28 },
  trackTitle: { fontSize: 22, fontFamily: 'Inter_700Bold', color: '#fff', textAlign: 'center' },
  trackArtist: { fontSize: 16, fontFamily: 'Inter_500Medium', color: 'rgba(255,255,255,0.7)' },
  trackAlbum: { fontSize: 13, fontFamily: 'Inter_400Regular', color: 'rgba(255,255,255,0.4)' },

  progressContainer: { gap: 6, marginBottom: 28 },
  progressTrack: { height: 4, borderRadius: 2, position: 'relative' },
  progressFill: { height: 4, borderRadius: 2 },
  progressThumb: {
    position: 'absolute',
    width: 14, height: 14, borderRadius: 7,
    top: -5, marginLeft: -7,
  },
  timeRow: { flexDirection: 'row', justifyContent: 'space-between' },
  timeText: { color: 'rgba(255,255,255,0.5)', fontSize: 12, fontFamily: 'Inter_400Regular' },

  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 28,
    paddingHorizontal: 8,
  },
  controlBtn: { padding: 8 },
  activeControl: { opacity: 1 },
  playBtn: {
    width: 68, height: 68, borderRadius: 34,
    alignItems: 'center', justifyContent: 'center',
    ...Platform.select({
      ios: { shadowColor: '#00E676', shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.4, shadowRadius: 16 },
      android: { elevation: 8 },
      default: { boxShadow: '0 0 16px rgba(0,230,118,0.4)' },
    }),
  },

  volumeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 32,
  },
  volumeTrack: { flex: 1, height: 4, borderRadius: 2 },
  volumeFill: { height: 4, borderRadius: 2 },

  actionRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingTop: 8,
  },
  actionBtn: { alignItems: 'center', gap: 6, flex: 1 },
  actionLabel: { color: 'rgba(255,255,255,0.5)', fontSize: 11, fontFamily: 'Inter_400Regular' },
});
