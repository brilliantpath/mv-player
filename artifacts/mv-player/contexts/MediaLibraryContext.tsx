import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface Track {
  id: string;
  title: string;
  artist: string;
  album: string;
  genre: string;
  duration: number; // ms
  uri: string;
  filename: string;
  size: number;
  modificationTime: number;
  albumArtist?: string;
}

export interface VideoItem {
  id: string;
  title: string;
  duration: number; // ms
  uri: string;
  filename: string;
  size: number;
  modificationTime: number;
  folder: string;
  width?: number;
  height?: number;
}

export interface Album {
  id: string;
  title: string;
  artist: string;
  tracks: Track[];
  trackCount: number;
}

export interface Artist {
  id: string;
  name: string;
  albums: string[];
  tracks: Track[];
}

interface VideoFolder {
  name: string;
  videos: VideoItem[];
}

interface MediaLibraryContextType {
  tracks: Track[];
  videos: VideoItem[];
  albums: Album[];
  artists: Artist[];
  genres: string[];
  isScanning: boolean;
  hasPermission: boolean | null;
  hiddenFolders: string[];
  recentlyAdded: Track[];
  videoFolders: VideoFolder[];
  requestPermission: () => Promise<void>;
  hideFolder: (folder: string) => Promise<void>;
  unhideFolder: (folder: string) => Promise<void>;
  rescan: () => Promise<void>;
}

const MediaLibraryContext = createContext<MediaLibraryContextType | null>(null);

const HIDDEN_FOLDERS_KEY = 'mv_hidden_folders';

function buildLibraryData(tracks: Track[]): { albums: Album[]; artists: Artist[]; genres: string[] } {
  const albumMap = new Map<string, Album>();
  const artistMap = new Map<string, Artist>();
  const genreSet = new Set<string>();

  tracks.forEach((track) => {
    // Albums
    const albumKey = `${track.album}|||${track.albumArtist || track.artist}`;
    if (!albumMap.has(albumKey)) {
      albumMap.set(albumKey, {
        id: albumKey,
        title: track.album || 'Unknown Album',
        artist: track.albumArtist || track.artist || 'Unknown Artist',
        tracks: [],
        trackCount: 0,
      });
    }
    const alb = albumMap.get(albumKey)!;
    alb.tracks.push(track);
    alb.trackCount++;

    // Artists
    const artistName = track.artist || 'Unknown Artist';
    if (!artistMap.has(artistName)) {
      artistMap.set(artistName, { id: artistName, name: artistName, albums: [], tracks: [] });
    }
    const art = artistMap.get(artistName)!;
    art.tracks.push(track);
    if (track.album && !art.albums.includes(track.album)) {
      art.albums.push(track.album);
    }

    // Genres
    if (track.genre) genreSet.add(track.genre);
  });

  return {
    albums: Array.from(albumMap.values()),
    artists: Array.from(artistMap.values()),
    genres: Array.from(genreSet),
  };
}

export function MediaLibraryProvider({ children }: { children: React.ReactNode }) {
  const [tracks, setTracks] = useState<Track[]>([]);
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [albums, setAlbums] = useState<Album[]>([]);
  const [artists, setArtists] = useState<Artist[]>([]);
  const [genres, setGenres] = useState<string[]>([]);
  const [isScanning, setIsScanning] = useState(false);
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [hiddenFolders, setHiddenFolders] = useState<string[]>([]);

  const scanMedia = useCallback(async (hidden: string[]) => {
    if (Platform.OS === 'web') {
      // Web can't access device media — treat as granted with empty library
      setHasPermission(true);
      setTracks([]);
      setVideos([]);
      setAlbums([]);
      setArtists([]);
      setGenres([]);
      return;
    }
    try {
      const MediaLibrary = await import('expo-media-library');
      const { status } = await MediaLibrary.requestPermissionsAsync();
      const granted = status === 'granted';
      setHasPermission(granted);
      if (!granted) return;

      setIsScanning(true);

      // Scan audio
      let audioAssets: any[] = [];
      let audioCursor: string | undefined;
      do {
        const result = await MediaLibrary.getAssetsAsync({
          mediaType: MediaLibrary.MediaType.audio,
          first: 300,
          after: audioCursor,
        });
        audioAssets = audioAssets.concat(result.assets);
        audioCursor = result.hasNextPage ? result.endCursor : undefined;
      } while (audioCursor);

      // Scan video
      let videoAssets: any[] = [];
      let videoCursor: string | undefined;
      do {
        const result = await MediaLibrary.getAssetsAsync({
          mediaType: MediaLibrary.MediaType.video,
          first: 300,
          after: videoCursor,
        });
        videoAssets = videoAssets.concat(result.assets);
        videoCursor = result.hasNextPage ? result.endCursor : undefined;
      } while (videoCursor);

      // Convert audio to tracks
      const allTracks: Track[] = audioAssets
        .filter((a) => {
          if (!hidden.length) return true;
          const uri = a.uri || '';
          return !hidden.some((h) => uri.includes(h));
        })
        .map((a) => ({
          id: a.id,
          title: a.filename ? a.filename.replace(/\.[^/.]+$/, '') : 'Unknown',
          artist: a.artist || 'Unknown Artist',
          album: a.album || 'Unknown Album',
          genre: a.genre || '',
          duration: (a.duration || 0) * 1000,
          uri: a.uri,
          filename: a.filename || '',
          size: a.fileSize || 0,
          modificationTime: a.modificationTime || 0,
          albumArtist: a.albumArtist,
        }));

      setTracks(allTracks);
      const lib = buildLibraryData(allTracks);
      setAlbums(lib.albums);
      setArtists(lib.artists);
      setGenres(lib.genres);

      // Convert video assets
      const allVideos: VideoItem[] = videoAssets.map((a) => {
        const parts = (a.uri || '').split('/');
        const folder = parts.length > 1 ? parts[parts.length - 2] : 'Unknown';
        return {
          id: a.id,
          title: a.filename ? a.filename.replace(/\.[^/.]+$/, '') : 'Unknown',
          duration: (a.duration || 0) * 1000,
          uri: a.uri,
          filename: a.filename || '',
          size: a.fileSize || 0,
          modificationTime: a.modificationTime || 0,
          folder,
          width: a.width,
          height: a.height,
        };
      });
      setVideos(allVideos);
    } catch (e) {
      console.error('Media scan error:', e);
    } finally {
      setIsScanning(false);
    }
  }, []);

  useEffect(() => {
    AsyncStorage.getItem(HIDDEN_FOLDERS_KEY).then((val) => {
      const hidden: string[] = val ? JSON.parse(val) : [];
      setHiddenFolders(hidden);
      scanMedia(hidden);
    });
  }, []);

  const requestPermission = async () => {
    await scanMedia(hiddenFolders);
  };

  const hideFolder = async (folder: string) => {
    const updated = [...hiddenFolders, folder];
    setHiddenFolders(updated);
    await AsyncStorage.setItem(HIDDEN_FOLDERS_KEY, JSON.stringify(updated));
    const filtered = tracks.filter((t) => !t.uri.includes(folder));
    setTracks(filtered);
    const lib = buildLibraryData(filtered);
    setAlbums(lib.albums);
    setArtists(lib.artists);
    setGenres(lib.genres);
  };

  const unhideFolder = async (folder: string) => {
    const updated = hiddenFolders.filter((f) => f !== folder);
    setHiddenFolders(updated);
    await AsyncStorage.setItem(HIDDEN_FOLDERS_KEY, JSON.stringify(updated));
    await scanMedia(updated);
  };

  const rescan = async () => {
    await scanMedia(hiddenFolders);
  };

  const recentlyAdded = [...tracks]
    .sort((a, b) => b.modificationTime - a.modificationTime)
    .slice(0, 20);

  const videoFolders: VideoFolder[] = (() => {
    const map = new Map<string, VideoItem[]>();
    videos.forEach((v) => {
      if (!map.has(v.folder)) map.set(v.folder, []);
      map.get(v.folder)!.push(v);
    });
    return Array.from(map.entries()).map(([name, vids]) => ({ name, videos: vids }));
  })();

  return (
    <MediaLibraryContext.Provider
      value={{
        tracks, videos, albums, artists, genres,
        isScanning, hasPermission, hiddenFolders,
        recentlyAdded, videoFolders,
        requestPermission, hideFolder, unhideFolder, rescan,
      }}
    >
      {children}
    </MediaLibraryContext.Provider>
  );
}

export function useMediaLibrary() {
  const ctx = useContext(MediaLibraryContext);
  if (!ctx) throw new Error('useMediaLibrary must be used within MediaLibraryProvider');
  return ctx;
}
