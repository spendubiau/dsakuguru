import React, { useCallback, useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import {
  BookOpenCheck,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  ExternalLink,
  Heart,
  Loader2,
  Maximize2,
  Plus,
  Power,
  QrCode,
  RefreshCw,
  Send,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { CURRICULUM_CHAPTERS, type SemesterNumber } from '../data/curriculum';
import type { ClassRoster } from '../data/classroomData';
import {
  makeSummativeRecordId,
  type SummativeAssessmentRecord,
} from '../data/teacherGradebook';
import {
  INSPIRATION_CATEGORY_META,
  TASK_CATEGORY_LABELS,
  TASK_RUBRIC_PRESETS,
  type InspirationCategory,
  type InspirationPost,
  type StudentTaskCategory,
  type StudentTaskSubmission,
  type SummativeExamSession,
  type SummativeExamSubmission,
  type SummativeExamType,
  type TaskRubricLevel,
} from '../data/studentPortal';
import {
  createExamSession,
  createInspirationPost,
  deleteExamSession,
  deleteInspirationPost,
  deleteStudentTask,
  gradeStudentTask,
  listExamSubmissionsForSession,
  listInspirationPostsPage,
  listTeacherExamSessions,
  listTeacherStudentTasks,
  toggleExamSessionActive,
  toggleLikeInspirationPost,
} from '../lib/studentPortalCloud';

interface SummativeQrExamManagerModalProps {
  isOpen: boolean;
  initialTab?: 'exams' | 'tasks' | 'inspirasi';
  onClose: () => void;
  rosters: ClassRoster[];
  initialClassId: string;
  academicYear?: string;
  activeSemester: 'Ganjil' | 'Genap';
  teacherName: string;
  summativeMap: Record<string, SummativeAssessmentRecord>;
  onSaveSummativeRecord: (record: SummativeAssessmentRecord) => void;
  onSyncStudentsToPortal?: (classId: string, studentIds: string[]) => Promise<void>;
  onShowToast?: (msg: string) => void;
  inspirationRefreshSignal?: number;
}

function getExamJoinUrl(sessionId: string): string {
  if (typeof window === 'undefined') return `?ujian=${encodeURIComponent(sessionId)}`;
  return `${window.location.origin}${window.location.pathname}?ujian=${encodeURIComponent(sessionId)}`;
}

function generateExamCode(className: string): string {
  const cleanCls = className.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4) || 'KLS';
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `EXAM-${cleanCls}-${suffix}`;
}

export const SummativeQrExamManagerModal: React.FC<SummativeQrExamManagerModalProps> = ({
  isOpen,
  initialTab = 'exams',
  onClose,
  rosters,
  initialClassId,
  academicYear = '2025/2026',
  activeSemester,
  teacherName,
  summativeMap,
  onSaveSummativeRecord,
  onSyncStudentsToPortal,
  onShowToast,
  inspirationRefreshSignal = 0,
}) => {
  const [activeTab, setActiveTab] = useState<'exams' | 'tasks' | 'inspirasi'>(initialTab);
  const [selectedClassId, setSelectedClassId] = useState<string>(
    initialClassId || rosters[0]?.id || ''
  );

  // ==================== TAB 1: EXAMS STATE ====================
  const [sessions, setSessions] = useState<SummativeExamSession[]>([]);
  const [selectedSessionId, setSelectedSessionId] = useState<string>('');
  const [submissions, setSubmissions] = useState<SummativeExamSubmission[]>([]);
  const [isLoadingSessions, setIsLoadingSessions] = useState(false);
  const [isLoadingSubs, setIsLoadingSubs] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [showBigQr, setShowBigQr] = useState(false);
  const [copiedExamId, setCopiedExamId] = useState<string | null>(null);

  // Create Exam Form
  const [examType, setExamType] = useState<SummativeExamType>('slm');
  const [examChapterId, setExamChapterId] = useState<string>('');
  const [examQuestionCount, setExamQuestionCount] = useState<number>(10);
  const [examDurationMin, setExamDurationMin] = useState<number>(30);
  const [antiCheatNote, setAntiCheatNote] = useState<string>(
    'Kerjakan menggunakan Exam Browser resmi. Tetap fokus dan junjung tinggi kejujuran Pancasila.'
  );
  const [isCreatingExam, setIsCreatingExam] = useState(false);
  const [isSyncingScores, setIsSyncingScores] = useState(false);

  // ==================== TAB 2: TASKS STATE ====================
  const [tasks, setTasks] = useState<StudentTaskSubmission[]>([]);
  const [isLoadingTasks, setIsLoadingTasks] = useState(false);
  const [taskClassFilter, setTaskClassFilter] = useState<string>('all');
  const [taskCatFilter, setTaskCatFilter] = useState<StudentTaskCategory | 'all'>('all');
  const [feedbackDrafts, setFeedbackDrafts] = useState<Record<string, string>>({});
  const [customScoreDrafts, setCustomScoreDrafts] = useState<Record<string, string>>({});
  const [gradingTaskId, setGradingTaskId] = useState<string | null>(null);
  const [zoomImageUrl, setZoomImageUrl] = useState<string | null>(null);

  // ==================== TAB 3: INSPIRASI MODERATION STATE ====================
  const [inspPosts, setInspPosts] = useState<InspirationPost[]>([]);
  const [isLoadingInsp, setIsLoadingInsp] = useState(false);
  const [teacherPostTitle, setTeacherPostTitle] = useState('');
  const [teacherPostBody, setTeacherPostBody] = useState('');
  const [teacherPostCat, setTeacherPostCat] = useState<InspirationCategory>('motivasi');
  const [isPostingTeacherInsp, setIsPostingTeacherInsp] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      if (initialClassId) setSelectedClassId(initialClassId);
    }
  }, [isOpen, initialTab, initialClassId]);

  const activeRoster = useMemo(
    () => rosters.find((r) => r.id === selectedClassId) ?? rosters[0] ?? null,
    [rosters, selectedClassId]
  );

  const semesterNum: SemesterNumber = activeSemester === 'Genap' ? 2 : 1;

  const availableChapters = useMemo(() => {
    if (!activeRoster) return [];
    return CURRICULUM_CHAPTERS.filter(
      (c) => c.grade === activeRoster.grade && c.semester === semesterNum
    ).sort((a, b) => a.chapterNumber - b.chapterNumber);
  }, [activeRoster, semesterNum]);

  useEffect(() => {
    if (availableChapters.length > 0 && !availableChapters.some((c) => c.id === examChapterId)) {
      setExamChapterId(availableChapters[0].id);
    }
  }, [availableChapters, examChapterId]);

  const loadSessions = useCallback(async () => {
    setIsLoadingSessions(true);
    try {
      const list = await listTeacherExamSessions();
      setSessions(list);
      if (list.length > 0 && !selectedSessionId) {
        setSelectedSessionId(list[0].id);
      }
    } finally {
      setIsLoadingSessions(false);
    }
  }, [selectedSessionId]);

  const selectedSession = useMemo(
    () => sessions.find((s) => s.id === selectedSessionId) ?? sessions[0] ?? null,
    [sessions, selectedSessionId]
  );

  const loadSubmissionsForSelected = useCallback(async () => {
    if (!selectedSession) {
      setSubmissions([]);
      return;
    }
    setIsLoadingSubs(true);
    try {
      const subs = await listExamSubmissionsForSession(selectedSession.id);
      setSubmissions(subs);
    } finally {
      setIsLoadingSubs(false);
    }
  }, [selectedSession]);

  const loadTasks = useCallback(async () => {
    setIsLoadingTasks(true);
    try {
      const list = await listTeacherStudentTasks(
        taskClassFilter === 'all' ? undefined : taskClassFilter
      );
      setTasks(list);
    } finally {
      setIsLoadingTasks(false);
    }
  }, [taskClassFilter]);

  const loadInspPosts = useCallback(async () => {
    setIsLoadingInsp(true);
    try {
      const res = await listInspirationPostsPage(20, null);
      setInspPosts(res.posts);
    } finally {
      setIsLoadingInsp(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
    }
  }, [isOpen, initialTab]);

  useEffect(() => {
    if (!isOpen) return;
    if (activeTab === 'exams') void loadSessions();
    if (activeTab === 'tasks') void loadTasks();
    if (activeTab === 'inspirasi') void loadInspPosts();
  }, [isOpen, activeTab, inspirationRefreshSignal, loadSessions, loadTasks, loadInspPosts]);

  useEffect(() => {
    if (!isOpen || activeTab !== 'exams' || !selectedSession) return;
    void loadSubmissionsForSelected();
    let cancelled = false;
    void QRCode.toDataURL(getExamJoinUrl(selectedSession.id), {
      width: 340,
      margin: 2,
      color: { dark: '#0f172a', light: '#ffffff' },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl('');
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen, activeTab, selectedSession, loadSubmissionsForSelected]);

  if (!isOpen) return null;

  const handleCreateExam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRoster || isCreatingExam) return;

    const isSas = examType === 'sas';
    const chosenCh =
      availableChapters.find((c) => c.id === examChapterId) ?? availableChapters[0];
    if (!isSas && !chosenCh) {
      onShowToast?.('Pilih bab materi untuk Ujian SLM.');
      return;
    }

    const chapterIds = isSas
      ? availableChapters.map((c) => c.id)
      : [chosenCh!.id];
    const chapterId = isSas ? `SAS_SEM${semesterNum}` : chosenCh!.id;
    const title = isSas
      ? `Sumatif Akhir Semester ${semesterNum} · Kelas ${activeRoster.className}`
      : `Sumatif Bab ${chosenCh!.chapterNumber}: ${chosenCh!.title}`;

    setIsCreatingExam(true);
    try {
      const created = await createExamSession({
        id: generateExamCode(activeRoster.className),
        classId: activeRoster.id,
        className: activeRoster.className,
        grade: activeRoster.grade,
        semester: semesterNum,
        examType,
        chapterId,
        chapterIds,
        title,
        questionCount: examQuestionCount,
        durationMinutes: examDurationMin,
        isActive: true,
        antiCheatNote: antiCheatNote.trim(),
      });
      setSessions((prev) => [created, ...prev]);
      setSelectedSessionId(created.id);
      onShowToast?.(`Ujian QR "${created.id}" aktif! Tampilkan QR ke layar proyektor.`);
    } finally {
      setIsCreatingExam(false);
    }
  };

  const handleSyncExamScoresToGradebook = async () => {
    if (!selectedSession || submissions.length === 0 || isSyncingScores) return;
    setIsSyncingScores(true);
    try {
      const syncedStudentIds: string[] = [];
      for (const sub of submissions) {
        const recId = makeSummativeRecordId(
          selectedSession.classId,
          selectedSession.semester,
          sub.studentId
        );
        const existing = summativeMap[recId];
        const base: SummativeAssessmentRecord = existing
          ? { ...existing, chapterScores: { ...existing.chapterScores } }
          : {
              id: recId,
              classId: selectedSession.classId,
              className: selectedSession.className,
              grade: selectedSession.grade,
              semester: selectedSession.semester,
              academicYear,
              studentId: sub.studentId,
              studentName: sub.studentName,
              chapterScores: {},
              projectScore: null,
              portfolioScore: null,
              performanceScore: null,
              sasScore: null,
              customDescription: '',
              updatedAt: new Date().toISOString(),
            };

        if (selectedSession.examType === 'sas') {
          base.sasScore = sub.scorePercent;
        } else {
          base.chapterScores[selectedSession.chapterId] = sub.scorePercent;
        }
        base.updatedAt = new Date().toISOString();
        onSaveSummativeRecord(base);
        syncedStudentIds.push(sub.studentId);
      }

      if (onSyncStudentsToPortal && syncedStudentIds.length > 0) {
        await onSyncStudentsToPortal(selectedSession.classId, syncedStudentIds);
      }
      onShowToast?.(
        `${syncedStudentIds.length} nilai ujian otomatis masuk ke Buku Nilai Sumatif & Ruang Murid!`
      );
    } finally {
      setIsSyncingScores(false);
    }
  };

  const handleGradeTaskOneClick = async (
    task: StudentTaskSubmission,
    rubricLevel: TaskRubricLevel,
    score: number
  ) => {
    setGradingTaskId(task.id);
    try {
      const feedback =
        (feedbackDrafts[task.id] ?? task.teacherFeedback ?? '').trim() ||
        `Karya ${TASK_CATEGORY_LABELS[task.category]} dinilai ${
          TASK_RUBRIC_PRESETS.find((r) => r.level === rubricLevel)?.label ?? 'Baik'
        } (${score}). Terima kasih atas usahamu!`;

      await gradeStudentTask({
        taskId: task.id,
        rubricLevel,
        score,
        teacherFeedback: feedback,
      });

      setTasks((prev) =>
        prev.map((t) =>
          t.id === task.id
            ? {
                ...t,
                status: 'graded',
                rubricLevel,
                score,
                teacherFeedback: feedback,
                gradedAt: new Date().toISOString(),
              }
            : t
        )
      );

      // Auto-write into Summative Gradebook!
      const recId = makeSummativeRecordId(task.classId, task.semester, task.studentId);
      const existing = summativeMap[recId];
      const nextRec: SummativeAssessmentRecord = existing
        ? { ...existing, chapterScores: { ...existing.chapterScores } }
        : {
            id: recId,
            classId: task.classId,
            className: task.className,
            grade: task.grade,
            semester: task.semester,
            academicYear,
            studentId: task.studentId,
            studentName: task.studentName,
            chapterScores: {},
            projectScore: null,
            portfolioScore: null,
            performanceScore: null,
            sasScore: null,
            customDescription: '',
            updatedAt: new Date().toISOString(),
          };

      if (task.category === 'proyek') nextRec.projectScore = score;
      else if (task.category === 'portofolio') nextRec.portfolioScore = score;
      else nextRec.performanceScore = score;
      nextRec.updatedAt = new Date().toISOString();

      onSaveSummativeRecord(nextRec);
      if (onSyncStudentsToPortal) {
        await onSyncStudentsToPortal(task.classId, [task.studentId]);
      }

      onShowToast?.(
        `Nilai ${TASK_CATEGORY_LABELS[task.category]} ${task.studentName} (${score}) otomatis tercatat ke Leger Sumatif!`
      );
    } finally {
      setGradingTaskId(null);
    }
  };

  const handlePublishTeacherInsp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!teacherPostTitle.trim() || !teacherPostBody.trim()) return;
    setIsPostingTeacherInsp(true);
    try {
      const created = await createInspirationPost({
        authorCode: 'GURU-ASARI',
        authorName: teacherName,
        authorRole: 'guru',
        className: 'SMPN 2 BIAU',
        grade: 0,
        category: teacherPostCat,
        title: teacherPostTitle.trim(),
        content: teacherPostBody.trim(),
        imageDataUrl: '',
      });
      setInspPosts((prev) => [created, ...prev]);
      setTeacherPostTitle('');
      setTeacherPostBody('');
      onShowToast?.('Pesan inspirasi Pak Guru berhasil diterbitkan ke Ruang Murid!');
    } finally {
      setIsPostingTeacherInsp(false);
    }
  };

  const filteredTasks = tasks.filter(
    (t) => taskCatFilter === 'all' || t.category === taskCatFilter
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-md p-2 sm:p-4">
      <div className="w-full max-w-6xl max-h-[93vh] rounded-2xl bg-slate-900 border border-slate-700/80 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 sm:px-6 py-4 border-b border-slate-800 bg-slate-950/90 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-sky-500/20 border border-sky-400/40 flex items-center justify-center shrink-0">
              <QrCode className="w-5 h-5 text-sky-300" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-extrabold text-white truncate">
                Sumatif Otomatis: Ujian QR, Tugas Rubrik 1-Klik &amp; Inspirasi
              </h2>
              <p className="text-xs text-slate-400 truncate">
                Nilai Ujian SLM/SAS &amp; Tugas Karya Murid langsung masuk ke Buku Nilai Sumatif
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Strip */}
        <div className="px-4 sm:px-6 py-2.5 border-b border-slate-800 bg-slate-900/95 flex items-center gap-2 overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('exams')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap cursor-pointer ${
              activeTab === 'exams'
                ? 'bg-sky-600 text-white'
                : 'bg-slate-950 text-slate-300 border border-slate-800 hover:border-slate-600'
            }`}
          >
            <BookOpenCheck className="w-4 h-4" />
            <span>Ujian Sumatif QR (SLM &amp; SAS)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('tasks')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap cursor-pointer ${
              activeTab === 'tasks'
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-950 text-slate-300 border border-slate-800 hover:border-slate-600'
            }`}
          >
            <ClipboardCheck className="w-4 h-4" />
            <span>Tugas Murid (Rubrik 1-Klik)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('inspirasi')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap cursor-pointer ${
              activeTab === 'inspirasi'
                ? 'bg-amber-500 text-slate-950'
                : 'bg-slate-950 text-slate-300 border border-slate-800 hover:border-slate-600'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span>Dashboard Inspirasi Murid</span>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {/* ==================== TAB 1: UJIAN QR ==================== */}
          {activeTab === 'exams' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Left: Create New Exam + Session List */}
              <div className="lg:col-span-5 space-y-4">
                <form
                  onSubmit={(e) => void handleCreateExam(e)}
                  className="rounded-2xl bg-slate-950/80 border border-slate-800 p-4 space-y-3"
                >
                  <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-sky-300">
                    <Plus className="w-4 h-4" />
                    <span>Buat Sesi Ujian Sumatif QR Baru</span>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 mb-1">
                        Kelas Target
                      </label>
                      <select
                        value={activeRoster?.id || ''}
                        onChange={(e) => setSelectedClassId(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs font-bold text-white"
                      >
                        {rosters.map((r) => (
                          <option key={r.id} value={r.id}>
                            Kelas {r.className}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 mb-1">
                        Jenis Sumatif
                      </label>
                      <select
                        value={examType}
                        onChange={(e) => {
                          const v = e.target.value as SummativeExamType;
                          setExamType(v);
                          setExamQuestionCount(v === 'sas' ? 20 : 10);
                          setExamDurationMin(v === 'sas' ? 45 : 30);
                        }}
                        className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs font-bold text-white"
                      >
                        <option value="slm">SLM (Akhir Bab)</option>
                        <option value="sas">SAS (Akhir Semester {semesterNum})</option>
                      </select>
                    </div>
                  </div>

                  {examType === 'slm' && (
                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 mb-1">
                        Pilih Bab Materi (Semester {semesterNum})
                      </label>
                      <select
                        value={examChapterId}
                        onChange={(e) => setExamChapterId(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs font-bold text-white"
                      >
                        {availableChapters.map((c) => (
                          <option key={c.id} value={c.id}>
                            Bab {c.chapterNumber}: {c.title}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 mb-1">
                        Jumlah Soal Acak
                      </label>
                      <select
                        value={examQuestionCount}
                        onChange={(e) => setExamQuestionCount(Number(e.target.value))}
                        className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs font-bold text-white"
                      >
                        <option value={10}>10 Soal</option>
                        <option value={15}>15 Soal</option>
                        <option value={20}>20 Soal</option>
                        <option value={30}>30 Soal</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-400 mb-1">
                        Durasi Waktu
                      </label>
                      <select
                        value={examDurationMin}
                        onChange={(e) => setExamDurationMin(Number(e.target.value))}
                        className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs font-bold text-white"
                      >
                        <option value={15}>15 Menit</option>
                        <option value={30}>30 Menit</option>
                        <option value={45}>45 Menit</option>
                        <option value={60}>60 Menit</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-400 mb-1">
                      Instruksi Exam Browser / Anti-Nyontek
                    </label>
                    <input
                      type="text"
                      maxLength={240}
                      value={antiCheatNote}
                      onChange={(e) => setAntiCheatNote(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-slate-200"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isCreatingExam || !activeRoster}
                    className="w-full py-2.5 px-4 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {isCreatingExam ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <QrCode className="w-4 h-4" />
                    )}
                    <span>Buat Sesi Ujian &amp; QR Proyektor</span>
                  </button>
                </form>

                {/* Recent Sessions List */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span className="font-bold">Riwayat Sesi Ujian ({sessions.length})</span>
                    <button
                      type="button"
                      onClick={() => void loadSessions()}
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                    >
                      <RefreshCw
                        className={`w-3.5 h-3.5 ${isLoadingSessions ? 'animate-spin' : ''}`}
                      />
                    </button>
                  </div>
                  <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                    {sessions.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setSelectedSessionId(s.id)}
                        className={`w-full text-left rounded-xl border p-3 transition-all cursor-pointer ${
                          selectedSession?.id === s.id
                            ? 'bg-sky-950/50 border-sky-400/60'
                            : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs font-extrabold text-amber-300">
                            {s.id}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                              s.isActive
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : 'bg-slate-800 text-slate-400'
                            }`}
                          >
                            {s.isActive ? 'Aktif' : 'Ditutup'}
                          </span>
                        </div>
                        <div className="text-xs font-bold text-white truncate mt-1">{s.title}</div>
                        <div className="text-[10px] text-slate-400 mt-0.5">
                          Kelas {s.className} · {s.questionCount} Soal · {s.durationMinutes}m
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right: Selected Session QR Projector & Incoming Scores */}
              <div className="lg:col-span-7 space-y-4">
                {selectedSession ? (
                  <>
                    <div className="rounded-2xl bg-slate-950/85 border border-sky-500/40 p-4 sm:p-5 flex flex-col sm:flex-row items-center gap-5">
                      {/* QR Box */}
                      <div className="shrink-0 text-center space-y-2">
                        <div className="w-40 h-40 rounded-2xl bg-white p-2 flex items-center justify-center shadow-lg">
                          {qrDataUrl ? (
                            <img src={qrDataUrl} alt="QR Ujian" className="w-full h-full" />
                          ) : (
                            <Loader2 className="w-6 h-6 text-slate-500 animate-spin" />
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => setShowBigQr(true)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-600/20 border border-sky-400/40 text-[11px] font-bold text-sky-300 hover:bg-sky-600/30 cursor-pointer"
                        >
                          <Maximize2 className="w-3.5 h-3.5" />
                          <span>Perbesar Proyektor</span>
                        </button>
                      </div>

                      {/* Details & Actions */}
                      <div className="flex-1 min-w-0 space-y-2.5 text-center sm:text-left">
                        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                          <span className="px-2.5 py-0.5 rounded-md bg-sky-500/20 text-sky-300 text-[10px] font-extrabold uppercase">
                            {selectedSession.examType === 'sas' ? 'SAS Semester' : 'SLM Bab'}
                          </span>
                          <span className="font-mono text-sm font-black tracking-wider text-amber-300">
                            {selectedSession.id}
                          </span>
                        </div>
                        <h3 className="text-base font-extrabold text-white">
                          {selectedSession.title}
                        </h3>
                        <p className="text-xs text-slate-400">
                          Kelas {selectedSession.className} · {selectedSession.questionCount} Soal
                          Acak Per Murid · {selectedSession.durationMinutes} Menit
                        </p>

                        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 pt-1">
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await navigator.clipboard.writeText(
                                  getExamJoinUrl(selectedSession.id)
                                );
                                setCopiedExamId(selectedSession.id);
                                onShowToast?.('Tautan ujian disalin! Bisa ditempel ke Exam Browser.');
                                window.setTimeout(() => setCopiedExamId(null), 1800);
                              } catch {
                                // ignore
                              }
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white cursor-pointer"
                          >
                            {copiedExamId === selectedSession.id ? (
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                            <span>Salin Link Exam Browser</span>
                          </button>

                          <button
                            type="button"
                            onClick={async () => {
                              const next = !selectedSession.isActive;
                              await toggleExamSessionActive(selectedSession.id, next);
                              setSessions((prev) =>
                                prev.map((x) =>
                                  x.id === selectedSession.id ? { ...x, isActive: next } : x
                                )
                              );
                              onShowToast?.(
                                next ? 'Ujian dibuka kembali.' : 'Ujian ditutup.'
                              );
                            }}
                            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                              selectedSession.isActive
                                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                                : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                            }`}
                          >
                            <Power className="w-3.5 h-3.5" />
                            <span>{selectedSession.isActive ? 'Tutup Ujian' : 'Buka Lagi'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={async () => {
                              await deleteExamSession(selectedSession.id);
                              setSessions((prev) =>
                                prev.filter((x) => x.id !== selectedSession.id)
                              );
                              setSelectedSessionId('');
                              onShowToast?.('Sesi ujian dihapus.');
                            }}
                            className="p-2 rounded-xl bg-slate-800 hover:bg-rose-950 text-slate-400 hover:text-rose-300 cursor-pointer"
                            title="Hapus Sesi"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Submissions Panel */}
                    <div className="rounded-2xl bg-slate-950/75 border border-slate-800 p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-sm font-extrabold text-white">
                          Nilai Masuk Otomatis ({submissions.length} Murid)
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => void loadSubmissionsForSelected()}
                            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                            title="Segarkan Nilai Masuk"
                          >
                            <RefreshCw
                              className={`w-3.5 h-3.5 ${isLoadingSubs ? 'animate-spin' : ''}`}
                            />
                          </button>
                          <button
                            type="button"
                            disabled={submissions.length === 0 || isSyncingScores}
                            onClick={() => void handleSyncExamScoresToGradebook()}
                            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-xs font-extrabold cursor-pointer"
                          >
                            {isSyncingScores ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            )}
                            <span>Sinkronkan ke Buku Nilai Sumatif</span>
                          </button>
                        </div>
                      </div>

                      {submissions.length === 0 ? (
                        <p className="text-xs text-slate-400 py-6 text-center">
                          Belum ada murid yang mengumpulkan jawaban pada sesi ini. Minta murid scan
                          QR atau buka tab &ldquo;Ujian Sumatif QR&rdquo; di Ruang Murid.
                        </p>
                      ) : (
                        <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
                          {submissions.map((sub) => (
                            <div
                              key={sub.id}
                              className="rounded-xl bg-slate-900 border border-slate-800 px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs"
                            >
                              <div className="min-w-0">
                                <div className="font-bold text-white truncate">
                                  {sub.studentName}
                                </div>
                                <div className="text-[10px] text-slate-400">
                                  Benar {sub.correctCount}/{sub.totalQuestions} · Durasi{' '}
                                  {Math.round(sub.durationSeconds / 60)}m{' '}
                                  {sub.durationSeconds % 60}d
                                </div>
                              </div>
                              <span
                                className={`px-3 py-1 rounded-lg font-mono text-sm font-black shrink-0 ${
                                  sub.scorePercent >= 75
                                    ? 'bg-emerald-500/20 text-emerald-300'
                                    : 'bg-amber-500/20 text-amber-300'
                                }`}
                              >
                                {sub.scorePercent}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="rounded-2xl bg-slate-950/60 border border-slate-800 p-12 text-center space-y-2">
                    <QrCode className="w-10 h-10 text-slate-600 mx-auto" />
                    <div className="text-sm font-bold text-slate-300">
                      Buat Sesi Ujian Sumatif QR di Sebelah Kiri
                    </div>
                    <p className="text-xs text-slate-500">
                      Soal diacak otomatis per murid dari bank kurikulum. Hasil langsung bisa
                      disinkronkan ke Buku Nilai Sumatif dalam 1 klik.
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ==================== TAB 2: TUGAS MURID (RUBRIK 1-KLIK) ==================== */}
          {activeTab === 'tasks' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={taskClassFilter}
                    onChange={(e) => setTaskClassFilter(e.target.value)}
                    className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-bold text-white"
                  >
                    <option value="all">Semua Kelas</option>
                    {rosters.map((r) => (
                      <option key={r.id} value={r.id}>
                        Kelas {r.className}
                      </option>
                    ))}
                  </select>

                  <select
                    value={taskCatFilter}
                    onChange={(e) =>
                      setTaskCatFilter(e.target.value as StudentTaskCategory | 'all')
                    }
                    className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-bold text-white"
                  >
                    <option value="all">Semua Jenis Tugas</option>
                    <option value="proyek">Proyek Besar</option>
                    <option value="portofolio">Portofolio</option>
                    <option value="unjuk_kerja">Unjuk Kerja</option>
                  </select>
                </div>

                <button
                  type="button"
                  onClick={() => void loadTasks()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isLoadingTasks ? 'animate-spin' : ''}`} />
                  <span>Muat Ulang ({filteredTasks.length})</span>
                </button>
              </div>

              {filteredTasks.length === 0 ? (
                <div className="rounded-2xl bg-slate-950/60 border border-slate-800 p-10 text-center text-sm text-slate-400">
                  Belum ada tugas karya yang diunggah murid untuk filter ini.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filteredTasks.map((task) => {
                    const isGrading = gradingTaskId === task.id;
                    const customVal = customScoreDrafts[task.id] ?? '';
                    return (
                      <div
                        key={task.id}
                        className="rounded-2xl bg-slate-950/80 border border-slate-800 p-4 space-y-3 flex flex-col justify-between"
                      >
                        <div className="space-y-2.5">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="px-2 py-0.5 rounded-md bg-sky-500/20 text-sky-300 text-[10px] font-extrabold">
                                  {TASK_CATEGORY_LABELS[task.category]}
                                </span>
                                <span className="px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 text-[10px] font-bold">
                                  Kls {task.className} · Bab {task.chapterNumber}
                                </span>
                              </div>
                              <div className="text-sm font-extrabold text-white mt-1">
                                {task.studentName}
                              </div>
                              <div className="text-xs font-bold text-amber-300">{task.title}</div>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              {task.status === 'graded' ? (
                                <span className="px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-500/40 text-xs font-black text-emerald-300">
                                  Nilai: {task.score}
                                </span>
                              ) : (
                                <span className="px-2 py-1 rounded-lg bg-amber-500/15 text-[10px] font-bold text-amber-300">
                                  Belum Dinilai
                                </span>
                              )}
                              <button
                                type="button"
                                onClick={async () => {
                                  await deleteStudentTask(task.id);
                                  setTasks((prev) => prev.filter((x) => x.id !== task.id));
                                  onShowToast?.('Kiriman tugas dihapus.');
                                }}
                                className="p-1.5 rounded-lg bg-slate-900 hover:bg-rose-950 text-slate-500 hover:text-rose-300 cursor-pointer"
                                title="Hapus Tugas"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          {task.description && (
                            <p className="text-xs text-slate-300 leading-relaxed">
                              {task.description}
                            </p>
                          )}

                          {task.imageDataUrl && (
                            <img
                              src={task.imageDataUrl}
                              alt={task.title}
                              onClick={() => setZoomImageUrl(task.imageDataUrl)}
                              className="w-full max-h-44 object-contain rounded-xl bg-slate-900 border border-slate-800 cursor-zoom-in"
                            />
                          )}

                          {task.externalLink && (
                            <a
                              href={task.externalLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-400 underline"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                              <span>Buka Tautan Drive / Video</span>
                            </a>
                          )}
                        </div>

                        {/* 1-Klik Rubrik Grading Controls */}
                        <div className="pt-3 border-t border-slate-800 space-y-2">
                          <input
                            type="text"
                            maxLength={240}
                            value={feedbackDrafts[task.id] ?? task.teacherFeedback ?? ''}
                            onChange={(e) =>
                              setFeedbackDrafts((prev) => ({
                                ...prev,
                                [task.id]: e.target.value,
                              }))
                            }
                            placeholder="Catatan apresiasi / saran singkat (opsional)..."
                            className="w-full px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white placeholder:text-slate-500"
                          />

                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                            {TASK_RUBRIC_PRESETS.map((preset) => (
                              <button
                                key={preset.level}
                                type="button"
                                disabled={isGrading}
                                onClick={() =>
                                  void handleGradeTaskOneClick(task, preset.level, preset.score)
                                }
                                className={`px-2 py-1.5 rounded-lg border text-[10px] font-extrabold transition-colors cursor-pointer ${
                                  task.rubricLevel === preset.level
                                    ? 'bg-emerald-600 border-emerald-400 text-white'
                                    : 'bg-slate-900 border-slate-700 text-slate-200 hover:border-sky-400'
                                }`}
                              >
                                {preset.label} ({preset.score})
                              </button>
                            ))}
                          </div>

                          <div className="flex items-center gap-2">
                            <input
                              type="number"
                              min={0}
                              max={100}
                              value={customVal}
                              onChange={(e) =>
                                setCustomScoreDrafts((prev) => ({
                                  ...prev,
                                  [task.id]: e.target.value,
                                }))
                              }
                              placeholder="Nilai kustom (0-100)"
                              className="w-36 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white"
                            />
                            <button
                              type="button"
                              disabled={isGrading || customVal === ''}
                              onClick={() => {
                                const n = Math.max(0, Math.min(100, Number(customVal)));
                                const lvl: TaskRubricLevel =
                                  n >= 90
                                    ? 'sangat_baik'
                                    : n >= 80
                                    ? 'baik'
                                    : n >= 70
                                    ? 'cukup'
                                    : 'kurang';
                                void handleGradeTaskOneClick(task, lvl, n);
                              }}
                              className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-40 text-white text-[11px] font-bold cursor-pointer"
                            >
                              Simpan Nilai Kustom
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* ==================== TAB 3: DASHBOARD INSPIRASI (MODERASI & PESAN GURU) ==================== */}
          {activeTab === 'inspirasi' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <form
                onSubmit={(e) => void handlePublishTeacherInsp(e)}
                className="lg:col-span-4 rounded-2xl bg-slate-950/80 border border-amber-500/35 p-4 space-y-3 h-fit"
              >
                <div className="text-xs font-extrabold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4" />
                  <span>Kirim Inspirasi / Pengumuman Guru</span>
                </div>
                <select
                  value={teacherPostCat}
                  onChange={(e) => setTeacherPostCat(e.target.value as InspirationCategory)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs font-bold text-white"
                >
                  <option value="motivasi">Semangat &amp; Motivasi</option>
                  <option value="tips_belajar">Tips Belajar</option>
                  <option value="refleksi_pancasila">Refleksi Pancasila</option>
                  <option value="karya_proyek">Karya &amp; Proyek</option>
                </select>
                <input
                  type="text"
                  maxLength={110}
                  value={teacherPostTitle}
                  onChange={(e) => setTeacherPostTitle(e.target.value)}
                  placeholder="Judul pesan untuk semua murid..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
                />
                <textarea
                  rows={4}
                  maxLength={480}
                  value={teacherPostBody}
                  onChange={(e) => setTeacherPostBody(e.target.value)}
                  placeholder="Tulis motivasi, tantangan proyek, atau apresiasi kelas minggu ini..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
                />
                <button
                  type="submit"
                  disabled={
                    isPostingTeacherInsp || !teacherPostTitle.trim() || !teacherPostBody.trim()
                  }
                  className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 text-xs font-black flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Terbitkan ke Ruang Murid</span>
                </button>
              </form>

              <div className="lg:col-span-8 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-extrabold text-white">
                    Moderasi Postingan Inspirasi ({inspPosts.length})
                  </span>
                  <button
                    type="button"
                    onClick={() => void loadInspPosts()}
                    className="p-2 rounded-xl bg-slate-800 text-slate-300 cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isLoadingInsp ? 'animate-spin' : ''}`} />
                  </button>
                </div>

                {inspPosts.length === 0 ? (
                  <div className="rounded-2xl bg-slate-950/60 border border-slate-800 p-8 text-center text-xs text-slate-400">
                    Belum ada postingan di Dashboard Inspirasi.
                  </div>
                ) : (
                  <div className="space-y-3 max-h-[58vh] overflow-y-auto pr-1">
                    {inspPosts.map((post) => {
                      const catMeta = INSPIRATION_CATEGORY_META[post.category];
                      const likedByTeacher = post.likedByCodes.includes('GURU-ASARI');
                      return (
                        <div
                          key={post.id}
                          className="rounded-2xl bg-slate-950/80 border border-slate-800 p-4 space-y-2"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-xs font-extrabold text-white">
                                  {post.authorName}
                                </span>
                                <span className="text-[10px] text-slate-400">
                                  ({post.authorRole === 'guru' ? 'Guru' : `Kls ${post.className}`})
                                </span>
                                <span
                                  className={`px-2 py-0.5 rounded-md border text-[10px] font-bold ${catMeta.badgeClass}`}
                                >
                                  {catMeta.label}
                                </span>
                              </div>
                              <div className="text-sm font-bold text-amber-200 mt-1">
                                {post.title}
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={async () => {
                                  const upd = await toggleLikeInspirationPost(post, 'GURU-ASARI');
                                  setInspPosts((prev) =>
                                    prev.map((x) => (x.id === post.id ? upd : x))
                                  );
                                }}
                                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                                  likedByTeacher
                                    ? 'bg-rose-500/20 text-rose-300'
                                    : 'bg-slate-800 text-slate-300'
                                }`}
                              >
                                <Heart
                                  className={`w-3.5 h-3.5 ${likedByTeacher ? 'fill-rose-400' : ''}`}
                                />
                                <span>{post.likeCount}</span>
                              </button>
                              <button
                                type="button"
                                onClick={async () => {
                                  await deleteInspirationPost(post.id);
                                  setInspPosts((prev) => prev.filter((x) => x.id !== post.id));
                                  onShowToast?.('Postingan inspirasi dihapus.');
                                }}
                                className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-950 text-slate-400 hover:text-rose-300 cursor-pointer"
                                title="Hapus Postingan"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          <p className="text-xs text-slate-300 whitespace-pre-line">{post.content}</p>
                          {post.imageDataUrl && (
                            <img
                              src={post.imageDataUrl}
                              alt={post.title}
                              className="max-h-40 rounded-xl border border-slate-800"
                            />
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Big Projector QR Lightbox */}
      {showBigQr && selectedSession && qrDataUrl && (
        <div
          className="fixed inset-0 z-[60] bg-slate-950/95 flex items-center justify-center p-6"
          onClick={() => setShowBigQr(false)}
        >
          <div
            className="max-w-lg w-full rounded-3xl bg-slate-900 border-2 border-sky-400/60 p-8 text-center space-y-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="text-xs font-extrabold uppercase tracking-widest text-sky-300">
              Scan QR Ujian Sumatif · Kelas {selectedSession.className}
            </div>
            <h3 className="text-xl font-black text-white">{selectedSession.title}</h3>
            <div className="mx-auto w-72 h-72 rounded-2xl bg-white p-3 shadow-xl">
              <img src={qrDataUrl} alt="QR Besar Proyektor" className="w-full h-full" />
            </div>
            <div className="inline-block px-5 py-2.5 rounded-2xl bg-slate-950 border border-amber-400/50 font-mono text-2xl font-black tracking-widest text-amber-300">
              {selectedSession.id}
            </div>
            <p className="text-xs text-slate-300">{selectedSession.antiCheatNote}</p>
            <button
              type="button"
              onClick={() => setShowBigQr(false)}
              className="px-6 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-sm font-bold text-white cursor-pointer"
            >
              Tutup Layar Proyektor
            </button>
          </div>
        </div>
      )}

      {/* Image Zoom Lightbox */}
      {zoomImageUrl && (
        <div
          className="fixed inset-0 z-[60] bg-slate-950/95 flex items-center justify-center p-4"
          onClick={() => setZoomImageUrl(null)}
        >
          <img
            src={zoomImageUrl}
            alt="Zoom Karya Murid"
            className="max-w-full max-h-[88vh] rounded-2xl border border-slate-700 shadow-2xl"
          />
        </div>
      )}
    </div>
  );
};
