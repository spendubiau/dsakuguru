import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Award,
  BookOpen,
  Bot,
  Camera,
  CameraOff,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  FileText,
  Gamepad2,
  Hand,
  Heart,
  Layers,
  Lock,
  MessageSquare,
  Mic,
  MicOff,
  Monitor,
  Moon,
  Music,
  PauseCircle,
  PhoneOff,
  Play,
  Presentation,
  RefreshCw,
  RotateCcw,
  Send,
  Shirt,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Theater,
  Unlock,
  Users,
  VolumeX,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import {
  CURRICULUM_CHAPTERS,
  ROBOT_TASK_LABELS,
  buildChapterSlides,
  type GradeLevel,
  type RobotTaskMode,
} from '../data/curriculum';
import {
  useRemoteClientBridge,
  type RemoteCommandAction,
  type RemoteMusicTrackOption,
} from '../hooks/useTeacherRemote';
import { PWAInstallButton } from './PWAInstallButton';

interface TeacherRemoteViewProps {
  initialRoomCode: string;
  onExitRemoteMode: () => void;
}

type RemoteTab = 'kontrol' | 'slide' | 'kelas' | 'panduan';

interface BrowserSpeechRecognitionEvent {
  results: {
    [index: number]: {
      isFinal: boolean;
      [altIndex: number]: {
        transcript: string;
      };
    };
    length: number;
  };
}

interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onresult: ((event: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

const DEFAULT_MUSIC_TRACKS: RemoteMusicTrackOption[] = [
  { id: 'instrumen', label: 'Mars Buol (Instrumen)' },
  { id: 'vokal_anak', label: 'Mars Buol (Vokal Anak)' },
  { id: 'vokal_dewasa', label: 'Mars Buol (Vokal Dewasa)' },
  { id: 'morindo', label: 'Lagu Daerah Morindo' },
  { id: 'gigile', label: 'Lagu Daerah Gigile' },
];

const QUICK_ROBOT_PHRASES = [
  {
    label: 'Sapa Kelas',
    text: 'sapa anak-anak dengan hangat dan tanyakan kabar mereka hari ini.',
  },
  {
    label: 'Fokuskan Kelas',
    text: 'minta anak-anak duduk rapi, tenang, dan fokus memperhatikan ke depan papan interaktif.',
  },
  {
    label: 'Beri Apresiasi',
    text: 'berikan pujian hangat dan ajak seluruh kelas bertepuk tangan bersama.',
  },
];

export const TeacherRemoteView: React.FC<TeacherRemoteViewProps> = ({
  initialRoomCode,
  onExitRemoteMode,
}) => {
  const [roomInput, setRoomInput] = useState(initialRoomCode);
  const [activeRoom, setActiveRoom] = useState(initialRoomCode);
  const [isEditingRoom, setIsEditingRoom] = useState(!initialRoomCode);
  const [activeTab, setActiveTab] = useState<RemoteTab>('kontrol');
  const [selectedGrade, setSelectedGrade] = useState<GradeLevel>(7);
  const [guideTab, setGuideTab] = useState<'pendahuluan' | 'penutup'>('pendahuluan');

  // Wireless command dictation / text box
  const [commandText, setCommandText] = useState('');
  const [isDictating, setIsDictating] = useState(false);
  const [feedbackToast, setFeedbackToast] = useState<string | null>(null);
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Selected class for Attendance / Prayer / Random Student
  const [selectedClassName, setSelectedClassName] = useState<string>('7A');

  const { wsConnected, hostOnline, classroomState, errorMessage, clearError, sendCommand } =
    useRemoteClientBridge(activeRoom);

  const classNames = useMemo(() => {
    const list = classroomState?.classNames;
    return list && list.length > 0 ? list : ['7A', '7B', '8A', '9A'];
  }, [classroomState?.classNames]);

  useEffect(() => {
    if (classroomState?.activeAttendanceClass) {
      setSelectedClassName(classroomState.activeAttendanceClass);
    } else if (!classNames.includes(selectedClassName) && classNames.length > 0) {
      setSelectedClassName(classNames[0]);
    }
  }, [classroomState?.activeAttendanceClass, classNames, selectedClassName]);

  useEffect(() => {
    if (classroomState?.grade === 7 || classroomState?.grade === 8 || classroomState?.grade === 9) {
      setSelectedGrade(classroomState.grade);
    }
  }, [classroomState?.grade]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore cleanup error
      }
    };
  }, []);

  const flashFeedback = (label: string) => {
    setFeedbackToast(label);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setFeedbackToast(null);
    }, 1700);
  };

  const dispatchRemote = (
    action: RemoteCommandAction,
    payload?: Record<string, unknown>,
    feedback?: string
  ) => {
    sendCommand(action, payload);
    if (feedback) {
      flashFeedback(feedback);
    }
  };

  const activeChapter = useMemo(() => {
    const id = classroomState?.chapterId;
    return CURRICULUM_CHAPTERS.find((c) => c.id === id) ?? CURRICULUM_CHAPTERS[0];
  }, [classroomState?.chapterId]);

  const slides = useMemo(() => buildChapterSlides(activeChapter), [activeChapter]);
  const gradeChapters = useMemo(
    () => CURRICULUM_CHAPTERS.filter((c) => c.grade === selectedGrade),
    [selectedGrade]
  );

  const musicTracks = useMemo(() => {
    const list = classroomState?.musicTracks;
    return list && list.length > 0 ? list : DEFAULT_MUSIC_TRACKS;
  }, [classroomState?.musicTracks]);

  const handleJoinRoom = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = roomInput.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (cleaned.length >= 4) {
      setActiveRoom(cleaned);
      setRoomInput(cleaned);
      setIsEditingRoom(false);
      flashFeedback(`Menghubungkan ke ruang ${cleaned}...`);
    }
  };

  const handleSendRobotText = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleaned = commandText.trim();
    if (!cleaned) return;
    dispatchRemote('send_robot_command', { text: cleaned }, 'Perintah dikirim ke PID');
    setCommandText('');
  };

  const handleToggleDictation = () => {
    if (isDictating) {
      try {
        recognitionRef.current?.stop();
      } catch {
        // ignore
      }
      setIsDictating(false);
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
      flashFeedback('Browser HP tidak mendukung dikte suara; ketik perintah di kolom.');
      return;
    }

    try {
      const rec = new SpeechRecCtor();
      rec.lang = 'id-ID';
      rec.interimResults = true;
      rec.continuous = false;
      rec.maxAlternatives = 1;

      let finalTranscript = '';

      rec.onresult = (event) => {
        let interim = '';
        for (let i = 0; i < event.results.length; i++) {
          const item = event.results[i];
          const text = item?.[0]?.transcript ?? '';
          if (item?.isFinal) {
            finalTranscript += text + ' ';
          } else {
            interim += text;
          }
        }
        setCommandText((finalTranscript + interim).trim());
      };

      rec.onerror = () => {
        setIsDictating(false);
      };

      rec.onend = () => {
        setIsDictating(false);
        const readyText = finalTranscript.trim();
        if (readyText.length >= 2) {
          dispatchRemote('send_robot_command', { text: readyText }, 'Perintah suara dikirim ke PID');
          setCommandText('');
        }
      };

      recognitionRef.current = rec;
      setIsDictating(true);
      rec.start();
    } catch {
      setIsDictating(false);
      flashFeedback('Gagal membuka mikrofon HP.');
    }
  };

  const isLive = Boolean(classroomState?.isLive);
  const isConnecting = Boolean(classroomState?.isConnecting);
  const isStandby = Boolean(classroomState?.isTeachingStandby);
  const isDay = classroomState?.isDay ?? true;
  const activeRobots = classroomState?.activeRobots ?? 'both';
  const robotCostume = classroomState?.robotCostume ?? 'modern';
  const isMusicPlaying = Boolean(classroomState?.isMusicPlaying);
  const activeMusicTrack = classroomState?.activeMusicTrack ?? 'instrumen';
  const activeSlideIdx = classroomState?.activeSlideIndex ?? 0;
  const activeAttendanceClass = classroomState?.activeAttendanceClass ?? null;

  const showRoomForm = isEditingRoom || !activeRoom || !hostOnline;

  return (
    <div className="min-h-screen w-full bg-slate-950 text-slate-100 flex flex-col select-none">
      {/* Top Mobile App Bar */}
      <header className="sticky top-0 z-30 px-4 py-3 bg-[#0d2459] border-b border-sky-800/70 flex items-center justify-between gap-2 shadow-lg">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-sm font-extrabold text-white tracking-tight truncate">
              Remote HP · PID
            </span>
            <button
              type="button"
              onClick={() => setIsEditingRoom((v) => !v)}
              title="Ubah Kode Ruang Papan Interaktif"
              className="px-2 py-0.5 rounded-md bg-sky-500/25 hover:bg-sky-500/40 border border-sky-300/35 font-mono text-[10px] font-bold text-amber-300 cursor-pointer"
            >
              {activeRoom || 'PILIH RUANG'}
            </button>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] mt-0.5">
            {wsConnected && hostOnline ? (
              <>
                <Wifi className="w-3 h-3 text-emerald-400 shrink-0" />
                <span className="text-emerald-300 font-medium truncate">
                  Terhubung ke Papan Interaktif
                </span>
              </>
            ) : wsConnected ? (
              <>
                <Wifi className="w-3 h-3 text-amber-300 shrink-0" />
                <span className="text-amber-200 font-medium truncate">
                  Menunggu Papan Interaktif...
                </span>
              </>
            ) : (
              <>
                <WifiOff className="w-3 h-3 text-rose-400 shrink-0" />
                <span className="text-rose-200 font-medium truncate">Menyambungkan...</span>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <PWAInstallButton compact alwaysShowGuide />
          <button
            type="button"
            onClick={onExitRemoteMode}
            title="Kembali ke Gerbang / Layar 3D"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900/75 hover:bg-slate-800 border border-slate-700 text-[11px] font-semibold text-slate-200 cursor-pointer"
          >
            <Monitor className="w-3.5 h-3.5" />
            <span>Keluar</span>
          </button>
        </div>
      </header>

      {/* Room Pairing Input Strip */}
      {showRoomForm && (
        <form
          onSubmit={handleJoinRoom}
          className="px-4 py-3 bg-slate-900 border-b border-slate-800 space-y-2"
        >
          <p className="text-[11px] text-sky-200/90 leading-snug">
            Masukkan 6 huruf <strong className="text-amber-300">Kode Ruang</strong> dari Papan
            Interaktif Digital (menu <strong>Admin → Kontrol dari HP</strong>).
          </p>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={roomInput}
              onChange={(e) => setRoomInput(e.target.value.toUpperCase())}
              placeholder="Kode Ruang (mis. B2K4M9)"
              maxLength={10}
              className="flex-1 px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm font-mono uppercase tracking-wider text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
            <button
              type="submit"
              className="px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold whitespace-nowrap cursor-pointer"
            >
              Hubungkan
            </button>
          </div>
        </form>
      )}

      {/* Error Toast */}
      {errorMessage && (
        <div className="mx-4 mt-3 px-3.5 py-2.5 rounded-xl bg-rose-950 border border-rose-700 text-xs text-rose-100 flex items-center justify-between gap-2">
          <span>{errorMessage}</span>
          <button
            type="button"
            onClick={clearError}
            className="text-rose-300 font-bold px-1.5 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Subtle Command Sent Confirmation */}
      {feedbackToast && (
        <div className="mx-4 mt-2.5 px-3 py-2 rounded-xl bg-emerald-950/90 border border-emerald-500/50 text-xs text-emerald-200 font-semibold text-center">
          {feedbackToast}
        </div>
      )}

      {/* Compact Active Context Strip */}
      <div className="px-4 pt-3">
        <div className="rounded-2xl bg-slate-900 border border-slate-800 px-3.5 py-2.5 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-bold text-sky-400">
              Kelas {activeChapter.grade} · Bab {activeChapter.chapterNumber}
            </p>
            <p className="text-xs font-bold text-white truncate">{activeChapter.title}</p>
          </div>
          <span
            className={`shrink-0 px-2.5 py-1 rounded-lg text-[10px] font-extrabold border ${
              isLive
                ? isStandby
                  ? 'bg-amber-500/15 border-amber-400/40 text-amber-300'
                  : classroomState?.robotState === 'speaking'
                  ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
                  : 'bg-sky-500/15 border-sky-400/40 text-sky-300'
                : isConnecting
                ? 'bg-amber-500/15 border-amber-400/40 text-amber-200'
                : 'bg-slate-800 border-slate-700 text-slate-300'
            }`}
          >
            {isLive
              ? isStandby
                ? 'Standby'
                : classroomState?.robotState === 'speaking'
                ? 'Berbicara'
                : 'Menyimak'
              : isConnecting
              ? 'Memuat...'
              : 'Siaga'}
          </span>
        </div>
      </div>

      {/* Main Scrollable Content */}
      <main className="flex-1 overflow-y-auto px-4 py-3.5 pb-24 space-y-4">
        {/* ================= TAB 1: KONTROL UTAMA & ROBOT ================= */}
        {activeTab === 'kontrol' && (
          <>
            {/* Wireless Voice / Text Command Bar */}
            <section className="rounded-2xl bg-gradient-to-br from-[#0e2a66] to-slate-900 border border-sky-700/50 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-white flex items-center gap-1.5">
                  <MessageSquare className="w-3.5 h-3.5 text-sky-300" />
                  <span>Perintah Nirkabel ke JOE &amp; JORA</span>
                </p>
                {isDictating && (
                  <span className="text-[10px] font-bold text-rose-300 animate-pulse">
                    Mendengarkan HP...
                  </span>
                )}
              </div>

              <form onSubmit={handleSendRobotText} className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleToggleDictation}
                  title="Bicara lewat mikrofon HP"
                  className={`p-3 rounded-xl border shrink-0 transition-colors cursor-pointer ${
                    isDictating
                      ? 'bg-rose-600 border-rose-400 text-white shadow-lg shadow-rose-900/40'
                      : 'bg-sky-600/25 hover:bg-sky-600/40 border-sky-400/40 text-sky-200'
                  }`}
                >
                  {isDictating ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                </button>
                <input
                  type="text"
                  value={commandText}
                  onChange={(e) => setCommandText(e.target.value)}
                  placeholder="Ketik atau tekan mic untuk perintah..."
                  className="flex-1 min-w-0 px-3 py-2.5 rounded-xl bg-slate-950/90 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
                <button
                  type="submit"
                  disabled={!commandText.trim()}
                  title="Kirim ke Papan Interaktif"
                  className="p-3 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-40 text-white shrink-0 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>

              <div className="flex flex-wrap gap-1.5">
                {QUICK_ROBOT_PHRASES.map((phrase) => (
                  <button
                    key={phrase.label}
                    type="button"
                    onClick={() =>
                      dispatchRemote(
                        'send_robot_command',
                        { text: phrase.text },
                        `Kirim: ${phrase.label}`
                      )
                    }
                    className="px-2.5 py-1.5 rounded-lg bg-slate-950/80 hover:bg-slate-800 border border-slate-700/80 text-[11px] font-semibold text-sky-200 cursor-pointer"
                  >
                    {phrase.label}
                  </button>
                ))}
              </div>
            </section>

            {/* Primary Live Session & Standby Buttons */}
            <div className="grid grid-cols-2 gap-2.5">
              {!isLive && !isConnecting ? (
                <button
                  type="button"
                  onClick={() =>
                    dispatchRemote('start_presentation', undefined, 'Memulai sesi live di PID')
                  }
                  className="col-span-2 py-4 rounded-2xl bg-sky-600 active:scale-[0.99] hover:bg-sky-500 text-white font-extrabold text-sm shadow-lg shadow-sky-900/40 flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Play className="w-5 h-5" />
                  <span>Mulai Sesi Live JOE &amp; JORA</span>
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      dispatchRemote(
                        'toggle_standby',
                        undefined,
                        isStandby ? 'Robot dibangunkan' : 'Robot masuk mode standby'
                      )
                    }
                    className={`py-3.5 px-3 rounded-2xl border font-extrabold text-xs flex items-center justify-center gap-2 cursor-pointer ${
                      isStandby
                        ? 'bg-emerald-600 border-emerald-400 text-white'
                        : 'bg-amber-600/90 border-amber-400 text-white'
                    }`}
                  >
                    <PauseCircle className="w-4 h-4" />
                    <span>{isStandby ? 'Bangunkan Robot' : 'Standby / Istirahat'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => dispatchRemote('stop_session', undefined, 'Sesi live diakhiri')}
                    className="py-3.5 px-3 rounded-2xl bg-rose-600 active:scale-[0.99] hover:bg-rose-500 text-white font-extrabold text-xs flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <PhoneOff className="w-4 h-4" />
                    <span>Akhiri Sesi</span>
                  </button>
                </>
              )}
            </div>

            {/* Robot Stage Cast Selector */}
            <section className="rounded-2xl bg-slate-900 border border-slate-800 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-white flex items-center gap-1.5">
                  <Bot className="w-3.5 h-3.5 text-sky-400" />
                  <span>Tampilkan Robot di Papan</span>
                </p>
                <span className="text-[10px] font-semibold text-slate-400 uppercase">
                  {activeRobots === 'both'
                    ? 'JOE & JORA'
                    : activeRobots === 'none'
                    ? 'Tersembunyi'
                    : activeRobots}
                </span>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {(
                  [
                    { id: 'joe', label: 'JOE' },
                    { id: 'jora', label: 'JORA' },
                    { id: 'both', label: 'Berdua' },
                    { id: 'none', label: 'Sembunyi' },
                  ] as const
                ).map((item) => {
                  const active = activeRobots === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() =>
                        dispatchRemote('summon_robot', { target: item.id }, `Mode: ${item.label}`)
                      }
                      className={`py-2.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                        active
                          ? 'bg-sky-600 border-sky-400 text-white'
                          : 'bg-slate-950 border-slate-800 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Quick Board & Robot Controls (2x3 Grid) */}
            <section className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => dispatchRemote('toggle_mute', undefined, 'Status mikrofon diubah')}
                disabled={!isLive}
                className={`py-3.5 px-3 rounded-2xl border text-xs font-bold flex items-center justify-center gap-2 disabled:opacity-40 cursor-pointer ${
                  classroomState?.isMuted
                    ? 'bg-amber-600 border-amber-400 text-white'
                    : 'bg-slate-900 border-slate-800 text-slate-100'
                }`}
              >
                {classroomState?.isMuted ? (
                  <MicOff className="w-4 h-4 shrink-0" />
                ) : (
                  <Mic className="w-4 h-4 text-sky-400 shrink-0" />
                )}
                <span>{classroomState?.isMuted ? 'Mic Dibisukan' : 'Mute Mic PID'}</span>
              </button>

              <button
                type="button"
                onClick={() => dispatchRemote('toggle_camera', undefined, 'Status kamera diubah')}
                className={`py-3.5 px-3 rounded-2xl border text-xs font-bold flex items-center justify-center gap-2 cursor-pointer ${
                  classroomState?.isCameraOn
                    ? 'bg-emerald-600 border-emerald-400 text-white'
                    : 'bg-slate-900 border-slate-800 text-slate-100'
                }`}
              >
                {classroomState?.isCameraOn ? (
                  <CameraOff className="w-4 h-4 shrink-0" />
                ) : (
                  <Camera className="w-4 h-4 text-emerald-400 shrink-0" />
                )}
                <span>{classroomState?.isCameraOn ? 'Matikan Kamera' : 'Kamera Kelas'}</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  dispatchRemote(
                    'toggle_theme',
                    undefined,
                    isDay ? 'Papan diubah ke mode Malam' : 'Papan diubah ke mode Siang'
                  )
                }
                className="py-3.5 px-3 rounded-2xl bg-slate-900 border border-slate-800 text-slate-100 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
              >
                {isDay ? (
                  <Moon className="w-4 h-4 text-indigo-300 shrink-0" />
                ) : (
                  <Sun className="w-4 h-4 text-amber-300 shrink-0" />
                )}
                <span>{isDay ? 'Mode Malam' : 'Mode Siang'}</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  dispatchRemote(
                    'toggle_costume',
                    undefined,
                    robotCostume === 'adat_buol' ? 'Kostum Modern' : 'Kostum Adat Buol'
                  )
                }
                className={`py-3.5 px-3 rounded-2xl border text-xs font-bold flex items-center justify-center gap-2 cursor-pointer ${
                  robotCostume === 'adat_buol'
                    ? 'bg-amber-600/25 border-amber-400/60 text-amber-200'
                    : 'bg-slate-900 border-slate-800 text-slate-100'
                }`}
              >
                <Shirt className="w-4 h-4 text-amber-300 shrink-0" />
                <span>{robotCostume === 'adat_buol' ? 'Adat Buol ✓' : 'Baju Adat Buol'}</span>
              </button>

              <button
                type="button"
                onClick={() => dispatchRemote('trigger_cute_gesture', undefined, 'Aksi lucu robot')}
                className="py-3.5 px-3 rounded-2xl bg-gradient-to-br from-amber-500/20 to-sky-500/20 border border-amber-400/40 text-amber-200 text-xs font-bold flex items-center justify-center gap-2 active:scale-95 cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
                <span>Gerakan Lucu</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  dispatchRemote(
                    'toggle_slide_board',
                    undefined,
                    classroomState?.isSlideOpen ? 'Papan slide ditutup' : 'Papan slide dibuka'
                  )
                }
                className={`py-3.5 px-3 rounded-2xl border text-xs font-bold flex items-center justify-center gap-2 cursor-pointer ${
                  classroomState?.isSlideOpen
                    ? 'bg-sky-700/80 border-sky-400 text-white'
                    : 'bg-slate-900 border-slate-800 text-slate-100'
                }`}
              >
                <Presentation className="w-4 h-4 text-sky-300 shrink-0" />
                <span>{classroomState?.isSlideOpen ? 'Tutup Slide' : 'Buka Slide'}</span>
              </button>
            </section>

            {/* Stage Pose Controls */}
            <section className="rounded-2xl bg-slate-900 border border-slate-800 p-3.5 space-y-2.5">
              <p className="text-xs font-bold text-white flex items-center gap-1.5">
                <ArrowLeftRight className="w-3.5 h-3.5 text-sky-400" />
                <span>Posisi &amp; Arah Robot</span>
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {(
                  [
                    { pose: 'face_front', label: 'Hadap Depan' },
                    { pose: 'face_back', label: 'Balik Badan' },
                    { pose: 'swap_positions', label: 'Tukar Posisi' },
                    { pose: 'reset_positions', label: 'Reset Posisi' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.pose}
                    type="button"
                    onClick={() =>
                      dispatchRemote('robot_pose', { pose: item.pose }, item.label)
                    }
                    className="py-2.5 px-2 rounded-xl bg-slate-950 hover:bg-slate-800 border border-slate-800 text-[11px] font-semibold text-slate-200 cursor-pointer"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </section>

            {/* Buol Regional Music Player */}
            <section className="rounded-2xl bg-slate-900 border border-slate-800 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-white flex items-center gap-1.5">
                  <Music className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Musik Daerah Buol di PID</span>
                </p>
                {isMusicPlaying && (
                  <button
                    type="button"
                    onClick={() =>
                      dispatchRemote('control_music', { enabled: false }, 'Musik dimatikan')
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-bold cursor-pointer"
                  >
                    <VolumeX className="w-3.5 h-3.5" />
                    <span>Matikan</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {musicTracks.map((track) => {
                  const playingThis = isMusicPlaying && activeMusicTrack === track.id;
                  return (
                    <button
                      key={track.id}
                      type="button"
                      onClick={() =>
                        dispatchRemote(
                          'control_music',
                          { enabled: !playingThis, track: track.id },
                          playingThis ? 'Musik dimatikan' : `Memutar ${track.label}`
                        )
                      }
                      className={`px-3 py-2.5 rounded-xl border text-left text-xs font-semibold flex items-center justify-between gap-2 cursor-pointer ${
                        playingThis
                          ? 'bg-emerald-600/25 border-emerald-400 text-emerald-200'
                          : 'bg-slate-950 border-slate-800 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      <span className="truncate">{track.label}</span>
                      <span className="text-[10px] font-bold shrink-0">
                        {playingThis ? '▶ Putar' : 'Putar'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          </>
        )}

        {/* ================= TAB 2: SLIDE CLICKER & 18 BAB ================= */}
        {activeTab === 'slide' && (
          <>
            {/* Giant Presenter Slide Clicker */}
            <section className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-bold text-white">Presenter Clicker PID</p>
                  <p className="text-[11px] text-sky-300 truncate">
                    Slide {activeSlideIdx + 1} / {slides.length} ·{' '}
                    {slides[activeSlideIdx]?.shortTitle}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    dispatchRemote('toggle_auto_sync', undefined, 'Mode sinkron slide diubah')
                  }
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer shrink-0 ${
                    classroomState?.autoSync ?? true
                      ? 'bg-sky-600 text-white'
                      : 'bg-slate-800 text-slate-300 border border-slate-700'
                  }`}
                >
                  {classroomState?.autoSync ?? true ? (
                    <Lock className="w-3 h-3" />
                  ) : (
                    <Unlock className="w-3 h-3" />
                  )}
                  <span>{classroomState?.autoSync ?? true ? 'Auto' : 'Manual'}</span>
                </button>
              </div>

              {/* Extra Large Prev / Next Tactile Buttons */}
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => dispatchRemote('prev_slide', undefined, 'Slide sebelumnya')}
                  disabled={activeSlideIdx <= 0}
                  className="py-6 rounded-2xl bg-slate-800 active:scale-[0.98] hover:bg-slate-700 disabled:opacity-35 border border-slate-700 text-white text-sm font-extrabold flex flex-col items-center justify-center gap-1 cursor-pointer"
                >
                  <ChevronLeft className="w-7 h-7" />
                  <span>Sebelumnya</span>
                </button>
                <button
                  type="button"
                  onClick={() => dispatchRemote('next_slide', undefined, 'Slide berikutnya')}
                  disabled={activeSlideIdx >= slides.length - 1}
                  className="py-6 rounded-2xl bg-sky-600 active:scale-[0.98] hover:bg-sky-500 disabled:opacity-35 border border-sky-400 text-white text-sm font-extrabold flex flex-col items-center justify-center gap-1 shadow-lg shadow-sky-900/40 cursor-pointer"
                >
                  <ChevronRight className="w-7 h-7" />
                  <span>Berikutnya</span>
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() =>
                    dispatchRemote(
                      'toggle_slide_board',
                      undefined,
                      classroomState?.isSlideOpen ? 'Slide ditutup' : 'Slide dibuka'
                    )
                  }
                  className={`py-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                    classroomState?.isSlideOpen
                      ? 'bg-sky-700/80 border-sky-400 text-white'
                      : 'bg-slate-950 border-slate-700 text-slate-200'
                  }`}
                >
                  <Presentation className="w-4 h-4" />
                  <span>{classroomState?.isSlideOpen ? 'Tutup Papan Slide' : 'Tampilkan Slide'}</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    dispatchRemote(
                      'narrate_slide',
                      { isRepeat: isLive },
                      'Robot menjelaskan slide ini'
                    )
                  }
                  className="py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Jelaskan Slide Ini</span>
                </button>
              </div>

              {/* 6-Slide Quick Jump */}
              <div className="grid grid-cols-2 gap-1.5 pt-1">
                {slides.map((s, idx) => (
                  <button
                    key={s.slideNumber}
                    type="button"
                    onClick={() =>
                      dispatchRemote(
                        'select_slide',
                        { index: idx },
                        `Slide ${s.slideNumber}: ${s.shortTitle}`
                      )
                    }
                    className={`px-2.5 py-2 rounded-xl text-[11px] font-semibold leading-tight text-left cursor-pointer ${
                      idx === activeSlideIdx
                        ? 'bg-sky-600 text-white'
                        : 'bg-slate-950 text-slate-300 border border-slate-800'
                    }`}
                  >
                    {s.slideNumber}. {s.shortTitle}
                  </button>
                ))}
              </div>
            </section>

            {/* Quick Robot Task Mode */}
            <section className="rounded-2xl bg-slate-900 border border-slate-800 p-3.5 space-y-2.5">
              <p className="text-xs font-bold text-white">Mode Tugas Pembelajaran</p>
              <div className="grid grid-cols-2 gap-2">
                {(Object.keys(ROBOT_TASK_LABELS) as RobotTaskMode[]).map((mode) => {
                  const active = classroomState?.taskMode === mode;
                  return (
                    <button
                      key={mode}
                      type="button"
                      onClick={() =>
                        dispatchRemote(
                          'select_task',
                          { taskMode: mode },
                          `Mode: ${ROBOT_TASK_LABELS[mode].shortLabel}`
                        )
                      }
                      className={`p-2.5 rounded-xl text-left border transition-colors cursor-pointer ${
                        active
                          ? 'bg-sky-600 border-sky-400 text-white'
                          : 'bg-slate-950 border-slate-800 text-slate-200'
                      }`}
                    >
                      <p className="text-xs font-bold">{ROBOT_TASK_LABELS[mode].shortLabel}</p>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* 18 Bab Kurikulum Merdeka Selector */}
            <section className="space-y-2.5">
              <p className="text-xs font-bold text-slate-300 px-1">
                Pilih Materi (18 Bab Pendidikan Pancasila)
              </p>
              <div className="grid grid-cols-3 gap-2">
                {([7, 8, 9] as GradeLevel[]).map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setSelectedGrade(g)}
                    className={`py-2.5 rounded-xl text-xs font-bold cursor-pointer ${
                      selectedGrade === g
                        ? 'bg-sky-600 text-white'
                        : 'bg-slate-900 border border-slate-800 text-slate-300'
                    }`}
                  >
                    Kelas {g}
                  </button>
                ))}
              </div>

              <div className="space-y-2.5">
                {gradeChapters.map((chap) => {
                  const isCurrent = chap.id === activeChapter.id;
                  return (
                    <div
                      key={chap.id}
                      className={`rounded-2xl p-3.5 border space-y-2 ${
                        isCurrent
                          ? 'bg-sky-950/70 border-sky-500'
                          : 'bg-slate-900 border-slate-800'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-mono font-bold text-sky-400">
                          Smt {chap.semester} · Bab {chap.chapterNumber}
                        </span>
                        <span className="text-slate-400 truncate">{chap.element}</span>
                      </div>
                      <p className="text-sm font-bold text-white leading-snug">{chap.title}</p>
                      <div className="flex items-center gap-2 pt-0.5">
                        <button
                          type="button"
                          onClick={() =>
                            dispatchRemote(
                              'select_chapter',
                              {
                                chapterId: chap.id,
                                taskMode: 'materi_lengkap',
                                startLive: false,
                              },
                              `Bab ${chap.chapterNumber} dipilih`
                            )
                          }
                          className="flex-1 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-semibold cursor-pointer"
                        >
                          Pilih Bab
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            dispatchRemote(
                              'select_chapter',
                              {
                                chapterId: chap.id,
                                taskMode: 'materi_lengkap',
                                startLive: true,
                              },
                              `Mulai paparan Bab ${chap.chapterNumber}`
                            )
                          }
                          className="flex-1 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold cursor-pointer"
                        >
                          Mulai Paparan
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </>
        )}

        {/* ================= TAB 3: KELAS, PRESENSI & PAPAN PID ================= */}
        {activeTab === 'kelas' && (
          <>
            {/* Active Class Selector & Student Actions */}
            <section className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-white flex items-center gap-1.5">
                  <Users className="w-4 h-4 text-sky-400" />
                  <span>Presensi &amp; Aksi Siswa</span>
                </p>
                <span className="text-[11px] font-bold text-amber-300">
                  Kelas {selectedClassName}
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {classNames.map((cls) => (
                  <button
                    key={cls}
                    type="button"
                    onClick={() => setSelectedClassName(cls)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                      selectedClassName === cls
                        ? 'bg-sky-600 border-sky-400 text-white'
                        : 'bg-slate-950 border-slate-800 text-slate-300'
                    }`}
                  >
                    Kelas {cls}
                  </button>
                ))}
              </div>

              {classroomState?.pickedStudentName && (
                <div className="rounded-xl bg-amber-500/15 border border-amber-400/50 px-3 py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase text-amber-300">
                      {classroomState.pickedStudentPurpose || 'Siswa Terpilih'}
                    </p>
                    <p className="text-sm font-extrabold text-white truncate">
                      {classroomState.pickedStudentName}
                    </p>
                  </div>
                  <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
                </div>
              )}

              <div className="grid grid-cols-1 gap-2">
                {activeAttendanceClass ? (
                  <button
                    type="button"
                    onClick={() =>
                      dispatchRemote('close_attendance', undefined, 'Papan presensi ditutup')
                    }
                    className="py-3.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <ClipboardCheck className="w-4 h-4" />
                    <span>Tutup Papan Presensi ({activeAttendanceClass})</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      dispatchRemote(
                        'start_attendance',
                        { className: selectedClassName },
                        `Presensi Kelas ${selectedClassName} dimulai`
                      )
                    }
                    className="py-3.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <ClipboardCheck className="w-4 h-4" />
                    <span>Mulai Presensi Kelas {selectedClassName}</span>
                  </button>
                )}

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      dispatchRemote(
                        'pick_prayer_leader',
                        { className: selectedClassName },
                        `Memilih pemimpin doa (${selectedClassName})`
                      )
                    }
                    className="py-3 px-3 rounded-xl bg-indigo-600/85 hover:bg-indigo-500 border border-indigo-400/50 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Hand className="w-4 h-4 shrink-0" />
                    <span>Pemimpin Doa</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      dispatchRemote(
                        'pick_random_quiz_student',
                        { className: selectedClassName },
                        `Memilih siswa acak (${selectedClassName})`
                      )
                    }
                    className="py-3 px-3 rounded-xl bg-amber-600/85 hover:bg-amber-500 border border-amber-400/50 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Shuffle className="w-4 h-4 shrink-0" />
                    <span>Tanya Acak</span>
                  </button>
                </div>
              </div>
            </section>

            {/* PID Overlay Panels Toggle Grid */}
            <section className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-white flex items-center gap-1.5">
                  <Layers className="w-4 h-4 text-sky-400" />
                  <span>Papan Tampilan di PID</span>
                </p>
                <span className="text-[10px] text-slate-400">Ketuk untuk buka / tutup</span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    {
                      panel: 'slide',
                      label: 'Slide Materi',
                      active: Boolean(classroomState?.isSlideOpen),
                      icon: Presentation,
                    },
                    {
                      panel: 'rangkuman',
                      label: 'Rangkuman',
                      active: Boolean(classroomState?.isSummaryOpen),
                      icon: FileText,
                    },
                    {
                      panel: 'lkpd',
                      label: 'LKPD Kelas',
                      active: Boolean(classroomState?.isLkpdOpen),
                      icon: ClipboardCheck,
                    },
                    {
                      panel: 'debat',
                      label: 'Debat Mini',
                      active: Boolean(classroomState?.isDebateMiniOpen),
                      icon: MessageSquare,
                    },
                    {
                      panel: 'sandiwara',
                      label: 'Sandiwara',
                      active: Boolean(classroomState?.isRoleplayTheaterOpen),
                      icon: Theater,
                    },
                    {
                      panel: 'ice_breaking',
                      label: 'Ice Breaking',
                      active: Boolean(classroomState?.isIceBreakingOpen),
                      icon: Gamepad2,
                    },
                    {
                      panel: 'inspirasi',
                      label: 'Inspirasi Murid',
                      active: Boolean(classroomState?.isInspirationGalleryOpen),
                      icon: Heart,
                    },
                    {
                      panel: 'karakter',
                      label: 'Poin Karakter',
                      active: Boolean(classroomState?.isCharacterPointsOpen),
                      icon: Award,
                    },
                  ] as const
                ).map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.panel}
                      type="button"
                      onClick={() =>
                        dispatchRemote(
                          'open_panel',
                          { panel: item.panel },
                          `${item.label} ${item.active ? 'ditutup' : 'dibuka'}`
                        )
                      }
                      className={`p-3 rounded-xl border text-left text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer ${
                        item.active
                          ? 'bg-sky-600 border-sky-400 text-white'
                          : 'bg-slate-950 border-slate-800 text-slate-200 hover:bg-slate-800'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() =>
                  dispatchRemote('open_panel', { panel: 'close_all' }, 'Semua papan ditutup')
                }
                className="w-full py-3 rounded-xl bg-rose-950/90 hover:bg-rose-900 border border-rose-700/70 text-rose-200 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Tutup Semua Papan di Layar PID</span>
              </button>
            </section>
          </>
        )}

        {/* ================= TAB 4: PANDUAN GURU PRIBADI DI HP ================= */}
        {activeTab === 'panduan' && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setGuideTab('pendahuluan')}
                className={`py-2.5 rounded-xl text-xs font-bold cursor-pointer ${
                  guideTab === 'pendahuluan'
                    ? 'bg-amber-600 text-white'
                    : 'bg-slate-900 border border-slate-800 text-slate-300'
                }`}
              >
                1. Pendahuluan
              </button>
              <button
                type="button"
                onClick={() => setGuideTab('penutup')}
                className={`py-2.5 rounded-xl text-xs font-bold cursor-pointer ${
                  guideTab === 'penutup'
                    ? 'bg-amber-600 text-white'
                    : 'bg-slate-900 border border-slate-800 text-slate-300'
                }`}
              >
                3. Penutup
              </button>
            </div>

            {guideTab === 'pendahuluan' ? (
              <div className="space-y-2.5">
                <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-1">
                  <p className="text-[11px] font-bold uppercase text-amber-300">Salam &amp; Doa</p>
                  <p className="text-sm text-slate-200 leading-relaxed">
                    {activeChapter.pendahuluan.salamDoa}
                  </p>
                </div>
                <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-1">
                  <p className="text-[11px] font-bold uppercase text-sky-400">Apersepsi</p>
                  <p className="text-sm text-slate-200 leading-relaxed">
                    {activeChapter.pendahuluan.apersepsi}
                  </p>
                </div>
                <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-1">
                  <p className="text-[11px] font-bold uppercase text-emerald-400">Motivasi</p>
                  <p className="text-sm text-slate-200 leading-relaxed">
                    {activeChapter.pendahuluan.motivasi}
                  </p>
                </div>
                <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-1">
                  <p className="text-[11px] font-bold uppercase text-sky-300">
                    Tujuan Pembelajaran
                  </p>
                  <p className="text-sm text-slate-200 leading-relaxed">
                    {activeChapter.pendahuluan.tujuan}
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-2.5">
                <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-1">
                  <p className="text-[11px] font-bold uppercase text-sky-400">Kesimpulan</p>
                  <p className="text-sm text-slate-200 leading-relaxed">
                    {activeChapter.penutup.kesimpulan}
                  </p>
                </div>
                <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-1">
                  <p className="text-[11px] font-bold uppercase text-amber-300">Refleksi</p>
                  <p className="text-sm text-slate-200 leading-relaxed">
                    {activeChapter.penutup.refleksi}
                  </p>
                </div>
                <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-2">
                  <p className="text-[11px] font-bold uppercase text-emerald-400">
                    2 Soal Evaluasi Lisan
                  </p>
                  <ol className="list-decimal list-inside space-y-1.5 text-sm text-slate-200">
                    {activeChapter.penutup.evaluasiLisan.map((q, idx) => (
                      <li key={idx}>{q}</li>
                    ))}
                  </ol>
                </div>
                <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-1">
                  <p className="text-[11px] font-bold uppercase text-sky-300">Doa Penutup</p>
                  <p className="text-sm text-slate-200 leading-relaxed">
                    {activeChapter.penutup.doaPenutup}
                  </p>
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Bottom 4-Tab Mobile Navigation */}
      <nav
        aria-label="Navigasi Remote HP Guru"
        className="fixed bottom-0 inset-x-0 z-30 bg-slate-900/95 backdrop-blur border-t border-slate-800 grid grid-cols-4 px-2 py-2"
      >
        {(
          [
            { id: 'kontrol', label: 'Kontrol', icon: SlidersHorizontal },
            { id: 'slide', label: 'Slide', icon: Presentation },
            { id: 'kelas', label: 'Kelas', icon: Users },
            { id: 'panduan', label: 'Panduan', icon: BookOpen },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl text-[11px] font-bold transition-colors cursor-pointer ${
                active ? 'text-sky-400 bg-sky-500/15' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
