import { useCallback, useEffect, useRef, useState } from 'react';
import type { ChapterData, ChapterSlide } from '../data/curriculum';
import type { StudentEntry } from '../data/classroomData';

export interface OfflineVoiceSettings {
  /** Automatically use device Indonesian TTS when browser is offline */
  autoFallbackOffline: boolean;
  /** Manually force offline voice even while online (saves API quota / classroom rehearsal) */
  forceOfflineVoice: boolean;
  /** Speech speed between 0.8 and 1.25 */
  rate: number;
}

const OFFLINE_VOICE_SETTINGS_KEY = 'pak_guru_asari_offline_voice_v1';

export const DEFAULT_OFFLINE_VOICE_SETTINGS: OfflineVoiceSettings = {
  autoFallbackOffline: true,
  forceOfflineVoice: false,
  rate: 1.0,
};

export function loadOfflineVoiceSettings(): OfflineVoiceSettings {
  if (typeof window === 'undefined') return DEFAULT_OFFLINE_VOICE_SETTINGS;
  try {
    const raw = window.localStorage.getItem(OFFLINE_VOICE_SETTINGS_KEY);
    if (!raw) return DEFAULT_OFFLINE_VOICE_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<OfflineVoiceSettings>;
    return {
      autoFallbackOffline:
        typeof parsed.autoFallbackOffline === 'boolean'
          ? parsed.autoFallbackOffline
          : true,
      forceOfflineVoice:
        typeof parsed.forceOfflineVoice === 'boolean'
          ? parsed.forceOfflineVoice
          : false,
      rate:
        typeof parsed.rate === 'number' && Number.isFinite(parsed.rate)
          ? Math.min(1.25, Math.max(0.8, parsed.rate))
          : 1.0,
    };
  } catch {
    return DEFAULT_OFFLINE_VOICE_SETTINGS;
  }
}

export function saveOfflineVoiceSettings(settings: OfflineVoiceSettings): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(OFFLINE_VOICE_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota errors
  }
}

function pickIndonesianVoice(
  voices: SpeechSynthesisVoice[],
  character: 'joe' | 'jora'
): SpeechSynthesisVoice | null {
  if (voices.length === 0) return null;
  const idVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('id'));
  const pool = idVoices.length > 0 ? idVoices : voices;

  if (character === 'joe') {
    const maleHint = pool.find((v) =>
      /\b(ardi|male|pria|damayanti|andika|google bahasa indonesia)\b/i.test(v.name) &&
      !/gadis|female|wanita/i.test(v.name)
    );
    return maleHint ?? pool[0] ?? null;
  } else {
    const femaleHint = pool.find((v) =>
      /\b(gadis|female|wanita|damayanti|siti|google bahasa indonesia)\b/i.test(v.name)
    );
    return femaleHint ?? pool[pool.length - 1] ?? pool[0] ?? null;
  }
}

export function useOfflineVoice(params: {
  speechLevelRef: React.MutableRefObject<number>;
  eqBandsRef: React.MutableRefObject<number[]>;
}) {
  const { speechLevelRef, eqBandsRef } = params;

  const [settings, setSettings] = useState<OfflineVoiceSettings>(() =>
    loadOfflineVoiceSettings()
  );
  const settingsRef = useRef<OfflineVoiceSettings>(settings);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [activeCaption, setActiveCaption] = useState<string>('');
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);

  const isSupported =
    typeof window !== 'undefined' && 'speechSynthesis' in window;
  const speechSessionIdRef = useRef<number>(0);

  useEffect(() => {
    settingsRef.current = settings;
  }, [settings]);

  const updateSettings = useCallback(
    (
      updater:
        | OfflineVoiceSettings
        | ((prev: OfflineVoiceSettings) => OfflineVoiceSettings)
    ) => {
      setSettings((prev) => {
        const next = typeof updater === 'function' ? updater(prev) : updater;
        settingsRef.current = next;
        saveOfflineVoiceSettings(next);
        return next;
      });
    },
    []
  );

  // Load device TTS voices (Chrome populates asynchronously via voiceschanged)
  useEffect(() => {
    if (!isSupported) return;
    const syncVoices = () => {
      try {
        setVoices(window.speechSynthesis.getVoices());
      } catch {
        // Ignore browser voice load failures
      }
    };
    syncVoices();
    window.speechSynthesis.addEventListener('voiceschanged', syncVoices);
    return () => {
      window.speechSynthesis.removeEventListener('voiceschanged', syncVoices);
    };
  }, [isSupported]);

  // Animate 3D robot lips & chest EQ smoothly while offline TTS is speaking
  useEffect(() => {
    if (!isSpeaking) {
      speechLevelRef.current = 0;
      eqBandsRef.current.fill(0);
      return;
    }

    let rafId = 0;
    const startTs = performance.now();
    const tick = (now: number) => {
      const t = (now - startTs) / 1000;
      // Natural Indonesian syllable cadence envelope
      const syllable =
        0.42 +
        0.28 * Math.sin(t * 14.5) +
        0.18 * Math.sin(t * 23.2 + 1.1) +
        0.12 * Math.cos(t * 7.8);
      const level = Math.min(0.92, Math.max(0.12, syllable));
      speechLevelRef.current = level;

      const bands = eqBandsRef.current;
      for (let i = 0; i < bands.length; i += 1) {
        const wave = 0.5 + 0.5 * Math.sin(t * (9 + i * 1.9) + i * 0.65);
        bands[i] = Math.min(1, level * (0.45 + 0.65 * wave));
      }

      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      speechLevelRef.current = 0;
      eqBandsRef.current.fill(0);
    };
  }, [eqBandsRef, isSpeaking, speechLevelRef]);

  const stopSpeech = useCallback(() => {
    speechSessionIdRef.current += 1;
    if (isSupported) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore cancel errors
      }
    }
    setIsSpeaking(false);
    setActiveCaption('');
  }, [isSupported]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (isSupported) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // Ignore
        }
      }
    };
  }, [isSupported]);

  const speakQueue = useCallback(
    (
      segments: { text: string; onStart?: () => void }[],
      character: 'joe' | 'jora' = 'joe',
      onAllComplete?: () => void
    ) => {
      if (!isSupported || segments.length === 0) {
        onAllComplete?.();
        return;
      }

      const sessionId = speechSessionIdRef.current + 1;
      speechSessionIdRef.current = sessionId;

      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }

      const availableVoices =
        voices.length > 0 ? voices : window.speechSynthesis.getVoices();
      const chosenVoice = pickIndonesianVoice(availableVoices, character);
      const rate = settingsRef.current.rate;
      const pitch = character === 'jora' ? 1.16 : 0.88;

      const runSegment = (index: number) => {
        if (speechSessionIdRef.current !== sessionId) return;
        if (index >= segments.length) {
          setIsSpeaking(false);
          setActiveCaption('');
          onAllComplete?.();
          return;
        }

        const seg = segments[index];
        const utter = new SpeechSynthesisUtterance(seg.text);
        utter.lang = chosenVoice?.lang || 'id-ID';
        if (chosenVoice) {
          utter.voice = chosenVoice;
        }
        utter.rate = rate;
        utter.pitch = pitch;
        utter.volume = 1;

        utter.onstart = () => {
          if (speechSessionIdRef.current !== sessionId) return;
          setIsSpeaking(true);
          setActiveCaption(seg.text);
          seg.onStart?.();
        };
        utter.onend = () => {
          if (speechSessionIdRef.current !== sessionId) return;
          runSegment(index + 1);
        };
        utter.onerror = () => {
          if (speechSessionIdRef.current !== sessionId) return;
          setIsSpeaking(false);
          setActiveCaption('');
          onAllComplete?.();
        };

        try {
          window.speechSynthesis.speak(utter);
        } catch {
          setIsSpeaking(false);
          setActiveCaption('');
          onAllComplete?.();
        }
      };

      runSegment(0);
    },
    [isSupported, voices]
  );

  const speakText = useCallback(
    (text: string, character: 'joe' | 'jora' = 'joe', onComplete?: () => void) => {
      speakQueue([{ text }], character, onComplete);
    },
    [speakQueue]
  );

  const speakGreeting = useCallback(
    (character: 'joe' | 'jora' = 'joe') => {
      const botName = character === 'jora' ? 'Jora' : 'Joe';
      speakText(
        `Assalamualaikum, Halo Utat Tiloduduyaka Tandanio! Saya ${botName}, asisten mengajar Pak Guru Asari di SMPN 2 BIAU. Mode suara offline sudah siap mendampingi kelas hari ini!`,
        character
      );
    },
    [speakText]
  );

  const speakSlide = useCallback(
    (
      chapter: ChapterData,
      slide: ChapterSlide,
      character: 'joe' | 'jora' = 'joe',
      onHighlightPoint?: (pointIndex: number | null) => void
    ) => {
      const botName = character === 'jora' ? 'Jora' : 'Joe';
      const segments: { text: string; onStart?: () => void }[] = [
        {
          text: `Baik Pak Guru Asari dan anak-anak kelas ${chapter.grade}. Sekarang ${botName} bacakan Slide ${slide.slideNumber}: ${slide.heading}. ${slide.subtitle}`,
          onStart: () => onHighlightPoint?.(null),
        },
      ];

      for (const point of slide.points) {
        segments.push({
          text: `Poin ${point.index}, ${point.title}. ${point.content}`,
          onStart: () => onHighlightPoint?.(point.index),
        });
      }

      segments.push({
        text: `Demikian penjelasan Slide ${slide.slideNumber}. Silakan Pak Guru Asari lanjutkan atau buka kuis pemahaman untuk anak-anak.`,
        onStart: () => onHighlightPoint?.(null),
      });

      speakQueue(segments, character, () => {
        onHighlightPoint?.(null);
      });
    },
    [speakQueue]
  );

  const speakStudentCall = useCallback(
    (student: StudentEntry, className: string, character: 'joe' | 'jora' = 'joe') => {
      speakText(
        `Absen nomor ${student.number}, kelas ${className}. Ananda ${student.name}, apakah hadir hari ini?`,
        character
      );
    },
    [speakText]
  );

  const speakAttendanceRecap = useCallback(
    (
      className: string,
      counts: { hadir: number; izin: number; sakit: number; alpha: number; total: number },
      character: 'joe' | 'jora' = 'joe'
    ) => {
      speakText(
        `Presensi kelas ${className} sudah selesai, Pak Guru Asari. Dari total ${counts.total} siswa: hadir ${counts.hadir}, izin ${counts.izin}, sakit ${counts.sakit}, dan alpha ${counts.alpha}. Silakan periksa rekapan di layar sebelum ditutup.`,
        character
      );
    },
    [speakText]
  );

  const speakRandomStudent = useCallback(
    (student: StudentEntry, className: string, character: 'joe' | 'jora' = 'joe') => {
      const botName = character === 'jora' ? 'Jora' : 'Joe';
      speakText(
        `Hasil pilihan acak dari ${botName} untuk kelas ${className}! Selamat kepada ananda ${student.name}, nomor absen ${student.number}. Silakan maju ke depan kelas dengan percaya diri!`,
        character
      );
    },
    [speakText]
  );

  const hasIndonesianVoice = voices.some((v) => v.lang.toLowerCase().startsWith('id'));

  return {
    isSupported,
    hasIndonesianVoice,
    isSpeaking,
    activeCaption,
    settings,
    updateSettings,
    speakText,
    speakGreeting,
    speakSlide,
    speakStudentCall,
    speakAttendanceRecap,
    speakRandomStudent,
    stopSpeech,
  };
}
