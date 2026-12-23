export type BuiltInMusicTrackId =
  | 'instrumen'
  | 'vokal_anak'
  | 'vokal_dewasa'
  | 'morindo'
  | 'gigile';

export type MusicTrackId = BuiltInMusicTrackId | (string & {});

export interface ClassroomMusicTrack {
  id: MusicTrackId;
  number: number;
  title: string;
  shortLabel: string;
  badge: string;
  description: string;
  src: string;
  isCustom?: boolean;
  fileSize?: number;
}

export interface ClassroomMusicSettings {
  defaultTrack: MusicTrackId;
  /** Master volume between 0.1 and 1.0 */
  volume: number;
  /** When true, JOE/JORA shows the centered poster song picker and asks which song to play */
  askBeforePlaying: boolean;
  /** Repeat track continuously */
  loop: boolean;
  /** Tracks enabled in robot voice choice menu (at least one always enabled) */
  trackEnabled: Record<string, boolean>;
}

export const CLASSROOM_MUSIC_TRACKS: ClassroomMusicTrack[] = [
  {
    id: 'instrumen',
    number: 1,
    title: 'Bvuoyo Lripu — Versi Instrumen',
    shortLabel: 'Bvuoyo Lripu (Instrumen)',
    badge: 'Instrumen',
    description:
      'Alunan musik instrumental tradisional daerah Kabupaten Buol tanpa vokal, ideal mengiringi suasana kelas dan joget robot.',
    src: '/assets/aistudio/Bvuoyo_Lripu_4f814148.mp3',
  },
  {
    id: 'vokal_anak',
    number: 2,
    title: 'Bvuoyo Lripu — Versi Vokal Anak',
    shortLabel: 'Bvuoyo Lripu (Vokal Anak)',
    badge: 'Vokal Anak',
    description:
      'Nyanyian ceria dengan vokal anak-anak untuk membangkitkan semangat dan keceriaan siswa SMPN 2 BIAU.',
    src: '/assets/aistudio/Bvuoyo_Lripu_Vocal_anak-anak_c7d7ae02.mp3',
  },
  {
    id: 'vokal_dewasa',
    number: 3,
    title: 'Bvuoyo Lripu — Versi Vokal Dewasa',
    shortLabel: 'Bvuoyo Lripu (Vokal Dewasa)',
    badge: 'Vokal Dewasa',
    description:
      'Lantunan vokal dewasa yang merdu dan berwibawa untuk mengapresiasi kekayaan budaya daerah Kabupaten Buol.',
    src: '/assets/aistudio/Bvuoyo_Lripu_Versi_3_b8243417.mp3',
  },
  {
    id: 'morindo',
    number: 4,
    title: 'Morindo — Lagu Daerah Buol',
    shortLabel: 'Morindo',
    badge: 'Lagu Daerah',
    description:
      'Alunan merdu lagu daerah Kabupaten Buol "Morindo" dengan iringan gitar akustik yang hangat dan sarat rasa cinta tanah kelahiran.',
    src: '/assets/aistudio/Morindo_6e259c49.mp3',
  },
  {
    id: 'gigile',
    number: 5,
    title: 'Gigile — Lagu Daerah Buol',
    shortLabel: 'Gigile',
    badge: 'Lagu Daerah',
    description:
      'Lagu daerah Kabupaten Buol "Gigile" dengan petikan gitar akustik yang hangat, ritme perkusi ceria, dan alunan vokal merdu.',
    src: '/assets/aistudio/Gigile_4c1ba1e7.mp3',
  },
];

const MUSIC_SETTINGS_STORAGE_KEY = 'pak_guru_asari_music_settings_v1';

export const DEFAULT_CLASSROOM_MUSIC_SETTINGS: ClassroomMusicSettings = {
  defaultTrack: 'instrumen',
  volume: 0.55,
  askBeforePlaying: true,
  loop: true,
  trackEnabled: {
    instrumen: true,
    vokal_anak: true,
    vokal_dewasa: true,
    morindo: true,
    gigile: true,
  },
};

export function mergeClassroomMusicTracks(
  customTracks: readonly ClassroomMusicTrack[] = []
): ClassroomMusicTrack[] {
  const numberedCustom = customTracks.map((track, idx) => ({
    ...track,
    number: CLASSROOM_MUSIC_TRACKS.length + idx + 1,
    isCustom: true,
  }));
  return [...CLASSROOM_MUSIC_TRACKS, ...numberedCustom];
}

export function getMusicTrackById(
  id: MusicTrackId,
  customTracks: readonly ClassroomMusicTrack[] = []
): ClassroomMusicTrack {
  const allTracks = mergeClassroomMusicTracks(customTracks);
  return allTracks.find((track) => track.id === id) ?? CLASSROOM_MUSIC_TRACKS[0];
}

export function getEnabledMusicTracks(
  settings: ClassroomMusicSettings,
  customTracks: readonly ClassroomMusicTrack[] = []
): ClassroomMusicTrack[] {
  const allTracks = mergeClassroomMusicTracks(customTracks);
  const enabled = allTracks.filter((track) => settings.trackEnabled[track.id] !== false);
  return enabled.length > 0 ? enabled : [CLASSROOM_MUSIC_TRACKS[0]];
}

/**
 * Resolves spoken Bahasa Indonesia phrases or tool parameter strings
 * to one of the built-in regional Buol or teacher-uploaded custom classroom music track IDs.
 */
export function resolveMusicTrackId(
  raw?: string | null,
  customTracks: readonly ClassroomMusicTrack[] = []
): MusicTrackId | null {
  if (!raw) return null;
  const normalized = raw
    .toLowerCase()
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!normalized) return null;

  // Match teacher-uploaded custom tracks first by exact ID, title, or track number (6+)
  const allTracks = mergeClassroomMusicTracks(customTracks);
  for (const custom of allTracks.filter((t) => t.isCustom)) {
    const titleLower = custom.title.toLowerCase();
    const shortLower = custom.shortLabel.toLowerCase();
    if (
      normalized === custom.id.toLowerCase() ||
      normalized === titleLower ||
      normalized === shortLower ||
      (shortLower.length >= 3 && normalized.includes(shortLower)) ||
      normalized === String(custom.number) ||
      new RegExp(`\\b(nomor|lagu|pilihan|versi)\\s+${custom.number}\\b`, 'i').test(normalized)
    ) {
      return custom.id;
    }
  }

  if (
    normalized === 'gigile' ||
    /\b(gigile|gigil|gigi\s+le|gegile|kigile|gigileh|versi 5|versi lima|nomor 5|nomor lima|lagu 5|lagu lima|pilihan 5|pilihan lima|kelima|ke 5)\b/i.test(
      normalized
    ) ||
    normalized === '5'
  ) {
    return 'gigile';
  }

  if (
    normalized === 'morindo' ||
    /\b(morindo|morindu|merindu|marindo|murindo|rindu|lipu\s+to\s+tandanio|versi 4|versi empat|nomor 4|nomor empat|lagu 4|lagu empat|pilihan 4|pilihan empat|keempat|ke 4)\b/i.test(
      normalized
    ) ||
    normalized === '4'
  ) {
    return 'morindo';
  }

  if (
    normalized === 'vokal anak' ||
    /\b(anak|anak anak|bocah|cilik|versi 2|versi dua|nomor 2|nomor dua|lagu 2|lagu dua|pilihan 2|pilihan dua|kedua|ke 2)\b/i.test(
      normalized
    ) ||
    normalized === '2'
  ) {
    return 'vokal_anak';
  }

  if (
    normalized === 'vokal dewasa' ||
    /\b(dewasa|versi 3|versi tiga|nomor 3|nomor tiga|lagu 3|lagu tiga|pilihan 3|pilihan tiga|ketiga|ke 3)\b/i.test(
      normalized
    ) ||
    normalized === '3'
  ) {
    return 'vokal_dewasa';
  }

  if (
    normalized === 'instrumen' ||
    /\b(instrumen|instrumental|tanpa vokal|musik saja|musik aja|versi 1|versi satu|nomor 1|nomor satu|lagu 1|lagu satu|pilihan 1|pilihan satu|pertama|ke 1)\b/i.test(
      normalized
    ) ||
    normalized === '1'
  ) {
    return 'instrumen';
  }

  return null;
}

export function loadMusicSettings(): ClassroomMusicSettings {
  if (typeof window === 'undefined') return DEFAULT_CLASSROOM_MUSIC_SETTINGS;
  try {
    const raw = window.localStorage.getItem(MUSIC_SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_CLASSROOM_MUSIC_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<ClassroomMusicSettings>;
    const builtInIds: BuiltInMusicTrackId[] = [
      'instrumen',
      'vokal_anak',
      'vokal_dewasa',
      'morindo',
      'gigile',
    ];
    const parsedDefault = typeof parsed.defaultTrack === 'string' ? parsed.defaultTrack : 'instrumen';
    const defaultTrack: MusicTrackId =
      builtInIds.includes(parsedDefault as BuiltInMusicTrackId) ||
      parsedDefault.startsWith('custom_track_')
        ? parsedDefault
        : 'instrumen';

    const volume =
      typeof parsed.volume === 'number' && Number.isFinite(parsed.volume)
        ? Math.min(1, Math.max(0.1, parsed.volume))
        : DEFAULT_CLASSROOM_MUSIC_SETTINGS.volume;

    const rawEnabled: Record<string, boolean> = { ...(parsed.trackEnabled ?? {}) };
    const trackEnabled: Record<string, boolean> = {
      ...rawEnabled,
      instrumen: rawEnabled.instrumen !== false,
      vokal_anak: rawEnabled.vokal_anak !== false,
      vokal_dewasa: rawEnabled.vokal_dewasa !== false,
      morindo: rawEnabled.morindo !== false,
      gigile: rawEnabled.gigile !== false,
    };

    if (!Object.values(trackEnabled).some(Boolean)) {
      trackEnabled.instrumen = true;
    }

    const effectiveDefault: MusicTrackId =
      trackEnabled[defaultTrack] !== false
        ? defaultTrack
        : builtInIds.find((id) => trackEnabled[id]) ?? 'instrumen';

    return {
      defaultTrack: effectiveDefault,
      volume,
      askBeforePlaying:
        typeof parsed.askBeforePlaying === 'boolean'
          ? parsed.askBeforePlaying
          : true,
      loop: typeof parsed.loop === 'boolean' ? parsed.loop : true,
      trackEnabled,
    };
  } catch {
    return DEFAULT_CLASSROOM_MUSIC_SETTINGS;
  }
}

export function saveMusicSettings(settings: ClassroomMusicSettings): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(MUSIC_SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}
