import { useCallback, useEffect, useRef, useState } from 'react';
import type { ChapterData, ChapterSlide, RobotTaskMode } from '../data/curriculum';
import type { IceBreakingGame } from '../data/iceBreaking';
import type { ClassRoster } from '../data/classroomData';
import type { RobotAnimationState } from '../components/RobotStage3D';
import {
  buildAutoCameraCheckPrompt,
  buildIceBreakingStartPrompt,
  buildSlideNarrationPrompt,
  buildStudentFrontCheckPrompt,
  buildSystemInstruction,
  type AssistantCastMode,
  type AssistantCharacter,
  type SlideTeachingRole,
} from '../lib/prompts';

import {
  extractVoiceFrameFeatures,
  getThresholdForSensitivity,
  hasLiveHumanSpeechDynamics,
  isSingleFrameConsistentWithProfile,
  matchVoiceFramesToProfile,
  type TeacherVoiceProfile,
  type VoiceFrameFeatures,
} from '../lib/voicePrint';
import {
  analyzeSpeechSentiment,
  detectUserQuestionThinking,
  type RobotFacialMood,
} from '../lib/speechSentiment';
import { formatWitaTime } from '../lib/witaTime';
import {
  createMicCapture,
  createPcmStreamPlayer,
  float32ToPcm16ArrayBuffer,
  resampleFloat32,
  type MicCaptureHandle,
  type PcmStreamPlayer,
} from '../lib/liveAudioEngine';

export interface TranscriptTurn {
  id: string;
  speaker: 'guru' | 'siswa';
  text: string;
  timestamp: string;
}

export type LiveConnectionStatus = 'idle' | 'connecting' | 'live' | 'error';

export interface LiveToolCall {
  id: string;
  name: string;
  args: Record<string, unknown>;
}

interface UsePakGuruLiveOptions {
  chapter: ChapterData;
  taskMode: RobotTaskMode;
  slides: ChapterSlide[];
  activeSlideIndex: number; // 0..6
  autoSync: boolean;
  activeGame: IceBreakingGame | null;
  rosters: ClassRoster[];
  activeAttendanceClass: string | null;
  voiceProfile: TeacherVoiceProfile | null;
  slideRole: SlideTeachingRole;
  isSlideOpen: boolean;
  isPrayerLeaderActive?: boolean;
  activeCharacter?: AssistantCharacter;
  castMode?: AssistantCastMode;
  isBackgroundMusicPlaying?: boolean;
  isMusicDuckedForVoice?: boolean;
  onAdvanceSlide: (nextIndex: number) => void;
  onHighlightPoint: (pointIndex: number | null) => void;
  onExecuteToolCall: (call: LiveToolCall) => Record<string, unknown>;
  onAddressedRobotChange?: (character: AssistantCharacter) => void;
  onDualSpeakerHandoff?: (character: AssistantCharacter, userMessage: string) => void;
}

const normalizeStretchedText = (text: string): string =>
  text
    .toLowerCase()
    .replace(/([a-z])\1+/g, '$1')
    .replace(/['’`-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const ADDRESSED_JORA_REGEX =
  /\b(?:jo\s*rah?|joe\s*rah?|jow\s*rah?|ju\s*rah?|jo\s*lah?|djo\s*rah?|jho\s*rah?|jor\s*ah?|jora[hnkg]?|juarah?|jura[hn]?|juroh?|joro[hn]?|jola[hn]?|joera|jowra|jiora|giora|djora|jhora|yora[hn]?|zora[hn]?)\b/i;
const KEYWORD_FOR_JORA_REGEX =
  /\b(?:untuk|buat|kepada|ke|bicara|ngobrol|tanya|giliran|silakan|silahkan|oke|ok|coba|tolong|hai|hay|hei|hi|hey|halo|helo|robot|suara|ganti\s+ke|panggil)\s+(?:dengan\s+|sama\s+|ke\s+)?(?:jo\s*rah?|joe\s*rah?|jora[hnkg]?|jola[hn]?|joro[hn]?|juarah?|yora[hn]?|zora[hn]?|djora|jhora|giora)\b/i;
const KEYWORD_FOR_JOE_REGEX =
  /\b(?:untuk|buat|kepada|ke|bicara|ngobrol|tanya|giliran|silakan|silahkan|oke|ok|coba|tolong|hai|hay|hei|hi|hey|halo|helo|robot|suara|ganti\s+ke|panggil|bang|mas)\s+(?:dengan\s+|sama\s+|ke\s+)?(?:joe|jou|jow|joh|djoe|djo|jhoe|jho|zoe|jo|gio|yo|ju|ijo)\b(?!\s*(?:rah?|lah?|roh?)\b)/i;
const ADDRESSED_JOE_REGEX =
  /\b(?:joe|jou|jow|joh|djoe|djo|jhoe|jho|zoe|haijoe|heijoe|halojoe|haijo|heijo|halojo|untukjoe)\b(?!\s*(?:rah?|lah?|roh?)\b)|\b(?:hai|hay|hei|hi|hey|halo|helo|untuk|buat|bicara|giliran|tanya|tolong|robot|coba|nah|kalau|menurut|silakan|oke|bang|mas)\s+(?:ke\s+|sama\s+|dengan\s+)?(?:jo|gio|yo|ju)\b(?!\s*(?:rah?|lah?|roh?)\b)|^\s*jo\b(?!\s*(?:rah?|lah?|roh?)\b)/i;
// ONLY skip dual-speaker routing when Pak Guru is summoning/hiding BOTH or using general stage commands
// Note: Addressing a specific robot to rest ("JOE silakan istirahat" / "JORA silakan istirahat") IS allowed
// to route directly to that robot so JOE/JORA himself says goodbye gracefully before stepping off screen!
const DUAL_STAGE_SUMMON_REGEX =
  /\b(sembunyikan\s+(?:robot|keduanya|semua)|keduanya\s+(?:silakan\s+|silahkan\s+|boleh\s+)?(?:sembunyi|istirahat|undur\s+diri|keluar)|kosongkan\s+panggung|panggil(?:kan)?\s+(?:rekanmu|temanmu|keduanya|dua[\s-]*duanya)|(?:tampilkan|munculkan|hanya|cuma)\s+(?:joe|jora)\s+(?:saja|aja|sendiri)|(?:tampilkan|munculkan)\s+(?:keduanya|dua[\s-]*duanya)|(?:ber)?tukar\s+(?:tempat|posisi))\b/i;

const MUSIC_COMMAND_REGEX =
  /\b(musik|lagu|bvuoyo|buoyo|buyo|lripu|ripu|morindo|morindu|merindu|marindo|murindo|gigile|gigil|gigi\s*le|gegile|joget|nyanyi|bernyanyi)\b/i;
const MUSIC_STOP_REGEX =
  /\b(matikan|hentikan|berhenti|diamkan|stop|tutup|pause)\b/i;
const EXPLICIT_HIDE_ROBOT_REGEX =
  /\b(sembunyi|sembunyikan|hilang|hilangkan|kosongkan\s+panggung|pergi|tutup\s+robot|keluar\s+panggung|hilang\s+dari\s+layar|istirahat|istirahatkan|turun\s+panggung|tinggalkan\s+panggung|mundur\s+dari\s+layar|undur\s+diri|pamit)\b/i;
const EXPLICIT_SOLO_REPLACE_REGEX =
  /\b(?:hanya|cuma)\s+(?:joe|jora|jo)\b|\b(?:joe|jora|jo)\s+(?:saja|aja|sendiri)\b|\b(?:ganti|tukar)\s+(?:ke|dengan|sama)\s+(?:joe|jora)\b|\b(?:joe|jora|jo)\b(?:[\s,]+(?:silakan|silahkan|boleh|tolong|mohon|harap|coba|bisa|sudah|dulu|ya|saja|aja)){0,3}[\s,]+(?:sembunyi|sembunyikan|istirahat|undur\s+diri|mundur|keluar|pergi|hilang|pulang|turun|pamit)\b|\b(?:sembunyikan|hilangkan|keluarkan|istirahatkan|suruh\s+(?:pergi|keluar|istirahat|sembunyi|pulang|mundur|undur\s+diri))\s+(?:si\s+)?(?:joe|jora)\b/i;
const CLOSE_SLIDE_MATERIAL_REGEX =
  /\b(?:tutup|tutupi|tutupkan|close|sembunyikan|hilangkan|keluar\s+dari|selesai(?:kan)?)\s+(?:semua\s+)?(?:papan\s+)?(?:slide(?:\s+materi)?|materi(?:\s+slide|\s+khusus|\s+public\s+speaking)?|rangkuman(?:\s+materi)?|presentasi|public\s+speaking)\b|\b(?:slide(?:\s+materi)?|papan\s+slide|materi(?:\s+ini)?|presentasi)\s+(?:ini\s+)?(?:tolong\s+)?(?:di)?tutup\b/i;

// Detects when a non-teacher voice is giving an ACTUAL instruction/command to JOE or JORA
// (as opposed to casual classroom chatter, murmurs, or unclear ambient sounds, which are silently ignored).
const NON_TEACHER_INSTRUCTION_REGEX =
  /\b(?:joe|jora|jow|juara|djoe|djora|robot)\b|\b(?:buka|tutup|mulai|putar|nyalakan|matikan|hentikan|tampilkan|munculkan|sembunyikan|panggil|pilih|ganti|ubah|lanjut(?:kan)?|geser|balik|tukar|beri(?:kan)?|kasih|tambah(?:kan)?|catat|absen(?:si)?|presensi|materi|slide|rangkuman|musik|lagu|video|youtube|kuis|debat|sandiwara|roleplay|ice\s*breaking|dashboard|admin|standby|joget|doa|timer|kamera|sertifikat|nilai|lkpd|inspirasi|jelaskan|ceritakan|istirahat|undur\s+diri)\b/i;

// Keep JOE and JORA names cleanly separated:
// Only a bare trailing "...jo" at the very end of a streaming transcript is marked 'low' confidence
// (so "Jo...ra" has ~160ms to finish); explicit "joe" or "jo <next word>" routes to JOE immediately!
function detectAddressedRobotWithConfidence(
  text: string
): { target: AssistantCharacter; confidence: 'high' | 'low' } | null {
  const cleaned = normalizeStretchedText(text);
  if (!cleaned) return null;
  if (DUAL_STAGE_SUMMON_REGEX.test(cleaned)) return null;

  const joeConfidence: 'high' | 'low' = /\bjo$/i.test(cleaned) ? 'low' : 'high';

  // Priority 1: Explicit keyword routing ("Untuk JOE ...", "Halo JORA ...", etc.)
  const kwJora = KEYWORD_FOR_JORA_REGEX.exec(cleaned);
  const kwJoe = KEYWORD_FOR_JOE_REGEX.exec(cleaned);
  if (kwJora && !kwJoe) return { target: 'jora', confidence: 'high' };
  if (kwJoe && !kwJora) return { target: 'joe', confidence: joeConfidence };
  if (kwJora && kwJoe) {
    const joeFirst = kwJoe.index <= kwJora.index;
    return {
      target: joeFirst ? 'joe' : 'jora',
      confidence: joeFirst ? joeConfidence : 'high',
    };
  }

  // Priority 2: Direct name mention
  const joraMatch = ADDRESSED_JORA_REGEX.exec(cleaned);
  const joeMatch = ADDRESSED_JOE_REGEX.exec(cleaned);

  if (joraMatch && !joeMatch) return { target: 'jora', confidence: 'high' };
  if (joeMatch && !joraMatch) return { target: 'joe', confidence: joeConfidence };

  if (joraMatch && joeMatch) {
    const joraIdx = joraMatch.index;
    const joeIdx = joeMatch.index;
    if (joraIdx < joeIdx && joraIdx <= 40) return { target: 'jora', confidence: 'high' };
    if (joeIdx < joraIdx && joeIdx <= 40) return { target: 'joe', confidence: joeConfidence };
  }
  return null;
}

function detectExplicitAddressedRobot(text: string): AssistantCharacter | null {
  return detectAddressedRobotWithConfidence(text)?.target ?? null;
}

// Wake-word detector for "Hai Joe", "Halo Joe", "Hai Jora", "Halo Jora", "Jooraa", etc.
const HAI_JOE_WAKE_REGEX =
  /\b(hai|hay|hei|hi|hey|halo|hallo|hello|untuk|buat|bicara|giliran|tanya|panggil|panggilkan|suruh|ajak|tampilkan|munculkan|sembunyikan|istirahatkan|hanya|cuma|ganti\s+ke|robot)\s*(?:dengan\s+|sama\s+|ke\s+)?(jo+(e|o|u|w|y|h|i)?|djo+(e)?|jho+(e)?|gio|zoe|yo|ju|ijo|hijau|jo+[\s-]*r+a+h?|yora+|zora+|cora+|keduanya|robot)\b|\b(jo+(e|o|u|w|y|h)?|djo+(e)?|jo+[\s-]*r+a+h?|yora+|zora+)\b(?:[\s,]+(?:silakan|silahkan|boleh|tolong|dulu|ya)){0,2}[\s,]+(saja|aja|sendiri|istirahat|undur\s+diri|mundur|sembunyi|panggil|panggilkan|suruh|keluar)\b|\bkosongkan\s+panggung\b|\bhaijo+(e|r+a+)?\b|\bjo+(e|o)?\s+(dan|sama|dengan)\s+jo+r+a+\b|\bjo+r+a+\s+(dan|sama|dengan)\s+jo+(e|o)?\b/i;
// Local standby greeting detector when material is open / robot is in Standby Mode:
const TEACHING_STANDBY_WAKE_REGEX =
  /\b(halo|hallo|hello|hai|hay|hei|hi|hey|untuk|bicara|giliran|selamat\s+(pagi|siang|sore|malam)|permisi|panggil|panggilkan|tampilkan|munculkan)\s+(?:dong\s+|lagi\s+)?(jo+(e|o|u|w|y|h|i)?|djo+(e)?|jho+(e)?|gio|zoe|yo|ijo|hijau|jo+[\s-]*r+a+h?|jo+l+a+h?|jo+r+o+h?|yora+h?|zora+h?|cora+h?|keduanya|robot)\b|\b(halo|hallo|hello|hai|hey|untuk)[\s-]*(jo+e?|jo+r+a+h?)\b|\b(halo|hallo|hello|hai|hey)\s+(jo+(e|o)?\s+(?:dan|sama|dengan)\s+jo+r+a+h?|jo+r+a+h?\s+(?:dan|sama|dengan)\s+jo+(e|o)?)\b/i;

interface BrowserSpeechRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

/**
 * Matches Pak Guru Asari's accumulating spoken text on the active slide
 * against the slide's points sequentially (1..N) to highlight the exact point being explained.
 */
function detectActiveSlidePoint(spokenText: string, slide: ChapterSlide, prevPoint: number): number {
  const lower = spokenText.toLowerCase();
  const total = slide.points.length;
  if (total === 0) return 1;

  // Check explicit point keywords or title phrases from latest point downward
  for (let i = total - 1; i >= 0; i--) {
    const pt = slide.points[i];
    const pointNum = pt.index;
    const numWords =
      pointNum === 1
        ? ['pertama', 'poin satu', 'poin 1', 'contoh satu', 'contoh 1']
        : pointNum === 2
        ? ['kedua', 'poin dua', 'poin 2', 'contoh dua', 'contoh 2']
        : ['ketiga', 'poin tiga', 'poin 3', 'contoh tiga', 'contoh 3'];

    if (numWords.some((kw) => lower.includes(kw))) {
      return Math.max(prevPoint, pointNum);
    }

    // Extract significant words (>4 chars) from point title
    const titleKeywords = pt.title
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 5);

    const matchCount = titleKeywords.filter((w) => lower.includes(w)).length;
    if (titleKeywords.length > 0 && matchCount >= Math.min(2, titleKeywords.length)) {
      return Math.max(prevPoint, pointNum);
    }
  }

  return Math.max(1, prevPoint);
}

export function usePakGuruLive(options: UsePakGuruLiveOptions) {
  const {
    chapter,
    taskMode,
    slides,
    activeSlideIndex,
    autoSync,
    activeGame,
    rosters,
    activeAttendanceClass,
    voiceProfile,
    slideRole,
    isSlideOpen,
    isPrayerLeaderActive = false,
    activeCharacter = 'joe',
    castMode = 'joe',
    isBackgroundMusicPlaying = false,
    isMusicDuckedForVoice = false,
    onAdvanceSlide,
    onHighlightPoint,
    onExecuteToolCall,
    onAddressedRobotChange,
    onDualSpeakerHandoff,
  } = options;

  const [connectionStatus, setConnectionStatus] = useState<LiveConnectionStatus>('idle');
  const [statusMessage, setStatusMessage] = useState<string>(
    'Siap menerima perintah Pak Guru Asari — ucapkan "Hai Joe"'
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isCameraOn, setIsCameraOn] = useState(false);
  const [cameraFacing, setCameraFacing] = useState<'user' | 'environment'>('user');
  const [videoDevices, setVideoDevices] = useState<MediaDeviceInfo[]>([]);
  const [activeDeviceIdx, setActiveDeviceIdx] = useState(0);
  const [robotState, setRobotState] = useState<RobotAnimationState>('standby');
  const [facialMood, setFacialMood] = useState<RobotFacialMood>('neutral');
  const [transcript, setTranscript] = useState<TranscriptTurn[]>([]);
  const [autoSlidePaused, setAutoSlidePaused] = useState(false);
  const [cameraChecking, setCameraChecking] = useState(false);
  const [isJarvisMode, setIsJarvisMode] = useState(true);
  const [isTeachingStandby, setIsTeachingStandby] = useState(false);
  const [wakeWordBanner, setWakeWordBanner] = useState<string | null>(null);

  // Refs synced with latest props to avoid stale closures inside WS / audio callbacks
  const chapterRef = useRef(chapter);
  const taskModeRef = useRef(taskMode);
  const slidesRef = useRef(slides);
  const activeSlideIndexRef = useRef(activeSlideIndex);
  const autoSyncRef = useRef(autoSync);
  const activeGameRef = useRef(activeGame);
  const rostersRef = useRef(rosters);
  const activeAttendanceClassRef = useRef(activeAttendanceClass);
  const voiceProfileRef = useRef(voiceProfile);
  const slideRoleRef = useRef(slideRole);
  const isSlideOpenRef = useRef(isSlideOpen);
  const isPrayerLeaderActiveRef = useRef(isPrayerLeaderActive);
  const activeCharacterRef = useRef<AssistantCharacter>(activeCharacter);
  const castModeRef = useRef<AssistantCastMode>(castMode);
  const isBackgroundMusicPlayingRef = useRef<boolean>(isBackgroundMusicPlaying);
  const isMusicDuckedForVoiceRef = useRef<boolean>(isMusicDuckedForVoice);
  const onFirstTurnCompleteRef = useRef<(() => void) | null>(null);
  const partnerHandoffCallbackRef = useRef<(() => void) | null>(null);
  const partnerHandoffAudioReceivedRef = useRef<boolean>(false);
  const partnerHandoffNudgeTimerRef = useRef<number | null>(null);
  const partnerHandoffTimerRef = useRef<number | null>(null);
  const partnerHandoffFallbackRef = useRef<number | null>(null);
  const isJarvisModeRef = useRef(isJarvisMode);
  const isTeachingStandbyRef = useRef(isTeachingStandby);
  const isMutedRef = useRef(isMuted);
  const isCameraOnRef = useRef(isCameraOn);
  const onAdvanceSlideRef = useRef(onAdvanceSlide);
  const onHighlightPointRef = useRef(onHighlightPoint);
  const onExecuteToolCallRef = useRef(onExecuteToolCall);
  const onAddressedRobotChangeRef = useRef(onAddressedRobotChange);
  onAddressedRobotChangeRef.current = onAddressedRobotChange;
  const onDualSpeakerHandoffRef = useRef(onDualSpeakerHandoff);
  onDualSpeakerHandoffRef.current = onDualSpeakerHandoff;
  const wakeBannerTimerRef = useRef<number | null>(null);
  const wakeAuthorizedUntilRef = useRef<number>(0);
  const voiceVerifiedUntilRef = useRef<number>(0);
  const lastVoiceBannerAtRef = useRef<number>(0);
  const liveVoiceFramesRef = useRef<VoiceFrameFeatures[]>([]);
  const standbyAudioRingRef = useRef<ArrayBuffer[]>([]);
  const speechRecRef = useRef<BrowserSpeechRecognition | null>(null);
  const speechRecRestartTimerRef = useRef<number | null>(null);
  const standbyReturnTimerRef = useRef<number | null>(null);
  const standbyReturnLockedRef = useRef<boolean>(false);
  const lastTurnRanSlideToolRef = useRef<boolean>(false);
  const pendingConfirmedStandbyRef = useRef<boolean>(false);
  const botAskedStandbyConfirmRef = useRef<boolean>(false);
  const studentQuizActiveRef = useRef<{
    studentName: string;
    className: string;
    purpose: string;
  } | null>(null);
  const prevIsSlideOpenRef = useRef<boolean>(isSlideOpen);
  const isSwitchingCharacterRef = useRef<boolean>(false);
  const switchSafetyTimerRef = useRef<number | null>(null);
  const currentUserTurnTranscriptRef = useRef<string>('');
  const pendingHandoffUserMessageRef = useRef<string>('');
  const pendingDualTargetRef = useRef<AssistantCharacter | null>(null);
  const dualRouteDebounceTimerRef = useRef<number | null>(null);
  const hasAudioInCurrentTurnRef = useRef<boolean>(false);
  const handoverTriggeredForTurnRef = useRef<boolean>(false);
  const recentDialogueRef = useRef<Array<{ speaker: string; text: string }>>([]);
  const facialMoodRef = useRef<RobotFacialMood>('neutral');
  const moodResetTimerRef = useRef<number | null>(null);
  const userStoppedSessionRef = useRef<boolean>(false);
  const pendingSessionRefreshRef = useRef<boolean>(false);
  const reconnectAttemptsRef = useRef<number>(0);
  const reconnectTimerRef = useRef<number | null>(null);
  const wsHeartbeatTimerRef = useRef<number | null>(null);
  const wsReconnectTimerRef = useRef<number | null>(null);
  const wsReconnectAttemptsRef = useRef<number>(0);
  const startSessionRef = useRef<
    | ((override?: {
        chapter?: ChapterData;
        taskMode?: RobotTaskMode;
        slideIndex?: number;
        game?: IceBreakingGame | null;
        autoCamera?: boolean;
        jarvisStandby?: boolean;
        customInitialPrompt?: string;
        character?: AssistantCharacter;
        castMode?: AssistantCastMode;
        allowIntroGreeting?: boolean;
        onFirstTurnComplete?: () => void;
        preserveReconnectCount?: boolean;
      }) => Promise<void>)
    | null
  >(null);

  useEffect(() => {
    chapterRef.current = chapter;
  }, [chapter]);
  useEffect(() => {
    activeCharacterRef.current = activeCharacter;
  }, [activeCharacter]);
  useEffect(() => {
    castModeRef.current = castMode;
  }, [castMode]);
  useEffect(() => {
    taskModeRef.current = taskMode;
  }, [taskMode]);
  useEffect(() => {
    slidesRef.current = slides;
  }, [slides]);
  useEffect(() => {
    activeSlideIndexRef.current = activeSlideIndex;
  }, [activeSlideIndex]);
  useEffect(() => {
    autoSyncRef.current = autoSync;
  }, [autoSync]);
  useEffect(() => {
    activeGameRef.current = activeGame;
  }, [activeGame]);
  useEffect(() => {
    rostersRef.current = rosters;
  }, [rosters]);
  useEffect(() => {
    activeAttendanceClassRef.current = activeAttendanceClass;
  }, [activeAttendanceClass]);
  useEffect(() => {
    voiceProfileRef.current = voiceProfile;
  }, [voiceProfile]);
  useEffect(() => {
    slideRoleRef.current = slideRole;
  }, [slideRole]);
  useEffect(() => {
    isSlideOpenRef.current = isSlideOpen;
  }, [isSlideOpen]);
  useEffect(() => {
    isPrayerLeaderActiveRef.current = isPrayerLeaderActive;
  }, [isPrayerLeaderActive]);
  useEffect(() => {
    isJarvisModeRef.current = isJarvisMode;
  }, [isJarvisMode]);
  useEffect(() => {
    isTeachingStandbyRef.current = isTeachingStandby;
  }, [isTeachingStandby]);
  useEffect(() => {
    isBackgroundMusicPlayingRef.current = isBackgroundMusicPlaying;
  }, [isBackgroundMusicPlaying]);
  useEffect(() => {
    isMusicDuckedForVoiceRef.current = isMusicDuckedForVoice;
  }, [isMusicDuckedForVoice]);
  useEffect(() => {
    isMutedRef.current = isMuted;
  }, [isMuted]);
  useEffect(() => {
    isCameraOnRef.current = isCameraOn;
  }, [isCameraOn]);
  useEffect(() => {
    onAdvanceSlideRef.current = onAdvanceSlide;
  }, [onAdvanceSlide]);
  useEffect(() => {
    onHighlightPointRef.current = onHighlightPoint;
  }, [onHighlightPoint]);
  useEffect(() => {
    onExecuteToolCallRef.current = onExecuteToolCall;
  }, [onExecuteToolCall]);

  const flashWakeBanner = useCallback((label: string) => {
    setWakeWordBanner(label);
    if (wakeBannerTimerRef.current !== null) {
      window.clearTimeout(wakeBannerTimerRef.current);
    }
    wakeBannerTimerRef.current = window.setTimeout(() => {
      wakeBannerTimerRef.current = null;
      setWakeWordBanner(null);
    }, 4000);
  }, []);

  const updateFacialMood = useCallback((nextMood: RobotFacialMood) => {
    if (moodResetTimerRef.current !== null) {
      window.clearTimeout(moodResetTimerRef.current);
      moodResetTimerRef.current = null;
    }
    if (facialMoodRef.current !== nextMood) {
      facialMoodRef.current = nextMood;
      setFacialMood(nextMood);
    }
  }, []);

  // Real-time 3D Lip-Sync & 7-Bar LED Equalizer Refs (zero React re-renders)
  const speechLevelRef = useRef<number>(0);
  const eqBandsRef = useRef<number[]>([0, 0, 0, 0, 0, 0, 0]);

  // Core audio/ws/camera refs
  const wsRef = useRef<WebSocket | null>(null);
  const inputAudioCtxRef = useRef<AudioContext | null>(null);
  const outputAudioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const micCaptureRef = useRef<MicCaptureHandle | null>(null);
  const pcmPlayerRef = useRef<PcmStreamPlayer | null>(null);
  const playbackEchoTailUntilRef = useRef<number>(0);
  const postPlaybackNoiseGateUntilRef = useRef<number>(0);
  const teacherPreBufferRef = useRef<ArrayBuffer[]>([]);
  const voiceAnalysisRing16kRef = useRef<Float32Array>(new Float32Array(0));
  const consecutiveMismatchFramesRef = useRef<number>(0);
  const nonTeacherSpokenFramesRef = useRef<number>(0);
  const nonTeacherVoiceFramesRef = useRef<VoiceFrameFeatures[]>([]);
  const nonTeacherFirstFrameAtRef = useRef<number>(0);
  const lastNonTeacherVoiceAtRef = useRef<number>(0);
  const lastPoliteRejectionReplyAtRef = useRef<number>(0);
  const lastVoicedFrameAtRef = useRef<number>(0);
  const lastTeacherToolAuthUntilRef = useRef<number>(0);
  const lastRejectedVoiceBannerAtRef = useRef<number>(0);
  const handledToolCallIdsRef = useRef<Set<string>>(new Set());
  const robotStateRef = useRef<RobotAnimationState>('standby');
  const handleAudioTurnFinishedRef = useRef<() => void>(() => {});
  const analyserRafRef = useRef<number>(0);

  useEffect(() => {
    robotStateRef.current = robotState;
  }, [robotState]);

  const isAudioPlaying = useCallback(() => {
    return Boolean(pcmPlayerRef.current?.isPlaying());
  }, []);

  // Turn & slide synchronization refs
  const serverTurnDoneRef = useRef<boolean>(false);
  const autoSlidePausedRef = useRef<boolean>(false);
  const currentSlideSpokenRef = useRef<string>('');
  const currentHighlightPointRef = useRef<number>(1);
  const studentBufferRef = useRef<string>('');
  const guruBufferRef = useRef<string>('');
  const cameraCheckTimerRef = useRef<number | null>(null);
  const frontQuizTimerRef = useRef<number | null>(null);
  const pendingFrontQuizRef = useRef<{
    studentName: string;
    studentNumber: number;
    className: string;
    chapterTitle: string;
    grade: number;
    topicFocus?: string;
    checksRemaining: number;
  } | null>(null);
  const slideAdvanceTimerRef = useRef<number | null>(null);

  // Camera video stream refs
  const videoElRef = useRef<HTMLVideoElement | null>(null);
  const cameraStreamRef = useRef<MediaStream | null>(null);
  const videoIntervalRef = useRef<number | null>(null);
  const captureCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const stopLocalWakeListener = useCallback(() => {
    if (speechRecRestartTimerRef.current !== null) {
      window.clearTimeout(speechRecRestartTimerRef.current);
      speechRecRestartTimerRef.current = null;
    }
    if (speechRecRef.current) {
      try {
        speechRecRef.current.onresult = null;
        speechRecRef.current.onerror = null;
        speechRecRef.current.onend = null;
        speechRecRef.current.abort();
      } catch {
        // ignore speech recognition stop error
      }
      speechRecRef.current = null;
    }
  }, []);

  const clearScheduledTimers = useCallback(() => {
    if (cameraCheckTimerRef.current !== null) {
      window.clearTimeout(cameraCheckTimerRef.current);
      cameraCheckTimerRef.current = null;
    }
    if (frontQuizTimerRef.current !== null) {
      window.clearTimeout(frontQuizTimerRef.current);
      frontQuizTimerRef.current = null;
    }
    if (slideAdvanceTimerRef.current !== null) {
      window.clearTimeout(slideAdvanceTimerRef.current);
      slideAdvanceTimerRef.current = null;
    }
    if (standbyReturnTimerRef.current !== null) {
      window.clearTimeout(standbyReturnTimerRef.current);
      standbyReturnTimerRef.current = null;
    }
    if (partnerHandoffTimerRef.current !== null) {
      window.clearTimeout(partnerHandoffTimerRef.current);
      partnerHandoffTimerRef.current = null;
    }
    if (partnerHandoffNudgeTimerRef.current !== null) {
      window.clearTimeout(partnerHandoffNudgeTimerRef.current);
      partnerHandoffNudgeTimerRef.current = null;
    }
    if (partnerHandoffFallbackRef.current !== null) {
      window.clearTimeout(partnerHandoffFallbackRef.current);
      partnerHandoffFallbackRef.current = null;
    }
    if (switchSafetyTimerRef.current !== null) {
      window.clearTimeout(switchSafetyTimerRef.current);
      switchSafetyTimerRef.current = null;
    }
    if (moodResetTimerRef.current !== null) {
      window.clearTimeout(moodResetTimerRef.current);
      moodResetTimerRef.current = null;
    }
    if (reconnectTimerRef.current !== null) {
      window.clearTimeout(reconnectTimerRef.current);
      reconnectTimerRef.current = null;
    }
    if (wsHeartbeatTimerRef.current !== null) {
      window.clearInterval(wsHeartbeatTimerRef.current);
      wsHeartbeatTimerRef.current = null;
    }
    if (wsReconnectTimerRef.current !== null) {
      window.clearTimeout(wsReconnectTimerRef.current);
      wsReconnectTimerRef.current = null;
    }
    if (dualRouteDebounceTimerRef.current !== null) {
      window.clearTimeout(dualRouteDebounceTimerRef.current);
      dualRouteDebounceTimerRef.current = null;
    }
    setCameraChecking(false);
  }, []);

  const stopAllPlayback = useCallback(() => {
    pcmPlayerRef.current?.clear();
    playbackEchoTailUntilRef.current = 0;
    speechLevelRef.current = 0;
    eqBandsRef.current = [0, 0, 0, 0, 0, 0, 0];
  }, []);

  const flushTranscriptBuffers = useCallback(() => {
    const nowLabel = formatWitaTime(new Date(), true);
    const newTurns: TranscriptTurn[] = [];
    if (studentBufferRef.current.trim()) {
      const studentText = studentBufferRef.current.trim();
      newTurns.push({
        id: `s-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        speaker: 'siswa',
        text: studentText,
        timestamp: nowLabel,
      });
      recentDialogueRef.current = [
        ...recentDialogueRef.current.slice(-7),
        { speaker: 'Pak Guru / Siswa', text: studentText },
      ];
      studentBufferRef.current = '';
    }
    if (guruBufferRef.current.trim()) {
      const botText = guruBufferRef.current.trim();
      const botLabel = activeCharacterRef.current === 'jora' ? 'JORA' : 'JOE';
      newTurns.push({
        id: `g-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        speaker: 'guru',
        text: botText,
        timestamp: nowLabel,
      });
      recentDialogueRef.current = [
        ...recentDialogueRef.current.slice(-7),
        { speaker: botLabel, text: botText },
      ];
      guruBufferRef.current = '';
    }
    if (newTurns.length > 0) {
      setTranscript((prev) => [...prev.slice(-90), ...newTurns]);
    }
  }, []);

  // Capture one crisp JPEG frame from live camera and send via WebSocket
  const captureAndSendCameraFrame = useCallback((): boolean => {
    const video = videoElRef.current;
    const ws = wsRef.current;
    if (!video || !ws || ws.readyState !== WebSocket.OPEN) return false;
    if (video.readyState < 2 || video.videoWidth === 0 || video.videoHeight === 0) return false;

    if (!captureCanvasRef.current) {
      captureCanvasRef.current = document.createElement('canvas');
    }
    const canvas = captureCanvasRef.current;
    const targetW = 480;
    const targetH = Math.round((video.videoHeight / video.videoWidth) * targetW) || 360;
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return false;

    ctx.drawImage(video, 0, 0, targetW, targetH);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.72);
    const base64 = dataUrl.split(',')[1];
    if (!base64) return false;

    ws.send(JSON.stringify({ type: 'video', data: base64 }));
    return true;
  }, []);

  // Attach MediaStream to <video> whenever video element mounts or camera starts
  const attachVideoElement = useCallback((el: HTMLVideoElement | null) => {
    videoElRef.current = el;
    if (el && cameraStreamRef.current) {
      if (el.srcObject !== cameraStreamRef.current) {
        el.srcObject = cameraStreamRef.current;
      }
      el.muted = true;
      el.playsInline = true;
      void el.play().catch(() => {
        // autoplay handled cleanly
      });
    }
  }, []);

  const stopCamera = useCallback(() => {
    if (videoIntervalRef.current !== null) {
      window.clearInterval(videoIntervalRef.current);
      videoIntervalRef.current = null;
    }
    if (cameraStreamRef.current) {
      cameraStreamRef.current.getTracks().forEach((track) => track.stop());
      cameraStreamRef.current = null;
    }
    if (videoElRef.current) {
      videoElRef.current.srcObject = null;
    }
    setIsCameraOn(false);
    isCameraOnRef.current = false;
  }, []);

  const startCamera = useCallback(
    async (preferredFacing?: 'user' | 'environment', explicitDeviceId?: string) => {
      try {
        stopCamera();
        const facing = preferredFacing ?? cameraFacing;
        const videoConstraints: MediaTrackConstraints = explicitDeviceId
          ? { deviceId: { exact: explicitDeviceId }, width: { ideal: 640 }, height: { ideal: 480 } }
          : { facingMode: { ideal: facing }, width: { ideal: 640 }, height: { ideal: 480 } };

        const stream = await navigator.mediaDevices.getUserMedia({
          video: videoConstraints,
          audio: false,
        });
        cameraStreamRef.current = stream;
        setIsCameraOn(true);
        isCameraOnRef.current = true;

        // Refresh list of available cameras (front/back/USB webcam)
        try {
          const allDevices = await navigator.mediaDevices.enumerateDevices();
          const cams = allDevices.filter((d) => d.kind === 'videoinput');
          setVideoDevices(cams);
        } catch {
          // ignore enumerateDevices error
        }

        if (videoElRef.current) {
          videoElRef.current.srcObject = stream;
          videoElRef.current.muted = true;
          videoElRef.current.playsInline = true;
          await videoElRef.current.play().catch(() => {});
        }

        // Send 1 FPS JPEG frames while live session is open (Live API rule: <= 1 FPS)
        videoIntervalRef.current = window.setInterval(() => {
          if (wsRef.current?.readyState === WebSocket.OPEN && isCameraOnRef.current) {
            captureAndSendCameraFrame();
          }
        }, 1000);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        setErrorMessage(`Kamera tidak dapat diakses: ${msg}`);
        setIsCameraOn(false);
        isCameraOnRef.current = false;
      }
    },
    [cameraFacing, captureAndSendCameraFrame, stopCamera]
  );

  const switchCamera = useCallback(async () => {
    if (videoDevices.length > 1) {
      const nextIdx = (activeDeviceIdx + 1) % videoDevices.length;
      setActiveDeviceIdx(nextIdx);
      await startCamera(undefined, videoDevices[nextIdx].deviceId);
    } else {
      const nextFacing = cameraFacing === 'user' ? 'environment' : 'user';
      setCameraFacing(nextFacing);
      await startCamera(nextFacing);
    }
  }, [activeDeviceIdx, cameraFacing, startCamera, videoDevices]);

  // Send context update + prompt to active live session
  const sendLiveInstructionAndPrompt = useCallback(
    (
      nextChapter: ChapterData,
      nextTaskMode: RobotTaskMode,
      nextSlide: ChapterSlide,
      promptText: string,
      nextGame?: IceBreakingGame | null
    ) => {
      const ws = wsRef.current;
      if (!ws || ws.readyState !== WebSocket.OPEN) return;

      clearScheduledTimers();
      stopAllPlayback();
      serverTurnDoneRef.current = false;
      currentSlideSpokenRef.current = '';
      currentHighlightPointRef.current = 1;
      autoSlidePausedRef.current = false;
      setAutoSlidePaused(false);
      onHighlightPointRef.current(nextTaskMode === 'ice_breaking' ? null : 1);

      const sysInstruction = buildSystemInstruction({
        chapter: nextChapter,
        taskMode: nextTaskMode,
        activeSlide: nextSlide,
        activeGame: nextGame ?? activeGameRef.current,
        jarvisStandby: false,
        rosters: rostersRef.current,
        activeAttendanceClass: activeAttendanceClassRef.current,
        voicePrintEnrolled: Boolean(voiceProfileRef.current),
        slideRole: 'joe_presenter',
        activeCharacter: activeCharacterRef.current,
        castMode: castModeRef.current,
      });

      setIsJarvisMode(false);
      isJarvisModeRef.current = false;
      ws.send(JSON.stringify({ type: 'contextUpdate', systemInstruction: sysInstruction }));
      ws.send(JSON.stringify({ type: 'prompt', text: promptText }));
    },
    [clearScheduledTimers, stopAllPlayback]
  );

  // Triggered when BOTH server turnComplete arrived AND local 24kHz audio playback finished completely
  const handleAudioTurnFinished = useCallback(() => {
    flushTranscriptBuffers();
    currentUserTurnTranscriptRef.current = '';
    pendingHandoffUserMessageRef.current = '';
    pendingDualTargetRef.current = null;
    hasAudioInCurrentTurnRef.current = false;
    handoverTriggeredForTurnRef.current = false;
    setRobotState('listening');

    // Smoothly hold final facial expression briefly after speech ends, then relax to neutral
    if (moodResetTimerRef.current !== null) {
      window.clearTimeout(moodResetTimerRef.current);
    }
    moodResetTimerRef.current = window.setTimeout(() => {
      moodResetTimerRef.current = null;
      if (!isAudioPlaying()) {
        facialMoodRef.current = 'neutral';
        setFacialMood('neutral');
      }
    }, 1400);

    // If Gemini Live sent a proactive goAway rotation notice while the robot was speaking,
    // silently refresh the live session right now without interrupting Pak Guru Asari!
    if (
      pendingSessionRefreshRef.current &&
      wsRef.current?.readyState === WebSocket.OPEN &&
      !partnerHandoffCallbackRef.current &&
      !onFirstTurnCompleteRef.current
    ) {
      pendingSessionRefreshRef.current = false;
      const curChar = activeCharacterRef.current;
      const curVoice = curChar === 'jora' ? 'Aoede' : 'Charon';
      const activeSlide =
        slidesRef.current[activeSlideIndexRef.current] ?? slidesRef.current[0];
      const sysInstruction = buildSystemInstruction({
        chapter: chapterRef.current,
        taskMode: taskModeRef.current,
        activeSlide,
        activeGame: activeGameRef.current,
        jarvisStandby: isJarvisModeRef.current,
        rosters: rostersRef.current,
        activeAttendanceClass: activeAttendanceClassRef.current,
        voicePrintEnrolled: Boolean(voiceProfileRef.current),
        slideRole: slideRoleRef.current,
        activeCharacter: curChar,
        castMode: castModeRef.current,
      });
      isSwitchingCharacterRef.current = true;
      if (switchSafetyTimerRef.current !== null) {
        window.clearTimeout(switchSafetyTimerRef.current);
      }
      switchSafetyTimerRef.current = window.setTimeout(() => {
        switchSafetyTimerRef.current = null;
        isSwitchingCharacterRef.current = false;
      }, 4000);
      wsRef.current.send(
        JSON.stringify({
          type: 'switchCharacter',
          character: curChar,
          voiceName: curVoice,
          systemInstruction: sysInstruction,
          initialPrompt: '',
        })
      );
      return;
    }

    // Graceful inter-robot funny summoning handoff:
    // ONLY fires after actual post-tool audio was received AND server turnComplete arrived AND
    // 100% of 24kHz audio playback finished (ignoring any early pre-audio turnComplete!).
    if (partnerHandoffCallbackRef.current) {
      if (!partnerHandoffAudioReceivedRef.current) {
        return;
      }
      const nextHandoff = partnerHandoffCallbackRef.current;
      partnerHandoffCallbackRef.current = null;
      partnerHandoffAudioReceivedRef.current = false;
      if (partnerHandoffNudgeTimerRef.current !== null) {
        window.clearTimeout(partnerHandoffNudgeTimerRef.current);
        partnerHandoffNudgeTimerRef.current = null;
      }
      if (partnerHandoffFallbackRef.current !== null) {
        window.clearTimeout(partnerHandoffFallbackRef.current);
        partnerHandoffFallbackRef.current = null;
      }
      partnerHandoffTimerRef.current = window.setTimeout(() => {
        partnerHandoffTimerRef.current = null;
        nextHandoff();
      }, 600);
      return;
    }

    // Dual-robot sequential self-introduction handoff (e.g., JOE finishes -> JORA speaks next)
    if (onFirstTurnCompleteRef.current) {
      const nextStep = onFirstTurnCompleteRef.current;
      onFirstTurnCompleteRef.current = null;
      nextStep();
      return;
    }

    const mode = taskModeRef.current;
    const game = activeGameRef.current;

    // 1. Automatic ~2.8-second live camera check after robot finishes speaking in movement Ice Breaking
    if (mode === 'ice_breaking' && game?.autoCamera && isCameraOnRef.current) {
      setStatusMessage('Mengamati gerakan siswa di kamera...');
      setCameraChecking(true);
      cameraCheckTimerRef.current = window.setTimeout(() => {
        cameraCheckTimerRef.current = null;
        setCameraChecking(false);
        if (
          wsRef.current?.readyState === WebSocket.OPEN &&
          taskModeRef.current === 'ice_breaking' &&
          activeGameRef.current?.autoCamera &&
          isCameraOnRef.current
        ) {
          captureAndSendCameraFrame();
          const checkPrompt = buildAutoCameraCheckPrompt(activeGameRef.current);
          wsRef.current.send(JSON.stringify({ type: 'prompt', text: checkPrompt }));
          setStatusMessage('Pak Guru Asari memeriksa tangkapan kamera...');
        }
      }, 2800);
      return;
    }

    // 1b. Automatic front-of-class camera verification while waiting for a randomly picked student to walk forward
    if (pendingFrontQuizRef.current && pendingFrontQuizRef.current.checksRemaining > 0) {
      const targetQuiz = pendingFrontQuizRef.current;
      const botUpper = activeCharacterRef.current === 'jora' ? 'JORA' : 'JOE';
      setStatusMessage(
        `Menunggu ananda ${targetQuiz.studentName} berdiri di depan kelas (memantau kamera)...`
      );
      setCameraChecking(true);
      if (frontQuizTimerRef.current !== null) {
        window.clearTimeout(frontQuizTimerRef.current);
      }
      frontQuizTimerRef.current = window.setTimeout(() => {
        frontQuizTimerRef.current = null;
        setCameraChecking(false);
        const currentQuiz = pendingFrontQuizRef.current;
        if (!currentQuiz || currentQuiz.checksRemaining <= 0) return;
        if (wsRef.current?.readyState !== WebSocket.OPEN) return;

        currentQuiz.checksRemaining -= 1;
        const sentFrame = isCameraOnRef.current ? captureAndSendCameraFrame() : false;
        if (sentFrame) {
          const checkPrompt = buildStudentFrontCheckPrompt({
            studentName: currentQuiz.studentName,
            studentNumber: currentQuiz.studentNumber,
            className: currentQuiz.className,
            chapterTitle: currentQuiz.chapterTitle,
            grade: currentQuiz.grade,
            topicFocus: currentQuiz.topicFocus,
            activeCharacter: activeCharacterRef.current,
          });
          wsRef.current.send(JSON.stringify({ type: 'prompt', text: checkPrompt }));
          setStatusMessage(
            `${botUpper} memeriksa kamera depan kelas untuk ananda ${currentQuiz.studentName}...`
          );
        } else {
          setStatusMessage(
            `Menunggu ananda ${currentQuiz.studentName} di depan kelas · klik "Sudah di Depan" atau ucapkan "Siap"`
          );
        }
      }, 3600);
      return;
    }

    // Helper label matching active robot(s) for Standby status & wake banners
    const activeBotUpper =
      castModeRef.current === 'both'
        ? 'JOE & JORA'
        : activeCharacterRef.current === 'jora'
        ? 'JORA'
        : 'JOE';
    const wakePhraseLabel =
      castModeRef.current === 'both'
        ? '"Halo JOE" atau "Halo JORA"'
        : activeCharacterRef.current === 'jora'
        ? '"Halo JORA"'
        : '"Halo JOE"';

    // Priority A: Pak Guru Asari explicitly confirmed entering Standby Mode via enter_standby_mode
    if (pendingConfirmedStandbyRef.current) {
      pendingConfirmedStandbyRef.current = false;
      botAskedStandbyConfirmRef.current = false;
      lastTurnRanSlideToolRef.current = false;
      standbyReturnLockedRef.current = true;
      setStatusMessage(`${activeBotUpper} masuk ke Mode Standby · Panggil ${wakePhraseLabel}`);
      if (standbyReturnTimerRef.current !== null) {
        window.clearTimeout(standbyReturnTimerRef.current);
      }
      standbyReturnTimerRef.current = window.setTimeout(() => {
        standbyReturnTimerRef.current = null;
        standbyReturnLockedRef.current = false;
        if (
          wsRef.current?.readyState === WebSocket.OPEN &&
          !activeAttendanceClassRef.current &&
          taskModeRef.current !== 'ice_breaking' &&
          !pendingFrontQuizRef.current &&
          !studentQuizActiveRef.current &&
          !isAudioPlaying()
        ) {
          standbyAudioRingRef.current = [];
          isTeachingStandbyRef.current = true;
          setIsTeachingStandby(true);
          setRobotState('standby');
          setStatusMessage(`Mode Standby — Panggil ${wakePhraseLabel} untuk mengaktifkan kembali`);
          flashWakeBanner(`${activeBotUpper} Standby · Panggil ${wakePhraseLabel} kapan saja`);
        }
      }, 700);
      return;
    }

    // Priority B: Active student questioning session — stay active until Pak Guru Asari confirms standby!
    if (studentQuizActiveRef.current) {
      lastTurnRanSlideToolRef.current = false;
      standbyReturnLockedRef.current = false;
      setStatusMessage(
        `Sesi tanya siswa (${studentQuizActiveRef.current.studentName}) aktif · Wajib konfirmasi Pak Guru Asari sebelum standby`
      );
      return;
    }

    // In Jarvis standby mode, Attendance Board, or Slide Assistant mode, never auto-advance or silently auto-standby:
    // Standby Mode ALWAYS requires explicit confirmation from Pak Guru Asari first!
    // Single-greeting rule: keep wakeAuthorizedUntilRef active once greeted at app startup so Pak Guru doesn't have to repeat "Halo JOE/JORA" on every command!
    if (
      isJarvisModeRef.current ||
      activeAttendanceClassRef.current ||
      slideRoleRef.current === 'slide_assistant'
    ) {
      if (voiceProfileRef.current) {
        voiceVerifiedUntilRef.current = 0;
        lastTeacherToolAuthUntilRef.current = 0;
        liveVoiceFramesRef.current = [];
      }
      lastTurnRanSlideToolRef.current = false;

      setStatusMessage(
        activeAttendanceClassRef.current
          ? `Absensi Kelas ${activeAttendanceClassRef.current} aktif — ${activeBotUpper} menyimak respon`
          : isSlideOpenRef.current
          ? `${activeBotUpper} menunggu konfirmasi Pak Guru Asari sebelum masuk Mode Standby`
          : voiceProfileRef.current
          ? 'Sidik Suara Pak Guru Asari aktif — silakan beri perintah langsung'
          : `${activeBotUpper} aktif — silakan beri perintah langsung, Pak Guru Asari`
      );
      return;
    }

    // 2. Automatic Slide Progression in "Materi Lengkap" mode (6 Kurikulum Merdeka Deep Learning stages)
    // (1. Berkesadaran -> 2. Video Materi -> 3. Isi Materi Lengkap -> 4. Bermakna -> 5. Menggembirakan -> 6. Tugas Proyek)
    // Only advances if Auto-Sync is ON and NO student interruption paused it!
    if (
      mode === 'materi_lengkap' &&
      autoSyncRef.current &&
      !autoSlidePausedRef.current
    ) {
      const currentIdx = activeSlideIndexRef.current;
      const lastSlideIdx = Math.max(0, slidesRef.current.length - 1);
      if (currentIdx < lastSlideIdx) {
        setStatusMessage(`Berpindah otomatis ke Tahap ${currentIdx + 2}...`);
        slideAdvanceTimerRef.current = window.setTimeout(() => {
          slideAdvanceTimerRef.current = null;
          if (
            wsRef.current?.readyState !== WebSocket.OPEN ||
            taskModeRef.current !== 'materi_lengkap' ||
            !autoSyncRef.current ||
            autoSlidePausedRef.current ||
            isJarvisModeRef.current ||
            activeAttendanceClassRef.current ||
            slideRoleRef.current === 'slide_assistant'
          ) {
            return;
          }
          const nextIdx = currentIdx + 1;
          const nextSlide = slidesRef.current[nextIdx];
          if (!nextSlide) return;

          onAdvanceSlideRef.current(nextIdx);
          const prompt = buildSlideNarrationPrompt(
            chapterRef.current,
            nextSlide,
            'materi_lengkap',
            false
          );
          sendLiveInstructionAndPrompt(
            chapterRef.current,
            'materi_lengkap',
            nextSlide,
            prompt
          );
          setStatusMessage(`JOE menjelaskan Slide ${nextSlide.slideNumber}: ${nextSlide.shortTitle}`);
        }, 900);
        return;
      }
    }

    setStatusMessage('Menyimak perintah Pak Guru Asari & respon siswa');
  }, [
    captureAndSendCameraFrame,
    flashWakeBanner,
    flushTranscriptBuffers,
    isAudioPlaying,
    sendLiveInstructionAndPrompt,
  ]);

  handleAudioTurnFinishedRef.current = handleAudioTurnFinished;

  const schedulePcmBinary = useCallback((pcmBuffer: ArrayBuffer) => {
    const player = pcmPlayerRef.current;
    if (!player) return;
    teacherPreBufferRef.current = [];
    liveVoiceFramesRef.current = [];
    voiceAnalysisRing16kRef.current = new Float32Array(0);
    consecutiveMismatchFramesRef.current = 0;
    nonTeacherSpokenFramesRef.current = 0;
    nonTeacherVoiceFramesRef.current = [];
    nonTeacherFirstFrameAtRef.current = 0;
    if (voiceProfileRef.current) {
      voiceVerifiedUntilRef.current = 0;
    }
    player.enqueuePcm16Buffer(pcmBuffer);
    if (robotStateRef.current !== 'speaking') {
      robotStateRef.current = 'speaking';
      setRobotState('speaking');
    }
  }, []);

  const schedulePcmChunk = useCallback((base64Pcm: string) => {
    const player = pcmPlayerRef.current;
    if (!player) return;
    teacherPreBufferRef.current = [];
    liveVoiceFramesRef.current = [];
    voiceAnalysisRing16kRef.current = new Float32Array(0);
    consecutiveMismatchFramesRef.current = 0;
    nonTeacherSpokenFramesRef.current = 0;
    nonTeacherVoiceFramesRef.current = [];
    nonTeacherFirstFrameAtRef.current = 0;
    if (voiceProfileRef.current) {
      voiceVerifiedUntilRef.current = 0;
    }
    player.enqueueBase64Pcm(base64Pcm);
    if (robotStateRef.current !== 'speaking') {
      robotStateRef.current = 'speaking';
      setRobotState('speaking');
    }
  }, []);

  // Wake JOE/JORA out of quiet Teaching Standby (flushes recent ~2s buffered PCM so greeting + command arrive intact)
  const wakeFromTeachingStandby = useCallback(
    (sourceLabel?: string) => {
      if (standbyReturnTimerRef.current !== null) {
        window.clearTimeout(standbyReturnTimerRef.current);
        standbyReturnTimerRef.current = null;
      }
      standbyReturnLockedRef.current = false;
      pendingConfirmedStandbyRef.current = false;
      botAskedStandbyConfirmRef.current = false;
      stopLocalWakeListener();
      isTeachingStandbyRef.current = false;
      setIsTeachingStandby(false);
      wakeAuthorizedUntilRef.current = Date.now() + 25000;
      const botUpper =
        castModeRef.current === 'both'
          ? 'JOE & JORA'
          : activeCharacterRef.current === 'jora'
          ? 'JORA'
          : 'JOE';
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        setRobotState('listening');
        setStatusMessage(`${botUpper} Aktif — menyimak perintah Pak Guru Asari...`);
        // Flush buffered recent binary audio frames ONLY when no voiceprint is enrolled OR Pak Guru's voice is verified
        const buffered = standbyAudioRingRef.current;
        standbyAudioRingRef.current = [];
        if (!voiceProfileRef.current || Date.now() <= voiceVerifiedUntilRef.current) {
          for (const chunk of buffered) {
            wsRef.current.send(chunk);
          }
        }
      }
      flashWakeBanner(sourceLabel || `${botUpper} Aktif · Silakan beri perintah, Pak Guru Asari`);
    },
    [flashWakeBanner, stopLocalWakeListener]
  );

  // Instantly open clear voice channel & grant wake authorization when Pak Guru calls robot during dance music
  const resumeListeningDuringMusic = useCallback(
    (bannerMessage?: string) => {
      wakeAuthorizedUntilRef.current = Date.now() + 25000;
      if (isTeachingStandbyRef.current) {
        wakeFromTeachingStandby(bannerMessage);
        return;
      }
      currentUserTurnTranscriptRef.current = '';
      studentBufferRef.current = '';
      standbyAudioRingRef.current = [];
      if (wsRef.current?.readyState === WebSocket.OPEN && !isAudioPlaying()) {
        setRobotState('listening');
        const botUpper =
          castModeRef.current === 'both'
            ? 'JOE & JORA'
            : activeCharacterRef.current === 'jora'
            ? 'JORA'
            : 'JOE';
        setStatusMessage(`${botUpper} menyimak perintah Pak Guru Asari...`);
      }
      if (bannerMessage) {
        flashWakeBanner(bannerMessage);
      }
    },
    [flashWakeBanner, isAudioPlaying, wakeFromTeachingStandby]
  );

  const enterTeachingStandby = useCallback(() => {
    if (wsRef.current?.readyState !== WebSocket.OPEN) return;
    if (standbyReturnTimerRef.current !== null) {
      window.clearTimeout(standbyReturnTimerRef.current);
      standbyReturnTimerRef.current = null;
    }
    standbyReturnLockedRef.current = false;
    pendingConfirmedStandbyRef.current = false;
    botAskedStandbyConfirmRef.current = false;
    studentQuizActiveRef.current = null;
    pendingFrontQuizRef.current = null;
    if (frontQuizTimerRef.current !== null) {
      window.clearTimeout(frontQuizTimerRef.current);
      frontQuizTimerRef.current = null;
    }
    setCameraChecking(false);
    standbyAudioRingRef.current = [];
    isTeachingStandbyRef.current = true;
    setIsTeachingStandby(true);
    setRobotState('standby');
    const botUpper =
      castModeRef.current === 'both'
        ? 'JOE & JORA'
        : activeCharacterRef.current === 'jora'
        ? 'JORA'
        : 'JOE';
    const wakePhrase =
      castModeRef.current === 'both'
        ? '"Halo JOE" atau "Halo JORA"'
        : activeCharacterRef.current === 'jora'
        ? '"Halo JORA"'
        : '"Halo JOE"';
    setStatusMessage(`Mode Standby — Panggil ${wakePhrase} untuk mengaktifkan kembali`);
    flashWakeBanner(`${botUpper} Mode Standby · Panggil ${wakePhrase} kapan saja`);
  }, [flashWakeBanner]);

  // Run lightweight local Indonesian SpeechRecognition ONLY while in Teaching Standby
  // so JOE never interrupts Pak Guru Asari's lecture, yet wakes instantly when greeted!
  useEffect(() => {
    if (!isTeachingStandby || connectionStatus !== 'live' || isMuted) {
      stopLocalWakeListener();
      return;
    }

    const SpeechRecCtor = (
      window as unknown as {
        SpeechRecognition?: new () => BrowserSpeechRecognition;
        webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
      }
    ).SpeechRecognition ||
      (
        window as unknown as {
          webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
        }
      ).webkitSpeechRecognition;

    if (!SpeechRecCtor) {
      return;
    }

    let cancelled = false;
    let fatalError = false;

    const startRec = () => {
      if (cancelled || fatalError || !isTeachingStandbyRef.current) return;
      stopLocalWakeListener();
      try {
        const rec = new SpeechRecCtor();
        rec.lang = 'id-ID';
        rec.continuous = true;
        rec.interimResults = true;
        rec.maxAlternatives = 5;

        rec.onresult = (event) => {
          if (cancelled || !isTeachingStandbyRef.current) return;
          let heard = '';
          const startIdx = Math.max(0, event.resultIndex - 1);
          for (let i = startIdx; i < event.results.length; i++) {
            const res = event.results[i];
            if (!res) continue;
            for (let a = 0; a < res.length; a++) {
              const alt = res[a];
              if (alt?.transcript) heard += ` ${alt.transcript}`;
            }
          }
          if (TEACHING_STANDBY_WAKE_REGEX.test(heard)) {
            // When Pak Guru Asari's voiceprint is enrolled, reject standby wake phrases spoken by other people!
            if (voiceProfileRef.current && Date.now() > voiceVerifiedUntilRef.current) {
              if (Date.now() - lastRejectedVoiceBannerAtRef.current > 6000) {
                lastRejectedVoiceBannerAtRef.current = Date.now();
                flashWakeBanner('Sapaan standby diabaikan · Bukan suara Pak Guru Asari');
              }
              return;
            }
            if (castModeRef.current === 'both') {
              const addressed = detectExplicitAddressedRobot(heard);
              if (addressed) {
                onAddressedRobotChangeRef.current?.(addressed);
              }
            }
            wakeFromTeachingStandby('Sapaan "Halo" Pak Guru Asari terdengar · Asisten Aktif!');
          }
        };

        rec.onerror = (ev) => {
          const code = String(ev?.error || '');
          if (code === 'not-allowed' || code === 'service-not-allowed') {
            fatalError = true;
          }
        };

        rec.onend = () => {
          if (!cancelled && !fatalError && isTeachingStandbyRef.current) {
            speechRecRestartTimerRef.current = window.setTimeout(startRec, 350);
          }
        };

        speechRecRef.current = rec;
        rec.start();
      } catch {
        // Gracefully rely on 1-tap "Panggil JOE/JORA" / click robot / Spacebar if browser blocks SpeechRecognition
      }
    };

    startRec();
    return () => {
      cancelled = true;
      stopLocalWakeListener();
    };
  }, [connectionStatus, isMuted, isTeachingStandby, stopLocalWakeListener, wakeFromTeachingStandby]);

  // Instruction-only polite refusal watcher:
  // When Pak Guru Asari's voiceprint is active (outside Teaching Standby & open student modes),
  // raw non-teacher audio is strictly blocked from Gemini Live so unauthorized commands never execute.
  // This lightweight local Indonesian SpeechRecognition watcher ensures the robot ONLY replies
  // "Mohon maaf, ini bukan suara Pak Guru Asari." when a non-teacher speaker gives an ACTUAL instruction —
  // silently ignoring all unclear voices, murmurs, coughs, and non-instruction classroom chatter!
  useEffect(() => {
    if (connectionStatus !== 'live' || isMuted || isTeachingStandby || !voiceProfile) {
      return;
    }

    const SpeechRecCtor =
      (
        window as unknown as {
          SpeechRecognition?: new () => BrowserSpeechRecognition;
          webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
        }
      ).SpeechRecognition ||
      (
        window as unknown as {
          webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
        }
      ).webkitSpeechRecognition;

    if (!SpeechRecCtor) {
      return;
    }

    let cancelled = false;
    let fatalError = false;
    let rec: BrowserSpeechRecognition | null = null;
    let restartTimer: number | null = null;

    const cleanupRec = () => {
      if (restartTimer !== null) {
        window.clearTimeout(restartTimer);
        restartTimer = null;
      }
      if (rec) {
        try {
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

    const startWatcher = () => {
      if (cancelled || fatalError || isTeachingStandbyRef.current || !voiceProfileRef.current) {
        return;
      }
      cleanupRec();
      try {
        const instance = new SpeechRecCtor();
        instance.lang = 'id-ID';
        instance.continuous = true;
        instance.interimResults = false; // Finalized clear utterances only — ignores unclear mumbles!
        instance.maxAlternatives = 2;

        instance.onresult = (event) => {
          if (cancelled || isTeachingStandbyRef.current || !voiceProfileRef.current) return;
          const now = Date.now();
          // Ignore while robot is speaking or during background music dance
          if (
            isAudioPlaying() ||
            now < playbackEchoTailUntilRef.current ||
            partnerHandoffCallbackRef.current ||
            isSwitchingCharacterRef.current ||
            (isBackgroundMusicPlayingRef.current && !isMusicDuckedForVoiceRef.current)
          ) {
            return;
          }

          // Never refuse voices during open student/classroom modes (roll call, quiz, Material Mode, Prayer Leader, ice breaking)
          const inStudentWindow =
            Boolean(activeAttendanceClassRef.current) ||
            Boolean(pendingFrontQuizRef.current) ||
            Boolean(studentQuizActiveRef.current) ||
            isSlideOpenRef.current ||
            isPrayerLeaderActiveRef.current ||
            taskModeRef.current === 'ice_breaking' ||
            isMusicDuckedForVoiceRef.current;
          if (inStudentWindow) return;

          // If Pak Guru Asari was verified recently, NEVER refuse
          if (
            now <= voiceVerifiedUntilRef.current ||
            now <= lastTeacherToolAuthUntilRef.current
          ) {
            return;
          }

          // Require fresh biometric confirmation that a clear non-teacher voice just spoke
          if (now - lastNonTeacherVoiceAtRef.current > 3500) {
            return;
          }

          let finalHeard = '';
          for (let i = event.resultIndex; i < event.results.length; i++) {
            const res = event.results[i];
            if (!res?.isFinal) continue;
            const alt = res[0]?.transcript?.trim();
            if (alt) finalHeard += ` ${alt}`;
          }
          const cleaned = normalizeStretchedText(finalHeard);
          // Ignore very short/unclear fragments (< 5 chars) or non-instruction chatter!
          if (cleaned.length < 5 || !NON_TEACHER_INSTRUCTION_REGEX.test(cleaned)) {
            return;
          }

          if (now - lastPoliteRejectionReplyAtRef.current < 12000) {
            return;
          }

          const ws = wsRef.current;
          if (!ws || ws.readyState !== WebSocket.OPEN) {
            return;
          }

          lastPoliteRejectionReplyAtRef.current = now;
          lastNonTeacherVoiceAtRef.current = 0;
          nonTeacherSpokenFramesRef.current = 0;
          nonTeacherVoiceFramesRef.current = [];
          nonTeacherFirstFrameAtRef.current = 0;
          consecutiveMismatchFramesRef.current = 0;
          liveVoiceFramesRef.current = [];
          teacherPreBufferRef.current = [];
          voiceAnalysisRing16kRef.current = new Float32Array(0);
          playbackEchoTailUntilRef.current = now + 1100;

          if (now - lastRejectedVoiceBannerAtRef.current > 5500) {
            lastRejectedVoiceBannerAtRef.current = now;
            flashWakeBanner('Instruksi bukan dari Pak Guru Asari · Ditolak dengan santun');
          }

          const activeVoiceDesc =
            activeCharacterRef.current === 'jora'
              ? 'wanita dewasa Indonesia yang lembut dan santun'
              : 'pria dewasa Indonesia yang tenang dan santun';

          ws.send(
            JSON.stringify({
              type: 'prompt',
              text: `[WAJIB 100% BAHASA INDONESIA — 1 KALIMAT SANTUN & SINGKAT SAJA] Sensor sidik suara mendeteksi instruksi barusan BUKAN berasal dari suara asli Pak Guru Asari. DILARANG memanggil tool apa pun! Ucapkan HANYA 1 kalimat yang santun dan singkat dengan suara ${activeVoiceDesc}: "Mohon maaf, ini bukan suara Pak Guru Asari." lalu LANGSUNG DIAM dan jangan mengulang!`,
            })
          );
        };

        instance.onerror = (ev) => {
          const code = String(ev?.error || '');
          if (code === 'not-allowed' || code === 'service-not-allowed') {
            fatalError = true;
          }
        };

        instance.onend = () => {
          if (!cancelled && !fatalError && !isTeachingStandbyRef.current && voiceProfileRef.current) {
            restartTimer = window.setTimeout(startWatcher, 900);
          }
        };

        rec = instance;
        instance.start();
      } catch {
        // Silently degrade: non-teacher audio remains 100% blocked at the biometric gate
      }
    };

    startWatcher();
    return () => {
      cancelled = true;
      cleanupRec();
    };
  }, [connectionStatus, flashWakeBanner, isAudioPlaying, isMuted, isTeachingStandby, voiceProfile]);

  // Cleanly exit Standby Mode when session disconnects, attendance/ice-breaking opens, or open material closes.
  // Never auto-enter Standby Mode without Pak Guru Asari's explicit confirmation!
  useEffect(() => {
    const wasSlideOpen = prevIsSlideOpenRef.current;
    prevIsSlideOpenRef.current = isSlideOpen;

    if (connectionStatus !== 'live') {
      if (isTeachingStandbyRef.current) {
        isTeachingStandbyRef.current = false;
        setIsTeachingStandby(false);
      }
      return;
    }

    if (activeAttendanceClass || taskMode === 'ice_breaking' || (wasSlideOpen && !isSlideOpen)) {
      if (standbyReturnTimerRef.current !== null) {
        window.clearTimeout(standbyReturnTimerRef.current);
        standbyReturnTimerRef.current = null;
      }
      standbyReturnLockedRef.current = false;
      if (isTeachingStandbyRef.current) {
        stopLocalWakeListener();
        isTeachingStandbyRef.current = false;
        setIsTeachingStandby(false);
        setRobotState(isAudioPlaying() ? 'speaking' : 'listening');
      }
    }
  }, [activeAttendanceClass, connectionStatus, isAudioPlaying, isSlideOpen, stopLocalWakeListener, taskMode]);

  // Stop live session cleanly
  const stopSession = useCallback(() => {
    clearScheduledTimers();
    stopLocalWakeListener();
    stopAllPlayback();
    flushTranscriptBuffers();

    if (analyserRafRef.current) {
      cancelAnimationFrame(analyserRafRef.current);
      analyserRafRef.current = 0;
    }

    if (micCaptureRef.current) {
      micCaptureRef.current.dispose();
      micCaptureRef.current = null;
    }

    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
    }

    if (inputAudioCtxRef.current) {
      void inputAudioCtxRef.current.close().catch(() => {});
      inputAudioCtxRef.current = null;
    }

    if (pcmPlayerRef.current) {
      pcmPlayerRef.current.dispose();
      pcmPlayerRef.current = null;
    }
    playbackEchoTailUntilRef.current = 0;

    if (outputAudioCtxRef.current) {
      void outputAudioCtxRef.current.close().catch(() => {});
      outputAudioCtxRef.current = null;
      analyserRef.current = null;
    }

    if (wsRef.current) {
      try {
        if (wsRef.current.readyState === WebSocket.OPEN) {
          wsRef.current.send(JSON.stringify({ type: 'stop' }));
        }
        wsRef.current.close();
      } catch {
        // ignore
      }
      wsRef.current = null;
    }

    userStoppedSessionRef.current = true;
    pendingSessionRefreshRef.current = false;
    reconnectAttemptsRef.current = 0;
    setConnectionStatus('idle');
    setRobotState('standby');
    updateFacialMood('neutral');
    setAutoSlidePaused(false);
    autoSlidePausedRef.current = false;
    isTeachingStandbyRef.current = false;
    setIsTeachingStandby(false);
    onFirstTurnCompleteRef.current = null;
    partnerHandoffCallbackRef.current = null;
    partnerHandoffAudioReceivedRef.current = false;
    isSwitchingCharacterRef.current = false;
    currentUserTurnTranscriptRef.current = '';
    pendingHandoffUserMessageRef.current = '';
    pendingDualTargetRef.current = null;
    hasAudioInCurrentTurnRef.current = false;
    handoverTriggeredForTurnRef.current = false;
    standbyAudioRingRef.current = [];
    standbyReturnLockedRef.current = false;
    pendingConfirmedStandbyRef.current = false;
    botAskedStandbyConfirmRef.current = false;
    studentQuizActiveRef.current = null;
    pendingFrontQuizRef.current = null;
    wakeAuthorizedUntilRef.current = 0;
    voiceVerifiedUntilRef.current = 0;
    lastTeacherToolAuthUntilRef.current = 0;
    liveVoiceFramesRef.current = [];
    teacherPreBufferRef.current = [];
    voiceAnalysisRing16kRef.current = new Float32Array(0);
    consecutiveMismatchFramesRef.current = 0;
    nonTeacherSpokenFramesRef.current = 0;
    nonTeacherVoiceFramesRef.current = [];
    nonTeacherFirstFrameAtRef.current = 0;
    lastNonTeacherVoiceAtRef.current = 0;
    lastPoliteRejectionReplyAtRef.current = 0;
    lastVoicedFrameAtRef.current = 0;
    postPlaybackNoiseGateUntilRef.current = 0;
    handledToolCallIdsRef.current.clear();
    onHighlightPointRef.current(null);
    setStatusMessage('Sesi selesai — siap menerima perintah Pak Guru Asari');
  }, [clearScheduledTimers, flushTranscriptBuffers, stopAllPlayback, stopLocalWakeListener, updateFacialMood]);

  // Start full-duplex Gemini 4 Live session (Jarvis standby OR direct slide/game mode, supporting JOE & JORA voices)
  const startSession = useCallback(
    async (override?: {
      chapter?: ChapterData;
      taskMode?: RobotTaskMode;
      slideIndex?: number;
      game?: IceBreakingGame | null;
      autoCamera?: boolean;
      jarvisStandby?: boolean;
      customInitialPrompt?: string;
      character?: AssistantCharacter;
      castMode?: AssistantCastMode;
      allowIntroGreeting?: boolean;
      onFirstTurnComplete?: () => void;
      preserveReconnectCount?: boolean;
    }) => {
      const keepWsRetryCount = Boolean(override?.preserveReconnectCount);
      stopSession();
      userStoppedSessionRef.current = false;
      pendingSessionRefreshRef.current = false;
      reconnectAttemptsRef.current = 0;
      if (!keepWsRetryCount) {
        wsReconnectAttemptsRef.current = 0;
      }
      const targetCharacter: AssistantCharacter = override?.character ?? activeCharacterRef.current;
      const targetCastMode: AssistantCastMode = override?.castMode ?? castModeRef.current;
      activeCharacterRef.current = targetCharacter;
      castModeRef.current = targetCastMode;
      onFirstTurnCompleteRef.current = override?.onFirstTurnComplete ?? null;
      const targetVoiceName = targetCharacter === 'jora' ? 'Aoede' : 'Charon';
      const botUpper = targetCharacter === 'jora' ? 'JORA' : 'JOE';
      const botShort = targetCharacter === 'jora' ? 'Jora' : 'Joe';

      if (override?.customInitialPrompt && HAI_JOE_WAKE_REGEX.test(override.customInitialPrompt)) {
        wakeAuthorizedUntilRef.current = Date.now() + 25000;
      }
      setErrorMessage(null);
      setConnectionStatus('connecting');

      const jarvisStandby = Boolean(override?.jarvisStandby);
      setIsJarvisMode(jarvisStandby);
      isJarvisModeRef.current = jarvisStandby;
      setStatusMessage(
        jarvisStandby
          ? `Mengaktifkan Asisten ${botUpper}...`
          : `Menghubungkan suara live Asisten ${botUpper}...`
      );

      const targetChapter = override?.chapter ?? chapterRef.current;
      const targetTaskMode = override?.taskMode ?? taskModeRef.current;
      const targetSlideIdx = override?.slideIndex ?? activeSlideIndexRef.current;
      const targetSlides = slidesRef.current;
      const targetSlide = targetSlides[targetSlideIdx] ?? targetSlides[0];
      const targetGame = override?.game !== undefined ? override.game : activeGameRef.current;

      // Auto-enable camera for movement Ice Breaking games
      if (override?.autoCamera || (!jarvisStandby && targetTaskMode === 'ice_breaking' && targetGame?.autoCamera)) {
        if (!isCameraOnRef.current) {
          await startCamera();
        }
      }

      // 1. Prepare 16kHz input & 24kHz output AudioContexts + AnalyserNode for lip-sync & 7-bar LED EQ
      try {
        const micStream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
          video: false,
        });
        micStreamRef.current = micStream;

        // Open BOTH AudioContexts at the device's NATIVE hardware sample rate (e.g. 48kHz / 44.1kHz)
        // so OS drivers (WASAPI / CoreAudio / Bluetooth) never suffer double-resampling crackles!
        const inputCtx = new AudioContext({ latencyHint: 'interactive' });
        if (inputCtx.state === 'suspended') {
          void inputCtx.resume().catch(() => {});
        }
        inputAudioCtxRef.current = inputCtx;

        const outputCtx = new AudioContext({ latencyHint: 'interactive' });
        if (outputCtx.state === 'suspended') {
          void outputCtx.resume().catch(() => {});
        }
        outputAudioCtxRef.current = outputCtx;

        const analyser = outputCtx.createAnalyser();
        analyser.fftSize = 128;
        analyser.smoothingTimeConstant = 0.72;
        analyser.connect(outputCtx.destination);
        analyserRef.current = analyser;

        pcmPlayerRef.current?.dispose();
        pcmPlayerRef.current = await createPcmStreamPlayer(outputCtx, analyser, () => {
          // Crisp classroom echo-tail guard (hardware AEC is active): short enough that Pak Guru's
          // immediate replies ("Jo...", "Lanjut", "Tutup") are NEVER swallowed, while preventing loops.
          const echoTailMs = activeAttendanceClassRef.current ? 200 : 280;
          const finishedAt = Date.now();
          playbackEchoTailUntilRef.current = finishedAt + echoTailMs;
          postPlaybackNoiseGateUntilRef.current = finishedAt + echoTailMs + 160;
          teacherPreBufferRef.current = [];
          liveVoiceFramesRef.current = [];
          standbyAudioRingRef.current = [];
          if (serverTurnDoneRef.current) {
            serverTurnDoneRef.current = false;
            handleAudioTurnFinishedRef.current();
          }
        });

        // 60fps analyser loop driving 3D lip-sync + 7-bar chin LED equalizer
        const freqData = new Uint8Array(analyser.frequencyBinCount);
        const timeData = new Uint8Array(analyser.fftSize);
        const updateMeter = () => {
          if (!analyserRef.current) return;
          const playingNow = isAudioPlaying();
          analyserRef.current.getByteTimeDomainData(timeData);
          analyserRef.current.getByteFrequencyData(freqData);

          let sumSq = 0;
          for (let i = 0; i < timeData.length; i++) {
            const norm = (timeData[i] - 128) / 128;
            sumSq += norm * norm;
          }
          const rms = Math.sqrt(sumSq / timeData.length);
          const level = playingNow ? Math.min(1, rms * 4.2) : 0;
          speechLevelRef.current = level;

          const bands = eqBandsRef.current;
          for (let b = 0; b < 7; b++) {
            const binStart = 2 + b * 4;
            let avg = 0;
            for (let k = 0; k < 4; k++) {
              avg += freqData[Math.min(freqData.length - 1, binStart + k)];
            }
            bands[b] = playingNow ? Math.min(1, avg / (4 * 175)) : 0;
          }

          analyserRafRef.current = requestAnimationFrame(updateMeter);
        };
        updateMeter();

        // 2. Connect WebSocket bridge to /ws/live (binaryType arraybuffer for zero-overhead PCM frames)
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const ws = new WebSocket(`${protocol}//${window.location.host}/ws/live`);
        ws.binaryType = 'arraybuffer';
        wsRef.current = ws;

        const systemInstruction = buildSystemInstruction({
          chapter: targetChapter,
          taskMode: targetTaskMode,
          activeSlide: targetSlide,
          activeGame: targetGame,
          jarvisStandby,
          rosters: rostersRef.current,
          activeAttendanceClass: activeAttendanceClassRef.current,
          voicePrintEnrolled: Boolean(voiceProfileRef.current),
          slideRole: slideRoleRef.current,
          activeCharacter: targetCharacter,
          castMode: targetCastMode,
        });

        const voiceTonePrompt =
          targetCharacter === 'jora'
            ? 'wanita dewasa Indonesia yang hangat, ceria, dan ramah'
            : 'pria dewasa Indonesia yang hangat, ramah, dan stabil';

        const introGreetingPrompt = `Ucapkan salam perkenalan diri berikut ini SECARA PERSIS, SANGAT SINGKAT, ramah, dan ceria (JANGAN menambahkan kalimat panjang lain) dengan suara ${voiceTonePrompt}: "Assalamualaikum, Halo Utat Tiloduduyaka Tandanio, saya ${botUpper}!" Setelah mengucapkan kalimat tersebut, LANGSUNG DIAM menyimak perintah Pak Guru Asari dan JANGAN pernah mengulangi salam ini lagi.`;

        const initialPrompt =
          override?.customInitialPrompt !== undefined
            ? override.customInitialPrompt
            : override?.allowIntroGreeting
            ? introGreetingPrompt
            : !jarvisStandby && targetTaskMode === 'ice_breaking' && targetGame
            ? buildIceBreakingStartPrompt(targetGame, targetCharacter)
            : '';

        ws.onopen = () => {
          currentSlideSpokenRef.current = '';
          currentHighlightPointRef.current = 1;
          serverTurnDoneRef.current = false;
          autoSlidePausedRef.current = false;
          setAutoSlidePaused(false);
          onHighlightPointRef.current(null);

          // Keep Cloud Run / reverse-proxy WebSocket alive even while mic PCM is gated
          // (voiceprint filter, Teaching Standby, music dancing, or muted mic)
          if (wsHeartbeatTimerRef.current !== null) {
            window.clearInterval(wsHeartbeatTimerRef.current);
          }
          wsHeartbeatTimerRef.current = window.setInterval(() => {
            if (wsRef.current === ws && ws.readyState === WebSocket.OPEN) {
              try {
                ws.send(JSON.stringify({ type: 'ping' }));
              } catch {
                // ignore transient heartbeat send error
              }
            }
          }, 18000);

          ws.send(
            JSON.stringify({
              type: 'start',
              character: targetCharacter,
              voiceName: targetVoiceName,
              systemInstruction,
              initialPrompt,
            })
          );

          // Start streaming 16kHz mic PCM chunks off the main thread (AudioWorklet with ScriptProcessor fallback)
          micCaptureRef.current?.dispose();
          micCaptureRef.current = null;
          void createMicCapture(inputCtx, micStream, (channelData) => {
            if (isMutedRef.current) return;
            if (ws.readyState !== WebSocket.OPEN) return;
            const now = Date.now();
            const robotSpeakingNow = isAudioPlaying();

            // Classroom acoustic echo guard: while JOE/JORA audio is actively playing through
            // classroom/projector speakers (plus adaptive room-echo tail), pause upstream mic audio
            // AND purge voice buffers so speaker bleed NEVER triggers repeated/looped responses!
            if (robotSpeakingNow || now < playbackEchoTailUntilRef.current) {
              teacherPreBufferRef.current = [];
              liveVoiceFramesRef.current = [];
              voiceAnalysisRing16kRef.current = new Float32Array(0);
              consecutiveMismatchFramesRef.current = 0;
              nonTeacherSpokenFramesRef.current = 0;
              nonTeacherVoiceFramesRef.current = [];
              nonTeacherFirstFrameAtRef.current = 0;
              return;
            }

            // While active robot is delivering a funny partner call-out ("Jora panggil Joe" / "Joe panggil Jora")
            // OR while seamlessly hot-switching voices between JOE & JORA in dual mode,
            // temporarily hold mic streaming so speaker echo or student laughter NEVER interrupts mid-handoff!
            if (partnerHandoffCallbackRef.current || isSwitchingCharacterRef.current) {
              return;
            }

            // Short post-echo room-reverb noise gate: drop quiet residual speaker echo right after robot finishes
            // while letting clear human speech ("Hadir!", "Halo Joe", etc.) pass through immediately.
            if (now < postPlaybackNoiseGateUntilRef.current) {
              let sq = 0;
              for (let i = 0; i < channelData.length; i += 2) {
                const s = channelData[i];
                sq += s * s;
              }
              const rms = Math.sqrt(sq / Math.max(1, channelData.length / 2));
              if (rms < 0.01) {
                return;
              }
            }

            // Always resample to exact 16kHz FIRST so BOTH Gemini Live AND biometric speaker verification
            // run on identical 16kHz 64ms/32ms vocal frames (eliminating 48kHz vs 16kHz mismatch!)
            const pcm16k = resampleFloat32(channelData, inputCtx.sampleRate, 16000);
            const pcmBuffer = float32ToPcm16ArrayBuffer(pcm16k);

            const enrolledProfile = voiceProfileRef.current;

            // Open student/classroom voice window:
            // During active roll call, front-of-class student quiz, Material Mode (slides/summary),
            // Prayer Leader Mode (pimpin_doa), ice breaking, or teacher-initiated music duck,
            // non-teacher voices are explicitly permitted (e.g. students leading prayer or participating in material).
            const isStudentResponseWindow =
              Boolean(activeAttendanceClassRef.current) ||
              Boolean(pendingFrontQuizRef.current) ||
              Boolean(studentQuizActiveRef.current) ||
              isSlideOpenRef.current ||
              isPrayerLeaderActiveRef.current ||
              taskModeRef.current === 'ice_breaking' ||
              isMusicDuckedForVoiceRef.current;

            // Continuous 16kHz 1024-sample (64ms window, 32ms hop) biometric evaluation whenever profile is enrolled.
            // Runs in normal mode, Teaching Standby (so only Pak Guru's voice wakes standby!), AND in the background
            // during open student windows (so Pak Guru's commands remain authenticated while students speak freely).
            let sawVoicedFrameThisChunk = false;
            let justVerifiedTeacher = false;
            if (enrolledProfile) {
              const prevRing = voiceAnalysisRing16kRef.current;
              const combined = new Float32Array(prevRing.length + pcm16k.length);
              combined.set(prevRing, 0);
              combined.set(pcm16k, prevRing.length);

              const recordClearNonTeacherFrame = (feat: VoiceFrameFeatures) => {
                // Never track/refuse non-teacher speech while student/material/prayer mode is active
                if (isStudentResponseWindow) return;
                // Ignore unclear, quiet, muffled, or noisy room sounds (only clear close-mic tonal speech!)
                const isClearCloseSpeech =
                  feat.rms >= 0.065 &&
                  feat.zcr >= 0.01 &&
                  feat.zcr <= 0.22 &&
                  feat.pitchHz >= 75 &&
                  feat.pitchHz <= 350;
                if (!isClearCloseSpeech) return;

                if (nonTeacherFirstFrameAtRef.current === 0) {
                  nonTeacherFirstFrameAtRef.current = now;
                }
                nonTeacherSpokenFramesRef.current += 1;
                nonTeacherVoiceFramesRef.current.push(feat);
                if (nonTeacherVoiceFramesRef.current.length > 26) {
                  nonTeacherVoiceFramesRef.current.shift();
                }

                // Track sustained, clear non-teacher speech timestamp so the instruction-intent watcher
                // can politely refuse ONLY if an actual spoken instruction is detected (ignoring unclear/casual sounds!).
                if (
                  nonTeacherSpokenFramesRef.current >= 10 &&
                  now - nonTeacherFirstFrameAtRef.current >= 320 &&
                  hasLiveHumanSpeechDynamics(nonTeacherVoiceFramesRef.current)
                ) {
                  const nonMatch = matchVoiceFramesToProfile(
                    nonTeacherVoiceFramesRef.current,
                    enrolledProfile
                  );
                  const strictFloor =
                    getThresholdForSensitivity(
                      enrolledProfile.sensitivity,
                      enrolledProfile.profileVersion === 4
                    ) - 0.06;
                  if (!nonMatch.matched && nonMatch.score < strictFloor) {
                    lastNonTeacherVoiceAtRef.current = now;
                  }
                }
              };

              let offset = 0;
              while (combined.length - offset >= 1024) {
                const window1024 = combined.subarray(offset, offset + 1024);
                offset += 512; // 32ms hop for blazing-fast ~128ms teacher recognition!
                const feat = extractVoiceFrameFeatures(window1024, 16000);
                if (!feat) continue;

                sawVoicedFrameThisChunk = true;
                // Separate distinct utterances cleanly so non-teacher & teacher frames NEVER mix
                if (lastVoicedFrameAtRef.current > 0 && now - lastVoicedFrameAtRef.current > 520) {
                  liveVoiceFramesRef.current = [];
                  teacherPreBufferRef.current = [];
                  consecutiveMismatchFramesRef.current = 0;
                  nonTeacherSpokenFramesRef.current = 0;
                  nonTeacherVoiceFramesRef.current = [];
                  nonTeacherFirstFrameAtRef.current = 0;
                }
                lastVoicedFrameAtRef.current = now;

                const frameConsistent = isSingleFrameConsistentWithProfile(feat, enrolledProfile);
                if (frameConsistent) {
                  consecutiveMismatchFramesRef.current = 0;
                } else {
                  consecutiveMismatchFramesRef.current += 1;
                  recordClearNonTeacherFrame(feat);
                  // ANTI-HIJACK LOCKDOWN: while Pak Guru is ALREADY verified mid-sentence, tolerate up to 11
                  // mismatched frames (~350ms) so stressed syllables or mic angle shifts NEVER cut off his command!
                  // When NOT verified yet, 6 consecutive alien frames keep non-teachers firmly blocked.
                  const hijackLimit = now <= voiceVerifiedUntilRef.current ? 11 : 6;
                  if (consecutiveMismatchFramesRef.current >= hijackLimit) {
                    voiceVerifiedUntilRef.current = 0;
                    lastTeacherToolAuthUntilRef.current = 0;
                    teacherPreBufferRef.current = [];
                    liveVoiceFramesRef.current = [];
                    continue;
                  }
                }

                const buf = liveVoiceFramesRef.current;
                buf.push(feat);
                if (buf.length > 8) buf.shift();

                if (buf.length >= 2) {
                  const match = matchVoiceFramesToProfile(buf, enrolledProfile);
                  if (match.matched) {
                    const wasVerified = now <= voiceVerifiedUntilRef.current;
                    // Smooth rolling 3.2s audio latch refreshed every 32ms so consecutive commands stay instant
                    voiceVerifiedUntilRef.current = now + 3200;
                    lastTeacherToolAuthUntilRef.current = now + 14000;
                    consecutiveMismatchFramesRef.current = 0;
                    nonTeacherSpokenFramesRef.current = 0;
                    nonTeacherVoiceFramesRef.current = [];
                    nonTeacherFirstFrameAtRef.current = 0;
                    lastNonTeacherVoiceAtRef.current = 0;
                    if (!wasVerified) {
                      justVerifiedTeacher = true;
                    }
                    if (!isTeachingStandbyRef.current && now - lastVoiceBannerAtRef.current > 8000) {
                      lastVoiceBannerAtRef.current = now;
                      flashWakeBanner('Suara Pak Guru Asari dikenali · Perintah aktif');
                    }
                  } else if (buf.length >= 5 && now > voiceVerifiedUntilRef.current) {
                    teacherPreBufferRef.current = [];
                    recordClearNonTeacherFrame(feat);
                  }
                }
              }

              // Keep remaining <1024 samples for the next mic callback
              voiceAnalysisRing16kRef.current =
                offset > 0 ? combined.slice(offset) : combined.length > 2048 ? combined.slice(-1024) : combined;

              if (!sawVoicedFrameThisChunk && lastVoicedFrameAtRef.current > 0) {
                const silenceMs = now - lastVoicedFrameAtRef.current;
                if (silenceMs > 950) {
                  liveVoiceFramesRef.current = [];
                  teacherPreBufferRef.current = [];
                  consecutiveMismatchFramesRef.current = 0;
                  nonTeacherSpokenFramesRef.current = 0;
                  nonTeacherVoiceFramesRef.current = [];
                  nonTeacherFirstFrameAtRef.current = 0;
                }
                // Let trailing silence pass cleanly so Gemini VAD commits fast AND quick follow-up words
                // stay unlocked, then re-lock the upstream gate after 2.4s of silence.
                if (silenceMs > 2400 && now <= voiceVerifiedUntilRef.current) {
                  voiceVerifiedUntilRef.current = 0;
                }
              }
            }

            // While in Teaching Standby (Pak Guru Asari is lecturing on slides):
            // Gate audio from Gemini Live so robot NEVER interrupts! Keep rolling ~2s binary buffer for instant wake.
            if (isTeachingStandbyRef.current) {
              const ring = standbyAudioRingRef.current;
              ring.push(pcmBuffer);
              if (ring.length > 24) ring.shift();
              return;
            }

            // While music is playing and Pak Guru has NOT triple-tapped the screen to give an instruction,
            // keep the robots purely dancing through all 16 styles by gating ambient music PCM completely.
            // Once Pak Guru triple-taps the screen, isMusicDuckedForVoice becomes true, music drops to 4%,
            // and clean voice flows straight to Gemini Live immediately.
            if (isBackgroundMusicPlayingRef.current && !isMusicDuckedForVoiceRef.current) {
              return;
            }

            // STRICT UPSTREAM TEACHER VOICEPRINT GATE:
            // When Pak Guru Asari has enrolled his voiceprint, ONLY stream audio to Gemini Live
            // when the voice matches Pak Guru Asari — UNLESS an open classroom window is active
            // (roll call, student quiz, Material Mode, Prayer Leader Mode, ice breaking, or music duck).
            if (enrolledProfile && !isStudentResponseWindow) {
              if (justVerifiedTeacher && teacherPreBufferRef.current.length > 0) {
                const preChunks = teacherPreBufferRef.current;
                teacherPreBufferRef.current = [];
                for (const chunk of preChunks) {
                  ws.send(chunk);
                }
              }

              if (now <= voiceVerifiedUntilRef.current) {
                ws.send(pcmBuffer);
              } else {
                // Keep a rolling ~800ms pre-buffer while evaluating speech so the first syllable ("Ha-lo Jo...")
                // is NEVER clipped once verified; NEVER forward unverified voices to Gemini Live!
                if (
                  sawVoicedFrameThisChunk ||
                  (lastVoicedFrameAtRef.current > 0 && now - lastVoicedFrameAtRef.current < 340)
                ) {
                  const pre = teacherPreBufferRef.current;
                  pre.push(pcmBuffer);
                  if (pre.length > 18) pre.shift();
                } else {
                  teacherPreBufferRef.current = [];
                }
              }
              return;
            }

            ws.send(pcmBuffer);
          }).then((handle) => {
            if (wsRef.current !== ws) {
              handle.dispose();
              return;
            }
            micCaptureRef.current = handle;
          });
        };

        ws.onmessage = (event) => {
          // Fast path: raw binary PCM16 audio frame from server (zero JSON parse, zero atob!)
          if (event.data instanceof ArrayBuffer) {
            if (isSwitchingCharacterRef.current) return;

            if (
              castModeRef.current === 'both' &&
              !partnerHandoffCallbackRef.current &&
              !handoverTriggeredForTurnRef.current
            ) {
              const spokenByUser = (
                currentUserTurnTranscriptRef.current || studentBufferRef.current
              ).trim();
              const targetRobot =
                pendingDualTargetRef.current ?? detectExplicitAddressedRobot(spokenByUser);
              if (targetRobot && targetRobot !== activeCharacterRef.current) {
                handoverTriggeredForTurnRef.current = true;
                pendingDualTargetRef.current = null;
                stopAllPlayback();
                onDualSpeakerHandoffRef.current?.(targetRobot, spokenByUser);
                return;
              }
            }

            serverTurnDoneRef.current = false;
            hasAudioInCurrentTurnRef.current = true;
            if (partnerHandoffCallbackRef.current) {
              partnerHandoffAudioReceivedRef.current = true;
              if (partnerHandoffNudgeTimerRef.current !== null) {
                window.clearTimeout(partnerHandoffNudgeTimerRef.current);
                partnerHandoffNudgeTimerRef.current = null;
              }
            }
            schedulePcmBinary(event.data);
            return;
          }

          if (typeof event.data !== 'string') return;

          let msg: Record<string, unknown>;
          try {
            msg = JSON.parse(event.data);
          } catch {
            return;
          }

          const type = String(msg.type || '');

          if (type === 'pong') {
            return;
          }

          if (type === 'audioConfig' && typeof msg.sampleRate === 'number') {
            pcmPlayerRef.current?.setSourceSampleRate(msg.sampleRate);
            return;
          }

          if (type === 'ready') {
            reconnectAttemptsRef.current = 0;
            wsReconnectAttemptsRef.current = 0;
            isSwitchingCharacterRef.current = false;
            currentUserTurnTranscriptRef.current = '';
            pendingDualTargetRef.current = null;
            hasAudioInCurrentTurnRef.current = false;
            handoverTriggeredForTurnRef.current = false;
            // Sapaan cukup sekali saat aplikasi terbuka: begitu sesi aktif, perintah langsung diizinkan tanpa perlu mengulang sapaan!
            if (!voiceProfileRef.current) {
              wakeAuthorizedUntilRef.current = Number.MAX_SAFE_INTEGER;
            }
            setConnectionStatus('live');
            setRobotState('listening');
            setStatusMessage(
              jarvisStandby
                ? `${botUpper} aktif — silakan beri perintah langsung, Pak Guru Asari`
                : targetTaskMode === 'ice_breaking' && targetGame
                ? `Ice Breaking: ${targetGame.title}`
                : `${botUpper} menampilkan Slide ${targetSlide.slideNumber}: ${targetSlide.shortTitle}`
            );
            if (jarvisStandby) {
              flashWakeBanner(`${botUpper} Aktif · Silakan beri perintah langsung`);
            }
            return;
          }

          if (type === 'switched') {
            if (switchSafetyTimerRef.current !== null) {
              window.clearTimeout(switchSafetyTimerRef.current);
              switchSafetyTimerRef.current = null;
            }
            reconnectAttemptsRef.current = 0;
            wsReconnectAttemptsRef.current = 0;
            isSwitchingCharacterRef.current = false;
            currentUserTurnTranscriptRef.current = '';
            pendingDualTargetRef.current = null;
            hasAudioInCurrentTurnRef.current = false;
            handoverTriggeredForTurnRef.current = false;
            const switchedChar: AssistantCharacter =
              msg.character === 'jora' ? 'jora' : 'joe';
            activeCharacterRef.current = switchedChar;
            if (!voiceProfileRef.current) {
              wakeAuthorizedUntilRef.current = Number.MAX_SAFE_INTEGER;
            }
            if (inputAudioCtxRef.current?.state === 'suspended') {
              void inputAudioCtxRef.current.resume().catch(() => {});
            }
            if (outputAudioCtxRef.current?.state === 'suspended') {
              void outputAudioCtxRef.current.resume().catch(() => {});
            }
            const switchedUpper = switchedChar === 'jora' ? 'JORA' : 'JOE';
            setConnectionStatus('live');
            if (isTeachingStandbyRef.current) {
              setRobotState('standby');
            } else {
              setRobotState('listening');
              setStatusMessage(`${switchedUpper} aktif — silakan beri perintah, Pak Guru Asari`);
            }
            return;
          }

          if (type === 'toolCall' && Array.isArray(msg.calls)) {
            if (isSwitchingCharacterRef.current) return;
            const rawCalls = msg.calls as LiveToolCall[];
            // Deduplicate tool call IDs so the exact same tool call can never execute or trigger audio twice
            const calls = rawCalls.filter((c) => {
              if (!c.id) return true;
              if (handledToolCallIdsRef.current.has(c.id)) return false;
              handledToolCallIdsRef.current.add(c.id);
              if (handledToolCallIdsRef.current.size > 48) {
                const oldest = handledToolCallIdsRef.current.values().next().value;
                if (oldest) handledToolCallIdsRef.current.delete(oldest);
              }
              return true;
            });
            if (calls.length === 0) return;

            // Handle seamless dual-robot conversation turn handoff immediately without wake-word friction
            const handoverCall = calls.find((c) => c.name === 'hand_over_to_partner');
            if (handoverCall && castModeRef.current === 'both') {
              const targetArg = String(handoverCall.args?.targetRobot || '').toLowerCase();
              const targetChar: AssistantCharacter = targetArg === 'jora' ? 'jora' : 'joe';
              if (targetChar !== activeCharacterRef.current) {
                handoverTriggeredForTurnRef.current = true;
                stopAllPlayback();
                const fallbackMsg =
                  currentUserTurnTranscriptRef.current.trim() || studentBufferRef.current.trim();
                const userMsg =
                  String(handoverCall.args?.userMessage || '').trim() || fallbackMsg;
                onExecuteToolCallRef.current({
                  ...handoverCall,
                  args: {
                    ...handoverCall.args,
                    targetRobot: targetChar,
                    userMessage: userMsg,
                  },
                });
                // Old session is immediately closed by switchCharacter; skip sending toolResponse to it.
                return;
              }
            }

            // Deterministic dual-mode tool interception:
            // If Pak Guru explicitly addressed the OTHER robot (e.g. "Untuk JOE, nyalakan musik")
            // and the wrong robot (JORA) tries to run a non-summon tool, hand over cleanly to JOE first!
            const spokenForTools = (
              currentUserTurnTranscriptRef.current || studentBufferRef.current
            ).trim();
            if (
              castModeRef.current === 'both' &&
              !partnerHandoffCallbackRef.current &&
              !handoverTriggeredForTurnRef.current
            ) {
              const targetFromSpeech =
                pendingDualTargetRef.current ?? detectExplicitAddressedRobot(spokenForTools);
              const isStageSummonCall = calls.some((c) => c.name === 'summon_assistant_robot');
              if (
                targetFromSpeech &&
                targetFromSpeech !== activeCharacterRef.current &&
                !isStageSummonCall
              ) {
                handoverTriggeredForTurnRef.current = true;
                pendingDualTargetRef.current = null;
                stopAllPlayback();
                onDualSpeakerHandoffRef.current?.(targetFromSpeech, spokenForTools);
                return;
              }
            }

            const hasWakeInBuffer = HAI_JOE_WAKE_REGEX.test(studentBufferRef.current);
            const hasFreshVoiceFrameMatch =
              Boolean(voiceProfileRef.current) &&
              liveVoiceFramesRef.current.length >= 2 &&
              matchVoiceFramesToProfile(
                liveVoiceFramesRef.current,
                voiceProfileRef.current!
              ).matched;
            const hasVoicePrintAuth =
              Boolean(voiceProfileRef.current) &&
              (Date.now() <= voiceVerifiedUntilRef.current ||
                Date.now() <= lastTeacherToolAuthUntilRef.current ||
                hasFreshVoiceFrameMatch);
            // Strict voiceprint policy: when Pak Guru Asari's voiceprint is enrolled,
            // non-teacher voices CANNOT bypass it merely by saying "Halo Joe/Jora".
            const hasWakeAuth = voiceProfileRef.current
              ? hasVoicePrintAuth || isMusicDuckedForVoiceRef.current
              : hasWakeInBuffer ||
                Date.now() <= wakeAuthorizedUntilRef.current ||
                isMusicDuckedForVoiceRef.current;

            const responses = calls.map((rawCall) => {
              let call = rawCall;
              // Deterministic music-vs-hide & anti-disappearance safety guard:
              // 1) NEVER allow JOE or JORA to hide or stop session when Pak Guru asked for music!
              // 2) NEVER allow ANY visible robot to disappear from screen unless Pak Guru Asari EXPLICITLY ordered it!
              // 3) When JOE is on screen and Pak Guru says "JOE panggil JORA" (or vice versa),
              //    ALWAYS upgrade target to "both" so the calling robot NEVER disappears!
              if (
                (call.name === 'summon_assistant_robot' &&
                  String(call.args?.target || '').toLowerCase() === 'none') ||
                (call.name === 'control_app_feature' &&
                  String(call.args?.feature || '') === 'stop_session')
              ) {
                if (MUSIC_COMMAND_REGEX.test(spokenForTools)) {
                  const shouldPlayMusic = !MUSIC_STOP_REGEX.test(spokenForTools);
                  const detectedTrack = shouldPlayMusic
                    ? /\b(gigile|gigil|gigi\s*le|gegile|versi 5|nomor 5|lagu 5|kelima)\b/i.test(
                        spokenForTools
                      )
                      ? 'gigile'
                      : /\b(morindo|morindu|merindu|marindo|murindo|versi 4|nomor 4|lagu 4|keempat)\b/i.test(
                          spokenForTools
                        )
                      ? 'morindo'
                      : /\b(anak|versi 2|nomor 2|kedua)\b/i.test(spokenForTools)
                      ? 'vokal_anak'
                      : /\b(dewasa|versi 3|nomor 3|ketiga)\b/i.test(spokenForTools)
                      ? 'vokal_dewasa'
                      : /\b(instrumen|instrumental|versi 1|nomor 1|pertama)\b/i.test(spokenForTools)
                      ? 'instrumen'
                      : undefined
                    : undefined;
                  call = {
                    ...call,
                    name: 'control_app_feature',
                    args: {
                      feature: 'background_music',
                      enabled: shouldPlayMusic,
                      ...(detectedTrack ? { track: detectedTrack } : {}),
                    },
                  };
                } else if (
                  call.name === 'summon_assistant_robot' &&
                  String(call.args?.target || '').toLowerCase() === 'none' &&
                  !EXPLICIT_HIDE_ROBOT_REGEX.test(spokenForTools)
                ) {
                  return {
                    id: rawCall.id,
                    name: rawCall.name,
                    response: {
                      ok: false,
                      blocked: true,
                      reason:
                        'DITOLAK MUTLAK: Pak Guru Asari TIDAK menyuruh menyembunyikan robot! Robot dilarang menghilang dari layar sebelum ada perintah eksplisit dari Pak Guru Asari. Tetap tampil di layar dan balas 100% dalam Bahasa Indonesia.',
                    },
                  };
                }
              }

              if (call.name === 'summon_assistant_robot') {
                const reqTarget = String(call.args?.target || '').toLowerCase();
                const reqDismiss = String(call.args?.dismissRobot || '').toLowerCase();
                const currentCast = castModeRef.current;
                const explicitRemove =
                  EXPLICIT_HIDE_ROBOT_REGEX.test(spokenForTools) ||
                  EXPLICIT_SOLO_REPLACE_REGEX.test(spokenForTools);

                // If explicit rest/dismissal command targets a specific robot, ensure calledByPartner is false
                if (explicitRemove && (reqDismiss === 'joe' || reqDismiss === 'jora' || reqDismiss === 'both')) {
                  call = {
                    ...call,
                    args: {
                      ...call.args,
                      calledByPartner: false,
                    },
                  };
                }

                // If JOE is visible and summons JORA (or JORA is visible and summons JOE) without an explicit hide/replace order,
                // keep the caller on stage by upgrading target -> "both"!
                if (
                  !explicitRemove &&
                  ((currentCast === 'joe' && reqTarget === 'jora') ||
                    (currentCast === 'jora' && reqTarget === 'joe'))
                ) {
                  call = {
                    ...call,
                    args: {
                      ...call.args,
                      target: 'both',
                      calledByPartner: true,
                    },
                  };
                } else if (
                  !explicitRemove &&
                  currentCast === 'both' &&
                  (reqTarget === 'joe' || reqTarget === 'jora')
                ) {
                  // Both robots are already on stage and Pak Guru did NOT tell either robot to hide -> keep BOTH visible!
                  if (reqTarget !== activeCharacterRef.current) {
                    handoverTriggeredForTurnRef.current = true;
                    pendingDualTargetRef.current = null;
                    stopAllPlayback();
                    onDualSpeakerHandoffRef.current?.(reqTarget, spokenForTools);
                    return {
                      id: rawCall.id,
                      name: rawCall.name,
                      response: {
                        ok: true,
                        keptBothVisible: true,
                        handedOverTo: reqTarget,
                      },
                    };
                  }
                  return {
                    id: rawCall.id,
                    name: rawCall.name,
                    response: {
                      ok: false,
                      blocked: true,
                      reason:
                        'DITOLAK MUTLAK: Kedua robot JOE dan JORA sudah tampil di layar dan Pak Guru Asari TIDAK menyuruh salah satunya bersembunyi! Tetap tampil berdua di layar dan balas 100% dalam Bahasa Indonesia.',
                    },
                  };
                }
              }

              // During active attendance, student voices may ONLY trigger mark_attendance (never finalize/other tools when voiceprint is active!)
              const isActiveRollCallMark =
                Boolean(activeAttendanceClassRef.current) &&
                (call.name === 'mark_attendance' ||
                  (!voiceProfileRef.current && call.name === 'finalize_attendance_recap'));
              const isFrontQuizConfirm =
                call.name === 'confirm_student_at_front' && Boolean(pendingFrontQuizRef.current);
              const isConfirmedStandbyTool =
                call.name === 'enter_standby_mode' &&
                (voiceProfileRef.current
                  ? hasVoicePrintAuth
                  : botAskedStandbyConfirmRef.current ||
                    Boolean(studentQuizActiveRef.current) ||
                    Boolean(pendingFrontQuizRef.current) ||
                    isSlideOpenRef.current ||
                    hasWakeAuth);
              const isDirectRobotSummon =
                call.name === 'summon_assistant_robot' &&
                (!voiceProfileRef.current || hasVoicePrintAuth || hasWakeAuth);
              const isDualPartnerHandover =
                call.name === 'hand_over_to_partner' &&
                castModeRef.current === 'both' &&
                (!voiceProfileRef.current || hasVoicePrintAuth);

              const activeVoiceDesc =
                activeCharacterRef.current === 'jora'
                  ? 'wanita dewasa Indonesia yang hangat, ceria, dan stabil'
                  : 'pria dewasa Indonesia yang sama, hangat, dan stabil';

              // Special security & anti-hallucination rule for opening Dashboard Admin via robot voice:
              // 1) NEVER open Dashboard Admin unless Pak Guru Asari EXPLICITLY asked to open Dashboard Admin/Guru!
              // 2) If Pak Guru Asari's voiceprint is enrolled AND recognized on this command -> open directly WITHOUT a second voice gate!
              // 3) If Pak Guru Asari's voiceprint is enrolled AND NOT recognized -> BLOCK opening Dashboard Admin completely!
              const isOpenAdminMenuCall =
                call.name === 'control_app_menu' &&
                String(call.args?.menu || '') === 'admin' &&
                String(call.args?.action || 'open') !== 'close';

              if (isOpenAdminMenuCall) {
                const adminCommandText = `${spokenForTools} ${pendingHandoffUserMessageRef.current}`.trim();
                const hasAdminTarget =
                  /\b(dashboard|dasbor|dasboard|dasbord|admin|administrator|panel\s+guru)\b/i.test(
                    adminCommandText
                  );
                const hasOpenVerb =
                  /\b(buka|bukakan|tampilkan|tampil|masuk|lihat|perlihatkan|akses)\b/i.test(
                    adminCommandText
                  );
                const hasExplicitAdminPair = /\b(dashboard|dasbor|dasboard|dasbord)\s+(admin|guru)\b/i.test(
                  adminCommandText
                );
                const isCloseIntentOnly =
                  /\b(tutup|close|keluar|sembunyikan)\b/i.test(adminCommandText) && !hasOpenVerb;

                if (!hasAdminTarget || (!hasOpenVerb && !hasExplicitAdminPair) || isCloseIntentOnly) {
                  return {
                    id: rawCall.id,
                    name: rawCall.name,
                    response: {
                      ok: false,
                      blocked: true,
                      reason:
                        'DITOLAK MUTLAK: Pak Guru Asari TIDAK memerintahkan membuka Dashboard Admin! DILARANG membuka Dashboard Admin tanpa perintah eksplisit seperti "buka dashboard admin" atau "buka dashboard guru". Abaikan pemanggilan menu admin ini dan tanggapi ucapan asli Pak Guru Asari dalam Bahasa Indonesia.',
                    },
                  };
                }

                if (voiceProfileRef.current) {
                  const freshVoiceMatch =
                    hasVoicePrintAuth ||
                    (liveVoiceFramesRef.current.length >= 2 &&
                      matchVoiceFramesToProfile(
                        liveVoiceFramesRef.current,
                        voiceProfileRef.current
                      ).matched);

                  if (!freshVoiceMatch) {
                    updateFacialMood('serious');
                    flashWakeBanner(
                      'Akses Dashboard Admin ditolak · Suara tidak dikenali sebagai Pak Guru Asari'
                    );
                    return {
                      id: rawCall.id,
                      name: rawCall.name,
                      response: {
                        ok: false,
                        blocked: true,
                        reason: `AKSES DASHBOARD ADMIN DITOLAK: Sensor suara tidak mengenali suara perintah ini sebagai suara asli Pak Guru Asari, sehingga Dashboard Admin BELUM diizinkan dibuka! Tolak dengan sopan, ramah, dan jelas dalam 1–2 kalimat Bahasa Indonesia (suara ${activeVoiceDesc}) bahwa Dashboard Admin hanya boleh dibuka langsung oleh suara Pak Guru Asari.`,
                      },
                    };
                  }

                  // Voice matched Pak Guru Asari! Mark tool call so AdminDashboardModal opens directly without showing voice gate again.
                  voiceVerifiedUntilRef.current = Date.now() + 20000;
                  call = {
                    ...call,
                    args: {
                      ...call.args,
                      voiceVerifiedAdmin: true,
                    },
                  };
                }
              }

              if (
                !hasWakeAuth &&
                !isActiveRollCallMark &&
                !isFrontQuizConfirm &&
                !isConfirmedStandbyTool &&
                !isDirectRobotSummon &&
                !isDualPartnerHandover &&
                !(isOpenAdminMenuCall && Boolean(call.args?.voiceVerifiedAdmin))
              ) {
                const usingVoicePrint = Boolean(voiceProfileRef.current);
                const inOpenStudentMode =
                  isPrayerLeaderActiveRef.current || isSlideOpenRef.current;
                const spokenLen = (
                  currentUserTurnTranscriptRef.current || studentBufferRef.current
                ).trim().length;
                const isUnclearOrShort = spokenLen < 8;

                if (inOpenStudentMode || isUnclearOrShort) {
                  return {
                    id: call.id,
                    name: call.name,
                    response: {
                      ok: false,
                      blocked: true,
                      reason: inOpenStudentMode
                        ? 'PERINTAH TOOL DIABAIKAN: Saat Mode Materi atau Pimpin Doa berlangsung, suara siswa diperbolehkan untuk memimpin doa/berpartisipasi materi, tetapi tidak menjalankan perintah kendali aplikasi. JANGAN ucapkan "Mohon maaf, ini bukan suara Pak Guru Asari."! Jika siswa sedang memimpin doa, dengarkan dengan khidmat atau ucapkan "Aamiin" setelah selesai; jika materi, tanggapi materi dengan ramah atau diam saja.'
                        : 'SUARA TIDAK JELAS: Jangan jalankan tool apa pun dan JANGAN ucapkan "Mohon maaf, ini bukan suara Pak Guru Asari." — cukup DIAM SAJA.',
                    },
                  };
                }

                updateFacialMood('smile');
                flashWakeBanner(
                  usingVoicePrint
                    ? 'Ditolak · Suara tidak cocok dengan Pak Guru Asari'
                    : 'Ditolak · Wajib kata kunci "Halo Joe / Halo Jora" dari Pak Guru Asari'
                );
                return {
                  id: call.id,
                  name: call.name,
                  response: {
                    ok: false,
                    blocked: true,
                    reason: usingVoicePrint
                      ? `PERINTAH DITOLAK: Sensor sidik suara mendeteksi suara yang jelas ini BUKAN suara asli Pak Guru Asari. JANGAN laksanakan perintah ini! Ucapkan HANYA 1 kalimat yang sangat santun dan singkat dalam Bahasa Indonesia dengan suara ${activeVoiceDesc}: "Mohon maaf, ini bukan suara Pak Guru Asari." lalu LANGSUNG DIAM.`
                      : `PERINTAH DITOLAK: Pengguna tidak mengucapkan kata kunci "Halo Joe" atau "Halo Jora" dari Pak Guru Asari. JANGAN laksanakan perintah ini! Balas singkat dan santun 1 kalimat Bahasa Indonesia dengan suara ${activeVoiceDesc}: "Mohon maaf, ini bukan suara Pak Guru Asari." lalu LANGSUNG DIAM.`,
                  },
                };
              }

              if (
                call.name === 'open_chapter_material' ||
                (call.name === 'control_slide' && String(call.args?.action || 'open') !== 'close') ||
                call.name === 'play_youtube_video' ||
                (call.name === 'control_app_menu' &&
                  String(call.args?.action || 'open') === 'open' &&
                  (String(call.args?.menu || '') === 'slide' ||
                    String(call.args?.menu || '') === 'rangkuman' ||
                    String(call.args?.menu || '') === 'public_speaking')) ||
                (call.name === 'control_app_feature' &&
                  String(call.args?.feature || '') === 'task_mode')
              ) {
                lastTurnRanSlideToolRef.current = true;
              }

              if (
                call.name === 'start_ice_breaking' ||
                call.name === 'perform_robot_gesture' ||
                call.name === 'summon_assistant_robot'
              ) {
                updateFacialMood('smile');
              } else if (
                call.name === 'pick_random_student' &&
                String(call.args?.purpose || '') === 'pimpin_doa'
              ) {
                isPrayerLeaderActiveRef.current = true;
                updateFacialMood('serious');
              }

              const result = onExecuteToolCallRef.current(call);
              const isJoraNow = activeCharacterRef.current === 'jora';
              return {
                id: rawCall.id,
                name: rawCall.name,
                response: {
                  ...result,
                  identitasWajib: isJoraNow
                    ? 'Kamu adalah JORA (asisten robot perempuan bersuara wanita dewasa ceria). Sebut dirimu "Jora", JANGAN pernah menyebut dirimu "Joe"!'
                    : 'Kamu adalah JOE (asisten robot laki-laki bersuara pria dewasa hangat). Sebut dirimu "Joe", JANGAN pernah menyebut dirimu "Jora"!',
                  bahasaWajib: `KUNCI BAHASA MUTLAK: Balas 100% HANYA dalam Bahasa Indonesia murni (dilarang sepatah kata pun Bahasa Inggris/asing!) dengan karakter suara ${activeVoiceDesc}.`,
                },
              };
            });
            if (ws.readyState === WebSocket.OPEN && !isSwitchingCharacterRef.current) {
              if (partnerHandoffCallbackRef.current) {
                serverTurnDoneRef.current = false;
              }
              ws.send(JSON.stringify({ type: 'toolResponse', responses }));
            }
            return;
          }

          if (type === 'audio' && typeof msg.data === 'string') {
            if (isSwitchingCharacterRef.current) return;

            if (
              castModeRef.current === 'both' &&
              !partnerHandoffCallbackRef.current &&
              !handoverTriggeredForTurnRef.current
            ) {
              const spokenByUser = (
                currentUserTurnTranscriptRef.current || studentBufferRef.current
              ).trim();
              const targetRobot =
                pendingDualTargetRef.current ?? detectExplicitAddressedRobot(spokenByUser);
              if (targetRobot && targetRobot !== activeCharacterRef.current) {
                handoverTriggeredForTurnRef.current = true;
                pendingDualTargetRef.current = null;
                stopAllPlayback();
                onDualSpeakerHandoffRef.current?.(targetRobot, spokenByUser);
                return;
              }
            }

            serverTurnDoneRef.current = false;
            hasAudioInCurrentTurnRef.current = true;
            if (partnerHandoffCallbackRef.current) {
              partnerHandoffAudioReceivedRef.current = true;
              if (partnerHandoffNudgeTimerRef.current !== null) {
                window.clearTimeout(partnerHandoffNudgeTimerRef.current);
                partnerHandoffNudgeTimerRef.current = null;
              }
            }
            schedulePcmChunk(msg.data);
            return;
          }

          if (type === 'interrupted') {
            // Teacher/student interrupted! Stop playback immediately & pause auto slide advancement
            clearScheduledTimers();
            stopAllPlayback();
            serverTurnDoneRef.current = false;
            pendingDualTargetRef.current = null;
            hasAudioInCurrentTurnRef.current = false;
            handoverTriggeredForTurnRef.current = false;
            autoSlidePausedRef.current = true;
            setAutoSlidePaused(true);
            setRobotState('listening');
            updateFacialMood('neutral');
            const liveUpper = activeCharacterRef.current === 'jora' ? 'JORA' : 'JOE';
            setStatusMessage(`${liveUpper} menyimak instruksi / pertanyaan...`);
            return;
          }

          if (type === 'inputTranscript' && typeof msg.text === 'string') {
            if (isSwitchingCharacterRef.current) return;
            // Cancel pending auto-standby countdown ONLY when it is a bare-greeting grace window
            // (never cancel locked auto-standby right after opening material, finishing an explanation, or confirmed standby!)
            if (standbyReturnTimerRef.current !== null && !standbyReturnLockedRef.current) {
              window.clearTimeout(standbyReturnTimerRef.current);
              standbyReturnTimerRef.current = null;
            }
            studentBufferRef.current += msg.text;
            currentUserTurnTranscriptRef.current += msg.text;
            if (castModeRef.current === 'both') {
              const recentCmd = currentUserTurnTranscriptRef.current.slice(-200);
              const detected = detectAddressedRobotWithConfidence(recentCmd);
              if (detected) {
                const commitDualTarget = (addressed: AssistantCharacter) => {
                  pendingDualTargetRef.current = addressed;
                  onAddressedRobotChangeRef.current?.(addressed);
                  // If inputTranscript arrived right after the wrong robot started its first audio chunk,
                  // immediately cut the wrong voice and hand over to the addressed robot!
                  if (
                    hasAudioInCurrentTurnRef.current &&
                    addressed !== activeCharacterRef.current &&
                    !partnerHandoffCallbackRef.current &&
                    !handoverTriggeredForTurnRef.current
                  ) {
                    handoverTriggeredForTurnRef.current = true;
                    pendingDualTargetRef.current = null;
                    stopAllPlayback();
                    onDualSpeakerHandoffRef.current?.(
                      addressed,
                      currentUserTurnTranscriptRef.current.trim()
                    );
                  }
                };

                if (detected.confidence === 'high') {
                  if (dualRouteDebounceTimerRef.current !== null) {
                    window.clearTimeout(dualRouteDebounceTimerRef.current);
                    dualRouteDebounceTimerRef.current = null;
                  }
                  commitDualTarget(detected.target);
                  if (handoverTriggeredForTurnRef.current) return;
                } else {
                  // Bare trailing "...jo": hold only 160ms so streaming "Jo...ra" finishes arriving before committing!
                  if (dualRouteDebounceTimerRef.current !== null) {
                    window.clearTimeout(dualRouteDebounceTimerRef.current);
                  }
                  const candidate = detected.target;
                  dualRouteDebounceTimerRef.current = window.setTimeout(() => {
                    dualRouteDebounceTimerRef.current = null;
                    const latestCmd = currentUserTurnTranscriptRef.current.slice(-200);
                    const rechecked = detectAddressedRobotWithConfidence(latestCmd);
                    commitDualTarget(rechecked ? rechecked.target : candidate);
                  }, 160);
                }
              }
            }
            if (HAI_JOE_WAKE_REGEX.test(studentBufferRef.current)) {
              wakeAuthorizedUntilRef.current = Date.now() + 25000;
              const liveUpper = activeCharacterRef.current === 'jora' ? 'JORA' : 'JOE';
              flashWakeBanner(`Sapaan terverifikasi · ${liveUpper} siap menerima perintah`);
            }

            // Deterministic safety net: if Pak Guru clearly orders closing the open slide/material
            // ("tutup slide materi", "tutup materi", "tutup presentasi"), close it immediately even if
            // Gemini Live replies verbally without invoking a tool call!
            if (
              isSlideOpenRef.current &&
              CLOSE_SLIDE_MATERIAL_REGEX.test(currentUserTurnTranscriptRef.current)
            ) {
              const teacherAuthorizedToClose = voiceProfileRef.current
                ? Date.now() <= voiceVerifiedUntilRef.current ||
                  Date.now() <= lastTeacherToolAuthUntilRef.current ||
                  isMusicDuckedForVoiceRef.current ||
                  (liveVoiceFramesRef.current.length >= 2 &&
                    matchVoiceFramesToProfile(
                      liveVoiceFramesRef.current,
                      voiceProfileRef.current
                    ).matched)
                : true;
              if (teacherAuthorizedToClose) {
                onExecuteToolCallRef.current({
                  id: `voice-close-slide-${Date.now()}`,
                  name: 'control_slide',
                  args: { action: 'close' },
                });
              }
            }

            // If Pak Guru or a student asks an analytical/reflective question, show a brief thinking expression
            if (
              !isAudioPlaying() &&
              detectUserQuestionThinking(currentUserTurnTranscriptRef.current)
            ) {
              updateFacialMood('thinking');
            }

            // If speaking during auto-slide narration, pause auto-advancement
            if (
              !isJarvisModeRef.current &&
              taskModeRef.current !== 'ice_breaking' &&
              studentBufferRef.current.trim().length > 4
            ) {
              clearScheduledTimers();
              autoSlidePausedRef.current = true;
              setAutoSlidePaused(true);
              const liveUpper = activeCharacterRef.current === 'jora' ? 'JORA' : 'JOE';
              setStatusMessage(`${liveUpper} menanggapi suara di kelas`);
            }
            return;
          }

          if (type === 'outputTranscript' && typeof msg.text === 'string') {
            guruBufferRef.current += msg.text;
            currentSlideSpokenRef.current += msg.text;
            if (/stand\s*by|stand\s*bye/i.test(guruBufferRef.current)) {
              botAskedStandbyConfirmRef.current = true;
            }

            // Automatically adapt robot facial expression (senyum / serius / berpikir) to live spoken sentiment
            const detectedMood = analyzeSpeechSentiment(
              guruBufferRef.current,
              facialMoodRef.current
            );
            updateFacialMood(detectedMood);

            if (taskModeRef.current !== 'ice_breaking') {
              const activeSlide =
                slidesRef.current[activeSlideIndexRef.current] ?? slidesRef.current[0];
              if (activeSlide) {
                const detected = detectActiveSlidePoint(
                  currentSlideSpokenRef.current,
                  activeSlide,
                  currentHighlightPointRef.current
                );
                if (detected !== currentHighlightPointRef.current) {
                  currentHighlightPointRef.current = detected;
                  onHighlightPointRef.current(detected);
                }
              }
            }
            return;
          }

          if (type === 'turnComplete') {
            serverTurnDoneRef.current = true;
            if (pcmPlayerRef.current) {
              pcmPlayerRef.current.markTurnComplete();
            } else {
              serverTurnDoneRef.current = false;
              handleAudioTurnFinished();
            }
            return;
          }

          if (type === 'goAway') {
            // Gemini Live rotates long WebSocket sessions (~10-15 min). Refresh silently so 3+ classes/day stay seamless!
            if (isAudioPlaying()) {
              pendingSessionRefreshRef.current = true;
            } else if (wsRef.current === ws && ws.readyState === WebSocket.OPEN && !isSwitchingCharacterRef.current) {
              const curChar = activeCharacterRef.current;
              const curVoice = curChar === 'jora' ? 'Aoede' : 'Charon';
              const activeSlide =
                slidesRef.current[activeSlideIndexRef.current] ?? slidesRef.current[0];
              const sysInstruction = buildSystemInstruction({
                chapter: chapterRef.current,
                taskMode: taskModeRef.current,
                activeSlide,
                activeGame: activeGameRef.current,
                jarvisStandby: isJarvisModeRef.current,
                rosters: rostersRef.current,
                activeAttendanceClass: activeAttendanceClassRef.current,
                voicePrintEnrolled: Boolean(voiceProfileRef.current),
                slideRole: slideRoleRef.current,
                activeCharacter: curChar,
                castMode: castModeRef.current,
              });
              isSwitchingCharacterRef.current = true;
              if (switchSafetyTimerRef.current !== null) {
                window.clearTimeout(switchSafetyTimerRef.current);
              }
              switchSafetyTimerRef.current = window.setTimeout(() => {
                switchSafetyTimerRef.current = null;
                isSwitchingCharacterRef.current = false;
              }, 4000);
              ws.send(
                JSON.stringify({
                  type: 'switchCharacter',
                  character: curChar,
                  voiceName: curVoice,
                  systemInstruction: sysInstruction,
                  initialPrompt: '',
                })
              );
            }
            return;
          }

          if (type === 'status' && typeof msg.message === 'string') {
            setStatusMessage(msg.message);
            return;
          }

          if (type === 'error') {
            const errText = String(msg.message || 'Gangguan pada sesi suara live.');
            if (reconnectTimerRef.current !== null) {
              window.clearTimeout(reconnectTimerRef.current);
              reconnectTimerRef.current = null;
            }
            isSwitchingCharacterRef.current = false;
            setErrorMessage(errText);
            setConnectionStatus('error');
            setStatusMessage('Koneksi suara terganggu');
            setRobotState('standby');
            return;
          }

          if (type === 'closed') {
            if (wsRef.current === ws) {
              // Automatically recover silently if Gemini Live closed an idle/long connection mid-lesson
              if (
                !userStoppedSessionRef.current &&
                ws.readyState === WebSocket.OPEN &&
                reconnectAttemptsRef.current < 3
              ) {
                reconnectAttemptsRef.current += 1;
                const delayMs = 700 * reconnectAttemptsRef.current;
                isSwitchingCharacterRef.current = true;
                if (reconnectTimerRef.current !== null) {
                  window.clearTimeout(reconnectTimerRef.current);
                }
                reconnectTimerRef.current = window.setTimeout(() => {
                  reconnectTimerRef.current = null;
                  if (
                    userStoppedSessionRef.current ||
                    wsRef.current !== ws ||
                    ws.readyState !== WebSocket.OPEN
                  ) {
                    return;
                  }
                  const curChar = activeCharacterRef.current;
                  const curVoice = curChar === 'jora' ? 'Aoede' : 'Charon';
                  const activeSlide =
                    slidesRef.current[activeSlideIndexRef.current] ?? slidesRef.current[0];
                  const sysInstruction = buildSystemInstruction({
                    chapter: chapterRef.current,
                    taskMode: taskModeRef.current,
                    activeSlide,
                    activeGame: activeGameRef.current,
                    jarvisStandby: isJarvisModeRef.current,
                    rosters: rostersRef.current,
                    activeAttendanceClass: activeAttendanceClassRef.current,
                    voicePrintEnrolled: Boolean(voiceProfileRef.current),
                    slideRole: slideRoleRef.current,
                    activeCharacter: curChar,
                    castMode: castModeRef.current,
                  });
                  ws.send(
                    JSON.stringify({
                      type: 'switchCharacter',
                      character: curChar,
                      voiceName: curVoice,
                      systemInstruction: sysInstruction,
                      initialPrompt: '',
                    })
                  );
                }, delayMs);
                return;
              }
              setConnectionStatus('idle');
              setRobotState('standby');
            }
          }
        };

        let wsDisconnectHandled = false;
        const handleUnexpectedWsDrop = () => {
          if (wsDisconnectHandled) return;
          wsDisconnectHandled = true;
          if (wsRef.current !== ws) return;
          if (wsHeartbeatTimerRef.current !== null) {
            window.clearInterval(wsHeartbeatTimerRef.current);
            wsHeartbeatTimerRef.current = null;
          }
          if (userStoppedSessionRef.current) return;

          // Transparently auto-reconnect on transient Cloud Run / network WebSocket drops (up to 3 attempts)
          if (wsReconnectAttemptsRef.current < 3) {
            wsReconnectAttemptsRef.current += 1;
            const attemptNum = wsReconnectAttemptsRef.current;
            const retryDelayMs = attemptNum === 1 ? 800 : attemptNum === 2 ? 1800 : 3200;
            setErrorMessage(null);
            setConnectionStatus('connecting');
            setStatusMessage(
              `Menyambungkan ulang suara live otomatis (${attemptNum}/3)...`
            );
            if (wsReconnectTimerRef.current !== null) {
              window.clearTimeout(wsReconnectTimerRef.current);
            }
            wsReconnectTimerRef.current = window.setTimeout(() => {
              wsReconnectTimerRef.current = null;
              if (userStoppedSessionRef.current) return;
              void startSessionRef.current?.({
                chapter: chapterRef.current,
                taskMode: taskModeRef.current,
                slideIndex: activeSlideIndexRef.current,
                game: activeGameRef.current,
                jarvisStandby: isJarvisModeRef.current,
                character: activeCharacterRef.current,
                castMode: castModeRef.current,
                customInitialPrompt: '',
                preserveReconnectCount: true,
              });
            }, retryDelayMs);
            return;
          }

          setErrorMessage('Koneksi WebSocket suara live terputus. Coba mulai ulang sesi.');
          setConnectionStatus('error');
          setStatusMessage('Koneksi suara terputus');
          setRobotState('standby');
        };

        ws.onerror = handleUnexpectedWsDrop;
        ws.onclose = handleUnexpectedWsDrop;
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        setErrorMessage(`Mikrofon tidak dapat diakses atau gagal memulai sesi: ${msg}`);
        setConnectionStatus('error');
        setStatusMessage('Gagal memulai mikrofon');
        stopSession();
      }
    },
    [
      clearScheduledTimers,
      flashWakeBanner,
      handleAudioTurnFinished,
      isAudioPlaying,
      schedulePcmBinary,
      schedulePcmChunk,
      startCamera,
      stopAllPlayback,
      stopSession,
      updateFacialMood,
    ]
  );

  startSessionRef.current = startSession;

  // Narrate a specific slide live (used by "Jelaskan Slide Ini / Ulangi Slide Ini" & manual slide switch when autoSync ON)
  const narrateSlideLive = useCallback(
    (slideIndex: number, isRepeat = false, overrideChapter?: ChapterData, overrideTaskMode?: RobotTaskMode) => {
      const targetChapter = overrideChapter ?? chapterRef.current;
      const targetTaskMode = overrideTaskMode ?? taskModeRef.current;
      const targetSlide = slidesRef.current[slideIndex];
      if (!targetSlide) return;

      if (wsRef.current?.readyState === WebSocket.OPEN) {
        const prompt = buildSlideNarrationPrompt(
          targetChapter,
          targetSlide,
          targetTaskMode,
          isRepeat,
          activeCharacterRef.current
        );
        sendLiveInstructionAndPrompt(targetChapter, targetTaskMode, targetSlide, prompt);
        setStatusMessage(`Menjelaskan Slide ${targetSlide.slideNumber}: ${targetSlide.shortTitle}`);
      } else {
        const prompt = buildSlideNarrationPrompt(
          targetChapter,
          targetSlide,
          targetTaskMode,
          isRepeat,
          activeCharacterRef.current
        );
        void startSession({
          chapter: targetChapter,
          taskMode: targetTaskMode,
          slideIndex,
          character: activeCharacterRef.current,
          castMode: castModeRef.current,
          customInitialPrompt: prompt,
        });
      }
    },
    [sendLiveInstructionAndPrompt, startSession]
  );

  // Switch to an Ice Breaking game live (auto-enables camera if game.autoCamera is true)
  const startIceBreakingLive = useCallback(
    async (game: IceBreakingGame) => {
      if (game.autoCamera && !isCameraOnRef.current) {
        await startCamera();
      }
      const fallbackSlide = slidesRef.current[0];
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        const prompt = buildIceBreakingStartPrompt(game, activeCharacterRef.current);
        sendLiveInstructionAndPrompt(
          chapterRef.current,
          'ice_breaking',
          fallbackSlide,
          prompt,
          game
        );
        setStatusMessage(`Ice Breaking: ${game.title}`);
      } else {
        await startSession({
          taskMode: 'ice_breaking',
          game,
          autoCamera: game.autoCamera,
          character: activeCharacterRef.current,
          castMode: castModeRef.current,
        });
      }
    },
    [sendLiveInstructionAndPrompt, startCamera, startSession]
  );

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => !prev);
  }, []);

  const toggleCamera = useCallback(async () => {
    if (isCameraOnRef.current) {
      stopCamera();
    } else {
      await startCamera();
    }
  }, [startCamera, stopCamera]);

  const resumeAutoSlide = useCallback(() => {
    autoSlidePausedRef.current = false;
    setAutoSlidePaused(false);
    const nextIdx = activeSlideIndexRef.current + 1;
    if (nextIdx <= 4 && wsRef.current?.readyState === WebSocket.OPEN) {
      onAdvanceSlideRef.current(nextIdx);
      narrateSlideLive(nextIdx, false);
    }
  }, [narrateSlideLive]);

  const clearTranscript = useCallback(() => {
    setTranscript([]);
  }, []);

  // Send an instant Jarvis command text to JOE (auto-connects or wakes from Teaching Standby)
  const sendJarvisCommand = useCallback(
    async (commandText: string) => {
      if (isTeachingStandbyRef.current) {
        stopLocalWakeListener();
        isTeachingStandbyRef.current = false;
        setIsTeachingStandby(false);
        standbyAudioRingRef.current = [];
      }
      // Teacher clicked an official quick command button in the UI -> grant wake & voiceprint authorization
      wakeAuthorizedUntilRef.current = Date.now() + 25000;
      voiceVerifiedUntilRef.current = Date.now() + 12000;
      lastTeacherToolAuthUntilRef.current = Date.now() + 15000;
      flashWakeBanner(commandText);
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        clearScheduledTimers();
        stopAllPlayback();
        wsRef.current.send(JSON.stringify({ type: 'prompt', text: commandText }));
      } else {
        await startSession({
          jarvisStandby: true,
          customInitialPrompt: commandText,
        });
      }
    },
    [clearScheduledTimers, flashWakeBanner, startSession, stopAllPlayback, stopLocalWakeListener]
  );

  // Push fresh roster/attendance/voiceprint/slideRole context into an active Live session without reconnecting
  const syncJarvisContext = useCallback(
    (
      nextRosters: ClassRoster[],
      nextAttendanceClass: string | null,
      nextVoiceProfile?: TeacherVoiceProfile | null,
      nextSlideRole?: SlideTeachingRole
    ) => {
      rostersRef.current = nextRosters;
      activeAttendanceClassRef.current = nextAttendanceClass;
      if (nextVoiceProfile !== undefined) {
        voiceProfileRef.current = nextVoiceProfile;
      }
      if (nextSlideRole !== undefined) {
        slideRoleRef.current = nextSlideRole;
        if (nextSlideRole === 'slide_assistant') {
          clearScheduledTimers();
          stopAllPlayback();
        }
      }
      if (wsRef.current?.readyState !== WebSocket.OPEN) return;
      const activeSlide =
        slidesRef.current[activeSlideIndexRef.current] ?? slidesRef.current[0];
      const sysInstruction = buildSystemInstruction({
        chapter: chapterRef.current,
        taskMode: taskModeRef.current,
        activeSlide,
        activeGame: activeGameRef.current,
        jarvisStandby: isJarvisModeRef.current,
        rosters: nextRosters,
        activeAttendanceClass: nextAttendanceClass,
        voicePrintEnrolled: Boolean(voiceProfileRef.current),
        slideRole: slideRoleRef.current,
        activeCharacter: activeCharacterRef.current,
        castMode: castModeRef.current,
      });
      wsRef.current.send(
        JSON.stringify({ type: 'contextUpdate', systemInstruction: sysInstruction })
      );
    },
    [clearScheduledTimers, stopAllPlayback]
  );

  // Arm a callback to run strictly AFTER the current post-tool funny call-out audio starts AND finishes 100% of playback.
  // Ignores premature pre-audio turnComplete events and nudges Gemini once if no audio starts within 2.2s.
  const scheduleAfterCurrentTurn = useCallback(
    (callback: () => void, nudgePrompt?: string) => {
      if (partnerHandoffTimerRef.current !== null) {
        window.clearTimeout(partnerHandoffTimerRef.current);
        partnerHandoffTimerRef.current = null;
      }
      if (partnerHandoffNudgeTimerRef.current !== null) {
        window.clearTimeout(partnerHandoffNudgeTimerRef.current);
        partnerHandoffNudgeTimerRef.current = null;
      }
      if (partnerHandoffFallbackRef.current !== null) {
        window.clearTimeout(partnerHandoffFallbackRef.current);
        partnerHandoffFallbackRef.current = null;
      }

      if (wsRef.current?.readyState !== WebSocket.OPEN) {
        callback();
        return;
      }

      serverTurnDoneRef.current = false;
      partnerHandoffAudioReceivedRef.current = false;
      partnerHandoffCallbackRef.current = callback;

      // If Gemini didn't start speaking the funny call-out within 2.2s after toolResponse,
      // send an explicit direct text prompt so the active robot ALWAYS delivers its funny call-out!
      if (nudgePrompt) {
        partnerHandoffNudgeTimerRef.current = window.setTimeout(() => {
          partnerHandoffNudgeTimerRef.current = null;
          if (
            partnerHandoffCallbackRef.current &&
            !partnerHandoffAudioReceivedRef.current &&
            !hasAudioInCurrentTurnRef.current &&
            guruBufferRef.current.trim().length === 0 &&
            wsRef.current?.readyState === WebSocket.OPEN
          ) {
            wsRef.current.send(JSON.stringify({ type: 'prompt', text: nudgePrompt }));
          }
        }, 2600);
      }

      const scheduleSafetyCheck = (delayMs: number) => {
        partnerHandoffFallbackRef.current = window.setTimeout(() => {
          partnerHandoffFallbackRef.current = null;
          if (!partnerHandoffCallbackRef.current) return;
          // If audio is STILL playing through speakers, keep waiting cleanly — NEVER cut off mid-sentence!
          if (isAudioPlaying()) {
            scheduleSafetyCheck(2500);
            return;
          }
          const cb = partnerHandoffCallbackRef.current;
          partnerHandoffCallbackRef.current = null;
          partnerHandoffAudioReceivedRef.current = false;
          cb();
        }, delayMs);
      };

      scheduleSafetyCheck(18000);
    },
    [isAudioPlaying]
  );

  // Push updated solo/dual castMode context immediately over the active WebSocket without restarting mic/audio
  const updateCastMode = useCallback((nextCast: AssistantCastMode) => {
    castModeRef.current = nextCast;
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN && !isSwitchingCharacterRef.current) {
      const activeSlide =
        slidesRef.current[activeSlideIndexRef.current] ?? slidesRef.current[0];
      const systemInstruction = buildSystemInstruction({
        chapter: chapterRef.current,
        taskMode: taskModeRef.current,
        activeSlide,
        activeGame: activeGameRef.current,
        jarvisStandby: isJarvisModeRef.current,
        rosters: rostersRef.current,
        activeAttendanceClass: activeAttendanceClassRef.current,
        voicePrintEnrolled: Boolean(voiceProfileRef.current),
        slideRole: slideRoleRef.current,
        activeCharacter: activeCharacterRef.current,
        castMode: nextCast,
      });
      ws.send(JSON.stringify({ type: 'contextUpdate', systemInstruction }));
    }
  }, []);

  // Seamlessly hot-switch active voice character (JOE <-> JORA) on the existing WebSocket
  // preserving the unlocked microphone & AudioContext so the remaining/target robot ALWAYS responds immediately!
  const switchActiveCharacter = useCallback(
    async (
      targetChar: AssistantCharacter,
      options?: {
        userMessage?: string;
        castMode?: AssistantCastMode;
        customPrompt?: string;
      }
    ) => {
      const userMessage = (options?.userMessage || '').trim();
      const targetVoiceName = targetChar === 'jora' ? 'Aoede' : 'Charon';
      const targetUpper = targetChar === 'jora' ? 'JORA' : 'JOE';
      const targetShort = targetChar === 'jora' ? 'Jora' : 'Joe';
      const voiceDesc =
        targetChar === 'jora'
          ? 'wanita dewasa Indonesia yang hangat, ceria, dan ramah'
          : 'pria dewasa Indonesia yang hangat, ramah, dan stabil';

      if (options?.castMode) {
        castModeRef.current = options.castMode;
      }

      // Ensure remaining/switched robot is awake and ready to listen (never stuck in standby)
      if (isTeachingStandbyRef.current) {
        isTeachingStandbyRef.current = false;
        setIsTeachingStandby(false);
        stopLocalWakeListener();
      }
      if (inputAudioCtxRef.current?.state === 'suspended') {
        void inputAudioCtxRef.current.resume().catch(() => {});
      }
      if (outputAudioCtxRef.current?.state === 'suspended') {
        void outputAudioCtxRef.current.resume().catch(() => {});
      }

      // Preserve any ongoing transcript buffers & record recent dialogue context before switching
      flushTranscriptBuffers();
      if (userMessage) {
        const lastTurn = recentDialogueRef.current[recentDialogueRef.current.length - 1];
        if (!lastTurn || lastTurn.text !== userMessage) {
          recentDialogueRef.current = [
            ...recentDialogueRef.current.slice(-7),
            { speaker: 'Pak Guru / Siswa', text: userMessage },
          ];
        }
      }

      const historyBlock =
        recentDialogueRef.current.length > 0
          ? `Ringkasan percakapan terakhir di panggung:\n${recentDialogueRef.current
              .slice(-6)
              .map((t) => `- ${t.speaker}: ${t.text}`)
              .join('\n')}\n\n`
          : '';

      const handoffPrompt =
        options?.customPrompt !== undefined
          ? options.customPrompt
          : userMessage
          ? `[WAJIB 100% BAHASA INDONESIA ONLY — DILARANG BAHASA INGGRIS] ${historyBlock}Pak Guru Asari / siswa baru saja berbicara LANGSUNG kepadamu (${targetUpper}) saat kamu dan rekanmu sedang tampil bersamaan di panggung. Ucapan/pertanyaan/perintah untukmu: "${userMessage}".\nSegera tanggapi, jawab pertanyaan, atau laksanakan perintah tersebut (termasuk memanggil tool yang sesuai jika diminta seperti menyalakan musik atau membuka materi) secara langsung, akrab, hangat, dan alami 100% dalam Bahasa Indonesia murni dengan suara ${voiceDesc} (sebut dirimu "${targetShort}"). JANGAN mengulangi salam perkenalan "Assalamualaikum, Halo Utat..." karena kamu sudah tampil di panggung; langsung jawab dengan natural!`
          : `[WAJIB 100% BAHASA INDONESIA ONLY] ${historyBlock}Pak Guru Asari baru saja memilih giliranmu (${targetUpper}) saat kamu dan rekanmu sedang tampil bersamaan di panggung. DILARANG mengulangi salam perkenalan "Assalamualaikum" atau "Halo Utat..."! Tanggapi dengan sangat singkat dan ramah 1 kalimat dalam Bahasa Indonesia murni dengan suara ${voiceDesc} (misalnya: "Siap Pak Guru Asari, ${targetShort} menyimak! Ada yang bisa ${targetShort} bantu?") lalu diam menyimak.`;

      clearScheduledTimers();
      stopAllPlayback();
      partnerHandoffCallbackRef.current = null;
      partnerHandoffAudioReceivedRef.current = false;
      activeCharacterRef.current = targetChar;
      serverTurnDoneRef.current = false;
      pendingDualTargetRef.current = null;
      hasAudioInCurrentTurnRef.current = false;
      currentUserTurnTranscriptRef.current = '';
      pendingHandoffUserMessageRef.current = userMessage;
      handoverTriggeredForTurnRef.current = false;
      updateFacialMood(detectUserQuestionThinking(userMessage) ? 'thinking' : 'neutral');

      // Keep wake authorization active
      wakeAuthorizedUntilRef.current = !voiceProfileRef.current
        ? Number.MAX_SAFE_INTEGER
        : Math.max(wakeAuthorizedUntilRef.current, Date.now() + 25000);

      flashWakeBanner(
        options?.castMode && options.castMode !== 'both'
          ? `${targetUpper} aktif mendampingi`
          : `Giliran ${targetUpper} menjawab`
      );
      setStatusMessage(`Menghubungkan suara ${targetUpper}...`);

      const ws = wsRef.current;
      if (ws && ws.readyState === WebSocket.OPEN) {
        isSwitchingCharacterRef.current = true;
        if (switchSafetyTimerRef.current !== null) {
          window.clearTimeout(switchSafetyTimerRef.current);
        }
        switchSafetyTimerRef.current = window.setTimeout(() => {
          switchSafetyTimerRef.current = null;
          isSwitchingCharacterRef.current = false;
        }, 4500);

        const activeSlide =
          slidesRef.current[activeSlideIndexRef.current] ?? slidesRef.current[0];
        const systemInstruction = buildSystemInstruction({
          chapter: chapterRef.current,
          taskMode: taskModeRef.current,
          activeSlide,
          activeGame: activeGameRef.current,
          jarvisStandby: isJarvisModeRef.current,
          rosters: rostersRef.current,
          activeAttendanceClass: activeAttendanceClassRef.current,
          voicePrintEnrolled: Boolean(voiceProfileRef.current),
          slideRole: slideRoleRef.current,
          activeCharacter: targetChar,
          castMode: castModeRef.current,
        });

        ws.send(
          JSON.stringify({
            type: 'switchCharacter',
            character: targetChar,
            voiceName: targetVoiceName,
            systemInstruction,
            initialPrompt: handoffPrompt,
          })
        );
        return;
      }

      // Fallback if WebSocket wasn't open yet
      await startSession({
        jarvisStandby: true,
        character: targetChar,
        castMode: castModeRef.current,
        customInitialPrompt: handoffPrompt,
      });
    },
    [
      clearScheduledTimers,
      flashWakeBanner,
      flushTranscriptBuffers,
      startSession,
      stopAllPlayback,
      stopLocalWakeListener,
      updateFacialMood,
    ]
  );

  // Clean up on unmount
  useEffect(() => {
    return () => {
      if (wakeBannerTimerRef.current !== null) {
        window.clearTimeout(wakeBannerTimerRef.current);
      }
      stopSession();
      stopCamera();
    };
  }, [stopCamera, stopSession]);

  const startFrontQuizWatch = useCallback(
    (info: {
      studentName: string;
      studentNumber: number;
      className: string;
      chapterTitle: string;
      grade: number;
      topicFocus?: string;
    }) => {
      if (frontQuizTimerRef.current !== null) {
        window.clearTimeout(frontQuizTimerRef.current);
        frontQuizTimerRef.current = null;
      }
      pendingFrontQuizRef.current = {
        ...info,
        checksRemaining: 6,
      };
    },
    []
  );

  const stopFrontQuizWatch = useCallback(() => {
    pendingFrontQuizRef.current = null;
    if (frontQuizTimerRef.current !== null) {
      window.clearTimeout(frontQuizTimerRef.current);
      frontQuizTimerRef.current = null;
    }
    setCameraChecking(false);
  }, []);

  const startStudentQuizSession = useCallback(
    (info: { studentName: string; className: string; purpose: string }) => {
      studentQuizActiveRef.current = info;
      pendingConfirmedStandbyRef.current = false;
      standbyReturnLockedRef.current = false;
      if (standbyReturnTimerRef.current !== null) {
        window.clearTimeout(standbyReturnTimerRef.current);
        standbyReturnTimerRef.current = null;
      }
    },
    []
  );

  const stopStudentQuizSession = useCallback(() => {
    studentQuizActiveRef.current = null;
  }, []);

  const requestStandbyAfterTurn = useCallback(() => {
    studentQuizActiveRef.current = null;
    pendingFrontQuizRef.current = null;
    if (frontQuizTimerRef.current !== null) {
      window.clearTimeout(frontQuizTimerRef.current);
      frontQuizTimerRef.current = null;
    }
    setCameraChecking(false);
    pendingConfirmedStandbyRef.current = true;
  }, []);

  return {
    connectionStatus,
    statusMessage,
    errorMessage,
    clearError: () => setErrorMessage(null),
    isMuted,
    toggleMute,
    isCameraOn,
    toggleCamera,
    switchCamera,
    cameraFacing,
    hasMultipleCameras: videoDevices.length > 1,
    attachVideoElement,
    cameraChecking,
    robotState,
    facialMood,
    speechLevelRef,
    eqBandsRef,
    transcript,
    clearTranscript,
    autoSlidePaused,
    resumeAutoSlide,
    isJarvisMode,
    isTeachingStandby,
    wakeFromTeachingStandby,
    resumeListeningDuringMusic,
    enterTeachingStandby,
    wakeWordBanner,
    flashWakeBanner,
    startSession,
    stopSession,
    narrateSlideLive,
    startIceBreakingLive,
    sendJarvisCommand,
    syncJarvisContext,
    scheduleAfterCurrentTurn,
    switchActiveCharacter,
    updateCastMode,
    startCamera,
    stopCamera,
    startFrontQuizWatch,
    stopFrontQuizWatch,
    startStudentQuizSession,
    stopStudentQuizSession,
    requestStandbyAfterTurn,
  };
}
