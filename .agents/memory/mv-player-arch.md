---
name: MV Player architecture
description: Key decisions, quirks, and package requirements for the MV Player Expo app
---

## Theme
- `useColors` always returns `colors.dark` (AMOLED black + #00E676 green). Never uses useColorScheme().
- Do NOT add light-mode switching — it breaks the AMOLED design intent.

## Package versions (Expo SDK 54)
- `expo-av`: `^16.0.8` (NOT 15.x — 15.x causes Metro ENOENT watcher crash)
- `expo-media-library`: `^18.2.1`
- `expo-brightness`: `^14.0.8`
- Metro config has `blockList: [/expo-av_tmp_\d+/]` to suppress ENOENT watcher crash.

## Web platform guard
- `MediaLibraryContext.scanMedia` sets `hasPermission = true` and empty arrays on web (device media API unavailable).
- `PlayerContext.loadAndPlay` stubs playback on web (sets track info, skips expo-av).
- `video-player.tsx` renders a text fallback on web.

**Why:** expo-media-library and expo-av both crash or return nothing on web. Returning `hasPermission = false` blocked the entire UI with a permission screen.

## Tab layout
- Uses plain `expo-router Tabs` component — not `NativeTabs`/`expo-router/unstable-native-tabs` or `expo-glass-effect`.
- `isLiquidGlassAvailable` API was removed; the simpler Tabs approach is more reliable.

**Why:** The unstable-native-tabs APIs caused silent failures on web.

## Shadow styles (cross-platform)
- Use `Platform.select({ ios: {shadowColor...}, android: {elevation}, default: {boxShadow} })` spread into styles.
- Never use bare `shadowColor/shadowOffset/shadowOpacity/shadowRadius` at top level — they warn on web (RN 0.74+).

## Audio player screen
- `router.back()` must NOT be called during render when `!currentTrack`.
- Use `useEffect(() => { if (!currentTrack) router.back(); }, [currentTrack])` and return an empty View as placeholder.

**Why:** Calling router navigation inside render triggers "Cannot update a component while rendering a different component" error.

## `props.pointerEvents` warning
- This is a dev-only warning from `react-native-reanimated`'s internal `Animated.View`. Not from app code. Ignore.

## File structure
- `artifacts/mv-player/` — Expo app root
- `contexts/` — MediaLibraryContext, PlayerContext, PlaylistContext
- `components/` — TrackItem, VideoCard, PlaylistCard, AudioPlayerBar, EmptyState, EqualizerModal, SleepTimerModal, ErrorFallback
- `app/(tabs)/` — index (dashboard), music, video, playlists + _layout
- `app/player/` — audio screen + _layout
- `app/` — video-player, search, settings, _layout
