import React, { createContext, useContext, useState, useRef, useCallback, useEffect } from 'react';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Track } from './MediaLibraryContext';

export type RepeatMode = 'none' | 'all' | 'one';

interface PlayerContextType {
  currentTrack: Track | null;
  queue: Track[];
  queueIndex: number;
  isPlaying: boolean;
  position: number;
  duration: number;
  repeatMode: RepeatMode;
  isShuffle: boolean;
  volume: number;
  sleepTimerMinutes: number | null;
  sleepTimerRemaining: number | null;
  recentlyPlayed: Track[];
  playCounts: Record<string, number>;
  favorites: string[];
  playTrack: (track: Track, newQueue?: Track[]) => Promise<void>;
  pause: () => Promise<void>;
  resume: () => Promise<void>;
  togglePlayPause: () => Promise<void>;
  seekTo: (ms: number) => Promise<void>;
  skipNext: () => Promise<void>;
  skipPrev: () => Promise<void>;
  setRepeatMode: (mode: RepeatMode) => void;
  setIsShuffle: (v: boolean) => void;
  setVolume: (v: number) => Promise<void>;
  setSleepTimer: (minutes: number | null) => void;
  toggleFavorite: (trackId: string) => void;
  isFavorite: (trackId: string) => boolean;
}

const PlayerContext = createContext<PlayerContextType | null>(null);

export function PlayerProvider({ children }: { children: React.ReactNode }) {
  const [currentTrack, setCurrentTrack] = useState<Track | null>(null);
  const [queue, setQueue] = useState<Track[]>([]);
  const [queueIndex, setQueueIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(0);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>('none');
  const [isShuffle, setIsShuffle] = useState(false);
  const [volume, setVolumeState] = useState(1.0);
  const [sleepTimerMinutes, setSleepTimerMinutes] = useState<number | null>(null);
  const [sleepTimerRemaining, setSleepTimerRemaining] = useState<number | null>(null);
  const [recentlyPlayed, setRecentlyPlayed] = useState<Track[]>([]);
  const [playCounts, setPlayCounts] = useState<Record<string, number>>({});
  const [favorites, setFavorites] = useState<string[]>([]);

  const soundRef = useRef<any>(null);
  const sleepIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const pollIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  // Store mutable refs to avoid stale closures
  const queueRef = useRef<Track[]>([]);
  const queueIndexRef = useRef(0);
  const repeatRef = useRef<RepeatMode>('none');
  const shuffleRef = useRef(false);

  useEffect(() => { queueRef.current = queue; }, [queue]);
  useEffect(() => { queueIndexRef.current = queueIndex; }, [queueIndex]);
  useEffect(() => { repeatRef.current = repeatMode; }, [repeatMode]);
  useEffect(() => { shuffleRef.current = isShuffle; }, [isShuffle]);

  useEffect(() => {
    Promise.all([
      AsyncStorage.getItem('mv_recently_played'),
      AsyncStorage.getItem('mv_play_counts'),
      AsyncStorage.getItem('mv_favorites'),
    ]).then(([rp, pc, fav]) => {
      if (rp) setRecentlyPlayed(JSON.parse(rp));
      if (pc) setPlayCounts(JSON.parse(pc));
      if (fav) setFavorites(JSON.parse(fav));
    });

    return () => {
      soundRef.current?.unloadAsync().catch(() => {});
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
      if (sleepIntervalRef.current) clearInterval(sleepIntervalRef.current);
    };
  }, []);

  const startPolling = useCallback(() => {
    if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
    pollIntervalRef.current = setInterval(async () => {
      if (!soundRef.current) return;
      try {
        const status = await soundRef.current.getStatusAsync();
        if (!status.isLoaded) return;
        setPosition(status.positionMillis ?? 0);
        setDuration(status.durationMillis ?? 0);
        if (status.didJustFinish) {
          handleTrackEnd();
        }
      } catch {}
    }, 500);
  }, []);

  const handleTrackEnd = useCallback(async () => {
    const q = queueRef.current;
    const idx = queueIndexRef.current;
    if (repeatRef.current === 'one') {
      await soundRef.current?.setPositionAsync(0);
      await soundRef.current?.playAsync();
      return;
    }
    const nextIdx = shuffleRef.current
      ? Math.floor(Math.random() * q.length)
      : idx + 1;
    if (nextIdx < q.length) {
      await loadAndPlay(q[nextIdx], nextIdx);
    } else if (repeatRef.current === 'all' && q.length > 0) {
      await loadAndPlay(q[0], 0);
    } else {
      setIsPlaying(false);
    }
  }, []);

  const loadAndPlay = useCallback(async (track: Track, idx: number) => {
    try {
      if (Platform.OS !== 'web') {
        const { Audio } = await import('expo-av');
        await Audio.setAudioModeAsync({
          allowsRecordingIOS: false,
          staysActiveInBackground: true,
          playsInSilentModeIOS: true,
          shouldDuckAndroid: true,
        });
      }

      soundRef.current?.unloadAsync().catch(() => {});

      if (Platform.OS === 'web') {
        // Web stub — show track info but skip playback
        setCurrentTrack(track);
        setQueueIndex(idx);
        setIsPlaying(false);
        return;
      }

      const { Audio } = await import('expo-av');
      const { sound } = await Audio.Sound.createAsync({ uri: track.uri }, { shouldPlay: true, volume });
      soundRef.current = sound;

      setCurrentTrack(track);
      setQueueIndex(idx);
      setIsPlaying(true);
      setPosition(0);

      updateRecentlyPlayed(track);
      updatePlayCounts(track.id);
      startPolling();
    } catch (e) {
      console.error('loadAndPlay error:', e);
    }
  }, [volume, startPolling]);

  const updateRecentlyPlayed = (track: Track) => {
    setRecentlyPlayed((prev) => {
      const filtered = prev.filter((t) => t.id !== track.id);
      const updated = [track, ...filtered].slice(0, 50);
      AsyncStorage.setItem('mv_recently_played', JSON.stringify(updated));
      return updated;
    });
  };

  const updatePlayCounts = (trackId: string) => {
    setPlayCounts((prev) => {
      const updated = { ...prev, [trackId]: (prev[trackId] ?? 0) + 1 };
      AsyncStorage.setItem('mv_play_counts', JSON.stringify(updated));
      return updated;
    });
  };

  const playTrack = useCallback(async (track: Track, newQueue?: Track[]) => {
    const q = newQueue ?? [track];
    const idx = q.findIndex((t) => t.id === track.id);
    const safeIdx = idx >= 0 ? idx : 0;
    setQueue(q);
    queueRef.current = q;
    await loadAndPlay(track, safeIdx);
  }, [loadAndPlay]);

  const pause = useCallback(async () => {
    await soundRef.current?.pauseAsync();
    setIsPlaying(false);
  }, []);

  const resume = useCallback(async () => {
    await soundRef.current?.playAsync();
    setIsPlaying(true);
  }, []);

  const togglePlayPause = useCallback(async () => {
    if (isPlaying) await pause(); else await resume();
  }, [isPlaying, pause, resume]);

  const seekTo = useCallback(async (ms: number) => {
    await soundRef.current?.setPositionAsync(ms);
    setPosition(ms);
  }, []);

  const skipNext = useCallback(async () => {
    const q = queueRef.current;
    const idx = queueIndexRef.current;
    const nextIdx = shuffleRef.current ? Math.floor(Math.random() * q.length) : idx + 1;
    if (nextIdx < q.length) await loadAndPlay(q[nextIdx], nextIdx);
    else if (repeatRef.current === 'all' && q.length > 0) await loadAndPlay(q[0], 0);
  }, [loadAndPlay]);

  const skipPrev = useCallback(async () => {
    if (position > 3000) {
      await seekTo(0);
    } else {
      const idx = queueIndexRef.current - 1;
      if (idx >= 0) await loadAndPlay(queueRef.current[idx], idx);
    }
  }, [position, seekTo, loadAndPlay]);

  const setVolume = useCallback(async (v: number) => {
    setVolumeState(v);
    await soundRef.current?.setVolumeAsync(v);
  }, []);

  const setSleepTimer = useCallback((minutes: number | null) => {
    setSleepTimerMinutes(minutes);
    if (sleepIntervalRef.current) clearInterval(sleepIntervalRef.current);
    if (minutes === null) { setSleepTimerRemaining(null); return; }
    let remaining = minutes * 60;
    setSleepTimerRemaining(remaining);
    sleepIntervalRef.current = setInterval(async () => {
      remaining -= 1;
      setSleepTimerRemaining(remaining);
      if (remaining <= 0) {
        clearInterval(sleepIntervalRef.current!);
        await soundRef.current?.pauseAsync();
        setIsPlaying(false);
        setSleepTimerMinutes(null);
        setSleepTimerRemaining(null);
      }
    }, 1000);
  }, []);

  const toggleFavorite = useCallback((trackId: string) => {
    setFavorites((prev) => {
      const updated = prev.includes(trackId) ? prev.filter((id) => id !== trackId) : [...prev, trackId];
      AsyncStorage.setItem('mv_favorites', JSON.stringify(updated));
      return updated;
    });
  }, []);

  const isFavorite = useCallback((trackId: string) => favorites.includes(trackId), [favorites]);

  return (
    <PlayerContext.Provider value={{
      currentTrack, queue, queueIndex, isPlaying, position, duration,
      repeatMode, isShuffle, volume,
      sleepTimerMinutes, sleepTimerRemaining,
      recentlyPlayed, playCounts, favorites,
      playTrack, pause, resume, togglePlayPause,
      seekTo, skipNext, skipPrev,
      setRepeatMode, setIsShuffle, setVolume, setSleepTimer,
      toggleFavorite, isFavorite,
    }}>
      {children}
    </PlayerContext.Provider>
  );
}

export function usePlayer() {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error('usePlayer must be used within PlayerProvider');
  return ctx;
}
