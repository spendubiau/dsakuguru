import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import {
  Award,
  BookOpenCheck,
  CheckCircle2,
  Clock,
  Crown,
  EyeOff,
  Flag,
  Loader2,
  Lock,
  Maximize2,
  Minimize2,
  Music,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Square,
  Timer,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react';
import type { RobotCostumeMode } from './RobotStage3D';

const TugOfWarStage3D = React.lazy(() =>
  import('./TugOfWarStage3D').then((m) => ({ default: m.TugOfWarStage3D }))
);
const PanjatPinangStage3D = React.lazy(() =>
  import('./PanjatPinangStage3D').then((m) => ({ default: m.PanjatPinangStage3D }))
);
const MakanKerupukStage3D = React.lazy(() =>
  import('./MakanKerupukStage3D').then((m) => ({ default: m.MakanKerupukStage3D }))
);
const BalapKarungStage3D = React.lazy(() =>
  import('./BalapKarungStage3D').then((m) => ({ default: m.BalapKarungStage3D }))
);
const GebukBantalStage3D = React.lazy(() =>
  import('./GebukBantalStage3D').then((m) => ({ default: m.GebukBantalStage3D }))
);
const DayungPerahuStage3D = React.lazy(() =>
  import('./DayungPerahuStage3D').then((m) => ({ default: m.DayungPerahuStage3D }))
);
const BalapEgrangStage3D = React.lazy(() =>
  import('./BalapEgrangStage3D').then((m) => ({ default: m.BalapEgrangStage3D }))
);
const KelerengSendokStage3D = React.lazy(() =>
  import('./KelerengSendokStage3D').then((m) => ({ default: m.KelerengSendokStage3D }))
);
const PakuBotolStage3D = React.lazy(() =>
  import('./PakuBotolStage3D').then((m) => ({ default: m.PakuBotolStage3D }))
);
const BalapBakiakStage3D = React.lazy(() =>
  import('./BalapBakiakStage3D').then((m) => ({ default: m.BalapBakiakStage3D }))
);
import type { ChapterData } from '../data/curriculum';
import type { ClassRoster } from '../data/classroomData';
import { getTodayDateKey } from '../data/classroomData';
import {
  FORMATIVE_PASS_THRESHOLD,
  FORMATIVE_SOURCE_LABELS,
  buildAutoFormativeRecommendation,
  deriveKktpLevelFromPercent,
  type FormativeAssessmentRecord,
  type FormativeSourceType,
} from '../data/teacherGradebook';
import {
  DIFFICULTY_LABELS,
  buildChapterFormativeBank,
  dealFairFormativeSet,
  type FairFormativeQuestion,
} from '../lib/formativeQuestionBank';
import { playGameSfx } from '../lib/joyfulGamesData';
import {
  clearScheduledGameAudio,
  playCrowdApplause,
  playTraditionalGameSfx,
  startCrowdAmbience,
  stopCrowdAmbience,
} from '../lib/traditionalGameSfx';
import {
  playCompetitionFanfare,
  setCompetitionMusicMuted,
  startCompetitionMusic,
  stopCompetitionMusic,
} from '../lib/gameMusicEngine';

export type Formative3DGameMode =
  | 'tarik_tambang'
  | 'panjat_pinang'
  | 'makan_kerupuk'
  | 'balap_karung'
  | 'gebuk_bantal'
  | 'dayung_perahu'
  | 'balap_egrang'
  | 'kelereng_sendok'
  | 'paku_botol'
  | 'balap_bakiak';

interface GameModeMeta {
  title: string;
  shortTitle: string;
  source: FormativeSourceType;
  isProgressRace: boolean;
  flagColorClass: string;
  activeBtnClass: string;
  startBtnClass: string;
  cheerBlue: string;
  cheerRed: string;
  slipBlue: string;
  slipRed: string;
  fbCorrectBlue: string;
  fbCorrectRed: string;
  fbWrong: string;
  obsPrefix: string;
  progressLabel: string;
  loserSplashNote?: boolean;
}

const GAME_MODE_META: Record<Formative3DGameMode, GameModeMeta> = {
  tarik_tambang: {
    title: 'Duel Tarik Tambang 3D JOE vs JORA',
    shortTitle: 'Tarik Tambang',
    source: 'game_tarik_tambang',
    isProgressRace: false,
    flagColorClass: 'text-blue-600',
    activeBtnClass: 'bg-blue-600 text-white shadow-xs',
    startBtnClass: 'bg-blue-600 hover:bg-blue-500',
    cheerBlue: 'JOE TARIK KUAT!',
    cheerRed: 'JORA TARIK KUAT!',
    slipBlue: 'JOE SLIP!',
    slipRed: 'JORA SLIP!',
    fbCorrectBlue: 'Tepat! JOE menarik tali kuat!',
    fbCorrectRed: 'Tepat! JORA menarik tali kuat!',
    fbWrong: 'Kurang Tepat — Lanjut Soal Berikutnya',
    obsPrefix: 'Tarik Tambang 3D',
    progressLabel: 'Tarik Tambang',
  },
  panjat_pinang: {
    title: 'Lomba Panjat Pinang 3D JOE vs JORA',
    shortTitle: 'Panjat Pinang',
    source: 'game_panjat_pinang',
    isProgressRace: true,
    flagColorClass: 'text-amber-600',
    activeBtnClass: 'bg-amber-600 text-white shadow-xs',
    startBtnClass: 'bg-amber-600 hover:bg-amber-500',
    cheerBlue: 'JOE PELUK & NAIK!',
    cheerRed: 'JORA PELUK & NAIK!',
    slipBlue: 'JOE MELOROT!',
    slipRed: 'JORA MELOROT!',
    fbCorrectBlue: 'Tepat! JOE memeluk tiang & naik lebih tinggi!',
    fbCorrectRed: 'Tepat! JORA memeluk tiang & naik lebih tinggi!',
    fbWrong: 'Kurang Tepat — Melorot sedikit di tiang!',
    obsPrefix: 'Panjat Pinang 3D',
    progressLabel: 'Tinggi Tiang',
  },
  makan_kerupuk: {
    title: 'Lomba Makan Kerupuk 3D JOE vs JORA',
    shortTitle: 'Makan Kerupuk',
    source: 'game_makan_kerupuk',
    isProgressRace: true,
    flagColorClass: 'text-orange-600',
    activeBtnClass: 'bg-orange-600 text-white shadow-xs',
    startBtnClass: 'bg-orange-600 hover:bg-orange-500',
    cheerBlue: 'JOE GIGIT KERUPUK!',
    cheerRed: 'JORA GIGIT KERUPUK!',
    slipBlue: 'KERUPUK GOYANG!',
    slipRed: 'KERUPUK GOYANG!',
    fbCorrectBlue: 'Mantap! JOE melompat & menggigit kerupuk!',
    fbCorrectRed: 'Mantap! JORA melompat & menggigit kerupuk!',
    fbWrong: 'Belum kena! Kerupuk berayun kencang!',
    obsPrefix: 'Makan Kerupuk 3D',
    progressLabel: 'Kerupuk Habis',
  },
  balap_karung: {
    title: 'Lomba Balap Karung 3D JOE vs JORA',
    shortTitle: 'Balap Karung',
    source: 'game_balap_karung',
    isProgressRace: true,
    flagColorClass: 'text-emerald-600',
    activeBtnClass: 'bg-emerald-600 text-white shadow-xs',
    startBtnClass: 'bg-emerald-600 hover:bg-emerald-500',
    cheerBlue: 'JOE LOMPAT MAJU!',
    cheerRed: 'JORA LOMPAT MAJU!',
    slipBlue: 'JOE OLENG!',
    slipRed: 'JORA OLENG!',
    fbCorrectBlue: 'Hebat! JOE melompat kencang pakai karung!',
    fbCorrectRed: 'Hebat! JORA melompat kencang pakai karung!',
    fbWrong: 'Ups! Karung goni sempat oleng!',
    obsPrefix: 'Balap Karung 3D',
    progressLabel: 'Jarak Finish',
  },
  gebuk_bantal: {
    title: 'Lomba Gebuk Bantal 3D JOE vs JORA',
    shortTitle: 'Gebuk Bantal',
    source: 'game_gebuk_bantal',
    isProgressRace: false,
    flagColorClass: 'text-sky-600',
    activeBtnClass: 'bg-sky-600 text-white shadow-xs',
    startBtnClass: 'bg-sky-600 hover:bg-sky-500',
    cheerBlue: 'JOE GEBUK TELAK!',
    cheerRed: 'JORA GEBUK TELAK!',
    slipBlue: 'JOE NYARIS JATUH!',
    slipRed: 'JORA NYARIS JATUH!',
    fbCorrectBlue: 'Telak! JOE menggebuk bantal ke arah JORA!',
    fbCorrectRed: 'Telak! JORA menggebuk bantal ke arah JOE!',
    fbWrong: 'Goyah! Hampir terjatuh ke kolam air!',
    obsPrefix: 'Gebuk Bantal 3D',
    progressLabel: 'Keseimbangan Bambu',
    loserSplashNote: true,
  },
  dayung_perahu: {
    title: 'Lomba Dayung Perahu Teluk Buol 3D JOE vs JORA',
    shortTitle: 'Dayung Perahu',
    source: 'game_dayung_perahu',
    isProgressRace: true,
    flagColorClass: 'text-cyan-600',
    activeBtnClass: 'bg-cyan-600 text-white shadow-xs',
    startBtnClass: 'bg-cyan-600 hover:bg-cyan-500',
    cheerBlue: 'JOE DAYUNG KENCANG!',
    cheerRed: 'JORA DAYUNG KENCANG!',
    slipBlue: 'PERAHU OLENG!',
    slipRed: 'PERAHU OLENG!',
    fbCorrectBlue: 'Keren! Perahu katir JOE melaju kencang di Teluk Buol!',
    fbCorrectRed: 'Keren! Perahu katir JORA melaju kencang di Teluk Buol!',
    fbWrong: 'Ombak tinggi! Perahu sempat terombang-ambing!',
    obsPrefix: 'Dayung Perahu 3D',
    progressLabel: 'Jarak Dermaga',
  },
  balap_egrang: {
    title: 'Lomba Balap Egrang Bambu 3D JOE vs JORA',
    shortTitle: 'Balap Egrang',
    source: 'game_balap_egrang',
    isProgressRace: true,
    flagColorClass: 'text-lime-600',
    activeBtnClass: 'bg-lime-600 text-white shadow-xs',
    startBtnClass: 'bg-lime-600 hover:bg-lime-500',
    cheerBlue: 'JOE MELANGKAH TINGGI!',
    cheerRed: 'JORA MELANGKAH TINGGI!',
    slipBlue: 'EGRANG GOYAH!',
    slipRed: 'EGRANG GOYAH!',
    fbCorrectBlue: 'Mantap! JOE melangkah gagah di atas egrang bambu!',
    fbCorrectRed: 'Mantap! JORA melangkah gagah di atas egrang bambu!',
    fbWrong: 'Waduh! Bambu egrang sempat goyang mencari keseimbangan!',
    obsPrefix: 'Balap Egrang 3D',
    progressLabel: 'Lintasan Egrang',
  },
  kelereng_sendok: {
    title: 'Lomba Kelereng Sendok 3D JOE vs JORA',
    shortTitle: 'Kelereng Sendok',
    source: 'game_kelereng_sendok',
    isProgressRace: true,
    flagColorClass: 'text-indigo-600',
    activeBtnClass: 'bg-indigo-600 text-white shadow-xs',
    startBtnClass: 'bg-indigo-600 hover:bg-indigo-500',
    cheerBlue: 'KELERENG JOE STABIL!',
    cheerRed: 'KELERENG JORA STABIL!',
    slipBlue: 'KELERENG JATUH!',
    slipRed: 'KELERENG JATUH!',
    fbCorrectBlue: 'Fokus hebat! Kelereng JOE meluncur stabil di sendok!',
    fbCorrectRed: 'Fokus hebat! Kelereng JORA meluncur stabil di sendok!',
    fbWrong: 'Ups! Kelereng terlepas memantul dari sendok!',
    obsPrefix: 'Kelereng Sendok 3D',
    progressLabel: 'Jarak Finish',
  },
  paku_botol: {
    title: 'Lomba Masukkan Paku ke Botol 3D JOE vs JORA',
    shortTitle: 'Paku Botol',
    source: 'game_paku_botol',
    isProgressRace: true,
    flagColorClass: 'text-teal-600',
    activeBtnClass: 'bg-teal-600 text-white shadow-xs',
    startBtnClass: 'bg-teal-600 hover:bg-teal-500',
    cheerBlue: 'PAKU JOE TURUN TEPAT!',
    cheerRed: 'PAKU JORA TURUN TEPAT!',
    slipBlue: 'TALI BERAYUN!',
    slipRed: 'TALI BERAYUN!',
    fbCorrectBlue: 'Presisi! JOE menurunkan paku makin dekat ke mulut botol!',
    fbCorrectRed: 'Presisi! JORA menurunkan paku makin dekat ke mulut botol!',
    fbWrong: 'Goyang! Tali paku berayun menjauh dari mulut botol!',
    obsPrefix: 'Paku ke Botol 3D',
    progressLabel: 'Kedalaman Paku',
  },
  balap_bakiak: {
    title: 'Lomba Balap Bakiak Nusantara 3D JOE vs JORA',
    shortTitle: 'Balap Bakiak',
    source: 'game_balap_bakiak',
    isProgressRace: true,
    flagColorClass: 'text-rose-600',
    activeBtnClass: 'bg-rose-600 text-white shadow-xs',
    startBtnClass: 'bg-rose-600 hover:bg-rose-500',
    cheerBlue: 'JOE KIRI-KANAN KOMPAK!',
    cheerRed: 'JORA KIRI-KANAN KOMPAK!',
    slipBlue: 'BAKIAK TERPELESET!',
    slipRed: 'BAKIAK TERPELESET!',
    fbCorrectBlue: 'Kompak! Bakiak kayu JOE melangkah serentak maju!',
    fbCorrectRed: 'Kompak! Bakiak kayu JORA melangkah serentak maju!',
    fbWrong: 'Kurang serempak! Papan bakiak sempat terpeleset!',
    obsPrefix: 'Balap Bakiak 3D',
    progressLabel: 'Jarak Finish',
  },
};

const ALL_GAME_MODES: Formative3DGameMode[] = [
  'tarik_tambang',
  'panjat_pinang',
  'makan_kerupuk',
  'balap_karung',
  'gebuk_bantal',
  'dayung_perahu',
  'balap_egrang',
  'kelereng_sendok',
  'paku_botol',
  'balap_bakiak',
];

interface TugOfWarFormativeGameProps {
  chapter: ChapterData;
  rosters: ClassRoster[];
  formativeRecords: FormativeAssessmentRecord[];
  soundEnabled: boolean;
  onToggleSound?: () => void;
  gameMode?: Formative3DGameMode;
  onChangeGameMode?: (mode: Formative3DGameMode) => void;
  isFullscreen?: boolean;
  costumeMode?: RobotCostumeMode;
  onSaveFormativeRecords: (records: FormativeAssessmentRecord[]) => void;
  onOpenGradebook?: (initialTab?: 'formatif' | 'sumatif') => void;
}

type MatchPhase = 'setup' | 'playing' | 'paused' | 'finished';
type QuestionTimerPhase = 'reading' | 'answering' | 'feedback' | 'done';

interface SideAnswerLog {
  questionId: string;
  indicatorTag: string;
  correct: boolean;
  timedOut: boolean;
}

interface SideState {
  studentId: string;
  studentName: string;
  questions: FairFormativeQuestion[];
  currentIndex: number;
  qPhase: QuestionTimerPhase;
  phaseRemainingSec: number;
  selectedOption: number | null;
  lastOutcome: 'correct' | 'wrong' | 'timeout' | null;
  score: number;
  correctCount: number;
  combo: number;
  maxCombo: number;
  logs: SideAnswerLog[];
  animReaction: 'pulling' | 'cheer' | 'slip';
}

const BLUE_KEYS = ['a', 's', 'd', 'f'];
const RED_KEYS = ['j', 'k', 'l', ';'];
const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const TugOfWarFormativeGame: React.FC<TugOfWarFormativeGameProps> = ({
  chapter,
  rosters,
  formativeRecords,
  soundEnabled,
  onToggleSound,
  gameMode = 'tarik_tambang',
  onChangeGameMode,
  isFullscreen = false,
  costumeMode = 'adat_buol',
  onSaveFormativeRecords,
  onOpenGradebook,
}) => {
  const gameMeta = GAME_MODE_META[gameMode];
  const isProgressRace = gameMeta.isProgressRace;
  const [arenaCostume, setArenaCostume] = useState<RobotCostumeMode>(costumeMode);
  const [musicEnabled, setMusicEnabled] = useState<boolean>(true);
  const [sfxEnabled, setSfxEnabled] = useState<boolean>(true);
  const [crowdCheerEnabled, setCrowdCheerEnabled] = useState<boolean>(true);
  const [showLeaderboard, setShowLeaderboard] = useState<boolean>(false);
  const [leaderboardScope, setLeaderboardScope] = useState<'chapter' | 'all'>('chapter');
  useEffect(() => {
    setArenaCostume(costumeMode);
  }, [costumeMode]);
  // Prefer rosters matching the active chapter grade, fallback to all rosters
  const sortedRosters = useMemo(() => {
    const matching = rosters.filter((r) => r.grade === chapter.grade);
    const others = rosters.filter((r) => r.grade !== chapter.grade);
    return [...matching, ...others];
  }, [rosters, chapter.grade]);

  const [selectedClassId, setSelectedClassId] = useState<string>(sortedRosters[0]?.id ?? '');
  const prevGradeRef = useRef<number>(chapter.grade);
  const selectedRoster = useMemo(
    () => sortedRosters.find((r) => r.id === selectedClassId) ?? sortedRosters[0] ?? null,
    [sortedRosters, selectedClassId]
  );

  // Sync selected class ONLY when chapter grade changes or current selection no longer exists
  useEffect(() => {
    const gradeChanged = prevGradeRef.current !== chapter.grade;
    prevGradeRef.current = chapter.grade;
    const currentExists = rosters.some((r) => r.id === selectedClassId);

    if (gradeChanged || !currentExists) {
      const firstGradeMatch = rosters.find((r) => r.grade === chapter.grade);
      if (firstGradeMatch) {
        setSelectedClassId(firstGradeMatch.id);
      } else if (rosters[0]) {
        setSelectedClassId(rosters[0].id);
      }
    }
  }, [chapter.grade, rosters, selectedClassId]);

  // Students who already have a recorded Formative record for this chapter & class
  const assessedStudentIds = useMemo(() => {
    const set = new Set<string>();
    if (!selectedRoster) return set;
    formativeRecords.forEach((rec) => {
      if (rec.classId === selectedRoster.id && rec.chapterId === chapter.id) {
        set.add(rec.studentId);
      }
    });
    return set;
  }, [formativeRecords, selectedRoster, chapter.id]);

  // Ranked Top Scores Leaderboard (deduplicated per student by highest scorePercent)
  const leaderboardEntries = useMemo(() => {
    const map = new Map<
      string,
      {
        studentId: string;
        studentName: string;
        className: string;
        bestPercent: number;
        bestCorrect: number;
        bestTotal: number;
        isTuntas: boolean;
        source: FormativeSourceType;
        chapterNumber: number;
        attempts: number;
        latestAt: string;
      }
    >();

    for (const rec of formativeRecords) {
      if (selectedRoster && rec.classId !== selectedRoster.id) continue;
      if (leaderboardScope === 'chapter' && rec.chapterId !== chapter.id) continue;

      const existing = map.get(rec.studentId);
      const isBetter =
        !existing ||
        rec.scorePercent > existing.bestPercent ||
        (rec.scorePercent === existing.bestPercent && rec.correctCount > existing.bestCorrect) ||
        (rec.scorePercent === existing.bestPercent &&
          rec.correctCount === existing.bestCorrect &&
          rec.createdAt > existing.latestAt);

      if (isBetter) {
        map.set(rec.studentId, {
          studentId: rec.studentId,
          studentName: rec.studentName,
          className: rec.className,
          bestPercent: rec.scorePercent,
          bestCorrect: rec.correctCount,
          bestTotal: rec.totalQuestions,
          isTuntas: rec.isTuntas,
          source: rec.source,
          chapterNumber: rec.chapterNumber,
          attempts: (existing?.attempts ?? 0) + 1,
          latestAt: rec.createdAt,
        });
      } else if (existing) {
        existing.attempts += 1;
      }
    }

    return Array.from(map.values()).sort((a, b) => {
      if (b.bestPercent !== a.bestPercent) return b.bestPercent - a.bestPercent;
      if (b.bestCorrect !== a.bestCorrect) return b.bestCorrect - a.bestCorrect;
      return b.latestAt.localeCompare(a.latestAt);
    });
  }, [formativeRecords, selectedRoster, leaderboardScope, chapter.id]);

  // Setup configuration
  const [questionCount, setQuestionCount] = useState<10 | 5>(10);
  const [readSeconds, setReadSeconds] = useState<number>(7);
  const [answerSeconds, setAnswerSeconds] = useState<number>(6);
  const [allowAnswerWhileReading, setAllowAnswerWhileReading] = useState<boolean>(true);
  const [blueStudentId, setBlueStudentId] = useState<string>('');
  const [redStudentId, setRedStudentId] = useState<string>('');
  const [customBlueName, setCustomBlueName] = useState<string>('Siswa 1 (Tim Biru)');
  const [customRedName, setCustomRedName] = useState<string>('Siswa 2 (Tim Merah)');

  // Match runtime state
  const [phase, setPhase] = useState<MatchPhase>('setup');
  const [roundNumber, setRoundNumber] = useState<number>(1);
  const [totalRoundsPlanned, setTotalRoundsPlanned] = useState<number>(1);
  const [matchSecondsLeft, setMatchSecondsLeft] = useState<number>(150);
  const [ropePosition, setRopePosition] = useState<number>(0); // -100 (Blue wins) to +100 (Red wins)
  const [blueSide, setBlueSide] = useState<SideState | null>(null);
  const [redSide, setRedSide] = useState<SideState | null>(null);
  const blueSideRef = useRef<SideState | null>(null);
  const redSideRef = useRef<SideState | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [isLocalFullscreen, setIsLocalFullscreen] = useState<boolean>(false);

  const commitBlueSide = useCallback((next: SideState | null) => {
    blueSideRef.current = next;
    setBlueSide(next);
  }, []);

  const commitRedSide = useCallback((next: SideState | null) => {
    redSideRef.current = next;
    setRedSide(next);
  }, []);

  // Track question usage counts across ALL duels in this class session so 35+ students get fair, distinct sets!
  const usageCountMapRef = useRef<Map<string, number>>(new Map());
  const matchSavedRef = useRef<boolean>(false);

  const chapterBankCount = useMemo(() => buildChapterFormativeBank(chapter).length, [chapter]);

  // Auto-select next 2 unassessed students when roster or assessed set changes while in setup
  const pickNextUnassessedPair = useCallback(() => {
    if (!selectedRoster || selectedRoster.students.length === 0) return;
    const unassessed = selectedRoster.students.filter((s) => !assessedStudentIds.has(s.id));
    const pool = unassessed.length >= 2 ? unassessed : selectedRoster.students;
    if (pool[0]) setBlueStudentId(pool[0].id);
    if (pool[1]) {
      setRedStudentId(pool[1].id);
    } else if (selectedRoster.students.length >= 2) {
      const alt = selectedRoster.students.find((s) => s.id !== pool[0]?.id);
      if (alt) setRedStudentId(alt.id);
    }
    const remainingPairs = Math.max(1, Math.ceil(unassessed.length / 2));
    setTotalRoundsPlanned(remainingPairs);
  }, [selectedRoster, assessedStudentIds]);

  useEffect(() => {
    if (phase === 'setup') {
      pickNextUnassessedPair();
    }
  }, [phase, pickNextUnassessedPair]);

  // Reset game cleanly if chapter or 3D game mode switches
  useEffect(() => {
    stopCompetitionMusic();
    stopCrowdAmbience();
    clearScheduledGameAudio();
    setPhase('setup');
    commitBlueSide(null);
    commitRedSide(null);
    setRopePosition(0);
    setSavedNotice(null);
    usageCountMapRef.current = new Map();
    matchSavedRef.current = false;
  }, [chapter.id, gameMode, commitBlueSide, commitRedSide]);

  // Manage lively 17-Agustusan competition BGM + crowd ambience cleanly with match lifecycle
  useEffect(() => {
    if (phase === 'playing') {
      startCompetitionMusic(!(musicEnabled && soundEnabled));
      startCrowdAmbience(soundEnabled && sfxEnabled && crowdCheerEnabled);
    } else {
      stopCompetitionMusic();
      stopCrowdAmbience();
      if (phase === 'paused' || phase === 'setup') {
        clearScheduledGameAudio();
      }
    }
    return () => {
      stopCompetitionMusic();
      stopCrowdAmbience();
    };
  }, [phase, sfxEnabled, soundEnabled, crowdCheerEnabled]);

  useEffect(() => {
    setCompetitionMusicMuted(!(musicEnabled && soundEnabled));
  }, [musicEnabled, soundEnabled]);

  useEffect(() => {
    return () => {
      clearScheduledGameAudio();
      stopCrowdAmbience();
    };
  }, []);

  const fullscreenRootRef = useRef<HTMLDivElement | null>(null);
  const nativeFsEnteredRef = useRef<boolean>(false);

  const enterGameFullscreen = useCallback(() => {
    setIsLocalFullscreen(true);
    nativeFsEnteredRef.current = false;
    // Attempt native browser Fullscreen API smoothly; portal overlay works even inside restricted iframes
    try {
      const target = document.documentElement;
      if (!document.fullscreenElement && typeof target.requestFullscreen === 'function') {
        void target
          .requestFullscreen()
          .then(() => {
            nativeFsEnteredRef.current = true;
          })
          .catch(() => {
            nativeFsEnteredRef.current = false;
          });
      }
    } catch {
      nativeFsEnteredRef.current = false;
    }
  }, []);

  const exitGameFullscreen = useCallback(() => {
    nativeFsEnteredRef.current = false;
    setIsLocalFullscreen(false);
    try {
      if (document.fullscreenElement && typeof document.exitFullscreen === 'function') {
        void document.exitFullscreen().catch(() => {
          // Non-fatal
        });
      }
    } catch {
      // Non-fatal
    }
  }, []);

  const toggleGameFullscreen = useCallback(() => {
    if (isLocalFullscreen) {
      exitGameFullscreen();
    } else {
      enterGameFullscreen();
    }
  }, [isLocalFullscreen, enterGameFullscreen, exitGameFullscreen]);

  // Escape exits game fullscreen + lock background page scroll while in Game Fullscreen
  useEffect(() => {
    if (!isLocalFullscreen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        exitGameFullscreen();
      }
    };
    const onFsChange = () => {
      if (document.fullscreenElement) {
        nativeFsEnteredRef.current = true;
      } else if (nativeFsEnteredRef.current) {
        nativeFsEnteredRef.current = false;
        setIsLocalFullscreen(false);
      }
    };
    window.addEventListener('keydown', onKey, true);
    document.addEventListener('fullscreenchange', onFsChange);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey, true);
      document.removeEventListener('fullscreenchange', onFsChange);
    };
  }, [isLocalFullscreen, exitGameFullscreen]);

  const startDuel = (overrideBlueId?: string, overrideRedId?: string, nextRoundNum?: number) => {
    const bId = overrideBlueId ?? blueStudentId;
    const rId = overrideRedId ?? redStudentId;

    const blueObj = selectedRoster?.students.find((s) => s.id === bId);
    const redObj = selectedRoster?.students.find((s) => s.id === rId);

    const bName = blueObj?.name ?? (customBlueName.trim() || 'Siswa Tim Biru');
    const rName = redObj?.name ?? (customRedName.trim() || 'Siswa Tim Merah');
    const finalBlueId = blueObj?.id ?? `tamu-biru-${Date.now()}`;
    const finalRedId = redObj?.id ?? `tamu-merah-${Date.now() + 1}`;

    const sessionSalt = `${Date.now()}-${nextRoundNum ?? roundNumber}`;

    // Deal 10 fair stratified questions to Blue (3 Mudah + 4 Sedang + 3 Menantang)
    const blueDeal = dealFairFormativeSet({
      chapter,
      studentSeed: `${finalBlueId}::${sessionSalt}`,
      count: questionCount,
      usageCountMap: usageCountMapRef.current,
    });

    const blueQIds = new Set(blueDeal.questions.map((q) => q.id));
    blueDeal.questions.forEach((q) => {
      usageCountMapRef.current.set(q.id, (usageCountMapRef.current.get(q.id) ?? 0) + 1);
    });

    // Deal 10 DIFFERENT fair stratified questions to Red (excluding Blue's active questions!)
    const redDeal = dealFairFormativeSet({
      chapter,
      studentSeed: `${finalRedId}::${sessionSalt}::red`,
      count: questionCount,
      excludeQuestionIds: blueQIds,
      usageCountMap: usageCountMapRef.current,
    });
    redDeal.questions.forEach((q) => {
      usageCountMapRef.current.set(q.id, (usageCountMapRef.current.get(q.id) ?? 0) + 1);
    });

    const initSide = (
      studentId: string,
      studentName: string,
      questions: FairFormativeQuestion[]
    ): SideState => ({
      studentId,
      studentName,
      questions,
      currentIndex: 0,
      qPhase: 'reading',
      phaseRemainingSec: readSeconds,
      selectedOption: null,
      lastOutcome: null,
      score: 0,
      correctCount: 0,
      combo: 0,
      maxCombo: 0,
      logs: [],
      animReaction: 'pulling',
    });

    commitBlueSide(initSide(finalBlueId, bName, blueDeal.questions));
    commitRedSide(initSide(finalRedId, rName, redDeal.questions));
    setRopePosition(0);
    setMatchSecondsLeft(questionCount * (readSeconds + answerSeconds + 2));
    setSavedNotice(null);
    matchSavedRef.current = false;
    if (nextRoundNum !== undefined) setRoundNumber(nextRoundNum);
    setShowLeaderboard(false);
    setPhase('playing');
    clearScheduledGameAudio();
    playTraditionalGameSfx(gameMode, 'start', soundEnabled && sfxEnabled);
    startCompetitionMusic(!(musicEnabled && soundEnabled));
    startCrowdAmbience(soundEnabled && sfxEnabled && crowdCheerEnabled);
  };

  // Auto-save Formative Assessment records for BOTH students into Buku Nilai Formatif
  const persistDuelToFormativeBook = useCallback(
    (finalBlue: SideState | null, finalRed: SideState | null) => {
      if (matchSavedRef.current) return;
      if (!finalBlue && !finalRed) return;
      matchSavedRef.current = true;

      const dateKey = getTodayDateKey();
      const nowIso = new Date().toISOString();
      const classId = selectedRoster?.id ?? `kelas-${chapter.grade}`;
      const className = selectedRoster?.className ?? `Kelas ${chapter.grade}`;

      const buildRecord = (side: SideState): FormativeAssessmentRecord => {
        const total = Math.max(1, side.questions.length);
        const scorePercent = Math.round((side.correctCount / total) * 100);
        // Minimal 6 benar dari 10 soal (60%) = Tuntas KKTP Formatif
        const { level, isTuntas } = deriveKktpLevelFromPercent(scorePercent, FORMATIVE_PASS_THRESHOLD);

        const weakSet = new Set<string>();
        const strongSet = new Set<string>();
        side.logs.forEach((log) => {
          if (log.correct) strongSet.add(log.indicatorTag);
          else weakSet.add(log.indicatorTag);
        });

        // Any unanswered questions (if ended early) count toward weak indicators
        for (let i = side.logs.length; i < side.questions.length; i += 1) {
          weakSet.add(side.questions[i].indicatorTag);
        }

        const weakIndicators = Array.from(weakSet).slice(0, 6);
        const strongIndicators = Array.from(strongSet)
          .filter((tag) => !weakSet.has(tag))
          .slice(0, 6);

        const recommendedAction = buildAutoFormativeRecommendation({
          studentName: side.studentName,
          isTuntas,
          kktpLevel: level,
          weakIndicators,
          chapterTitle: chapter.title,
        });

        const safeStudentToken = side.studentId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 12) || 'siswa';

        return {
          id: `fmt_${Date.now()}_${Math.random().toString(36).slice(2, 7)}_${safeStudentToken}`,
          dateKey,
          classId,
          className,
          grade: chapter.grade,
          chapterId: chapter.id,
          chapterNumber: chapter.chapterNumber,
          chapterTitle: chapter.title,
          element: chapter.element,
          studentId: side.studentId,
          studentName: side.studentName,
          source: gameMeta.source,
          kktpLevel: level,
          isTuntas,
          correctCount: side.correctCount,
          totalQuestions: total,
          scorePercent,
          weakIndicators,
          strongIndicators,
          observationNotes: `Evaluasi Formatif ${gameMeta.obsPrefix} JOE vs JORA (${side.correctCount}/${total} benar · ${scorePercent}%, Combo maks ${side.maxCombo}).`,
          recommendedAction,
          recordedBy: 'otomatis_game',
          createdAt: nowIso,
        };
      };

      const recordsToSave: FormativeAssessmentRecord[] = [];
      if (finalBlue && finalBlue.logs.length > 0) recordsToSave.push(buildRecord(finalBlue));
      if (finalRed && finalRed.logs.length > 0) recordsToSave.push(buildRecord(finalRed));

      if (recordsToSave.length > 0) {
        onSaveFormativeRecords(recordsToSave);
        setSavedNotice(
          `Hasil evaluasi formatif ${recordsToSave
            .map((r) => `${r.studentName} (${r.correctCount}/${r.totalQuestions} · ${r.isTuntas ? 'Tuntas' : 'Perlu Bimbingan'})`)
            .join(' & ')} otomatis tercatat ke Buku Nilai Formatif!`
        );
      }
    },
    [chapter, selectedRoster, gameMeta, onSaveFormativeRecords]
  );

  // Handle answer selection for either Blue or Red side (pure state transitions, side-effects outside updaters)
  const handleSelectOption = useCallback(
    (sideKey: 'blue' | 'red', optionIdx: number) => {
      if (phase !== 'playing') return;

      const prev = sideKey === 'blue' ? blueSideRef.current : redSideRef.current;
      if (!prev) return;
      if (prev.qPhase === 'feedback' || prev.qPhase === 'done') return;
      if (prev.qPhase === 'reading' && !allowAnswerWhileReading) return;

      const currentQ = prev.questions[prev.currentIndex];
      if (!currentQ) return;

      const isCorrect = optionIdx === currentQ.correctIndex;
      const nextCombo = isCorrect ? prev.combo + 1 : 0;
      const pointsDelta = isCorrect ? 10 + Math.min(nextCombo - 1, 3) * 2 : 0;

      const nextState: SideState = {
        ...prev,
        qPhase: 'feedback',
        phaseRemainingSec: 1,
        selectedOption: optionIdx,
        lastOutcome: isCorrect ? 'correct' : 'wrong',
        score: prev.score + pointsDelta,
        correctCount: isCorrect ? prev.correctCount + 1 : prev.correctCount,
        combo: nextCombo,
        maxCombo: Math.max(prev.maxCombo, nextCombo),
        animReaction: isCorrect ? 'cheer' : 'slip',
        logs: [
          ...prev.logs,
          {
            questionId: currentQ.id,
            indicatorTag: currentQ.indicatorTag,
            correct: isCorrect,
            timedOut: false,
          },
        ],
      };

      if (sideKey === 'blue') {
        commitBlueSide(nextState);
      } else {
        commitRedSide(nextState);
      }

      if (isCorrect) {
        playTraditionalGameSfx(gameMode, 'action', soundEnabled && sfxEnabled, {
          combo: nextCombo,
        });
        playGameSfx('correct', soundEnabled && sfxEnabled);
        const pullStrength = 14 + Math.min(nextCombo, 4) * 2;
        setRopePosition((pos) =>
          Math.max(-92, Math.min(92, pos + (sideKey === 'blue' ? -pullStrength : pullStrength)))
        );
      } else {
        playTraditionalGameSfx(gameMode, 'slip', soundEnabled && sfxEnabled);
        playGameSfx('wrong', soundEnabled && sfxEnabled);
        setRopePosition((pos) =>
          Math.max(-92, Math.min(92, pos + (sideKey === 'blue' ? 6 : -6)))
        );
      }
    },
    [phase, allowAnswerWhileReading, soundEnabled, sfxEnabled, gameMode, commitBlueSide, commitRedSide]
  );

  // Simultaneous keyboard controls: Tim Biru (A S D F) & Tim Merah (J K L ;)
  useEffect(() => {
    if (phase !== 'playing') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      const key = e.key.toLowerCase();
      const blueIdx = BLUE_KEYS.indexOf(key);
      if (blueIdx !== -1) {
        e.preventDefault();
        handleSelectOption('blue', blueIdx);
        return;
      }
      const redIdx = RED_KEYS.indexOf(key);
      if (redIdx !== -1) {
        e.preventDefault();
        handleSelectOption('red', redIdx);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, handleSelectOption]);

  // 1-second master game clock + auto-hide question & auto-close answer timers (strictly side-effect safe)
  useEffect(() => {
    if (phase !== 'playing') return;

    const computeNextTick = (
      prev: SideState | null,
      sideKey: 'blue' | 'red'
    ): { next: SideState | null; sfx: 'tick' | 'click' | 'wrong' | null; ropeDelta: number } => {
      if (!prev || prev.qPhase === 'done') return { next: prev, sfx: null, ropeDelta: 0 };
      const nextSec = prev.phaseRemainingSec - 1;

      if (nextSec > 0) {
        return {
          next: { ...prev, phaseRemainingSec: nextSec },
          sfx: prev.qPhase === 'answering' && nextSec <= 2 ? 'tick' : null,
          ropeDelta: 0,
        };
      }

      // Transition from READING -> ANSWERING (Question auto-hides!)
      if (prev.qPhase === 'reading') {
        return {
          next: {
            ...prev,
            qPhase: 'answering',
            phaseRemainingSec: answerSeconds,
          },
          sfx: 'click',
          ropeDelta: 0,
        };
      }

      // Transition from ANSWERING -> TIMEOUT FEEDBACK (Options auto-close!)
      if (prev.qPhase === 'answering') {
        const currentQ = prev.questions[prev.currentIndex];
        return {
          next: {
            ...prev,
            qPhase: 'feedback',
            phaseRemainingSec: 1,
            selectedOption: null,
            lastOutcome: 'timeout',
            combo: 0,
            animReaction: 'slip',
            logs: currentQ
              ? [
                  ...prev.logs,
                  {
                    questionId: currentQ.id,
                    indicatorTag: currentQ.indicatorTag,
                    correct: false,
                    timedOut: true,
                  },
                ]
              : prev.logs,
          },
          sfx: 'wrong',
          ropeDelta: sideKey === 'blue' ? 5 : -5,
        };
      }

      // Transition from FEEDBACK -> NEXT QUESTION or DONE
      const nextIdx = prev.currentIndex + 1;
      if (nextIdx >= prev.questions.length) {
        return {
          next: {
            ...prev,
            qPhase: 'done',
            phaseRemainingSec: 0,
            animReaction: 'pulling',
          },
          sfx: null,
          ropeDelta: 0,
        };
      }

      return {
        next: {
          ...prev,
          currentIndex: nextIdx,
          qPhase: 'reading',
          phaseRemainingSec: readSeconds,
          selectedOption: null,
          lastOutcome: null,
          animReaction: 'pulling',
        },
        sfx: null,
        ropeDelta: 0,
      };
    };

    const intervalId = window.setInterval(() => {
      setMatchSecondsLeft((s) => Math.max(0, s - 1));

      const blueRes = computeNextTick(blueSideRef.current, 'blue');
      const redRes = computeNextTick(redSideRef.current, 'red');

      if (blueRes.next !== blueSideRef.current) commitBlueSide(blueRes.next);
      if (redRes.next !== redSideRef.current) commitRedSide(redRes.next);

      const totalRopeDelta = blueRes.ropeDelta + redRes.ropeDelta;
      if (totalRopeDelta !== 0) {
        setRopePosition((pos) => Math.max(-92, Math.min(92, pos + totalRopeDelta)));
      }

      const prioritySfx =
        blueRes.sfx === 'wrong' || redRes.sfx === 'wrong'
          ? 'wrong'
          : blueRes.sfx === 'click' || redRes.sfx === 'click'
          ? 'click'
          : blueRes.sfx === 'tick' || redRes.sfx === 'tick'
          ? 'tick'
          : null;
      if (prioritySfx) {
        if (prioritySfx === 'wrong') {
          playTraditionalGameSfx(gameMode, 'slip', soundEnabled && sfxEnabled);
        }
        playGameSfx(prioritySfx, soundEnabled && sfxEnabled);
      }
    }, 1000);

    return () => window.clearInterval(intervalId);
  }, [phase, readSeconds, answerSeconds, soundEnabled, sfxEnabled, gameMode, commitBlueSide, commitRedSide]);

  const computeMatchWinnerSide = useCallback(
    (bSide: SideState | null, rSide: SideState | null): 'blue' | 'red' | 'draw' => {
      if (!bSide || !rSide) return 'draw';
      if (isProgressRace) {
        if (bSide.correctCount > rSide.correctCount) return 'blue';
        if (rSide.correctCount > bSide.correctCount) return 'red';
        if (bSide.score > rSide.score) return 'blue';
        if (rSide.score > bSide.score) return 'red';
        return 'draw';
      }
      if (bSide.score > rSide.score) return 'blue';
      if (rSide.score > bSide.score) return 'red';
      if (bSide.correctCount > rSide.correctCount) return 'blue';
      if (rSide.correctCount > bSide.correctCount) return 'red';
      return 'draw';
    },
    [isProgressRace]
  );

  const playFinishCelebration = useCallback(
    (bSide: SideState | null, rSide: SideState | null) => {
      const winnerSide = computeMatchWinnerSide(bSide, rSide);
      playTraditionalGameSfx(gameMode, 'finish', soundEnabled && sfxEnabled, {
        hasWinner: winnerSide !== 'draw',
        winnerSide,
      });
      playGameSfx('win', soundEnabled && sfxEnabled);
      playCompetitionFanfare(soundEnabled && musicEnabled);
    },
    [computeMatchWinnerSide, gameMode, soundEnabled, sfxEnabled, musicEnabled]
  );

  // Auto-finish match when BOTH sides complete all 10 questions OR match timer expires
  useEffect(() => {
    if (phase !== 'playing') return;
    const bothDone = blueSide?.qPhase === 'done' && redSide?.qPhase === 'done';
    if (bothDone || matchSecondsLeft === 0) {
      stopCompetitionMusic();
      stopCrowdAmbience();
      setPhase('finished');
      playFinishCelebration(blueSide, redSide);
      persistDuelToFormativeBook(blueSide, redSide);
    }
  }, [phase, blueSide, redSide, matchSecondsLeft, playFinishCelebration, persistDuelToFormativeBook]);

  const handleManualFinish = () => {
    stopCompetitionMusic();
    stopCrowdAmbience();
    setPhase('finished');
    playFinishCelebration(blueSide, redSide);
    persistDuelToFormativeBook(blueSide, redSide);
  };

  const handleStartNextClassPair = () => {
    if (!selectedRoster) {
      setPhase('setup');
      return;
    }
    const alreadyIds = new Set(assessedStudentIds);
    if (blueSide) alreadyIds.add(blueSide.studentId);
    if (redSide) alreadyIds.add(redSide.studentId);

    const remaining = selectedRoster.students.filter((s) => !alreadyIds.has(s.id));
    if (remaining.length >= 2) {
      setBlueStudentId(remaining[0].id);
      setRedStudentId(remaining[1].id);
      startDuel(remaining[0].id, remaining[1].id, roundNumber + 1);
    } else if (remaining.length === 1) {
      const partner = selectedRoster.students.find((s) => s.id !== remaining[0].id) ?? remaining[0];
      setBlueStudentId(remaining[0].id);
      setRedStudentId(partner.id);
      startDuel(remaining[0].id, partner.id, roundNumber + 1);
    } else {
      setPhase('setup');
    }
  };

  const renderSideCard = (side: SideState | null, sideKey: 'blue' | 'red') => {
    const isBlue = sideKey === 'blue';
    if (!side) return null;

    const q = side.questions[side.currentIndex];
    const isReading = side.qPhase === 'reading';
    const isAnswering = side.qPhase === 'answering';
    const isFeedback = side.qPhase === 'feedback';
    const isDone = side.qPhase === 'done';
    const keysHint = isBlue ? 'A · S · D · F' : 'J · K · L · ;';
    const maxSec = isReading ? readSeconds : answerSeconds;
    const timerPct =
      maxSec > 0 ? Math.max(0, Math.min(100, (side.phaseRemainingSec / maxSec) * 100)) : 0;

    return (
      <div className="rounded-2xl bg-[#FFFDF5] border-2 border-amber-400/90 shadow-sm p-3.5 sm:p-4 flex flex-col justify-between gap-3">
        {/* Top Metadata Row (Clean Typography matching reference screenshot) */}
        <div className="flex items-start justify-between gap-2 pb-2 border-b border-amber-200/80">
          <div className="min-w-0">
            <div
              className={`inline-flex items-center gap-1.5 text-sm font-extrabold ${
                isBlue ? 'text-blue-700' : 'text-rose-700'
              }`}
            >
              <Flag className="w-4 h-4 shrink-0" />
              <span className="truncate">
                {isBlue ? 'Tim Biru' : 'Tim Merah'} · {side.studentName}
              </span>
            </div>
            <div className="text-[11px] font-medium text-slate-500 truncate mt-0.5">
              {q ? q.indicatorTag : chapter.title}
            </div>
          </div>

          <div className="text-right shrink-0">
            <div
              className={`text-sm font-extrabold tabular-nums ${
                isBlue ? 'text-blue-700' : 'text-rose-700'
              }`}
            >
              Soal {Math.min(side.currentIndex + 1, side.questions.length)} / {side.questions.length}
            </div>
            {q && (
              <div className="text-[11px] font-semibold text-slate-500">
                {DIFFICULTY_LABELS[q.difficulty]}
              </div>
            )}
          </div>
        </div>

        {/* Question Area with Auto-Hide Reading Timer */}
        {isDone ? (
          <div className="py-8 text-center space-y-2">
            <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
            <div className="text-base font-extrabold text-slate-900">
              Semua {side.questions.length} Soal Selesai!
            </div>
            <div className="text-xs font-semibold text-slate-600 tabular-nums">
              Benar {side.correctCount} dari {side.questions.length} ({Math.round((side.correctCount / side.questions.length) * 100)}%) · Menunggu rekan selesai...
            </div>
          </div>
        ) : q ? (
          <>
            {/* Live Phase Timer Strip */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px] font-bold">
                <span
                  className={
                    isReading
                      ? 'text-sky-700'
                      : isAnswering
                      ? 'text-amber-700'
                      : side.lastOutcome === 'correct'
                      ? 'text-emerald-700'
                      : 'text-rose-700'
                  }
                >
                  {isReading
                    ? `Baca Soal (${side.phaseRemainingSec} dtk lagi tertutup otomatis)`
                    : isAnswering
                    ? `Soal Tertutup! Waktu Menjawab (${side.phaseRemainingSec} dtk)`
                    : side.lastOutcome === 'correct'
                    ? isBlue
                      ? gameMeta.fbCorrectBlue
                      : gameMeta.fbCorrectRed
                    : side.lastOutcome === 'timeout'
                    ? 'Waktu Menjawab Habis — Soal Ditutup'
                    : gameMeta.fbWrong}
                </span>
                <span className="font-mono tabular-nums text-slate-600">
                  {isFeedback ? '—' : `${side.phaseRemainingSec}s`}
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-amber-100 overflow-hidden">
                <div
                  className={`h-full transition-all duration-500 ${
                    isReading
                      ? 'bg-sky-500'
                      : isAnswering
                      ? side.phaseRemainingSec <= 2
                        ? 'bg-rose-500'
                        : 'bg-amber-500'
                      : side.lastOutcome === 'correct'
                      ? 'bg-emerald-500'
                      : 'bg-rose-500'
                  }`}
                  style={{ width: `${isFeedback ? 100 : timerPct}%` }}
                />
              </div>
            </div>

            {/* Question Box — Automatically Hides after Reading Seconds! */}
            <div className={`${isLocalFullscreen ? 'min-h-[92px]' : 'min-h-[82px]'} flex items-center`}>
              <AnimatePresence mode="wait">
                {isReading ? (
                  <motion.div
                    key={`${q.id}-open`}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.98 }}
                    transition={{ duration: 0.18 }}
                    className={`w-full font-bold text-slate-900 leading-snug ${
                      isLocalFullscreen ? 'text-base sm:text-lg' : 'text-sm sm:text-[15px]'
                    }`}
                  >
                    {q.question}
                  </motion.div>
                ) : isAnswering ? (
                  <motion.div
                    key={`${q.id}-closed`}
                    initial={{ opacity: 0, scale: 0.97 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.18 }}
                    className="w-full rounded-xl bg-slate-900 text-amber-200 px-3.5 py-3 flex items-center gap-2.5 border border-amber-400/50"
                  >
                    <EyeOff className="w-5 h-5 text-amber-400 shrink-0" />
                    <div className="text-xs sm:text-sm font-bold leading-snug">
                      Soal sudah tertutup otomatis! Fokus pilih jawaban <span className="text-white">A / B / C / D</span> sekarang sebelum waktu habis.
                    </div>
                  </motion.div>
                ) : (
                  <motion.div
                    key={`${q.id}-fb`}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className={`w-full rounded-xl px-3.5 py-2.5 border text-xs font-semibold leading-snug ${
                      side.lastOutcome === 'correct'
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                        : 'bg-rose-50 border-rose-300 text-rose-900'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-extrabold mb-0.5">
                      {side.lastOutcome === 'correct' ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      ) : (
                        <XCircle className="w-4 h-4 text-rose-600 shrink-0" />
                      )}
                      <span>
                        {side.lastOutcome === 'correct'
                          ? 'Jawaban Benar!'
                          : side.lastOutcome === 'timeout'
                          ? 'Waktu Habis! Jawaban Benar: ' + OPTION_LETTERS[q.correctIndex]
                          : 'Belum Tepat! Jawaban Benar: ' + OPTION_LETTERS[q.correctIndex]}
                      </span>
                    </div>
                    <p className="line-clamp-2 opacity-90">{q.explanation}</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* 2x2 Option Grid (Auto-locks when feedback/timeout or if strict read mode) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {q.options.map((opt, idx) => {
                const isSelected = side.selectedOption === idx;
                const isCorrectOpt = idx === q.correctIndex;
                const lockedForReading = isReading && !allowAnswerWhileReading;
                const disabled = isFeedback || lockedForReading || phase !== 'playing';

                let btnClass =
                  'bg-white hover:bg-amber-50 border-slate-200 text-slate-800 hover:border-amber-400';
                if (isFeedback) {
                  if (isCorrectOpt) {
                    btnClass = 'bg-emerald-100 border-emerald-500 text-emerald-950 font-bold';
                  } else if (isSelected) {
                    btnClass = 'bg-rose-100 border-rose-400 text-rose-900';
                  } else {
                    btnClass = 'bg-slate-50 border-slate-200 text-slate-400 opacity-65';
                  }
                } else if (lockedForReading) {
                  btnClass = 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed';
                }

                return (
                  <button
                    key={idx}
                    type="button"
                    disabled={disabled}
                    onClick={() => handleSelectOption(sideKey, idx)}
                    className={`min-h-[46px] flex items-start gap-2.5 p-2.5 rounded-xl border text-left text-xs sm:text-[13px] leading-snug transition-colors cursor-pointer disabled:cursor-not-allowed ${btnClass}`}
                  >
                    <span
                      className={`inline-flex items-center justify-center w-6 h-6 rounded-md text-[11px] font-extrabold shrink-0 mt-0.5 ${
                        isFeedback && isCorrectOpt
                          ? 'bg-emerald-600 text-white'
                          : isFeedback && isSelected
                          ? 'bg-rose-600 text-white'
                          : 'bg-slate-100 text-slate-700 border border-slate-200'
                      }`}
                    >
                      {OPTION_LETTERS[idx]}
                    </span>
                    <span className="flex-1 break-words font-medium">{opt}</span>
                  </button>
                );
              })}
            </div>
          </>
        ) : null}

        {/* Card Footer: Keyboard Shortcut + Combo Counter (matches reference screenshot) */}
        <div className="flex items-center justify-between pt-1 text-[11px] font-semibold text-slate-500">
          <span className="font-mono">Tombol {keysHint}</span>
          <span className="tabular-nums font-bold text-slate-700">Combo {side.combo}</span>
        </div>
      </div>
    );
  };

  // Normalized 0..100 meter position (50 = dead center, <50 = Blue leads, >50 = Red leads)
  const meterPercent = Math.max(8, Math.min(92, 50 + ropePosition * 0.42));
  const finishedWinnerSide: 'blue' | 'red' | 'draw' | null =
    phase === 'finished' && blueSide && redSide
      ? isProgressRace
        ? blueSide.correctCount > redSide.correctCount
          ? 'blue'
          : redSide.correctCount > blueSide.correctCount
          ? 'red'
          : blueSide.score > redSide.score
          ? 'blue'
          : redSide.score > blueSide.score
          ? 'red'
          : 'draw'
        : blueSide.score > redSide.score
        ? 'blue'
        : redSide.score > blueSide.score
        ? 'red'
        : blueSide.correctCount > redSide.correctCount
        ? 'blue'
        : redSide.correctCount > blueSide.correctCount
        ? 'red'
        : 'draw'
      : null;

  const blueClimbProgress =
    blueSide && blueSide.questions.length > 0
      ? blueSide.correctCount / blueSide.questions.length
      : 0;
  const redClimbProgress =
    redSide && redSide.questions.length > 0
      ? redSide.correctCount / redSide.questions.length
      : 0;
  const remainingUnassessedCount = useMemo(() => {
    if (!selectedRoster) return 0;
    const assessed = new Set(assessedStudentIds);
    if (blueSide) assessed.add(blueSide.studentId);
    if (redSide) assessed.add(redSide.studentId);
    return selectedRoster.students.filter((s) => !assessed.has(s.id)).length;
  }, [selectedRoster, assessedStudentIds, blueSide, redSide]);

  const handleOpenGradebookSafe = useCallback(() => {
    if (isLocalFullscreen) {
      exitGameFullscreen();
    }
    onOpenGradebook?.('formatif');
  }, [isLocalFullscreen, exitGameFullscreen, onOpenGradebook]);

  const gameFormContent = (
    <div
      ref={fullscreenRootRef}
      className={
        isLocalFullscreen
          ? 'fixed inset-0 z-[95] w-screen h-screen bg-[#FAF8F2] flex flex-col overflow-hidden'
          : 'space-y-3'
      }
    >
      <div
        className={
          isLocalFullscreen
            ? 'flex-1 min-h-0 flex flex-col bg-[#FAF8F2] overflow-hidden'
            : 'rounded-2xl bg-[#FAF8F2] border border-amber-200/90 shadow-sm overflow-hidden'
        }
      >
        {/* ==================== TOP CONTROL BAR ==================== */}
        <div className="px-4 py-2.5 bg-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="flex flex-wrap items-center gap-2.5 min-w-0">
            <div className="inline-flex items-center gap-1.5 text-sm font-extrabold text-slate-900">
              <Flag className={`w-4 h-4 shrink-0 ${gameMeta.flagColorClass}`} />
              <span>{gameMeta.title}</span>
            </div>
            <span className="text-xs font-semibold text-slate-600 bg-amber-50 border border-amber-200 rounded-md px-2 py-0.5 tabular-nums">
              Ronde {roundNumber} / {totalRoundsPlanned}
            </span>

            {/* Quick 5-game switcher right inside Full Screen Game bar */}
            {isLocalFullscreen && onChangeGameMode && phase !== 'playing' && (
              <div className="inline-flex flex-wrap items-center gap-1 p-0.5 rounded-lg bg-slate-100 border border-slate-200">
                {ALL_GAME_MODES.map((modeKey) => {
                  const m = GAME_MODE_META[modeKey];
                  const active = gameMode === modeKey;
                  return (
                    <button
                      key={modeKey}
                      type="button"
                      onClick={() => onChangeGameMode(modeKey)}
                      className={`px-2 py-1 rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
                        active ? m.activeBtnClass : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {m.shortTitle}
                    </button>
                  );
                })}
              </div>
            )}

            <span className="hidden 2xl:inline text-xs text-slate-500">
              SMPN 2 BIAU · Min. 6/10 Benar = Tuntas · {chapterBankCount} Bank Soal Bab {chapter.chapterNumber}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            {phase === 'playing' || phase === 'paused' ? (
              <>
                <button
                  type="button"
                  onClick={() => setPhase((p) => (p === 'playing' ? 'paused' : 'playing'))}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-950 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer"
                >
                  {phase === 'paused' ? (
                    <>
                      <Play className="w-3.5 h-3.5" />
                      <span>Lanjut</span>
                    </>
                  ) : (
                    <>
                      <Pause className="w-3.5 h-3.5" />
                      <span>Jeda</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleManualFinish}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-900 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Square className="w-3.5 h-3.5" />
                  <span>Akhiri</span>
                </button>
              </>
            ) : null}

            {/* Competition BGM Music Toggle */}
            <button
              type="button"
              onClick={() => setMusicEnabled((v) => !v)}
              title={
                musicEnabled
                  ? 'Matikan Musik Seru Pengiring Lomba'
                  : 'Nyalakan Musik Seru Pengiring Lomba'
              }
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                musicEnabled && soundEnabled
                  ? 'bg-violet-50 hover:bg-violet-100 border-violet-300 text-violet-800'
                  : 'bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-500'
              }`}
            >
              <Music className={`w-3.5 h-3.5 ${musicEnabled && soundEnabled ? 'text-violet-600' : 'text-slate-400'}`} />
              <span>{musicEnabled && soundEnabled ? 'Musik Lomba' : 'Musik Mati'}</span>
            </button>

            {/* Traditional Game Action SFX Toggle (also previews active game sound when turned on) */}
            <button
              type="button"
              onClick={() => {
                setSfxEnabled((prev) => {
                  const next = !prev;
                  if (next && soundEnabled) {
                    playTraditionalGameSfx(gameMode, 'action', true);
                  }
                  return next;
                });
              }}
              title={
                sfxEnabled
                  ? 'Matikan Efek Suara Aksi Game (gebuk bantal, cipratan air, kerupuk, egrang, dll.)'
                  : 'Nyalakan Efek Suara Aksi Game'
              }
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                sfxEnabled && soundEnabled
                  ? 'bg-emerald-50 hover:bg-emerald-100 border-emerald-300 text-emerald-800'
                  : 'bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-500'
              }`}
            >
              <Sparkles className={`w-3.5 h-3.5 ${sfxEnabled && soundEnabled ? 'text-emerald-600' : 'text-slate-400'}`} />
              <span>{sfxEnabled && soundEnabled ? 'Efek Suara' : 'Efek Mati'}</span>
            </button>

            {/* Crowd Applause & Ambience Toggle */}
            <button
              type="button"
              onClick={() => {
                setCrowdCheerEnabled((prev) => {
                  const next = !prev;
                  if (next && soundEnabled) {
                    playCrowdApplause(true, 0.9, 0.75);
                  }
                  return next;
                });
              }}
              title={
                crowdCheerEnabled
                  ? 'Matikan Tepuk Tangan & Sorak Penonton'
                  : 'Nyalakan Tepuk Tangan & Sorak Penonton'
              }
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                crowdCheerEnabled && soundEnabled
                  ? 'bg-amber-50 hover:bg-amber-100 border-amber-300 text-amber-800'
                  : 'bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-500'
              }`}
            >
              <Users className={`w-3.5 h-3.5 ${crowdCheerEnabled && soundEnabled ? 'text-amber-600' : 'text-slate-400'}`} />
              <span className="hidden sm:inline">{crowdCheerEnabled && soundEnabled ? 'Penonton' : 'Sunyi'}</span>
            </button>

            {/* Quick SFX Preview Button for the active traditional game */}
            <button
              type="button"
              onClick={() => {
                if (!soundEnabled && onToggleSound) {
                  onToggleSound();
                }
                if (!sfxEnabled) {
                  setSfxEnabled(true);
                }
                playTraditionalGameSfx(gameMode, 'action', true);
              }}
              title={`Tes efek suara ${gameMeta.shortTitle}`}
              className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-800 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5 text-sky-600" />
              <span className="hidden sm:inline">Tes Efek</span>
            </button>

            {isLocalFullscreen && onToggleSound && (
              <button
                type="button"
                onClick={onToggleSound}
                title={soundEnabled ? 'Matikan Efek Suara Game' : 'Aktifkan Efek Suara Game'}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
              >
                {soundEnabled ? (
                  <Volume2 className="w-3.5 h-3.5 text-emerald-600" />
                ) : (
                  <VolumeX className="w-3.5 h-3.5 text-slate-400" />
                )}
                <span className="hidden sm:inline">{soundEnabled ? 'Suara' : 'Mati'}</span>
              </button>
            )}

            {/* Top Scores Leaderboard Toggle */}
            <button
              type="button"
              onClick={() => setShowLeaderboard((v) => !v)}
              title="Lihat Peringkat Nilai Tertinggi Siswa"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                showLeaderboard
                  ? 'bg-amber-500 border-amber-600 text-white shadow-xs'
                  : 'bg-amber-50 hover:bg-amber-100 border-amber-300 text-amber-900'
              }`}
            >
              <Crown className={`w-3.5 h-3.5 ${showLeaderboard ? 'text-white' : 'text-amber-600'}`} />
              <span>Peringkat</span>
              {leaderboardEntries.length > 0 && (
                <span
                  className={`text-[10px] font-black px-1.5 py-0.2 rounded-full tabular-nums ${
                    showLeaderboard ? 'bg-white/25 text-white' : 'bg-amber-200 text-amber-950'
                  }`}
                >
                  {leaderboardEntries.length}
                </span>
              )}
            </button>

            {onOpenGradebook && (
              <button
                type="button"
                onClick={handleOpenGradebookSafe}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors whitespace-nowrap cursor-pointer"
              >
                <BookOpenCheck className="w-3.5 h-3.5" />
                <span>Rekap Formatif</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setArenaCostume((c) => (c === 'adat_buol' ? 'modern' : 'adat_buol'))}
              title="Ganti kostum 3D JOE & JORA di arena game"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-300/80 text-amber-900 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-600" />
              <span>{arenaCostume === 'adat_buol' ? 'Adat Buol 3D' : 'Modern 3D'}</span>
            </button>

            <button
              type="button"
              onClick={toggleGameFullscreen}
              title={
                isLocalFullscreen
                  ? 'Keluar dari Mode Full Screen Game (Esc)'
                  : 'Tampilkan khusus Form Game ini saja dalam Mode Full Screen Layar Penuh'
              }
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer shadow-xs ${
                isLocalFullscreen
                  ? 'bg-slate-900 hover:bg-slate-800 text-white'
                  : 'bg-sky-600 hover:bg-sky-500 text-white'
              }`}
            >
              {isLocalFullscreen ? (
                <Minimize2 className="w-3.5 h-3.5" />
              ) : (
                <Maximize2 className="w-3.5 h-3.5" />
              )}
              <span>{isLocalFullscreen ? 'Keluar Full Screen' : 'Full Screen Game'}</span>
            </button>
          </div>
        </div>

        {/* ==================== 3D SCHOOLYARD ARENA (EXACT 3D JOE & JORA) ==================== */}
        <div
          className={
            isLocalFullscreen
              ? 'flex-1 min-h-0 p-3 sm:p-4 flex flex-col gap-3 overflow-y-auto'
              : 'p-3 sm:p-4 space-y-3'
          }
        >
          {/* ==================== COLLAPSIBLE TOP SCORES LEADERBOARD PANEL ==================== */}
          {showLeaderboard && (
            <div className="rounded-2xl bg-white border-2 border-amber-300 shadow-sm p-4 space-y-3 shrink-0">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-amber-100">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-amber-100 border border-amber-300 flex items-center justify-center shrink-0">
                    <Crown className="w-4 h-4 text-amber-600" />
                  </div>
                  <div>
                    <h4 className="text-sm font-extrabold text-slate-900">
                      Papan Peringkat Nilai Tertinggi · {selectedRoster ? `Kelas ${selectedRoster.className}` : 'Semua Kelas'}
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      Diurutkan otomatis dari capaian tertinggi hasil lomba formatif 3D JOE &amp; JORA (SMPN 2 BIAU)
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-100 border border-slate-200 text-[11px] font-bold">
                    <button
                      type="button"
                      onClick={() => setLeaderboardScope('chapter')}
                      className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors ${
                        leaderboardScope === 'chapter'
                          ? 'bg-amber-500 text-white'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Bab {chapter.chapterNumber}
                    </button>
                    <button
                      type="button"
                      onClick={() => setLeaderboardScope('all')}
                      className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors ${
                        leaderboardScope === 'all'
                          ? 'bg-amber-500 text-white'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Semua Bab
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowLeaderboard(false)}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                  >
                    Tutup
                  </button>
                </div>
              </div>

              {leaderboardEntries.length === 0 ? (
                <div className="py-6 text-center text-xs text-slate-500 font-medium">
                  Belum ada catatan nilai lomba untuk {leaderboardScope === 'chapter' ? `Bab ${chapter.chapterNumber}` : 'kelas ini'}. Mulai lomba agar peringkat siswa langsung muncul!
                </div>
              ) : (
                <div className="space-y-3">
                  {/* Top 3 Podium Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {leaderboardEntries.slice(0, 3).map((entry, idx) => {
                      const medal =
                        idx === 0
                          ? {
                              label: 'Peringkat #1',
                              card: 'bg-amber-50 border-amber-300',
                              badge: 'bg-amber-500 text-white',
                              score: 'text-amber-700',
                            }
                          : idx === 1
                          ? {
                              label: 'Peringkat #2',
                              card: 'bg-slate-50 border-slate-300',
                              badge: 'bg-slate-500 text-white',
                              score: 'text-slate-700',
                            }
                          : {
                              label: 'Peringkat #3',
                              card: 'bg-orange-50/70 border-orange-300',
                              badge: 'bg-orange-500 text-white',
                              score: 'text-orange-700',
                            };
                      return (
                        <div
                          key={entry.studentId}
                          className={`rounded-xl border p-3 flex items-center justify-between gap-2 ${medal.card}`}
                        >
                          <div className="min-w-0">
                            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-black uppercase ${medal.badge}`}>
                              <Award className="w-3 h-3" />
                              {medal.label}
                            </span>
                            <div className="text-sm font-extrabold text-slate-900 truncate mt-1">
                              {entry.studentName}
                            </div>
                            <div className="text-[11px] text-slate-500 truncate">
                              {FORMATIVE_SOURCE_LABELS[entry.source]}
                            </div>
                          </div>
                          <div className="text-right shrink-0">
                            <div className={`text-xl font-black font-mono tabular-nums ${medal.score}`}>
                              {entry.bestPercent}%
                            </div>
                            <div className="text-[11px] font-bold text-slate-600 tabular-nums">
                              {entry.bestCorrect}/{entry.bestTotal} benar
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Full Top 10 Table */}
                  {leaderboardEntries.length > 3 && (
                    <div className="overflow-x-auto rounded-xl border border-slate-200">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="bg-slate-50 text-slate-500 border-b border-slate-200">
                            <th className="py-2 px-3 font-bold w-12">Rank</th>
                            <th className="py-2 px-3 font-bold">Nama Siswa</th>
                            <th className="py-2 px-3 font-bold">Lomba Terbaik</th>
                            <th className="py-2 px-3 font-bold text-right">Benar</th>
                            <th className="py-2 px-3 font-bold text-right">Nilai</th>
                            <th className="py-2 px-3 font-bold text-right">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {leaderboardEntries.slice(0, 10).map((entry, idx) => (
                            <tr key={entry.studentId} className="hover:bg-amber-50/40">
                              <td className="py-2 px-3 font-black font-mono tabular-nums text-slate-700">
                                #{idx + 1}
                              </td>
                              <td className="py-2 px-3 font-bold text-slate-900">
                                {entry.studentName}
                              </td>
                              <td className="py-2 px-3 text-slate-600">
                                {FORMATIVE_SOURCE_LABELS[entry.source]}
                                {leaderboardScope === 'all' ? ` · Bab ${entry.chapterNumber}` : ''}
                              </td>
                              <td className="py-2 px-3 text-right font-mono tabular-nums font-bold text-slate-700">
                                {entry.bestCorrect}/{entry.bestTotal}
                              </td>
                              <td className="py-2 px-3 text-right font-mono tabular-nums font-black text-slate-900">
                                {entry.bestPercent}%
                              </td>
                              <td className="py-2 px-3 text-right">
                                <span
                                  className={`inline-block px-2 py-0.5 rounded text-[10px] font-extrabold ${
                                    entry.isTuntas
                                      ? 'bg-emerald-100 text-emerald-800'
                                      : 'bg-amber-100 text-amber-800'
                                  }`}
                                >
                                  {entry.isTuntas ? 'Tuntas' : 'Bimbingan'}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          <div
            className={`relative w-full rounded-2xl overflow-hidden border-2 border-slate-800/80 shadow-md select-none shrink-0 ${
              isLocalFullscreen
                ? 'h-[43vh] min-h-[250px] max-h-[460px]'
                : isFullscreen
                ? 'h-64 sm:h-72 md:h-80'
                : 'h-56 sm:h-64 md:h-72'
            }`}
          >
            {/* Live 3D Three.js Stage with Exact JOE & JORA Models (All 10 Competition Games) */}
            <Suspense
              fallback={
                <div className="w-full h-full bg-slate-900 flex flex-col items-center justify-center gap-2 text-slate-300">
                  <Loader2 className="w-6 h-6 animate-spin text-amber-400" />
                  <span className="text-xs font-bold">Memuat arena 3D JOE &amp; JORA...</span>
                </div>
              }
            >
              {gameMode === 'panjat_pinang' ? (
                <PanjatPinangStage3D
                  phase={phase}
                  blueProgress={blueClimbProgress}
                  redProgress={redClimbProgress}
                  blueReaction={blueSide?.animReaction ?? 'pulling'}
                  redReaction={redSide?.animReaction ?? 'pulling'}
                  winnerSide={finishedWinnerSide}
                  costumeMode={arenaCostume}
                />
              ) : gameMode === 'makan_kerupuk' ? (
                <MakanKerupukStage3D
                  phase={phase}
                  blueProgress={blueClimbProgress}
                  redProgress={redClimbProgress}
                  blueReaction={blueSide?.animReaction ?? 'pulling'}
                  redReaction={redSide?.animReaction ?? 'pulling'}
                  winnerSide={finishedWinnerSide}
                  costumeMode={arenaCostume}
                />
              ) : gameMode === 'balap_karung' ? (
                <BalapKarungStage3D
                  phase={phase}
                  blueProgress={blueClimbProgress}
                  redProgress={redClimbProgress}
                  blueReaction={blueSide?.animReaction ?? 'pulling'}
                  redReaction={redSide?.animReaction ?? 'pulling'}
                  winnerSide={finishedWinnerSide}
                  costumeMode={arenaCostume}
                />
              ) : gameMode === 'gebuk_bantal' ? (
                <GebukBantalStage3D
                  phase={phase}
                  balancePosition={ropePosition}
                  blueReaction={blueSide?.animReaction ?? 'pulling'}
                  redReaction={redSide?.animReaction ?? 'pulling'}
                  winnerSide={finishedWinnerSide}
                  costumeMode={arenaCostume}
                />
              ) : gameMode === 'dayung_perahu' ? (
                <DayungPerahuStage3D
                  phase={phase}
                  blueProgress={blueClimbProgress}
                  redProgress={redClimbProgress}
                  blueReaction={blueSide?.animReaction ?? 'pulling'}
                  redReaction={redSide?.animReaction ?? 'pulling'}
                  winnerSide={finishedWinnerSide}
                  costumeMode={arenaCostume}
                />
              ) : gameMode === 'balap_egrang' ? (
                <BalapEgrangStage3D
                  phase={phase}
                  blueProgress={blueClimbProgress}
                  redProgress={redClimbProgress}
                  blueReaction={blueSide?.animReaction ?? 'pulling'}
                  redReaction={redSide?.animReaction ?? 'pulling'}
                  winnerSide={finishedWinnerSide}
                  costumeMode={arenaCostume}
                />
              ) : gameMode === 'kelereng_sendok' ? (
                <KelerengSendokStage3D
                  phase={phase}
                  blueProgress={blueClimbProgress}
                  redProgress={redClimbProgress}
                  blueReaction={blueSide?.animReaction ?? 'pulling'}
                  redReaction={redSide?.animReaction ?? 'pulling'}
                  winnerSide={finishedWinnerSide}
                  costumeMode={arenaCostume}
                />
              ) : gameMode === 'paku_botol' ? (
                <PakuBotolStage3D
                  phase={phase}
                  blueProgress={blueClimbProgress}
                  redProgress={redClimbProgress}
                  blueReaction={blueSide?.animReaction ?? 'pulling'}
                  redReaction={redSide?.animReaction ?? 'pulling'}
                  winnerSide={finishedWinnerSide}
                  costumeMode={arenaCostume}
                />
              ) : gameMode === 'balap_bakiak' ? (
                <BalapBakiakStage3D
                  phase={phase}
                  blueProgress={blueClimbProgress}
                  redProgress={redClimbProgress}
                  blueReaction={blueSide?.animReaction ?? 'pulling'}
                  redReaction={redSide?.animReaction ?? 'pulling'}
                  winnerSide={finishedWinnerSide}
                  costumeMode={arenaCostume}
                />
              ) : (
                <TugOfWarStage3D
                  phase={phase}
                  ropePosition={ropePosition}
                  blueReaction={blueSide?.animReaction ?? 'pulling'}
                  redReaction={redSide?.animReaction ?? 'pulling'}
                  winnerSide={finishedWinnerSide}
                  costumeMode={arenaCostume}
                />
              )}
            </Suspense>

            {/* Top Center Scoreboard HUD (solid surface, zero backdrop-blur over WebGL) */}
            <div className="absolute top-2.5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 sm:gap-2 max-w-[96%]">
              <div className="flex items-center gap-2 px-3 sm:px-4 py-1.5 rounded-xl bg-blue-600 border border-blue-300/80 text-white shadow-md">
                <Flag className="w-3.5 h-3.5 shrink-0 hidden sm:block" />
                <span className="text-xs sm:text-sm font-bold truncate max-w-[90px] sm:max-w-[140px]">
                  {blueSide?.studentName ?? 'Tim Biru (JOE)'}
                </span>
                <span className="text-sm sm:text-base font-black font-mono tabular-nums pl-1">
                  {isProgressRace
                    ? `${blueSide?.correctCount ?? 0}/${blueSide?.questions.length ?? questionCount}`
                    : blueSide?.score ?? 0}
                </span>
              </div>

              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-600 text-white shadow-md">
                <Timer className="w-4 h-4 text-amber-400 shrink-0" />
                <span className="text-sm sm:text-base font-black font-mono tabular-nums text-amber-300">
                  {formatClock(matchSecondsLeft)}
                </span>
              </div>

              <div className="flex items-center gap-2 px-3 sm:px-4 py-1.5 rounded-xl bg-rose-600 border border-rose-300/80 text-white shadow-md">
                <span className="text-sm sm:text-base font-black font-mono tabular-nums pr-1">
                  {isProgressRace
                    ? `${redSide?.correctCount ?? 0}/${redSide?.questions.length ?? questionCount}`
                    : redSide?.score ?? 0}
                </span>
                <span className="text-xs sm:text-sm font-bold truncate max-w-[90px] sm:max-w-[140px]">
                  {redSide?.studentName ?? 'Tim Merah (JORA)'}
                </span>
                <Flag className="w-3.5 h-3.5 shrink-0 hidden sm:block" />
              </div>
            </div>

            {/* Instant Reaction Callouts Over JOE (Left) & JORA (Right) */}
            <AnimatePresence>
              {phase === 'playing' && blueSide?.animReaction === 'cheer' && (
                <motion.div
                  key="joe-cheer"
                  initial={{ opacity: 0, y: 8, scale: 0.85 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8 }}
                  className="absolute top-14 left-6 sm:left-16 z-20 px-3 py-1 rounded-lg bg-blue-600 border border-blue-200 text-white text-xs font-black tracking-wide shadow-md pointer-events-none"
                >
                  {gameMeta.cheerBlue}
                </motion.div>
              )}
              {phase === 'playing' && blueSide?.animReaction === 'slip' && (
                <motion.div
                  key="joe-slip"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="absolute top-14 left-6 sm:left-16 z-20 px-3 py-1 rounded-lg bg-amber-400 border border-amber-700 text-slate-950 text-xs font-black tracking-wide shadow-md pointer-events-none"
                >
                  {gameMeta.slipBlue}
                </motion.div>
              )}
              {phase === 'playing' && redSide?.animReaction === 'cheer' && (
                <motion.div
                  key="jora-cheer"
                  initial={{ opacity: 0, y: 8, scale: 0.85 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8 }}
                  className="absolute top-14 right-6 sm:right-16 z-20 px-3 py-1 rounded-lg bg-rose-600 border border-rose-200 text-white text-xs font-black tracking-wide shadow-md pointer-events-none"
                >
                  {gameMeta.cheerRed}
                </motion.div>
              )}
              {phase === 'playing' && redSide?.animReaction === 'slip' && (
                <motion.div
                  key="jora-slip"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="absolute top-14 right-6 sm:right-16 z-20 px-3 py-1 rounded-lg bg-amber-400 border border-amber-700 text-slate-950 text-xs font-black tracking-wide shadow-md pointer-events-none"
                >
                  {gameMeta.slipRed}
                </motion.div>
              )}
              {phase === 'finished' && gameMode === 'gebuk_bantal' && (finishedWinnerSide === 'blue' || finishedWinnerSide === 'red') && (
                <motion.div
                  key="splash-callout"
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute bottom-11 left-1/2 -translate-x-1/2 z-20 px-4 py-1.5 rounded-xl bg-sky-600 border-2 border-white text-white text-xs sm:text-sm font-black tracking-wide shadow-lg pointer-events-none whitespace-nowrap"
                >
                  {finishedWinnerSide === 'blue'
                    ? 'BYURRR! JORA TERJATUH KE KOLAM AIR!'
                    : 'BYURRR! JOE TERJATUH KE KOLAM AIR!'}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Bottom Center Progress / Balance HUD */}
            {isProgressRace ? (
              <div className="absolute bottom-2 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2.5 px-3.5 py-1 rounded-full bg-white border border-slate-300 shadow text-[11px] font-extrabold tabular-nums">
                <span className="text-blue-700">
                  JOE {Math.round(blueClimbProgress * 100)}%
                </span>
                <span className="text-slate-300">|</span>
                <span className="text-emerald-700">
                  {gameMeta.progressLabel} · Tuntas 60% (6/10)
                </span>
                <span className="text-slate-300">|</span>
                <span className="text-rose-700">
                  JORA {Math.round(redClimbProgress * 100)}%
                </span>
              </div>
            ) : (
              <div className="absolute bottom-2 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-slate-300 shadow">
                <span className="text-[11px] font-black text-blue-700">B</span>
                <div className="relative w-28 sm:w-40 h-2.5 rounded-full bg-slate-200 overflow-hidden">
                  <div
                    className="absolute inset-y-0 left-0 bg-blue-500 transition-all duration-300"
                    style={{ width: `${meterPercent}%` }}
                  />
                  <div
                    className="absolute inset-y-0 right-0 bg-rose-500 transition-all duration-300"
                    style={{ width: `${100 - meterPercent}%` }}
                  />
                  <div
                    className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-2.5 h-3.5 rounded-sm bg-amber-300 border border-slate-800 shadow transition-all duration-300"
                    style={{ left: `${meterPercent}%` }}
                  />
                </div>
                <span className="text-[11px] font-black text-rose-700">M</span>
              </div>
            )}

            {/* Pause Curtain (Solid rgba overlay, zero backdrop-blur over WebGL) */}
            {phase === 'paused' && (
              <div className="absolute inset-0 z-30 bg-slate-950/75 flex flex-col items-center justify-center gap-3 text-white">
                <div className="text-lg font-extrabold">Permainan Dijeda</div>
                <button
                  type="button"
                  onClick={() => setPhase('playing')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-sm font-extrabold cursor-pointer shadow"
                >
                  <Play className="w-4 h-4" />
                  <span>Lanjutkan Duel</span>
                </button>
              </div>
            )}
          </div>

          {/* ==================== PHASE: SETUP / CLASS QUEUE LOBBY ==================== */}
          {phase === 'setup' && (
            <div className="rounded-2xl bg-white border border-slate-200 p-4 sm:p-5 space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                <div>
                  <h4 className="text-sm sm:text-base font-extrabold text-slate-900">
                    Pengaturan Evaluasi Formatif Adil & Acak (35+ Siswa)
                  </h4>
                  <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                    Setiap siswa mendapat <span className="font-bold text-slate-800">{questionCount} soal acak berbeda</span> dengan bobot kesukaran setara ({questionCount === 10 ? '3 Mudah · 4 Sedang · 3 Menantang' : '2 Mudah · 2 Sedang · 1 Menantang'}). Soal tertutup otomatis setelah <span className="font-bold text-slate-800">{readSeconds} detik</span>. Menjawab <span className="font-bold text-emerald-700">minimal {Math.ceil((questionCount * FORMATIVE_PASS_THRESHOLD) / 100)} dari {questionCount} soal benar ({FORMATIVE_PASS_THRESHOLD}%) = Tuntas</span> dan langsung tercatat ke <span className="font-bold text-emerald-700">Buku Nilai Formatif</span>.
                  </p>
                </div>
                {selectedRoster && (
                  <div className="shrink-0 text-right">
                    <div className="text-xs font-bold text-slate-500">
                      Progres Kelas {selectedRoster.className} · Bab {chapter.chapterNumber}
                    </div>
                    <div className="text-lg font-black text-emerald-700 tabular-nums">
                      {assessedStudentIds.size} / {selectedRoster.students.length} Siswa Tercatat
                    </div>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {/* Class Selector */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-sky-600" />
                    <span>Pilih Kelas (Data Siswa)</span>
                  </label>
                  <select
                    value={selectedRoster?.id ?? ''}
                    onChange={(e) => setSelectedClassId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-300 text-xs sm:text-sm font-semibold text-slate-800 focus:outline-none focus:border-sky-500"
                  >
                    {sortedRosters.length === 0 ? (
                      <option value="">Mode Tamu (Belum ada Data Kelas)</option>
                    ) : (
                      sortedRosters.map((r) => (
                        <option key={r.id} value={r.id}>
                          Kelas {r.className} ({r.students.length} siswa)
                        </option>
                      ))
                    )}
                  </select>
                </div>

                {/* Blue Student Selector */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-blue-700 flex items-center gap-1.5">
                    <Flag className="w-3.5 h-3.5" />
                    <span>Tim Biru (JOE · Tombol A S D F)</span>
                  </label>
                  {selectedRoster && selectedRoster.students.length > 0 ? (
                    <select
                      value={blueStudentId}
                      onChange={(e) => setBlueStudentId(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-blue-50/60 border border-blue-300 text-xs sm:text-sm font-semibold text-slate-900 focus:outline-none focus:border-blue-500"
                    >
                      {selectedRoster.students.map((st) => (
                        <option key={st.id} value={st.id}>
                          {st.number}. {st.name} {assessedStudentIds.has(st.id) ? '(Sudah Dinilai)' : '(Belum)'}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      value={customBlueName}
                      onChange={(e) => setCustomBlueName(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-blue-50/60 border border-blue-300 text-xs sm:text-sm font-semibold text-slate-900"
                      placeholder="Nama Siswa Tim Biru"
                    />
                  )}
                </div>

                {/* Red Student Selector */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-rose-700 flex items-center gap-1.5">
                    <Flag className="w-3.5 h-3.5" />
                    <span>Tim Merah (JORA · Tombol J K L ;)</span>
                  </label>
                  {selectedRoster && selectedRoster.students.length > 0 ? (
                    <select
                      value={redStudentId}
                      onChange={(e) => setRedStudentId(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-rose-50/60 border border-rose-300 text-xs sm:text-sm font-semibold text-slate-900 focus:outline-none focus:border-rose-500"
                    >
                      {selectedRoster.students.map((st) => (
                        <option key={st.id} value={st.id}>
                          {st.number}. {st.name} {assessedStudentIds.has(st.id) ? '(Sudah Dinilai)' : '(Belum)'}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <input
                      type="text"
                      value={customRedName}
                      onChange={(e) => setCustomRedName(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-rose-50/60 border border-rose-300 text-xs sm:text-sm font-semibold text-slate-900"
                      placeholder="Nama Siswa Tim Merah"
                    />
                  )}
                </div>
              </div>

              {/* Timer & Fair Question Settings Row */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-2.5 space-y-1">
                  <div className="text-[11px] font-bold text-slate-600 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-sky-600" />
                    <span>Soal Terbuka</span>
                  </div>
                  <select
                    value={readSeconds}
                    onChange={(e) => setReadSeconds(Number(e.target.value))}
                    className="w-full bg-white border border-slate-300 rounded-lg px-2 py-1 text-xs font-bold text-slate-800"
                  >
                    <option value={5}>5 detik lalu tutup</option>
                    <option value={7}>7 detik lalu tutup</option>
                    <option value={9}>9 detik lalu tutup</option>
                    <option value={12}>12 detik lalu tutup</option>
                  </select>
                </div>

                <div className="rounded-xl bg-slate-50 border border-slate-200 p-2.5 space-y-1">
                  <div className="text-[11px] font-bold text-slate-600 flex items-center gap-1">
                    <Timer className="w-3.5 h-3.5 text-amber-600" />
                    <span>Waktu Menjawab</span>
                  </div>
                  <select
                    value={answerSeconds}
                    onChange={(e) => setAnswerSeconds(Number(e.target.value))}
                    className="w-full bg-white border border-slate-300 rounded-lg px-2 py-1 text-xs font-bold text-slate-800"
                  >
                    <option value={5}>5 detik</option>
                    <option value={6}>6 detik</option>
                    <option value={8}>8 detik</option>
                    <option value={10}>10 detik</option>
                  </select>
                </div>

                <div className="rounded-xl bg-slate-50 border border-slate-200 p-2.5 space-y-1">
                  <div className="text-[11px] font-bold text-slate-600 flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Jumlah Soal / Siswa</span>
                  </div>
                  <select
                    value={questionCount}
                    onChange={(e) => setQuestionCount(Number(e.target.value) as 10 | 5)}
                    className="w-full bg-white border border-slate-300 rounded-lg px-2 py-1 text-xs font-bold text-slate-800"
                  >
                    <option value={10}>10 Soal (Standar Adil)</option>
                    <option value={5}>5 Soal (Kilat)</option>
                  </select>
                </div>

                <div className="rounded-xl bg-slate-50 border border-slate-200 p-2.5 space-y-1">
                  <div className="text-[11px] font-bold text-slate-600 flex items-center gap-1">
                    <Lock className="w-3.5 h-3.5 text-indigo-600" />
                    <span>Mode Kunci Opsi</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAllowAnswerWhileReading((v) => !v)}
                    className={`w-full px-2 py-1 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                      allowAnswerWhileReading
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                        : 'bg-amber-50 border-amber-300 text-amber-900'
                    }`}
                  >
                    {allowAnswerWhileReading ? 'Boleh Jawab Cepat' : 'Baca Dulu Baru Jawab'}
                  </button>
                </div>
              </div>

              {/* Compact Top 3 Peringkat Nilai Tertinggi Strip in Setup Lobby */}
              {leaderboardEntries.length > 0 && !showLeaderboard && (
                <div className="rounded-xl bg-amber-50/70 border border-amber-200 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="inline-flex items-center gap-1 font-extrabold text-amber-800">
                      <Crown className="w-3.5 h-3.5 text-amber-600" />
                      <span>Top 3 Tertinggi:</span>
                    </span>
                    {leaderboardEntries.slice(0, 3).map((entry, idx) => (
                      <span
                        key={entry.studentId}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-amber-200 font-bold text-slate-800 tabular-nums"
                      >
                        <span className="text-amber-600 font-black">#{idx + 1}</span>
                        <span className="max-w-[120px] truncate">{entry.studentName}</span>
                        <span className="text-emerald-700 font-mono">{entry.bestPercent}%</span>
                      </span>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowLeaderboard(true)}
                    className="text-xs font-extrabold text-amber-800 hover:text-amber-950 underline cursor-pointer"
                  >
                    Lihat Semua Peringkat
                  </button>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <button
                  type="button"
                  onClick={pickNextUnassessedPair}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                  <span>Pilih Otomatis 2 Siswa Berikutnya</span>
                </button>

                <button
                  type="button"
                  onClick={() => startDuel()}
                  className={`inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-white text-sm font-extrabold shadow-sm transition-colors cursor-pointer ${gameMeta.startBtnClass}`}
                >
                  <Play className="w-4 h-4" />
                  <span>
                    Mulai {gameMeta.obsPrefix} ({questionCount} Soal Adil)
                  </span>
                </button>
              </div>
            </div>
          )}

          {/* ==================== PHASE: PLAYING / PAUSED — SIDE-BY-SIDE QUESTION PANELS ==================== */}
          {(phase === 'playing' || phase === 'paused') && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              {renderSideCard(blueSide, 'blue')}
              {renderSideCard(redSide, 'red')}
            </div>
          )}

          {/* ==================== PHASE: FINISHED — VICTORY & AUTO-SAVED FORMATIVE SUMMARY ==================== */}
          {phase === 'finished' && blueSide && redSide && (
            <div className="rounded-2xl bg-white border border-emerald-200 p-4 sm:p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-amber-100 border border-amber-300 flex items-center justify-center shrink-0">
                    <Trophy className="w-6 h-6 text-amber-600" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-emerald-700">
                      Lomba Selesai · Penilaian Formatif Otomatis Tercatat
                    </div>
                    <h4 className="text-base sm:text-lg font-extrabold text-slate-900">
                      {finishedWinnerSide === 'blue'
                        ? gameMeta.loserSplashNote
                          ? `Juara Gebuk Bantal 3D: JOE · ${blueSide.studentName}! (JORA jatuh ke air!)`
                          : `Juara ${gameMeta.obsPrefix}: JOE · ${blueSide.studentName}!`
                        : finishedWinnerSide === 'red'
                        ? gameMeta.loserSplashNote
                          ? `Juara Gebuk Bantal 3D: JORA · ${redSide.studentName}! (JOE jatuh ke air!)`
                          : `Juara ${gameMeta.obsPrefix}: JORA · ${redSide.studentName}!`
                        : 'Hasil Seri Sengit! JOE & JORA Sama Kuat!'}
                    </h4>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {selectedRoster && remainingUnassessedCount > 0 && (
                    <button
                      type="button"
                      onClick={handleStartNextClassPair}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs sm:text-sm font-extrabold cursor-pointer"
                    >
                      <Play className="w-4 h-4" />
                      <span>Pasangan Siswa Berikutnya ({remainingUnassessedCount} tersisa)</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setPhase('setup')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Pilih Siswa Lain</span>
                  </button>
                  {onOpenGradebook && (
                    <button
                      type="button"
                      onClick={handleOpenGradebookSafe}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                    >
                      <BookOpenCheck className="w-3.5 h-3.5" />
                      <span>Buka Buku Nilai Formatif</span>
                    </button>
                  )}
                </div>
              </div>

              {savedNotice && (
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs font-semibold text-emerald-900 flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{savedNotice}</span>
                </div>
              )}

              {/* Per-student Diagnostic Breakdown */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {[
                  { side: blueSide, label: 'Tim Biru (JOE)', accent: 'border-blue-200 bg-blue-50/40', titleColor: 'text-blue-800' },
                  { side: redSide, label: 'Tim Merah (JORA)', accent: 'border-rose-200 bg-rose-50/40', titleColor: 'text-rose-800' },
                ].map(({ side, label, accent, titleColor }) => {
                  const total = Math.max(1, side.questions.length);
                  const pct = Math.round((side.correctCount / total) * 100);
                  const { isTuntas } = deriveKktpLevelFromPercent(pct, FORMATIVE_PASS_THRESHOLD);
                  const missedTags = Array.from(
                    new Set(side.logs.filter((l) => !l.correct).map((l) => l.indicatorTag))
                  );
                  return (
                    <div key={label} className={`rounded-xl border p-3.5 space-y-2 ${accent}`}>
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <div className={`text-xs font-bold ${titleColor}`}>{label}</div>
                          <div className="text-sm font-extrabold text-slate-900">{side.studentName}</div>
                        </div>
                        <div className="text-right">
                          <div className="text-lg font-black font-mono tabular-nums text-slate-900">
                            {side.correctCount}/{total} ({pct}%)
                          </div>
                          <div
                            className={`text-xs font-extrabold ${
                              isTuntas ? 'text-emerald-700' : 'text-amber-700'
                            }`}
                          >
                            {isTuntas ? 'Tuntas KKTP (≥ 60%)' : 'Perlu Bimbingan (< 60%)'}
                          </div>
                        </div>
                      </div>
                      <div className="text-xs text-slate-700">
                        <span className="font-bold">Bagian perlu diperkuat: </span>
                        {missedTags.length > 0
                          ? missedTags.join(' · ')
                          : 'Semua indikator soal dikuasai dengan sangat baik!'}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Live Updated Top 3 Podium right on Victory Summary */}
              {leaderboardEntries.length > 0 && !showLeaderboard && (
                <div className="rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="inline-flex items-center gap-1 font-extrabold text-amber-900">
                      <Crown className="w-3.5 h-3.5 text-amber-600" />
                      <span>Peringkat Tertinggi Saat Ini:</span>
                    </span>
                    {leaderboardEntries.slice(0, 3).map((entry, idx) => (
                      <span
                        key={entry.studentId}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-amber-200 font-bold text-slate-800 tabular-nums"
                      >
                        <span className="text-amber-600 font-black">#{idx + 1}</span>
                        <span className="max-w-[120px] truncate">{entry.studentName}</span>
                        <span className="text-emerald-700 font-mono">{entry.bestPercent}%</span>
                      </span>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowLeaderboard(true)}
                    className="text-xs font-extrabold text-amber-800 hover:text-amber-950 underline cursor-pointer"
                  >
                    Buka Papan Peringkat
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );

  if (isLocalFullscreen && typeof document !== 'undefined') {
    return createPortal(gameFormContent, document.body);
  }

  return gameFormContent;
};
