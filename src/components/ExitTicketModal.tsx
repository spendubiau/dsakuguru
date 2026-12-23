import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  History,
  MessageCircleHeart,
  Mic,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type { ChapterData } from '../data/curriculum';
import {
  computeAttendanceCounts,
  getAttendanceRecordKey,
  type ClassRoster,
  type DailyAttendanceRecord,
} from '../data/classroomData';
import {
  getCharacterBadgeMeta,
  type StudentPointEvent,
} from '../data/characterPoints';
import type { TeachingJournalEntry } from '../data/teachingJournal';
import type { AdminSchoolSettings } from '../lib/firebase';
import { getWitaClockContext } from '../lib/witaTime';

const EXIT_TICKET_STORAGE_KEY = 'pak_guru_asari_exit_tickets_v1';

export interface StudentReflectionQuote {
  id: string;
  studentName: string;
  text: string;
}

export interface ExitTicketRecord {
  id: string;
  dateKey: string;
  dateLabel: string;
  savedAt: string;
  classId: string;
  className: string;
  grade: number;
  chapterId: string;
  chapterNumber: number;
  chapterTitle: string;
  element: string;
  reflectionPrompt: string;
  pulse: {
    sangatPaham: number;
    cukupPaham: number;
    perluPendampingan: number;
  };
  studentQuotes: StudentReflectionQuote[];
  teacherNote: string;
}

function loadExitTickets(): ExitTicketRecord[] {
  try {
    const raw = window.localStorage.getItem(EXIT_TICKET_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveExitTickets(records: ExitTicketRecord[]): void {
  try {
    window.localStorage.setItem(EXIT_TICKET_STORAGE_KEY, JSON.stringify(records.slice(0, 80)));
  } catch {
    // ignore storage quota errors
  }
}

function playGentleChime(): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const start = ctx.currentTime + idx * 0.14;
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.12, start + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.55);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.6);
    });
  } catch {
    // ignore audio block errors
  }
}

interface ExitTicketModalProps {
  isOpen: boolean;
  chapter: ChapterData;
  rosters: ClassRoster[];
  activeClassId: string;
  adminSettings: AdminSchoolSettings;
  attendanceMap?: Record<string, DailyAttendanceRecord>;
  characterPointEvents?: StudentPointEvent[];
  lastDebateTopic?: string;
  isLive: boolean;
  assistantName: 'JOE' | 'JORA' | 'JOE & JORA';
  onGuideWithRobot: (promptText: string) => void;
  onSaveTeachingJournal?: (entry: TeachingJournalEntry) => void;
  onClose: () => void;
}

export const ExitTicketModal: React.FC<ExitTicketModalProps> = ({
  isOpen,
  chapter,
  rosters,
  activeClassId,
  adminSettings,
  attendanceMap = {},
  characterPointEvents = [],
  lastDebateTopic = '',
  isLive,
  assistantName,
  onGuideWithRobot,
  onSaveTeachingJournal,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'session' | 'history'>('session');
  const [selectedClassId, setSelectedClassId] = useState<string>(
    activeClassId || rosters[0]?.id || ''
  );
  const [durationSeconds, setDurationSeconds] = useState<number>(120);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(120);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [timerFinished, setTimerFinished] = useState<boolean>(false);

  const [sangatPaham, setSangatPaham] = useState<number>(0);
  const [cukupPaham, setCukupPaham] = useState<number>(0);
  const [perluPendampingan, setPerluPendampingan] = useState<number>(0);

  const [quoteStudentName, setQuoteStudentName] = useState<string>('');
  const [quoteText, setQuoteText] = useState<string>('');
  const [studentQuotes, setStudentQuotes] = useState<StudentReflectionQuote[]>([]);
  const [teacherNote, setTeacherNote] = useState<string>('');

  const [savedRecords, setSavedRecords] = useState<ExitTicketRecord[]>(() => loadExitTickets());
  const [saveSuccess, setSaveSuccess] = useState<boolean>(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const timerRef = useRef<number | null>(null);

  const selectedRoster = useMemo(
    () => rosters.find((r) => r.id === selectedClassId) ?? rosters[0],
    [rosters, selectedClassId]
  );

  useEffect(() => {
    if (!isRunning) {
      if (timerRef.current) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
      return;
    }

    timerRef.current = window.setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          setIsRunning(false);
          setTimerFinished(true);
          playGentleChime();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (timerRef.current) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [isRunning]);

  // Reset countdown cleanly if modal is closed & sync active class when opened
  useEffect(() => {
    if (!isOpen && isRunning) {
      setIsRunning(false);
    }
    if (isOpen && activeClassId) {
      setSelectedClassId(activeClassId);
    }
  }, [isOpen, isRunning, activeClassId]);

  if (!isOpen) return null;

  const totalPulse = sangatPaham + cukupPaham + perluPendampingan;
  const pctSangat = totalPulse > 0 ? Math.round((sangatPaham / totalPulse) * 100) : 0;
  const pctCukup = totalPulse > 0 ? Math.round((cukupPaham / totalPulse) * 100) : 0;
  const pctPerlu = totalPulse > 0 ? Math.max(0, 100 - pctSangat - pctCukup) : 0;

  const minutesStr = String(Math.floor(remainingSeconds / 60)).padStart(2, '0');
  const secondsStr = String(remainingSeconds % 60).padStart(2, '0');
  const timerProgressPct =
    durationSeconds > 0 ? Math.round((remainingSeconds / durationSeconds) * 100) : 0;

  const reflectionPrompt = chapter.penutup.refleksi;

  const handleSetPreset = (sec: number) => {
    setIsRunning(false);
    setTimerFinished(false);
    setDurationSeconds(sec);
    setRemainingSeconds(sec);
  };

  const handleToggleTimer = () => {
    if (remainingSeconds === 0) {
      setRemainingSeconds(durationSeconds);
      setTimerFinished(false);
      setIsRunning(true);
      return;
    }
    setTimerFinished(false);
    setIsRunning((prev) => !prev);
  };

  const handleResetTimer = () => {
    setIsRunning(false);
    setTimerFinished(false);
    setRemainingSeconds(durationSeconds);
  };

  const handleAddQuote = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = quoteText.trim();
    if (!trimmed) return;
    setStudentQuotes((prev) => [
      {
        id: `q-${Date.now()}`,
        studentName: quoteStudentName.trim() || 'Perwakilan Siswa',
        text: trimmed,
      },
      ...prev,
    ]);
    setQuoteText('');
    setQuoteStudentName('');
  };

  const handleGuideByRobot = () => {
    setTimerFinished(false);
    setRemainingSeconds(durationSeconds);
    setIsRunning(true);
    const botLabel = assistantName === 'JORA' ? 'Jora' : 'Joe';
    const minutesLabel = durationSeconds >= 120 ? `${Math.round(durationSeconds / 60)} menit` : `${durationSeconds} detik`;
    const prompt = `[WAJIB 100% BAHASA INDONESIA — MODE REFLEKSI AKHIR PELAJARAN ${minutesLabel.toUpperCase()}] Pak Guru Asari meminta ${botLabel} memandu refleksi penutup (${minutesLabel}) untuk Kelas ${selectedRoster?.className || chapter.grade} pada Bab ${chapter.chapterNumber}: "${chapter.title}". Ucapkan 2–3 kalimat hangat penuh semangat untuk mengajak seluruh siswa merenungkan pertanyaan ini: "${reflectionPrompt}" serta memilih 1 nilai Pancasila yang akan dipraktikkan hari ini. Tutup dengan kalimat "Waktu refleksi dimulai sekarang, silakan berbagi satu kalimat ya!" lalu LANGSUNG DIAM mendengarkan siswa.`;
    onGuideWithRobot(prompt);
  };

  const handleSaveDocumentation = () => {
    const wita = getWitaClockContext();
    const classId = selectedRoster?.id || `kelas-${chapter.grade}`;
    const className = selectedRoster?.className || `${chapter.grade}A`;
    const grade = selectedRoster?.grade || chapter.grade;
    const resolvedTeacherNote =
      teacherNote.trim() ||
      `Refleksi akhir pelajaran selesai bersama ${assistantName}. Sebagian besar siswa memahami nilai inti ${chapter.element}.`;

    const newRecord: ExitTicketRecord = {
      id: `et-${Date.now()}`,
      dateKey: wita.dateKey,
      dateLabel: wita.dateLabel,
      savedAt: wita.timeLabel,
      classId,
      className,
      grade,
      chapterId: chapter.id,
      chapterNumber: chapter.chapterNumber,
      chapterTitle: chapter.title,
      element: chapter.element,
      reflectionPrompt,
      pulse: {
        sangatPaham,
        cukupPaham,
        perluPendampingan,
      },
      studentQuotes,
      teacherNote: resolvedTeacherNote,
    };

    const next = [newRecord, ...savedRecords];
    setSavedRecords(next);
    saveExitTickets(next);

    // Automatically compose and save Daily Teaching Journal Entry (Jurnal Mengajar Otomatis)
    if (onSaveTeachingJournal) {
      const recKey = getAttendanceRecordKey(classId, wita.dateKey);
      const todayAttendance = attendanceMap[recKey];
      const counts = selectedRoster
        ? computeAttendanceCounts(selectedRoster, todayAttendance?.statuses ?? {})
        : { hadir: 0, izin: 0, sakit: 0, alpha: 0, belum: 0, total: 0 };

      const todayClassPoints = characterPointEvents.filter(
        (ev) => ev.classId === classId && ev.dateKey === wita.dateKey
      );
      const studentAgg = new Map<string, { studentName: string; points: number; badgeLabel: string }>();
      todayClassPoints.forEach((ev) => {
        const prev = studentAgg.get(ev.studentId);
        const badgeLabel = getCharacterBadgeMeta(ev.badgeId).shortLabel;
        if (prev) {
          prev.points += ev.points;
        } else {
          studentAgg.set(ev.studentId, {
            studentName: ev.studentName,
            points: ev.points,
            badgeLabel,
          });
        }
      });
      const activeStudents = Array.from(studentAgg.values())
        .sort((a, b) => b.points - a.points)
        .slice(0, 12);

      const journalEntry: TeachingJournalEntry = {
        id: `jrn-${classId}-${wita.dateKey}-${Date.now().toString(36)}`,
        dateKey: wita.dateKey,
        dateLabel: wita.dateLabel,
        classId,
        className,
        grade,
        chapterId: chapter.id,
        chapterNumber: chapter.chapterNumber,
        chapterTitle: chapter.title,
        element: chapter.element,
        attendanceSummary: {
          hadir: counts.hadir,
          izin: counts.izin,
          sakit: counts.sakit,
          alpha: counts.alpha,
          total: counts.total,
        },
        activeStudents,
        reflectionPulse: {
          sangatPaham,
          cukupPaham,
          perluPendampingan,
        },
        studentQuotes: studentQuotes.slice(0, 8).map((q) => `${q.studentName}: ${q.text}`),
        debateTopic: lastDebateTopic,
        teacherNotes: resolvedTeacherNote,
        followUpPlan:
          perluPendampingan > 0
            ? `Berikan pendampingan lanjutan untuk ${perluPendampingan} siswa yang masih membutuhkan penguatan materi ${chapter.element} pada pertemuan berikutnya.`
            : `Lanjutkan ke pendalaman studi kasus dan praktik karakter ${chapter.element} pada pertemuan berikutnya.`,
        createdAt: new Date().toISOString(),
      };
      onSaveTeachingJournal(journalEntry);
    }

    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3200);
  };

  const handleDeleteRecord = (id: string) => {
    const next = savedRecords.filter((r) => r.id !== id);
    setSavedRecords(next);
    saveExitTickets(next);
  };

  const formatRecordSummary = (rec: ExitTicketRecord): string => {
    const total =
      rec.pulse.sangatPaham + rec.pulse.cukupPaham + rec.pulse.perluPendampingan;
    const lines = [
      `*DOKUMENTASI REFLEKSI AKHIR KELAS (EXIT TICKET — KURIKULUM MERDEKA)*`,
      `${adminSettings.schoolName} · ${rec.dateLabel} (${rec.savedAt})`,
      `Kelas: ${rec.className} | Bab ${rec.chapterNumber}: ${rec.chapterTitle} (${rec.element})`,
      `Guru Pengampu: ${adminSettings.teacherName}`,
      '',
      `📌 *Pertanyaan Refleksi:* ${rec.reflectionPrompt}`,
      `📊 *Cek Pemahaman Kelas (${total} respon):* Sangat Paham ${rec.pulse.sangatPaham} | Cukup Paham ${rec.pulse.cukupPaham} | Perlu Pendampingan ${rec.pulse.perluPendampingan}`,
    ];
    if (rec.studentQuotes.length > 0) {
      lines.push('');
      lines.push(`💬 *Suara Refleksi Siswa:*`);
      rec.studentQuotes.forEach((q, i) => {
        lines.push(`${i + 1}. ${q.studentName}: "${q.text}"`);
      });
    }
    if (rec.teacherNote) {
      lines.push('');
      lines.push(`📝 *Catatan Tindak Lanjut Guru:* ${rec.teacherNote}`);
    }
    return lines.join('\n');
  };

  const handleCopyRecord = async (rec: ExitTicketRecord) => {
    try {
      await navigator.clipboard.writeText(formatRecordSummary(rec));
      setCopiedId(rec.id);
      setTimeout(() => setCopiedId(null), 2200);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleDownloadAllCsv = () => {
    const header =
      'Tanggal,Waktu,Kelas,Bab,Judul Materi,Elemen,Sangat Paham,Cukup Paham,Perlu Pendampingan,Kutipan Siswa,Catatan Guru\n';
    const rows = savedRecords
      .map((r) => {
        const quotesStr = r.studentQuotes
          .map((q) => `${q.studentName}: ${q.text}`)
          .join(' | ')
          .replace(/"/g, '""');
        const noteStr = r.teacherNote.replace(/"/g, '""');
        return `"${r.dateLabel}","${r.savedAt}",Kelas ${r.className},Bab ${r.chapterNumber},"${r.chapterTitle.replace(/"/g, '""')}","${r.element}",${r.pulse.sangatPaham},${r.pulse.cukupPaham},${r.pulse.perluPendampingan},"${quotesStr}","${noteStr}"`;
      })
      .join('\n');

    const blob = new Blob(['\ufeff', header + rows], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Arsip_Refleksi_ExitTicket_SMPN2Biau.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/90 flex items-center justify-center p-2 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Mode Refleksi Akhir Kelas Exit Ticket 1 Menit"
    >
      <div className="w-full max-w-5xl h-[90vh] bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 sm:px-6 py-3.5 bg-slate-950 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/15 border border-indigo-400/35 flex items-center justify-center text-indigo-300 shrink-0">
              <MessageCircleHeart className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-extrabold text-white tracking-tight truncate">
                Refleksi Akhir Pelajaran (2 Menit) &amp; Jurnal Mengajar Otomatis
              </h2>
              <p className="text-xs text-slate-400 truncate">
                Bab {chapter.chapterNumber}: {chapter.title} · Otomatis masuk ke Jurnal Mengajar di Dashboard Admin
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center rounded-lg bg-slate-900 border border-slate-700 p-0.5">
              <button
                type="button"
                onClick={() => setActiveTab('session')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                  activeTab === 'session'
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                <span>Sesi Refleksi</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('history')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                  activeTab === 'history'
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <History className="w-3.5 h-3.5" />
                <span>Arsip ({savedRecords.length})</span>
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup Mode Refleksi"
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {activeTab === 'session' ? (
          <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 space-y-5">
            {/* Top Row: Reflection Prompt Card + 1-Minute Timer */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              {/* Projector Reflection Prompt */}
              <div className="lg:col-span-7 rounded-xl bg-slate-950 border border-indigo-500/35 p-5 flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-indigo-500/20 border border-indigo-400/35 text-[11px] font-bold text-indigo-200">
                      <Sparkles className="w-3.5 h-3.5" />
                      Pertanyaan Refleksi Proyektor
                    </span>
                    <select
                      aria-label="Pilih Kelas Refleksi"
                      value={selectedRoster?.id || ''}
                      onChange={(e) => setSelectedClassId(e.target.value)}
                      className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-xs font-bold text-white"
                    >
                      {rosters.map((r) => (
                        <option key={r.id} value={r.id}>
                          Kelas {r.className}
                        </option>
                      ))}
                    </select>
                  </div>

                  <p className="text-base sm:text-lg font-extrabold text-white leading-snug">
                    “{reflectionPrompt}”
                  </p>

                  <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-400/30">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                      Tantangan Aksi Nyata 1 Kalimat
                    </p>
                    <p className="text-xs sm:text-sm text-amber-100 mt-0.5">
                      Sebutkan <strong>1 nilai Pancasila</strong> dari Bab {chapter.chapterNumber} ({chapter.element}) yang akan kalian praktikkan hari ini di sekolah atau di rumah!
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleGuideByRobot}
                    disabled={!isLive}
                    className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                      isLive
                        ? 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm'
                        : 'bg-slate-800 text-slate-400 cursor-not-allowed'
                    }`}
                    title={
                      isLive
                        ? `Minta ${assistantName} membacakan pertanyaan refleksi dan memulai timer`
                        : 'Aktifkan mode Live terlebih dahulu agar robot bisa memandu dengan suara'
                    }
                  >
                    <Mic className="w-4 h-4" />
                    <span>
                      {isLive
                        ? `Minta ${assistantName} Pandu Refleksi & Mulai Timer`
                        : `Aktifkan Live agar ${assistantName} Pandu Suara`}
                    </span>
                  </button>
                </div>
              </div>

              {/* 1-Minute Interactive Countdown Timer */}
              <div className="lg:col-span-5 rounded-xl bg-slate-950 border border-slate-800 p-5 flex flex-col items-center justify-between gap-3">
                <div className="w-full flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Timer Exit Ticket
                  </span>
                  <div className="flex items-center gap-1">
                    {[60, 90, 120].map((sec) => (
                      <button
                        key={sec}
                        type="button"
                        onClick={() => handleSetPreset(sec)}
                        className={`px-2 py-0.5 rounded text-[11px] font-bold tabular-nums cursor-pointer ${
                          durationSeconds === sec
                            ? 'bg-sky-600 text-white'
                            : 'bg-slate-800 text-slate-400 hover:text-white'
                        }`}
                      >
                        {sec}d
                      </button>
                    ))}
                  </div>
                </div>

                <div className="text-center my-1">
                  <div
                    className={`text-5xl font-black tracking-tight tabular-nums ${
                      timerFinished
                        ? 'text-emerald-400'
                        : remainingSeconds <= 10 && isRunning
                        ? 'text-amber-400'
                        : 'text-white'
                    }`}
                  >
                    {minutesStr}:{secondsStr}
                  </div>
                  <p className="text-xs text-slate-400 mt-1">
                    {timerFinished
                      ? 'Waktu refleksi selesai! Saatnya merangkum.'
                      : isRunning
                      ? 'Siswa sedang merenungkan & menyampaikan refleksi...'
                      : 'Siap memulai sesi refleksi akhir kelas'}
                  </p>
                </div>

                <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-500 ${
                      timerFinished
                        ? 'bg-emerald-500'
                        : remainingSeconds <= 10
                        ? 'bg-amber-500'
                        : 'bg-indigo-500'
                    }`}
                    style={{ width: `${timerProgressPct}%` }}
                  />
                </div>

                <div className="w-full flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleToggleTimer}
                    className={`flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold cursor-pointer ${
                      isRunning
                        ? 'bg-amber-600 hover:bg-amber-500 text-white'
                        : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                    }`}
                  >
                    {isRunning ? (
                      <>
                        <Pause className="w-4 h-4" />
                        <span>Jeda</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-4 h-4" />
                        <span>{remainingSeconds === 0 ? 'Ulangi' : 'Mulai Timer'}</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={handleResetTimer}
                    aria-label="Reset timer"
                    className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 hover:text-white cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Understanding Pulse Check */}
            <div className="rounded-xl bg-slate-950 border border-slate-800 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-white">
                    Cek Cepat Pemahaman Kelas (Angkat Tangan)
                  </h3>
                  <p className="text-xs text-slate-400">
                    Ketuk jumlah siswa sesuai tingkat pemahaman untuk dokumentasi evaluasi formatif.
                  </p>
                </div>
                <span className="text-xs font-bold text-slate-300 tabular-nums">
                  Total respon: {totalPulse} siswa
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  {
                    label: 'Sangat Paham',
                    hint: 'Siap mempraktikkan & menjelaskan ke teman',
                    value: sangatPaham,
                    pct: pctSangat,
                    set: setSangatPaham,
                    cardClass: 'bg-emerald-950/35 border-emerald-700/45',
                    textClass: 'text-emerald-300',
                    btnClass: 'bg-emerald-600 hover:bg-emerald-500 text-white',
                  },
                  {
                    label: 'Cukup Paham',
                    hint: 'Mengerti inti materi, perlu contoh tambahan',
                    value: cukupPaham,
                    pct: pctCukup,
                    set: setCukupPaham,
                    cardClass: 'bg-sky-950/35 border-sky-700/45',
                    textClass: 'text-sky-300',
                    btnClass: 'bg-sky-600 hover:bg-sky-500 text-white',
                  },
                  {
                    label: 'Perlu Pendampingan',
                    hint: 'Masih bingung & butuh penguatan pertemuan berikutnya',
                    value: perluPendampingan,
                    pct: pctPerlu,
                    set: setPerluPendampingan,
                    cardClass: 'bg-amber-950/35 border-amber-700/45',
                    textClass: 'text-amber-300',
                    btnClass: 'bg-amber-600 hover:bg-amber-500 text-white',
                  },
                ].map((item) => (
                  <div
                    key={item.label}
                    className={`rounded-xl border p-3.5 flex flex-col justify-between gap-2.5 ${item.cardClass}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className={`text-xs font-extrabold ${item.textClass}`}>{item.label}</p>
                        <p className="text-[11px] text-slate-400 mt-0.5">{item.hint}</p>
                      </div>
                      <span className={`text-2xl font-black tabular-nums ${item.textClass}`}>
                        {item.value}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="text-[11px] font-bold text-slate-300 tabular-nums">
                        {item.pct}%
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => item.set((v) => Math.max(0, v - 1))}
                          className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 cursor-pointer"
                        >
                          -1
                        </button>
                        <button
                          type="button"
                          onClick={() => item.set((v) => v + 1)}
                          className={`px-2.5 py-1 rounded text-xs font-bold cursor-pointer ${item.btnClass}`}
                        >
                          +1
                        </button>
                        <button
                          type="button"
                          onClick={() => item.set((v) => v + 5)}
                          className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 cursor-pointer"
                        >
                          +5
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {totalPulse > 0 && (
                <div className="w-full h-2.5 rounded-full bg-slate-800 overflow-hidden flex">
                  <div className="bg-emerald-500 h-full" style={{ width: `${pctSangat}%` }} />
                  <div className="bg-sky-500 h-full" style={{ width: `${pctCukup}%` }} />
                  <div className="bg-amber-500 h-full" style={{ width: `${pctPerlu}%` }} />
                </div>
              )}
            </div>

            {/* Student 1-Sentence Reflection Capture + Teacher Note */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-7 rounded-xl bg-slate-950 border border-slate-800 p-4 space-y-3">
                <h3 className="text-sm font-bold text-white">
                  Catat Suara Refleksi Siswa (1 Kalimat)
                </h3>
                <form onSubmit={handleAddQuote} className="space-y-2">
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      list="exit-ticket-student-names"
                      value={quoteStudentName}
                      onChange={(e) => setQuoteStudentName(e.target.value)}
                      placeholder="Nama siswa (opsional)"
                      className="sm:w-44 px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-500"
                    />
                    <datalist id="exit-ticket-student-names">
                      {(selectedRoster?.students ?? []).map((st) => (
                        <option key={st.id} value={st.name} />
                      ))}
                    </datalist>
                    <input
                      type="text"
                      value={quoteText}
                      onChange={(e) => setQuoteText(e.target.value)}
                      placeholder="Contoh: Saya akan lebih menghargai pendapat teman saat diskusi kelompok..."
                      className="flex-1 px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-500"
                    />
                    <button
                      type="submit"
                      className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white shrink-0 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Tambah</span>
                    </button>
                  </div>
                </form>

                {studentQuotes.length === 0 ? (
                  <p className="text-xs text-slate-500 italic py-2">
                    Belum ada kutipan refleksi siswa yang dicatat pada sesi ini.
                  </p>
                ) : (
                  <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
                    {studentQuotes.map((q) => (
                      <div
                        key={q.id}
                        className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 flex items-start justify-between gap-2 text-xs"
                      >
                        <p className="text-slate-200 leading-relaxed">
                          <span className="font-bold text-indigo-300">{q.studentName}:</span> “
                          {q.text}”
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            setStudentQuotes((prev) => prev.filter((item) => item.id !== q.id))
                          }
                          aria-label="Hapus kutipan"
                          className="text-slate-500 hover:text-rose-400 cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Teacher Follow-Up Note & Save */}
              <div className="lg:col-span-5 rounded-xl bg-slate-950 border border-slate-800 p-4 flex flex-col justify-between gap-3">
                <div className="space-y-2">
                  <label
                    htmlFor="exit-ticket-teacher-note"
                    className="block text-sm font-bold text-white"
                  >
                    Catatan Tindak Lanjut Pak Guru
                  </label>
                  <textarea
                    id="exit-ticket-teacher-note"
                    rows={4}
                    value={teacherNote}
                    onChange={(e) => setTeacherNote(e.target.value)}
                    placeholder="Catat hal penting untuk pertemuan berikutnya (mis. siswa yang perlu penguatan contoh nyata atau topik yang paling antusias)..."
                    className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-500 resize-none"
                  />
                </div>

                <button
                  type="button"
                  onClick={handleSaveDocumentation}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-extrabold text-white shadow-sm cursor-pointer"
                >
                  {saveSuccess ? (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Tersimpan ke Arsip Dokumentasi!</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" />
                      <span>Simpan Dokumentasi Refleksi</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* History Tab */
          <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-white">
                  Arsip Dokumentasi Refleksi Kurikulum Merdeka
                </h3>
                <p className="text-xs text-slate-400">
                  Tersimpan rapi per kelas dan pertemuan sebagai bukti asesmen formatif &amp; refleksi pembelajaran.
                </p>
              </div>
              {savedRecords.length > 0 && (
                <button
                  type="button"
                  onClick={handleDownloadAllCsv}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-xs font-bold text-white cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Unduh Semua Arsip (CSV)</span>
                </button>
              )}
            </div>

            {savedRecords.length === 0 ? (
              <div className="rounded-xl bg-slate-950 border border-dashed border-slate-700 p-10 text-center">
                <History className="w-8 h-8 text-slate-500 mx-auto mb-2" />
                <p className="text-sm font-bold text-slate-300">
                  Belum ada arsip refleksi yang tersimpan
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Lakukan refleksi 1 menit di tab Sesi Refleksi lalu klik &ldquo;Simpan Dokumentasi Refleksi&rdquo;.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {savedRecords.map((rec) => {
                  const total =
                    rec.pulse.sangatPaham +
                    rec.pulse.cukupPaham +
                    rec.pulse.perluPendampingan;
                  return (
                    <div
                      key={rec.id}
                      className="rounded-xl bg-slate-950 border border-slate-800 p-4 space-y-2.5"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="px-2 py-0.5 rounded bg-indigo-500/20 border border-indigo-400/35 text-[11px] font-bold text-indigo-200">
                              Kelas {rec.className}
                            </span>
                            <span className="text-xs font-bold text-white">
                              Bab {rec.chapterNumber}: {rec.chapterTitle}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-400 mt-1">
                            {rec.dateLabel} · {rec.savedAt} · Elemen {rec.element}
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleCopyRecord(rec)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 cursor-pointer"
                          >
                            {copiedId === rec.id ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-400" />
                                <span className="text-emerald-300">Tersalin</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                <span>Salin</span>
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteRecord(rec.id)}
                            aria-label="Hapus arsip refleksi"
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-900/60 text-slate-400 hover:text-rose-300 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-[11px] tabular-nums">
                        <span className="px-2 py-0.5 rounded bg-emerald-950/60 border border-emerald-700/40 text-emerald-300 font-semibold">
                          Sangat Paham: {rec.pulse.sangatPaham}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-sky-950/60 border border-sky-700/40 text-sky-300 font-semibold">
                          Cukup Paham: {rec.pulse.cukupPaham}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-amber-950/60 border border-amber-700/40 text-amber-300 font-semibold">
                          Perlu Pendampingan: {rec.pulse.perluPendampingan}
                        </span>
                        <span className="text-slate-500">({total} respon)</span>
                      </div>

                      {rec.studentQuotes.length > 0 && (
                        <div className="space-y-1 pl-3 border-l-2 border-indigo-500/40 text-xs text-slate-300">
                          {rec.studentQuotes.map((q) => (
                            <p key={q.id}>
                              <strong className="text-indigo-300">{q.studentName}:</strong> “{q.text}”
                            </p>
                          ))}
                        </div>
                      )}

                      {rec.teacherNote && (
                        <p className="text-xs text-slate-400 bg-slate-900/70 rounded-lg px-3 py-2 border border-slate-800">
                          <strong className="text-slate-300">Catatan Guru:</strong> {rec.teacherNote}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
