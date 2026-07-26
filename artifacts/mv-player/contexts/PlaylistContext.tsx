import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Track } from './MediaLibraryContext';

export interface Playlist {
  id: string;
  name: string;
  trackIds: string[];
  createdAt: number;
  updatedAt: number;
}

interface PlaylistContextType {
  playlists: Playlist[];
  createPlaylist: (name: string) => Playlist;
  deletePlaylist: (id: string) => void;
  renamePlaylist: (id: string, name: string) => void;
  addToPlaylist: (playlistId: string, trackId: string) => void;
  removeFromPlaylist: (playlistId: string, trackId: string) => void;
  getPlaylistTracks: (playlist: Playlist, allTracks: Track[]) => Track[];
}

const PlaylistContext = createContext<PlaylistContextType | null>(null);
const STORAGE_KEY = 'mv_playlists';

export function PlaylistProvider({ children }: { children: React.ReactNode }) {
  const [playlists, setPlaylists] = useState<Playlist[]>([]);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((val) => {
      if (val) setPlaylists(JSON.parse(val));
    });
  }, []);

  const save = (updated: Playlist[]) => {
    setPlaylists(updated);
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  };

  const createPlaylist = (name: string): Playlist => {
    const id = Date.now().toString() + Math.random().toString(36).substr(2, 6);
    const pl: Playlist = { id, name, trackIds: [], createdAt: Date.now(), updatedAt: Date.now() };
    save([...playlists, pl]);
    return pl;
  };

  const deletePlaylist = (id: string) => save(playlists.filter((p) => p.id !== id));

  const renamePlaylist = (id: string, name: string) =>
    save(playlists.map((p) => (p.id === id ? { ...p, name, updatedAt: Date.now() } : p)));

  const addToPlaylist = (playlistId: string, trackId: string) =>
    save(
      playlists.map((p) =>
        p.id === playlistId && !p.trackIds.includes(trackId)
          ? { ...p, trackIds: [...p.trackIds, trackId], updatedAt: Date.now() }
          : p,
      ),
    );

  const removeFromPlaylist = (playlistId: string, trackId: string) =>
    save(
      playlists.map((p) =>
        p.id === playlistId
          ? { ...p, trackIds: p.trackIds.filter((id) => id !== trackId), updatedAt: Date.now() }
          : p,
      ),
    );

  const getPlaylistTracks = (playlist: Playlist, allTracks: Track[]): Track[] => {
    const map = new Map(allTracks.map((t) => [t.id, t]));
    return playlist.trackIds.map((id) => map.get(id)).filter(Boolean) as Track[];
  };

  return (
    <PlaylistContext.Provider
      value={{ playlists, createPlaylist, deletePlaylist, renamePlaylist, addToPlaylist, removeFromPlaylist, getPlaylistTracks }}
    >
      {children}
    </PlaylistContext.Provider>
  );
}

export function usePlaylists() {
  const ctx = useContext(PlaylistContext);
  if (!ctx) throw new Error('usePlaylists must be used within PlaylistProvider');
  return ctx;
}
