import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { lazyWithRetry } from './lib/lazyWithRetry';
import {
  Award,
  BarChart3,
  BookOpen,
  Camera,
  CameraOff,
  ChevronDown,
  ChevronUp,
  Clapperboard,
  ClipboardCheck,
  DoorOpen,
  ExternalLink,
  FileText,
  Film,
  GraduationCap,
  LayoutGrid,
  ListMusic,
  Loader2,
  LogIn,
  LogOut,
  MessageCircleHeart,
  Mic,
  MicOff,
  Moon,
  Music,
  NotebookPen,
  PhoneOff,
  Play,
  Presentation,
  Radio,
  Scale,
  ShieldCheck,
  Sparkles,
  Sun,
  Swords,
  Trophy,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import { useAppThemeMode, type AppThemeMode } from './lib/themeMode';
import {
  CURRICULUM_CHAPTERS,
  ROBOT_TASK_LABELS,
  buildChapterSlides,
  type ChapterData,
  type RobotTaskMode,
} from './data/curriculum';
import {
  buildOnDemandChapters,
  getDisplayGradeNumber,
  inferEducationLevelFromText,
  inferSubjectIdFromName,
  type EducationLevel,
  type SubjectId,
} from './data/subjectCatalog';
import { ICE_BREAKING_GAMES, type IceBreakingGame } from './data/iceBreaking';
import {
  computeAttendanceCounts,
  findClassByQuery,
  findStudentInRoster,
  getAttendanceRecordKey,
  getTodayDateKey,
  loadAttendanceMap,
  loadClassRosters,
  saveAttendanceMap,
  saveClassRosters,
  type AttendanceStatus,
  type ClassRoster,
  type DailyAttendanceRecord,
} from './data/classroomData';
import {
  CLASSROOM_MUSIC_TRACKS,
  getEnabledMusicTracks,
  getMusicTrackById,
  loadMusicSettings,
  resolveMusicTrackId,
  saveMusicSettings,
  type ClassroomMusicSettings,
  type ClassroomMusicTrack,
  type MusicTrackId,
} from './data/classroomMusic';
import {
  clearTeacherVoiceProfile,
  loadTeacherVoiceProfile,
  saveTeacherVoiceProfile,
  type TeacherVoiceProfile,
} from './lib/voicePrint';
import {
  RobotStage3D,
  type RobotCastMode,
  type RobotCostumeMode,
} from './components/RobotStage3D';
import type { LastMarkedStudentInfo } from './components/AttendanceBoard';
import {
  JarvisHudOverlays,
  type ActiveClassTimer,
  type PickedStudentSpotlight,
  type RandomPickPurpose,
} from './components/JarvisHudOverlays';
import { FaseDCompetencyHud } from './components/FaseDCompetencyHud';
import type { IceBreakingScrollCommand } from './components/IceBreakingVideoModal';
import {
  ICE_BREAKING_VIDEOS,
  findIceBreakingVideoByQuery,
} from './data/iceBreakingVideos';
import { CameraPiP } from './components/CameraPiP';
import type { StageCeremonyRecipient } from './components/StudentCertificateModal';

const SlideBoard = lazyWithRetry(() =>
  import('./components/SlideBoard').then((m) => ({ default: m.SlideBoard }))
);
const AttendanceBoard = lazyWithRetry(() =>
  import('./components/AttendanceBoard').then((m) => ({ default: m.AttendanceBoard }))
);
const ClassRosterModal = lazyWithRetry(() =>
  import('./components/ClassRosterModal').then((m) => ({ default: m.ClassRosterModal }))
);
const VoiceEnrollmentModal = lazyWithRetry(() =>
  import('./components/VoiceEnrollmentModal').then((m) => ({ default: m.VoiceEnrollmentModal }))
);
const TeacherGuideCard = lazyWithRetry(() =>
  import('./components/TeacherGuideCard').then((m) => ({ default: m.TeacherGuideCard }))
);
const TeacherDashboardModal = lazyWithRetry(() =>
  import('./components/TeacherDashboardModal').then((m) => ({ default: m.TeacherDashboardModal }))
);
const IceBreakingVideoModal = lazyWithRetry(() =>
  import('./components/IceBreakingVideoModal').then((m) => ({ default: m.IceBreakingVideoModal }))
);
const TeacherGradebookModal = lazyWithRetry(() =>
  import('./components/TeacherGradebookModal').then((m) => ({ default: m.TeacherGradebookModal }))
);
const AnalysisDrawer = lazyWithRetry(() =>
  import('./components/AnalysisDrawer').then((m) => ({ default: m.AnalysisDrawer }))
);
const RemotePairingModal = lazyWithRetry(() =>
  import('./components/RemotePairingModal').then((m) => ({ default: m.RemotePairingModal }))
);
const SummaryNoteModal = lazyWithRetry(() =>
  import('./components/SummaryNoteModal').then((m) => ({ default: m.SummaryNoteModal }))
);
const LkpdGeneratorModal = lazyWithRetry(() =>
  import('./components/LkpdGeneratorModal').then((m) => ({ default: m.LkpdGeneratorModal }))
);
const MonthlyAttendanceReportModal = lazyWithRetry(() =>
  import('./components/MonthlyAttendanceReportModal').then((m) => ({
    default: m.MonthlyAttendanceReportModal,
  }))
);
const ExitTicketModal = lazyWithRetry(() =>
  import('./components/ExitTicketModal').then((m) => ({ default: m.ExitTicketModal }))
);
const CharacterPointsModal = lazyWithRetry(() =>
  import('./components/CharacterPointsModal').then((m) => ({ default: m.CharacterPointsModal }))
);
const DebateMiniModal = lazyWithRetry(() =>
  import('./components/DebateMiniModal').then((m) => ({ default: m.DebateMiniModal }))
);
const RoleplayTheaterPanel = lazyWithRetry(() =>
  import('./components/RoleplayTheaterPanel').then((m) => ({ default: m.RoleplayTheaterPanel }))
);
const StageAwardCeremonyOverlay = lazyWithRetry(() =>
  import('./components/StudentCertificateModal').then((m) => ({
    default: m.StageAwardCeremonyOverlay,
  }))
);
const StudentCertificateModal = lazyWithRetry(() =>
  import('./components/StudentCertificateModal').then((m) => ({
    default: m.StudentCertificateModal,
  }))
);
const MusicPlaylistPanel = lazyWithRetry(() =>
  import('./components/MusicPlaylistPanel').then((m) => ({ default: m.MusicPlaylistPanel }))
);
const AdminDashboardModal = lazyWithRetry(() =>
  import('./components/AdminDashboardModal').then((m) => ({ default: m.AdminDashboardModal }))
);
const StudentAccessCardsModal = lazyWithRetry(() =>
  import('./components/StudentAccessCardsModal').then((m) => ({
    default: m.StudentAccessCardsModal,
  }))
);
const SummativeQrExamManagerModal = lazyWithRetry(() =>
  import('./components/SummativeQrExamManagerModal').then((m) => ({
    default: m.SummativeQrExamManagerModal,
  }))
);
const PublicInspirationGalleryView = lazyWithRetry(() =>
  import('./components/PublicInspirationGalleryView').then((m) => ({
    default: m.PublicInspirationGalleryView,
  }))
);
const TeacherRemoteView = lazyWithRetry(() =>
  import('./components/TeacherRemoteView').then((m) => ({ default: m.TeacherRemoteView }))
);
const PublicSpeakingStudioModal = lazyWithRetry(() =>
  import('./components/PublicSpeakingStudioModal').then((m) => ({
    default: m.PublicSpeakingStudioModal,
  }))
);
import {
  getCharacterBadgeMeta,
  loadCharacterPointEvents,
  resolveCharacterBadgeId,
  saveCharacterPointEvents,
  type CharacterBadgeId,
  type StudentPointEvent,
} from './data/characterPoints';
import { findDebateCaseByQuery } from './data/debateCases';
import { findRoleplayCaseByQuery } from './data/roleplayCases';
import {
  saveFormativeRecords,
  saveSummativeRecords,
  type FormativeAssessmentRecord,
  type SummativeAssessmentRecord,
} from './data/teacherGradebook';
import {
  loadTeachingJournals,
  saveTeachingJournals,
  type TeachingJournalEntry,
} from './data/teachingJournal';
import { PWAInstallButton } from './components/PWAInstallButton';
import { usePakGuruLive, type LiveToolCall } from './hooks/usePakGuruLive';
import { useOnlineStatus } from './hooks/usePWAInstall';
import { useOfflineVoice } from './hooks/useOfflineVoice';
import { useChapterEnrichmentLoader } from './hooks/useChapterEnrichmentLoader';
import { useGradebookState } from './hooks/useGradebookState';
import { useStudentPortalSync } from './hooks/useStudentPortalSync';
import { useCustomStageMedia } from './hooks/useCustomStageMedia';
import {
  enqueueOfflineAdminSettings,
  enqueueOfflineAttendance,
  enqueueOfflineDeletedRoster,
  enqueueOfflineRoster,
  flushOfflineSyncQueue,
  getOfflinePendingCount,
  loadOfflineSyncQueue,
} from './lib/offlineSyncQueue';
import type { SlideTeachingRole } from './lib/prompts';
import {
  getOrCreateHostRoomCode,
  useRemoteHostBridge,
  type ClassroomRemoteState,
  type RemoteCommandAction,
} from './hooks/useTeacherRemote';
import {
  auth,
  deleteCloudAttendanceRecord,
  deleteCloudCharacterPointEvent,
  deleteCloudClassRoster,
  deleteCloudTeachingJournal,
  isAdminUser,
  loadCloudAdminSettings,
  loadCloudAttendanceRecords,
  loadCloudCharacterPointEvents,
  loadCloudClassRosters,
  loadCloudFormativeAssessments,
  loadCloudSummativeAssessments,
  loadCloudTeachingJournals,
  loadLocalAdminSettings,
  onAuthStateChanged,
  parseGoogleAuthError,
  saveCloudAdminSettings,
  saveCloudAttendanceRecord,
  saveCloudCharacterPointEvent,
  saveCloudClassRoster,
  saveCloudFormativeAssessment,
  saveCloudSummativeAssessment,
  saveCloudTeachingJournal,
  saveLocalAdminSettings,
  signInWithGoogle,
  signOutTeacher,
  type AdminSchoolSettings,
  type ParsedAuthError,
  type User,
} from './lib/firebase';
import { formatWitaDateLong, getWitaClockContext, getWitaDateKey } from './lib/witaTime';

function getInitialSlideForTask(task: RobotTaskMode): number {
  if (task === 'contoh_nyata') return 3; // Slide 4: Bermakna (Meaningful)
  if (task === 'diskusi_praktik') return 4; // Slide 5: Menggembirakan (Joyful)
  return 0; // Slide 1: Berkesadaran (Mindful)
}

function getInitialRemoteMode(): { isRemote: boolean; roomCode: string } {
  if (typeof window === 'undefined') return { isRemote: false, roomCode: '' };
  const params = new URLSearchParams(window.location.search);
  const mode = params.get('mode');
  const room = (params.get('room') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10);
  return {
    isRemote: mode === 'remote',
    roomCode: room,
  };
}

interface AppProps {
  onReturnToGateway?: () => void;
  initialForceRemote?: boolean;
}

export default function App({ onReturnToGateway, initialForceRemote = false }: AppProps = {}) {
  // Detect Smartphone Remote Mode (?mode=remote&room=XXXX or launched directly from Portal Gateway)
  const initialRemote = useMemo(() => getInitialRemoteMode(), []);
  const [isRemoteView, setIsRemoteView] = useState<boolean>(
    initialForceRemote || initialRemote.isRemote
  );
  const [remoteTargetRoom, setRemoteTargetRoom] = useState<string>(initialRemote.roomCode);
  const [hostRoomCode] = useState<string>(() => getOrCreateHostRoomCode());
  const [isRemoteModalOpen, setIsRemoteModalOpen] = useState<boolean>(false);
  const [cuteGestureSignal, setCuteGestureSignal] = useState<number>(0);

  // Dual Assistant Robot Cast: starts hidden ('none') until summoned by Pak Guru Asari (voice or shortcut)
  const [activeRobots, setActiveRobots] = useState<RobotCastMode>('none');
  const [speakingRobot, setSpeakingRobot] = useState<'joe' | 'jora'>('joe');
  const [panelRobotOverride, setPanelRobotOverride] = useState<'joe' | 'jora' | null>(null);
  const [robotCostume, setRobotCostume] = useState<RobotCostumeMode>('adat_buol');
  const [robotFacingBack, setRobotFacingBack] = useState<{ joe: boolean; jora: boolean }>({
    joe: false,
    jora: false,
  });
  const [isRobotPositionsSwapped, setIsRobotPositionsSwapped] = useState<boolean>(false);
  const isRobotPositionsSwappedRef = useRef<boolean>(false);
  const voiceStandbyAudioUnlockedRef = useRef<boolean>(false);
  const [wakeRetryNonce, setWakeRetryNonce] = useState<number>(0);

  // Curriculum & presentation state
  const { themeMode, isDay, setThemeMode, toggleThemeMode } = useAppThemeMode();
  const themeModeRef = useRef<AppThemeMode>(themeMode);
  themeModeRef.current = themeMode;
  const [activeChapter, setActiveChapter] = useState<ChapterData>(CURRICULUM_CHAPTERS[0]);
  const [completedChapterIds, setCompletedChapterIds] = useState<string[]>(() => {
    try {
      const raw = window.localStorage.getItem('pak_guru_asari_fase_d_progress_v1');
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
    } catch {
      return [];
    }
  });
  const [taskMode, setTaskMode] = useState<RobotTaskMode>('materi_lengkap');
  const [activeSlideIndex, setActiveSlideIndex] = useState<number>(0);
  const [highlightedPointIndex, setHighlightedPointIndex] = useState<number | null>(null);
  const [autoSync, setAutoSync] = useState<boolean>(true);
  const [isSlideOpen, setIsSlideOpen] = useState<boolean>(false);
  const [slideRole, setSlideRole] = useState<SlideTeachingRole>('slide_assistant');
  const [isSlideFullscreen, setIsSlideFullscreen] = useState<boolean>(false);
  const [isVideoFullscreen, setIsVideoFullscreen] = useState<boolean>(false);
  const [isSummaryOpen, setIsSummaryOpen] = useState<boolean>(false);
  const [playYouTubeSignal, setPlayYouTubeSignal] = useState<number>(0);
  const [requestedVideoIndex, setRequestedVideoIndex] = useState<number>(0);

  const completedChapterIdsRef = useRef<string[]>(completedChapterIds);
  const [faseDShowCommand, setFaseDShowCommand] = useState<{
    nonce: number;
    expanded?: boolean;
  } | null>(null);
  const [faseDHideNonce, setFaseDHideNonce] = useState<number>(0);

  // Persist Kurikulum Merdeka Fase D competency progress locally
  useEffect(() => {
    completedChapterIdsRef.current = completedChapterIds;
    try {
      window.localStorage.setItem(
        'pak_guru_asari_fase_d_progress_v1',
        JSON.stringify(completedChapterIds)
      );
    } catch {
      // ignore storage quota errors
    }
  }, [completedChapterIds]);

  // Automatically record chapter competency when Pak Guru Asari teaches its slide or summary
  useEffect(() => {
    if (!isSlideOpen && !isSummaryOpen) return;
    setCompletedChapterIds((prev) =>
      prev.includes(activeChapter.id) ? prev : [...prev, activeChapter.id]
    );
  }, [isSlideOpen, isSummaryOpen, activeChapter.id]);

  const handleToggleChapterCompleted = useCallback((chapterId: string) => {
    setCompletedChapterIds((prev) =>
      prev.includes(chapterId) ? prev.filter((id) => id !== chapterId) : [...prev, chapterId]
    );
  }, []);

  const handleResetFaseDProgress = useCallback(() => {
    setCompletedChapterIds([]);
  }, []);

  // Ice Breaking state
  const [activeGame, setActiveGame] = useState<IceBreakingGame | null>(ICE_BREAKING_GAMES[1]);

  // Jarvis Classroom Rosters, Live Attendance, Timer & Student Spotlight
  const [rosters, setRosters] = useState<ClassRoster[]>(() => loadClassRosters());
  const [attendanceMap, setAttendanceMap] = useState<Record<string, DailyAttendanceRecord>>(() =>
    loadAttendanceMap()
  );
  const [activeAttendanceClassId, setActiveAttendanceClassId] = useState<string>(
    () => loadClassRosters()[0]?.id ?? 'kelas-7a'
  );
  const [isAttendanceOpen, setIsAttendanceOpen] = useState<boolean>(false);
  const [isRosterModalOpen, setIsRosterModalOpen] = useState<boolean>(false);
  const [isVoiceModalOpen, setIsVoiceModalOpen] = useState<boolean>(false);
  const [voiceProfile, setVoiceProfile] = useState<TeacherVoiceProfile | null>(() =>
    loadTeacherVoiceProfile()
  );
  // Track per-robot first screen appearance so salam pembuka is spoken strictly ONCE per robot
  const greetedRobotsRef = useRef<{ joe: boolean; jora: boolean }>({ joe: false, jora: false });
  const [callingStudentId, setCallingStudentId] = useState<string | null>(null);
  const [pendingAttendanceAutoClose, setPendingAttendanceAutoClose] = useState<string | null>(null);
  const [lastMarkedStudent, setLastMarkedStudent] = useState<LastMarkedStudentInfo | null>(null);
  const [activeTimer, setActiveTimer] = useState<ActiveClassTimer | null>(null);
  const [pickedStudent, setPickedStudent] = useState<PickedStudentSpotlight | null>(null);

  // Admin profile & school settings (local-first + optional Firebase Cloud sync)
  const [adminSettings, setAdminSettings] = useState<AdminSchoolSettings>(() =>
    loadLocalAdminSettings()
  );
  const [curriculumRefreshNonce, setCurriculumRefreshNonce] = useState<number>(0);

  const activeEducationLevel: EducationLevel =
    adminSettings.educationLevel ??
    inferEducationLevelFromText(`${adminSettings.subjectName} ${adminSettings.schoolName}`);
  const activeSubjectId: SubjectId =
    adminSettings.subjectId ?? inferSubjectIdFromName(adminSettings.subjectName);

  const activeCurriculumChapters = useMemo(
    () =>
      buildOnDemandChapters({
        level: activeEducationLevel,
        subjectId: activeSubjectId,
        subjectLabel: adminSettings.subjectName,
        schoolName: adminSettings.schoolName,
        teacherName: adminSettings.teacherName,
      }),
    [
      activeEducationLevel,
      activeSubjectId,
      adminSettings.subjectName,
      adminSettings.schoolName,
      adminSettings.teacherName,
      curriculumRefreshNonce,
    ]
  );

  // Keep activeChapter aligned when teacher switches Jenjang or Mata Pelajaran in Admin Dashboard
  useEffect(() => {
    if (
      activeCurriculumChapters.length > 0 &&
      !activeCurriculumChapters.some((c) => c.id === activeChapter.id)
    ) {
      setActiveChapter(activeCurriculumChapters[0]);
      setActiveSlideIndex(0);
    }
  }, [activeCurriculumChapters, activeChapter.id]);

  // Modals / Drawers / Header & Bottom HUD Controls (completely hidden on startup until Pak Guru Asari commands JOE to show them)
  const [isTopMenuVisible, setIsTopMenuVisible] = useState<boolean>(false);
  const [isBottomControlVisible, setIsBottomControlVisible] = useState<boolean>(false);
  const [isGuideOpen, setIsGuideOpen] = useState<boolean>(false);
  const [isDashboardOpen, setIsDashboardOpen] = useState<boolean>(false);
  const [isPublicSpeakingOpen, setIsPublicSpeakingOpen] = useState<boolean>(false);
  const [publicSpeakingSlideNumber, setPublicSpeakingSlideNumber] = useState<number | null>(null);
  const [isPublicSpeakingDocked, setIsPublicSpeakingDocked] = useState<boolean>(false);
  const [isAdminDashboardOpen, setIsAdminDashboardOpen] = useState<boolean>(false);
  const [adminUnlockedByRobotVoice, setAdminUnlockedByRobotVoice] = useState<boolean>(false);
  const [isIceBreakingOpen, setIsIceBreakingOpen] = useState<boolean>(false);
  const [activeIceBreakingVideoId, setActiveIceBreakingVideoId] = useState<string | null>(null);
  const [iceBreakingScrollCommand, setIceBreakingScrollCommand] =
    useState<IceBreakingScrollCommand | null>(null);
  const {
    isGradebookOpen,
    setIsGradebookOpen,
    gradebookInitialTab,
    setGradebookInitialTab,
    formativeRecords,
    setFormativeRecords,
    formativeRecordsRef,
    summativeMap,
    setSummativeMap,
    summativeMapRef,
    summativeWeights,
    handleSaveFormativeRecords,
    handleDeleteFormativeRecord,
    handleSaveSummativeRecord,
    handleSaveSummativeWeights,
    handleOpenGradebook,
  } = useGradebookState();
  const [isStudentCardsOpen, setIsStudentCardsOpen] = useState<boolean>(false);
  const [isSummativeQrOpen, setIsSummativeQrOpen] = useState<boolean>(false);
  const [summativeQrInitialTab, setSummativeQrInitialTab] = useState<
    'exams' | 'tasks' | 'inspirasi'
  >('exams');
  const [isInspirationGalleryOpen, setIsInspirationGalleryOpen] = useState<boolean>(false);
  const [isAnalysisOpen, setIsAnalysisOpen] = useState<boolean>(false);
  const [isLkpdOpen, setIsLkpdOpen] = useState<boolean>(false);
  const [isMonthlyReportOpen, setIsMonthlyReportOpen] = useState<boolean>(false);
  const [isExitTicketOpen, setIsExitTicketOpen] = useState<boolean>(false);
  const [isCharacterPointsOpen, setIsCharacterPointsOpen] = useState<boolean>(false);
  const [isDebateMiniOpen, setIsDebateMiniOpen] = useState<boolean>(false);
  const [debateInitialCaseId, setDebateInitialCaseId] = useState<string | null>(null);
  const [isRoleplayTheaterOpen, setIsRoleplayTheaterOpen] = useState<boolean>(false);
  const [roleplayInitialCaseId, setRoleplayInitialCaseId] = useState<string | null>(null);
  const [isCertificateModalOpen, setIsCertificateModalOpen] = useState<boolean>(false);
  const [stageCeremonyRecipient, setStageCeremonyRecipient] =
    useState<StageCeremonyRecipient | null>(null);
  const [lastDebateTopic, setLastDebateTopic] = useState<string>('');
  const [characterPointEvents, setCharacterPointEvents] = useState<StudentPointEvent[]>(() =>
    loadCharacterPointEvents()
  );
  const characterPointEventsRef = useRef<StudentPointEvent[]>(characterPointEvents);
  const [teachingJournals, setTeachingJournals] = useState<TeachingJournalEntry[]>(() =>
    loadTeachingJournals()
  );
  const teachingJournalsRef = useRef<TeachingJournalEntry[]>(teachingJournals);
  const [awardCelebration, setAwardCelebration] = useState<{
    studentName: string;
    className: string;
    points: number;
    badgeLabel: string;
    reason: string;
  } | null>(null);
  const awardCelebrationTimerRef = useRef<number | null>(null);
  const [autoAnalyzeSignal, setAutoAnalyzeSignal] = useState<number>(0);
  const [isDockCollapsed, setIsDockCollapsed] = useState<boolean>(true);
  const [pendingStopSession, setPendingStopSession] = useState<boolean>(false);

  // On-demand classroom music (5 Buol regional tracks + teacher-uploaded custom MP3/WAV tracks in IndexedDB)
  const [musicSettings, setMusicSettings] = useState<ClassroomMusicSettings>(() =>
    loadMusicSettings()
  );
  const musicSettingsRef = useRef<ClassroomMusicSettings>(musicSettings);
  const [activeMusicTrack, setActiveMusicTrack] = useState<MusicTrackId>(
    () => loadMusicSettings().defaultTrack
  );
  const activeMusicTrackRef = useRef<MusicTrackId>(activeMusicTrack);
  const [isOpeningMusicEnabled, setIsOpeningMusicEnabled] = useState<boolean>(false);
  const [isOpeningMusicPlaying, setIsOpeningMusicPlaying] = useState<boolean>(false);
  const [isQuickMusicPickerOpen, setIsQuickMusicPickerOpen] = useState<boolean>(false);
  const [isMusicDuckedForVoice, setIsMusicDuckedForVoice] = useState<boolean>(false);
  const [needsOpeningMusicUnlock, setNeedsOpeningMusicUnlock] = useState<boolean>(false);
  const [forceOpeningMusicDuringLive, setForceOpeningMusicDuringLive] = useState<boolean>(false);
  const openingAudioRef = useRef<HTMLAudioElement | null>(null);
  const openingAudioCtxRef = useRef<AudioContext | null>(null);
  const openingAnalyserRef = useRef<AnalyserNode | null>(null);
  const musicBeatRef = useRef<number>(0);
  const musicDuckTimerRef = useRef<number | null>(null);
  const lastRobotSpokeAtRef = useRef<number>(0);
  const robotStateRef = useRef<string>('standby');

  const updateMusicSettings = useCallback(
    (
      updater:
        | ClassroomMusicSettings
        | ((prev: ClassroomMusicSettings) => ClassroomMusicSettings)
    ) => {
      setMusicSettings((prev) => {
        const next = typeof updater === 'function' ? updater(prev) : updater;
        musicSettingsRef.current = next;
        saveMusicSettings(next);
        return next;
      });
    },
    []
  );

  const handleDeletedActiveCustomTrack = useCallback(() => {
    openingAudioRef.current?.pause();
    setIsOpeningMusicEnabled(false);
    setForceOpeningMusicDuringLive(false);
    setActiveMusicTrack('instrumen');
    activeMusicTrackRef.current = 'instrumen';
  }, []);

  const {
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
  } = useCustomStageMedia({
    activeMusicTrackRef,
    updateMusicSettings,
    onDeletedActiveTrack: handleDeletedActiveCustomTrack,
  });

  // Firebase Auth user state
  const [user, setUser] = useState<User | null>(null);
  const [isSigningIn, setIsSigningIn] = useState<boolean>(false);
  const [authNotice, setAuthNotice] = useState<ParsedAuthError | null>(null);

  // Online connectivity & Offline Cloud Sync Queue state
  const isOnline = useOnlineStatus();
  const [pendingOfflineSyncCount, setPendingOfflineSyncCount] = useState<number>(() =>
    getOfflinePendingCount()
  );
  const [isSyncingOfflineQueue, setIsSyncingOfflineQueue] = useState<boolean>(false);
  const [lastOfflineSyncedAt, setLastOfflineSyncedAt] = useState<string | null>(
    () => loadOfflineSyncQueue().lastSyncedAt
  );
  const isOfflineRollCallActiveRef = useRef<boolean>(false);

  const handleFlushOfflineSyncQueue = useCallback(async () => {
    if (!navigator.onLine || !auth.currentUser?.emailVerified) {
      return { syncedCount: 0, remainingCount: getOfflinePendingCount() };
    }
    setIsSyncingOfflineQueue(true);
    try {
      const res = await flushOfflineSyncQueue({
        saveAttendance: saveCloudAttendanceRecord,
        saveRoster: saveCloudClassRoster,
        deleteRoster: deleteCloudClassRoster,
        saveAdminSettings: saveCloudAdminSettings,
      });
      setPendingOfflineSyncCount(res.remainingCount);
      if (res.lastSyncedAt) {
        setLastOfflineSyncedAt(res.lastSyncedAt);
      }
      return { syncedCount: res.syncedCount, remainingCount: res.remainingCount };
    } finally {
      setIsSyncingOfflineQueue(false);
    }
  }, []);

  // Auto-flush queued offline changes whenever internet reconnects with verified Google account
  useEffect(() => {
    if (isOnline && user?.emailVerified && pendingOfflineSyncCount > 0) {
      void handleFlushOfflineSyncQueue();
    }
  }, [handleFlushOfflineSyncQueue, isOnline, pendingOfflineSyncCount, user]);

  // Debounced Cloud Firestore sync timers for attendance records (saves quota during rapid roll-call)
  const pendingAttendanceSyncTimersRef = useRef<Map<string, number>>(new Map());
  const pendingAttendanceRecordsRef = useRef<Map<string, DailyAttendanceRecord>>(new Map());

  const scheduleCloudAttendanceSync = useCallback((recKey: string, record: DailyAttendanceRecord) => {
    if (!navigator.onLine) {
      setPendingOfflineSyncCount(enqueueOfflineAttendance(recKey, record));
      return;
    }
    if (!auth.currentUser?.emailVerified) return;
    pendingAttendanceRecordsRef.current.set(recKey, record);
    const prevTimer = pendingAttendanceSyncTimersRef.current.get(recKey);
    if (prevTimer !== undefined) {
      window.clearTimeout(prevTimer);
    }
    const timerId = window.setTimeout(() => {
      pendingAttendanceSyncTimersRef.current.delete(recKey);
      const latest = pendingAttendanceRecordsRef.current.get(recKey);
      pendingAttendanceRecordsRef.current.delete(recKey);
      if (latest && auth.currentUser?.emailVerified) {
        void saveCloudAttendanceRecord(latest).catch((err) => {
          console.warn('[AttendanceCloudSync] Save queued for offline sync:', err);
          setPendingOfflineSyncCount(enqueueOfflineAttendance(recKey, latest));
        });
      }
    }, 1500);
    pendingAttendanceSyncTimersRef.current.set(recKey, timerId);
  }, []);

  // Flush any pending debounced attendance sync if the page is hidden or closed
  useEffect(() => {
    const flushPending = () => {
      if (!auth.currentUser?.emailVerified) return;
      for (const [recKey, timerId] of pendingAttendanceSyncTimersRef.current.entries()) {
        window.clearTimeout(timerId);
        pendingAttendanceSyncTimersRef.current.delete(recKey);
        const rec = pendingAttendanceRecordsRef.current.get(recKey);
        pendingAttendanceRecordsRef.current.delete(recKey);
        if (rec) {
          void saveCloudAttendanceRecord(rec).catch(() => {});
        }
      }
    };
    window.addEventListener('pagehide', flushPending);
    return () => {
      window.removeEventListener('pagehide', flushPending);
      flushPending();
    };
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      if (u && u.emailVerified) {
        setAuthNotice(null);
        void loadCloudAdminSettings()
          .then((cloudSettings) => {
            if (cloudSettings) {
              setAdminSettings(cloudSettings);
              saveLocalAdminSettings(cloudSettings);
            }
          })
          .catch((err) => {
            console.warn('[AdminSettings] Cloud load skipped:', err);
          });

        // Sync Class Rosters bidirectionally with Cloud Firestore
        void loadCloudClassRosters()
          .then((cloudRosters) => {
            if (cloudRosters.length > 0) {
              rostersRef.current = cloudRosters;
              setRosters(cloudRosters);
              saveClassRosters(cloudRosters);
            } else {
              // Initial cloud seed of teacher's current local rosters
              for (const r of rostersRef.current) {
                void saveCloudClassRoster(r).catch(() => {});
              }
            }
          })
          .catch((err) => {
            console.warn('[ClassRosters] Cloud load skipped:', err);
          });

        // Sync Daily Attendance Records bidirectionally with Cloud Firestore (newest timestamp wins)
        void loadCloudAttendanceRecords()
          .then((cloudMap) => {
            const localMap = attendanceMapRef.current;
            const merged: Record<string, DailyAttendanceRecord> = { ...localMap };
            const localNewerKeys: DailyAttendanceRecord[] = [];

            for (const [key, cloudRec] of Object.entries(cloudMap)) {
              const localRec = localMap[key];
              if (!localRec) {
                merged[key] = cloudRec;
              } else {
                const cloudTs = Date.parse(cloudRec.updatedAt || '') || 0;
                const localTs = Date.parse(localRec.updatedAt || '') || 0;
                if (cloudTs >= localTs) {
                  merged[key] = cloudRec;
                } else {
                  localNewerKeys.push(localRec);
                }
              }
            }

            for (const [key, localRec] of Object.entries(localMap)) {
              if (!cloudMap[key]) {
                localNewerKeys.push(localRec);
              }
            }

            attendanceMapRef.current = merged;
            setAttendanceMap(merged);
            saveAttendanceMap(merged);

            // Push any local-only or newer offline attendance records safely to Firestore
            for (const rec of localNewerKeys.slice(0, 30)) {
              void saveCloudAttendanceRecord(rec).catch(() => {});
            }
          })
          .catch((err) => {
            console.warn('[Attendance] Cloud load skipped:', err);
          });

        // Sync Character Point Events bidirectionally with Cloud Firestore
        void loadCloudCharacterPointEvents()
          .then((cloudEvents) => {
            const byId = new Map<string, StudentPointEvent>();
            for (const ev of characterPointEventsRef.current) byId.set(ev.id, ev);
            const cloudIds = new Set<string>();
            for (const ev of cloudEvents) {
              cloudIds.add(ev.id);
              byId.set(ev.id, ev);
            }
            const merged = Array.from(byId.values()).sort((a, b) =>
              b.createdAt.localeCompare(a.createdAt)
            );
            characterPointEventsRef.current = merged;
            setCharacterPointEvents(merged);
            saveCharacterPointEvents(merged);

            // Seed local-only events to cloud
            const localOnly = merged.filter((ev) => !cloudIds.has(ev.id)).slice(0, 30);
            for (const ev of localOnly) {
              void saveCloudCharacterPointEvent(ev).catch(() => {});
            }
          })
          .catch((err) => {
            console.warn('[CharacterPoints] Cloud load skipped:', err);
          });

        // Sync Teaching Journals bidirectionally with Cloud Firestore
        void loadCloudTeachingJournals()
          .then((cloudJournals) => {
            const byId = new Map<string, TeachingJournalEntry>();
            for (const j of teachingJournalsRef.current) byId.set(j.id, j);
            const cloudIds = new Set<string>();
            for (const j of cloudJournals) {
              cloudIds.add(j.id);
              byId.set(j.id, j);
            }
            const merged = Array.from(byId.values()).sort((a, b) =>
              b.createdAt.localeCompare(a.createdAt)
            );
            teachingJournalsRef.current = merged;
            setTeachingJournals(merged);
            saveTeachingJournals(merged);

            const localOnly = merged.filter((j) => !cloudIds.has(j.id)).slice(0, 30);
            for (const j of localOnly) {
              void saveCloudTeachingJournal(j).catch(() => {});
            }
          })
          .catch((err) => {
            console.warn('[TeachingJournals] Cloud load skipped:', err);
          });

        // Sync Formative Assessments (Non-Rapor) with Cloud Firestore
        void loadCloudFormativeAssessments()
          .then((cloudFormatives) => {
            const byId = new Map<string, FormativeAssessmentRecord>();
            for (const f of formativeRecordsRef.current) byId.set(f.id, f);
            const cloudIds = new Set<string>();
            for (const f of cloudFormatives) {
              cloudIds.add(f.id);
              byId.set(f.id, f);
            }
            const merged = Array.from(byId.values()).sort((a, b) =>
              b.createdAt.localeCompare(a.createdAt)
            );
            formativeRecordsRef.current = merged;
            setFormativeRecords(merged);
            saveFormativeRecords(merged);

            const localOnly = merged.filter((f) => !cloudIds.has(f.id)).slice(0, 30);
            for (const f of localOnly) {
              void saveCloudFormativeAssessment(f).catch(() => {});
            }
          })
          .catch((err) => {
            console.warn('[FormativeAssessments] Cloud load skipped:', err);
          });

        // Sync Summative Assessments (Rapor Leger) with Cloud Firestore
        void loadCloudSummativeAssessments()
          .then((cloudSummatives) => {
            const merged: Record<string, SummativeAssessmentRecord> = {
              ...summativeMapRef.current,
              ...cloudSummatives,
            };
            summativeMapRef.current = merged;
            setSummativeMap(merged);
            saveSummativeRecords(merged);

            const localOnlyKeys = Object.keys(summativeMapRef.current)
              .filter((k) => !cloudSummatives[k])
              .slice(0, 40);
            for (const k of localOnlyKeys) {
              const rec = merged[k];
              if (rec) void saveCloudSummativeAssessment(rec).catch(() => {});
            }
          })
          .catch((err) => {
            console.warn('[SummativeAssessments] Cloud load skipped:', err);
          });
      }
    });
    return unsub;
  }, []);

  const {
    studentAccessCodes,
    studentCustomNotes,
    portalToastMsg,
    showPortalToast,
    handleRegenerateStudentCode,
    handleSaveStudentCustomNote,
    handleSyncStudentsToPortal,
  } = useStudentPortalSync({
    user,
    rosters,
    adminSettings,
    attendanceMap,
    characterPointEvents,
    formativeRecordsRef,
    summativeMapRef,
    summativeWeights,
  });

  const handleOpenSummativeQrManager = useCallback(
    (tab: 'exams' | 'tasks' | 'inspirasi' = 'exams') => {
      setSummativeQrInitialTab(tab);
      setIsSummativeQrOpen(true);
    },
    []
  );

  // On-demand per-grade curriculum enrichment loader (loads only active grade ~70 kB)
  const enrichmentVersion = useChapterEnrichmentLoader(activeChapter.grade);

  const slides = useMemo(
    () => buildChapterSlides(activeChapter),
    [activeChapter, enrichmentVersion]
  );

  const activeAttendanceRoster = useMemo(
    () => rosters.find((r) => r.id === activeAttendanceClassId) ?? rosters[0],
    [rosters, activeAttendanceClassId]
  );

  // Strictly synced to Sulawesi Tengah (WITA — Asia/Makassar, UTC+8) and auto-refreshed across midnight
  const [todayKey, setTodayKey] = useState<string>(() => getWitaDateKey());
  const [todayLabel, setTodayLabel] = useState<string>(() => `${formatWitaDateLong()} · WITA`);

  useEffect(() => {
    const syncWitaDate = () => {
      const nextKey = getWitaDateKey();
      setTodayKey((prev) => (prev === nextKey ? prev : nextKey));
      setTodayLabel(`${formatWitaDateLong()} · WITA`);
    };
    const interval = window.setInterval(syncWitaDate, 60_000);
    window.addEventListener('focus', syncWitaDate);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', syncWitaDate);
    };
  }, []);

  const activeAttendanceStatuses = useMemo<Record<string, AttendanceStatus>>(() => {
    if (!activeAttendanceRoster) return {};
    const recKey = getAttendanceRecordKey(activeAttendanceRoster.id, todayKey);
    return attendanceMap[recKey]?.statuses ?? {};
  }, [activeAttendanceRoster, attendanceMap, todayKey]);

  const recordCharacterPointEvent = useCallback(
    (payload: {
      classId: string;
      studentId: string;
      studentName: string;
      points: number;
      badgeId: CharacterBadgeId;
      reason: string;
      awardedBy: 'joe' | 'jora' | 'guru';
    }): { event: StudentPointEvent; totalForStudent: number; className: string; badgeLabel: string } => {
      const roster =
        rostersRef.current.find((r) => r.id === payload.classId) ?? rostersRef.current[0];
      const classId = roster?.id ?? payload.classId;
      const className = roster?.className ?? 'Kelas';
      const clampedPoints = Math.min(50, Math.max(5, Math.round(payload.points || 10)));
      const event: StudentPointEvent = {
        id: `cp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        dateKey: getWitaDateKey(),
        classId,
        className,
        studentId: payload.studentId,
        studentName: payload.studentName.trim(),
        points: clampedPoints,
        badgeId: payload.badgeId,
        reason: payload.reason.trim() || 'Aktif & berkontribusi di kelas',
        awardedBy: payload.awardedBy,
        createdAt: new Date().toISOString(),
      };
      const next = [event, ...characterPointEventsRef.current];
      characterPointEventsRef.current = next;
      setCharacterPointEvents(next);
      saveCharacterPointEvents(next);

      if (auth.currentUser && auth.currentUser.emailVerified) {
        void saveCloudCharacterPointEvent(event).catch(() => {});
      }

      const totalForStudent = next
        .filter((e) => e.classId === classId && e.studentId === event.studentId)
        .reduce((sum, e) => sum + e.points, 0);

      const badgeMeta = getCharacterBadgeMeta(event.badgeId);
      setCuteGestureSignal((n) => n + 1);
      setAwardCelebration({
        studentName: event.studentName,
        className,
        points: event.points,
        badgeLabel: badgeMeta.label,
        reason: event.reason,
      });
      if (awardCelebrationTimerRef.current) {
        window.clearTimeout(awardCelebrationTimerRef.current);
      }
      awardCelebrationTimerRef.current = window.setTimeout(() => {
        setAwardCelebration(null);
      }, 4800);

      return { event, totalForStudent, className, badgeLabel: badgeMeta.label };
    },
    []
  );

  const handleDeleteCharacterPointEvent = useCallback((eventId: string) => {
    const next = characterPointEventsRef.current.filter((e) => e.id !== eventId);
    characterPointEventsRef.current = next;
    setCharacterPointEvents(next);
    saveCharacterPointEvents(next);
    if (auth.currentUser && auth.currentUser.emailVerified) {
      void deleteCloudCharacterPointEvent(eventId).catch(() => {});
    }
  }, []);

  const handleSaveTeachingJournal = useCallback((entry: TeachingJournalEntry) => {
    const filtered = teachingJournalsRef.current.filter((j) => j.id !== entry.id);
    const next = [entry, ...filtered].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    teachingJournalsRef.current = next;
    setTeachingJournals(next);
    saveTeachingJournals(next);
    if (auth.currentUser && auth.currentUser.emailVerified) {
      void saveCloudTeachingJournal(entry).catch(() => {});
    }
  }, []);

  const handleDeleteTeachingJournal = useCallback((journalId: string) => {
    const next = teachingJournalsRef.current.filter((j) => j.id !== journalId);
    teachingJournalsRef.current = next;
    setTeachingJournals(next);
    saveTeachingJournals(next);
    if (auth.currentUser && auth.currentUser.emailVerified) {
      void deleteCloudTeachingJournal(journalId).catch(() => {});
    }
  }, []);

  // Synchronous refs so rapid back-to-back Gemini Live tool calls always read/write freshest state
  const rostersRef = useRef(rosters);
  const attendanceMapRef = useRef(attendanceMap);
  const activeAttendanceClassIdRef = useRef(activeAttendanceClassId);
  const callingStudentIdRef = useRef(callingStudentId);
  const lastAttendanceMarkRef = useRef<{
    studentId: string;
    status: AttendanceStatus;
    at: number;
  } | null>(null);
  const spokeDuringAutoCloseRef = useRef(false);
  const spokeDuringStopRef = useRef(false);
  const activeChapterRef = useRef(activeChapter);
  const slidesRef = useRef(slides);
  const activeSlideIndexRef = useRef(activeSlideIndex);
  const slideRoleRef = useRef(slideRole);
  const activeRobotsRef = useRef<RobotCastMode>(activeRobots);
  const speakingRobotRef = useRef<'joe' | 'jora'>(speakingRobot);
  const summonTimerRef = useRef<number | null>(null);
  const handleSummonRobotRef = useRef<
    | ((
        target: RobotCastMode,
        autoStartVoice?: boolean,
        options?: {
          calledByPartner?: 'joe' | 'jora';
          leadSpeaker?: 'joe' | 'jora';
          partnerDismissed?: 'joe' | 'jora';
        }
      ) => Promise<void>)
    | null
  >(null);
  const liveActionsRef = useRef<{
    startCamera: () => Promise<void>;
    stopCamera: () => void;
    switchCamera: () => Promise<void>;
    toggleMute: () => void;
    isMuted: boolean;
    resumeAutoSlide: () => void;
    stopSession: () => void;
    startSession: (override?: {
      chapter?: ChapterData;
      taskMode?: RobotTaskMode;
      slideIndex?: number;
      game?: IceBreakingGame | null;
      autoCamera?: boolean;
      jarvisStandby?: boolean;
      customInitialPrompt?: string;
      character?: 'joe' | 'jora';
      castMode?: RobotCastMode;
      onFirstTurnComplete?: () => void;
    }) => Promise<void>;
    flashWakeBanner: (label: string) => void;
    syncJarvisContext: (
      nextRosters: ClassRoster[],
      activeClass: string | null,
      voiceProfileOverride?: TeacherVoiceProfile | null,
      slideRoleOverride?: SlideTeachingRole
    ) => void;
    scheduleAfterCurrentTurn: (callback: () => void, nudgePrompt?: string) => void;
    updateCastMode: (nextCast: RobotCastMode) => void;
    switchActiveCharacter: (
      targetChar: 'joe' | 'jora',
      options?: {
        userMessage?: string;
        castMode?: RobotCastMode;
        customPrompt?: string;
      }
    ) => Promise<void>;
    startFrontQuizWatch: (info: {
      studentName: string;
      studentNumber: number;
      className: string;
      chapterTitle: string;
      grade: number;
      topicFocus?: string;
    }) => void;
    stopFrontQuizWatch: () => void;
    startStudentQuizSession: (info: {
      studentName: string;
      className: string;
      purpose: string;
    }) => void;
    stopStudentQuizSession: () => void;
    requestStandbyAfterTurn: () => void;
    enterTeachingStandby: () => void;
    sendJarvisCommand: (commandText: string) => Promise<void>;
    resumeListeningDuringMusic: (bannerMessage?: string) => void;
  } | null>(null);

  useEffect(() => {
    rostersRef.current = rosters;
  }, [rosters]);
  useEffect(() => {
    attendanceMapRef.current = attendanceMap;
  }, [attendanceMap]);
  useEffect(() => {
    activeAttendanceClassIdRef.current = activeAttendanceClassId;
  }, [activeAttendanceClassId]);
  useEffect(() => {
    callingStudentIdRef.current = callingStudentId;
  }, [callingStudentId]);
  useEffect(() => {
    activeChapterRef.current = activeChapter;
  }, [activeChapter]);
  useEffect(() => {
    slidesRef.current = slides;
  }, [slides]);
  useEffect(() => {
    activeSlideIndexRef.current = activeSlideIndex;
  }, [activeSlideIndex]);
  useEffect(() => {
    slideRoleRef.current = slideRole;
  }, [slideRole]);
  useEffect(() => {
    activeRobotsRef.current = activeRobots;
  }, [activeRobots]);
  useEffect(() => {
    speakingRobotRef.current = speakingRobot;
  }, [speakingRobot]);

  const updateAttendanceStatusSync = useCallback(
    (classId: string, studentId: string, status: AttendanceStatus) => {
      const dateKey = getTodayDateKey();
      const recKey = getAttendanceRecordKey(classId, dateKey);
      const prevMap = attendanceMapRef.current;
      const existing = prevMap[recKey] ?? {
        classId,
        date: dateKey,
        statuses: {},
        updatedAt: new Date().toISOString(),
      };
      const nextStatuses: Record<string, AttendanceStatus> = {
        ...existing.statuses,
        [studentId]: status,
      };
      const updatedRecord: DailyAttendanceRecord = {
        ...existing,
        statuses: nextStatuses,
        updatedAt: new Date().toISOString(),
      };
      const nextMap: Record<string, DailyAttendanceRecord> = {
        ...prevMap,
        [recKey]: updatedRecord,
      };
      attendanceMapRef.current = nextMap;
      setAttendanceMap(nextMap);
      saveAttendanceMap(nextMap);
      scheduleCloudAttendanceSync(recKey, updatedRecord);
      return nextStatuses;
    },
    [scheduleCloudAttendanceSync]
  );

  // Execute all Jarvis-style voice tools invoked by Robot JOE or JORA
  const handleExecuteToolCall = useCallback(
    (call: LiveToolCall): Record<string, unknown> => {
      const args = call.args || {};
      const dateKey = getTodayDateKey();
      const activeBotShort = speakingRobotRef.current === 'jora' ? 'Jora' : 'Joe';
      const activeBotUpper = speakingRobotRef.current === 'jora' ? 'JORA' : 'JOE';

      switch (call.name) {
        case 'start_attendance': {
          const query = String(args.className || '').trim();
          const roster = findClassByQuery(rostersRef.current, query);
          if (!roster) {
            return {
              ok: false,
              error: `Kelas "${query}" belum terdaftar di Data Kelas.`,
              availableClasses: rostersRef.current.map((r) => r.className),
            };
          }

          activeAttendanceClassIdRef.current = roster.id;
          setActiveAttendanceClassId(roster.id);
          setPendingAttendanceAutoClose(null);
          setLastMarkedStudent(null);
          setIsSlideOpen(false);
          setIsAttendanceOpen(true);

          const recKey = getAttendanceRecordKey(roster.id, dateKey);
          const statuses = attendanceMapRef.current[recKey]?.statuses ?? {};
          const counts = computeAttendanceCounts(roster, statuses);
          const nextStudent =
            roster.students.find((s) => (statuses[s.id] ?? 'belum') === 'belum') ?? null;

          callingStudentIdRef.current = nextStudent?.id ?? null;
          setCallingStudentId(nextStudent?.id ?? null);
          liveActionsRef.current?.flashWakeBanner(`Presensi Interaktif Kelas ${roster.className} dibuka`);

          const alreadyAllDone = !nextStudent && counts.total > 0;
          return {
            ok: true,
            className: roster.className,
            totalStudents: roster.students.length,
            counts,
            students: roster.students.map((s) => ({
              number: s.number,
              name: s.name,
              status: statuses[s.id] ?? 'belum',
            })),
            nextStudentToCall: nextStudent
              ? { number: nextStudent.number, name: nextStudent.name }
              : null,
            allDone: alreadyAllDone,
            instruksiUcapan: alreadyAllDone
              ? `Semua siswa Kelas ${roster.className} hari ini sudah tercatat di papan rekapan (Hadir ${counts.hadir}, Izin ${counts.izin}, Sakit ${counts.sakit}, Alpha ${counts.alpha}). Bacakan rekapan singkat dan tanyakan kepada Pak Guru Asari apakah ada perubahan sebelum papan rekapan ditutup otomatis.`
              : nextStudent
              ? `Papan nama presensi Kelas ${roster.className} sudah tampil untuk No. ${nextStudent.number} ${nextStudent.name}. Panggil SEKARANG dengan 1 kalimat super singkat ("Nomor ${nextStudent.number}, ${nextStudent.name}!") lalu LANGSUNG DIAM menunggu jawaban. JANGAN mengulang panggilan.`
              : `Papan presensi Kelas ${roster.className} terbuka, tetapi daftar siswa masih kosong.`,
          };
        }

        case 'mark_attendance': {
          const classQuery = String(args.className || '').trim();
          const roster = classQuery
            ? findClassByQuery(rostersRef.current, classQuery)
            : rostersRef.current.find((r) => r.id === activeAttendanceClassIdRef.current) ??
              rostersRef.current[0];

          if (!roster) {
            return { ok: false, error: 'Daftar kelas tidak ditemukan.' };
          }

          activeAttendanceClassIdRef.current = roster.id;
          setActiveAttendanceClassId(roster.id);
          setIsSlideOpen(false);
          setIsAttendanceOpen(true);

          const prevRecKey = getAttendanceRecordKey(roster.id, dateKey);
          const prevStatuses = attendanceMapRef.current[prevRecKey]?.statuses ?? {};
          const prevCounts = computeAttendanceCounts(roster, prevStatuses);
          const wasAlreadyComplete = prevCounts.belum === 0 && prevCounts.total > 0;

          const studentQuery = String(args.studentName || '').trim();
          const queriedStudent = studentQuery ? findStudentInRoster(roster, studentQuery) : undefined;
          const callingStudent = callingStudentIdRef.current
            ? roster.students.find((s) => s.id === callingStudentIdRef.current)
            : undefined;
          const isCallingStudentUnmarked =
            Boolean(callingStudent) && (prevStatuses[callingStudent!.id] ?? 'belum') === 'belum';

          // During active roll call, prioritize the currently displayed unmarked student whenever
          // studentName is omitted, slightly misheard by ASR, or accidentally echoes an already-marked student
          let student = queriedStudent;
          if (!wasAlreadyComplete && isCallingStudentUnmarked && callingStudent) {
            if (
              !student ||
              (student.id !== callingStudent.id && (prevStatuses[student.id] ?? 'belum') !== 'belum')
            ) {
              student = callingStudent;
            }
          } else if (!student && callingStudent) {
            student = callingStudent;
          }

          if (!student) {
            return {
              ok: false,
              error: `Siswa "${studentQuery}" tidak ditemukan di Kelas ${roster.className}.`,
              students: roster.students.map((s) => `${s.number}. ${s.name}`),
            };
          }

          const rawStatus = String(args.status || 'hadir').toLowerCase().trim();
          const validStatus: AttendanceStatus = /\b(sakit|demam|tidak\s+enak\s+badan)\b/i.test(
            rawStatus
          )
            ? 'sakit'
            : /\b(izin|ijin|permisi|acara|keperluan)\b/i.test(rawStatus)
            ? 'izin'
            : /\b(alpha|alfa|alpa|absen|tidak\s+hadir|tanpa\s+keterangan|bolos|tidak\s+ada|kosong)\b/i.test(
                rawStatus
              )
            ? 'alpha'
            : 'hadir';

          // Deduplicate accidental rapid double tool calls on the same student within 1.4s
          const nowTs = Date.now();
          if (
            lastAttendanceMarkRef.current &&
            lastAttendanceMarkRef.current.studentId === student.id &&
            lastAttendanceMarkRef.current.status === validStatus &&
            nowTs - lastAttendanceMarkRef.current.at < 1400
          ) {
            const curNext =
              roster.students.find((s) => (prevStatuses[s.id] ?? 'belum') === 'belum') ?? null;
            return {
              ok: true,
              deduplicated: true,
              className: roster.className,
              markedStudent: { number: student.number, name: student.name },
              status: validStatus,
              nextStudentToCall: curNext ? { number: curNext.number, name: curNext.name } : null,
              instruksiUcapan:
                'Status siswa ini barusan sudah tercatat. LANGSUNG DIAM dan jangan mengulang ucapan sebelumnya.',
            };
          }
          lastAttendanceMarkRef.current = { studentId: student.id, status: validStatus, at: nowTs };

          const nextStatuses = updateAttendanceStatusSync(roster.id, student.id, validStatus);
          const counts = computeAttendanceCounts(roster, nextStatuses);
          const nextStudent =
            roster.students.find((s) => (nextStatuses[s.id] ?? 'belum') === 'belum') ?? null;

          setLastMarkedStudent({
            id: student.id,
            number: student.number,
            name: student.name,
            status: validStatus,
          });
          callingStudentIdRef.current = nextStudent?.id ?? null;
          setCallingStudentId(nextStudent?.id ?? null);
          const allDone = !nextStudent && counts.total > 0;

          const izinNames = roster.students
            .filter((s) => nextStatuses[s.id] === 'izin')
            .map((s) => s.name);
          const sakitNames = roster.students
            .filter((s) => nextStatuses[s.id] === 'sakit')
            .map((s) => s.name);
          const alphaNames = roster.students
            .filter((s) => nextStatuses[s.id] === 'alpha')
            .map((s) => s.name);

          if (allDone) {
            // Keep daily recap board open and wait for Pak Guru Asari's confirmation before closing!
            setPendingAttendanceAutoClose(null);
            liveActionsRef.current?.flashWakeBanner(
              wasAlreadyComplete
                ? `Data ${student.name} diperbarui (${validStatus.toUpperCase()}) · Menunggu konfirmasi`
                : `Rekap Presensi Kelas ${roster.className} tampil · Menunggu konfirmasi Pak Guru`
            );
          } else {
            setPendingAttendanceAutoClose(null);
            liveActionsRef.current?.flashWakeBanner(
              `${student.name}: ${validStatus.toUpperCase()}${
                nextStudent ? ` → Berikutnya: ${nextStudent.name}` : ''
              }`
            );
          }

          const statusSpoken =
            validStatus === 'hadir'
              ? 'Hadir'
              : validStatus === 'izin'
              ? 'Izin'
              : validStatus === 'sakit'
              ? 'Sakit'
              : 'Alpha';

          return {
            ok: true,
            className: roster.className,
            markedStudent: { number: student.number, name: student.name },
            status: validStatus,
            counts,
            izinNames,
            sakitNames,
            alphaNames,
            nextStudentToCall: nextStudent
              ? { number: nextStudent.number, name: nextStudent.name }
              : null,
            allDone,
            awaitingRecapConfirmation: allDone,
            instruksiUcapan: allDone
              ? wasAlreadyComplete
                ? `[WAJIB 100% BAHASA INDONESIA] Status ${student.name} sudah diperbarui menjadi ${validStatus.toUpperCase()} pada papan rekapan Kelas ${roster.className} (Hadir ${counts.hadir}, Izin ${counts.izin}, Sakit ${counts.sakit}, Alpha ${counts.alpha}). Sampaikan perubahan sudah tercatat, lalu tanyakan lagi kepada Pak Guru Asari: "Apakah masih ada perubahan lagi, Pak Guru Asari, atau papan rekapan ini sudah boleh saya tutup otomatis?" JANGAN tutup dulu sebelum Pak Guru mengkonfirmasi lalu panggil finalize_attendance_recap(confirmed:true).`
                : `[WAJIB 100% BAHASA INDONESIA] Seluruh ${counts.total} siswa Kelas ${roster.className} sudah selesai dipresensi dan Papan Rekapan Absen Hari Ini sudah tampil di layar! Bacakan rekapan singkat hari ini (Hadir ${counts.hadir}, Izin ${counts.izin}${izinNames.length ? ` yaitu ${izinNames.join(', ')}` : ''}, Sakit ${counts.sakit}${sakitNames.length ? ` yaitu ${sakitNames.join(', ')}` : ''}, Alpha ${counts.alpha}${alphaNames.length ? ` yaitu ${alphaNames.join(', ')}` : ''}), lalu WAJIB tanyakan kepada Pak Guru Asari: "Pak Guru Asari, apakah ada perubahan data presensi hari ini sebelum papan rekapan ini saya tutup otomatis?" JANGAN menutup papan dulu sampai Pak Guru menjawab! Jika tidak ada perubahan/setuju tutup, panggil finalize_attendance_recap(confirmed:true). Jika ada perubahan, perbarui dengan mark_attendance.`
              : nextStudent
              ? `Tercatat ${student.name} (${statusSpoken}). Langsung ucapkan HANYA 1 kalimat super singkat: "${statusSpoken}. Nomor ${nextStudent.number}, ${nextStudent.name}!" lalu LANGSUNG DIAM menunggu jawaban. JANGAN mengulang ucapan!`
              : `Tercatat ${student.name} (${statusSpoken}).`,
          };
        }

        case 'get_attendance_summary': {
          const classQuery = String(args.className || '').trim();
          const roster = classQuery
            ? findClassByQuery(rostersRef.current, classQuery)
            : rostersRef.current.find((r) => r.id === activeAttendanceClassIdRef.current) ??
              rostersRef.current[0];
          if (!roster) {
            return { ok: false, error: 'Kelas tidak ditemukan.' };
          }
          const recKey = getAttendanceRecordKey(roster.id, dateKey);
          const statuses = attendanceMapRef.current[recKey]?.statuses ?? {};
          const counts = computeAttendanceCounts(roster, statuses);
          return {
            ok: true,
            className: roster.className,
            counts,
            izinNames: roster.students
              .filter((s) => statuses[s.id] === 'izin')
              .map((s) => s.name),
            sakitNames: roster.students
              .filter((s) => statuses[s.id] === 'sakit')
              .map((s) => s.name),
            alphaNames: roster.students
              .filter((s) => statuses[s.id] === 'alpha')
              .map((s) => s.name),
            belumNames: roster.students
              .filter((s) => (statuses[s.id] ?? 'belum') === 'belum')
              .map((s) => s.name),
          };
        }

        case 'finalize_attendance_recap': {
          const classQuery = String(args.className || '').trim();
          const roster = classQuery
            ? findClassByQuery(rostersRef.current, classQuery)
            : rostersRef.current.find((r) => r.id === activeAttendanceClassIdRef.current) ??
              rostersRef.current[0];
          const confirmed = args.confirmed !== false;
          const targetClassName = roster?.className ?? '';

          if (confirmed) {
            setPendingAttendanceAutoClose(targetClassName || 'aktif');
            liveActionsRef.current?.flashWakeBanner(
              `Rekap Presensi Kelas ${targetClassName} dikonfirmasi · Menutup otomatis...`
            );
            return {
              ok: true,
              confirmed: true,
              className: targetClassName,
              instruksiUcapan: `[WAJIB 100% BAHASA INDONESIA] Pak Guru Asari sudah mengkonfirmasi tidak ada perubahan. Ucapkan 1 kalimat singkat hangat (misalnya: "Baik Pak Guru Asari, data presensi Kelas ${targetClassName} hari ini sudah final dan tersimpan. Papan rekapan saya tutup otomatis sekarang ya!"), lalu diam menyimak.`,
            };
          }

          setPendingAttendanceAutoClose(null);
          liveActionsRef.current?.flashWakeBanner(
            `Menunggu perubahan data presensi Kelas ${targetClassName}`
          );
          return {
            ok: true,
            confirmed: false,
            className: targetClassName,
            instruksiUcapan: `[WAJIB 100% BAHASA INDONESIA] Papan rekapan presensi Kelas ${targetClassName} tetap terbuka. Tanyakan dengan ramah kepada Pak Guru Asari siswa mana yang ingin diubah status kehadirannya.`,
          };
        }

        case 'pick_random_student': {
          const classQuery = String(args.className || '').trim();
          const rawPurpose = String(args.purpose || 'umum').toLowerCase();
          const purpose: RandomPickPurpose =
            rawPurpose === 'pimpin_doa' ||
            rawPurpose === 'pertanyaan_materi' ||
            rawPurpose === 'jawab_pertanyaan' ||
            rawPurpose === 'maju_presentasi'
              ? rawPurpose
              : 'umum';

          const roster = classQuery
            ? findClassByQuery(rostersRef.current, classQuery)
            : rostersRef.current.find((r) => r.id === activeAttendanceClassIdRef.current) ??
              rostersRef.current[0];

          if (!roster || roster.students.length === 0) {
            return {
              berhasil: false,
              pesan: 'Daftar siswa kosong atau kelas tidak ditemukan. Sampaikan dalam Bahasa Indonesia.',
            };
          }

          const recKey = getAttendanceRecordKey(roster.id, dateKey);
          const statuses = attendanceMapRef.current[recKey]?.statuses ?? {};
          const eligible = roster.students.filter((s) => {
            const st = statuses[s.id] ?? 'belum';
            return st === 'hadir' || st === 'belum';
          });
          const pool = eligible.length > 0 ? eligible : roster.students;
          const chosen = pool[Math.floor(Math.random() * pool.length)];

          const topicFocus = String(args.topicFocus || '').trim();
          const curChapter = activeChapterRef.current;
          const materialTopicLabel = topicFocus
            ? `${curChapter.title} (${topicFocus})`
            : curChapter.title;

          setPickedStudent({
            id: Date.now(),
            studentName: chosen.name,
            studentNumber: chosen.number,
            className: roster.className,
            purpose,
            ...(purpose === 'pertanyaan_materi'
              ? { frontStatus: 'waiting' as const, materialTopic: materialTopicLabel }
              : {}),
          });
          setCuteGestureSignal((n) => n + 1);

          const isQuestioningPurpose =
            purpose === 'pertanyaan_materi' ||
            purpose === 'jawab_pertanyaan' ||
            purpose === 'maju_presentasi';

          if (isQuestioningPurpose) {
            // Lock out auto-standby while student is being questioned until Pak Guru Asari explicitly confirms!
            liveActionsRef.current?.startStudentQuizSession({
              studentName: chosen.name,
              className: roster.className,
              purpose,
            });
          } else {
            liveActionsRef.current?.stopStudentQuizSession();
          }

          if (purpose === 'pertanyaan_materi') {
            // Auto-enable classroom camera & start live front-of-class presence detection loop!
            void liveActionsRef.current?.startCamera();
            liveActionsRef.current?.startFrontQuizWatch({
              studentName: chosen.name,
              studentNumber: chosen.number,
              className: roster.className,
              chapterTitle: curChapter.title,
              grade: curChapter.grade,
              topicFocus: topicFocus || undefined,
            });
          } else {
            liveActionsRef.current?.stopFrontQuizWatch();
          }

          liveActionsRef.current?.flashWakeBanner(
            purpose === 'pimpin_doa'
              ? `Pemimpin Doa: ${chosen.name} (${roster.className}) · Maju ke depan`
              : purpose === 'pertanyaan_materi'
              ? `Pertanyaan Materi: ${chosen.name} (${roster.className}) · Menunggu di depan kelas`
              : `Siswa terpilih: ${chosen.name} (${roster.className})`
          );

          const activeVoiceLabel =
            speakingRobotRef.current === 'jora'
              ? 'wanita dewasa Indonesia yang hangat, ceria, dan stabil'
              : 'pria dewasa Indonesia yang sama, hangat, dan stabil';
          const botLabel = speakingRobotRef.current === 'jora' ? 'Jora' : 'Joe';

          return {
            berhasil: true,
            tujuan: purpose,
            kelas: roster.className,
            nomorAbsen: chosen.number,
            namaSiswa: chosen.name,
            materiAktif: `Kelas ${curChapter.grade} SMP Bab ${curChapter.chapterNumber}: ${materialTopicLabel}`,
            statusDepanKelas: purpose === 'pertanyaan_materi' ? 'menunggu_siswa_maju' : undefined,
            wajibKonfirmasiStandbyKePakGuru: isQuestioningPurpose,
            instruksiUcapan:
              purpose === 'pimpin_doa'
                ? `WAJIB 100% Bahasa Indonesia dengan karakter suara ${activeVoiceLabel}: Umumkan bahwa ananda ${chosen.name} (nomor absen ${chosen.number}, Kelas ${roster.className}) terpilih untuk memimpin doa saat ini, lalu LANGSUNG panggil nama ${chosen.name} untuk maju ke depan kelas memimpin doa bersama teman-teman!`
                : purpose === 'pertanyaan_materi'
                ? `WAJIB 100% Bahasa Indonesia dengan karakter suara ${activeVoiceLabel}: Umumkan dengan semangat bahwa siswa terpilih secara acak adalah ananda ${chosen.name} (nomor absen ${chosen.number}, Kelas ${roster.className}), lalu PANGGIL ananda ${chosen.name} untuk segera maju ke depan kelas! LARANGAN MUTLAK: JANGAN sebutkan atau bocorkan pertanyaannya dulu sebelum ananda ${chosen.name} benar-benar terdeteksi sudah berdiri di depan kelas! Akhiri dengan: "Silakan ananda ${chosen.name} maju ke depan kelas ya, ${botLabel} tunggu sampai terlihat berdiri siap di depan kelas baru pertanyaannya saya bacakan!" lalu LANGSUNG DIAM menunggu. Ingat: nanti setelah sesi tanya jawab selesai, WAJIB konfirmasi dulu kepada Pak Guru Asari sebelum memanggil enter_standby_mode!`
                : isQuestioningPurpose
                ? `WAJIB 100% Bahasa Indonesia dengan karakter suara ${activeVoiceLabel}: Umumkan bahwa ananda ${chosen.name} (nomor absen ${chosen.number}, Kelas ${roster.className}) terpilih untuk menjawab pertanyaan / maju. Setelah selesai, WAJIB konfirmasi dulu kepada Pak Guru Asari apakah ${botLabel} boleh kembali ke mode standby sebelum memanggil enter_standby_mode!`
                : `WAJIB 100% Bahasa Indonesia dengan karakter suara ${activeVoiceLabel}: Umumkan bahwa ananda ${chosen.name} (nomor absen ${chosen.number}, Kelas ${roster.className}) terpilih secara acak.`,
          };
        }

        case 'confirm_student_at_front': {
          liveActionsRef.current?.stopFrontQuizWatch();
          const detectedName = String(args.studentName || '').trim();
          const detectedVia = String(args.detectedVia || 'kamera');
          const curChapter = activeChapterRef.current;

          setPickedStudent((prev) =>
            prev
              ? {
                  ...prev,
                  frontStatus: 'at_front',
                }
              : prev
          );
          setCuteGestureSignal((n) => n + 1);
          liveActionsRef.current?.flashWakeBanner(
            `${detectedName || 'Siswa'} terdeteksi di depan kelas · Pertanyaan dimulai!`
          );

          const activeVoiceLabel =
            speakingRobotRef.current === 'jora'
              ? 'wanita dewasa Indonesia yang hangat, ceria, dan stabil'
              : 'pria dewasa Indonesia yang sama, hangat, dan stabil';
          const botLabel = speakingRobotRef.current === 'jora' ? 'Jora' : 'Joe';

          return {
            berhasil: true,
            terdeteksiDiDepan: true,
            via: detectedVia,
            namaSiswa: detectedName,
            materiAktif: `Kelas ${curChapter.grade} SMP Bab ${curChapter.chapterNumber}: ${curChapter.title}`,
            ringkasanMateri: curChapter.summary,
            wajibKonfirmasiStandbyKePakGuru: true,
            instruksiUcapan: `WAJIB 100% Bahasa Indonesia dengan karakter suara ${activeVoiceLabel}: Sambut dengan hangat bahwa ananda ${detectedName || 'terpilih'} sudah siap di depan kelas, lalu LANGSUNG ajukan 1 pertanyaan acak yang jelas, tajam, dan 100% sesuai materi "${curChapter.title}"! Setelah membacakan pertanyaan, LANGSUNG DIAM mendengarkan jawaban siswa. INGAT WAJIB: setelah siswa selesai menjawab dan kamu memberi apresiasi, JANGAN langsung masuk mode standby sendiri — WAJIB tanya konfirmasi dulu kepada Pak Guru Asari ("Pak Guru Asari, sesi pertanyaan untuk ananda ${detectedName || 'terpilih'} sudah selesai. Apakah ${botLabel} boleh kembali ke mode standby sekarang, Pak?") lalu panggil enter_standby_mode setelah Bapak menyetujui!`,
          };
        }

        case 'enter_standby_mode': {
          liveActionsRef.current?.stopFrontQuizWatch();
          liveActionsRef.current?.requestStandbyAfterTurn();
          setPickedStudent(null);
          const wakeCue =
            activeRobotsRef.current === 'both'
              ? 'Halo JOE atau Halo JORA'
              : speakingRobotRef.current === 'jora'
              ? 'Halo JORA'
              : 'Halo JOE';
          liveActionsRef.current?.flashWakeBanner(
            `${activeBotUpper} kembali ke Mode Standby · Panggil "${wakeCue}"`
          );

          return {
            berhasil: true,
            modeStandby: true,
            panggilanAktifkan: wakeCue,
            instruksiUcapan: `Pak Guru Asari sudah mengonfirmasi masuk Mode Standby. Ucapkan HANYA 1 kalimat penutup singkat dan ramah dalam Bahasa Indonesia ("Siap Pak Guru Asari, ${activeBotShort} kembali ke mode standby. Panggil '${wakeCue}' kapan saja jika Bapak membutuhkan bantuan!") lalu LANGSUNG DIAM.`,
          };
        }

        case 'start_class_timer': {
          const rawMins = Number(args.minutes);
          const minutes = Number.isFinite(rawMins)
            ? Math.max(0.5, Math.min(120, rawMins))
            : 5;
          const label = String(args.label || 'Timer Kelas').trim() || 'Timer Kelas';

          setActiveTimer({
            id: Date.now(),
            label,
            totalSeconds: Math.round(minutes * 60),
          });
          liveActionsRef.current?.flashWakeBanner(`Timer ${minutes} menit · ${label}`);

          return { ok: true, minutes, label };
        }

        case 'open_chapter_material': {
          const grade = Number(args.grade);
          const chapNum = Number(args.chapterNumber);
          const topicQuery = String(args.topicQuery || '').toLowerCase().trim();

          let found: ChapterData | undefined;
          if (grade && chapNum) {
            found = CURRICULUM_CHAPTERS.find(
              (c) => c.grade === grade && c.chapterNumber === chapNum
            );
          }
          if (!found && topicQuery) {
            found = CURRICULUM_CHAPTERS.find(
              (c) =>
                c.title.toLowerCase().includes(topicQuery) ||
                c.summary.toLowerCase().includes(topicQuery)
            );
          }
          if (!found && grade) {
            found = CURRICULUM_CHAPTERS.find((c) => c.grade === grade);
          }
          if (!found) {
            found = activeChapterRef.current;
          }

          const requestedMode = String(args.taskMode || 'materi_lengkap');
          const chosenMode: RobotTaskMode =
            requestedMode === 'contoh_nyata' || requestedMode === 'diskusi_praktik'
              ? requestedMode
              : 'materi_lengkap';
          // Always operate strictly as quiet slide assistant while Pak Guru Asari teaches
          const chosenRole: SlideTeachingRole = 'slide_assistant';

          const nextSlides = buildChapterSlides(found);
          const slideIdx = getInitialSlideForTask(chosenMode);
          const targetSlide = nextSlides[slideIdx] ?? nextSlides[0];

          activeChapterRef.current = found;
          slidesRef.current = nextSlides;
          activeSlideIndexRef.current = slideIdx;
          slideRoleRef.current = chosenRole;
          setActiveChapter(found);
          setTaskMode(chosenMode);
          setSlideRole(chosenRole);
          setActiveSlideIndex(slideIdx);
          setIsAttendanceOpen(false);
          setIsSlideOpen(true);
          liveActionsRef.current?.flashWakeBanner(
            `Materi Kelas ${found.grade} Bab ${found.chapterNumber} tampil`
          );

          return {
            ok: true,
            grade: found.grade,
            chapterNumber: found.chapterNumber,
            title: found.title,
            presenterRole: chosenRole,
            activeSlideNumber: targetSlide.slideNumber,
            slideHeading: targetSlide.heading,
            wajibKonfirmasiStandbyKePakGuru: true,
            instruksiUcapan: `Materi Kelas ${found.grade} Bab ${found.chapterNumber} (${found.title}) sudah ditampilkan. JANGAN jelaskan isi materinya! Ucapkan 1–2 kalimat singkat dalam Bahasa Indonesia untuk mengonfirmasi materi sudah tampil SEKALIGUS meminta izin sebelum masuk Mode Standby ("Siap Pak Guru Asari, materi Bab ${found.chapterNumber} sudah tampil di layar. Apakah ${activeBotShort} boleh masuk ke mode standby sekarang agar Bapak bisa mengajar, Pak?") lalu DIAM menunggu jawaban Pak Guru Asari! Panggil enter_standby_mode HANYA setelah Bapak mengonfirmasi.`,
          };
        }

        case 'control_slide': {
          const action = String(args.action || 'open');
          slideRoleRef.current = 'slide_assistant';
          setSlideRole('slide_assistant');
          const currentSlides = slidesRef.current;
          let nextIdx = activeSlideIndexRef.current;

          if (action === 'close') {
            setIsSlideOpen(false);
            setIsSummaryOpen(false);
            setIsDashboardOpen(false);
            setIsPublicSpeakingOpen(false);
            setIsPublicSpeakingDocked(false);
            setIsSlideFullscreen(false);
            setIsVideoFullscreen(false);
            try {
              if (document.fullscreenElement) {
                void document.exitFullscreen?.().catch(() => {});
              }
            } catch {
              // ignore
            }
            liveActionsRef.current?.flashWakeBanner('Slide materi ditutup');
            return {
              ok: true,
              isOpen: false,
              instruksiUcapan: `Slide materi sudah ${activeBotShort} tutup di layar. Konfirmasi singkat 1 kalimat dalam Bahasa Indonesia lalu diam.`,
            };
          }
          if (action === 'fullscreen') {
            setIsAttendanceOpen(false);
            setIsSlideOpen(true);
            setIsSlideFullscreen(true);
            try {
              if (!document.fullscreenElement) {
                void document.documentElement.requestFullscreen?.().catch(() => {});
              }
            } catch {
              // full-viewport overlay still active
            }
            const slide = currentSlides[nextIdx] ?? currentSlides[0];
            liveActionsRef.current?.flashWakeBanner(
              `Slide ${slide.slideNumber} diperbesar (Fullscreen)`
            );
            return {
              ok: true,
              isOpen: true,
              isFullscreen: true,
              slideNumber: slide.slideNumber,
              instruksiUcapan: `Slide ${slide.slideNumber} sudah diperbesar menjadi tampilan layar penuh (fullscreen). Konfirmasi singkat 1 kalimat dalam Bahasa Indonesia lalu diam.`,
            };
          }
          if (action === 'exit_fullscreen') {
            setIsSlideFullscreen(false);
            setIsVideoFullscreen(false);
            try {
              if (document.fullscreenElement) {
                void document.exitFullscreen?.().catch(() => {});
              }
            } catch {
              // ignore
            }
            liveActionsRef.current?.flashWakeBanner('Keluar dari tampilan layar penuh');
            return {
              ok: true,
              isFullscreen: false,
              instruksiUcapan:
                'Tampilan layar penuh sudah dikecilkan kembali ke tampilan normal. Konfirmasi singkat 1 kalimat dalam Bahasa Indonesia lalu diam.',
            };
          }
          if (action === 'next') {
            nextIdx = Math.min(currentSlides.length - 1, nextIdx + 1);
          } else if (action === 'prev') {
            nextIdx = Math.max(0, nextIdx - 1);
          } else if (action === 'goto') {
            const num = Number(args.slideNumber);
            if (Number.isFinite(num) && num >= 1 && num <= currentSlides.length) {
              nextIdx = num - 1;
            }
          }

          activeSlideIndexRef.current = nextIdx;
          setActiveSlideIndex(nextIdx);
          setIsAttendanceOpen(false);
          setIsSlideOpen(true);
          const slide = currentSlides[nextIdx] ?? currentSlides[0];

          return {
            ok: true,
            isOpen: true,
            presenterRole: 'slide_assistant',
            slideNumber: slide.slideNumber,
            shortTitle: slide.shortTitle,
            heading: slide.heading,
            wajibKonfirmasiStandbyKePakGuru: true,
            instruksiUcapan: `Slide ${slide.slideNumber} (${slide.shortTitle}) sudah tampil di layar. JANGAN jelaskan isi slide! Ucapkan singkat ("Siap Pak, Slide ${slide.slideNumber} sudah tampil. Apakah ${activeBotShort} boleh masuk ke mode standby sekarang, Pak?") lalu DIAM menunggu konfirmasi Pak Guru Asari sebelum memanggil enter_standby_mode.`,
          };
        }

        case 'play_youtube_video': {
          const wantFullscreen = args.fullscreen !== false;
          const rawVideoIdx = Number(args.videoIndex);
          const videoIdx =
            Number.isFinite(rawVideoIdx) && rawVideoIdx >= 1 ? Math.floor(rawVideoIdx) - 1 : 0;

          // Jump directly to the Video Materi slide (Slide 2 / index 1 in Kurikulum Merdeka 6-stage flow)
          const foundVideoSlideIdx = slidesRef.current.findIndex((s) => s.isVideoSlide);
          const videoSlideIdx =
            foundVideoSlideIdx >= 0
              ? foundVideoSlideIdx
              : Math.min(1, Math.max(0, slidesRef.current.length - 1));
          activeSlideIndexRef.current = videoSlideIdx;
          slideRoleRef.current = 'slide_assistant';
          setSlideRole('slide_assistant');
          setActiveSlideIndex(videoSlideIdx);
          setIsAttendanceOpen(false);
          setIsSlideOpen(true);
          setRequestedVideoIndex(videoIdx);
          setPlayYouTubeSignal((n) => n + 1);
          setIsVideoFullscreen(wantFullscreen);
          if (wantFullscreen) {
            setIsSlideFullscreen(true);
            try {
              if (!document.fullscreenElement) {
                void document.documentElement.requestFullscreen?.().catch(() => {});
              }
            } catch {
              // full-viewport cinema overlay handles fullscreen reliably
            }
          }
          const chap = activeChapterRef.current;
          liveActionsRef.current?.flashWakeBanner(
            `Memutar Video YouTube · Kelas ${chap.grade} Bab ${chap.chapterNumber} (Fullscreen)`
          );

          return {
            ok: true,
            chapterTitle: chap.title,
            slideNumber: videoSlideIdx + 1,
            fullscreen: wantFullscreen,
            instruksiUcapan: `Video pembelajaran YouTube untuk Bab ${chap.chapterNumber} (${chap.title}) langsung diputar dalam tampilan layar penuh (fullscreen). Ucapkan 1 kalimat singkat dalam Bahasa Indonesia ("Siap Pak Guru Asari, video pembelajaran YouTube sudah ${activeBotShort} putar dalam layar penuh, selamat menyaksikan anak-anak!") lalu LANGSUNG DIAM agar suara video YouTube terdengar jelas!`,
          };
        }

        case 'start_ice_breaking': {
          const rawAction = String(args.action || '').toLowerCase().trim();
          const query = String(args.videoQuery || args.gameQuery || '').trim();
          const matchedVideo = query ? findIceBreakingVideoByQuery(query) : null;

          if (rawAction === 'close') {
            setActiveIceBreakingVideoId(null);
            setIsIceBreakingOpen(false);
            liveActionsRef.current?.flashWakeBanner('Ice Breaking Video ditutup');
            return {
              ok: true,
              action: 'close',
              instruksiUcapan: `Siap Pak Guru Asari, layar Ice Breaking Video sudah ${activeBotShort} tutup. Konfirmasi singkat 1 kalimat dalam Bahasa Indonesia lalu diam.`,
            };
          }

          if (
            rawAction === 'scroll_down' ||
            rawAction === 'scroll_up' ||
            rawAction === 'scroll_top' ||
            rawAction === 'scroll_bottom'
          ) {
            const dirMap: Record<string, IceBreakingScrollCommand['direction']> = {
              scroll_down: 'down',
              scroll_up: 'up',
              scroll_top: 'top',
              scroll_bottom: 'bottom',
            };
            const direction = dirMap[rawAction] ?? 'down';
            setIsIceBreakingOpen(true);
            setActiveIceBreakingVideoId(null);
            setIceBreakingScrollCommand({ direction, nonce: Date.now() });
            const dirLabel =
              direction === 'down'
                ? 'ke bawah'
                : direction === 'up'
                ? 'ke atas'
                : direction === 'top'
                ? 'ke bagian paling atas'
                : 'ke bagian paling bawah';
            liveActionsRef.current?.flashWakeBanner(`Daftar Ice Breaking digeser ${dirLabel}`);
            return {
              ok: true,
              action: rawAction,
              instruksiUcapan: `Siap Pak Guru Asari, daftar poster Ice Breaking sudah ${activeBotShort} geser ${dirLabel}. Konfirmasi singkat 1 kalimat lalu diam menunggu pilihan video.`,
            };
          }

          if (rawAction === 'back_to_list') {
            setIsIceBreakingOpen(true);
            setActiveIceBreakingVideoId(null);
            liveActionsRef.current?.flashWakeBanner('Kembali ke Daftar 14 Poster Ice Breaking');
            return {
              ok: true,
              action: 'back_to_list',
              instruksiUcapan: `Daftar 14 poster video Ice Breaking sudah ditampilkan kembali. Tanyakan singkat video mana yang ingin diputar berikutnya lalu diam.`,
            };
          }

          // Close competing overlays before showing Ice Breaking Video gallery / player
          setIsSlideOpen(false);
          setIsAttendanceOpen(false);
          setIsDebateMiniOpen(false);
          setIsRoleplayTheaterOpen(false);
          setIsQuickMusicPickerOpen(false);
          setStageCeremonyRecipient(null);
          setIsSlideFullscreen(false);
          setIsVideoFullscreen(false);

          if ((rawAction === 'play' || Boolean(matchedVideo)) && matchedVideo) {
            setIsIceBreakingOpen(true);
            setActiveIceBreakingVideoId(matchedVideo.id);
            setCuteGestureSignal((n) => n + 1);
            liveActionsRef.current?.flashWakeBanner(
              `Memutar Ice Breaking #${matchedVideo.number}: ${matchedVideo.title}`
            );
            return {
              ok: true,
              action: 'play',
              videoNumber: matchedVideo.number,
              videoTitle: matchedVideo.title,
              channel: matchedVideo.channel,
              instruksiUcapan: `Siap Pak Guru Asari! Video Ice Breaking nomor ${matchedVideo.number}, "${matchedVideo.title}", langsung ${activeBotShort} putar di layar! Ucapkan 1 kalimat penyemangat singkat untuk siswa lalu LANGSUNG DIAM agar musik video YouTube terdengar jelas!`,
            };
          }

          // Default: open full-screen 14-video poster gallery
          setActiveIceBreakingVideoId(null);
          setIsIceBreakingOpen(true);
          setCuteGestureSignal((n) => n + 1);
          liveActionsRef.current?.flashWakeBanner('Ice Breaking Video · 14 Pilihan Poster');
          return {
            ok: true,
            action: 'open',
            totalVideos: ICE_BREAKING_VIDEOS.length,
            instruksiUcapan: `Siap Pak Guru Asari, 14 poster video Ice Breaking sudah tampil semua di layar! Ucapkan singkat 1 kalimat saja tanpa membacakan judul satu per satu: "Video Ice Breaking nomor berapa atau judul mana yang ingin diputar, Pak Guru Asari?" Lalu LANGSUNG DIAM menunggu pilihan!`,
          };
        }

        case 'control_camera': {
          const enabled = Boolean(args.enabled);
          if (enabled) {
            void liveActionsRef.current?.startCamera();
          } else {
            liveActionsRef.current?.stopCamera();
          }
          liveActionsRef.current?.flashWakeBanner(
            enabled ? 'Kamera kelas dinyalakan' : 'Kamera kelas dimatikan'
          );
          return { ok: true, cameraEnabled: enabled };
        }

        case 'perform_robot_gesture': {
          setCuteGestureSignal((n) => n + 1);
          return {
            ok: true,
            performed: true,
            reason: String(args.reason || 'sapa'),
          };
        }

        case 'control_robot_stage_pose': {
          const action = String(args.action || 'face_back');
          const rawTarget = String(args.target || '').toLowerCase();
          const currentCast = activeRobotsRef.current;
          const resolvedTarget: 'joe' | 'jora' | 'both' =
            rawTarget === 'joe' || rawTarget === 'jora' || rawTarget === 'both'
              ? rawTarget
              : currentCast === 'both'
              ? 'both'
              : currentCast === 'jora'
              ? 'jora'
              : 'joe';

          const targetLabel =
            resolvedTarget === 'both'
              ? 'JOE dan JORA'
              : resolvedTarget === 'jora'
              ? 'JORA'
              : 'JOE';

          if (action === 'face_back') {
            setRobotFacingBack((prev) => ({
              joe: resolvedTarget === 'both' || resolvedTarget === 'joe' ? true : prev.joe,
              jora: resolvedTarget === 'both' || resolvedTarget === 'jora' ? true : prev.jora,
            }));
            liveActionsRef.current?.flashWakeBanner(
              `${targetLabel} balik menghadap belakang`
            );
            return {
              ok: true,
              action,
              target: resolvedTarget,
              instruksiUcapan: `[WAJIB 100% BAHASA INDONESIA ONLY] Siap Pak Guru Asari! ${targetLabel} sekarang sudah balik badan menghadap ke belakang. Konfirmasi singkat & ceria 1 kalimat Bahasa Indonesia lalu diam.`,
            };
          }

          if (action === 'face_front') {
            setRobotFacingBack((prev) => ({
              joe: resolvedTarget === 'both' || resolvedTarget === 'joe' ? false : prev.joe,
              jora: resolvedTarget === 'both' || resolvedTarget === 'jora' ? false : prev.jora,
            }));
            liveActionsRef.current?.flashWakeBanner(
              `${targetLabel} menghadap depan kembali`
            );
            return {
              ok: true,
              action,
              target: resolvedTarget,
              instruksiUcapan: `[WAJIB 100% BAHASA INDONESIA ONLY] Siap Pak Guru Asari! ${targetLabel} sudah balik menghadap ke depan lagi. Konfirmasi singkat & ceria 1 kalimat Bahasa Indonesia lalu diam.`,
            };
          }

          if (action === 'swap_positions') {
            const nextSwapped = !isRobotPositionsSwappedRef.current;
            isRobotPositionsSwappedRef.current = nextSwapped;
            setIsRobotPositionsSwapped(nextSwapped);

            const posDesc = nextSwapped
              ? 'JOE pindah ke sisi kanan dan JORA pindah ke sisi kiri'
              : 'JOE kembali ke sisi kiri dan JORA kembali ke sisi kanan';

            liveActionsRef.current?.flashWakeBanner(
              currentCast === 'both'
                ? `Bertukar tempat: ${nextSwapped ? 'JORA kiri · JOE kanan' : 'JOE kiri · JORA kanan'}`
                : `${targetLabel} pindah ke sisi ${
                    (currentCast === 'jora' ? !nextSwapped : nextSwapped) ? 'kanan' : 'kiri'
                  }`
            );

            return {
              ok: true,
              action,
              swapped: nextSwapped,
              instruksiUcapan: `[WAJIB 100% BAHASA INDONESIA ONLY] Siap Pak Guru Asari! ${
                currentCast === 'both' ? posDesc : `${targetLabel} sudah berpindah sisi panggung`
              }. Konfirmasi singkat & ceria 1 kalimat Bahasa Indonesia lalu diam.`,
            };
          }

          // reset_positions
          isRobotPositionsSwappedRef.current = false;
          setIsRobotPositionsSwapped(false);
          setRobotFacingBack({ joe: false, jora: false });
          liveActionsRef.current?.flashWakeBanner(
            'Posisi JOE (kiri) & JORA (kanan) kembali semula'
          );
          return {
            ok: true,
            action: 'reset_positions',
            instruksiUcapan: `[WAJIB 100% BAHASA INDONESIA ONLY] Siap Pak Guru Asari! Posisi dan arah hadap robot sudah kembali ke semula. Konfirmasi singkat 1 kalimat Bahasa Indonesia lalu diam.`,
          };
        }

        case 'control_app_menu': {
          const menu = String(args.menu || 'semua');
          const action = String(args.action || 'open') === 'close' ? 'close' : 'open';
          const isOpen = action === 'open';

          const closeAllModals = () => {
            setIsVoiceModalOpen(false);
            setIsRosterModalOpen(false);
            setIsGuideOpen(false);
            setIsDashboardOpen(false);
            setIsAdminDashboardOpen(false);
            setIsAnalysisOpen(false);
            setIsRemoteModalOpen(false);
            setIsIceBreakingOpen(false);
            setIsGradebookOpen(false);
            setIsSummaryOpen(false);
            setIsLkpdOpen(false);
            setIsMonthlyReportOpen(false);
            setIsExitTicketOpen(false);
            setIsCharacterPointsOpen(false);
            setIsDebateMiniOpen(false);
            setIsQuickMusicPickerOpen(false);
            setIsInspirationGalleryOpen(false);
            setIsPublicSpeakingOpen(false);
            setIsPublicSpeakingDocked(false);
          };

          const exitAnyFullscreen = () => {
            setIsSlideFullscreen(false);
            setIsVideoFullscreen(false);
            try {
              if (document.fullscreenElement) {
                void document.exitFullscreen?.().catch(() => {});
              }
            } catch {
              // ignore
            }
          };

          if (menu === 'semua') {
            if (isOpen) {
              setIsTopMenuVisible(true);
              setIsBottomControlVisible(true);
              setIsDockCollapsed(false);
              liveActionsRef.current?.flashWakeBanner('Menu atas & tombol kontrol ditampilkan');
              return {
                ok: true,
                menu: 'semua',
                action: 'open',
                instruksiUcapan:
                  `Siap Pak Guru Asari, menu bagian atas dan tombol kontrol di bawah sudah ${activeBotShort} tampilkan kembali. Konfirmasi singkat 1 kalimat dalam Bahasa Indonesia lalu diam.`,
              };
            }
            closeAllModals();
            exitAnyFullscreen();
            setIsAttendanceOpen(false);
            setIsSlideOpen(false);
            setIsTopMenuVisible(false);
            setIsBottomControlVisible(false);
            setIsDockCollapsed(true);
            setActiveTimer(null);
            setPickedStudent(null);
            setCallingStudentId(null);
            callingStudentIdRef.current = null;
            setFaseDHideNonce((n) => n + 1);
            liveActionsRef.current?.flashWakeBanner('Semua menu & tombol kontrol disembunyikan');
            return {
              ok: true,
              menu: 'semua',
              action: 'close',
              instruksiUcapan:
                `Semua menu dan tombol kontrol sudah ${activeBotShort} sembunyikan, layar kembali bersih. Konfirmasi singkat 1 kalimat dalam Bahasa Indonesia lalu diam.`,
            };
          }

          if (menu === 'menu_atas') {
            setIsTopMenuVisible(isOpen);
            liveActionsRef.current?.flashWakeBanner(
              isOpen ? 'Menu bagian atas ditampilkan' : 'Menu bagian atas disembunyikan'
            );
            return {
              ok: true,
              menu,
              isOpen,
              instruksiUcapan: isOpen
                ? `Menu bagian atas sudah ${activeBotShort} tampilkan di layar. Konfirmasi singkat 1 kalimat dalam Bahasa Indonesia lalu diam.`
                : `Menu bagian atas sudah ${activeBotShort} sembunyikan agar layar bersih. Konfirmasi singkat 1 kalimat dalam Bahasa Indonesia lalu diam.`,
            };
          }

          if (menu === 'menu_dan_kontrol') {
            setIsTopMenuVisible(isOpen);
            setIsBottomControlVisible(isOpen);
            setIsDockCollapsed(!isOpen);
            liveActionsRef.current?.flashWakeBanner(
              isOpen
                ? 'Menu atas & tombol kontrol bawah ditampilkan'
                : 'Menu atas & tombol kontrol bawah disembunyikan'
            );
            return {
              ok: true,
              menu,
              isOpen,
              instruksiUcapan: isOpen
                ? `Siap Pak Guru Asari, tampilan menu di atas dan tombol kontrol di bawah sudah ${activeBotShort} tampilkan. Konfirmasi singkat 1 kalimat dalam Bahasa Indonesia lalu diam.`
                : `Siap Pak Guru Asari, menu di atas dan tombol kontrol di bawah sudah ${activeBotShort} sembunyikan kembali. Konfirmasi singkat 1 kalimat dalam Bahasa Indonesia lalu diam.`,
            };
          }

          if (menu === 'panel_kontrol') {
            setIsBottomControlVisible(isOpen);
            setIsDockCollapsed(!isOpen);
            liveActionsRef.current?.flashWakeBanner(
              isOpen ? 'Tombol kontrol bawah ditampilkan' : 'Tombol kontrol bawah disembunyikan'
            );
            return {
              ok: true,
              menu,
              isOpen,
              instruksiUcapan: isOpen
                ? `Tombol kontrol di bawah sudah ${activeBotShort} tampilkan di layar. Konfirmasi singkat 1 kalimat dalam Bahasa Indonesia lalu diam.`
                : `Tombol kontrol di bawah sudah ${activeBotShort} sembunyikan agar layar bersih. Konfirmasi singkat 1 kalimat dalam Bahasa Indonesia lalu diam.`,
            };
          }

          if (menu === 'absensi') {
            if (isOpen) {
              closeAllModals();
              exitAnyFullscreen();
              setIsSlideOpen(false);
              setIsAttendanceOpen(true);
              liveActionsRef.current?.flashWakeBanner('Papan Absensi dibuka');
            } else {
              setIsAttendanceOpen(false);
              setCallingStudentId(null);
              callingStudentIdRef.current = null;
              liveActionsRef.current?.flashWakeBanner('Papan Absensi ditutup');
            }
            return {
              ok: true,
              menu,
              isOpen,
              instruksiUcapan: isOpen
                ? `Papan absensi sudah ${activeBotShort} buka di layar. Konfirmasi singkat 1 kalimat dalam Bahasa Indonesia.`
                : `Papan absensi sudah ${activeBotShort} tutup. Konfirmasi singkat 1 kalimat dalam Bahasa Indonesia.`,
            };
          }

          if (menu === 'slide') {
            if (isOpen) {
              closeAllModals();
              setIsAttendanceOpen(false);
              setIsSlideOpen(true);
              liveActionsRef.current?.flashWakeBanner('Papan Slide Materi dibuka');
            } else {
              setIsSlideOpen(false);
              setIsSummaryOpen(false);
              setIsDashboardOpen(false);
              setIsPublicSpeakingOpen(false);
              setIsPublicSpeakingDocked(false);
              exitAnyFullscreen();
              liveActionsRef.current?.flashWakeBanner('Papan Slide Materi ditutup');
            }
            return {
              ok: true,
              menu,
              isOpen,
              wajibKonfirmasiStandbyKePakGuru: isOpen,
              instruksiUcapan: isOpen
                ? `Papan slide materi sudah ${activeBotShort} buka di layar. Konfirmasi singkat lalu tanyakan kepada Pak Guru Asari apakah ${activeBotShort} boleh masuk ke mode standby sekarang sebelum memanggil enter_standby_mode.`
                : `Papan slide materi sudah ${activeBotShort} tutup. Konfirmasi singkat 1 kalimat dalam Bahasa Indonesia lalu diam.`,
            };
          }

          if (menu === 'progress_kompetensi') {
            if (isOpen) {
              const expandDetail = args.expanded !== false;
              setFaseDShowCommand((prev) => ({
                nonce: (prev?.nonce ?? 0) + 1,
                expanded: expandDetail,
              }));
              liveActionsRef.current?.flashWakeBanner(
                'Progress Kompetensi Kurikulum Merdeka Fase D ditampilkan'
              );
              const doneSet = new Set(completedChapterIdsRef.current);
              const totalBab = CURRICULUM_CHAPTERS.length;
              const babTuntas = CURRICULUM_CHAPTERS.filter((c) => doneSet.has(c.id)).length;
              const persentaseTotal = totalBab > 0 ? Math.round((babTuntas / totalBab) * 100) : 0;
              const elements = [
                'Pancasila',
                'UUD NRI Tahun 1945',
                'Bhinneka Tunggal Ika',
                'NKRI',
              ] as const;
              const rincianElemen = elements.map((el) => {
                const list = CURRICULUM_CHAPTERS.filter((c) => c.element === el);
                const done = list.filter((c) => doneSet.has(c.id)).length;
                return {
                  elemen: el,
                  tuntas: done,
                  total: list.length,
                  persen: list.length > 0 ? Math.round((done / list.length) * 100) : 0,
                };
              });
              return {
                ok: true,
                menu,
                isOpen: true,
                totalBab,
                babTuntas,
                persentaseTotal,
                rincianElemen,
                instruksiUcapan: `Indikator progress pencapaian kompetensi Kurikulum Merdeka Fase D sudah ${activeBotShort} tampilkan di layar (saat ini ${babTuntas} dari ${totalBab} bab atau ${persentaseTotal}% tercapai). Sampaikan konfirmasi singkat beserta angka pencapaian ini dalam 1–2 kalimat Bahasa Indonesia lalu diam.`,
              };
            }

            setFaseDHideNonce((n) => n + 1);
            liveActionsRef.current?.flashWakeBanner(
              'Progress Kompetensi Kurikulum Merdeka Fase D disembunyikan'
            );
            return {
              ok: true,
              menu,
              isOpen: false,
              instruksiUcapan: `Indikator progress pencapaian kompetensi Kurikulum Merdeka Fase D sudah ${activeBotShort} sembunyikan dari layar. Konfirmasi singkat 1 kalimat dalam Bahasa Indonesia lalu diam.`,
            };
          }

          if (menu === 'rangkuman') {
            if (isOpen) {
              closeAllModals();
              setIsSummaryOpen(true);
              liveActionsRef.current?.flashWakeBanner('Rangkuman Materi dibuka untuk dicatat siswa');
            } else {
              setIsSummaryOpen(false);
              liveActionsRef.current?.flashWakeBanner('Rangkuman Materi ditutup');
            }
            return {
              ok: true,
              menu,
              isOpen,
              wajibKonfirmasiStandbyKePakGuru: isOpen,
              instruksiUcapan: isOpen
                ? `Rangkuman materi sudah ${activeBotShort} tampilkan di layar agar anak-anak bisa mencatatnya. Konfirmasi singkat lalu tanyakan kepada Pak Guru Asari apakah ${activeBotShort} boleh masuk ke mode standby sekarang sebelum memanggil enter_standby_mode.`
                : `Rangkuman materi sudah ${activeBotShort} tutup. Konfirmasi singkat 1 kalimat dalam Bahasa Indonesia.`,
            };
          }

          // For all overlay modals & drawers: close competing modals/fullscreen cleanly when opening
          if (isOpen) {
            closeAllModals();
            exitAnyFullscreen();
          }

          const menuLabels: Record<string, string> = {
            kenali_suara: 'Menu Kenali Suara Pak Guru Asari',
            data_kelas: 'Menu Data Kelas & Daftar Siswa',
            rekap_bulanan: 'Rekap Kehadiran Bulanan & Laporan Wali Kelas',
            buku_nilai: 'Buku Administrasi Nilai Guru (Formatif & Sumatif Rapor)',
            nilai_formatif: 'Buku Nilai Formatif (Ketercapaian KKTP & Tindak Lanjut Non-Rapor)',
            nilai_sumatif: 'Buku Nilai Sumatif & Leger Nilai Rapor Kurikulum Merdeka',
            karakter: 'Papan Poin Keaktifan & Lencana Karakter Pancasila',
            debat: 'Mode Debat & Studi Kasus Mini JOE vs JORA',
            lkpd: 'Generator LKPD & Rubrik Kurikulum Merdeka Siap Cetak',
            refleksi: 'Mode Refleksi 2 Menit & Jurnal Mengajar Otomatis',
            panduan: 'Halaman Panduan Lengkap Aplikasi & Perintah Robot JOE/JORA',
            materi: 'Menu Katalog 18 Bab Materi Kurikulum Merdeka',
            analisis: 'Menu Analisis Sesi AI & Riwayat Cloud',
            remote_hp: 'Menu Hubungkan Remote HP Guru',
            ice_breaking: 'Galeri 14 Poster Ice Breaking Video YouTube',
            dashboard_inspirasi: 'Dashboard Inspirasi Ruang Murid',
            public_speaking: 'Materi Khusus · Dasar Public Speaking SMP',
            admin: 'Dashboard Admin Pak Guru Asari',
          };

          switch (menu) {
            case 'kenali_suara':
              setIsVoiceModalOpen(isOpen);
              break;
            case 'data_kelas':
              setIsRosterModalOpen(isOpen);
              break;
            case 'rekap_bulanan':
              setIsMonthlyReportOpen(isOpen);
              break;
            case 'buku_nilai':
              if (isOpen) setGradebookInitialTab('formatif');
              setIsGradebookOpen(isOpen);
              break;
            case 'nilai_formatif':
              if (isOpen) setGradebookInitialTab('formatif');
              setIsGradebookOpen(isOpen);
              break;
            case 'nilai_sumatif':
              if (isOpen) setGradebookInitialTab('sumatif');
              setIsGradebookOpen(isOpen);
              break;
            case 'karakter':
              setIsCharacterPointsOpen(isOpen);
              break;
            case 'debat':
              if (isOpen) {
                setIsSlideOpen(false);
                setIsAttendanceOpen(false);
                if (activeRobotsRef.current !== 'both') {
                  void handleSummonRobotRef.current?.('both', false);
                }
              }
              setIsDebateMiniOpen(isOpen);
              break;
            case 'lkpd':
              setIsLkpdOpen(isOpen);
              break;
            case 'refleksi':
              setIsExitTicketOpen(isOpen);
              break;
            case 'panduan':
              setIsGuideOpen(isOpen);
              break;
            case 'materi':
              if (isOpen) {
                setIsDashboardOpen(true);
              } else {
                setIsDashboardOpen(false);
                setIsSlideOpen(false);
                setIsSummaryOpen(false);
                setIsPublicSpeakingOpen(false);
                setIsPublicSpeakingDocked(false);
                exitAnyFullscreen();
              }
              break;
            case 'analisis':
              setIsAnalysisOpen(isOpen);
              if (isOpen && Boolean(args.autoRunAnalysis)) {
                setAutoAnalyzeSignal((n) => n + 1);
              }
              break;
            case 'remote_hp':
              setIsRemoteModalOpen(isOpen);
              break;
            case 'ice_breaking':
              if (!isOpen) {
                setActiveIceBreakingVideoId(null);
              }
              setIsIceBreakingOpen(isOpen);
              break;
            case 'dashboard_inspirasi':
              setIsInspirationGalleryOpen(isOpen);
              break;
            case 'public_speaking': {
              const hasSlideArg = args.slideNumber !== undefined && args.slideNumber !== null;
              const requestedSlide = hasSlideArg ? Number(args.slideNumber) : NaN;
              const validSlide =
                Number.isInteger(requestedSlide) && requestedSlide >= 0 && requestedSlide <= 20
                  ? requestedSlide
                  : null;
              if (isOpen) {
                setIsSlideOpen(false);
                setIsAttendanceOpen(false);
                setIsDebateMiniOpen(false);
                setIsRoleplayTheaterOpen(false);
                if (validSlide !== null) {
                  setPublicSpeakingSlideNumber(validSlide);
                }
                if (activeRobotsRef.current === 'none') {
                  void handleSummonRobotRef.current?.('both', false);
                }
                setIsPublicSpeakingOpen(true);
                const slideTag =
                  validSlide === 0
                    ? 'Sampul'
                    : validSlide === 20
                    ? 'Penutup'
                    : validSlide !== null
                    ? `Slide ${validSlide}`
                    : null;
                liveActionsRef.current?.flashWakeBanner(
                  slideTag
                    ? `LDK Public Speaking SMP · ${slideTag} dibuka`
                    : 'Materi Khusus · LDK Public Speaking SMP (21 Slide) dibuka'
                );
                return {
                  ok: true,
                  menu,
                  isOpen: true,
                  slideNumber: validSlide ?? 0,
                  instruksiUcapan: slideTag
                    ? `${slideTag} Materi Khusus LDK Public Speaking SMP sudah ${activeBotShort} buka di layar bersama grafik ilustrasi. Jika Pak Guru Asari meminta mengajarkan/menjelaskan/memimpin latihan pada ${slideTag}, langsung ajarkan materinya dengan hangat, jelas, contoh suara langsung, dan interaksi singkat untuk siswa SMP! Jika hanya diminta membuka tanpa menjelaskan, konfirmasi singkat 1 kalimat lalu diam.`
                    : `Materi Khusus LDK Public Speaking SMP (21 slide lengkap grafik ilustrasi & latihan langsung) sudah ${activeBotShort} tampilkan di layar. Jika Pak Guru Asari juga meminta langsung mengajar, buka sesi dengan penuh semangat; jika hanya membuka menu, konfirmasi singkat 1 kalimat lalu diam.`,
                };
              }
              setIsPublicSpeakingOpen(false);
              setIsPublicSpeakingDocked(false);
              break;
            }
            case 'admin': {
              if (isOpen) {
                const verifiedByVoice = Boolean(args.voiceVerifiedAdmin);
                setAdminUnlockedByRobotVoice(verifiedByVoice);
                setIsAdminDashboardOpen(true);
                liveActionsRef.current?.flashWakeBanner(
                  verifiedByVoice
                    ? 'Suara Pak Guru Asari dikenali · Dashboard Admin langsung dibuka'
                    : 'Dashboard Admin dibuka · Silakan rekam atau verifikasi suara Pak Guru Asari'
                );
                return {
                  ok: true,
                  menu,
                  isOpen: true,
                  voiceVerifiedAdmin: verifiedByVoice,
                  instruksiUcapan: verifiedByVoice
                    ? `Siap Pak Guru Asari, suara Bapak sudah ${activeBotShort} kenali. Dashboard Admin langsung ${activeBotShort} buka tanpa verifikasi ulang. Konfirmasi singkat 1 kalimat dalam Bahasa Indonesia lalu diam.`
                    : `Dashboard Admin sudah ${activeBotShort} buka, namun sidik suara Pak Guru Asari belum direkam sehingga form pendaftaran suara masih tampil. Sampaikan singkat 1 kalimat dalam Bahasa Indonesia agar Bapak merekam contoh suara sekali agar ke depannya langsung terbuka otomatis.`,
                };
              }
              setAdminUnlockedByRobotVoice(false);
              setIsAdminDashboardOpen(false);
              break;
            }
            default:
              return { ok: false, error: `Menu "${menu}" tidak ditemukan.` };
          }

          const label = menuLabels[menu] ?? menu;
          const autoRan = menu === 'analisis' && isOpen && Boolean(args.autoRunAnalysis);
          liveActionsRef.current?.flashWakeBanner(
            autoRan
              ? 'Analisis Sesi AI dibuka & sedang dijalankan'
              : `${label} ${isOpen ? 'dibuka' : 'ditutup'}`
          );

          return {
            ok: true,
            menu,
            isOpen,
            autoRanAnalysis: autoRan,
            instruksiUcapan: autoRan
              ? `Menu Analisis Sesi AI sudah ${activeBotShort} buka dan evaluasi sesi langsung dijalankan. Konfirmasi singkat 1 kalimat dalam Bahasa Indonesia lalu diam.`
              : isOpen
              ? `${label} sudah ${activeBotShort} buka di layar. Konfirmasi singkat 1 kalimat dalam Bahasa Indonesia lalu diam.`
              : `${label} sudah ${activeBotShort} tutup. Konfirmasi singkat 1 kalimat dalam Bahasa Indonesia lalu diam.`,
          };
        }

        case 'control_app_feature': {
          const feature = String(args.feature || '');

          switch (feature) {
            case 'auto_sync': {
              const nextVal = typeof args.enabled === 'boolean' ? args.enabled : true;
              setAutoSync(nextVal);
              liveActionsRef.current?.flashWakeBanner(
                nextVal ? 'Auto-Sync Slide diaktifkan' : 'Auto-Sync Slide dimatikan'
              );
              return {
                ok: true,
                feature,
                enabled: nextVal,
                instruksiUcapan: nextVal
                  ? `Fitur Auto-Sync slide otomatis sudah ${activeBotShort} aktifkan. Konfirmasi singkat 1 kalimat dalam Bahasa Indonesia.`
                  : `Fitur Auto-Sync slide otomatis sudah ${activeBotShort} nonaktifkan. Konfirmasi singkat 1 kalimat dalam Bahasa Indonesia.`,
              };
            }

            case 'resume_auto_slide': {
              liveActionsRef.current?.resumeAutoSlide();
              liveActionsRef.current?.flashWakeBanner('Auto-Slide dilanjutkan');
              return {
                ok: true,
                feature,
                instruksiUcapan:
                  `Siap Pak, perpindahan slide otomatis sudah ${activeBotShort} lanjutkan. Konfirmasi singkat 1 kalimat dalam Bahasa Indonesia.`,
              };
            }

            case 'switch_camera': {
              void liveActionsRef.current?.switchCamera();
              liveActionsRef.current?.flashWakeBanner('Mengganti kamera kelas...');
              return {
                ok: true,
                feature,
                instruksiUcapan:
                  `Siap Pak, kamera kelas langsung ${activeBotShort} ganti sudutnya. Konfirmasi singkat 1 kalimat dalam Bahasa Indonesia.`,
              };
            }

            case 'mute_microphone': {
              if (liveActionsRef.current && !liveActionsRef.current.isMuted) {
                liveActionsRef.current.toggleMute();
              }
              liveActionsRef.current?.flashWakeBanner('Mikrofon dibisukan');
              return {
                ok: true,
                feature,
                muted: true,
                instruksiUcapan:
                  `Siap Pak Guru Asari, mikrofon sudah ${activeBotShort} bisukan. Klik tombol mikrofon di papan kontrol jika ingin mengaktifkannya kembali.`,
              };
            }

            case 'slide_role_assistant': {
              slideRoleRef.current = 'slide_assistant';
              setSlideRole('slide_assistant');
              liveActionsRef.current?.syncJarvisContext(
                rostersRef.current,
                null,
                undefined,
                'slide_assistant'
              );
              liveActionsRef.current?.flashWakeBanner(
                'Mode Asisten Slide · Pak Guru Asari yang menjelaskan'
              );
              return {
                ok: true,
                feature,
                slideRole: 'slide_assistant',
                instruksiUcapan:
                  `Siap Pak Guru Asari! ${activeBotShort} beralih ke mode Asisten Slide. Silakan Pak Guru yang menjelaskan, ${activeBotShort} siap menggeser slide kapan saja diperintah.`,
              };
            }

            case 'slide_role_presenter': {
              slideRoleRef.current = 'slide_assistant';
              setSlideRole('slide_assistant');
              liveActionsRef.current?.flashWakeBanner(
                'Mode Asisten Slide · Pak Guru Asari Mengajar'
              );
              return {
                ok: true,
                feature,
                slideRole: 'slide_assistant',
                instruksiUcapan:
                  `Siap Pak Guru Asari! ${activeBotShort} tetap bertugas sebagai asisten penampil slide dan siap membantu menjelaskan bagian tertentu bila diminta. Tanyakan singkat kepada Pak Guru Asari apakah ${activeBotShort} boleh masuk ke mode standby sekarang sebelum memanggil enter_standby_mode.`,
              };
            }

            case 'task_mode': {
              const rawMode = String(args.taskMode || 'materi_lengkap');
              const chosenMode: RobotTaskMode =
                rawMode === 'contoh_nyata' || rawMode === 'diskusi_praktik'
                  ? rawMode
                  : 'materi_lengkap';
              const targetIdx = getInitialSlideForTask(chosenMode);
              setTaskMode(chosenMode);
              activeSlideIndexRef.current = targetIdx;
              setActiveSlideIndex(targetIdx);
              setIsAttendanceOpen(false);
              setIsSlideOpen(true);
              const modeLabel = ROBOT_TASK_LABELS[chosenMode].shortLabel;
              liveActionsRef.current?.flashWakeBanner(`Mode Pembelajaran: ${modeLabel}`);
              return {
                ok: true,
                feature,
                taskMode: chosenMode,
                slideNumber: targetIdx + 1,
                instruksiUcapan: `Mode pembelajaran sudah ${activeBotShort} ubah ke ${modeLabel} pada Slide ${targetIdx + 1}. Konfirmasi singkat 1 kalimat dalam Bahasa Indonesia.`,
              };
            }

            case 'robot_costume': {
              const rawCostume = String(args.costume || 'adat_buol').toLowerCase();
              const nextCostume: RobotCostumeMode =
                rawCostume === 'modern' ? 'modern' : 'adat_buol';
              setRobotCostume(nextCostume);
              setCuteGestureSignal((n) => n + 1);
              liveActionsRef.current?.flashWakeBanner(
                nextCostume === 'adat_buol'
                  ? 'Busana Adat Daerah Kabupaten Buol dikenakan'
                  : 'Kostum Robot Modern diaktifkan'
              );
              return {
                ok: true,
                feature,
                costume: nextCostume,
                instruksiUcapan:
                  nextCostume === 'adat_buol'
                    ? 'Siap Pak Guru Asari! Sekarang kami sudah mengenakan Busana Adat Daerah Kabupaten Buol yang gagah dan anggun. Konfirmasi singkat 1 kalimat dengan bangga dalam Bahasa Indonesia lalu diam.'
                    : 'Siap Pak Guru Asari! Kostum sudah diganti ke tampilan Robot Modern. Konfirmasi singkat 1 kalimat dalam Bahasa Indonesia lalu diam.',
              };
            }

            case 'display_theme': {
              const rawTheme = String(args.theme || 'toggle').toLowerCase();
              const nextTheme: AppThemeMode =
                rawTheme === 'day' || rawTheme === 'siang' || rawTheme === 'terang'
                  ? 'day'
                  : rawTheme === 'night' || rawTheme === 'malam' || rawTheme === 'gelap'
                  ? 'night'
                  : themeModeRef.current === 'day'
                  ? 'night'
                  : 'day';
              setThemeMode(nextTheme);
              setCuteGestureSignal((n) => n + 1);
              liveActionsRef.current?.flashWakeBanner(
                nextTheme === 'day'
                  ? 'Mode Siang (Tampilan Terang) diaktifkan'
                  : 'Mode Malam (Tampilan Gelap) diaktifkan'
              );
              return {
                ok: true,
                feature,
                theme: nextTheme,
                instruksiUcapan:
                  nextTheme === 'day'
                    ? `Siap Pak Guru Asari! Tampilan aplikasi sudah ${activeBotShort} ubah ke Mode Siang yang cerah. Konfirmasi singkat 1 kalimat dalam Bahasa Indonesia lalu diam.`
                    : `Siap Pak Guru Asari! Tampilan aplikasi sudah ${activeBotShort} ubah ke Mode Malam yang nyaman di mata. Konfirmasi singkat 1 kalimat dalam Bahasa Indonesia lalu diam.`,
              };
            }

            case 'background_music': {
              const turnOn = typeof args.enabled === 'boolean' ? args.enabled : true;
              const rawVol = String(args.volume || '').toLowerCase();
              if (rawVol === 'rendah' || rawVol === 'sedang' || rawVol === 'tinggi') {
                const nextVol = rawVol === 'rendah' ? 0.25 : rawVol === 'tinggi' ? 0.85 : 0.55;
                updateMusicSettings((prev) => ({ ...prev, volume: nextVol }));
              }

              const audio = openingAudioRef.current;
              if (turnOn) {
                const customTracksNow = customMusicTracksRef.current;
                const requestedTrackId = resolveMusicTrackId(
                  typeof args.track === 'string' ? args.track : undefined,
                  customTracksNow
                );
                const currentSettings = musicSettingsRef.current;
                const enabledTracks = getEnabledMusicTracks(currentSettings, customTracksNow);

                // If Pak Guru did not specify a song title and Admin enabled asking first,
                // open the centered song-poster list between JOE & JORA and ask ONE short question
                // without reading out the titles one by one.
                if (
                  !requestedTrackId &&
                  currentSettings.askBeforePlaying &&
                  enabledTracks.length > 1
                ) {
                  setIsSlideOpen(false);
                  setIsAttendanceOpen(false);
                  setIsDebateMiniOpen(false);
                  setIsRoleplayTheaterOpen(false);
                  setStageCeremonyRecipient(null);
                  setIsCertificateModalOpen(false);
                  setIsVoiceModalOpen(false);
                  setIsRosterModalOpen(false);
                  setIsGuideOpen(false);
                  setIsDashboardOpen(false);
                  setIsAdminDashboardOpen(false);
                  setIsAnalysisOpen(false);
                  setIsRemoteModalOpen(false);
                  setIsIceBreakingOpen(false);
                  setIsSummaryOpen(false);
                  setIsLkpdOpen(false);
                  setIsMonthlyReportOpen(false);
                  setIsExitTicketOpen(false);
                  setIsCharacterPointsOpen(false);
                  setIsQuickMusicPickerOpen(true);

                  if (activeRobotsRef.current !== 'both') {
                    void handleSummonRobotRef.current?.('both', false);
                  }

                  liveActionsRef.current?.flashWakeBanner(
                    'Daftar Lagu Daerah Buol — Pilih Lagu'
                  );
                  return {
                    ok: true,
                    feature,
                    enabled: false,
                    needsTrackSelection: true,
                    pickerOpen: true,
                    availableTracks: enabledTracks.map((t) => ({
                      id: t.id,
                      label: t.shortLabel,
                    })),
                    instruksiUcapan: `[WAJIB 100% BAHASA INDONESIA ONLY] Form daftar lagu beserta gambar posternya sudah tampil di tengah antara JOE dan JORA. JANGAN mulai musik dulu dan DILARANG KERAS membacakan atau menyebutkan judul-judul lagu satu per satu! Langsung ucapkan TEPAT satu kalimat singkat ini saja: "Lagu mana yang akan diputar Pak Guru Asari?" Lalu LANGSUNG DIAM menunggu pilihan Pak Guru Asari.`,
                  };
                }

                const chosenTrackId: MusicTrackId =
                  requestedTrackId ??
                  (currentSettings.trackEnabled[currentSettings.defaultTrack] !== false
                    ? currentSettings.defaultTrack
                    : enabledTracks[0].id);
                const chosenTrack = getMusicTrackById(chosenTrackId, customTracksNow);

                setIsQuickMusicPickerOpen(false);
                setActiveMusicTrack(chosenTrackId);
                activeMusicTrackRef.current = chosenTrackId;
                setIsOpeningMusicEnabled(true);
                setForceOpeningMusicDuringLive(true);
                setNeedsOpeningMusicUnlock(false);

                if (audio) {
                  const needsSwap =
                    audio.src !== chosenTrack.src && !audio.src.endsWith(chosenTrack.src);
                  if (needsSwap) {
                    audio.pause();
                    audio.src = chosenTrack.src;
                    audio.currentTime = 0;
                    audio.load();
                  }
                  audio.loop = currentSettings.loop;
                  void audio.play().catch(() => {});
                }

                liveActionsRef.current?.flashWakeBanner(
                  `Memutar ${chosenTrack.title}`
                );
                return {
                  ok: true,
                  feature,
                  enabled: true,
                  track: chosenTrackId,
                  trackTitle: chosenTrack.title,
                  instruksiUcapan: `[WAJIB 100% BAHASA INDONESIA ONLY] Siap Pak Guru Asari! Lagu daerah Buol ${chosenTrack.title} sekarang mulai diputar! Bereaksilah gembira singkat 1-2 kalimat dalam Bahasa Indonesia bahwa ${activeBotShort} siap bergoyang dengan beragam gaya joget bersama anak-anak SMPN 2 BIAU, tetap tampil di layar, dan LANGSUNG DIAM agar kelas menikmati alunan lagunya.`,
                };
              } else {
                setIsQuickMusicPickerOpen(false);
                setIsOpeningMusicEnabled(false);
                setForceOpeningMusicDuringLive(false);
                audio?.pause();
                setNeedsOpeningMusicUnlock(false);
                liveActionsRef.current?.flashWakeBanner('Musik daerah Buol dimatikan');
                return {
                  ok: true,
                  feature,
                  enabled: false,
                  instruksiUcapan: `[WAJIB 100% BAHASA INDONESIA ONLY] Siap Pak Guru Asari! Musik daerah Buol sudah ${activeBotShort} matikan. Konfirmasi singkat 1 kalimat dalam Bahasa Indonesia lalu diam.`,
                };
              }
            }

            case 'stop_session': {
              setPendingStopSession(true);
              liveActionsRef.current?.flashWakeBanner(`${activeBotUpper} berpamitan & mengakhiri sesi...`);
              return {
                ok: true,
                feature,
                stopping: true,
                instruksiUcapan:
                  `Ucapkan salam pamit singkat yang hangat dan sopan 1 kalimat dalam Bahasa Indonesia kepada Pak Guru Asari dan siswa SMPN 2 BIAU (misalnya: "Baik Pak Guru Asari, ${activeBotShort} izin istirahat dulu ya. Sampai jumpa lagi anak-anak SMPN 2 BIAU!"), lalu berhenti bicara karena sesi suara akan dimatikan otomatis.`,
              };
            }

            default:
              return { ok: false, error: `Fitur "${feature}" tidak dikenali.` };
          }
        }

        case 'summon_assistant_robot': {
          const rawTarget = String(args.target || 'both').toLowerCase();
          const requestedTarget: RobotCastMode =
            rawTarget === 'none' || rawTarget === 'jora' || rawTarget === 'both'
              ? rawTarget
              : 'joe';
          const rawDismiss = String(args.dismissRobot || '').toLowerCase();
          const caller = speakingRobotRef.current;
          const otherChar: 'joe' | 'jora' = caller === 'jora' ? 'joe' : 'jora';
          const currentCast = activeRobotsRef.current;
          const callerVisible = currentCast !== 'none';

          // Determine if Pak Guru explicitly asked a specific robot (JOE, JORA, or BOTH) to rest / step off screen
          let dismissedBot: 'joe' | 'jora' | 'both' | null =
            rawDismiss === 'joe' || rawDismiss === 'jora' || rawDismiss === 'both'
              ? rawDismiss
              : null;

          if (!dismissedBot && !Boolean(args.calledByPartner)) {
            if (requestedTarget === 'none') {
              dismissedBot = currentCast === 'both' ? 'both' : currentCast === 'jora' ? 'jora' : 'joe';
            } else if (currentCast === 'both' && (requestedTarget === 'joe' || requestedTarget === 'jora')) {
              dismissedBot = requestedTarget === 'jora' ? 'joe' : 'jora';
            }
          }

          // Compute exact resulting cast when dismissing a specific robot
          let target: RobotCastMode = requestedTarget;
          if (dismissedBot === 'both') {
            target = 'none';
          } else if (dismissedBot === 'joe') {
            target = currentCast === 'both' ? 'jora' : 'none';
          } else if (dismissedBot === 'jora') {
            target = currentCast === 'both' ? 'joe' : 'none';
          } else if (
            callerVisible &&
            Boolean(args.calledByPartner) &&
            requestedTarget === otherChar
          ) {
            // When the currently visible robot is calling its partner (calledByPartner:true),
            // ALWAYS keep the caller visible on stage alongside the summoned partner ("both")!
            target = 'both';
          }

          if (summonTimerRef.current !== null) {
            window.clearTimeout(summonTimerRef.current);
            summonTimerRef.current = null;
          }

          // 1) Hide all robots gracefully strictly AFTER the active robot finishes its goodbye audio
          if (target === 'none') {
            const botLabel = caller === 'jora' ? 'Jora' : 'Joe';
            const goodbyePrompt =
              dismissedBot === 'both'
                ? '[WAJIB 100% BAHASA INDONESIA ONLY] Ucapkan 1 kalimat pamit singkat, sopan, dan hangat atas nama Joe dan Jora (misalnya: "Baik Pak Guru Asari, terima kasih. Joe dan Jora izin undur diri dan istirahat dulu ya, sampai jumpa lagi anak-anak!"), lalu langsung berhenti bicara.'
                : `[WAJIB 100% BAHASA INDONESIA ONLY] Ucapkan 1 kalimat pamit singkat, sopan, dan hangat dalam Bahasa Indonesia (misalnya: "Baik Pak Guru Asari, terima kasih. ${botLabel} izin undur diri dan istirahat dulu ya, sampai jumpa lagi anak-anak!"), lalu langsung berhenti bicara karena ${botLabel} akan undur diri dari layar.`;
            const runHide = () => {
              void handleSummonRobotRef.current?.('none', false);
            };
            liveActionsRef.current?.flashWakeBanner(
              dismissedBot === 'both'
                ? 'JOE & JORA izin istirahat & undur diri'
                : `${botLabel.toUpperCase()} izin istirahat & undur diri`
            );
            if (liveActionsRef.current) {
              liveActionsRef.current.scheduleAfterCurrentTurn(runHide, goodbyePrompt);
            } else {
              runHide();
            }
            return {
              ok: true,
              target: 'none',
              dismissed: dismissedBot ?? caller,
              instruksiUcapan: goodbyePrompt,
            };
          }

          // 2) Dismiss ONLY ONE robot while the other stays on stage (e.g. "JOE silakan istirahat" -> JOE leaves, JORA stays!)
          if (dismissedBot === 'joe' || dismissedBot === 'jora') {
            const leavingBot: 'joe' | 'jora' = dismissedBot;
            const remainingBot: 'joe' | 'jora' = leavingBot === 'joe' ? 'jora' : 'joe';
            const leavingLabel = leavingBot === 'jora' ? 'Jora' : 'Joe';
            const remainingLabel = remainingBot === 'jora' ? 'Jora' : 'Joe';

            if (caller === leavingBot) {
              // The robot being told to rest is speaking now -> let it say a polite goodbye FIRST,
              // then smoothly glide off screen while handing solo stage control cleanly to the remaining partner!
              const farewellPrompt = `[WAJIB 100% BAHASA INDONESIA ONLY] Ucapkan 1 kalimat pamit yang sopan, hangat, dan ramah dalam Bahasa Indonesia (misalnya: "Baik Pak Guru Asari, terima kasih. ${leavingLabel} izin undur diri dan istirahat dulu ya. ${remainingLabel}, semangat mendampingi Pak Guru dan anak-anak!"), lalu LANGSUNG BERHENTI bicara agar kamu undur diri dari layar.`;
              const runSoloDismiss = () => {
                void handleSummonRobotRef.current?.(remainingBot, true, {
                  partnerDismissed: leavingBot,
                });
              };
              liveActionsRef.current?.flashWakeBanner(
                `${leavingLabel.toUpperCase()} undur diri · ${remainingLabel.toUpperCase()} tetap mendampingi`
              );
              if (liveActionsRef.current) {
                liveActionsRef.current.scheduleAfterCurrentTurn(runSoloDismiss, farewellPrompt);
              } else {
                runSoloDismiss();
              }
              return {
                ok: true,
                target: remainingBot,
                dismissed: leavingBot,
                remaining: remainingBot,
                instruksiUcapan: farewellPrompt,
              };
            }

            // The remaining partner is already the active speaker -> immediately let the dismissed robot glide off screen smoothly
            // and push solo castMode context to the active Gemini Live session so it responds cleanly without dual-mode handoffs!
            activeRobotsRef.current = remainingBot;
            setActiveRobots(remainingBot);
            setPanelRobotOverride(null);
            liveActionsRef.current?.updateCastMode(remainingBot);
            liveActionsRef.current?.flashWakeBanner(
              `${leavingLabel.toUpperCase()} undur diri · ${remainingLabel.toUpperCase()} tetap mendampingi`
            );
            return {
              ok: true,
              target: remainingBot,
              dismissed: leavingBot,
              remaining: remainingBot,
              instruksiUcapan: `[WAJIB 100% BAHASA INDONESIA ONLY] ${leavingLabel} sudah undur diri dari layar untuk beristirahat. Ucapkan 1 kalimat konfirmasi singkat yang ramah dalam Bahasa Indonesia (misalnya: "Baik Pak Guru Asari, ${leavingLabel} sudah undur diri untuk beristirahat. ${remainingLabel} siap tetap mendampingi Pak Guru dan anak-anak!"), lalu diam menyimak.`,
            };
          }

          // 3) Active robot calls its partner with funny Indonesian banter;
          // partner beams in right beside the caller ONLY AFTER 100% of the caller's funny call-out audio plays & completes!
          const isCallingOtherPartner =
            callerVisible &&
            (Boolean(args.calledByPartner) || target === 'both' || target === otherChar);

          if (isCallingOtherPartner) {
            setCuteGestureSignal((n) => n + 1);
            const funnyCallPrompt =
              caller === 'jora'
                ? '[WAJIB 100% BAHASA INDONESIA ONLY] Sekarang panggil rekanmu JOE dengan 1-2 kalimat bahasa Indonesia yang SANGAT LUCU, akrab, ceria, dan menghibur siswa agar dia cepat muncul mendampingimu di layar! Contoh: "Halo Joe! Ayo keluar dong dari balik Tugu Kota Buol, jangan kelamaan merapikan Songkok Taud melulu! Pak Guru Asari sama anak-anak udah manggilin tuh, cepetan nongol!" Kamu (JORA) TETAP tampil di layar dan LANGSUNG BERHENTI bicara supaya Joe langsung muncul membalas!'
                : '[WAJIB 100% BAHASA INDONESIA ONLY] Sekarang panggil rekanmu JORA dengan 1-2 kalimat bahasa Indonesia yang SANGAT LUCU, akrab, hangat, dan menghibur siswa agar dia cepat muncul mendampingimu di layar! Contoh: "Halo Joraaa! Jangan kelamaan merapikan Haruas di balik tugu dong! Pak Guru Asari sama anak-anak udah nungguin nih, ayo cepat nongol!" Kamu (JOE) TETAP tampil di layar dan LANGSUNG BERHENTI bicara supaya Jora langsung muncul membalas!';

            const runPartnerArrival = () => {
              void handleSummonRobotRef.current?.(target, true, {
                calledByPartner: caller,
                leadSpeaker: otherChar,
              });
            };
            if (liveActionsRef.current) {
              liveActionsRef.current.scheduleAfterCurrentTurn(runPartnerArrival, funnyCallPrompt);
            } else {
              runPartnerArrival();
            }

            return {
              ok: true,
              target,
              caller,
              summoned: otherChar,
              instruksiUcapan: funnyCallPrompt,
            };
          }

          summonTimerRef.current = window.setTimeout(() => {
            summonTimerRef.current = null;
            void handleSummonRobotRef.current?.(target, true);
          }, 220);
          return {
            ok: true,
            target,
            instruksiUcapan:
              '[WAJIB 100% BAHASA INDONESIA ONLY] Berhenti singkat agar robot asisten yang dipanggil langsung tampil secara sinematik.',
          };
        }

        case 'hand_over_to_partner': {
          const rawTarget = String(args.targetRobot || '').toLowerCase();
          const targetRobot: 'joe' | 'jora' =
            rawTarget === 'jora'
              ? 'jora'
              : rawTarget === 'joe'
              ? 'joe'
              : speakingRobotRef.current === 'jora'
              ? 'joe'
              : 'jora';
          const userMessage = String(args.userMessage || '').trim();

          if (activeRobotsRef.current === 'both') {
            speakingRobotRef.current = targetRobot;
            setSpeakingRobot(targetRobot);
            setPanelRobotOverride(targetRobot);
            void liveActionsRef.current?.switchActiveCharacter(targetRobot, { userMessage });
            return {
              ok: true,
              handedOverTo: targetRobot,
            };
          }

          // If only one robot was visible on stage, gracefully summon the partner to join!
          const caller = speakingRobotRef.current;
          void handleSummonRobotRef.current?.('both', true, {
            calledByPartner: caller,
            leadSpeaker: targetRobot,
          });
          return {
            ok: true,
            summonedPartner: targetRobot,
          };
        }

        case 'award_character_points': {
          const rawStudent = String(args.studentName || '').trim();
          if (!rawStudent) {
            return {
              ok: false,
              error: 'Nama siswa belum disebutkan.',
              instruksiUcapan:
                'Mohon sebutkan nama siswa yang akan diberi poin keaktifan, Pak Guru Asari.',
            };
          }
          const rawClass = String(args.className || '').trim();
          const targetRoster =
            (rawClass ? findClassByQuery(rostersRef.current, rawClass) : undefined) ??
            rostersRef.current.find((r) => r.id === activeAttendanceClassIdRef.current) ??
            rostersRef.current[0];

          const matchedStudent = targetRoster
            ? findStudentInRoster(targetRoster, rawStudent)
            : undefined;
          const studentId =
            matchedStudent?.id ??
            `custom-${rawStudent.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
          const studentName = matchedStudent?.name ?? rawStudent;
          const points =
            typeof args.points === 'number' && Number.isFinite(args.points)
              ? args.points
              : 10;
          const badgeId = resolveCharacterBadgeId(
            String(args.badge || args.reason || 'bernalar_kritis')
          );
          const reason =
            String(args.reason || '').trim() ||
            'Aktif berpartisipasi dan menunjukkan karakter Pancasila di kelas';

          const result = recordCharacterPointEvent({
            classId: targetRoster?.id ?? 'default',
            studentId,
            studentName,
            points,
            badgeId,
            reason,
            awardedBy: speakingRobotRef.current,
          });

          liveActionsRef.current?.flashWakeBanner(
            `+${result.event.points} Poin ${result.badgeLabel} untuk ${result.event.studentName}`
          );

          return {
            ok: true,
            studentName: result.event.studentName,
            className: result.className,
            points: result.event.points,
            badge: result.badgeLabel,
            totalPoints: result.totalForStudent,
            instruksiUcapan: `Selamat untuk ananda ${result.event.studentName} dari kelas ${result.className}! Poin keaktifan sebesar +${result.event.points} poin dengan lencana ${result.badgeLabel} sudah ${activeBotShort} catat (total sekarang ${result.totalForStudent} poin). Berikan pujian hangat dan singkat 1–2 kalimat dalam Bahasa Indonesia lalu diam.`,
          };
        }

        case 'start_debate_case': {
          const action = String(args.action || 'open') === 'close' ? 'close' : 'open';
          if (action === 'close') {
            setIsDebateMiniOpen(false);
            liveActionsRef.current?.flashWakeBanner('Mode Debat JOE vs JORA ditutup');
            return {
              ok: true,
              action: 'close',
              instruksiUcapan: `Mode Debat & Studi Kasus Mini sudah ${activeBotShort} tutup. Konfirmasi singkat 1 kalimat dalam Bahasa Indonesia lalu diam.`,
            };
          }

          const rawGrade = Number(args.grade);
          const gradePref: 7 | 8 | 9 =
            rawGrade === 7 || rawGrade === 8 || rawGrade === 9
              ? rawGrade
              : (activeChapterRef.current.grade as 7 | 8 | 9);
          const query = String(args.topicQuery || '').trim();
          const matchedCase = findDebateCaseByQuery(query, gradePref);

          setIsVoiceModalOpen(false);
          setIsRosterModalOpen(false);
          setIsGuideOpen(false);
          setIsDashboardOpen(false);
          setIsAdminDashboardOpen(false);
          setIsAnalysisOpen(false);
          setIsRemoteModalOpen(false);
          setIsIceBreakingOpen(false);
          setIsSummaryOpen(false);
          setIsLkpdOpen(false);
          setIsMonthlyReportOpen(false);
          setIsExitTicketOpen(false);
          setIsCharacterPointsOpen(false);
          setIsRoleplayTheaterOpen(false);
          setIsCertificateModalOpen(false);
          setStageCeremonyRecipient(null);
          setIsQuickMusicPickerOpen(false);
          setIsSlideOpen(false);
          setIsAttendanceOpen(false);

          setDebateInitialCaseId(matchedCase.id);
          setLastDebateTopic(matchedCase.title);
          setIsDebateMiniOpen(true);

          if (activeRobotsRef.current !== 'both') {
            void handleSummonRobotRef.current?.('both', false);
          }

          liveActionsRef.current?.flashWakeBanner(
            `Mode Debat JOE vs JORA: ${matchedCase.title}`
          );

          return {
            ok: true,
            action: 'open',
            caseId: matchedCase.id,
            title: matchedCase.title,
            dilemma: matchedCase.dilemma,
            instruksiUcapan: `Mode Debat dan Studi Kasus Mini JOE vs JORA sudah dibuka dengan topik "${matchedCase.title}"! Sampaikan 1–2 kalimat pembuka yang semangat dalam Bahasa Indonesia mengajak siswa menyimak pendapat JOE dan JORA serta ikut memberikan suara kelas, lalu diam.`,
          };
        }

        case 'start_roleplay_drama': {
          const action = String(args.action || 'open') === 'close' ? 'close' : 'open';
          if (action === 'close') {
            setIsRoleplayTheaterOpen(false);
            liveActionsRef.current?.flashWakeBanner('Panggung Sandiwara Pancasila ditutup');
            return {
              ok: true,
              action: 'close',
              instruksiUcapan: `Panggung Sandiwara Pancasila sudah ${activeBotShort} tutup. Konfirmasi singkat 1 kalimat dalam Bahasa Indonesia lalu diam.`,
            };
          }

          const rawGrade = Number(args.grade);
          const gradePref: 7 | 8 | 9 =
            rawGrade === 7 || rawGrade === 8 || rawGrade === 9
              ? rawGrade
              : (activeChapterRef.current.grade as 7 | 8 | 9);
          const query = String(args.topicQuery || '').trim();
          const matchedCase = findRoleplayCaseByQuery(query, gradePref);

          setIsVoiceModalOpen(false);
          setIsRosterModalOpen(false);
          setIsGuideOpen(false);
          setIsDashboardOpen(false);
          setIsAdminDashboardOpen(false);
          setIsAnalysisOpen(false);
          setIsRemoteModalOpen(false);
          setIsIceBreakingOpen(false);
          setIsSummaryOpen(false);
          setIsLkpdOpen(false);
          setIsMonthlyReportOpen(false);
          setIsExitTicketOpen(false);
          setIsCharacterPointsOpen(false);
          setIsDebateMiniOpen(false);
          setIsQuickMusicPickerOpen(false);
          setIsCertificateModalOpen(false);
          setStageCeremonyRecipient(null);
          setIsSlideOpen(false);
          setIsAttendanceOpen(false);

          setRoleplayInitialCaseId(matchedCase.id);
          setIsRoleplayTheaterOpen(true);

          if (activeRobotsRef.current !== 'both') {
            void handleSummonRobotRef.current?.('both', false);
          }

          liveActionsRef.current?.flashWakeBanner(
            `Sandiwara Pancasila: ${matchedCase.title}`
          );

          return {
            ok: true,
            action: 'open',
            caseId: matchedCase.id,
            title: matchedCase.title,
            setting: matchedCase.setting,
            instruksiUcapan: `Panggung Sandiwara Pancasila JOE dan JORA sudah dibuka dengan judul "${matchedCase.title}"! Sampaikan 1–2 kalimat pembuka yang bersemangat dalam Bahasa Indonesia mengajak siswa menyimak akting JOE dan JORA lalu menebak Sila Pancasila serta solusi terbaiknya, lalu diam.`,
          };
        }

        case 'open_student_certificate': {
          const action = String(args.action || 'open') === 'close' ? 'close' : 'open';
          if (action === 'close') {
            setIsCertificateModalOpen(false);
            setStageCeremonyRecipient(null);
            liveActionsRef.current?.flashWakeBanner('Sertifikat Siswa Teladan ditutup');
            return {
              ok: true,
              action: 'close',
              instruksiUcapan: `Halaman Sertifikat Siswa Teladan Pancasila sudah ${activeBotShort} tutup. Konfirmasi singkat 1 kalimat lalu diam.`,
            };
          }

          const rawClass = String(args.className || '').trim();
          if (rawClass) {
            const matchedClass = findClassByQuery(rostersRef.current, rawClass);
            if (matchedClass) {
              setActiveAttendanceClassId(matchedClass.id);
              activeAttendanceClassIdRef.current = matchedClass.id;
            }
          }

          setIsVoiceModalOpen(false);
          setIsRosterModalOpen(false);
          setIsGuideOpen(false);
          setIsDashboardOpen(false);
          setIsAdminDashboardOpen(false);
          setIsAnalysisOpen(false);
          setIsRemoteModalOpen(false);
          setIsIceBreakingOpen(false);
          setIsSummaryOpen(false);
          setIsLkpdOpen(false);
          setIsMonthlyReportOpen(false);
          setIsExitTicketOpen(false);
          setIsCharacterPointsOpen(false);
          setIsCertificateModalOpen(true);

          liveActionsRef.current?.flashWakeBanner('Piagam Siswa Teladan Pancasila');
          return {
            ok: true,
            action: 'open',
            instruksiUcapan: `Halaman Sertifikat dan Piagam Siswa Teladan Pancasila sudah ${activeBotShort} buka, Pak Guru Asari! Peringkat otomatis dari Poin Karakter dan kehadiran sudah siap dicetak PDF atau dianugerahkan langsung di panggung bersama JOE dan JORA. Sampaikan 1–2 kalimat singkat lalu diam.`,
          };
        }

        case 'close_panels': {
          const target = String(args.target || 'all');
          if (target === 'all' || target === 'attendance') {
            setIsAttendanceOpen(false);
            setCallingStudentId(null);
            callingStudentIdRef.current = null;
          }
          if (target === 'all' || target === 'slides') {
            setIsSlideOpen(false);
            setIsSummaryOpen(false);
            setIsDashboardOpen(false);
            setIsPublicSpeakingOpen(false);
            setIsPublicSpeakingDocked(false);
            setIsSlideFullscreen(false);
            setIsVideoFullscreen(false);
            try {
              if (document.fullscreenElement) {
                void document.exitFullscreen?.().catch(() => {});
              }
            } catch {
              // ignore
            }
          }
          if (target === 'all' || target === 'timer') {
            setActiveTimer(null);
          }
          if (target === 'all') {
            setPickedStudent(null);
            setIsVoiceModalOpen(false);
            setIsRosterModalOpen(false);
            setIsGuideOpen(false);
            setIsDashboardOpen(false);
            setIsAdminDashboardOpen(false);
            setIsAnalysisOpen(false);
            setIsRemoteModalOpen(false);
            setIsIceBreakingOpen(false);
            setActiveIceBreakingVideoId(null);
            setIsSummativeQrOpen(false);
            setIsInspirationGalleryOpen(false);
            setIsPublicSpeakingOpen(false);
            setIsPublicSpeakingDocked(false);
            setIsSummaryOpen(false);
            setIsLkpdOpen(false);
            setIsMonthlyReportOpen(false);
            setIsExitTicketOpen(false);
            setIsCharacterPointsOpen(false);
            setIsDebateMiniOpen(false);
            setIsRoleplayTheaterOpen(false);
            setIsCertificateModalOpen(false);
            setStageCeremonyRecipient(null);
            setIsQuickMusicPickerOpen(false);
            setFaseDHideNonce((n) => n + 1);
          }
          liveActionsRef.current?.flashWakeBanner(
            target === 'slides' ? 'Slide materi ditutup' : 'Panel layar ditutup'
          );
          return {
            ok: true,
            closed: target,
            instruksiUcapan:
              target === 'slides'
                ? `Slide materi sudah ${activeBotShort} tutup di layar. Konfirmasi singkat 1 kalimat dalam Bahasa Indonesia lalu diam.`
                : `Panel di layar sudah ${activeBotShort} tutup. Konfirmasi singkat 1 kalimat dalam Bahasa Indonesia lalu diam.`,
          };
        }

        default:
          return { ok: false, error: `Perintah tidak dikenali: ${call.name}` };
      }
    },
    [updateAttendanceStatusSync]
  );

  const handleAdvanceSlide = useCallback((nextIndex: number) => {
    setActiveSlideIndex(nextIndex);
  }, []);

  const handleHighlightPoint = useCallback((pointIndex: number | null) => {
    setHighlightedPointIndex(pointIndex);
  }, []);

  const live = usePakGuruLive({
    chapter: activeChapter,
    taskMode,
    slides,
    activeSlideIndex,
    autoSync,
    activeGame,
    rosters,
    activeAttendanceClass:
      isAttendanceOpen && activeAttendanceRoster ? activeAttendanceRoster.className : null,
    voiceProfile,
    slideRole,
    isSlideOpen: isSlideOpen || isSummaryOpen || isPublicSpeakingOpen,
    isPrayerLeaderActive: pickedStudent?.purpose === 'pimpin_doa',
    activeCharacter: speakingRobot,
    castMode: activeRobots,
    isBackgroundMusicPlaying: isOpeningMusicPlaying,
    isMusicDuckedForVoice,
    onAdvanceSlide: handleAdvanceSlide,
    onHighlightPoint: handleHighlightPoint,
    onExecuteToolCall: handleExecuteToolCall,
    onAddressedRobotChange: (char) => {
      // Keep speakingRobot strictly locked to the active WebSocket voice (Aoede=JORA, Charon=JOE)
      // so JORA never lip-syncs to JOE's voice! Only update split-screen panel side in dual mode.
      if (activeRobotsRef.current === 'both') {
        setPanelRobotOverride(char);
      }
    },
    onDualSpeakerHandoff: (target, userMessage) => {
      if (activeRobotsRef.current !== 'both') return;
      if (speakingRobotRef.current === target) return;
      speakingRobotRef.current = target;
      setSpeakingRobot(target);
      setPanelRobotOverride(target);
      void liveActionsRef.current?.switchActiveCharacter(target, { userMessage });
    },
  });

  // Offline Robot Voice Engine (Indonesian TTS + 3D mouth lip-sync & chest EQ animation)
  const offlineVoice = useOfflineVoice({
    speechLevelRef: live.speechLevelRef,
    eqBandsRef: live.eqBandsRef,
  });

  const useOfflineVoiceMode =
    offlineVoice.settings.forceOfflineVoice ||
    (!isOnline && offlineVoice.settings.autoFallbackOffline);

  const handleToggleOfflineSpeakSlide = useCallback(() => {
    if (offlineVoice.isSpeaking) {
      offlineVoice.stopSpeech();
      setHighlightedPointIndex(null);
      return;
    }
    const currentSlide = slides[activeSlideIndex] ?? slides[0];
    if (!currentSlide) return;
    const charToUse: 'joe' | 'jora' =
      activeRobotsRef.current === 'jora' ? 'jora' : speakingRobotRef.current;
    offlineVoice.speakSlide(activeChapter, currentSlide, charToUse, handleHighlightPoint);
    live.flashWakeBanner(
      `${charToUse.toUpperCase()} membacakan Slide ${currentSlide.slideNumber} (Suara Offline)`
    );
  }, [activeChapter, activeSlideIndex, handleHighlightPoint, live, offlineVoice, slides]);

  useEffect(() => {
    liveActionsRef.current = {
      startCamera: live.startCamera,
      stopCamera: live.stopCamera,
      switchCamera: live.switchCamera,
      toggleMute: live.toggleMute,
      isMuted: live.isMuted,
      resumeAutoSlide: live.resumeAutoSlide,
      stopSession: live.stopSession,
      startSession: live.startSession,
      flashWakeBanner: live.flashWakeBanner,
      syncJarvisContext: live.syncJarvisContext,
      scheduleAfterCurrentTurn: live.scheduleAfterCurrentTurn,
      updateCastMode: live.updateCastMode,
      switchActiveCharacter: live.switchActiveCharacter,
      startFrontQuizWatch: live.startFrontQuizWatch,
      stopFrontQuizWatch: live.stopFrontQuizWatch,
      startStudentQuizSession: live.startStudentQuizSession,
      stopStudentQuizSession: live.stopStudentQuizSession,
      requestStandbyAfterTurn: live.requestStandbyAfterTurn,
      enterTeachingStandby: live.enterTeachingStandby,
      sendJarvisCommand: live.sendJarvisCommand,
      resumeListeningDuringMusic: live.resumeListeningDuringMusic,
    };
  }, [
    live.enterTeachingStandby,
    live.flashWakeBanner,
    live.isMuted,
    live.requestStandbyAfterTurn,
    live.resumeAutoSlide,
    live.resumeListeningDuringMusic,
    live.scheduleAfterCurrentTurn,
    live.sendJarvisCommand,
    live.startCamera,
    live.startFrontQuizWatch,
    live.startSession,
    live.startStudentQuizSession,
    live.stopCamera,
    live.stopFrontQuizWatch,
    live.stopSession,
    live.stopStudentQuizSession,
    live.switchActiveCharacter,
    live.switchCamera,
    live.syncJarvisContext,
    live.toggleMute,
    live.updateCastMode,
  ]);

  const isLive = live.connectionStatus === 'live';
  const isConnecting = live.connectionStatus === 'connecting';

  const handleAwardCharacterPoints = useCallback(
    (payload: {
      classId: string;
      studentId: string;
      studentName: string;
      points: number;
      badgeId: CharacterBadgeId;
      reason: string;
      awardedBy: 'joe' | 'jora' | 'guru';
      announceWithRobot?: boolean;
    }) => {
      const result = recordCharacterPointEvent(payload);
      if (payload.announceWithRobot) {
        const bot = speakingRobotRef.current;
        const botName = bot === 'jora' ? 'Jora' : 'Joe';
        const praiseText = `Hebat sekali ananda ${result.event.studentName} dari kelas ${result.className}! Pak Guru Asari memberikan ${result.event.points} poin keaktifan dan lencana ${result.badgeLabel} karena ${result.event.reason}. Pertahankan semangat Pancasilanya ya!`;
        if (isLive && !useOfflineVoiceMode) {
          void live.sendJarvisCommand(
            `[WAJIB 100% BAHASA INDONESIA — TANPA SALAM ULANG] ${botName}, berikan pujian singkat & hangat (1–2 kalimat) untuk ananda ${result.event.studentName} (${result.className}) yang baru saja mendapat +${result.event.points} poin dan lencana "${result.badgeLabel}" karena "${result.event.reason}" (total ${result.totalForStudent} poin).`
          );
        } else if (offlineVoice.isSupported) {
          offlineVoice.speakText(praiseText, bot);
        }
      }
    },
    [isLive, live, offlineVoice, recordCharacterPointEvent, useOfflineVoiceMode]
  );

  const handleSpeakDebateTurn = useCallback(
    (speaker: 'joe' | 'jora', text: string) => {
      speakingRobotRef.current = speaker;
      setSpeakingRobot(speaker);
      setCuteGestureSignal((n) => n + 1);
      if (activeRobotsRef.current !== 'both') {
        void handleSummonRobotRef.current?.('both', false);
      }
      if (isLive && !useOfflineVoiceMode) {
        const speakerUpper = speaker === 'jora' ? 'JORA' : 'JOE';
        void live.switchActiveCharacter(speaker, {
          castMode: 'both',
          customPrompt: `[MODE DEBAT MINI JOE vs JORA — WAJIB 100% BAHASA INDONESIA — BACA NASKAH ARGUMEN SAJA] Kamu adalah ${speakerUpper}. Bacakan HANYA kalimat argumen dalam tanda kutip di bawah ini secara meyakinkan, alami, dan ramah lalu LANGSUNG DIAM. DILARANG menyapa Pak Guru Asari, DILARANG bertanya ke Pak Guru, DILARANG menawarkan standby, dan DILARANG menambah kalimat lain: "${text}"`,
        });
      } else if (offlineVoice.isSupported) {
        offlineVoice.speakText(text, speaker);
      }
    },
    [isLive, live, offlineVoice, useOfflineVoiceMode]
  );

  const handleSpeakRoleplayLine = useCallback(
    (speaker: 'joe' | 'jora', roleName: string, text: string) => {
      speakingRobotRef.current = speaker;
      setSpeakingRobot(speaker);
      setCuteGestureSignal((n) => n + 1);
      if (activeRobotsRef.current !== 'both') {
        void handleSummonRobotRef.current?.('both', false);
      }
      if (isLive && !useOfflineVoiceMode) {
        const speakerUpper = speaker === 'jora' ? 'JORA' : 'JOE';
        void live.switchActiveCharacter(speaker, {
          castMode: 'both',
          customPrompt: `[PANGGUNG SANDIWARA PANCASILA — WAJIB 100% BAHASA INDONESIA — BACA NASKAH DIALOG SAJA] Kamu adalah ${speakerUpper} sedang berakting memerankan "${roleName}". Ucapkan HANYA kalimat dialog dalam tanda kutip di bawah ini dengan ekspresi hidup dan persis, lalu LANGSUNG DIAM. DILARANG menyapa Pak Guru Asari, DILARANG bertanya ke Pak Guru, DILARANG menawarkan standby, dan DILARANG menambah kalimat lain di luar naskah: "${text}"`,
        });
      } else if (offlineVoice.isSupported) {
        offlineVoice.speakText(text, speaker);
      }
    },
    [isLive, live, offlineVoice, useOfflineVoiceMode]
  );

  const handleTeachPublicSpeakingSlide = useCallback(
    ({
      speaker,
      slideNumber,
      moduleTitle,
      directive,
    }: {
      speaker: 'joe' | 'jora' | 'both';
      slideNumber: number;
      moduleTitle: string;
      directive: string;
    }) => {
      const leadSpeaker: 'joe' | 'jora' =
        speaker === 'jora' ? 'jora' : speaker === 'joe' ? 'joe' : 'joe';
      const targetCast: 'joe' | 'jora' | 'both' =
        speaker === 'both'
          ? 'both'
          : activeRobotsRef.current === 'both'
          ? 'both'
          : speaker;

      setPublicSpeakingSlideNumber(slideNumber);
      speakingRobotRef.current = leadSpeaker;
      setSpeakingRobot(leadSpeaker);
      setCuteGestureSignal((n) => n + 1);

      const speakerLabel =
        speaker === 'both' ? 'Duet JOE & JORA' : speaker === 'jora' ? 'JORA' : 'JOE';
      liveActionsRef.current?.flashWakeBanner(
        `${speakerLabel} mengajarkan Slide ${slideNumber}: ${moduleTitle}`
      );

      if (activeRobotsRef.current !== targetCast) {
        activeRobotsRef.current = targetCast;
        setActiveRobots(targetCast);
      }

      if (useOfflineVoiceMode) {
        if (offlineVoice.isSupported) {
          offlineVoice.speakText(
            `Halo anak-anak SMP! Sekarang ${speakerLabel} akan mengajarkan Slide ${slideNumber}, ${moduleTitle}. ${directive}`,
            leadSpeaker
          );
        }
        return;
      }

      if (speaker === 'both') {
        const joePart = `[WAJIB 100% BAHASA INDONESIA — DUET MENGAJAR BAGIAN 1 (JOE)] ${directive} Karena ini duet bersama Jora, sampaikan pembukaan hangat dan penjelasan inti materi Slide ${slideNumber} ("${moduleTitle}") terlebih dahulu (20–30 detik), lalu serahkan giliran secara natural kepada Jora (misalnya: "Nah, sekarang Jora akan memberi contoh suara langsung dan pertanyaan seru untuk kalian! Silakan Jora!"), lalu LANGSUNG DIAM.`;
        const joraPart = `[WAJIB 100% BAHASA INDONESIA — DUET MENGAJAR BAGIAN 2 (JORA)] Joe baru saja menyelesaikan penjelasan inti Slide ${slideNumber} ("${moduleTitle}") dan menyerahkan giliran kepadamu (Jora). Langsung sambung dengan ceria tanpa salam ulang: berikan 1 contoh suara/praktik nyata yang seru sesuai materi Slide ${slideNumber} lalu akhiri dengan 1 pertanyaan interaktif singkat untuk siswa SMP (20–25 detik). Setelah itu DIAM menunggu respons kelas.`;

        const triggerJoraFollowUp = () => {
          speakingRobotRef.current = 'jora';
          setSpeakingRobot('jora');
          setCuteGestureSignal((n) => n + 1);
          liveActionsRef.current?.flashWakeBanner(
            `JORA melanjutkan contoh & interaksi Slide ${slideNumber}: ${moduleTitle}`
          );
          void liveActionsRef.current?.switchActiveCharacter('jora', {
            castMode: 'both',
            customPrompt: joraPart,
          });
        };

        if (isLive) {
          void live.switchActiveCharacter('joe', {
            castMode: 'both',
            customPrompt: joePart,
          });
          live.scheduleAfterCurrentTurn(triggerJoraFollowUp);
        } else {
          greetedRobotsRef.current.joe = true;
          greetedRobotsRef.current.jora = true;
          void live.startSession({
            jarvisStandby: true,
            character: 'joe',
            castMode: 'both',
            allowIntroGreeting: false,
            customInitialPrompt: joePart,
            onFirstTurnComplete: triggerJoraFollowUp,
          });
        }
        return;
      }

      if (isLive) {
        void live.switchActiveCharacter(leadSpeaker, {
          castMode: targetCast,
          customPrompt: directive,
        });
      } else {
        greetedRobotsRef.current[leadSpeaker] = true;
        void live.startSession({
          jarvisStandby: true,
          character: leadSpeaker,
          castMode: targetCast,
          allowIntroGreeting: false,
          customInitialPrompt: directive,
        });
      }
    },
    [isLive, live, offlineVoice, useOfflineVoiceMode]
  );

  const shouldSuspendOpeningMusic =
    isRemoteView ||
    Boolean(activeIceBreakingVideoId) ||
    isVideoFullscreen ||
    ((isLive || isConnecting) && !forceOpeningMusicDuringLive);

  // Reset live-session music override once Live session ends
  useEffect(() => {
    if (!isLive && !isConnecting) {
      setForceOpeningMusicDuringLive(false);
    }
  }, [isLive, isConnecting]);

  // Keep refs aligned with React music state
  useEffect(() => {
    musicSettingsRef.current = musicSettings;
  }, [musicSettings]);

  useEffect(() => {
    activeMusicTrackRef.current = activeMusicTrack;
  }, [activeMusicTrack]);

  const cancelMusicVoiceListening = useCallback(() => {
    if (musicDuckTimerRef.current !== null) {
      window.clearTimeout(musicDuckTimerRef.current);
      musicDuckTimerRef.current = null;
    }
    setIsMusicDuckedForVoice(false);
  }, []);

  const duckMusicForVoice = useCallback((durationMs = 15000) => {
    setIsMusicDuckedForVoice(true);
    const audio = openingAudioRef.current;
    if (audio) {
      audio.volume = 0.04;
    }
    if (musicDuckTimerRef.current !== null) {
      window.clearTimeout(musicDuckTimerRef.current);
    }
    const scheduleRestore = (ms: number) => {
      musicDuckTimerRef.current = window.setTimeout(() => {
        if (robotStateRef.current === 'speaking') {
          scheduleRestore(3500);
          return;
        }
        musicDuckTimerRef.current = null;
        setIsMusicDuckedForVoice(false);
      }, ms);
    };
    scheduleRestore(durationMs);
  }, []);

  // Once the robot finishes speaking its reply during triple-tap music listening,
  // allow a brief 4.5s follow-up window then smoothly return to full 16-style dancing!
  useEffect(() => {
    const prev = robotStateRef.current;
    robotStateRef.current = live.robotState;
    if (live.robotState === 'speaking' || prev === 'speaking') {
      lastRobotSpokeAtRef.current = Date.now();
    }
    if (
      isOpeningMusicPlaying &&
      isMusicDuckedForVoice &&
      prev === 'speaking' &&
      live.robotState !== 'speaking'
    ) {
      if (musicDuckTimerRef.current !== null) {
        window.clearTimeout(musicDuckTimerRef.current);
      }
      musicDuckTimerRef.current = window.setTimeout(() => {
        if (robotStateRef.current === 'speaking') return;
        musicDuckTimerRef.current = null;
        setIsMusicDuckedForVoice(false);
      }, 4500);
    }
  }, [isMusicDuckedForVoice, isOpeningMusicPlaying, live.robotState]);

  useEffect(() => {
    return () => {
      if (musicDuckTimerRef.current !== null) {
        window.clearTimeout(musicDuckTimerRef.current);
        musicDuckTimerRef.current = null;
      }
    };
  }, []);

  // Compute target music volume from Admin numeric slider + triple-tap voice ducking
  const targetOpeningMusicVolume = useMemo(() => {
    if (isMusicDuckedForVoice) {
      return 0.04;
    }
    const base = Math.min(1, Math.max(0.1, musicSettings.volume));
    if ((isLive || isConnecting) && live.robotState === 'speaking') {
      return Math.min(0.14, Math.max(0.04, base * 0.16));
    }
    return base;
  }, [isLive, isConnecting, isMusicDuckedForVoice, live.robotState, musicSettings.volume]);

  // Smooth volume & loop sync so JOE & JORA stay clear when music plays during Live AI
  useEffect(() => {
    const audio = openingAudioRef.current;
    if (!audio) return;
    audio.volume = targetOpeningMusicVolume;
    audio.loop = musicSettings.loop;
  }, [targetOpeningMusicVolume, musicSettings.loop]);

  // Initialize Bvuoyo Lripu background audio once on mount (reused across all 3 tracks so Web Audio Analyser stays connected)
  useEffect(() => {
    const initialTrack = getMusicTrackById(
      activeMusicTrackRef.current,
      customMusicTracksRef.current
    );
    const audio = new Audio(initialTrack.src);
    audio.loop = musicSettingsRef.current.loop;
    audio.preload = 'auto';
    audio.volume = musicSettingsRef.current.volume;

    const ensureBeatAnalyser = () => {
      try {
        if (!openingAudioCtxRef.current) {
          const AudioCtx =
            window.AudioContext ||
            (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
          const ctx = new AudioCtx();
          const src = ctx.createMediaElementSource(audio);
          const analyser = ctx.createAnalyser();
          analyser.fftSize = 128;
          analyser.smoothingTimeConstant = 0.72;
          src.connect(analyser);
          analyser.connect(ctx.destination);
          openingAudioCtxRef.current = ctx;
          openingAnalyserRef.current = analyser;
        }
        if (openingAudioCtxRef.current.state === 'suspended') {
          void openingAudioCtxRef.current.resume().catch(() => {});
        }
      } catch {
        // Fallback gracefully to RobotStage3D rhythmic beat pulse if Web Audio routing is unavailable
      }
    };

    const handlePlay = () => {
      ensureBeatAnalyser();
      setIsOpeningMusicPlaying(true);
    };
    const handlePause = () => {
      setIsOpeningMusicPlaying(false);
      musicBeatRef.current = 0;
    };
    const handleEnded = () => {
      if (!audio.loop) {
        setIsOpeningMusicPlaying(false);
        setIsOpeningMusicEnabled(false);
        setForceOpeningMusicDuringLive(false);
        musicBeatRef.current = 0;
      }
    };
    audio.addEventListener('play', handlePlay);
    audio.addEventListener('pause', handlePause);
    audio.addEventListener('ended', handleEnded);
    openingAudioRef.current = audio;

    return () => {
      audio.removeEventListener('play', handlePlay);
      audio.removeEventListener('pause', handlePause);
      audio.removeEventListener('ended', handleEnded);
      audio.pause();
      audio.src = '';
      openingAudioRef.current = null;
      openingAnalyserRef.current = null;
      if (openingAudioCtxRef.current) {
        void openingAudioCtxRef.current.close().catch(() => {});
        openingAudioCtxRef.current = null;
      }
      musicBeatRef.current = 0;
    };
  }, []);

  // Swap audio src safely on the existing HTMLAudioElement whenever activeMusicTrack or custom tracks change
  useEffect(() => {
    const audio = openingAudioRef.current;
    if (!audio) return;
    const track = getMusicTrackById(activeMusicTrack, customMusicTracks);
    if (audio.src !== track.src && !audio.src.endsWith(track.src)) {
      const shouldResume = isOpeningMusicEnabled && !shouldSuspendOpeningMusic;
      audio.pause();
      audio.src = track.src;
      audio.currentTime = 0;
      audio.load();
      audio.loop = musicSettingsRef.current.loop;
      audio.volume = targetOpeningMusicVolume;
      if (shouldResume) {
        void audio.play().catch(() => {});
      }
    }
  }, [
    activeMusicTrack,
    customMusicTracks,
    isOpeningMusicEnabled,
    shouldSuspendOpeningMusic,
    targetOpeningMusicVolume,
  ]);

  // Real-time audio beat sampling loop while Bvuoyo Lripu is playing (drives JOE & JORA dance sync)
  useEffect(() => {
    if (!isOpeningMusicPlaying) {
      musicBeatRef.current = 0;
      return;
    }

    let rafId = 0;
    const freqData = new Uint8Array(64);
    const sampleBeat = () => {
      const analyser = openingAnalyserRef.current;
      if (analyser) {
        analyser.getByteFrequencyData(freqData);
        let sum = 0;
        const bins = 16;
        for (let i = 1; i <= bins; i += 1) {
          sum += freqData[i] || 0;
        }
        const avg = sum / (bins * 255);
        musicBeatRef.current = musicBeatRef.current * 0.68 + Math.min(1, avg * 1.85) * 0.32;
      }
      rafId = requestAnimationFrame(sampleBeat);
    };
    rafId = requestAnimationFrame(sampleBeat);
    return () => {
      cancelAnimationFrame(rafId);
      musicBeatRef.current = 0;
    };
  }, [isOpeningMusicPlaying]);

  // Auto-play on app open, seamlessly unlock on first click/tap if browser blocks autoplay,
  // and auto-pause during Live AI / Arena Games / Fullscreen YouTube Video unless explicitly requested.
  useEffect(() => {
    const audio = openingAudioRef.current;
    if (!audio) return;

    if (!isOpeningMusicEnabled || shouldSuspendOpeningMusic) {
      audio.pause();
      setNeedsOpeningMusicUnlock(false);
      return;
    }

    let cancelled = false;
    const unlockEvents: Array<keyof WindowEventMap> = ['pointerdown', 'keydown', 'touchstart'];

    const removeUnlockListeners = () => {
      unlockEvents.forEach((ev) => window.removeEventListener(ev, handleUnlockGesture, true));
    };

    const handleUnlockGesture = () => {
      if (cancelled) return;
      const target = openingAudioRef.current;
      if (!target) return;
      void target
        .play()
        .then(() => {
          if (!cancelled) {
            setNeedsOpeningMusicUnlock(false);
            removeUnlockListeners();
          }
        })
        .catch(() => {
          // Wait for next user gesture if still restricted
        });
    };

    void audio
      .play()
      .then(() => {
        if (!cancelled) {
          setNeedsOpeningMusicUnlock(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setNeedsOpeningMusicUnlock(true);
          unlockEvents.forEach((ev) =>
            window.addEventListener(ev, handleUnlockGesture, { capture: true, passive: true })
          );
        }
      });

    return () => {
      cancelled = true;
      removeUnlockListeners();
    };
  }, [isOpeningMusicEnabled, shouldSuspendOpeningMusic]);

  const handlePlaySpecificMusicTrack = useCallback(
    (trackId: MusicTrackId) => {
      const track = getMusicTrackById(trackId, customMusicTracksRef.current);
      setActiveMusicTrack(trackId);
      activeMusicTrackRef.current = trackId;
      setIsOpeningMusicEnabled(true);
      setForceOpeningMusicDuringLive(true);
      setNeedsOpeningMusicUnlock(false);
      const audio = openingAudioRef.current;
      if (audio) {
        if (audio.src !== track.src && !audio.src.endsWith(track.src)) {
          audio.pause();
          audio.src = track.src;
          audio.currentTime = 0;
          audio.load();
        }
        audio.loop = musicSettingsRef.current.loop;
        audio.volume = targetOpeningMusicVolume;
        void audio.play().catch(() => {});
      }
    },
    [targetOpeningMusicVolume]
  );

  const handleLaunchStageCeremony = useCallback(
    (recipient: StageCeremonyRecipient) => {
      setIsCertificateModalOpen(false);
      setIsSlideOpen(false);
      setIsAttendanceOpen(false);
      setIsDebateMiniOpen(false);
      setIsRoleplayTheaterOpen(false);
      setIsQuickMusicPickerOpen(false);
      setStageCeremonyRecipient(recipient);
      setCuteGestureSignal((n) => n + 1);

      if (activeRobotsRef.current !== 'both') {
        void handleSummonRobotRef.current?.('both', false);
      }

      const congratsSpeech = `Selamat dan tepuk tangan meriah untuk ananda ${recipient.studentName} dari kelas ${recipient.className}! Terpilih sebagai ${recipient.awardTitle} periode ${recipient.periodLabel} dengan perolehan ${recipient.totalPoints} poin karakter dan lencana utama ${recipient.badgeLabel}. Teruslah menjadi teladan Pancasila yang membanggakan di ${recipient.schoolName}!`;

      if (isLive && !useOfflineVoiceMode) {
        void live.sendJarvisCommand(
          `[PENGANUGERAHAN PANGGUNG SISWA TELADAN — WAJIB 100% BAHASA INDONESIA, TANPA SALAM PEMBUKA] Umumkan dengan meriah, hangat, dan penuh kebanggaan di hadapan kelas lalu diam: "${congratsSpeech}"`
        );
      } else if (offlineVoice.isSupported) {
        speakingRobotRef.current = 'joe';
        setSpeakingRobot('joe');
        offlineVoice.speakText(congratsSpeech, 'joe');
      }

      handlePlaySpecificMusicTrack(musicSettingsRef.current.defaultTrack);
    },
    [handlePlaySpecificMusicTrack, isLive, live, offlineVoice, useOfflineVoiceMode]
  );

  const handleStopMusic = useCallback(() => {
    if (musicDuckTimerRef.current !== null) {
      window.clearTimeout(musicDuckTimerRef.current);
      musicDuckTimerRef.current = null;
    }
    setIsMusicDuckedForVoice(false);
    setIsOpeningMusicEnabled(false);
    setForceOpeningMusicDuringLive(false);
    setNeedsOpeningMusicUnlock(false);
    openingAudioRef.current?.pause();
  }, []);

  const isMusicDuckedForVoiceRef = useRef<boolean>(isMusicDuckedForVoice);
  useEffect(() => {
    isMusicDuckedForVoiceRef.current = isMusicDuckedForVoice;
  }, [isMusicDuckedForVoice]);

  // Crisp 2-note Web Audio chime when Pak Guru triple-taps the screen during dance mode
  const playTripleTapListeningChime = useCallback(() => {
    try {
      const AudioCtxCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtxCtor) return;
      const ctx = new AudioCtxCtor();
      const now = ctx.currentTime;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.14, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      gain.connect(ctx.destination);

      const osc1 = ctx.createOscillator();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(587.33, now); // D5
      osc1.frequency.setValueAtTime(880, now + 0.09); // A5
      osc1.connect(gain);
      osc1.start(now);
      osc1.stop(now + 0.25);
      osc1.onended = () => {
        void ctx.close().catch(() => undefined);
      };
    } catch {
      // Ignore audio cue failure on restricted devices
    }
  }, []);

  // Shared disambiguation refs so triple-tap listening mode during music never triggers the double-tap top menu
  const pendingDoubleTapMenuTimerRef = useRef<number | null>(null);
  const lastTripleTapActivatedAtRef = useRef<number>(0);

  // Triple-Tap Screen Activation during Music Dance Mode:
  // While music plays, JOE & JORA dance nonstop through all 16 styles with zero ambient false triggers.
  // Tapping 3 times anywhere on the screen immediately dims music to 4%, plays a crisp chime,
  // and activates the robot to listen to Pak Guru Asari's voice instruction!
  useEffect(() => {
    if (!isOpeningMusicPlaying || isRemoteView || isAdminDashboardOpen || isDashboardOpen) {
      return;
    }

    let downPos: { x: number; y: number } | null = null;
    let tapCount = 0;
    let lastTapAt = 0;
    let lastTapPos: { x: number; y: number } | null = null;
    let resetTimer: number | null = null;

    const clearResetTimer = () => {
      if (resetTimer !== null) {
        window.clearTimeout(resetTimer);
        resetTimer = null;
      }
    };

    const cancelPendingDoubleTapMenu = () => {
      if (pendingDoubleTapMenuTimerRef.current !== null) {
        window.clearTimeout(pendingDoubleTapMenuTimerRef.current);
        pendingDoubleTapMenuTimerRef.current = null;
      }
    };

    const isInteractiveElement = (target: EventTarget | null): boolean => {
      if (!(target instanceof Element)) return false;
      return Boolean(
        target.closest(
          'button, a, input, select, textarea, label, [role="button"], [data-no-triple-tap="true"]'
        )
      );
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (isInteractiveElement(e.target)) {
        downPos = null;
        return;
      }
      // If a 3rd tap begins while a double-tap menu toggle is waiting, cancel the menu toggle immediately
      if (tapCount >= 2 && pendingDoubleTapMenuTimerRef.current !== null) {
        cancelPendingDoubleTapMenu();
      }
      downPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!downPos) return;
      const moveDist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
      downPos = null;
      // Ignore camera orbit drags (> 24px movement)
      if (moveDist > 24) return;
      if (isInteractiveElement(e.target)) return;

      const now = Date.now();
      const nearPrev =
        !lastTapPos || Math.hypot(e.clientX - lastTapPos.x, e.clientY - lastTapPos.y) <= 220;

      if (now - lastTapAt <= 850 && nearPrev) {
        tapCount += 1;
      } else {
        tapCount = 1;
      }
      lastTapAt = now;
      lastTapPos = { x: e.clientX, y: e.clientY };

      clearResetTimer();
      resetTimer = window.setTimeout(() => {
        tapCount = 0;
        lastTapPos = null;
        resetTimer = null;
      }, 900);

      if (tapCount === 2 && !isMusicDuckedForVoiceRef.current) {
        liveActionsRef.current?.flashWakeBanner('Ketuk 1× lagi untuk perintah suara...');
        return;
      }

      if (tapCount >= 3) {
        tapCount = 0;
        lastTapAt = 0;
        lastTapPos = null;
        clearResetTimer();
        cancelPendingDoubleTapMenu();
        lastTripleTapActivatedAtRef.current = Date.now();

        playTripleTapListeningChime();
        duckMusicForVoice(15000);

        const targetCast: RobotCastMode =
          activeRobotsRef.current === 'none' ? 'joe' : activeRobotsRef.current;
        const targetLabel =
          targetCast === 'both' ? 'JOE & JORA' : targetCast === 'jora' ? 'JORA' : 'JOE';

        if (isLive) {
          if (live.isMuted) {
            live.toggleMute();
          }
          liveActionsRef.current?.resumeListeningDuringMusic(
            `Ketuk 3× aktif · ${targetLabel} mendengarkan instruksi Pak Guru Asari`
          );
        } else if (!isConnecting) {
          liveActionsRef.current?.flashWakeBanner(
            `Ketuk 3× aktif · Menghubungkan ${targetLabel} untuk mendengarkan...`
          );
          void handleSummonRobotRef.current?.(targetCast, true);
        }
      }
    };

    window.addEventListener('pointerdown', onPointerDown, true);
    window.addEventListener('pointerup', onPointerUp, true);
    return () => {
      clearResetTimer();
      window.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('pointerup', onPointerUp, true);
    };
  }, [
    duckMusicForVoice,
    isAdminDashboardOpen,
    isConnecting,
    isDashboardOpen,
    isLive,
    isOpeningMusicPlaying,
    isRemoteView,
    live.isMuted,
    live.toggleMute,
    playTripleTapListeningChime,
    useOfflineVoiceMode,
  ]);

  const handleAdminToggleMusicTrack = useCallback(
    (trackId: MusicTrackId) => {
      if (isOpeningMusicPlaying && activeMusicTrackRef.current === trackId) {
        handleStopMusic();
        return;
      }
      handlePlaySpecificMusicTrack(trackId);
    },
    [handlePlaySpecificMusicTrack, handleStopMusic, isOpeningMusicPlaying]
  );

  const handleToggleOpeningMusic = useCallback(() => {
    const audio = openingAudioRef.current;
    const currentTrackId = isOpeningMusicPlaying
      ? activeMusicTrackRef.current
      : musicSettingsRef.current.defaultTrack;
    const currentTrack = getMusicTrackById(currentTrackId, customMusicTracksRef.current);

    const triggerLiveSurpriseReaction = () => {
      if (isLive && !live.isTeachingStandby) {
        const botLabel =
          activeRobotsRef.current === 'jora'
            ? 'Jora'
            : activeRobotsRef.current === 'both'
            ? 'Joe dan Jora'
            : 'Joe';
        void live.sendJarvisCommand(
          `[MOMEN LUCU SPONTAN] Pak Guru Asari baru saja menyalakan lagu daerah Buol ${currentTrack.title}! Bereaksilah gembira singkat dalam 1 kalimat khas ${botLabel} lalu langsung diam menikmati lagunya!`
        );
      }
    };

    // If paused because Live AI is active, clicking the button lets Pak Guru play Bvuoyo Lripu right away
    if ((isLive || isConnecting) && !forceOpeningMusicDuringLive) {
      handlePlaySpecificMusicTrack(currentTrackId);
      triggerLiveSurpriseReaction();
      return;
    }
    if (needsOpeningMusicUnlock && isOpeningMusicEnabled && !shouldSuspendOpeningMusic && audio) {
      void audio
        .play()
        .then(() => setNeedsOpeningMusicUnlock(false))
        .catch(() => {});
      return;
    }
    if (isOpeningMusicEnabled) {
      handleStopMusic();
    } else {
      handlePlaySpecificMusicTrack(currentTrackId);
      triggerLiveSurpriseReaction();
    }
  }, [
    forceOpeningMusicDuringLive,
    handlePlaySpecificMusicTrack,
    handleStopMusic,
    isConnecting,
    isLive,
    isOpeningMusicEnabled,
    isOpeningMusicPlaying,
    live,
    needsOpeningMusicUnlock,
    shouldSuspendOpeningMusic,
  ]);

  // Auto-close Attendance Board smoothly once presensi completes (after JOE finishes summarizing, or ~2.2s if manual)
  useEffect(() => {
    if (!isAttendanceOpen) {
      setPendingAttendanceAutoClose(null);
      spokeDuringAutoCloseRef.current = false;
      return;
    }
    if (!pendingAttendanceAutoClose) return;

    spokeDuringAutoCloseRef.current = false;
    const completedClass = pendingAttendanceAutoClose;
    const fallbackMs = isLive ? 12000 : 2200;
    const fallbackTimer = window.setTimeout(() => {
      setIsAttendanceOpen(false);
      setCallingStudentId(null);
      callingStudentIdRef.current = null;
      setPendingAttendanceAutoClose(null);
      liveActionsRef.current?.flashWakeBanner(
        `Presensi Kelas ${completedClass} selesai · Papan absensi ditutup otomatis`
      );
    }, fallbackMs);

    return () => window.clearTimeout(fallbackTimer);
  }, [isAttendanceOpen, isLive, pendingAttendanceAutoClose]);

  useEffect(() => {
    if (!isAttendanceOpen || !pendingAttendanceAutoClose || !isLive) return;
    if (live.robotState === 'speaking') {
      spokeDuringAutoCloseRef.current = true;
      return;
    }
    if (spokeDuringAutoCloseRef.current) {
      const completedClass = pendingAttendanceAutoClose;
      const closeTimer = window.setTimeout(() => {
        setIsAttendanceOpen(false);
        setCallingStudentId(null);
        callingStudentIdRef.current = null;
        setPendingAttendanceAutoClose(null);
        liveActionsRef.current?.flashWakeBanner(
          `Presensi Kelas ${completedClass} selesai · Papan absensi ditutup otomatis`
        );
      }, 2000);
      return () => window.clearTimeout(closeTimer);
    }
  }, [isAttendanceOpen, isLive, live.robotState, pendingAttendanceAutoClose]);

  // Graceful voice-commanded session stop: wait until JOE finishes saying goodbye
  useEffect(() => {
    if (!pendingStopSession) {
      spokeDuringStopRef.current = false;
      return;
    }
    if (!isLive) {
      setPendingStopSession(false);
      return;
    }
    const fallbackTimer = window.setTimeout(() => {
      setPendingStopSession(false);
      liveActionsRef.current?.stopSession();
    }, 9000);
    return () => window.clearTimeout(fallbackTimer);
  }, [isLive, pendingStopSession]);

  useEffect(() => {
    if (!pendingStopSession || !isLive) return;
    if (live.robotState === 'speaking') {
      spokeDuringStopRef.current = true;
      return;
    }
    if (spokeDuringStopRef.current) {
      const stopTimer = window.setTimeout(() => {
        setPendingStopSession(false);
        liveActionsRef.current?.stopSession();
      }, 1100);
      return () => window.clearTimeout(stopTimer);
    }
  }, [isLive, live.robotState, pendingStopSession]);

  // Keyboard shortcuts: Space/Enter/F5 (or presenter clicker) activates JOE; Esc exits fullscreen; 'H' toggles bottom dock
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement ||
        isDashboardOpen ||
        isAdminDashboardOpen ||
        isIceBreakingOpen ||
        isGradebookOpen ||
        isAnalysisOpen ||
        isRosterModalOpen ||
        isVoiceModalOpen ||
        isRemoteModalOpen ||
        isGuideOpen ||
        isSummaryOpen
      ) {
        return;
      }
      if (e.key === 'Escape') {
        if (isVideoFullscreen) {
          setIsVideoFullscreen(false);
          return;
        }
        if (isSlideFullscreen) {
          setIsSlideFullscreen(false);
          return;
        }
      }
      if (
        isLive &&
        live.isTeachingStandby &&
        e.code === 'Space' &&
        !(e.target instanceof HTMLButtonElement) &&
        !(e.target instanceof HTMLAnchorElement)
      ) {
        e.preventDefault();
        setCuteGestureSignal((n) => n + 1);
        live.wakeFromTeachingStandby('JOE aktif kembali · Silakan beri perintah, Pak Guru Asari');
        return;
      }
      if (
        !isLive &&
        !isConnecting &&
        (e.code === 'Space' || e.key === 'Enter' || e.key === 'F5')
      ) {
        // Avoid hijacking Space/Enter when teacher intentionally focused a UI button or link
        if (
          e.key !== 'F5' &&
          (e.target instanceof HTMLButtonElement || e.target instanceof HTMLAnchorElement)
        ) {
          return;
        }
        e.preventDefault();
        const summonTarget: RobotCastMode =
          activeRobotsRef.current === 'none' ? 'joe' : activeRobotsRef.current;
        void handleSummonRobotRef.current?.(summonTarget, true);
        return;
      }
      if (e.key === '1') {
        void handleSummonRobotRef.current?.('joe', true);
        return;
      }
      if (e.key === '2') {
        void handleSummonRobotRef.current?.('jora', true);
        return;
      }
      if (e.key === '3') {
        void handleSummonRobotRef.current?.('both', true);
        return;
      }
      if (e.key === '0') {
        void handleSummonRobotRef.current?.('none', false);
        return;
      }
      if (e.key === 'b' || e.key === 'B') {
        setRobotCostume((prev) => (prev === 'adat_buol' ? 'modern' : 'adat_buol'));
        setCuteGestureSignal((n) => n + 1);
        return;
      }
      if (e.key === 'm' || e.key === 'M') {
        const nextVisible = !(isTopMenuVisible || isBottomControlVisible);
        setIsTopMenuVisible(nextVisible);
        setIsBottomControlVisible(nextVisible);
        setIsDockCollapsed(!nextVisible);
        return;
      }
      if (e.key === 'h' || e.key === 'H') {
        const nextBottom = !isBottomControlVisible;
        setIsBottomControlVisible(nextBottom);
        setIsDockCollapsed(!nextBottom);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    isAdminDashboardOpen,
    isAnalysisOpen,
    isBottomControlVisible,
    isConnecting,
    isDashboardOpen,
    isGuideOpen,
    isIceBreakingOpen,
    isGradebookOpen,
    isLive,
    isRemoteModalOpen,
    isRosterModalOpen,
    isSlideFullscreen,
    isSummaryOpen,
    isTopMenuVisible,
    isVideoFullscreen,
    isVoiceModalOpen,
    live,
  ]);

  // Double-tap (touchscreen/whiteboard) & double-click (mouse) anywhere on the main screen toggles the top menu
  useEffect(() => {
    let touchStart: { x: number; y: number; time: number } | null = null;
    let lastTap: { x: number; y: number; time: number } | null = null;
    let lastTouchToggleAt = 0;

    const isBlockedContext = (target: EventTarget | null): boolean => {
      if (
        isRemoteView ||
        isVoiceModalOpen ||
        isRosterModalOpen ||
        isGuideOpen ||
        isDashboardOpen ||
        isAdminDashboardOpen ||
        isAnalysisOpen ||
        isRemoteModalOpen ||
        isIceBreakingOpen ||
        isGradebookOpen ||
        isSummaryOpen ||
        isLkpdOpen ||
        isMonthlyReportOpen ||
        isExitTicketOpen ||
        isCharacterPointsOpen ||
        isDebateMiniOpen ||
        isQuickMusicPickerOpen ||
        isSlideFullscreen ||
        isVideoFullscreen
      ) {
        return true;
      }
      if (!(target instanceof Element)) return false;
      return Boolean(
        target.closest(
          'button, a, input, textarea, select, label, video, iframe, [role="button"], [role="dialog"], [contenteditable="true"]'
        )
      );
    };

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) {
        touchStart = null;
        lastTap = null;
        return;
      }
      const t = e.touches[0];
      touchStart = { x: t.clientX, y: t.clientY, time: Date.now() };
    };

    const clearPendingMenuToggle = () => {
      if (pendingDoubleTapMenuTimerRef.current !== null) {
        window.clearTimeout(pendingDoubleTapMenuTimerRef.current);
        pendingDoubleTapMenuTimerRef.current = null;
      }
    };

    const triggerTopMenuToggle = () => {
      const now = Date.now();
      if (now - lastTripleTapActivatedAtRef.current < 900) {
        clearPendingMenuToggle();
        return;
      }
      if (!isOpeningMusicPlaying) {
        clearPendingMenuToggle();
        setIsTopMenuVisible((prev) => !prev);
        return;
      }
      // When music is playing, wait briefly for a potential 3rd tap (triple-tap listening mode)
      // before toggling the top menu so triple-tap never pops open the top bar.
      clearPendingMenuToggle();
      pendingDoubleTapMenuTimerRef.current = window.setTimeout(() => {
        pendingDoubleTapMenuTimerRef.current = null;
        if (Date.now() - lastTripleTapActivatedAtRef.current < 900) return;
        setIsTopMenuVisible((prev) => !prev);
      }, 500);
    };

    const handleTouchEnd = (e: TouchEvent) => {
      if (!touchStart || e.changedTouches.length !== 1) return;
      if (isBlockedContext(e.target)) {
        touchStart = null;
        lastTap = null;
        return;
      }
      const t = e.changedTouches[0];
      const now = Date.now();
      const moveDist = Math.hypot(t.clientX - touchStart.x, t.clientY - touchStart.y);
      const tapDur = now - touchStart.time;
      touchStart = null;

      // Ignore drags/orbit swipes or long presses
      if (moveDist > 20 || tapDur > 320) {
        lastTap = null;
        return;
      }

      // If a 3rd tap just completed while a double-tap menu toggle was pending, cancel the menu toggle
      if (
        pendingDoubleTapMenuTimerRef.current !== null ||
        now - lastTripleTapActivatedAtRef.current < 900
      ) {
        clearPendingMenuToggle();
        lastTap = null;
        return;
      }

      if (
        lastTap &&
        now - lastTap.time <= 360 &&
        Math.hypot(t.clientX - lastTap.x, t.clientY - lastTap.y) <= 48
      ) {
        lastTap = null;
        lastTouchToggleAt = now;
        triggerTopMenuToggle();
      } else {
        lastTap = { x: t.clientX, y: t.clientY, time: now };
      }
    };

    const handleDoubleClick = (e: MouseEvent) => {
      if (Date.now() - lastTouchToggleAt < 500) return;
      if (isBlockedContext(e.target)) return;
      triggerTopMenuToggle();
    };

    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchend', handleTouchEnd, { passive: true });
    window.addEventListener('dblclick', handleDoubleClick);
    return () => {
      clearPendingMenuToggle();
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchend', handleTouchEnd);
      window.removeEventListener('dblclick', handleDoubleClick);
    };
  }, [
    isAdminDashboardOpen,
    isAnalysisOpen,
    isCharacterPointsOpen,
    isDashboardOpen,
    isDebateMiniOpen,
    isExitTicketOpen,
    isGuideOpen,
    isIceBreakingOpen,
    isGradebookOpen,
    isLkpdOpen,
    isMonthlyReportOpen,
    isOpeningMusicPlaying,
    isQuickMusicPickerOpen,
    isRemoteModalOpen,
    isRemoteView,
    isRosterModalOpen,
    isSlideFullscreen,
    isSummaryOpen,
    isVideoFullscreen,
    isVoiceModalOpen,
  ]);

  const handleGoogleSignIn = async () => {
    if (isSigningIn) return;
    setAuthNotice(null);
    setIsSigningIn(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      const parsed = parseGoogleAuthError(err);
      if (!parsed.isSilentCancel) {
        setAuthNotice(parsed);
      }
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleGoogleSignOut = async () => {
    setAuthNotice(null);
    try {
      await signOutTeacher();
    } catch (err) {
      console.error(err);
    }
  };

  const handleSaveAdminSettings = async (
    next: AdminSchoolSettings,
    syncToCloud: boolean
  ): Promise<{ cloudSynced: boolean; error?: string }> => {
    setAdminSettings(next);
    saveLocalAdminSettings(next);
    setAutoSync(next.autoSyncDefault);
    setIsBottomControlVisible(!next.hideControlDockOnStart);
    setIsDockCollapsed(next.hideControlDockOnStart);

    if (syncToCloud && user) {
      if (!navigator.onLine) {
        setPendingOfflineSyncCount(enqueueOfflineAdminSettings(next));
        return { cloudSynced: false };
      }
      try {
        await saveCloudAdminSettings(next);
        return { cloudSynced: true };
      } catch (err) {
        setPendingOfflineSyncCount(enqueueOfflineAdminSettings(next));
        const msg = err instanceof Error ? err.message : String(err);
        return {
          cloudSynced: false,
          error: msg.includes('PERMISSION_DENIED')
            ? 'Akses Cloud ditolak. Pastikan akun Google sudah terverifikasi.'
            : 'Tersimpan lokal & masuk antrean sinkronisasi Cloud otomatis.',
        };
      }
    }
    return { cloudSynced: false };
  };

  const handleImportBackup = (payload: {
    rosters?: ClassRoster[];
    attendanceMap?: Record<string, DailyAttendanceRecord>;
    adminSettings?: Partial<AdminSchoolSettings>;
  }) => {
    if (payload.rosters && payload.rosters.length > 0) {
      handleUpdateRosters(payload.rosters);
    }
    if (payload.attendanceMap) {
      attendanceMapRef.current = payload.attendanceMap;
      setAttendanceMap(payload.attendanceMap);
      saveAttendanceMap(payload.attendanceMap);
      if (auth.currentUser?.emailVerified) {
        for (const rec of Object.values(payload.attendanceMap).slice(0, 60)) {
          void saveCloudAttendanceRecord(rec).catch(() => {});
        }
      }
    }
    if (payload.adminSettings) {
      const merged: AdminSchoolSettings = {
        ...adminSettings,
        ...payload.adminSettings,
        activeSemester:
          payload.adminSettings.activeSemester === 'Genap' ? 'Genap' : 'Ganjil',
        defaultSlideRole:
          payload.adminSettings.defaultSlideRole === 'joe_presenter'
            ? 'joe_presenter'
            : 'slide_assistant',
      };
      setAdminSettings(merged);
      saveLocalAdminSettings(merged);
      if (auth.currentUser?.emailVerified) {
        void saveCloudAdminSettings(merged).catch(() => {});
      }
    }
  };

  // Update class rosters & push live context to JOE/JORA + Cloud Firestore immediately
  const handleUpdateRosters = (next: ClassRoster[]) => {
    const prevIds = new Set(rostersRef.current.map((r) => r.id));
    const nextIds = new Set(next.map((r) => r.id));
    rostersRef.current = next;
    setRosters(next);
    saveClassRosters(next);

    if (!navigator.onLine) {
      for (const r of next) {
        setPendingOfflineSyncCount(enqueueOfflineRoster(r));
      }
      for (const oldId of prevIds) {
        if (!nextIds.has(oldId)) {
          setPendingOfflineSyncCount(enqueueOfflineDeletedRoster(oldId));
        }
      }
    } else if (auth.currentUser?.emailVerified) {
      for (const r of next) {
        void saveCloudClassRoster(r).catch((err) => {
          console.warn('[ClassRosters] Cloud save queued for offline sync:', err);
          setPendingOfflineSyncCount(enqueueOfflineRoster(r));
        });
      }
      for (const oldId of prevIds) {
        if (!nextIds.has(oldId)) {
          void deleteCloudClassRoster(oldId).catch(() => {
            setPendingOfflineSyncCount(enqueueOfflineDeletedRoster(oldId));
          });
        }
      }
    }

    const stillExists = next.some((r) => r.id === activeAttendanceClassId);
    const nextClass = stillExists
      ? next.find((r) => r.id === activeAttendanceClassId)
      : next[0];
    if (!stillExists && nextClass) {
      setActiveAttendanceClassId(nextClass.id);
      activeAttendanceClassIdRef.current = nextClass.id;
    }
    live.syncJarvisContext(next, isAttendanceOpen && nextClass ? nextClass.className : null);
  };

  const handleResetAttendanceToday = () => {
    if (!activeAttendanceRoster) return;
    const recKey = getAttendanceRecordKey(activeAttendanceRoster.id, todayKey);
    const pendingTimer = pendingAttendanceSyncTimersRef.current.get(recKey);
    if (pendingTimer !== undefined) {
      window.clearTimeout(pendingTimer);
      pendingAttendanceSyncTimersRef.current.delete(recKey);
      pendingAttendanceRecordsRef.current.delete(recKey);
    }
    const nextMap = { ...attendanceMapRef.current };
    delete nextMap[recKey];
    attendanceMapRef.current = nextMap;
    setAttendanceMap(nextMap);
    saveAttendanceMap(nextMap);
    if (auth.currentUser?.emailVerified) {
      void deleteCloudAttendanceRecord(activeAttendanceRoster.id, todayKey).catch(() => {});
    }
    setCallingStudentId(null);
    callingStudentIdRef.current = null;
    setLastMarkedStudent(null);
  };

  // Cinematically summon JOE (left), JORA (right), BOTH side-by-side, or hide all ('none')
  const handleSummonRobot = useCallback(
    async (
      target: RobotCastMode,
      autoStartVoice = true,
      options?: {
        calledByPartner?: 'joe' | 'jora';
        leadSpeaker?: 'joe' | 'jora';
        partnerDismissed?: 'joe' | 'jora';
      }
    ) => {
      if (summonTimerRef.current !== null) {
        window.clearTimeout(summonTimerRef.current);
        summonTimerRef.current = null;
      }

      activeRobotsRef.current = target;
      setActiveRobots(target);
      setPanelRobotOverride(null);

      if (target === 'none') {
        setRobotFacingBack({ joe: false, jora: false });
        live.stopSession();
        return;
      }

      setCuteGestureSignal((n) => n + 1);

      // Funny comeback prompt when summoned playfully by partner robot!
      const buildPartnerReplyPrompt = (
        arrived: 'joe' | 'jora',
        caller: 'joe' | 'jora',
        includeFirstGreeting: boolean
      ): string => {
        if (arrived === 'joe') {
          if (includeFirstGreeting) {
            return `Kamu (JOE) baru saja dipanggil untuk PERTAMA KALINYA dengan candaan lucu oleh rekanmu ${caller === 'jora' ? 'Jora' : 'Joe'} atas perintah Pak Guru Asari! Muncul dengan ceria, ucapkan salam khas Buol berikut SEKALI SAJA lalu balas candaan Jora secara SANGAT SINGKAT & LUCU (maksimal 2 kalimat pendek, suara pria dewasa Indonesia hangat & humoris): "Assalamualaikum, Halo Utat Tiloduduyaka Tandanio, saya JOE! Eits, siapa bilang saya lagi ngecas, Jora? Saya cuma merapikan Songkok Taud biar makin gagah!" Setelah itu LANGSUNG DIAM menyimak dan JANGAN pernah mengulangi salam lagi.`;
          }
          return `[WAJIB 100% BAHASA INDONESIA ONLY] Kamu (JOE) dipanggil kembali oleh rekanmu ${caller === 'jora' ? 'Jora' : 'Joe'} atas perintah Pak Guru Asari. DILARANG mengulangi salam "Assalamualaikum" atau "Halo Utat..." karena kamu sudah pernah memberi salam sebelumnya! Balas singkat & ceria 1 kalimat saja (misalnya: "Siap Pak Guru Asari, Joe sudah di sini lagi menemani Jora dan anak-anak!") lalu LANGSUNG DIAM menyimak.`;
        }
        if (includeFirstGreeting) {
          return `Kamu (JORA) baru saja dipanggil untuk PERTAMA KALINYA dengan candaan lucu oleh rekanmu ${caller === 'joe' ? 'Joe' : 'Jora'} atas perintah Pak Guru Asari! Muncul dengan ceria, ucapkan salam khas Buol berikut SEKALI SAJA lalu balas candaan Joe secara SANGAT SINGKAT & LUCU (maksimal 2 kalimat pendek, suara wanita dewasa Indonesia ceria & humoris): "Assalamualaikum, Halo Utat Tiloduduyaka Tandanio, saya JORA! Ih Joe, bukan kelamaan dandan, Jora cuma memastikan Haruas dan baju adat Buol-nya rapi berkilau!" Setelah itu LANGSUNG DIAM menyimak dan JANGAN pernah mengulangi salam lagi.`;
        }
        return `[WAJIB 100% BAHASA INDONESIA ONLY] Kamu (JORA) dipanggil kembali oleh rekanmu ${caller === 'joe' ? 'Joe' : 'Jora'} atas perintah Pak Guru Asari. DILARANG mengulangi salam "Assalamualaikum" atau "Halo Utat..." karena kamu sudah pernah memberi salam sebelumnya! Balas singkat & ceria 1 kalimat saja (misalnya: "Siap Pak Guru Asari, Jora sudah hadir lagi mendampingi Joe dan anak-anak!") lalu LANGSUNG DIAM menyimak.`;
      };

      const buildPartnerDismissedPrompt = (
        remaining: 'joe' | 'jora',
        departed: 'joe' | 'jora'
      ): string => {
        const remName = remaining === 'jora' ? 'Jora' : 'Joe';
        const depName = departed === 'jora' ? 'Jora' : 'Joe';
        return `[WAJIB 100% BAHASA INDONESIA ONLY] Rekanmu ${depName} baru saja berpamitan dan undur diri dari layar untuk beristirahat atas perintah Pak Guru Asari, sehingga sekarang kamu (${remName}) tetap tampil mendampingi Pak Guru Asari dan siswa. JANGAN mengulangi salam perkenalan awal "Assalamualaikum, Halo Utat..." karena kamu sudah tampil sejak tadi! Ucapkan 1 kalimat singkat hangat (misalnya: "Siap Pak Guru Asari, ${depName} sudah istirahat, sekarang ${remName} tetap di sini mendampingi Bapak dan anak-anak!") lalu LANGSUNG DIAM menyimak.`;
      };

      // Partner called the other robot to join side-by-side ('both') -> ONLY newly arrived partner replies funnily!
      // Reuse active WebSocket + unlocked AudioContext via switchActiveCharacter so mic NEVER suspends!
      if (target === 'both' && options?.calledByPartner && options?.leadSpeaker) {
        const arrived = options.leadSpeaker;
        const isFirstAppearance = !greetedRobotsRef.current[arrived];
        greetedRobotsRef.current[arrived] = true;
        speakingRobotRef.current = arrived;
        setSpeakingRobot(arrived);
        if (autoStartVoice) {
          await live.switchActiveCharacter(arrived, {
            castMode: 'both',
            customPrompt: buildPartnerReplyPrompt(
              arrived,
              options.calledByPartner,
              isFirstAppearance
            ),
          });
        }
        return;
      }

      if (target === 'jora') {
        const isFirstAppearance = !greetedRobotsRef.current.jora;
        speakingRobotRef.current = 'jora';
        setSpeakingRobot('jora');
        if (autoStartVoice) {
          if (useOfflineVoiceMode) {
            if (isFirstAppearance) {
              greetedRobotsRef.current.jora = true;
              offlineVoice.speakGreeting('jora');
            }
            live.flashWakeBanner('JORA siap mendampingi (Mode Suara Offline)');
            return;
          }
          const customPrompt = options?.partnerDismissed
            ? buildPartnerDismissedPrompt('jora', options.partnerDismissed)
            : options?.calledByPartner
            ? buildPartnerReplyPrompt('jora', options.calledByPartner, isFirstAppearance)
            : undefined;
          if (!options?.partnerDismissed) {
            greetedRobotsRef.current.jora = true;
          }
          if (options?.partnerDismissed || options?.calledByPartner) {
            await live.switchActiveCharacter('jora', {
              castMode: 'jora',
              customPrompt,
            });
          } else {
            await live.startSession({
              jarvisStandby: true,
              character: 'jora',
              castMode: 'jora',
              allowIntroGreeting: isFirstAppearance,
            });
          }
        }
        return;
      }

      if (target === 'joe') {
        const isFirstAppearance = !greetedRobotsRef.current.joe;
        speakingRobotRef.current = 'joe';
        setSpeakingRobot('joe');
        if (autoStartVoice) {
          if (useOfflineVoiceMode) {
            if (isFirstAppearance) {
              greetedRobotsRef.current.joe = true;
              offlineVoice.speakGreeting('joe');
            }
            live.flashWakeBanner('JOE siap mendampingi (Mode Suara Offline)');
            return;
          }
          const customPrompt = options?.partnerDismissed
            ? buildPartnerDismissedPrompt('joe', options.partnerDismissed)
            : options?.calledByPartner
            ? buildPartnerReplyPrompt('joe', options.calledByPartner, isFirstAppearance)
            : undefined;
          if (!options?.partnerDismissed) {
            greetedRobotsRef.current.joe = true;
          }
          if (options?.partnerDismissed || options?.calledByPartner) {
            await live.switchActiveCharacter('joe', {
              castMode: 'joe',
              customPrompt,
            });
          } else {
            await live.startSession({
              jarvisStandby: true,
              character: 'joe',
              castMode: 'joe',
              allowIntroGreeting: isFirstAppearance,
            });
          }
        }
        return;
      }

      // BOTH summoned together: greet strictly ONLY for robot(s) appearing for the very first time!
      const joeFirstTime = !greetedRobotsRef.current.joe;
      const joraFirstTime = !greetedRobotsRef.current.jora;
      speakingRobotRef.current = !joeFirstTime && joraFirstTime ? 'jora' : 'joe';
      setSpeakingRobot(speakingRobotRef.current);
      if (autoStartVoice) {
        greetedRobotsRef.current.joe = true;
        greetedRobotsRef.current.jora = true;
        if (useOfflineVoiceMode) {
          if (joeFirstTime && joraFirstTime) {
            offlineVoice.speakText(
              'Assalamualaikum, Halo Utat Tiloduduyaka Tandanio, saya JOE!',
              'joe',
              () => {
                if (activeRobotsRef.current !== 'both') return;
                speakingRobotRef.current = 'jora';
                setSpeakingRobot('jora');
                setCuteGestureSignal((n) => n + 1);
                offlineVoice.speakText(
                  'Assalamualaikum, Halo Utat Tiloduduyaka Tandanio, saya JORA! Kami siap mendampingi Pak Guru Asari secara offline!',
                  'jora'
                );
              }
            );
          } else if (joeFirstTime) {
            offlineVoice.speakGreeting('joe');
          } else if (joraFirstTime) {
            offlineVoice.speakGreeting('jora');
          }
          live.flashWakeBanner('JOE & JORA siap mendampingi (Mode Suara Offline)');
          return;
        }
        if (joeFirstTime && joraFirstTime) {
          await live.startSession({
            jarvisStandby: true,
            character: 'joe',
            castMode: 'both',
            customInitialPrompt: `Ucapkan salam perkenalan diri berikut ini SECARA PERSIS, SANGAT SINGKAT, ramah, dan mantap (JANGAN menambahkan kalimat panjang lain) dengan suara pria dewasa Indonesia yang hangat, ramah, dan stabil: "Assalamualaikum, Halo Utat Tiloduduyaka Tandanio, saya JOE!" Setelah mengucapkan itu, LANGSUNG BERHENTI agar Jora bisa memperkenalkan diri dan JANGAN pernah mengulangi salam lagi.`,
            onFirstTurnComplete: () => {
              if (activeRobotsRef.current !== 'both') return;
              speakingRobotRef.current = 'jora';
              setSpeakingRobot('jora');
              setCuteGestureSignal((n) => n + 1);
              void liveActionsRef.current?.switchActiveCharacter('jora', {
                castMode: 'both',
                customPrompt: `Ucapkan salam perkenalan diri berikut ini SECARA PERSIS, SANGAT SINGKAT, ramah, dan ceria (JANGAN menambahkan kalimat panjang lain) dengan suara wanita dewasa Indonesia yang hangat, ceria, dan ramah: "Assalamualaikum, Halo Utat Tiloduduyaka Tandanio, saya JORA!" Setelah mengucapkan itu, LANGSUNG DIAM menyimak dan JANGAN pernah mengulangi salam lagi.`,
              });
            },
          });
        } else if (joeFirstTime) {
          await live.startSession({
            jarvisStandby: true,
            character: 'joe',
            castMode: 'both',
            allowIntroGreeting: true,
          });
        } else if (joraFirstTime) {
          await live.startSession({
            jarvisStandby: true,
            character: 'jora',
            castMode: 'both',
            allowIntroGreeting: true,
          });
        } else {
          // Both already greeted earlier: resume quietly without repeating salam!
          await live.startSession({
            jarvisStandby: true,
            character: 'joe',
            castMode: 'both',
            allowIntroGreeting: false,
          });
        }
      }
    },
    [live, offlineVoice, useOfflineVoiceMode]
  );

  useEffect(() => {
    handleSummonRobotRef.current = handleSummonRobot;
  }, [handleSummonRobot]);

  useEffect(() => {
    return () => {
      if (summonTimerRef.current !== null) {
        window.clearTimeout(summonTimerRef.current);
      }
    };
  }, []);

  const playVoiceStandbyChime = useCallback(() => {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const notes = [659.25, 987.77];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = freq;
        const t0 = ctx.currentTime + idx * 0.1;
        gain.gain.setValueAtTime(0.001, t0);
        gain.gain.exponentialRampToValueAtTime(0.11, t0 + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.28);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t0);
        osc.stop(t0 + 0.3);
      });
      window.setTimeout(() => void ctx.close().catch(() => {}), 900);
    } catch {
      // ignore audio feedback error
    }
  }, []);

  const handleUnlockWakeMic = useCallback(async () => {
    if (!voiceStandbyAudioUnlockedRef.current) {
      voiceStandbyAudioUnlockedRef.current = true;
      playVoiceStandbyChime();
    }
    try {
      if (navigator.mediaDevices?.getUserMedia) {
        const probeStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        probeStream.getTracks().forEach((track) => track.stop());
      }
      setWakeRetryNonce((n) => n + 1);
    } catch {
      // Keep listening gracefully if microphone permission is denied or deferred
    }
  }, [playVoiceStandbyChime]);

  // Silent Pre-Summon Voice Wake Listener: when app opens with NO robot visible,
  // listens in background across top 5 Indonesian speech hypotheses so JOE, JORA, or BOTH respond instantly!
  useEffect(() => {
    if (isRemoteView || isLive || isConnecting || activeRobots !== 'none') {
      return;
    }

    type LocalSpeechRec = {
      lang: string;
      continuous: boolean;
      interimResults: boolean;
      maxAlternatives: number;
      onstart: (() => void) | null;
      onresult:
        | ((event: {
            resultIndex: number;
            results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }>;
          }) => void)
        | null;
      onerror: ((event: { error?: string }) => void) | null;
      onend: (() => void) | null;
      start: () => void;
      abort: () => void;
    };

    const SpeechRecCtor =
      (
        window as unknown as {
          SpeechRecognition?: new () => LocalSpeechRec;
          webkitSpeechRecognition?: new () => LocalSpeechRec;
        }
      ).SpeechRecognition ||
      (
        window as unknown as {
          webkitSpeechRecognition?: new () => LocalSpeechRec;
        }
      ).webkitSpeechRecognition;

    if (!SpeechRecCtor) {
      return;
    }

    let cancelled = false;
    let rec: LocalSpeechRec | null = null;
    let restartTimer: number | null = null;
    let pendingSummonTimer: number | null = null;
    let pendingTarget: 'joe' | 'jora' | null = null;
    let waitingForGesture = false;
    let consecutiveErrors = 0;

    // Collapse arbitrarily stretched letters ("JOORAA" -> "jora", "JORAAA" -> "jora",
    // "JOO RAAA" -> "jo ra", "JOOO" -> "jo") so elongated calls ALWAYS match accurately!
    const normalizeStretchedWake = (text: string): string =>
      text
        .toLowerCase()
        .replace(/([a-z])\1+/g, '$1')
        .replace(/['’`-]+/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();

    // Handles "Joe dan Jora", "Joe & Jora", "Joe, Jora", "Joe Jora", "Jora dan Joe", "Panggil keduanya", etc.
    // Evaluated ONLY on a single coherent transcript (never by mixing competing alternatives of the same word!)
    const BOTH_WAKE_RE =
      /\b((?:jo(?:e|w|y|h)?|djo(?:e)?|jho(?:e)?|zoe|gio)\s*(?:dan|sama|dengan|&|,|\+)\s*(?:jo\s*rah?|joe\s*rah?|ju\s*rah?|juara|jora[hnkg]?|joro[hn]?|jola[hn]?|jura[hn]?|yora|zora|djora|jhora|giora)|(?:jo\s*rah?|joe\s*rah?|ju\s*rah?|juara|jora[hnkg]?|joro[hn]?|jola[hn]?|jura[hn]?|yora|zora|djora|jhora|giora)\s*(?:dan|sama|dengan|&|,|\+)\s*(?:jo(?:e|w|y|h)?|djo(?:e)?|jho(?:e)?|zoe|gio)|(?:jo(?:e|w|y|h)?|djo(?:e)?|jho(?:e)?)\s+(?:jora[hnkg]?|juara|jura|zora|yora|djora)|(?:jora[hnkg]?|juara|jura)\s+(?:jo(?:e|w|y|h)?|djo(?:e)?|jho(?:e)?)|(?:panggil|tampilkan|munculkan|hai|halo|keluar)\s+(?:keduanya|dua\s*duanya|berdua)|keduanya|dua\s*duanya)\b/i;

    // Accurate Indonesian phonetic coverage for JORA without colliding with "Jo"/"Joe" or common Indonesian words!
    const JORA_WAKE_RE =
      /\b(?:jo\s*rah?|joe\s*rah?|jow\s*rah?|ju\s*rah?|jo\s*lah?|djo\s*rah?|jho\s*rah?|jor\s*ah?|jora[hnkg]?|jora[ei]|juarah?|jura[hn]?|juroh?|joro[hn]?|jola[hn]?|joera|jowra|jiora|giora|djora|jhora|yora[hn]?|zora[hn]?)\b/i;
    const JORA_STRICT_ALT_RE =
      /\b(?:jo\s*rah?|joe\s*rah?|jora[hnkg]?|juarah?|djora|jhora|giora|joera|jowra|jiora)\b/i;
    const JORA_STRIP_RE = new RegExp(JORA_WAKE_RE.source, 'gi');

    // Only veto JOE when "jo" is immediately followed by a split "-ra/-la/-ro" second syllable (e.g. "jo ra")
    const SPLIT_JO_RA_VETO_RE = /\b(?:jo|joe|jow|djo|jho)\s+(?:rah?|lah?|roh?)\b/i;

    // Clear Indonesian phonetic coverage for JOE on stretched-normalized text
    const JOE_EXACT_RE =
      /\b(?:joe|jow|joh|djoe|djo|jhoe|jho|zoe|haijoe|heijoe|halojoe|haijo|heijo|halojo)\b(?!\s*(?:rah?|lah?|roh?)\b)/i;
    const JOE_WITH_GREETING_RE =
      /\b(?:hai|hay|hei|hi|hey|halo|helo|panggil|panggilkan|tampilkan|munculkan|keluar|bang|mas|robot)\s+(?:jo|joe|jow|joh|djo|jho|yo|gio|zo|ju|ijo)\b(?!\s*(?:rah?|lah?|roh?)\b)|\bjo\b(?!\s*(?:rah?|lah?|roh?)\b)/i;
    // Bare trailing "jo" at the very end of an interim utterance could still become "jo...ra"
    const BARE_TRAILING_JO_RE = /\bjo$/i;

    const clearPendingSummon = () => {
      if (pendingSummonTimer !== null) {
        window.clearTimeout(pendingSummonTimer);
        pendingSummonTimer = null;
      }
      pendingTarget = null;
    };

    const cleanupRec = () => {
      clearPendingSummon();
      if (restartTimer !== null) {
        window.clearTimeout(restartTimer);
        restartTimer = null;
      }
      if (rec) {
        try {
          rec.onstart = null;
          rec.onresult = null;
          rec.onerror = null;
          rec.onend = null;
          rec.abort();
        } catch {
          // ignore
        }
        rec = null;
      }
    };

    const commitSummon = (target: 'joe' | 'jora' | 'both') => {
      if (cancelled || activeRobotsRef.current !== 'none') return;
      cancelled = true;
      cleanupRec();
      void handleSummonRobotRef.current?.(target, true);
    };

    const startWakeListener = () => {
      if (cancelled || activeRobotsRef.current !== 'none') return;
      cleanupRec();
      try {
        const instance = new SpeechRecCtor();
        instance.lang = 'id-ID';
        instance.continuous = true;
        instance.interimResults = true;
        instance.maxAlternatives = 4;

        instance.onstart = () => {
          if (cancelled) return;
          consecutiveErrors = 0;
          waitingForGesture = false;
        };

        instance.onresult = (event) => {
          if (cancelled || activeRobotsRef.current !== 'none') return;
          let primaryHeard = '';
          let latestIsFinal = false;
          const secondaryAlts: string[] = [];
          // Look back 2 chunks so split "Joe" + "dan" + "Jora" or "Jo" + "ra" are evaluated together
          const startIdx = Math.max(0, event.resultIndex - 2);
          for (let i = startIdx; i < event.results.length; i++) {
            const res = event.results[i];
            if (!res) continue;
            if (i === event.results.length - 1 && res.isFinal) {
              latestIsFinal = true;
            }
            if (res[0]?.transcript) {
              primaryHeard += ` ${res[0].transcript}`;
            }
            // Only collect top-2 secondary hypotheses from the latest chunk to avoid noisy alt[3..4] hijacks
            if (i === event.results.length - 1) {
              for (let a = 1; a < Math.min(res.length, 3); a++) {
                const alt = res[a];
                if (alt?.transcript) {
                  const normAlt = normalizeStretchedWake(alt.transcript);
                  if (normAlt) secondaryAlts.push(normAlt);
                }
              }
            }
          }

          const primaryNorm = normalizeStretchedWake(primaryHeard);
          if (!primaryNorm && secondaryAlts.length === 0) return;

          // 1. BOTH has highest priority, ONLY when a single coherent transcript names BOTH robots
          const hasExplicitBoth =
            BOTH_WAKE_RE.test(primaryNorm) ||
            secondaryAlts.some((alt) => BOTH_WAKE_RE.test(alt));

          const primaryHasJora = JORA_WAKE_RE.test(primaryNorm);
          const primaryWithoutJora = primaryHasJora
            ? primaryNorm.replace(JORA_STRIP_RE, ' ').replace(/\s+/g, ' ').trim()
            : primaryNorm;
          const primaryHasSeparateJoe =
            JOE_EXACT_RE.test(primaryWithoutJora) || JOE_WITH_GREETING_RE.test(primaryWithoutJora);

          if (hasExplicitBoth || (primaryHasJora && primaryHasSeparateJoe)) {
            commitSummon('both');
            return;
          }

          // 2. Primary hypothesis explicitly says JORA (e.g. "Halo Jora", "Jora", "Jooraa") -> summon JORA fast!
          if (primaryHasJora) {
            clearPendingSummon();
            pendingTarget = 'jora';
            pendingSummonTimer = window.setTimeout(
              () => {
                commitSummon('jora');
              },
              latestIsFinal ? 160 : 250
            );
            return;
          }

          // 3. Primary hypothesis explicitly says JOE / JO (e.g. "Jo", "Halo Jo", "Joe", "Panggil Jo")!
          // NEVER allow a noisy secondary alternative to hijack a clear JOE primary transcript!
          const primaryHasSplitJoRa = SPLIT_JO_RA_VETO_RE.test(primaryNorm);
          const primaryHasJoe =
            !primaryHasSplitJoRa &&
            (JOE_EXACT_RE.test(primaryNorm) || JOE_WITH_GREETING_RE.test(primaryNorm));

          if (primaryHasJoe) {
            const isBareTrailingJo = BARE_TRAILING_JO_RE.test(primaryNorm);
            const hasExactJoeWord = JOE_EXACT_RE.test(primaryNorm);
            // If user said "Joe" explicitly OR "Jo <another word>" (not ending in bare "jo"), summon JOE rapidly!
            // If still interim bare "...jo", wait only 420ms so an elongated "Jo...ra" can arrive if intended.
            const delayMs = hasExactJoeWord || !isBareTrailingJo
              ? latestIsFinal ? 150 : 240
              : latestIsFinal ? 240 : 420;
            clearPendingSummon();
            pendingTarget = 'joe';
            pendingSummonTimer = window.setTimeout(() => {
              commitSummon('joe');
            }, delayMs);
            return;
          }

          // 4. Fallback to top-2 secondary hypotheses ONLY when primaryNorm matched neither JOE nor JORA
          const altHasStrictJora = secondaryAlts.some((alt) => JORA_STRICT_ALT_RE.test(alt));
          if (altHasStrictJora) {
            clearPendingSummon();
            pendingTarget = 'jora';
            pendingSummonTimer = window.setTimeout(
              () => {
                commitSummon('jora');
              },
              latestIsFinal ? 200 : 300
            );
            return;
          }

          const altHasJoe = secondaryAlts.some(
            (alt) => !SPLIT_JO_RA_VETO_RE.test(alt) && (JOE_EXACT_RE.test(alt) || JOE_WITH_GREETING_RE.test(alt))
          );
          if (altHasJoe && pendingTarget !== 'jora') {
            clearPendingSummon();
            pendingTarget = 'joe';
            pendingSummonTimer = window.setTimeout(
              () => {
                commitSummon('joe');
              },
              latestIsFinal ? 260 : 460
            );
          } else if (latestIsFinal && pendingTarget === 'joe') {
            clearPendingSummon();
          }
        };

        instance.onerror = (ev) => {
          const code = String(ev?.error || '');
          if (code === 'not-allowed' || code === 'service-not-allowed') {
            waitingForGesture = true;
            return;
          }
          if (code === 'audio-capture' || code === 'network' || code === 'aborted') {
            consecutiveErrors += 1;
            if (consecutiveErrors >= 4) {
              waitingForGesture = true;
            }
          }
        };

        instance.onend = () => {
          if (!cancelled && !waitingForGesture && activeRobotsRef.current === 'none') {
            const delayMs = consecutiveErrors > 0 ? Math.min(2500, 500 * consecutiveErrors) : 280;
            restartTimer = window.setTimeout(startWakeListener, delayMs);
          }
        };

        rec = instance;
        instance.start();
      } catch {
        waitingForGesture = true;
      }
    };

    const handleScreenTapActivateAudio = (ev: Event) => {
      if (cancelled || activeRobotsRef.current !== 'none') return;
      const targetEl = ev.target as HTMLElement | null;
      if (targetEl?.closest('button, a, input, select, textarea, [role="dialog"]')) {
        return;
      }
      if (!voiceStandbyAudioUnlockedRef.current || waitingForGesture || !rec) {
        if (!voiceStandbyAudioUnlockedRef.current) {
          voiceStandbyAudioUnlockedRef.current = true;
          playVoiceStandbyChime();
        }
        waitingForGesture = false;
        consecutiveErrors = 0;
        if (navigator.mediaDevices?.getUserMedia) {
          void navigator.mediaDevices
            .getUserMedia({ audio: true })
            .then((probeStream) => {
              probeStream.getTracks().forEach((track) => track.stop());
              if (!cancelled && activeRobotsRef.current === 'none') {
                startWakeListener();
              }
            })
            .catch(() => {
              if (!cancelled && activeRobotsRef.current === 'none') {
                startWakeListener();
              }
            });
        } else {
          startWakeListener();
        }
      }
    };

    startWakeListener();
    window.addEventListener('pointerdown', handleScreenTapActivateAudio, { passive: true });
    window.addEventListener('keydown', handleScreenTapActivateAudio, { passive: true });

    return () => {
      cancelled = true;
      window.removeEventListener('pointerdown', handleScreenTapActivateAudio);
      window.removeEventListener('keydown', handleScreenTapActivateAudio);
      cleanupRec();
    };
  }, [activeRobots, isConnecting, isLive, isRemoteView, playVoiceStandbyChime, wakeRetryNonce]);

  // Activate active assistant robot(s) with brief salam & self-introduction
  const handleActivateJoeJarvis = async () => {
    const target: RobotCastMode =
      activeRobotsRef.current === 'none' ? 'joe' : activeRobotsRef.current;
    await handleSummonRobot(target, true);
  };

  // Switch between JOE Penyampai Materi vs Asisten Slide (Pak Guru Asari explains)
  const handleChangeSlideRole = (nextRole: SlideTeachingRole) => {
    slideRoleRef.current = nextRole;
    setSlideRole(nextRole);
    live.syncJarvisContext(
      rosters,
      isAttendanceOpen && activeAttendanceRoster ? activeAttendanceRoster.className : null,
      undefined,
      nextRole
    );
    live.flashWakeBanner(
      nextRole === 'slide_assistant'
        ? 'Mode Asisten Slide · Pak Guru Asari yang menjelaskan'
        : 'Mode Penyampai Materi · JOE siap menjelaskan slide'
    );
  };

  // Open slide display for Pak Guru Asari (JOE only displays material & stays standby, never lectures)
  const handleStartPresentation = async () => {
    if (taskMode === 'ice_breaking') {
      setIsSlideOpen(false);
      setIsAttendanceOpen(false);
      const game = activeGame ?? ICE_BREAKING_GAMES[1];
      setActiveGame(game);
      await live.startIceBreakingLive(game);
      return;
    }

    setIsAttendanceOpen(false);
    setIsSlideOpen(true);
    if (!isLive) {
      const charToUse: 'joe' | 'jora' =
        activeRobotsRef.current === 'jora' ? 'jora' : speakingRobotRef.current;
      if (useOfflineVoiceMode) {
        const currentSlide = slides[activeSlideIndex] ?? slides[0];
        if (currentSlide) {
          offlineVoice.speakSlide(activeChapter, currentSlide, charToUse, handleHighlightPoint);
        }
        return;
      }
      await live.startSession({
        jarvisStandby: true,
        character: charToUse,
        castMode: activeRobotsRef.current,
      });
    }
  };

  // Quick Task Switcher on Bottom Dock
  const handleQuickTaskSelect = (mode: RobotTaskMode) => {
    setTaskMode(mode);

    if (mode === 'ice_breaking') {
      setIsSlideOpen(false);
      setIsAttendanceOpen(false);
      setHighlightedPointIndex(null);
      setIsIceBreakingOpen(true);
      return;
    }

    const targetSlideIdx = getInitialSlideForTask(mode);
    setActiveSlideIndex(targetSlideIdx);
    setIsAttendanceOpen(false);
    setIsSlideOpen(true);
  };

  // Manual slide selection from SlideBoard (Pak Guru Asari teaches; robot stays quiet standby)
  const handleSelectSlide = (index: number) => {
    setActiveSlideIndex(index);
  };

  // Dashboard: Select chapter without starting live immediately
  const handleSelectChapterOnly = (chapter: ChapterData, chosenTask: RobotTaskMode) => {
    setActiveChapter(chapter);
    setTaskMode(chosenTask);
    if (chosenTask === 'ice_breaking') {
      setIsSlideOpen(false);
    } else {
      setActiveSlideIndex(getInitialSlideForTask(chosenTask));
      setIsAttendanceOpen(false);
      setIsSlideOpen(true);
    }
  };

  // Dashboard: Select chapter & display slide (robot stays in quiet assistant standby)
  const handleStartLiveWithChapter = async (
    chapter: ChapterData,
    chosenTask: RobotTaskMode
  ) => {
    setActiveChapter(chapter);
    setTaskMode(chosenTask);

    if (chosenTask === 'ice_breaking') {
      setIsSlideOpen(false);
      setIsAttendanceOpen(false);
      setIsIceBreakingOpen(true);
      return;
    }

    const slideIdx = getInitialSlideForTask(chosenTask);
    setActiveSlideIndex(slideIdx);
    setIsAttendanceOpen(false);
    setIsSlideOpen(true);

    if (!isLive) {
      const charToUse: 'joe' | 'jora' =
        activeRobotsRef.current === 'jora' ? 'jora' : speakingRobotRef.current;
      await live.startSession({
        chapter,
        taskMode: chosenTask,
        slideIndex: slideIdx,
        jarvisStandby: true,
        character: charToUse,
        castMode: activeRobotsRef.current,
      });
    }
  };

  // Launch chosen Ice Breaking game (auto-closes slide, auto-starts camera if needed)
  const handlePlayIceBreaking = async (game: IceBreakingGame) => {
    setTaskMode('ice_breaking');
    setActiveGame(game);
    setIsSlideOpen(false);
    setIsAttendanceOpen(false);
    setHighlightedPointIndex(null);
    await live.startIceBreakingLive(game);
  };

  // Authoritative Classroom State synced in real-time to Teacher's Smartphone Remote (PID <-> HP)
  const remoteHostState = useMemo<ClassroomRemoteState>(() => {
    const enabledTracks = getEnabledMusicTracks(musicSettings, customMusicTracks);
    return {
      chapterId: activeChapter.id,
      grade: activeChapter.grade,
      chapterNumber: activeChapter.chapterNumber,
      chapterTitle: activeChapter.title,
      taskMode,
      activeSlideIndex,
      totalSlides: slides.length,
      activeSlideTitle: slides[activeSlideIndex]?.shortTitle ?? 'Pengantar',
      isSlideOpen,
      isSummaryOpen,
      isLkpdOpen,
      isDebateMiniOpen,
      isRoleplayTheaterOpen,
      isIceBreakingOpen,
      isInspirationGalleryOpen,
      isCharacterPointsOpen,
      isLive,
      isConnecting,
      isTeachingStandby: live.isTeachingStandby,
      isDay,
      activeRobots,
      robotCostume,
      isMusicPlaying: isOpeningMusicPlaying,
      activeMusicTrack,
      musicTracks: enabledTracks.map((t) => ({ id: t.id, label: t.shortLabel })),
      activeAttendanceClass:
        isAttendanceOpen && activeAttendanceRoster ? activeAttendanceRoster.className : null,
      classNames: rosters.map((r) => r.className),
      pickedStudentName: pickedStudent?.studentName ?? null,
      pickedStudentPurpose: pickedStudent?.purpose ?? null,
      robotState: live.robotState,
      statusMessage: live.statusMessage,
      isMuted: live.isMuted,
      isCameraOn: live.isCameraOn,
      autoSync,
      autoSlidePaused: live.autoSlidePaused,
      activeGameId: activeGame?.id ?? null,
    };
  }, [
    activeAttendanceRoster,
    activeChapter.chapterNumber,
    activeChapter.grade,
    activeChapter.id,
    activeChapter.title,
    activeGame?.id,
    activeMusicTrack,
    activeRobots,
    activeSlideIndex,
    autoSync,
    customMusicTracks,
    isAttendanceOpen,
    isCharacterPointsOpen,
    isConnecting,
    isDay,
    isDebateMiniOpen,
    isIceBreakingOpen,
    isInspirationGalleryOpen,
    isLive,
    isLkpdOpen,
    isOpeningMusicPlaying,
    isRoleplayTheaterOpen,
    isSlideOpen,
    isSummaryOpen,
    live.autoSlidePaused,
    live.isCameraOn,
    live.isMuted,
    live.isTeachingStandby,
    live.robotState,
    live.statusMessage,
    musicSettings,
    pickedStudent?.purpose,
    pickedStudent?.studentName,
    robotCostume,
    rosters,
    slides,
    taskMode,
  ]);

  // Execute commands sent wirelessly from Teacher's Smartphone to Papan Interaktif Digital (PID)
  const handleRemoteCommand = useCallback(
    (action: RemoteCommandAction, payload: unknown) => {
      const data = (payload && typeof payload === 'object' ? payload : {}) as Record<
        string,
        unknown
      >;
      const botName = speakingRobotRef.current === 'jora' ? 'Jora' : 'Joe';
      const activeRosterNow =
        rostersRef.current.find((r) => r.id === activeAttendanceClassIdRef.current) ??
        rostersRef.current[0];
      const activeClsName = activeRosterNow?.className ?? '7A';

      const closeStageOverlays = () => {
        setIsSlideOpen(false);
        setIsSummaryOpen(false);
        setIsLkpdOpen(false);
        setIsDebateMiniOpen(false);
        setIsRoleplayTheaterOpen(false);
        setIsIceBreakingOpen(false);
        setIsInspirationGalleryOpen(false);
        setIsCharacterPointsOpen(false);
        setIsAttendanceOpen(false);
        setIsQuickMusicPickerOpen(false);
        setPickedStudent(null);
      };

      switch (action) {
        case 'start_presentation':
          void handleStartPresentation();
          break;
        case 'stop_session':
          live.stopSession();
          break;
        case 'toggle_mute':
          if (isLive) live.toggleMute();
          break;
        case 'toggle_camera':
          void live.toggleCamera();
          break;
        case 'toggle_slide_board':
          setIsAttendanceOpen(false);
          setIsSlideOpen((v) => !v);
          break;
        case 'toggle_auto_sync':
          setAutoSync((v) => !v);
          break;
        case 'next_slide':
          if (activeSlideIndex < slides.length - 1) {
            handleSelectSlide(activeSlideIndex + 1);
          }
          break;
        case 'prev_slide':
          if (activeSlideIndex > 0) {
            handleSelectSlide(activeSlideIndex - 1);
          }
          break;
        case 'select_slide': {
          const idx = Number(data.index);
          if (!Number.isNaN(idx) && idx >= 0 && idx < slides.length) {
            setIsAttendanceOpen(false);
            setIsSlideOpen(true);
            handleSelectSlide(idx);
          }
          break;
        }
        case 'narrate_slide':
          setIsAttendanceOpen(false);
          setIsSlideOpen(true);
          live.narrateSlideLive(activeSlideIndex, Boolean(data.isRepeat));
          break;
        case 'resume_auto_slide':
          live.resumeAutoSlide();
          break;
        case 'select_task': {
          const mode = String(data.taskMode) as RobotTaskMode;
          if (mode in ROBOT_TASK_LABELS) {
            handleQuickTaskSelect(mode);
          }
          break;
        }
        case 'select_chapter': {
          const chapId = String(data.chapterId || '');
          const chosenTask = String(data.taskMode || 'materi_lengkap') as RobotTaskMode;
          const found = CURRICULUM_CHAPTERS.find((c) => c.id === chapId);
          if (found) {
            if (data.startLive) {
              void handleStartLiveWithChapter(found, chosenTask);
            } else {
              handleSelectChapterOnly(found, chosenTask);
            }
          }
          break;
        }
        case 'play_ice_breaking': {
          const gameId = String(data.gameId || '');
          const foundGame = ICE_BREAKING_GAMES.find((g) => g.id === gameId);
          if (foundGame) {
            void handlePlayIceBreaking(foundGame);
          }
          break;
        }
        case 'trigger_cute_gesture':
          setCuteGestureSignal((n) => n + 1);
          break;
        case 'summon_robot': {
          const rawTarget = String(data.target || 'both');
          const target: RobotCastMode =
            rawTarget === 'joe' || rawTarget === 'jora' || rawTarget === 'both' || rawTarget === 'none'
              ? rawTarget
              : 'both';
          void handleSummonRobot(target, target !== 'none');
          break;
        }
        case 'toggle_costume':
          setRobotCostume((prev) => (prev === 'adat_buol' ? 'modern' : 'adat_buol'));
          setCuteGestureSignal((n) => n + 1);
          break;
        case 'robot_pose': {
          const pose = String(data.pose || 'face_front');
          if (pose === 'face_back') {
            setRobotFacingBack({ joe: true, jora: true });
            live.flashWakeBanner('Remote HP · Robot menghadap belakang');
          } else if (pose === 'face_front') {
            setRobotFacingBack({ joe: false, jora: false });
            live.flashWakeBanner('Remote HP · Robot menghadap depan');
          } else if (pose === 'swap_positions') {
            const nextSwap = !isRobotPositionsSwappedRef.current;
            isRobotPositionsSwappedRef.current = nextSwap;
            setIsRobotPositionsSwapped(nextSwap);
            live.flashWakeBanner('Remote HP · JOE & JORA bertukar posisi');
          } else {
            isRobotPositionsSwappedRef.current = false;
            setIsRobotPositionsSwapped(false);
            setRobotFacingBack({ joe: false, jora: false });
            live.flashWakeBanner('Remote HP · Posisi robot kembali semula');
          }
          break;
        }
        case 'toggle_standby':
          if (!isLive) {
            void handleSummonRobot(activeRobotsRef.current === 'none' ? 'both' : activeRobotsRef.current, true);
          } else if (live.isTeachingStandby) {
            live.wakeFromTeachingStandby('Remote HP · JOE & JORA bangun & siap menerima perintah');
          } else {
            live.enterTeachingStandby();
          }
          break;
        case 'toggle_theme':
          toggleThemeMode();
          break;
        case 'control_music': {
          const turnOn = typeof data.enabled === 'boolean' ? data.enabled : true;
          const audio = openingAudioRef.current;
          if (turnOn) {
            const customNow = customMusicTracksRef.current;
            const requestedTrack = resolveMusicTrackId(
              typeof data.track === 'string' ? data.track : undefined,
              customNow
            );
            const settingsNow = musicSettingsRef.current;
            const enabledNow = getEnabledMusicTracks(settingsNow, customNow);
            const chosenId: MusicTrackId =
              requestedTrack ??
              (settingsNow.trackEnabled[settingsNow.defaultTrack] !== false
                ? settingsNow.defaultTrack
                : enabledNow[0]?.id ?? 'instrumen');
            const chosenTrack = getMusicTrackById(chosenId, customNow);
            setIsQuickMusicPickerOpen(false);
            setActiveMusicTrack(chosenId);
            activeMusicTrackRef.current = chosenId;
            setIsOpeningMusicEnabled(true);
            setForceOpeningMusicDuringLive(true);
            setNeedsOpeningMusicUnlock(false);
            if (activeRobotsRef.current === 'none') {
              void handleSummonRobot('both', false);
            }
            if (audio) {
              if (audio.src !== chosenTrack.src && !audio.src.endsWith(chosenTrack.src)) {
                audio.pause();
                audio.src = chosenTrack.src;
                audio.currentTime = 0;
                audio.load();
              }
              audio.loop = settingsNow.loop;
              void audio.play().catch(() => {});
            }
            live.flashWakeBanner(`Remote HP · Memutar ${chosenTrack.shortLabel}`);
          } else {
            setIsQuickMusicPickerOpen(false);
            setIsOpeningMusicEnabled(false);
            setForceOpeningMusicDuringLive(false);
            audio?.pause();
            setNeedsOpeningMusicUnlock(false);
            live.flashWakeBanner('Remote HP · Musik dimatikan');
          }
          break;
        }
        case 'open_panel': {
          const panel = String(data.panel || 'close_all');
          if (panel === 'close_all') {
            closeStageOverlays();
            live.flashWakeBanner('Remote HP · Semua papan ditutup');
            break;
          }
          if (panel === 'slide') {
            setIsAttendanceOpen(false);
            setIsSlideOpen((v) => !v);
          } else if (panel === 'rangkuman') {
            setIsSummaryOpen((v) => !v);
          } else if (panel === 'lkpd') {
            setIsLkpdOpen((v) => !v);
          } else if (panel === 'debat') {
            setIsSlideOpen(false);
            setIsAttendanceOpen(false);
            if (activeRobotsRef.current !== 'both') {
              void handleSummonRobot('both', false);
            }
            setIsDebateMiniOpen((v) => !v);
          } else if (panel === 'sandiwara') {
            setIsSlideOpen(false);
            setIsAttendanceOpen(false);
            if (activeRobotsRef.current !== 'both') {
              void handleSummonRobot('both', false);
            }
            setIsRoleplayTheaterOpen((v) => !v);
          } else if (panel === 'ice_breaking') {
            setIsIceBreakingOpen((v) => !v);
          } else if (panel === 'inspirasi') {
            setIsInspirationGalleryOpen((v) => !v);
          } else if (panel === 'karakter') {
            setIsCharacterPointsOpen((v) => !v);
          }
          break;
        }
        case 'start_attendance': {
          const targetCls = String(data.className || activeClsName).trim();
          const matchedRoster =
            findClassByQuery(rostersRef.current, targetCls) ?? activeRosterNow;
          if (matchedRoster) {
            setActiveAttendanceClassId(matchedRoster.id);
            activeAttendanceClassIdRef.current = matchedRoster.id;
            setIsSlideOpen(false);
            setIsAttendanceOpen(true);
            if (isLive) {
              void live.sendJarvisCommand(
                `Hai ${botName}, bantu saya mulai presensi kelas ${matchedRoster.className} sekarang.`
              );
            } else {
              void handleSummonRobot(
                activeRobotsRef.current === 'none' ? 'joe' : activeRobotsRef.current,
                true
              );
            }
            live.flashWakeBanner(`Remote HP · Presensi Kelas ${matchedRoster.className}`);
          }
          break;
        }
        case 'close_attendance':
          setIsAttendanceOpen(false);
          live.flashWakeBanner('Remote HP · Papan presensi ditutup');
          break;
        case 'pick_prayer_leader': {
          const targetCls = String(data.className || activeClsName).trim();
          if (isLive) {
            void live.sendJarvisCommand(
              `Hai ${botName}, pilih satu siswa dari kelas ${targetCls} untuk memimpin doa saat ini lalu panggil maju ke depan kelas.`
            );
          } else {
            void handleSummonRobot(
              activeRobotsRef.current === 'none' ? 'joe' : activeRobotsRef.current,
              true
            );
          }
          live.flashWakeBanner(`Remote HP · Memilih Pemimpin Doa (${targetCls})`);
          break;
        }
        case 'pick_random_quiz_student': {
          const targetCls = String(data.className || activeClsName).trim();
          if (isLive) {
            void live.sendJarvisCommand(
              `Hai ${botName}, pilih satu siswa acak dari kelas ${targetCls} untuk maju ke depan kelas menjawab pertanyaan materi.`
            );
          } else {
            void handleSummonRobot(
              activeRobotsRef.current === 'none' ? 'joe' : activeRobotsRef.current,
              true
            );
          }
          live.flashWakeBanner(`Remote HP · Memilih Siswa Acak (${targetCls})`);
          break;
        }
        case 'send_robot_command': {
          const rawText = String(data.text || '').trim().slice(0, 320);
          if (!rawText) break;
          if (isLive) {
            void live.sendJarvisCommand(`Hai ${botName}, ${rawText}`);
          } else {
            const targetCast = activeRobotsRef.current === 'none' ? 'joe' : activeRobotsRef.current;
            void handleSummonRobot(targetCast, true).then(() => {
              window.setTimeout(() => {
                void liveActionsRef.current?.sendJarvisCommand(`Hai ${botName}, ${rawText}`);
              }, 900);
            });
          }
          live.flashWakeBanner(`Remote HP · "${rawText}"`);
          break;
        }
      }
    },
    [activeSlideIndex, handleSummonRobot, isLive, live, slides.length, toggleThemeMode]
  );

  const { connectedRemotes, wsConnected: remoteWsConnected } = useRemoteHostBridge({
    roomCode: isRemoteView ? '' : hostRoomCode,
    state: remoteHostState,
    onCommand: handleRemoteCommand,
  });

  // Render Smartphone Teacher Remote Controller when opened on HP Guru (?mode=remote)
  if (isRemoteView) {
    return (
      <Suspense
        fallback={
          <div className="min-h-screen w-full bg-slate-950 text-white flex flex-col items-center justify-center gap-3 p-6">
            <Loader2 className="w-8 h-8 text-sky-400 animate-spin" />
            <div className="text-sm font-bold text-slate-200">Memuat Remote HP Guru...</div>
          </div>
        }
      >
        <TeacherRemoteView
          initialRoomCode={initialForceRemote && !remoteTargetRoom ? '' : remoteTargetRoom || hostRoomCode}
          onExitRemoteMode={() => {
            if (initialForceRemote && onReturnToGateway) {
              onReturnToGateway();
              return;
            }
            setIsRemoteView(false);
            try {
              const cleanUrl = `${window.location.origin}${window.location.pathname}`;
              window.history.replaceState({}, '', cleanUrl);
            } catch {
              // ignore history API errors
            }
          }}
        />
      </Suspense>
    );
  }

  const isRightPanelOpen =
    isSlideOpen ||
    isAttendanceOpen ||
    isDebateMiniOpen ||
    isRoleplayTheaterOpen ||
    isQuickMusicPickerOpen ||
    Boolean(stageCeremonyRecipient);
  const activeAssistant: 'joe' | 'jora' =
    activeRobots === 'jora'
      ? 'jora'
      : activeRobots === 'joe' || activeRobots === 'none'
      ? 'joe'
      : panelRobotOverride ?? speakingRobot;
  const assistantUpper: 'JOE' | 'JORA' = activeAssistant === 'jora' ? 'JORA' : 'JOE';
  const assistantShort = activeAssistant === 'jora' ? 'Jora' : 'Joe';
  // Adapt panel side to the active robot's current left/right position (even after swapping places!)
  const isSoloOnRight =
    (activeRobots === 'jora' && !isRobotPositionsSwapped) ||
    (activeRobots === 'joe' && isRobotPositionsSwapped);
  const panelSide: 'left' | 'right' | 'center' =
    activeRobots === 'both'
      ? 'center'
      : isSoloOnRight
      ? 'left'
      : 'right';
  const faseDHudPosition: 'left' | 'right' | 'center' =
    activeRobots === 'both' || activeRobots === 'none'
      ? 'center'
      : isSoloOnRight
      ? 'left'
      : 'right';
  const activeClassName = activeAttendanceRoster?.className ?? '7A';

  return (
    <div
      className={`relative w-screen h-screen overflow-hidden flex flex-col transition-colors duration-300 ${
        isDay ? 'bg-sky-50 text-slate-900' : 'bg-slate-950 text-slate-100'
      }`}
    >
      {/* ==================== TOP HEADER BAR (Hidden on startup until commanded by Pak Guru Asari) ==================== */}
      {isTopMenuVisible && (
        <header
          className={`relative z-30 h-15 px-3 lg:px-5 border-b flex items-center justify-between gap-3 shrink-0 transition-colors ${
            isDay
              ? 'bg-white/95 border-slate-200 text-slate-900'
              : 'bg-slate-950/92 border-slate-800/90 text-slate-100'
          }`}
        >
        {/* Left: Attached Chibi Logo + Brand Title & Active Context */}
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg overflow-hidden border border-amber-400/70 bg-white p-0.5 shrink-0 shadow-sm">
            <img
              src="/assets/aistudio/Chibi_Indonesian_Traditional_Couple_ae984812.png"
              alt="JOE & JORA"
              className="w-full h-full object-contain"
            />
          </div>
          <span
            className={`text-sm sm:text-base font-extrabold tracking-tight whitespace-nowrap shrink-0 ${
              isDay ? 'text-slate-900' : 'text-white'
            }`}
          >
            {activeRobots === 'both' ? (
              <>
                JOE <span className="text-pink-500">&amp;</span>{' '}
                <span className={isDay ? 'text-pink-600' : 'text-pink-300'}>JORA</span>
              </>
            ) : activeRobots === 'jora' ? (
              <span className={isDay ? 'text-pink-600' : 'text-pink-300'}>JORA</span>
            ) : (
              'JOE'
            )}{' '}
            <span className={activeRobots === 'jora' ? 'text-pink-400' : 'text-sky-500'}>·</span>{' '}
            {adminSettings.teacherName}
          </span>
          <span className="hidden xl:inline text-slate-400" aria-hidden="true">
            |
          </span>
          <div
            className={`hidden xl:flex items-center gap-1.5 text-xs min-w-0 truncate ${
              isDay ? 'text-slate-600' : 'text-slate-300'
            }`}
          >
            <span
              className={`font-semibold whitespace-nowrap shrink-0 ${
                isDay ? 'text-sky-700' : 'text-sky-400'
              }`}
            >
              Kelas {getDisplayGradeNumber(activeChapter.grade, activeEducationLevel)}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums whitespace-nowrap shrink-0">
              Bab {activeChapter.chapterNumber}
            </span>
            <span aria-hidden="true">·</span>
            <span className={`truncate font-medium ${isDay ? 'text-slate-900' : 'text-slate-100'}`}>
              {activeChapter.title}
            </span>
          </div>
        </div>

        {/* Right: Top Menu (Materi Khusus, Mode Siang/Malam, Admin, Gerbang) */}
        <nav aria-label="Menu Utama" className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setIsPublicSpeakingOpen(true)}
            title="Materi Khusus: LDK Public Speaking SMP (21 Slide & Latihan Langsung)"
            aria-label="Buka Materi Khusus LDK Public Speaking SMP"
            className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 h-9 rounded-xl text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
              isPublicSpeakingOpen
                ? 'bg-sky-600 text-white border-sky-400'
                : isDay
                  ? 'bg-sky-600 hover:bg-sky-700 text-white border-sky-700/20'
                  : 'bg-sky-600/90 hover:bg-sky-500 text-white border-sky-400/50'
            }`}
          >
            <Mic className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">Materi Khusus</span>
            <span className="sm:hidden">Khusus</span>
          </button>

          <button
            type="button"
            onClick={toggleThemeMode}
            title={isDay ? 'Mode Siang · Klik untuk Mode Malam' : 'Mode Malam · Klik untuk Mode Siang'}
            aria-label={isDay ? 'Ganti ke Mode Malam' : 'Ganti ke Mode Siang'}
            className={`inline-flex items-center justify-center w-9 h-9 rounded-xl transition-colors shrink-0 cursor-pointer border ${
              isDay
                ? 'bg-amber-50 hover:bg-amber-100 text-amber-600 border-amber-200'
                : 'bg-slate-900 hover:bg-slate-800 text-amber-300 border-slate-700/90'
            }`}
          >
            {isDay ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => {
              setAdminUnlockedByRobotVoice(false);
              setIsAdminDashboardOpen(true);
            }}
            title="Dashboard Admin — Semua menu pembelajaran, kelas, absensi, nilai & pengaturan"
            aria-label="Buka Dashboard Admin"
            className={`inline-flex items-center justify-center w-9 h-9 rounded-xl transition-colors shrink-0 cursor-pointer border ${
              isAdminDashboardOpen
                ? 'bg-sky-600 text-white border-sky-400'
                : isDay
                  ? isAdminUser(user)
                    ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-800 border-slate-200'
                  : isAdminUser(user)
                    ? 'bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border-emerald-500/40'
                    : 'bg-slate-900 hover:bg-slate-800 text-sky-300 border-slate-700/90'
            }`}
          >
            <UserCog className="w-4 h-4" />
          </button>

          {onReturnToGateway && (
            <button
              type="button"
              onClick={onReturnToGateway}
              title="Kembali ke Gerbang Pilihan Ruang Murid / Ruang Guru"
              aria-label="Kembali ke Gerbang"
              className={`inline-flex items-center justify-center w-9 h-9 rounded-xl transition-colors shrink-0 cursor-pointer border ${
                isDay
                  ? 'bg-sky-50 hover:bg-sky-100 text-sky-700 border-sky-200'
                  : 'bg-slate-900 hover:bg-slate-800 text-sky-300 border-slate-700/90'
              }`}
            >
              <DoorOpen className="w-4 h-4" />
            </button>
          )}
        </nav>
      </header>
      )}

      {/* ==================== ERROR / AUTH NOTICE BANNER ==================== */}
      {live.errorMessage ? (
        <div className="fixed top-18 right-4 z-50 max-w-md rounded-xl bg-rose-950 border border-rose-700 px-4 py-3 text-xs text-rose-100 shadow-2xl space-y-2.5">
          <div className="flex items-start justify-between gap-3">
            <p className="leading-relaxed">{live.errorMessage}</p>
            <button
              type="button"
              onClick={() => live.clearError()}
              aria-label="Tutup pesan"
              className="p-0.5 text-rose-300 hover:text-white cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                live.clearError();
                void handleStartPresentation();
              }}
              className="px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold transition-colors cursor-pointer"
            >
              Coba Hubungkan Ulang
            </button>
            <button
              type="button"
              onClick={() => live.clearError()}
              className="px-2.5 py-1.5 rounded-lg bg-rose-900/70 hover:bg-rose-800 text-rose-100 font-medium transition-colors cursor-pointer"
            >
              Tutup
            </button>
          </div>
        </div>
      ) : authNotice ? (
        <div className="fixed top-18 right-4 z-50 max-w-md rounded-xl bg-slate-900 border border-amber-500/60 px-4 py-3 text-xs text-amber-50 shadow-2xl space-y-2.5">
          <div className="flex items-start justify-between gap-3">
            <p className="leading-relaxed">{authNotice.message}</p>
            <button
              type="button"
              onClick={() => setAuthNotice(null)}
              aria-label="Tutup pesan login"
              className="p-0.5 text-amber-300 hover:text-white cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              disabled={isSigningIn}
              onClick={() => void handleGoogleSignIn()}
              className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold cursor-pointer"
            >
              Coba Masuk Lagi
            </button>
            {authNotice.isPopupIssue && (
              <a
                href={typeof window !== 'undefined' ? window.location.href : '/'}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-sky-300 font-semibold"
              >
                <ExternalLink className="w-3 h-3" />
                <span>Buka di Tab Baru</span>
              </a>
            )}
            <button
              type="button"
              onClick={() => {
                setAuthNotice(null);
                setAdminUnlockedByRobotVoice(false);
                setIsAdminDashboardOpen(true);
              }}
              className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 font-semibold cursor-pointer"
            >
              Buka Admin Lokal
            </button>
          </div>
        </div>
      ) : null}

      {/* ==================== MAIN RESPONSIVE SPLIT-SCREEN / CENTERED VIEWPORT ==================== */}
      <main
        className={`relative flex-1 min-h-0 w-full flex flex-col ${
          panelSide === 'left' ? 'lg:flex-row-reverse' : 'lg:flex-row'
        } overflow-hidden`}
      >
        {/* 3D Humanoid Robot Stage (Left when JOE solo, Right when JORA solo, Full-Width flanking when BOTH active) */}
        <section
          aria-label={`Panggung Robot 3D ${assistantUpper} Asisten Pak Guru Asari`}
          className={`relative min-h-0 transition-all duration-300 ${
            isPublicSpeakingOpen && isPublicSpeakingDocked
              ? 'h-full w-full lg:w-[43%] xl:w-[45%]'
              : isRightPanelOpen
              ? panelSide === 'center'
                ? 'h-[44%] lg:h-full w-full'
                : 'h-[44%] lg:h-full w-full lg:w-[46%] xl:w-[48%]'
              : 'h-full w-full'
          }`}
        >
          <RobotStage3D
            robotState={
              isLive ? live.robotState : offlineVoice.isSpeaking ? 'speaking' : 'standby'
            }
            facialMood={live.facialMood}
            speechLevelRef={live.speechLevelRef}
            eqBandsRef={live.eqBandsRef}
            isSlideOpen={isRightPanelOpen}
            panelSide={panelSide}
            cuteGestureSignal={cuteGestureSignal}
            isLive={isLive}
            isConnecting={isConnecting}
            isMusicDancing={isOpeningMusicPlaying}
            isMusicListening={isOpeningMusicPlaying && isMusicDuckedForVoice}
            musicBeatRef={musicBeatRef}
            activeTrackId={activeMusicTrack}
            activeRobots={activeRobots}
            speakingRobot={speakingRobot}
            costumeMode={robotCostume}
            facingBack={robotFacingBack}
            isPositionsSwapped={isRobotPositionsSwapped}
            customBackgroundUrl={activeCustomBackgroundUrl}
            onRobotClick={(clickedRobot) => {
              // While dance music is playing, tapping on the stage/robot feeds the 3x screen tap
              // to activate voice listening — never stop the Live session on tap #1!
              if (isOpeningMusicPlaying) {
                return;
              }
              if (activeRobotsRef.current === 'none') {
                // Tapping empty stage activates voice-standby audio silently without forcing robots out
                if (!voiceStandbyAudioUnlockedRef.current) {
                  void handleUnlockWakeMic();
                }
              } else if (isLive && live.isTeachingStandby) {
                setCuteGestureSignal((n) => n + 1);
                live.wakeFromTeachingStandby(
                  `${assistantUpper} aktif kembali · Silakan beri perintah, Pak Guru Asari`
                );
              } else if (
                activeRobotsRef.current === 'both' &&
                isLive &&
                clickedRobot &&
                clickedRobot !== speakingRobotRef.current
              ) {
                // Tapping the other robot directly on stage switches the active speaker smoothly
                speakingRobotRef.current = clickedRobot;
                setSpeakingRobot(clickedRobot);
                setPanelRobotOverride(clickedRobot);
                void live.switchActiveCharacter(clickedRobot);
              } else if (isLive || isConnecting) {
                live.stopSession();
              } else if (offlineVoice.isSpeaking) {
                offlineVoice.stopSpeech();
              } else if (useOfflineVoiceMode) {
                const targetChar = clickedRobot ?? speakingRobotRef.current;
                speakingRobotRef.current = targetChar;
                setSpeakingRobot(targetChar);
                setCuteGestureSignal((n) => n + 1);
                if (!greetedRobotsRef.current[targetChar]) {
                  greetedRobotsRef.current[targetChar] = true;
                  offlineVoice.speakGreeting(targetChar);
                } else {
                  live.flashWakeBanner(
                    `${targetChar.toUpperCase()} siap mendampingi (Mode Suara Offline)`
                  );
                }
              } else {
                void handleSummonRobot(activeRobotsRef.current, true);
              }
            }}
          />

          {/* Jarvis HUD Overlays: Wake-Word / Voiceprint / Standby Status, Countdown Timer, Student Spotlight */}
          <JarvisHudOverlays
            wakeWordBanner={live.wakeWordBanner}
            isLive={isLive}
            isJarvisMode={live.isJarvisMode}
            isTeachingStandby={live.isTeachingStandby}
            isSlideOpen={isSlideOpen || isSummaryOpen}
            assistantName={activeRobots === 'both' ? 'JOE & JORA' : assistantUpper}
            isSpeaking={live.robotState === 'speaking'}
            voiceProfileActive={Boolean(voiceProfile)}
            activeTimer={activeTimer}
            pickedStudent={pickedStudent}
            onWakeJoe={() => {
              setCuteGestureSignal((n) => n + 1);
              live.wakeFromTeachingStandby(
                `${assistantUpper} aktif kembali · Silakan beri perintah, Pak Guru Asari`
              );
            }}
            onCloseTimer={() => setActiveTimer(null)}
            onCloseSpotlight={() => {
              live.stopFrontQuizWatch();
              live.stopStudentQuizSession();
              setPickedStudent(null);
            }}
            onAutoDismissSpotlight={() => {
              setPickedStudent(null);
            }}
            onConfirmStandby={() => {
              live.stopFrontQuizWatch();
              live.stopStudentQuizSession();
              setPickedStudent(null);
              live.enterTeachingStandby();
            }}
            onConfirmStudentAtFront={(student) => {
              live.stopFrontQuizWatch();
              setPickedStudent((prev) =>
                prev ? { ...prev, frontStatus: 'at_front' } : prev
              );
              setCuteGestureSignal((n) => n + 1);
              const activeBot = speakingRobotRef.current === 'jora' ? 'Jora' : 'Joe';
              const topic = student.materialTopic || activeChapterRef.current.title;
              void live.sendJarvisCommand(
                `Halo ${activeBot}, ananda ${student.studentName} dari kelas ${student.className} sudah berdiri di depan kelas dan siap menerima pertanyaan! Segera sambut hangat dan langsung berikan 1 pertanyaan acak yang jelas sesuai materi "${topic}" sekarang. Ingat: setelah siswa selesai menjawab, wajib konfirmasi dulu ke Pak Guru Asari sebelum memanggil enter_standby_mode.`
              );
            }}
            onRerollStudent={(cls, purpose) => {
              live.stopFrontQuizWatch();
              const activeBot = speakingRobotRef.current === 'jora' ? 'Jora' : 'Joe';
              void live.sendJarvisCommand(
                purpose === 'pimpin_doa'
                  ? `Halo ${activeBot}, pilih satu siswa lain dari kelas ${cls} untuk maju ke depan kelas memimpin doa saat ini.`
                  : purpose === 'pertanyaan_materi'
                  ? `Halo ${activeBot}, berikan pertanyaan terkait materi kepada satu siswa lain secara acak dari kelas ${cls}, panggil maju ke depan kelas dulu sebelum membacakan pertanyaannya.`
                  : `Halo ${activeBot}, tolong pilih satu siswa lain secara acak dari kelas ${cls}.`
              );
            }}
          />

          {/* Kurikulum Merdeka Fase D Competency Progress Indicator (Adaptive: Right for JOE, Left for JORA, Center for Both) */}
          <FaseDCompetencyHud
            activeChapter={activeChapter}
            completedChapterIds={completedChapterIds}
            onToggleChapterCompleted={handleToggleChapterCompleted}
            onResetProgress={handleResetFaseDProgress}
            position={faseDHudPosition}
            showCommand={faseDShowCommand}
            hideCommandNonce={faseDHideNonce}
            offsetTop={
              faseDHudPosition === 'left' &&
              ((isLive && live.isTeachingStandby && !(isSlideOpen || isSummaryOpen)) ||
                (taskMode === 'ice_breaking' && Boolean(activeGame) && !isLive))
            }
            onSelectChapter={(chapter) => {
              setActiveChapter(chapter);
              setActiveSlideIndex(0);
              setHighlightedPointIndex(null);
              setIsAttendanceOpen(false);
              setIsSlideOpen(true);
            }}
          />

          {/* Unified Collapsible Bottom Control Dock (Hidden on startup until commanded by Pak Guru Asari) */}
          {isBottomControlVisible && (
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 w-[min(94%,840px)] flex flex-col items-center pointer-events-none">
              {/* Collapse / Hide Handle */}
              <button
                type="button"
                onClick={() => {
                  if (isDockCollapsed) {
                    setIsDockCollapsed(false);
                  } else {
                    setIsDockCollapsed(true);
                    setIsBottomControlVisible(false);
                  }
                }}
                className="pointer-events-auto mb-1 inline-flex items-center gap-1 px-3 py-1 rounded-t-lg rounded-b-md bg-slate-950/90 hover:bg-slate-900 border border-slate-700/80 text-[11px] font-medium text-slate-300 transition-colors cursor-pointer"
                title="Sembunyikan tombol kontrol bawah"
              >
                {isDockCollapsed ? (
                  <>
                    <ChevronUp className="w-3.5 h-3.5" />
                    <span>Tampilkan Kontrol</span>
                  </>
                ) : (
                  <>
                    <ChevronDown className="w-3.5 h-3.5" />
                    <span>Sembunyikan Kontrol</span>
                  </>
                )}
              </button>

              {!isDockCollapsed && (
              <div className="pointer-events-auto w-full rounded-2xl bg-slate-950/94 border border-slate-700/90 shadow-2xl px-3.5 py-3 space-y-2.5">
                {/* Top Row: Compact Status + Quick Task Selector */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-800/90">
                  <div className="text-xs text-slate-300 truncate flex items-center gap-2 min-w-0">
                    <span className="font-semibold text-sky-400 whitespace-nowrap shrink-0">
                      {isLive
                        ? live.robotState === 'speaking'
                          ? 'JOE Berbicara'
                          : 'JOE Menyimak'
                        : isConnecting
                        ? 'Menghubungkan'
                        : 'Siaga "Hai Joe"'}
                    </span>
                    <span className="text-slate-600" aria-hidden="true">
                      ·
                    </span>
                    <span className="truncate text-slate-200">{live.statusMessage}</span>
                  </div>

                  {/* Quick Task Segmented Selector */}
                  <div className="flex items-center gap-1 p-0.5 rounded-lg bg-slate-900 border border-slate-800 overflow-x-auto shrink-0">
                    {(Object.keys(ROBOT_TASK_LABELS) as RobotTaskMode[]).map((mode) => {
                      const active = taskMode === mode;
                      return (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => handleQuickTaskSelect(mode)}
                          className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            active
                              ? 'bg-sky-600 text-white'
                              : 'text-slate-300 hover:text-white hover:bg-slate-800'
                          }`}
                        >
                          {ROBOT_TASK_LABELS[mode].shortLabel}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Middle Row: Cast Switcher (JOE / JORA / BOTH) + 1-Tap Voice Command Shortcuts */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                  <div className="flex items-center gap-1 p-0.5 rounded-lg bg-slate-900 border border-slate-700/90 shrink-0 mr-1">
                    <button
                      type="button"
                      onClick={() => void handleSummonRobot('none', false)}
                      className={`px-2 py-1 rounded-md text-[11px] font-bold transition-colors whitespace-nowrap cursor-pointer ${
                        activeRobots === 'none'
                          ? 'bg-slate-700 text-white'
                          : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                      }`}
                    >
                      Sembunyi
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleSummonRobot('joe', true)}
                      className={`px-2 py-1 rounded-md text-[11px] font-bold transition-colors whitespace-nowrap cursor-pointer ${
                        activeRobots === 'joe'
                          ? 'bg-sky-600 text-white'
                          : 'text-sky-300 hover:bg-slate-800'
                      }`}
                    >
                      JOE
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleSummonRobot('jora', true)}
                      className={`px-2 py-1 rounded-md text-[11px] font-bold transition-colors whitespace-nowrap cursor-pointer ${
                        activeRobots === 'jora'
                          ? 'bg-pink-600 text-white'
                          : 'text-pink-300 hover:bg-slate-800'
                      }`}
                    >
                      JORA
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleSummonRobot('both', true)}
                      className={`px-2 py-1 rounded-md text-[11px] font-bold transition-colors whitespace-nowrap cursor-pointer ${
                        activeRobots === 'both'
                          ? 'bg-gradient-to-r from-sky-600 to-pink-600 text-white'
                          : 'text-slate-200 hover:bg-slate-800'
                      }`}
                    >
                      JOE &amp; JORA
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setRobotCostume((prev) => (prev === 'adat_buol' ? 'modern' : 'adat_buol'));
                      setCuteGestureSignal((n) => n + 1);
                    }}
                    title="Ganti Busana Adat Kabupaten Buol / Robot Modern (Tombol B)"
                    className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      robotCostume === 'adat_buol'
                        ? 'bg-amber-500/20 border-amber-400/70 text-amber-300 hover:bg-amber-500/30'
                        : 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    {robotCostume === 'adat_buol' ? 'Adat Buol' : 'Kostum Modern'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void live.sendJarvisCommand(
                        `Hai ${speakingRobot === 'jora' ? 'Jora' : 'Joe'}, bantu saya absen murid kelas ${activeClassName}.`
                      )
                    }
                    className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-emerald-500/40 text-[11px] font-semibold text-emerald-300 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Absen {activeClassName}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void live.sendJarvisCommand(
                        `Hai ${speakingRobot === 'jora' ? 'Jora' : 'Joe'}, pilih siswa dari kelas ${activeClassName} untuk memimpin doa saat ini lalu panggil maju ke depan kelas.`
                      )
                    }
                    className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-emerald-400/50 text-[11px] font-semibold text-emerald-200 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Pilih Pemimpin Doa
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void live.sendJarvisCommand(
                        `Hai ${speakingRobot === 'jora' ? 'Jora' : 'Joe'}, tolong pilih satu siswa acak dari kelas ${activeClassName} untuk menjawab pertanyaan.`
                      )
                    }
                    className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-amber-500/40 text-[11px] font-semibold text-amber-300 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Acak Siswa
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void live.sendJarvisCommand(
                        `Hai ${speakingRobot === 'jora' ? 'Jora' : 'Joe'}, nyalakan timer diskusi kelompok 5 menit.`
                      )
                    }
                    className="px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[11px] font-semibold text-slate-200 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Timer 5 Menit
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsCharacterPointsOpen(true)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-amber-500/40 text-[11px] font-semibold text-amber-300 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Award className="w-3.5 h-3.5" />
                    <span>Poin Karakter</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (activeRobots !== 'both') {
                        void handleSummonRobot('both', false);
                      }
                      setIsSlideOpen(false);
                      setIsAttendanceOpen(false);
                      setIsRoleplayTheaterOpen(false);
                      setIsQuickMusicPickerOpen(false);
                      setStageCeremonyRecipient(null);
                      setDebateInitialCaseId(null);
                      setIsDebateMiniOpen(true);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-sky-500/40 text-[11px] font-semibold text-sky-300 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Scale className="w-3.5 h-3.5" />
                    <span>Debat JOE vs JORA</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (activeRobots !== 'both') {
                        void handleSummonRobot('both', false);
                      }
                      setIsSlideOpen(false);
                      setIsAttendanceOpen(false);
                      setIsDebateMiniOpen(false);
                      setIsQuickMusicPickerOpen(false);
                      setStageCeremonyRecipient(null);
                      setRoleplayInitialCaseId(null);
                      setIsRoleplayTheaterOpen(true);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-rose-500/40 text-[11px] font-semibold text-rose-300 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Clapperboard className="w-3.5 h-3.5" />
                    <span>Sandiwara Pancasila</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsCertificateModalOpen(true)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-amber-500/45 text-[11px] font-semibold text-amber-300 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Trophy className="w-3.5 h-3.5" />
                    <span>Piagam Teladan</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsGuideOpen(true)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-600/70 text-[11px] font-semibold text-slate-200 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <BookOpen className="w-3.5 h-3.5 text-amber-300" />
                    <span>Panduan</span>
                  </button>
                </div>

                {/* Bottom Row: Primary Jarvis Activation, Presentation, Mic Mute, Camera, Game */}
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2 flex-wrap">
                    {!isLive && !isConnecting ? (
                      <>
                        <button
                          type="button"
                          onClick={() => void handleActivateJoeJarvis()}
                          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <Radio className="w-4 h-4" />
                          <span>Aktifkan JOE (Hai Joe)</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleStartPresentation()}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-sky-500/40 text-sky-300 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <Play className="w-3.5 h-3.5" />
                          <span>Tampilkan Slide</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setCuteGestureSignal((n) => n + 1)}
                          title="Tampilkan gerakan ramah/lucu Robot JOE"
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-amber-400/40 text-amber-300 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">Sapaan</span>
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={live.stopSession}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <PhoneOff className="w-4 h-4" />
                        <span>Akhiri Sesi JOE</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={live.toggleMute}
                      disabled={!isLive}
                      className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer ${
                        live.isMuted
                          ? 'bg-amber-600 border-amber-500 text-white'
                          : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-200'
                      }`}
                    >
                      {live.isMuted ? (
                        <>
                          <MicOff className="w-4 h-4" />
                          <span>Mikrofon Bisukan</span>
                        </>
                      ) : (
                        <>
                          <Mic className="w-4 h-4" />
                          <span>Mute Mikrofon</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => void live.toggleCamera()}
                      className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
                        live.isCameraOn
                          ? 'bg-emerald-600 hover:bg-emerald-500 border-emerald-500 text-white'
                          : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-200'
                      }`}
                    >
                      {live.isCameraOn ? (
                        <>
                          <CameraOff className="w-4 h-4" />
                          <span>Matikan Kamera</span>
                        </>
                      ) : (
                        <>
                          <Camera className="w-4 h-4" />
                          <span>Kamera</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Quick shortcut to Ice Breaking Video Gallery */}
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveIceBreakingVideoId(null);
                        setIsIceBreakingOpen(true);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/50 text-xs font-bold text-amber-300 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <Film className="w-4 h-4" />
                      <span>Ice Breaking Video</span>
                    </button>
                  </div>
                </div>
              </div>
              )}
            </div>
          )}
        </section>

        {/* Adaptive Panel: Right when JOE solo, Left when JORA solo, Centered between both robots when JOE & JORA appear */}
        {isAttendanceOpen && activeAttendanceRoster && (
          <section
            className={
              panelSide === 'center'
                ? 'h-[56%] w-full min-h-0 min-w-0 lg:absolute lg:inset-y-3 lg:left-1/2 lg:-translate-x-1/2 lg:h-auto lg:w-[54%] xl:w-[52%] lg:max-w-[780px] lg:z-20'
                : 'h-[56%] lg:h-full w-full lg:w-[54%] xl:w-[52%] min-h-0'
            }
          >
            <Suspense
              fallback={
                <div className="w-full h-full flex items-center justify-center bg-slate-900/80 rounded-2xl border border-slate-700/60">
                  <Loader2 className="w-6 h-6 text-sky-400 animate-spin" />
                </div>
              }
            >
            <AttendanceBoard
              rosters={rosters}
              activeRoster={activeAttendanceRoster}
              statuses={activeAttendanceStatuses}
              callingStudentId={callingStudentId}
              lastMarkedStudent={lastMarkedStudent}
              isAwaitingRecapConfirm={
                (() => {
                  const c = computeAttendanceCounts(
                    activeAttendanceRoster,
                    activeAttendanceStatuses
                  );
                  return c.belum === 0 && c.total > 0 && !pendingAttendanceAutoClose;
                })()
              }
              isClosingRecap={Boolean(pendingAttendanceAutoClose)}
              dateLabel={todayLabel}
              dateKey={todayKey}
              adminSettings={adminSettings}
              isLive={isLive}
              panelSide={panelSide}
              assistantName={assistantUpper}
              onSelectClass={(classId) => {
                setPendingAttendanceAutoClose(null);
                setLastMarkedStudent(null);
                setActiveAttendanceClassId(classId);
                activeAttendanceClassIdRef.current = classId;
                const found = rosters.find((r) => r.id === classId);
                const recKey = found ? getAttendanceRecordKey(found.id, todayKey) : '';
                const classStatuses = recKey ? attendanceMapRef.current[recKey]?.statuses ?? {} : {};
                const firstUnmarked =
                  found?.students.find((s) => (classStatuses[s.id] ?? 'belum') === 'belum') ?? null;
                setCallingStudentId(firstUnmarked?.id ?? null);
                callingStudentIdRef.current = firstUnmarked?.id ?? null;
                if (found) {
                  live.syncJarvisContext(rosters, found.className);
                }
              }}
              onSelectCallingStudent={(studentId) => {
                setCallingStudentId(studentId);
                callingStudentIdRef.current = studentId;
              }}
              onSetStatus={(studentId, status) => {
                const targetStudent = activeAttendanceRoster.students.find(
                  (s) => s.id === studentId
                );
                const nextStatuses = updateAttendanceStatusSync(
                  activeAttendanceRoster.id,
                  studentId,
                  status
                );
                if (targetStudent) {
                  setLastMarkedStudent({
                    id: targetStudent.id,
                    number: targetStudent.number,
                    name: targetStudent.name,
                    status,
                  });
                }
                const nextCounts = computeAttendanceCounts(activeAttendanceRoster, nextStatuses);
                const nextUnmarked =
                  activeAttendanceRoster.students.find(
                    (s) => (nextStatuses[s.id] ?? 'belum') === 'belum'
                  ) ?? null;
                setCallingStudentId(nextUnmarked?.id ?? null);
                callingStudentIdRef.current = nextUnmarked?.id ?? null;
                setPendingAttendanceAutoClose(null);
                if (nextCounts.belum === 0 && nextCounts.total > 0) {
                  live.flashWakeBanner(
                    `Rekap Presensi Kelas ${activeAttendanceRoster.className} siap dikonfirmasi`
                  );
                  if (!isLive && isOfflineRollCallActiveRef.current) {
                    isOfflineRollCallActiveRef.current = false;
                    const charToUse: 'joe' | 'jora' =
                      activeRobotsRef.current === 'jora' ? 'jora' : speakingRobotRef.current;
                    offlineVoice.speakAttendanceRecap(
                      activeAttendanceRoster.className,
                      nextCounts,
                      charToUse
                    );
                  }
                } else if (!isLive && isOfflineRollCallActiveRef.current && nextUnmarked) {
                  const charToUse: 'joe' | 'jora' =
                    activeRobotsRef.current === 'jora' ? 'jora' : speakingRobotRef.current;
                  offlineVoice.speakStudentCall(
                    nextUnmarked,
                    activeAttendanceRoster.className,
                    charToUse
                  );
                }
              }}
              onResetToday={() => {
                isOfflineRollCallActiveRef.current = false;
                setPendingAttendanceAutoClose(null);
                handleResetAttendanceToday();
              }}
              onStartVoiceRollCall={(clsName) => {
                if (isLive && !useOfflineVoiceMode) {
                  void live.sendJarvisCommand(
                    `Hai ${assistantShort}, bantu saya absen murid kelas ${clsName} satu per satu dari daftar siswa yang belum dipanggil.`
                  );
                  return;
                }
                // Offline Voice Roll-Call: JOE/JORA calls students aloud one by one without internet!
                const recKey = getAttendanceRecordKey(activeAttendanceRoster.id, todayKey);
                const statusesNow = attendanceMapRef.current[recKey]?.statuses ?? {};
                const currentTarget =
                  (callingStudentIdRef.current &&
                    activeAttendanceRoster.students.find(
                      (s) =>
                        s.id === callingStudentIdRef.current &&
                        (statusesNow[s.id] ?? 'belum') === 'belum'
                    )) ||
                  activeAttendanceRoster.students.find(
                    (s) => (statusesNow[s.id] ?? 'belum') === 'belum'
                  ) ||
                  null;

                const charToUse: 'joe' | 'jora' =
                  activeRobotsRef.current === 'jora' ? 'jora' : speakingRobotRef.current;
                if (!currentTarget) {
                  isOfflineRollCallActiveRef.current = false;
                  const counts = computeAttendanceCounts(activeAttendanceRoster, statusesNow);
                  offlineVoice.speakAttendanceRecap(clsName, counts, charToUse);
                  return;
                }
                isOfflineRollCallActiveRef.current = true;
                setCallingStudentId(currentTarget.id);
                callingStudentIdRef.current = currentTarget.id;
                offlineVoice.speakStudentCall(currentTarget, clsName, charToUse);
                live.flashWakeBanner(
                  `${charToUse.toUpperCase()} memanggil absen Kelas ${clsName} (Suara Offline)`
                );
              }}
              onPickRandomStudent={(clsName) => {
                if (isLive && !useOfflineVoiceMode) {
                  void live.sendJarvisCommand(
                    `Hai ${assistantShort}, tolong pilih satu siswa secara acak dari kelas ${clsName}.`
                  );
                  return;
                }
                const students = activeAttendanceRoster.students;
                if (students.length === 0) return;
                const picked = students[Math.floor(Math.random() * students.length)];
                const charToUse: 'joe' | 'jora' =
                  activeRobotsRef.current === 'jora' ? 'jora' : speakingRobotRef.current;
                setPickedStudent({
                  id: Date.now(),
                  studentName: picked.name,
                  studentNumber: picked.number,
                  className: clsName,
                  purpose: 'pertanyaan_materi',
                  frontStatus: 'at_front',
                  materialTopic: activeChapter.title,
                });
                offlineVoice.speakRandomStudent(picked, clsName, charToUse);
                live.flashWakeBanner(
                  `Terpilih acak: ${picked.name} (Absen ${picked.number})`
                );
              }}
              onOpenRosterManager={() => setIsRosterModalOpen(true)}
              onOpenMonthlyReport={() => setIsMonthlyReportOpen(true)}
              onConfirmRecapClose={() => {
                const clsName = activeAttendanceRoster.className;
                isOfflineRollCallActiveRef.current = false;
                offlineVoice.stopSpeech();
                setPendingAttendanceAutoClose(null);
                setIsAttendanceOpen(false);
                setCallingStudentId(null);
                callingStudentIdRef.current = null;
                setLastMarkedStudent(null);
                live.flashWakeBanner(
                  `Rekap Presensi Kelas ${clsName} dikonfirmasi & disimpan`
                );
              }}
              onClose={() => {
                isOfflineRollCallActiveRef.current = false;
                offlineVoice.stopSpeech();
                setPendingAttendanceAutoClose(null);
                setIsAttendanceOpen(false);
                setCallingStudentId(null);
                callingStudentIdRef.current = null;
                setLastMarkedStudent(null);
              }}
            />
            </Suspense>
          </section>
        )}

        {isSlideOpen && !isAttendanceOpen && (
          <section
            className={
              isSlideFullscreen
                ? 'fixed inset-0 z-40 w-full h-[100dvh] max-w-full overflow-hidden bg-slate-950'
                : panelSide === 'center'
                ? 'h-[56%] w-full min-h-0 min-w-0 overflow-hidden lg:absolute lg:inset-y-3 lg:left-1/2 lg:-translate-x-1/2 lg:h-auto lg:w-[54%] xl:w-[52%] lg:max-w-[820px] lg:z-20'
                : 'h-[56%] lg:h-full w-full lg:w-[54%] xl:w-[52%] min-h-0 min-w-0 overflow-hidden'
            }
          >
            <Suspense
              fallback={
                <div className="w-full h-full flex items-center justify-center bg-slate-900/85 rounded-2xl border border-slate-700/60">
                  <Loader2 className="w-7 h-7 text-amber-400 animate-spin" />
                </div>
              }
            >
              <SlideBoard
                chapter={activeChapter}
                slides={slides}
                activeSlideIndex={activeSlideIndex}
                highlightedPointIndex={highlightedPointIndex}
                isLive={isLive}
                isTeachingStandby={live.isTeachingStandby}
                isFullscreen={isSlideFullscreen}
                panelSide={panelSide}
                assistantName={activeRobots === 'both' ? 'JOE & JORA' : assistantUpper}
                playYouTubeSignal={playYouTubeSignal}
                requestedVideoIndex={requestedVideoIndex}
                isVideoFullscreen={isVideoFullscreen}
                onToggleFullscreen={() => {
                  const next = !isSlideFullscreen;
                  setIsSlideFullscreen(next);
                  if (!next) setIsVideoFullscreen(false);
                  try {
                    if (next && !document.fullscreenElement) {
                      void document.documentElement.requestFullscreen?.().catch(() => {});
                    } else if (!next && document.fullscreenElement) {
                      void document.exitFullscreen?.().catch(() => {});
                    }
                  } catch {
                    // full-viewport CSS fullscreen already active
                  }
                }}
                onSetVideoFullscreen={(fs) => {
                  setIsVideoFullscreen(fs);
                  if (fs) {
                    setIsSlideFullscreen(true);
                  }
                }}
                onOpenSummary={() => setIsSummaryOpen(true)}
                onOpenLkpd={() => setIsLkpdOpen(true)}
                onOpenExitTicket={() => setIsExitTicketOpen(true)}
                rosters={rosters}
                formativeRecords={formativeRecords}
                costumeMode={robotCostume}
                onSaveFormativeRecords={handleSaveFormativeRecords}
                onOpenGradebook={handleOpenGradebook}
                onSelectSlide={handleSelectSlide}
                onWakeJoe={() => {
                  setCuteGestureSignal((n) => n + 1);
                  live.wakeFromTeachingStandby(
                    `${assistantUpper} aktif kembali · Silakan beri perintah, Pak Guru Asari`
                  );
                }}
                onEnterStandby={() => live.enterTeachingStandby()}
                isOfflineSpeaking={offlineVoice.isSpeaking}
                onToggleOfflineSpeakSlide={handleToggleOfflineSpeakSlide}
                onClose={() => {
                  offlineVoice.stopSpeech();
                  setIsSlideOpen(false);
                  setIsSlideFullscreen(false);
                  setIsVideoFullscreen(false);
                }}
              />
            </Suspense>
          </section>
        )}

        {/* Mode Debat & Studi Kasus Mini: Centered cleanly between JOE (left) and JORA (right) */}
        {isDebateMiniOpen && !isAttendanceOpen && !isSlideOpen && (
          <section
            className={
              panelSide === 'center'
                ? 'h-[56%] w-full min-h-0 min-w-0 overflow-hidden px-2 pb-2 lg:px-0 lg:pb-0 lg:absolute lg:inset-y-3 lg:left-1/2 lg:-translate-x-1/2 lg:h-auto lg:w-[46%] xl:w-[44%] lg:max-w-[640px] lg:z-20'
                : 'h-[56%] lg:h-full w-full lg:w-[50%] xl:w-[48%] min-h-0 min-w-0 overflow-hidden p-2 lg:p-3'
            }
          >
            <Suspense fallback={null}>
              <DebateMiniModal
                isOpen={isDebateMiniOpen}
                initialGrade={activeChapter.grade as 7 | 8 | 9}
                initialCaseId={debateInitialCaseId}
                isRobotSpeaking={isLive ? live.robotState === 'speaking' : offlineVoice.isSpeaking}
                onSpeakDebateTurn={handleSpeakDebateTurn}
                onStopSpeaking={() => {
                  offlineVoice.stopSpeech();
                }}
                onDebateStarted={(topicTitle) => {
                  setLastDebateTopic(topicTitle);
                }}
                onClose={() => {
                  offlineVoice.stopSpeech();
                  setIsDebateMiniOpen(false);
                }}
              />
            </Suspense>
          </section>
        )}

        {/* Panggung Sandiwara / Roleplay Kasus Pancasila: Centered cleanly between JOE (left) and JORA (right) */}
        {isRoleplayTheaterOpen && !isAttendanceOpen && !isSlideOpen && !isDebateMiniOpen && (
          <section
            className={
              panelSide === 'center'
                ? 'h-[58%] w-full min-h-0 min-w-0 overflow-hidden px-2 pb-2 lg:px-0 lg:pb-0 lg:absolute lg:inset-y-3 lg:left-1/2 lg:-translate-x-1/2 lg:h-auto lg:w-[46%] xl:w-[44%] lg:max-w-[640px] lg:z-20'
                : 'h-[58%] lg:h-full w-full lg:w-[50%] xl:w-[48%] min-h-0 min-w-0 overflow-hidden p-2 lg:p-3'
            }
          >
            <Suspense fallback={null}>
              <RoleplayTheaterPanel
                isOpen={isRoleplayTheaterOpen}
                initialGrade={activeChapter.grade as 7 | 8 | 9}
                initialCaseId={roleplayInitialCaseId}
                isRobotSpeaking={isLive ? live.robotState === 'speaking' : offlineVoice.isSpeaking}
                onSpeakRoleplayLine={handleSpeakRoleplayLine}
                onStopSpeaking={() => {
                  offlineVoice.stopSpeech();
                }}
                onClose={() => {
                  offlineVoice.stopSpeech();
                  setIsRoleplayTheaterOpen(false);
                }}
              />
            </Suspense>
          </section>
        )}

        {/* Panggung Penganugerahan Siswa Teladan Pancasila: Centered between JOE & JORA */}
        {stageCeremonyRecipient &&
          !isAttendanceOpen &&
          !isSlideOpen &&
          !isDebateMiniOpen &&
          !isRoleplayTheaterOpen && (
            <section
              className={
                panelSide === 'center'
                  ? 'h-[58%] w-full min-h-0 min-w-0 overflow-hidden px-2 pb-2 lg:px-0 lg:pb-0 lg:absolute lg:inset-y-3 lg:left-1/2 lg:-translate-x-1/2 lg:h-auto lg:w-[46%] xl:w-[44%] lg:max-w-[640px] lg:z-20'
                  : 'h-[58%] lg:h-full w-full lg:w-[50%] xl:w-[48%] min-h-0 min-w-0 overflow-hidden p-2 lg:p-3'
              }
            >
              <Suspense fallback={null}>
                <StageAwardCeremonyOverlay
                  recipient={stageCeremonyRecipient}
                  onDownloadPdf={() => {
                    const wita = getWitaClockContext();
                    const rec = stageCeremonyRecipient;
                    const yearPart = wita.dateKey.slice(0, 4);
                    void import('./lib/certificatePdfExport').then(
                      ({ exportStudentCertificatePdf }) => {
                        exportStudentCertificatePdf({
                          certificateNumber: `421.3/PIAGAM/${rec.className}/${yearPart}`,
                          studentName: rec.studentName,
                          className: rec.className,
                          awardTitle: rec.awardTitle,
                          awardSubtitle: 'Pendidikan Pancasila · Profil Pelajar Pancasila',
                          periodLabel: rec.periodLabel,
                          citationText: `Atas keteladanan sikap, keaktifan belajar, dan pengamalan nilai-nilai luhur Pancasila yang sangat membanggakan di kelas ${rec.className} ${rec.schoolName}.`,
                          totalPoints: rec.totalPoints,
                          badgeLabel: rec.badgeLabel,
                          attendancePct: rec.attendancePct,
                          schoolName: rec.schoolName,
                          teacherName: rec.teacherName,
                          subjectName: adminSettings.subjectName,
                          academicYear: adminSettings.academicYear,
                          activeSemester: adminSettings.activeSemester,
                          issuedDateLabel: `Buol, ${wita.dateLabel}`,
                        });
                      }
                    );
                  }}
                  onClose={() => {
                    setStageCeremonyRecipient(null);
                    handleStopMusic();
                  }}
                />
              </Suspense>
            </section>
          )}

        {/* Daftar Lagu Daerah Buol & Lagu Kustom Berposter: Tampil di tengah-tengah antara JOE (kiri) dan JORA (kanan) */}
        {isQuickMusicPickerOpen &&
          !isAttendanceOpen &&
          !isSlideOpen &&
          !isDebateMiniOpen &&
          !isRoleplayTheaterOpen &&
          !stageCeremonyRecipient && (
            <section
              className={
                panelSide === 'center'
                  ? 'h-[58%] w-full min-h-0 min-w-0 overflow-hidden px-2 pb-2 lg:px-0 lg:pb-0 lg:absolute lg:inset-y-3 lg:left-1/2 lg:-translate-x-1/2 lg:h-auto lg:w-[46%] xl:w-[44%] lg:max-w-[640px] lg:z-20'
                  : 'h-[58%] lg:h-full w-full lg:w-[50%] xl:w-[48%] min-h-0 min-w-0 overflow-hidden p-2 lg:p-3'
              }
            >
              <Suspense fallback={null}>
                <MusicPlaylistPanel
                  isOpen={isQuickMusicPickerOpen}
                  tracks={getEnabledMusicTracks(musicSettings, customMusicTracks)}
                  activeTrackId={activeMusicTrack}
                  isPlaying={isOpeningMusicPlaying}
                  onSelectTrack={(trackId) => {
                    handleAdminToggleMusicTrack(trackId);
                    setIsQuickMusicPickerOpen(false);
                  }}
                  onStopMusic={() => {
                    handleStopMusic();
                    setIsQuickMusicPickerOpen(false);
                  }}
                  onClose={() => setIsQuickMusicPickerOpen(false)}
                />
              </Suspense>
            </section>
          )}
      </main>

      {/* ==================== LIVE CAMERA PICTURE-IN-PICTURE ==================== */}
      <CameraPiP
        isOpen={live.isCameraOn}
        cameraChecking={live.cameraChecking}
        cameraFacing={live.cameraFacing}
        hasMultipleCameras={live.hasMultipleCameras}
        attachVideoElement={live.attachVideoElement}
        onSwitchCamera={() => void live.switchCamera()}
        onClose={() => void live.toggleCamera()}
      />

      {/* ==================== TEACHER VOICEPRINT ENROLLMENT MODAL ==================== */}
      {isVoiceModalOpen && (
        <Suspense fallback={null}>
          <VoiceEnrollmentModal
            isOpen={isVoiceModalOpen}
            profile={voiceProfile}
            onClose={() => setIsVoiceModalOpen(false)}
            onSaveProfile={(nextProfile) => {
              setVoiceProfile(nextProfile);
              saveTeacherVoiceProfile(nextProfile);
              live.syncJarvisContext(
                rosters,
                isAttendanceOpen && activeAttendanceRoster ? activeAttendanceRoster.className : null,
                nextProfile
              );
            }}
            onClearProfile={() => {
              setVoiceProfile(null);
              clearTeacherVoiceProfile();
              live.syncJarvisContext(
                rosters,
                isAttendanceOpen && activeAttendanceRoster ? activeAttendanceRoster.className : null,
                null
              );
            }}
          />
        </Suspense>
      )}

      {/* ==================== CLASS ROSTER & STUDENT DATA MODAL ==================== */}
      {isRosterModalOpen && (
        <Suspense fallback={null}>
          <ClassRosterModal
            isOpen={isRosterModalOpen}
            rosters={rosters}
            onClose={() => setIsRosterModalOpen(false)}
            onUpdateRosters={handleUpdateRosters}
            onOpenAttendanceForClass={(classId) => {
              setActiveAttendanceClassId(classId);
              activeAttendanceClassIdRef.current = classId;
              setIsSlideOpen(false);
              setIsAttendanceOpen(true);
            }}
          />
        </Suspense>
      )}

      {/* ==================== QUICK TEACHER GUIDE CARD (PENDAHULUAN & PENUTUP) ==================== */}
      {isGuideOpen && (
        <Suspense fallback={null}>
          <TeacherGuideCard
            chapter={activeChapter}
            isOpen={isGuideOpen}
            onClose={() => setIsGuideOpen(false)}
          />
        </Suspense>
      )}

      {/* ==================== FULL TEACHER DASHBOARD MODAL ==================== */}
      {isDashboardOpen && (
        <Suspense fallback={null}>
          <TeacherDashboardModal
            isOpen={isDashboardOpen}
            activeChapterId={activeChapter.id}
            activeTaskMode={taskMode}
            isLive={isLive}
            chapters={activeCurriculumChapters}
            educationLevel={activeEducationLevel}
            subjectName={adminSettings.subjectName}
            schoolName={adminSettings.schoolName}
            onClose={() => setIsDashboardOpen(false)}
            onSelectChapterOnly={handleSelectChapterOnly}
            onStartLiveWithChapter={(chap, mode) => void handleStartLiveWithChapter(chap, mode)}
          />
        </Suspense>
      )}

      {/* ==================== MATERI KHUSUS: DASAR PUBLIC SPEAKING SMP ==================== */}
      {isPublicSpeakingOpen && (
        <Suspense fallback={null}>
          <PublicSpeakingStudioModal
            isOpen={isPublicSpeakingOpen}
            onClose={() => {
              setIsPublicSpeakingOpen(false);
              setIsPublicSpeakingDocked(false);
            }}
            schoolName={adminSettings.schoolName}
            isLive={isLive}
            canDockBesideRobots
            externalSlideNumber={publicSpeakingSlideNumber}
            onDockChange={setIsPublicSpeakingDocked}
            onTeachWithRobot={handleTeachPublicSpeakingSlide}
          />
        </Suspense>
      )}

      {/* ==================== ICE BREAKING VIDEO YOUTUBE GALLERY (14 POSTER VIDEO) ==================== */}
      {isIceBreakingOpen && (
        <Suspense fallback={null}>
          <IceBreakingVideoModal
            isOpen={isIceBreakingOpen}
            activeVideoId={activeIceBreakingVideoId}
            scrollCommand={iceBreakingScrollCommand}
            onSelectVideo={(video) => {
              setActiveIceBreakingVideoId(video.id);
            }}
            onBackToGrid={() => {
              setActiveIceBreakingVideoId(null);
            }}
            onClose={() => {
              setActiveIceBreakingVideoId(null);
              setIsIceBreakingOpen(false);
            }}
          />
        </Suspense>
      )}

      {/* ==================== BUKU ADMINISTRASI NILAI GURU (FORMATIF & SUMATIF RAPOR) ==================== */}
      {isGradebookOpen && (
        <Suspense fallback={null}>
          <TeacherGradebookModal
            isOpen={isGradebookOpen}
            initialTab={gradebookInitialTab}
            rosters={rosters}
            activeChapter={activeChapter}
            academicYear={adminSettings.academicYear}
            teacherName={adminSettings.teacherName}
            schoolName={adminSettings.schoolName}
            formativeRecords={formativeRecords}
            summativeMap={summativeMap}
            summativeWeights={summativeWeights}
            onAddFormativeRecord={(rec) => handleSaveFormativeRecords([rec])}
            onDeleteFormativeRecord={handleDeleteFormativeRecord}
            onSaveSummativeRecord={handleSaveSummativeRecord}
            onSaveSummativeWeights={handleSaveSummativeWeights}
            onOpenSummativeQrManager={(tab) => {
              setIsGradebookOpen(false);
              handleOpenSummativeQrManager(tab);
            }}
            onClose={() => setIsGradebookOpen(false)}
          />
        </Suspense>
      )}

      {/* ==================== AI ANALYSIS & QUOTA SAVER + CLOUD HISTORY DRAWER ==================== */}
      {isAnalysisOpen && (
        <Suspense fallback={null}>
          <AnalysisDrawer
            isOpen={isAnalysisOpen}
            onClose={() => setIsAnalysisOpen(false)}
            chapter={activeChapter}
            taskMode={taskMode}
            transcript={live.transcript}
            user={user}
            onSignIn={handleGoogleSignIn}
            autoAnalyzeSignal={autoAnalyzeSignal}
          />
        </Suspense>
      )}

      {/* ==================== TEACHER SMARTPHONE REMOTE PAIRING & ANDROID PWA MODAL ==================== */}
      {isRemoteModalOpen && (
        <Suspense fallback={null}>
          <RemotePairingModal
            isOpen={isRemoteModalOpen}
            roomCode={hostRoomCode}
            connectedRemotes={connectedRemotes}
            wsConnected={remoteWsConnected}
            onClose={() => setIsRemoteModalOpen(false)}
            onOpenLocalRemoteMode={() => {
              setRemoteTargetRoom(hostRoomCode);
              setIsRemoteView(true);
            }}
          />
        </Suspense>
      )}

      {/* ==================== STUDENT SUMMARY NOTE MODAL (RANGKUMAN MATERI) ==================== */}
      {isSummaryOpen && (
        <Suspense fallback={null}>
          <SummaryNoteModal
            isOpen={isSummaryOpen}
            chapter={activeChapter}
            onClose={() => setIsSummaryOpen(false)}
          />
        </Suspense>
      )}

      {/* ==================== GENERATOR LKPD & RUBRIK KURIKULUM MERDEKA ==================== */}
      {isLkpdOpen && (
        <Suspense fallback={null}>
          <LkpdGeneratorModal
            isOpen={isLkpdOpen}
            initialChapter={activeChapter}
            rosters={rosters}
            activeClassName={activeAttendanceRoster?.className}
            adminSettings={adminSettings}
            onClose={() => setIsLkpdOpen(false)}
          />
        </Suspense>
      )}

      {/* ==================== REKAP KEHADIRAN BULANAN & LAPORAN WALI KELAS ==================== */}
      {isMonthlyReportOpen && (
        <Suspense fallback={null}>
          <MonthlyAttendanceReportModal
            isOpen={isMonthlyReportOpen}
            rosters={rosters}
            initialClassId={activeAttendanceRoster?.id ?? rosters[0]?.id ?? ''}
            attendanceMap={attendanceMap}
            adminSettings={adminSettings}
            onClose={() => setIsMonthlyReportOpen(false)}
          />
        </Suspense>
      )}

      {/* ==================== MODE REFLEKSI 2 MENIT & JURNAL MENGAJAR OTOMATIS ==================== */}
      {isExitTicketOpen && (
        <Suspense fallback={null}>
          <ExitTicketModal
            isOpen={isExitTicketOpen}
            chapter={activeChapter}
            rosters={rosters}
            activeClassId={activeAttendanceRoster?.id ?? rosters[0]?.id ?? ''}
            adminSettings={adminSettings}
            attendanceMap={attendanceMap}
            characterPointEvents={characterPointEvents}
            lastDebateTopic={lastDebateTopic}
            onSaveTeachingJournal={handleSaveTeachingJournal}
            isLive={isLive}
            assistantName={activeRobots === 'both' ? 'JOE & JORA' : assistantUpper}
            onGuideWithRobot={(promptText) => {
              void live.sendJarvisCommand(promptText);
            }}
            onClose={() => setIsExitTicketOpen(false)}
          />
        </Suspense>
      )}

      {/* ==================== POIN KEAKTIFAN & LENCANA KARAKTER PANCASILA ==================== */}
      {isCharacterPointsOpen && (
        <Suspense fallback={null}>
          <CharacterPointsModal
            isOpen={isCharacterPointsOpen}
            rosters={rosters}
            activeClassId={activeAttendanceRoster?.id ?? rosters[0]?.id ?? ''}
            events={characterPointEvents}
            onAwardPoints={handleAwardCharacterPoints}
            onDeleteEvent={handleDeleteCharacterPointEvent}
            onClose={() => setIsCharacterPointsOpen(false)}
          />
        </Suspense>
      )}

      {/* ==================== SERTIFIKAT / PIAGAM SISWA TELADAN PANCASILA ==================== */}
      {isCertificateModalOpen && (
        <Suspense fallback={null}>
          <StudentCertificateModal
            isOpen={isCertificateModalOpen}
            rosters={rosters}
            activeClassId={activeAttendanceRoster?.id ?? rosters[0]?.id ?? ''}
            characterPointEvents={characterPointEvents}
            attendanceMap={attendanceMap}
            adminSettings={adminSettings}
            onLaunchStageCeremony={handleLaunchStageCeremony}
            onClose={() => setIsCertificateModalOpen(false)}
          />
        </Suspense>
      )}

      {/* ==================== CELEBRATION TOAST POIN KARAKTER ==================== */}
      {awardCelebration && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-40 pointer-events-none px-4 w-full max-w-md">
          <div className="rounded-2xl bg-slate-950/95 border border-amber-400/60 shadow-2xl px-4 py-3 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-400/50 flex items-center justify-center shrink-0">
              <Award className="w-5 h-5 text-amber-300" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-extrabold text-white truncate">
                  {awardCelebration.studentName} · {awardCelebration.className}
                </p>
                <span className="text-xs font-black text-amber-300 shrink-0">
                  +{awardCelebration.points} Poin
                </span>
              </div>
              <p className="text-[11px] font-semibold text-emerald-300 truncate">
                Lencana {awardCelebration.badgeLabel}
              </p>
              <p className="text-[11px] text-slate-400 truncate">{awardCelebration.reason}</p>
            </div>
          </div>
        </div>
      )}

      {/* ==================== ADMIN DASHBOARD PAK GURU ASARI MODAL ==================== */}
      {isAdminDashboardOpen && (
        <Suspense fallback={null}>
          <AdminDashboardModal
            isOpen={isAdminDashboardOpen}
            unlockedByRobotVoice={adminUnlockedByRobotVoice}
            onClose={() => {
              setIsAdminDashboardOpen(false);
              setAdminUnlockedByRobotVoice(false);
            }}
            user={user}
            isSigningIn={isSigningIn}
            authNotice={authNotice}
            onSignIn={handleGoogleSignIn}
            onSignOut={handleGoogleSignOut}
            adminSettings={adminSettings}
            onSaveAdminSettings={handleSaveAdminSettings}
            rosters={rosters}
            attendanceMap={attendanceMap}
            onImportBackup={handleImportBackup}
            voiceProfile={voiceProfile}
            voiceProfileActive={Boolean(voiceProfile)}
            onSaveVoiceProfile={(nextProfile) => {
              setVoiceProfile(nextProfile);
              saveTeacherVoiceProfile(nextProfile);
              live.syncJarvisContext(
                rosters,
                isAttendanceOpen && activeAttendanceRoster ? activeAttendanceRoster.className : null,
                nextProfile
              );
            }}
            autoSync={autoSync}
            isDockCollapsed={isDockCollapsed}
            onToggleAutoSync={setAutoSync}
            onToggleDockCollapsed={(collapsed) => {
              setIsDockCollapsed(collapsed);
              setIsBottomControlVisible(!collapsed);
            }}
            onOpenRosterManager={() => setIsRosterModalOpen(true)}
            onOpenAttendanceForClass={(classId) => {
              setActiveAttendanceClassId(classId);
              activeAttendanceClassIdRef.current = classId;
              setIsSlideOpen(false);
              setIsAttendanceOpen(true);
            }}
            onOpenVoiceEnrollment={() => setIsVoiceModalOpen(true)}
            onOpenSlideBoard={() => {
              setIsAttendanceOpen(false);
              setIsSlideOpen(true);
            }}
            onOpenRemotePairing={() => setIsRemoteModalOpen(true)}
            connectedRemotes={connectedRemotes}
            hostRoomCode={hostRoomCode}
            onOpenAnalysis={() => setIsAnalysisOpen(true)}
            onOpenSummary={() => setIsSummaryOpen(true)}
            onOpenMonthlyReport={() => setIsMonthlyReportOpen(true)}
            onOpenLkpdGenerator={() => setIsLkpdOpen(true)}
            onOpenGuide={() => setIsGuideOpen(true)}
            onOpenRoleplayTheater={() => {
              if (activeRobots !== 'both') {
                void handleSummonRobot('both', false);
              }
              setIsSlideOpen(false);
              setIsAttendanceOpen(false);
              setIsDebateMiniOpen(false);
              setIsQuickMusicPickerOpen(false);
              setStageCeremonyRecipient(null);
              setRoleplayInitialCaseId(null);
              setIsRoleplayTheaterOpen(true);
            }}
            onOpenStudentCertificate={() => setIsCertificateModalOpen(true)}
            onOpenGradebook={handleOpenGradebook}
            onOpenStudentCards={() => setIsStudentCardsOpen(true)}
            onOpenSummativeQrManager={handleOpenSummativeQrManager}
            isLive={isLive}
            isConnecting={isConnecting}
            activeRobots={activeRobots}
            onActivateLive={() => void handleActivateJoeJarvis()}
            onStopLive={live.stopSession}
            onToggleOpeningMusic={handleToggleOpeningMusic}
            onOpenCurriculum={() => setIsDashboardOpen(true)}
            onOpenExitTicket={() => setIsExitTicketOpen(true)}
            onOpenIceBreaking={() => {
              setActiveIceBreakingVideoId(null);
              setIsIceBreakingOpen(true);
            }}
            onOpenInspirationGallery={() => setIsInspirationGalleryOpen(true)}
            onOpenPublicSpeaking={() => setIsPublicSpeakingOpen(true)}
            onCurriculumGenerated={() => setCurriculumRefreshNonce((n) => n + 1)}
            musicSettings={musicSettings}
            activeMusicTrack={activeMusicTrack}
            isMusicPlaying={isOpeningMusicPlaying}
            onUpdateMusicSettings={updateMusicSettings}
            onTogglePlayMusicTrack={handleAdminToggleMusicTrack}
            onStopMusic={handleStopMusic}
            customMusicTracks={customMusicTracks}
            onUploadCustomMusicTrack={handleUploadCustomMusicTrack}
            onDeleteCustomMusicTrack={handleDeleteCustomMusicTrack}
            customStageBackgrounds={customStageBackgrounds}
            activeStageBackgroundId={activeStageBackgroundId}
            onSelectStageBackground={handleSelectStageBackground}
            onUploadCustomStageBackground={handleUploadCustomStageBackground}
            onDeleteCustomStageBackground={handleDeleteCustomStageBackground}
            activeClassId={activeAttendanceRoster?.id ?? rosters[0]?.id ?? ''}
            activeChapter={activeChapter}
            characterPointEvents={characterPointEvents}
            teachingJournals={teachingJournals}
            lastDebateTopic={lastDebateTopic}
            onAwardCharacterPoints={handleAwardCharacterPoints}
            onDeleteCharacterPointEvent={handleDeleteCharacterPointEvent}
            onSaveTeachingJournal={handleSaveTeachingJournal}
            onDeleteTeachingJournal={handleDeleteTeachingJournal}
          />
        </Suspense>
      )}

      {/* ==================== KARTU AKSES RUANG MURID 3D JOE & JORA ==================== */}
      {isStudentCardsOpen && (
        <Suspense fallback={null}>
          <StudentAccessCardsModal
            isOpen={isStudentCardsOpen}
            onClose={() => setIsStudentCardsOpen(false)}
            rosters={rosters}
            initialClassId={activeAttendanceRoster?.id ?? rosters[0]?.id ?? ''}
            schoolName={adminSettings.schoolName}
            teacherName={adminSettings.teacherName}
            academicYear={adminSettings.academicYear}
            activeSemester={adminSettings.activeSemester}
            teacherId={user?.uid || 'local_teacher'}
            accessCodeMap={studentAccessCodes}
            customNoteMap={studentCustomNotes}
            attendanceMap={attendanceMap}
            characterPointEvents={characterPointEvents}
            formativeRecords={formativeRecords}
            summativeMap={summativeMap}
            summativeWeights={summativeWeights}
            onRegenerateCode={handleRegenerateStudentCode}
            onSaveCustomNote={handleSaveStudentCustomNote}
            onShowToast={showPortalToast}
          />
        </Suspense>
      )}

      {/* ==================== UJIAN SUMATIF QR, TUGAS RUBRIK 1-KLIK & INSPIRASI ==================== */}
      {isSummativeQrOpen && (
        <Suspense fallback={null}>
          <SummativeQrExamManagerModal
            isOpen={isSummativeQrOpen}
            initialTab={summativeQrInitialTab}
            onClose={() => setIsSummativeQrOpen(false)}
            rosters={rosters}
            initialClassId={activeAttendanceRoster?.id ?? rosters[0]?.id ?? ''}
            academicYear={adminSettings.academicYear}
            activeSemester={adminSettings.activeSemester}
            teacherName={adminSettings.teacherName}
            summativeMap={summativeMap}
            onSaveSummativeRecord={handleSaveSummativeRecord}
            onSyncStudentsToPortal={handleSyncStudentsToPortal}
            onShowToast={showPortalToast}
          />
        </Suspense>
      )}

      {/* ==================== DASHBOARD INSPIRASI RUANG MURID (AKTIVITAS BERBAGI MURID) ==================== */}
      {isInspirationGalleryOpen && (
        <div
          className="fixed inset-0 z-50 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label="Dashboard Inspirasi Ruang Murid"
        >
          <Suspense fallback={null}>
            <PublicInspirationGalleryView
              schoolName={adminSettings.schoolName}
              teacherName={adminSettings.teacherName}
              academicYear={adminSettings.academicYear}
              activeSemester={adminSettings.activeSemester}
              backLabel="Tutup"
              onBackToPortal={() => setIsInspirationGalleryOpen(false)}
            />
          </Suspense>
        </div>
      )}

      {/* ==================== PORTAL TOAST NOTIFICATION ==================== */}
      {portalToastMsg && (
        <div className="fixed top-16 right-4 z-[60] max-w-sm rounded-xl bg-slate-900/95 border border-sky-400/50 px-4 py-3 text-xs sm:text-sm font-semibold text-white shadow-2xl backdrop-blur-md">
          {portalToastMsg}
        </div>
      )}

      {/* ==================== FLOATING MUSIC & DANCE STYLE CONTROLS ==================== */}
      {!isIceBreakingOpen &&
        !isGradebookOpen &&
        !isSlideFullscreen && (
        <div className="fixed bottom-4 right-4 z-30 flex flex-col items-end gap-2">
          <div className="flex items-center gap-2">
            {/* Active listening toggle shown only while triple-tap voice command is open during music */}
            {isOpeningMusicPlaying && isMusicDuckedForVoice && (
              <button
                type="button"
                onClick={cancelMusicVoiceListening}
                title="Kembali ke mode joget 17 gaya"
                className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-full bg-emerald-600/95 hover:bg-emerald-500 text-white border border-emerald-300/60 shadow-lg text-xs font-bold transition-colors cursor-pointer"
              >
                <Mic className="w-3.5 h-3.5" />
                <span>Mendengarkan · Lanjut Joget</span>
              </button>
            )}

            {/* Centered Poster Song Playlist Toggle */}
            <button
              type="button"
              onClick={() => {
                setIsQuickMusicPickerOpen((open) => {
                  const next = !open;
                  if (next) {
                    setIsSlideOpen(false);
                    setIsAttendanceOpen(false);
                    setIsDebateMiniOpen(false);
                    if (activeRobotsRef.current !== 'both') {
                      void handleSummonRobotRef.current?.('both', false);
                    }
                  }
                  return next;
                });
              }}
              aria-label="Pilih daftar lagu daerah Buol"
              title="Daftar Lagu Daerah Buol (5 Lagu Berposter)"
              className={`inline-flex items-center justify-center w-10 h-10 rounded-full border transition-colors cursor-pointer shadow-lg ${
                isQuickMusicPickerOpen
                  ? 'bg-amber-500/25 text-amber-200 border-amber-400/70'
                  : 'bg-slate-950/85 hover:bg-slate-900 text-slate-300 hover:text-white border-slate-800/90'
              }`}
            >
              <ListMusic className="w-4 h-4" />
            </button>

            {/* Glowing Music Logo + Floating Musical Notes & Flower Petals */}
            <div className="relative">
              {isOpeningMusicPlaying && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -inset-4 overflow-visible"
                >
                  {[
                    { kind: 'note', sym: '♪', left: '12%', delay: '0s', dur: '2.6s', dx: '-16px', rot: '-20deg', color: 'text-amber-300' },
                    { kind: 'petal', left: '30%', delay: '0.45s', dur: '3.0s', dx: '14px', rot: '42deg', fill: '#fbbf24' },
                    { kind: 'note', sym: '♫', left: '54%', delay: '0.9s', dur: '2.8s', dx: '18px', rot: '18deg', color: 'text-pink-300' },
                    { kind: 'petal', left: '72%', delay: '1.35s', dur: '3.2s', dx: '-12px', rot: '-38deg', fill: '#f472b6' },
                    { kind: 'note', sym: '♩', left: '22%', delay: '1.75s', dur: '2.7s', dx: '-20px', rot: '26deg', color: 'text-sky-300' },
                    { kind: 'petal', left: '62%', delay: '2.1s', dur: '2.9s', dx: '22px', rot: '50deg', fill: '#fcd34d' },
                    { kind: 'note', sym: '♪', left: '44%', delay: '2.45s', dur: '3.1s', dx: '-8px', rot: '-16deg', color: 'text-amber-200' },
                    { kind: 'petal', left: '80%', delay: '0.2s', dur: '3.3s', dx: '16px', rot: '-46deg', fill: '#fda4af' },
                  ].map((p, idx) => (
                    <span
                      key={idx}
                      className={`music-particle absolute bottom-5 select-none ${
                        p.kind === 'note' ? `text-sm font-black ${p.color}` : ''
                      }`}
                      style={
                        {
                          left: p.left,
                          '--delay': p.delay,
                          '--dur': p.dur,
                          '--drift-x': p.dx,
                          '--spin-deg': p.rot,
                        } as React.CSSProperties
                      }
                    >
                      {p.kind === 'note' ? (
                        p.sym
                      ) : (
                        <svg width="11" height="14" viewBox="0 0 12 16" fill="none">
                          <path
                            d="M6 1C9.5 4.2 11 8.5 6 15C1 8.5 2.5 4.2 6 1Z"
                            fill={p.fill}
                            fillOpacity="0.92"
                          />
                        </svg>
                      )}
                    </span>
                  ))}
                </div>
              )}

              <button
                type="button"
                onClick={handleToggleOpeningMusic}
                aria-label={
                  isOpeningMusicPlaying
                    ? `Matikan ${getMusicTrackById(activeMusicTrack, customMusicTracks).title}`
                    : `Putar ${getMusicTrackById(musicSettings.defaultTrack, customMusicTracks).title}`
                }
                title={
                  isOpeningMusicPlaying
                    ? `Matikan ${getMusicTrackById(activeMusicTrack, customMusicTracks).title}`
                    : `Putar ${getMusicTrackById(musicSettings.defaultTrack, customMusicTracks).title}`
                }
                className={`relative inline-flex items-center justify-center w-11 h-11 rounded-full border transition-all cursor-pointer ${
                  isOpeningMusicPlaying
                    ? 'bg-amber-400/20 hover:bg-amber-400/30 text-amber-300 border-amber-400 shadow-[0_0_22px_rgba(251,191,36,0.6)]'
                    : 'bg-slate-950/85 hover:bg-slate-900 text-slate-600 hover:text-slate-400 border-slate-800/90 shadow-lg'
                }`}
              >
                <Music
                  className={`w-5 h-5 transition-all ${
                    isOpeningMusicPlaying
                      ? 'drop-shadow-[0_0_8px_rgba(251,191,36,0.95)]'
                      : 'opacity-60'
                  }`}
                />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
