import React, { useRef, useState, useCallback, useEffect } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, PanResponder, Platform, StatusBar,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

function formatMs(ms: number) {
  const s = Math.floor(ms / 1000);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  return `${m}:${String(sec).padStart(2, '0')}`;
}

const GREEN = '#00E676';

export default function VideoPlayerScreen() {
  const { uri, title } = useLocalSearchParams<{ uri: string; title: string }>();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [isPlaying, setIsPlaying] = useState(true);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1.0);
  const [brightness, setBrightness] = useState(0.8);
  const [showControls, setShowControls] = useState(true);
  const [gestureIndicator, setGestureIndicator] = useState<{ label: string; icon: keyof typeof Ionicons.glyphMap } | null>(null);

  const soundRef = useRef<any>(null);
  const controlsTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const widthRef = useRef(0);
  const heightRef = useRef(0);

  const progress = duration > 0 ? position / duration : 0;

  // Load expo-av on native only
  useEffect(() => {
    if (Platform.OS === 'web' || !uri) return;
    let sound: any = null;
    (async () => {
      try {
        const { Audio } = await import('expo-av');
        await Audio.setAudioModeAsync({ playsInSilentModeIOS: true, staysActiveInBackground: true, allowsRecordingIOS: false });
      } catch {}
    })();

    return () => {
      sound?.unloadAsync().catch(() => {});
    };
  }, [uri]);

  // Poll position
  useEffect(() => {
    if (!soundRef.current) return;
    const id = setInterval(async () => {
      try {
        const status = await soundRef.current?.getStatusAsync?.();
        if (status?.isLoaded) {
          setPosition(status.positionMillis ?? 0);
          setDuration(status.durationMillis ?? 0);
          setIsPlaying(status.isPlaying ?? false);
        }
      } catch {}
    }, 500);
    return () => clearInterval(id);
  }, [soundRef.current]);

  const showControlsTemporarily = useCallback(() => {
    setShowControls(true);
    if (controlsTimer.current) clearTimeout(controlsTimer.current);
    controlsTimer.current = setTimeout(() => setShowControls(false), 3000);
  }, []);

  const startX = useRef(0);
  const startY = useRef(0);
  const startVal = useRef(0);
  const gestureType = useRef<'brightness' | 'volume' | 'seek' | null>(null);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, gs) => Math.abs(gs.dx) > 5 || Math.abs(gs.dy) > 5,
      onPanResponderGrant: (e) => {
        showControlsTemporarily();
        startX.current = e.nativeEvent.locationX;
        startY.current = e.nativeEvent.locationY;
        const zone = startX.current / (widthRef.current || 1);
        if (zone < 0.33) {
          gestureType.current = 'brightness';
          startVal.current = brightness;
        } else if (zone > 0.67) {
          gestureType.current = 'volume';
          startVal.current = volume;
        } else {
          gestureType.current = 'seek';
          startVal.current = position;
        }
      },
      onPanResponderMove: (_, gs) => {
        if (gestureType.current === 'brightness') {
          const newB = Math.max(0.05, Math.min(1, startVal.current - gs.dy / (heightRef.current || 1)));
          setBrightness(newB);
          if (Platform.OS !== 'web') {
            import('expo-brightness').then(m => m.setBrightnessAsync(newB)).catch(() => {});
          }
          setGestureIndicator({ label: `${Math.round(newB * 100)}%`, icon: newB > 0.5 ? 'sunny' : 'moon' });
        } else if (gestureType.current === 'volume') {
          const newV = Math.max(0, Math.min(1, startVal.current - gs.dy / (heightRef.current || 1)));
          setVolume(newV);
          soundRef.current?.setVolumeAsync?.(newV).catch(() => {});
          setGestureIndicator({ label: `${Math.round(newV * 100)}%`, icon: newV > 0.5 ? 'volume-high' : newV > 0 ? 'volume-low' : 'volume-mute' });
        } else if (gestureType.current === 'seek') {
          const seekDelta = (gs.dx / (widthRef.current || 1)) * duration;
          const newPos = Math.max(0, Math.min(duration, startVal.current + seekDelta));
          setPosition(newPos);
          const delta = Math.round(seekDelta / 1000);
          setGestureIndicator({ label: `${delta >= 0 ? '+' : ''}${delta}s`, icon: delta >= 0 ? 'play-forward' : 'play-back' });
        }
      },
      onPanResponderRelease: () => {
        if (gestureType.current === 'seek') {
          soundRef.current?.setPositionAsync?.(position).catch(() => {});
        }
        setTimeout(() => setGestureIndicator(null), 800);
        gestureType.current = null;
      },
    })
  ).current;

  // Web fallback
  if (Platform.OS === 'web' || !uri) {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={24} color="#fff" />
        </TouchableOpacity>
        <View style={styles.webFallback}>
          <Ionicons name="videocam-off" size={48} color="rgba(255,255,255,0.3)" />
          <Text style={styles.webText}>Reprodução de vídeo não disponível no browser</Text>
          <Text style={styles.webSubText}>{title}</Text>
        </View>
      </View>
    );
  }

  return (
    <View
      style={styles.container}
      onLayout={(e) => {
        widthRef.current = e.nativeEvent.layout.width;
        heightRef.current = e.nativeEvent.layout.height;
      }}
    >
      <StatusBar hidden />

      {/* Native Video via lazy import */}
      <NativeVideo uri={uri} volume={volume} soundRef={soundRef} />

      {/* Gesture layer */}
      <View style={[StyleSheet.absoluteFill, { zIndex: 5 }]} {...panResponder.panHandlers} />

      {/* Tap to toggle controls */}
      <TouchableOpacity
        style={[StyleSheet.absoluteFill, { zIndex: 6 }]}
        onPress={showControlsTemporarily}
        activeOpacity={1}
      />

      {/* Gesture Indicator */}
      {gestureIndicator && (
        <View style={[styles.gestureIndicator, { zIndex: 10 }]}>
          <Ionicons name={gestureIndicator.icon} size={24} color="#fff" />
          <Text style={styles.gestureText}>{gestureIndicator.label}</Text>
        </View>
      )}

      {/* Controls overlay */}
      {showControls && (
        <View style={[styles.overlay, StyleSheet.absoluteFill, { zIndex: 8 }]}>
          <View style={[styles.topBar, { paddingTop: insets.top + 12 }]}>
            <TouchableOpacity onPress={() => router.back()} style={styles.iconBtn}>
              <Ionicons name="chevron-back" size={26} color="#fff" />
            </TouchableOpacity>
            <Text style={styles.titleText} numberOfLines={1}>{title}</Text>
            <View style={styles.iconBtn} />
          </View>

          <View style={styles.centerControls}>
            <TouchableOpacity onPress={() => { const p = Math.max(0, position - 10000); setPosition(p); soundRef.current?.setPositionAsync?.(p); }}>
              <Ionicons name="play-back" size={32} color="#fff" />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.playBtn}
              onPress={async () => {
                if (isPlaying) {
                  await soundRef.current?.pauseAsync?.();
                  setIsPlaying(false);
                } else {
                  await soundRef.current?.playAsync?.();
                  setIsPlaying(true);
                }
              }}
            >
              <Ionicons name={isPlaying ? 'pause' : 'play'} size={36} color="#fff" />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => { const p = Math.min(duration, position + 10000); setPosition(p); soundRef.current?.setPositionAsync?.(p); }}>
              <Ionicons name="play-forward" size={32} color="#fff" />
            </TouchableOpacity>
          </View>

          <View style={[styles.bottomBar, { paddingBottom: insets.bottom + 16 }]}>
            <Text style={styles.timeSmall}>{formatMs(position)}</Text>
            <View style={styles.seekTrack}>
              <View style={[styles.seekFill, { width: `${progress * 100}%`, backgroundColor: GREEN }]} />
            </View>
            <Text style={styles.timeSmall}>{formatMs(duration)}</Text>
          </View>
        </View>
      )}
    </View>
  );
}

// Lazy-loaded native video to avoid web crash
function NativeVideo({ uri, volume, soundRef }: { uri: string; volume: number; soundRef: React.MutableRefObject<any> }) {
  const [VideoComp, setVideoComp] = useState<any>(null);

  useEffect(() => {
    if (Platform.OS === 'web') return;
    import('expo-av').then(({ Video, ResizeMode }) => {
      setVideoComp(() => ({ ref, ...props }: any) => (
        <Video
          ref={ref}
          style={StyleSheet.absoluteFill}
          resizeMode={ResizeMode.CONTAIN}
          shouldPlay
          {...props}
        />
      ));
    }).catch(() => {});
  }, []);

  if (!VideoComp) return null;
  return (
    <VideoComp
      ref={soundRef}
      source={{ uri }}
      volume={volume}
    />
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  backBtn: { position: 'absolute', top: 12, left: 12, zIndex: 20, padding: 8 },
  webFallback: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 32 },
  webText: { color: 'rgba(255,255,255,0.6)', fontSize: 16, textAlign: 'center', fontFamily: 'Inter_400Regular' },
  webSubText: { color: 'rgba(255,255,255,0.4)', fontSize: 13, textAlign: 'center', fontFamily: 'Inter_400Regular' },
  overlay: { backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'space-between' },
  topBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, gap: 12 },
  iconBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  titleText: { flex: 1, color: '#fff', fontSize: 16, fontFamily: 'Inter_600SemiBold', textAlign: 'center' },
  centerControls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 48 },
  playBtn: { width: 72, height: 72, borderRadius: 36, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  bottomBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, gap: 10 },
  seekTrack: { flex: 1, height: 4, backgroundColor: 'rgba(255,255,255,0.3)', borderRadius: 2 },
  seekFill: { height: 4, borderRadius: 2 },
  timeSmall: { color: '#fff', fontSize: 12, fontFamily: 'Inter_400Regular', minWidth: 40 },
  gestureIndicator: {
    position: 'absolute', top: '40%', alignSelf: 'center',
    backgroundColor: 'rgba(0,0,0,0.7)', borderRadius: 12, padding: 16,
    alignItems: 'center', gap: 6, width: 90,
  },
  gestureText: { color: '#fff', fontSize: 14, fontFamily: 'Inter_600SemiBold' },
});
