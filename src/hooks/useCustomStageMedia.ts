import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CLASSROOM_MUSIC_TRACKS,
  type ClassroomMusicSettings,
  type ClassroomMusicTrack,
  type MusicTrackId,
} from '../data/classroomMusic';
import {
  deleteCustomMusicTrack,
  deleteCustomStageBackground,
  loadActiveStageBackgroundId,
  loadCustomMusicTracks,
  loadCustomStageBackgrounds,
  saveActiveStageBackgroundId,
  saveCustomMusicTrack,
  saveCustomStageBackground,
  type CustomStageBackgroundItem,
} from '../lib/customMediaStore';

interface UseCustomStageMediaParams {
  activeMusicTrackRef: React.MutableRefObject<MusicTrackId>;
  updateMusicSettings: (
    updater: (prev: ClassroomMusicSettings) => ClassroomMusicSettings
  ) => void;
  onDeletedActiveTrack: () => void;
}

/**
 * Loads and manages teacher-uploaded custom classroom MP3/WAV tracks and
 * custom 3D stage background photos stored in IndexedDB, including object URL lifecycle cleanup.
 */
export function useCustomStageMedia({
  activeMusicTrackRef,
  updateMusicSettings,
  onDeletedActiveTrack,
}: UseCustomStageMediaParams) {
  const [customMusicTracks, setCustomMusicTracks] = useState<ClassroomMusicTrack[]>([]);
  const customMusicTracksRef = useRef<ClassroomMusicTrack[]>([]);
  const [customStageBackgrounds, setCustomStageBackgrounds] = useState<
    CustomStageBackgroundItem[]
  >([]);
  const [activeStageBackgroundId, setActiveStageBackgroundId] = useState<string>(() =>
    loadActiveStageBackgroundId()
  );

  // Load persisted teacher-uploaded custom music tracks & 3D stage background photos from IndexedDB
  useEffect(() => {
    let active = true;
    const loadedTrackUrls: string[] = [];
    const loadedBgUrls: string[] = [];

    void (async () => {
      const [tracks, backgrounds] = await Promise.all([
        loadCustomMusicTracks(),
        loadCustomStageBackgrounds(),
      ]);
      if (!active) {
        tracks.forEach((t) => URL.revokeObjectURL(t.objectUrl));
        backgrounds.forEach((b) => URL.revokeObjectURL(b.objectUrl));
        return;
      }
      const mappedTracks: ClassroomMusicTrack[] = tracks.map((t, index) => {
        loadedTrackUrls.push(t.objectUrl);
        return {
          id: t.id,
          number: CLASSROOM_MUSIC_TRACKS.length + index + 1,
          title: t.title,
          shortLabel: t.shortLabel,
          badge: t.badge,
          description: t.description,
          src: t.objectUrl,
          isCustom: true,
          fileSize: t.fileSize,
        };
      });
      backgrounds.forEach((b) => loadedBgUrls.push(b.objectUrl));
      customMusicTracksRef.current = mappedTracks;
      setCustomMusicTracks(mappedTracks);
      setCustomStageBackgrounds(backgrounds);
    })();

    return () => {
      active = false;
      loadedTrackUrls.forEach((url) => URL.revokeObjectURL(url));
      loadedBgUrls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  useEffect(() => {
    customMusicTracksRef.current = customMusicTracks;
  }, [customMusicTracks]);

  const activeCustomBackgroundUrl = useMemo(() => {
    if (activeStageBackgroundId === 'default') return null;
    const found = customStageBackgrounds.find((b) => b.id === activeStageBackgroundId);
    return found ? found.objectUrl : null;
  }, [activeStageBackgroundId, customStageBackgrounds]);

  const handleUploadCustomMusicTrack = useCallback(
    async (file: File, meta: { title: string; badge: string; description: string }) => {
      const saved = await saveCustomMusicTrack(file, meta);
      setCustomMusicTracks((prev) => {
        const mapped: ClassroomMusicTrack = {
          id: saved.id,
          number: CLASSROOM_MUSIC_TRACKS.length + prev.length + 1,
          title: saved.title,
          shortLabel: saved.shortLabel,
          badge: saved.badge,
          description: saved.description,
          src: saved.objectUrl,
          isCustom: true,
          fileSize: saved.fileSize,
        };
        const next = [...prev, mapped];
        customMusicTracksRef.current = next;
        return next;
      });
      updateMusicSettings((prev) => ({
        ...prev,
        trackEnabled: { ...prev.trackEnabled, [saved.id]: true },
      }));
    },
    [updateMusicSettings]
  );

  const handleDeleteCustomMusicTrack = useCallback(
    async (trackId: string) => {
      const target = customMusicTracksRef.current.find((t) => t.id === trackId);
      await deleteCustomMusicTrack(trackId);
      if (target) {
        URL.revokeObjectURL(target.src);
      }
      setCustomMusicTracks((prev) => {
        const next = prev.filter((t) => t.id !== trackId);
        customMusicTracksRef.current = next;
        return next;
      });
      if (activeMusicTrackRef.current === trackId) {
        onDeletedActiveTrack();
      }
      updateMusicSettings((prev) => {
        const nextEnabled = { ...prev.trackEnabled };
        delete nextEnabled[trackId];
        return {
          ...prev,
          defaultTrack: prev.defaultTrack === trackId ? 'instrumen' : prev.defaultTrack,
          trackEnabled: nextEnabled,
        };
      });
    },
    [activeMusicTrackRef, onDeletedActiveTrack, updateMusicSettings]
  );

  const handleSelectStageBackground = useCallback((id: string) => {
    setActiveStageBackgroundId(id);
    saveActiveStageBackgroundId(id);
  }, []);

  const handleUploadCustomStageBackground = useCallback(
    async (file: File, meta: { name: string; description: string }) => {
      const saved = await saveCustomStageBackground(file, meta);
      setCustomStageBackgrounds((prev) => [saved, ...prev]);
      setActiveStageBackgroundId(saved.id);
      saveActiveStageBackgroundId(saved.id);
    },
    []
  );

  const handleDeleteCustomStageBackground = useCallback(
    async (id: string) => {
      await deleteCustomStageBackground(id);
      setCustomStageBackgrounds((prev) => {
        const target = prev.find((b) => b.id === id);
        if (target) {
          URL.revokeObjectURL(target.objectUrl);
        }
        return prev.filter((b) => b.id !== id);
      });
      if (activeStageBackgroundId === id) {
        setActiveStageBackgroundId('default');
        saveActiveStageBackgroundId('default');
      }
    },
    [activeStageBackgroundId]
  );

  return {
    customMusicTracks,
    customMusicTracksRef,
    customStageBackgrounds,
    activeStageBackgroundId,
    activeCustomBackgroundUrl,
    handleUploadCustomMusicTrack,
    handleDeleteCustomMusicTrack,
    handleSelectStageBackground,
    handleUploadCustomStageBackground,
    handleDeleteCustomStageBackground,
  };
}
