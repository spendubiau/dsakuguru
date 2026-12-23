import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { QueryDocumentSnapshot } from 'firebase/firestore';
import {
  AlertTriangle,
  Award,
  BookOpenCheck,
  CalendarCheck2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  Heart,
  ImagePlus,
  Loader2,
  LogOut,
  MessageCircle,
  Moon,
  RefreshCw,
  Send,
  ShieldAlert,
  Sparkles,
  Star,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import { useAppThemeMode } from '../lib/themeMode';
import { CURRICULUM_CHAPTERS } from '../data/curriculum';

const PANEL_LOGO_URL = '/assets/aistudio/Chibi_Indonesian_Traditional_Couple_ae984812.png';
import type { FairFormativeQuestion } from '../lib/formativeQuestionBank';
import {
  buildSummativeExamQuestions,
  compressImageFileToDataUrl,
  INSPIRATION_CATEGORY_META,
  TASK_CATEGORY_LABELS,
  TASK_RUBRIC_PRESETS,
  type InspirationCategory,
  type InspirationComment,
  type InspirationPost,
  type StudentPortalSnapshot,
  type StudentTaskCategory,
  type StudentTaskSubmission,
  type SummativeExamSession,
  type SummativeExamSubmission,
} from '../data/studentPortal';
import {
  addInspirationComment,
  createInspirationPost,
  fetchExamSessionById,
  fetchStudentPortalByCode,
  getStudentExamSubmission,
  listActiveExamSessionsForClass,
  listInspirationComments,
  listInspirationPostsPage,
  listStudentTasksByAccessCode,
  submitStudentTask,
  submitSummativeExamAttempt,
  toggleLikeInspirationPost,
} from '../lib/studentPortalCloud';
import {
  PortalRobotGreetingStage,
  type GreetingTurn,
} from './PortalRobotGreetingStage';

export interface StudentPortalViewProps {
  initialSnapshot: StudentPortalSnapshot;
  initialExamId?: string | null;
  onExit: () => void;
}

type StudentTab = 'capaian' | 'ujian' | 'tugas' | 'inspirasi';

function formatShortDate(iso: string): string {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
    return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
  } catch {
    return iso.slice(0, 10);
  }
}

function formatTimer(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

function getStatusBadgeStyle(status: string): string {
  switch (status) {
    case 'hadir':
      return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40';
    case 'izin':
      return 'bg-sky-500/20 text-sky-300 border-sky-500/40';
    case 'sakit':
      return 'bg-amber-500/20 text-amber-300 border-amber-500/40';
    case 'alpha':
      return 'bg-rose-500/20 text-rose-300 border-rose-500/40';
    default:
      return 'bg-slate-800 text-slate-400 border-slate-700';
  }
}

export const StudentPortalView: React.FC<StudentPortalViewProps> = ({
  initialSnapshot,
  initialExamId,
  onExit,
}) => {
  const { isDay, toggleThemeMode } = useAppThemeMode();
  const [snapshot, setSnapshot] = useState<StudentPortalSnapshot>(initialSnapshot);
  const [activeTab, setActiveTab] = useState<StudentTab>(initialExamId ? 'ujian' : 'capaian');
  const [isRefreshingSnap, setIsRefreshingSnap] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const studentFirstName = useMemo(() => {
    const cleaned = snapshot.studentName.trim();
    return cleaned.split(/\s+/)[0] || cleaned || 'Sobat Pancasila';
  }, [snapshot.studentName]);

  const studentGreetingTurns = useMemo<GreetingTurn[]>(
    () => [
      { speaker: 'joe', text: `Halo ${studentFirstName}! Selamat datang.` },
      { speaker: 'jora', text: `Hai ${studentFirstName}! Semangat belajar ya!` },
    ],
    [studentFirstName]
  );

  const studentSingleClickTurns = useMemo(
    () => ({
      joe: `Halo ${studentFirstName}, aku Joe!`,
      jora: `Hai ${studentFirstName}, aku Jora!`,
    }),
    [studentFirstName]
  );

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg((prev) => (prev === msg ? null : prev)), 3200);
  }, []);

  const handleRefreshSnapshot = async () => {
    setIsRefreshingSnap(true);
    try {
      const fresh = await fetchStudentPortalByCode(snapshot.accessCode);
      if (fresh) {
        setSnapshot(fresh);
        showToast('Data capaian terbaru berhasil dimuat!');
      }
    } finally {
      setIsRefreshingSnap(false);
    }
  };

  // ==================== TAB 2: UJIAN SUMATIF STATE ====================
  const [activeExams, setActiveExams] = useState<SummativeExamSession[]>([]);
  const [examSubmissionsMap, setExamSubmissionsMap] = useState<
    Record<string, SummativeExamSubmission>
  >({});
  const [examCodeInput, setExamCodeInput] = useState(initialExamId || '');
  const [isLoadingExams, setIsLoadingExams] = useState(false);

  // Active exam runner
  const [runningExam, setRunningExam] = useState<SummativeExamSession | null>(null);
  const [examQuestions, setExamQuestions] = useState<FairFormativeQuestion[]>([]);
  const [examAnswers, setExamAnswers] = useState<Record<number, number>>({});
  const [examCursor, setExamCursor] = useState(0);
  const [examSecondsLeft, setExamSecondsLeft] = useState(0);
  const [examStartedAtMs, setExamStartedAtMs] = useState<number>(0);
  const [confirmSubmitExam, setConfirmSubmitExam] = useState(false);
  const [isSubmittingExam, setIsSubmittingExam] = useState(false);
  const [examResult, setExamResult] = useState<SummativeExamSubmission | null>(null);
  const autoSubmittedRef = useRef(false);

  const loadExamsForStudent = useCallback(async () => {
    setIsLoadingExams(true);
    try {
      const list = await listActiveExamSessionsForClass(snapshot.classId);
      const merged = [...list];
      if (initialExamId) {
        const direct = await fetchExamSessionById(initialExamId);
        if (direct && !merged.some((e) => e.id === direct.id)) {
          merged.unshift(direct);
        }
      }
      setActiveExams(merged);

      // Check existing submissions for each listed exam
      const subs: Record<string, SummativeExamSubmission> = {};
      await Promise.all(
        merged.map(async (ex) => {
          const existing = await getStudentExamSubmission(ex.id, snapshot.accessCode);
          if (existing) subs[ex.id] = existing;
        })
      );
      setExamSubmissionsMap(subs);
    } finally {
      setIsLoadingExams(false);
    }
  }, [snapshot.classId, snapshot.accessCode, initialExamId]);

  useEffect(() => {
    if (activeTab === 'ujian') {
      void loadExamsForStudent();
    }
  }, [activeTab, loadExamsForStudent]);

  const handleFindExamByCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = examCodeInput.trim().toUpperCase();
    if (!cleaned) return;
    setIsLoadingExams(true);
    try {
      const found = await fetchExamSessionById(cleaned);
      if (!found) {
        showToast(`Kode ujian "${cleaned}" tidak ditemukan.`);
        return;
      }
      setActiveExams((prev) => [found, ...prev.filter((x) => x.id !== found.id)]);
      const existing = await getStudentExamSubmission(found.id, snapshot.accessCode);
      if (existing) {
        setExamSubmissionsMap((prev) => ({ ...prev, [found.id]: existing }));
      }
      showToast(`Ujian "${found.title}" ditemukan!`);
    } finally {
      setIsLoadingExams(false);
    }
  };

  const handleStartExam = (session: SummativeExamSession) => {
    if (!session.isActive) {
      showToast('Ujian ini sudah ditutup oleh guru.');
      return;
    }
    const questions = buildSummativeExamQuestions({
      chapterIds: session.chapterIds,
      questionCount: session.questionCount,
      studentSeed: `${session.id}_${snapshot.accessCode}`,
    });
    if (questions.length === 0) {
      showToast('Bank soal untuk bab ini belum tersedia.');
      return;
    }
    autoSubmittedRef.current = false;
    setRunningExam(session);
    setExamQuestions(questions);
    setExamAnswers({});
    setExamCursor(0);
    setExamSecondsLeft(session.durationMinutes * 60);
    setExamStartedAtMs(Date.now());
    setConfirmSubmitExam(false);
    setExamResult(null);
  };

  const finishAndSubmitExam = useCallback(async () => {
    if (!runningExam || isSubmittingExam) return;
    setIsSubmittingExam(true);
    try {
      let correctCount = 0;
      examQuestions.forEach((q, idx) => {
        if (examAnswers[idx] === q.correctIndex) correctCount += 1;
      });
      const total = Math.max(1, examQuestions.length);
      const scorePercent = Math.round((correctCount / total) * 100);
      const durationSeconds = Math.max(
        1,
        Math.round((Date.now() - (examStartedAtMs || Date.now())) / 1000)
      );

      const saved = await submitSummativeExamAttempt({
        sessionId: runningExam.id,
        teacherId: runningExam.teacherId || snapshot.teacherId,
        classId: snapshot.classId,
        className: snapshot.className,
        grade: snapshot.grade,
        semester: runningExam.semester,
        examType: runningExam.examType,
        chapterId: runningExam.chapterId,
        studentId: snapshot.studentId,
        studentName: snapshot.studentName,
        accessCode: snapshot.accessCode,
        correctCount,
        totalQuestions: total,
        scorePercent,
        durationSeconds,
      });

      setExamSubmissionsMap((prev) => ({ ...prev, [runningExam.id]: saved }));
      setExamResult(saved);
      setRunningExam(null);
      setConfirmSubmitExam(false);
      showToast(`Ujian selesai! Nilai kamu ${scorePercent} telah dikirim ke Pak Guru Asari.`);
    } finally {
      setIsSubmittingExam(false);
    }
  }, [runningExam, isSubmittingExam, examQuestions, examAnswers, examStartedAtMs, snapshot, showToast]);

  // Countdown tick while exam is running
  useEffect(() => {
    if (!runningExam) return;
    const id = window.setInterval(() => {
      setExamSecondsLeft((prev) => {
        if (prev <= 1) {
          if (!autoSubmittedRef.current) {
            autoSubmittedRef.current = true;
            void finishAndSubmitExam();
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [runningExam, finishAndSubmitExam]);

  // ==================== TAB 3: UPLOAD TUGAS STATE ====================
  const gradeChapters = useMemo(
    () =>
      CURRICULUM_CHAPTERS.filter((c) => c.grade === snapshot.grade).sort(
        (a, b) => a.chapterNumber - b.chapterNumber
      ),
    [snapshot.grade]
  );

  const [myTasks, setMyTasks] = useState<StudentTaskSubmission[]>([]);
  const [isLoadingTasks, setIsLoadingTasks] = useState(false);
  const [taskCategory, setTaskCategory] = useState<StudentTaskCategory>('proyek');
  const [taskChapterId, setTaskChapterId] = useState<string>(() => gradeChapters[0]?.id || '');
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDesc, setTaskDesc] = useState('');
  const [taskLink, setTaskLink] = useState('');
  const [taskImageDataUrl, setTaskImageDataUrl] = useState('');
  const [isCompressingTaskImg, setIsCompressingTaskImg] = useState(false);
  const [isSubmittingTask, setIsSubmittingTask] = useState(false);

  const loadMyTasks = useCallback(async () => {
    setIsLoadingTasks(true);
    try {
      const list = await listStudentTasksByAccessCode(snapshot.accessCode);
      setMyTasks(list);
    } finally {
      setIsLoadingTasks(false);
    }
  }, [snapshot.accessCode]);

  useEffect(() => {
    if (activeTab === 'tugas') {
      void loadMyTasks();
    }
  }, [activeTab, loadMyTasks]);

  const handlePickTaskPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsCompressingTaskImg(true);
    try {
      const dataUrl = await compressImageFileToDataUrl(file, 760, 72_000);
      setTaskImageDataUrl(dataUrl);
      const kb = Math.round((dataUrl.length * 0.75) / 1024);
      showToast(`Foto otomatis dikompresi ringan (${kb} KB) agar hemat kuota!`);
    } catch {
      showToast('Gagal memproses foto. Pilih gambar JPG/PNG yang valid.');
    } finally {
      setIsCompressingTaskImg(false);
      e.target.value = '';
    }
  };

  const handleSubmitTaskForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) {
      showToast('Tuliskan judul tugas/karya terlebih dahulu.');
      return;
    }
    if (!taskImageDataUrl && !taskLink.trim() && !taskDesc.trim()) {
      showToast('Tambahkan foto karya, link Drive/YouTube, atau deskripsi tugas.');
      return;
    }
    const chosenChapter =
      gradeChapters.find((c) => c.id === taskChapterId) ?? gradeChapters[0];
    if (!chosenChapter) return;

    setIsSubmittingTask(true);
    try {
      const created = await submitStudentTask({
        teacherId: snapshot.teacherId,
        classId: snapshot.classId,
        className: snapshot.className,
        grade: snapshot.grade,
        semester: snapshot.activeSemester === 'Genap' ? 2 : 1,
        studentId: snapshot.studentId,
        studentName: snapshot.studentName,
        accessCode: snapshot.accessCode,
        category: taskCategory,
        chapterId: chosenChapter.id,
        chapterNumber: chosenChapter.chapterNumber,
        chapterTitle: chosenChapter.title,
        title: taskTitle.trim(),
        description: taskDesc.trim(),
        imageDataUrl: taskImageDataUrl,
        externalLink: taskLink.trim(),
      });
      setMyTasks((prev) => [created, ...prev]);
      setTaskTitle('');
      setTaskDesc('');
      setTaskLink('');
      setTaskImageDataUrl('');
      showToast('Tugas berhasil diunggah! Menunggu penilaian Rubrik Pak Guru Asari.');
    } finally {
      setIsSubmittingTask(false);
    }
  };

  // ==================== TAB 4: DASHBOARD INSPIRASI STATE ====================
  const [posts, setPosts] = useState<InspirationPost[]>([]);
  const [lastPostCursor, setLastPostCursor] = useState<QueryDocumentSnapshot | null>(null);
  const [hasMorePosts, setHasMorePosts] = useState(false);
  const [isLoadingPosts, setIsLoadingPosts] = useState(false);
  const [filterCategory, setFilterCategory] = useState<InspirationCategory | 'all'>('all');

  // New Post Composer
  const [showComposer, setShowComposer] = useState(false);
  const [postCat, setPostCat] = useState<InspirationCategory>('karya_proyek');
  const [postTitle, setPostTitle] = useState('');
  const [postContent, setPostContent] = useState('');
  const [postImage, setPostImage] = useState('');
  const [isCompressingPostImg, setIsCompressingPostImg] = useState(false);
  const [isPublishingPost, setIsPublishingPost] = useState(false);

  // Comments drawer per post
  const [openCommentsPostId, setOpenCommentsPostId] = useState<string | null>(null);
  const [commentsByPost, setCommentsByPost] = useState<Record<string, InspirationComment[]>>({});
  const [loadingCommentsId, setLoadingCommentsId] = useState<string | null>(null);
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [sendingCommentId, setSendingCommentId] = useState<string | null>(null);

  const loadInitialPosts = useCallback(async () => {
    setIsLoadingPosts(true);
    try {
      const res = await listInspirationPostsPage(12, null);
      setPosts(res.posts);
      setLastPostCursor(res.lastDoc);
      setHasMorePosts(res.hasMore);
    } finally {
      setIsLoadingPosts(false);
    }
  }, []);

  const loadMorePosts = async () => {
    if (!hasMorePosts || isLoadingPosts || !lastPostCursor) return;
    setIsLoadingPosts(true);
    try {
      const res = await listInspirationPostsPage(12, lastPostCursor);
      setPosts((prev) => {
        const seen = new Set(prev.map((p) => p.id));
        return [...prev, ...res.posts.filter((p) => !seen.has(p.id))];
      });
      setLastPostCursor(res.lastDoc);
      setHasMorePosts(res.hasMore);
    } finally {
      setIsLoadingPosts(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'inspirasi' && posts.length === 0) {
      void loadInitialPosts();
    }
  }, [activeTab, posts.length, loadInitialPosts]);

  const handlePickPostPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsCompressingPostImg(true);
    try {
      const dataUrl = await compressImageFileToDataUrl(file, 740, 70_000);
      setPostImage(dataUrl);
    } catch {
      showToast('Gagal memproses foto inspirasi.');
    } finally {
      setIsCompressingPostImg(false);
      e.target.value = '';
    }
  };

  const handlePublishPost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!postTitle.trim() || !postContent.trim()) {
      showToast('Lengkapi judul dan cerita inspirasimu terlebih dahulu.');
      return;
    }
    setIsPublishingPost(true);
    try {
      const created = await createInspirationPost({
        authorCode: snapshot.accessCode,
        authorName: snapshot.studentName,
        authorRole: 'murid',
        className: snapshot.className,
        grade: snapshot.grade,
        category: postCat,
        title: postTitle.trim(),
        content: postContent.trim(),
        imageDataUrl: postImage,
      });
      setPosts((prev) => [created, ...prev]);
      setPostTitle('');
      setPostContent('');
      setPostImage('');
      setShowComposer(false);
      showToast('Inspirasi belajarmu berhasil dibagikan ke teman-teman!');
    } finally {
      setIsPublishingPost(false);
    }
  };

  const handleToggleLike = async (post: InspirationPost) => {
    const updated = await toggleLikeInspirationPost(post, snapshot.accessCode);
    setPosts((prev) => prev.map((p) => (p.id === post.id ? updated : p)));
  };

  const handleToggleComments = async (postId: string) => {
    if (openCommentsPostId === postId) {
      setOpenCommentsPostId(null);
      return;
    }
    setOpenCommentsPostId(postId);
    if (!commentsByPost[postId]) {
      setLoadingCommentsId(postId);
      try {
        const list = await listInspirationComments(postId);
        setCommentsByPost((prev) => ({ ...prev, [postId]: list }));
      } finally {
        setLoadingCommentsId(null);
      }
    }
  };

  const handleSendComment = async (postId: string) => {
    const text = (commentDrafts[postId] || '').trim();
    if (!text) return;
    setSendingCommentId(postId);
    try {
      const created = await addInspirationComment({
        postId,
        authorCode: snapshot.accessCode,
        authorName: snapshot.studentName,
        authorRole: 'murid',
        className: snapshot.className,
        text,
      });
      setCommentsByPost((prev) => ({
        ...prev,
        [postId]: [...(prev[postId] ?? []), created],
      }));
      setPosts((prev) =>
        prev.map((p) => (p.id === postId ? { ...p, commentCount: p.commentCount + 1 } : p))
      );
      setCommentDrafts((prev) => ({ ...prev, [postId]: '' }));
    } finally {
      setSendingCommentId(null);
    }
  };

  const visiblePosts = useMemo(
    () =>
      filterCategory === 'all' ? posts : posts.filter((p) => p.category === filterCategory),
    [posts, filterCategory]
  );

  // ==================== FULL-SCREEN EXAM RUNNER MODE ====================
  if (runningExam) {
    const currentQ = examQuestions[examCursor];
    const answeredCount = Object.keys(examAnswers).length;
    const isTimeLow = examSecondsLeft <= 120;

    return (
      <div className="min-h-screen bg-slate-950 text-white flex flex-col">
        {/* Sticky Exam Header */}
        <header className="sticky top-0 z-20 bg-slate-900/95 backdrop-blur-md border-b border-slate-800 px-4 py-3">
          <div className="max-w-3xl mx-auto flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[11px] font-bold uppercase tracking-wider text-sky-400">
                {runningExam.examType === 'sas' ? 'Sumatif Akhir Semester (SAS)' : 'Sumatif Lingkup Materi (SLM)'} · Kelas {snapshot.className}
              </div>
              <h1 className="text-sm sm:text-base font-extrabold text-white truncate">
                {runningExam.title}
              </h1>
            </div>
            <div
              className={`px-3 py-1.5 rounded-xl border font-mono text-sm font-black flex items-center gap-1.5 shrink-0 ${
                isTimeLow
                  ? 'bg-rose-500/20 border-rose-500/60 text-rose-300 animate-pulse'
                  : 'bg-slate-950 border-sky-500/40 text-sky-300'
              }`}
            >
              <Clock className="w-4 h-4" />
              <span>{formatTimer(examSecondsLeft)}</span>
            </div>
          </div>
        </header>

        {/* Anti-Cheat Reminder */}
        {runningExam.antiCheatNote && (
          <div className="bg-amber-950/50 border-b border-amber-500/30 px-4 py-2">
            <div className="max-w-3xl mx-auto flex items-center gap-2 text-xs text-amber-200">
              <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
              <span>{runningExam.antiCheatNote}</span>
            </div>
          </div>
        )}

        {/* Question Body */}
        <main className="flex-1 max-w-3xl w-full mx-auto px-4 py-5 space-y-5">
          {/* Progress & Number Strip */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>
                Soal <strong className="text-white">{examCursor + 1}</strong> dari{' '}
                {examQuestions.length}
              </span>
              <span>
                Terjawab:{' '}
                <strong className="text-emerald-400">
                  {answeredCount}/{examQuestions.length}
                </strong>
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {examQuestions.map((_, i) => {
                const answered = examAnswers[i] !== undefined;
                const isCurrent = i === examCursor;
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setExamCursor(i)}
                    className={`w-8 h-8 rounded-lg text-xs font-bold border transition-all cursor-pointer ${
                      isCurrent
                        ? 'bg-sky-600 border-sky-300 text-white scale-105'
                        : answered
                        ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                        : 'bg-slate-900 border-slate-700 text-slate-400 hover:border-slate-500'
                    }`}
                  >
                    {i + 1}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Current Question Card */}
          {currentQ && (
            <div className="rounded-2xl bg-slate-900 border border-slate-800 p-5 sm:p-6 space-y-5 shadow-xl">
              <div className="space-y-2">
                <span className="inline-block px-2.5 py-0.5 rounded-md bg-sky-500/15 border border-sky-500/30 text-[11px] font-bold text-sky-300">
                  {currentQ.indicatorTag}
                </span>
                <p className="text-base sm:text-lg font-bold text-white leading-relaxed">
                  {currentQ.question}
                </p>
              </div>

              <div className="space-y-2.5">
                {currentQ.options.map((optText, optIdx) => {
                  const chosen = examAnswers[examCursor] === optIdx;
                  const letter = ['A', 'B', 'C', 'D'][optIdx] || String(optIdx + 1);
                  return (
                    <button
                      key={optIdx}
                      type="button"
                      onClick={() =>
                        setExamAnswers((prev) => ({ ...prev, [examCursor]: optIdx }))
                      }
                      className={`w-full text-left p-3.5 sm:p-4 rounded-xl border transition-all flex items-start gap-3 cursor-pointer ${
                        chosen
                          ? 'bg-sky-600/25 border-sky-400 text-white shadow-md'
                          : 'bg-slate-950/70 border-slate-800 text-slate-200 hover:border-slate-600'
                      }`}
                    >
                      <span
                        className={`w-7 h-7 rounded-lg text-xs font-extrabold flex items-center justify-center shrink-0 ${
                          chosen
                            ? 'bg-sky-500 text-white'
                            : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        {letter}
                      </span>
                      <span className="text-sm sm:text-base leading-snug pt-0.5">{optText}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Bottom Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2">
            <button
              type="button"
              disabled={examCursor === 0}
              onClick={() => setExamCursor((c) => Math.max(0, c - 1))}
              className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-xs sm:text-sm font-bold text-slate-200 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Sebelumnya</span>
            </button>

            {examCursor < examQuestions.length - 1 ? (
              <button
                type="button"
                onClick={() =>
                  setExamCursor((c) => Math.min(examQuestions.length - 1, c + 1))
                }
                className="inline-flex items-center gap-1.5 px-4 sm:px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-xs sm:text-sm font-bold text-white cursor-pointer"
              >
                <span>Soal Berikutnya</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmSubmitExam(true)}
                className="inline-flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs sm:text-sm font-extrabold text-white cursor-pointer shadow-lg"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Kumpulkan Jawaban</span>
              </button>
            )}
          </div>
        </main>

        {/* Confirm Submit Modal */}
        {confirmSubmitExam && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-sm p-4">
            <div className="w-full max-w-md rounded-2xl bg-slate-900 border border-slate-700 p-6 space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-white">Kumpulkan Ujian Sekarang?</h3>
                  <p className="text-xs text-slate-400">
                    Terjawab {answeredCount} dari {examQuestions.length} soal.
                  </p>
                </div>
              </div>
              {answeredCount < examQuestions.length && (
                <div className="rounded-xl bg-amber-950/60 border border-amber-500/40 p-3 text-xs text-amber-200 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <span>
                    Masih ada {examQuestions.length - answeredCount} soal yang belum dijawab. Yakin
                    ingin langsung mengumpulkan?
                  </span>
                </div>
              )}
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={isSubmittingExam}
                  onClick={() => setConfirmSubmitExam(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 cursor-pointer"
                >
                  Periksa Lagi
                </button>
                <button
                  type="button"
                  disabled={isSubmittingExam}
                  onClick={() => void finishAndSubmitExam()}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-extrabold text-white cursor-pointer"
                >
                  {isSubmittingExam && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Ya, Kirim Nilai</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ==================== MAIN STUDENT PORTAL SHELL ====================
  return (
    <div
      className={`min-h-dvh w-full overflow-x-hidden flex flex-col pb-24 sm:pb-10 transition-colors duration-300 ${
        isDay ? 'bg-slate-50 text-slate-900' : 'bg-slate-950 text-white'
      }`}
    >
      {/* Toast Notification */}
      {toastMsg && (
        <div
          className={`fixed top-4 right-3 left-3 sm:left-auto sm:right-4 z-50 sm:max-w-sm rounded-xl border px-4 py-3 text-xs sm:text-sm font-semibold shadow-2xl backdrop-blur-md ${
            isDay
              ? 'bg-white/95 border-sky-400 text-slate-900'
              : 'bg-slate-900/95 border-sky-400/50 text-white'
          }`}
        >
          {toastMsg}
        </div>
      )}

      {/* Top Student Profile Header */}
      <header
        className={`sticky top-0 z-30 backdrop-blur-md border-b ${
          isDay
            ? 'bg-white/95 border-slate-200'
            : 'bg-slate-950/92 border-slate-800/90'
        }`}
      >
        <div className="max-w-5xl mx-auto px-3 sm:px-4 py-2.5 sm:py-3 flex items-center justify-between gap-2.5 sm:gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl overflow-hidden border border-amber-400/60 bg-white p-0.5 shrink-0">
              <img
                src={PANEL_LOGO_URL}
                alt="JOE & JORA"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className={`text-sm sm:text-base font-extrabold truncate ${isDay ? 'text-slate-900' : 'text-white'}`}>
                  {snapshot.studentName}
                </h1>
                <span
                  className={`px-2 py-0.5 rounded-md border text-[10px] font-extrabold shrink-0 ${
                    isDay
                      ? 'bg-sky-50 border-sky-300 text-sky-700'
                      : 'bg-sky-600/25 border-sky-400/40 text-sky-300'
                  }`}
                >
                  KLS {snapshot.className}
                </span>
              </div>
              <div className={`text-[11px] truncate ${isDay ? 'text-slate-500' : 'text-slate-400'}`}>
                JOE &amp; JORA · TA {snapshot.academicYear} ({snapshot.activeSemester}) ·{' '}
                <span className={`font-mono ${isDay ? 'text-amber-700 font-semibold' : 'text-amber-300/90'}`}>
                  {snapshot.accessCode}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleThemeMode}
              title={isDay ? 'Ganti ke Mode Malam' : 'Ganti ke Mode Siang'}
              aria-label={isDay ? 'Ganti ke Mode Malam' : 'Ganti ke Mode Siang'}
              className={`p-2 rounded-xl border cursor-pointer transition-colors ${
                isDay
                  ? 'bg-amber-50 hover:bg-amber-100 border-amber-300 text-amber-700'
                  : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-amber-300'
              }`}
            >
              {isDay ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              disabled={isRefreshingSnap}
              onClick={() => void handleRefreshSnapshot()}
              title="Muat Ulang Capaian Terbaru"
              className={`p-2 rounded-xl border cursor-pointer ${
                isDay
                  ? 'bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-600'
                  : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-300 hover:text-white'
              }`}
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshingSnap ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onExit}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer ${
                isDay
                  ? 'bg-slate-100 hover:bg-rose-50 border-slate-200 hover:border-rose-300 text-slate-700 hover:text-rose-700'
                  : 'bg-slate-900 hover:bg-rose-950/70 border-slate-700 hover:border-rose-500/40 text-slate-200 hover:text-rose-200'
              }`}
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Keluar</span>
            </button>
          </div>
        </div>

        {/* Desktop Tab Bar */}
        <div className="hidden sm:block border-t border-slate-800/70 bg-slate-900/50">
          <div className="max-w-5xl mx-auto px-4 flex items-center gap-2 py-2 overflow-x-auto">
            {(
              [
                { id: 'capaian', label: 'Capaian Saya', icon: Award },
                { id: 'ujian', label: 'Ujian Sumatif QR', icon: BookOpenCheck },
                { id: 'tugas', label: 'Upload Tugas', icon: Upload },
                { id: 'inspirasi', label: 'Dashboard Inspirasi', icon: Sparkles },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer shrink-0 ${
                    active
                      ? 'bg-sky-600 text-white shadow-md'
                      : 'text-slate-300 hover:bg-slate-800/80'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-3 sm:px-4 py-4 sm:py-5 space-y-4 sm:space-y-5">
        {/* Live 3D JOE & JORA Personal Greeting Stage */}
        <PortalRobotGreetingStage
          turns={studentGreetingTurns}
          singleClickTurns={studentSingleClickTurns}
          stageHeightClass="h-44 sm:h-56"
          autoGreetOnMount={true}
          collapsible={true}
        />

        {/* ==================== TAB 1: CAPAIAN SAYA ==================== */}
        {activeTab === 'capaian' && (
          <div className="space-y-4 sm:space-y-5">
            {/* Auto & Custom Teacher Note */}
            <div className="rounded-2xl bg-gradient-to-br from-blue-950/80 via-slate-900 to-indigo-950/70 border border-sky-400/40 p-3.5 sm:p-5 space-y-2.5 shadow-lg">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-amber-300 min-w-0">
                  <Sparkles className="w-4 h-4 shrink-0" />
                  <span className="break-words">Catatan {snapshot.teacherName} &amp; Evaluasi Otomatis</span>
                </div>
                <span className="text-[10px] text-slate-400 shrink-0">
                  Update {formatShortDate(snapshot.updatedAt)}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-100 leading-relaxed break-words">
                {snapshot.autoTeacherNote}
              </p>
              {snapshot.customTeacherNote && (
                <div className="rounded-xl bg-emerald-950/50 border border-emerald-500/35 px-3.5 py-2.5 text-xs sm:text-sm text-emerald-100 leading-relaxed break-words">
                  <strong className="text-emerald-300">Pesan Khusus Guru: </strong>
                  {snapshot.customTeacherNote}
                </div>
              )}
            </div>

            {/* 4 KPI Summary Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
              <div className="rounded-2xl bg-slate-900 border border-slate-800 p-3 sm:p-4 min-w-0">
                <div className="text-[11px] font-bold text-slate-400">Kehadiran</div>
                <div className="text-xl sm:text-2xl font-black text-emerald-400 mt-1">
                  {snapshot.attendance.totalDays > 0
                    ? `${snapshot.attendance.attendancePercent}%`
                    : '-'}
                </div>
                <div className="text-[11px] text-slate-400 mt-1 leading-snug break-words">
                  Hadir {snapshot.attendance.hadir} · I {snapshot.attendance.izin} · S{' '}
                  {snapshot.attendance.sakit} · A {snapshot.attendance.alpha}
                </div>
              </div>

              <div className="rounded-2xl bg-slate-900 border border-slate-800 p-3 sm:p-4 min-w-0">
                <div className="text-[11px] font-bold text-slate-400">Keaktifan &amp; Poin</div>
                <div className="text-xl sm:text-2xl font-black text-amber-400 mt-1">
                  {snapshot.activity.totalPoints}{' '}
                  <span className="text-xs font-bold text-slate-400">Poin</span>
                </div>
                <div className="text-[11px] text-slate-400 mt-1 leading-snug">
                  {snapshot.activity.badgeLabels.length} Lencana Pancasila
                </div>
              </div>

              <div className="rounded-2xl bg-slate-900 border border-slate-800 p-3 sm:p-4 min-w-0">
                <div className="text-[11px] font-bold text-slate-400">Formatif (KKTP)</div>
                <div className="text-xl sm:text-2xl font-black text-sky-400 mt-1">
                  {snapshot.formative.totalRecords > 0
                    ? `${snapshot.formative.avgScore}%`
                    : '-'}
                </div>
                <div className="text-[11px] text-slate-400 mt-1 leading-snug">
                  {snapshot.formative.tuntasCount} Tuntas / {snapshot.formative.totalRecords} Sesi
                </div>
              </div>

              <div className="rounded-2xl bg-slate-900 border border-slate-800 p-3 sm:p-4 min-w-0">
                <div className="text-[11px] font-bold text-slate-400">
                  Sumatif Sem. {snapshot.summative.semester}
                </div>
                <div className="text-xl sm:text-2xl font-black text-fuchsia-300 mt-1 flex flex-wrap items-baseline gap-1">
                  <span>{snapshot.summative.finalScore !== null ? snapshot.summative.finalScore : '-'}</span>
                  {snapshot.summative.finalScore !== null && (
                    <span className="text-xs font-extrabold text-amber-300">
                      ({snapshot.summative.predicate})
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-slate-400 mt-1 leading-snug">
                  {snapshot.summative.finalScore !== null
                    ? snapshot.summative.isTuntas
                      ? 'Status: Tuntas KKTP'
                      : 'Status: Perlu Penguatan'
                    : 'Belum ada nilai sumatif'}
                </div>
              </div>
            </div>

            {/* Detailed Grid: Attendance + Activity */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5 sm:gap-4">
              {/* Attendance History */}
              <div className="rounded-2xl bg-slate-900 border border-slate-800 p-3.5 sm:p-5 space-y-3 min-w-0">
                <div className="flex items-center gap-2 text-sm font-extrabold text-white">
                  <CalendarCheck2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Riwayat Kehadiran Terbaru</span>
                </div>
                {snapshot.attendance.recentDates.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {snapshot.attendance.recentDates.map((d, idx) => (
                      <div
                        key={`${d.date}_${idx}`}
                        className={`px-2.5 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 ${getStatusBadgeStyle(
                          d.status
                        )}`}
                      >
                        <span>{d.date}</span>
                        <span className="uppercase text-[10px]">· {d.status}</span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400">Belum ada catatan kehadiran yang disinkronkan.</p>
                )}
              </div>

              {/* Activity & Character Badges */}
              <div className="rounded-2xl bg-slate-900 border border-slate-800 p-3.5 sm:p-5 space-y-3 min-w-0">
                <div className="flex items-center gap-2 text-sm font-extrabold text-white">
                  <Star className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>Keaktifan &amp; Lencana Karakter Pancasila</span>
                </div>
                {snapshot.activity.badgeLabels.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {snapshot.activity.badgeLabels.map((b) => (
                      <span
                        key={b}
                        className="px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-500/35 text-[11px] font-bold text-amber-300"
                      >
                        ★ {b}
                      </span>
                    ))}
                  </div>
                )}
                {snapshot.activity.recentEvents.length > 0 ? (
                  <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                    {snapshot.activity.recentEvents.map((ev, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl bg-slate-950/70 border border-slate-800 px-3 py-2 flex items-start justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="font-bold text-slate-100 leading-snug break-words">
                            {ev.reason}
                          </div>
                          <div className="text-[10px] text-slate-400 mt-0.5 break-words">
                            {ev.dateKey} · {ev.badgeLabel} · oleh {ev.awardedBy.toUpperCase()}
                          </div>
                        </div>
                        <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 font-extrabold shrink-0">
                          +{ev.points}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400">
                    Aktif bertanya, berpendapat, dan menjawab kuis di kelas agar mendapat poin dari
                    JOE &amp; JORA!
                  </p>
                )}
              </div>
            </div>

            {/* Summative Breakdown */}
            <div className="rounded-2xl bg-slate-900 border border-slate-800 p-3.5 sm:p-5 space-y-3.5 sm:space-y-4 min-w-0">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-extrabold text-white min-w-0">
                  <Award className="w-4 h-4 text-fuchsia-400 shrink-0" />
                  <span className="break-words">
                    Capaian Sumatif &amp; Perkiraan Nilai Rapor (Semester {snapshot.summative.semester})
                  </span>
                </div>
                {snapshot.summative.finalScore !== null && (
                  <span
                    className={`px-3 py-1 rounded-xl text-xs font-extrabold border shrink-0 ${
                      snapshot.summative.isTuntas
                        ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                        : 'bg-amber-500/20 border-amber-500/40 text-amber-300'
                    }`}
                  >
                    Nilai Akhir: {snapshot.summative.finalScore} · Predikat {snapshot.summative.predicate}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="rounded-xl bg-slate-950/75 border border-slate-800 p-3 min-w-0">
                  <div className="text-[11px] text-slate-400 leading-snug">Rata-rata SLM Bab</div>
                  <div className="text-lg font-black text-sky-300 mt-0.5">
                    {snapshot.summative.slmAvg ?? '-'}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-950/75 border border-slate-800 p-3 min-w-0">
                  <div className="text-[11px] text-slate-400 leading-snug">Proyek Besar</div>
                  <div className="text-lg font-black text-emerald-300 mt-0.5">
                    {snapshot.summative.projectScore ?? '-'}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-950/75 border border-slate-800 p-3 min-w-0">
                  <div className="text-[11px] text-slate-400 leading-snug">Portofolio / Unjuk Kerja</div>
                  <div className="text-lg font-black text-amber-300 mt-0.5">
                    {snapshot.summative.portfolioScore ?? '-'} /{' '}
                    {snapshot.summative.performanceScore ?? '-'}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-950/75 border border-slate-800 p-3 min-w-0">
                  <div className="text-[11px] text-slate-400 leading-snug">Sumatif Akhir (SAS)</div>
                  <div className="text-lg font-black text-fuchsia-300 mt-0.5">
                    {snapshot.summative.sasScore ?? '-'}
                  </div>
                </div>
              </div>

              {snapshot.summative.chapterScores.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-xs font-bold text-slate-400">Rincian Nilai Per Bab (SLM):</div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {snapshot.summative.chapterScores.map((ch) => (
                      <div
                        key={ch.chapterId}
                        className="rounded-xl bg-slate-950/70 border border-slate-800 px-3 py-2.5 flex items-center justify-between gap-2.5 text-xs min-w-0"
                      >
                        <span className="text-slate-200 leading-snug break-words min-w-0">
                          Bab {ch.chapterNumber}: {ch.title}
                        </span>
                        <span className="font-mono font-extrabold text-sky-300 shrink-0">
                          {ch.score !== null ? ch.score : '-'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {snapshot.summative.raporDescription && (
                <div className="rounded-xl bg-slate-950/75 border border-slate-800 p-3 text-xs text-slate-300 leading-relaxed break-words">
                  <strong className="text-slate-100">Deskripsi Capaian: </strong>
                  {snapshot.summative.raporDescription}
                </div>
              )}
            </div>

            {/* Formative Records */}
            <div className="rounded-2xl bg-slate-900 border border-slate-800 p-3.5 sm:p-5 space-y-3 min-w-0">
              <div className="flex items-center gap-2 text-sm font-extrabold text-white">
                <BookOpenCheck className="w-4 h-4 text-sky-400 shrink-0" />
                <span>Riwayat Capaian Formatif (KKTP)</span>
              </div>
              {snapshot.formative.recentRecords.length > 0 ? (
                <div className="space-y-2.5">
                  {snapshot.formative.recentRecords.map((rec, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl bg-slate-950/70 border border-slate-800 p-3 sm:p-3.5 space-y-1.5 min-w-0"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-xs sm:text-sm font-bold text-white break-words">
                          Bab {rec.chapterNumber}: {rec.chapterTitle}
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[11px] text-slate-400">{rec.dateKey}</span>
                          <span
                            className={`px-2 py-0.5 rounded-md text-xs font-extrabold ${
                              rec.isTuntas
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : 'bg-amber-500/20 text-amber-300'
                            }`}
                          >
                            {rec.scorePercent}% · {rec.isTuntas ? 'Tuntas' : 'Perlu Bimbingan'}
                          </span>
                        </div>
                      </div>
                      {rec.recommendedAction && (
                        <p className="text-xs text-slate-400 leading-relaxed break-words">
                          Saran belajar: {rec.recommendedAction}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-400">
                  Belum ada evaluasi formatif yang tercatat untuk semester ini.
                </p>
              )}
            </div>
          </div>
        )}

        {/* ==================== TAB 2: UJIAN SUMATIF QR (SLM & SAS) ==================== */}
        {activeTab === 'ujian' && (
          <div className="space-y-5">
            {/* Just Completed Result Banner */}
            {examResult && (
              <div className="rounded-2xl bg-gradient-to-r from-emerald-950/90 to-sky-950/90 border-2 border-emerald-400/50 p-5 space-y-2 shadow-xl">
                <div className="flex items-center gap-2 text-emerald-300 font-extrabold text-sm">
                  <CheckCircle2 className="w-5 h-5" />
                  <span>Ujian Sumatif Selesai &amp; Terkirim Otomatis!</span>
                </div>
                <div className="flex flex-wrap items-baseline gap-4">
                  <div className="text-4xl font-black text-white">{examResult.scorePercent}</div>
                  <div className="text-xs sm:text-sm text-slate-200">
                    Benar {examResult.correctCount} dari {examResult.totalQuestions} soal · Durasi{' '}
                    {formatTimer(examResult.durationSeconds)}
                  </div>
                </div>
                <p className="text-xs text-emerald-200/90">
                  Nilai kamu sudah terekam di server ujian dan akan masuk otomatis ke Buku Nilai
                  Sumatif {snapshot.teacherName}.
                </p>
              </div>
            )}

            {/* Join Exam by Code Box */}
            <form
              onSubmit={(e) => void handleFindExamByCode(e)}
              className="rounded-2xl bg-slate-900 border border-slate-800 p-4 sm:p-5 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm sm:text-base font-extrabold text-white">
                    Ujian Sumatif QR Code (SLM &amp; SAS)
                  </h2>
                  <p className="text-xs text-slate-400">
                    Scan QR dari layar proyektor guru atau masukkan Kode Sesi Ujian di bawah ini.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void loadExamsForStudent()}
                  className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                  title="Segarkan Daftar Ujian"
                >
                  <RefreshCw className={`w-4 h-4 ${isLoadingExams ? 'animate-spin' : ''}`} />
                </button>
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={examCodeInput}
                  onChange={(e) => setExamCodeInput(e.target.value.toUpperCase())}
                  placeholder="Masukkan Kode Ujian (mis. EXAM-7A-XXXX)"
                  className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 font-mono text-sm font-bold text-amber-300 placeholder:text-slate-500 placeholder:font-sans focus:outline-none focus:border-sky-400"
                />
                <button
                  type="submit"
                  disabled={isLoadingExams || !examCodeInput.trim()}
                  className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white text-xs sm:text-sm font-bold cursor-pointer shrink-0"
                >
                  Cari Ujian
                </button>
              </div>
            </form>

            {/* Active Exams List */}
            <div className="space-y-3">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Ujian Aktif untuk Kelas {snapshot.className}
              </div>

              {isLoadingExams && activeExams.length === 0 ? (
                <div className="rounded-2xl bg-slate-900 border border-slate-800 p-8 text-center text-slate-400 text-sm flex items-center justify-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Memeriksa ujian aktif...</span>
                </div>
              ) : activeExams.length === 0 ? (
                <div className="rounded-2xl bg-slate-900 border border-slate-800 p-8 text-center space-y-2">
                  <BookOpenCheck className="w-8 h-8 text-slate-600 mx-auto" />
                  <div className="text-sm font-bold text-slate-300">
                    Belum ada Ujian Sumatif aktif saat ini
                  </div>
                  <p className="text-xs text-slate-500">
                    Jika {snapshot.teacherName} membuka Ujian SLM atau SAS, daftar ujian akan muncul
                    otomatis di sini.
                  </p>
                </div>
              ) : (
                activeExams.map((ex) => {
                  const done = examSubmissionsMap[ex.id];
                  return (
                    <div
                      key={ex.id}
                      className="rounded-2xl bg-slate-900 border border-slate-800 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase ${
                              ex.examType === 'sas'
                                ? 'bg-fuchsia-500/20 text-fuchsia-300 border border-fuchsia-500/40'
                                : 'bg-sky-500/20 text-sky-300 border border-sky-500/40'
                            }`}
                          >
                            {ex.examType === 'sas' ? 'SAS Semester' : 'SLM Bab'}
                          </span>
                          <span className="font-mono text-xs font-bold text-amber-300">
                            {ex.id}
                          </span>
                        </div>
                        <h3 className="text-base font-extrabold text-white">{ex.title}</h3>
                        <div className="text-xs text-slate-400">
                          {ex.questionCount} Soal Acak · Durasi {ex.durationMinutes} Menit
                        </div>
                      </div>

                      {done ? (
                        <div className="rounded-xl bg-emerald-950/60 border border-emerald-500/40 px-4 py-2.5 text-center shrink-0">
                          <div className="text-[10px] font-bold uppercase text-emerald-300">
                            Sudah Selesai
                          </div>
                          <div className="text-2xl font-black text-white">{done.scorePercent}</div>
                          <div className="text-[10px] text-slate-300">
                            {done.correctCount}/{done.totalQuestions} Benar
                          </div>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={!ex.isActive}
                          onClick={() => handleStartExam(ex)}
                          className="px-5 py-3 rounded-xl bg-gradient-to-r from-sky-600 to-indigo-600 hover:from-sky-500 hover:to-indigo-500 disabled:opacity-40 text-white text-sm font-extrabold cursor-pointer shrink-0 shadow-lg"
                        >
                          {ex.isActive ? 'Mulai Kerjakan Ujian' : 'Ujian Ditutup'}
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* ==================== TAB 3: UPLOAD TUGAS (PROYEK / PORTOFOLIO / UNJUK KERJA) ==================== */}
        {activeTab === 'tugas' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Upload Form */}
            <form
              onSubmit={(e) => void handleSubmitTaskForm(e)}
              className="lg:col-span-5 rounded-2xl bg-slate-900 border border-slate-800 p-4 sm:p-5 space-y-3.5 h-fit"
            >
              <div>
                <h2 className="text-base font-extrabold text-white">Kumpulkan Tugas Karya</h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Unjuk Kerja, Proyek Besar, &amp; Portofolio — dinilai langsung ke Buku Nilai
                  Sumatif.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="min-w-0">
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">
                    Jenis Tugas
                  </label>
                  <select
                    value={taskCategory}
                    onChange={(e) => setTaskCategory(e.target.value as StudentTaskCategory)}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs font-bold text-white"
                  >
                    <option value="proyek">Proyek Besar</option>
                    <option value="portofolio">Portofolio</option>
                    <option value="unjuk_kerja">Unjuk Kerja</option>
                  </select>
                </div>

                <div className="min-w-0">
                  <label className="block text-[11px] font-bold text-slate-300 mb-1">
                    Materi Bab
                  </label>
                  <select
                    value={taskChapterId}
                    onChange={(e) => setTaskChapterId(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs font-bold text-white"
                  >
                    {gradeChapters.map((c) => (
                      <option key={c.id} value={c.id}>
                        Bab {c.chapterNumber}: {c.title.slice(0, 36)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">
                  Judul Tugas / Proyek
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  placeholder="Contoh: Poster Penerapan Norma di Sekolah"
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">
                  Penjelasan / Refleksi Singkat
                </label>
                <textarea
                  rows={3}
                  maxLength={550}
                  value={taskDesc}
                  onChange={(e) => setTaskDesc(e.target.value)}
                  placeholder="Ceritakan proses pengerjaan dan pesan Pancasila dari karyamu..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">
                  Foto Karya (Otomatis Kompresi Ringan ≤ 75 KB)
                </label>
                {taskImageDataUrl ? (
                  <div className="relative rounded-xl overflow-hidden border border-slate-700 bg-slate-950">
                    <img
                      src={taskImageDataUrl}
                      alt="Pratinjau Tugas"
                      className="w-full max-h-44 object-contain"
                    />
                    <button
                      type="button"
                      onClick={() => setTaskImageDataUrl('')}
                      className="absolute top-2 right-2 p-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <label className="flex items-center justify-center gap-2 w-full py-3 px-4 rounded-xl border border-dashed border-slate-600 hover:border-sky-400 bg-slate-950/60 text-xs font-bold text-sky-300 cursor-pointer">
                    {isCompressingTaskImg ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <ImagePlus className="w-4 h-4" />
                    )}
                    <span>
                      {isCompressingTaskImg ? 'Mengompresi foto...' : 'Pilih Foto dari HP / Kamera'}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => void handlePickTaskPhoto(e)}
                      className="hidden"
                    />
                  </label>
                )}
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-300 mb-1">
                  Tautan Video / Dokumen (Opsional: Google Drive, YouTube, Canva)
                </label>
                <input
                  type="url"
                  maxLength={380}
                  value={taskLink}
                  onChange={(e) => setTaskLink(e.target.value)}
                  placeholder="https://drive.google.com/..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-sky-300 placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
                />
              </div>

              <button
                type="submit"
                disabled={isSubmittingTask || !taskTitle.trim()}
                className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer"
              >
                {isSubmittingTask ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Upload className="w-4 h-4" />
                )}
                <span>Kirim Tugas ke {snapshot.teacherName}</span>
              </button>
            </form>

            {/* Submitted Tasks History */}
            <div className="lg:col-span-7 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-white">
                  Riwayat Tugas Saya ({myTasks.length})
                </h3>
                <button
                  type="button"
                  onClick={() => void loadMyTasks()}
                  className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isLoadingTasks ? 'animate-spin' : ''}`} />
                </button>
              </div>

              {isLoadingTasks && myTasks.length === 0 ? (
                <div className="rounded-2xl bg-slate-900 border border-slate-800 p-8 text-center text-xs text-slate-400">
                  Memuat daftar tugas...
                </div>
              ) : myTasks.length === 0 ? (
                <div className="rounded-2xl bg-slate-900 border border-slate-800 p-8 text-center space-y-2">
                  <Upload className="w-8 h-8 text-slate-600 mx-auto" />
                  <div className="text-sm font-bold text-slate-300">Belum ada tugas yang dikirim</div>
                  <p className="text-xs text-slate-500">
                    Unggah karya proyek, portofolio, atau unjuk kerjamu melalui formulir di samping.
                  </p>
                </div>
              ) : (
                myTasks.map((task) => {
                  const rubricInfo = TASK_RUBRIC_PRESETS.find((r) => r.level === task.rubricLevel);
                  return (
                    <div
                      key={task.id}
                      className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-3"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="px-2 py-0.5 rounded-md bg-sky-500/20 text-sky-300 text-[10px] font-extrabold">
                              {TASK_CATEGORY_LABELS[task.category]}
                            </span>
                            <span className="text-[11px] text-slate-400">
                              Bab {task.chapterNumber} · {formatShortDate(task.submittedAt)}
                            </span>
                          </div>
                          <h4 className="text-sm sm:text-base font-extrabold text-white">
                            {task.title}
                          </h4>
                        </div>

                        {task.status === 'graded' ? (
                          <div className="px-3 py-1.5 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-right shrink-0">
                            <div className="text-[10px] font-bold text-emerald-300">
                              {rubricInfo?.label || 'Dinilai'}
                            </div>
                            <div className="text-lg font-black text-white leading-none mt-0.5">
                              {task.score}
                            </div>
                          </div>
                        ) : (
                          <span className="px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-500/35 text-[11px] font-bold text-amber-300 shrink-0">
                            Menunggu Penilaian
                          </span>
                        )}
                      </div>

                      {task.description && (
                        <p className="text-xs text-slate-300 leading-relaxed">{task.description}</p>
                      )}

                      {task.imageDataUrl && (
                        <img
                          src={task.imageDataUrl}
                          alt={task.title}
                          className="w-full max-h-56 object-contain rounded-xl bg-slate-950 border border-slate-800"
                        />
                      )}

                      {task.externalLink && (
                        <a
                          href={task.externalLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-400 hover:text-sky-300 underline"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>Buka Tautan Tugas</span>
                        </a>
                      )}

                      {task.teacherFeedback && (
                        <div className="rounded-xl bg-emerald-950/50 border border-emerald-500/35 p-3 text-xs text-emerald-100">
                          <strong className="text-emerald-300">Catatan Guru: </strong>
                          {task.teacherFeedback}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* ==================== TAB 4: DASHBOARD INSPIRASI MURID ==================== */}
        {activeTab === 'inspirasi' && (
          <div className="space-y-4">
            {/* Top Bar + Toggle Composer */}
            <div className="rounded-2xl bg-gradient-to-r from-indigo-950/90 via-slate-900 to-fuchsia-950/80 border border-fuchsia-400/35 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-base sm:text-lg font-black text-white flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-amber-300 shrink-0" />
                  <span className="break-words">Dashboard Inspirasi Murid {snapshot.schoolName}</span>
                </h2>
                <p className="text-xs text-slate-300 mt-0.5 leading-snug">
                  Bagikan tips belajar, karya proyek, refleksi Pancasila, dan saling menyemangati!
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowComposer((v) => !v)}
                className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs sm:text-sm font-black cursor-pointer shadow-lg shrink-0"
              >
                {showComposer ? 'Tutup Form' : '+ Bagikan Inspirasi'}
              </button>
            </div>

            {/* Post Composer */}
            {showComposer && (
              <form
                onSubmit={(e) => void handlePublishPost(e)}
                className="rounded-2xl bg-slate-900 border border-sky-500/40 p-4 sm:p-5 space-y-3.5"
              >
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-300 mb-1">
                      Kategori
                    </label>
                    <select
                      value={postCat}
                      onChange={(e) => setPostCat(e.target.value as InspirationCategory)}
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-bold text-white"
                    >
                      <option value="karya_proyek">Karya &amp; Proyek</option>
                      <option value="tips_belajar">Tips Belajar</option>
                      <option value="refleksi_pancasila">Refleksi Pancasila</option>
                      <option value="motivasi">Semangat &amp; Motivasi</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-bold text-slate-300 mb-1">
                      Judul Inspirasi
                    </label>
                    <input
                      type="text"
                      maxLength={110}
                      value={postTitle}
                      onChange={(e) => setPostTitle(e.target.value)}
                      placeholder="Contoh: Cara Seru Menghafal Sejarah Perumusan Pancasila"
                      className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
                    />
                  </div>
                </div>

                <textarea
                  rows={3}
                  maxLength={480}
                  value={postContent}
                  onChange={(e) => setPostContent(e.target.value)}
                  placeholder="Tulis cerita, tips, atau karya terbaikmu dengan bahasa yang sopan & positif..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
                />

                <div className="flex flex-wrap items-center justify-between gap-3">
                  <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 hover:border-sky-400 text-xs font-bold text-sky-300 cursor-pointer">
                    {isCompressingPostImg ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <ImagePlus className="w-4 h-4" />
                    )}
                    <span>{postImage ? 'Ganti Foto' : 'Tambah Foto (Opsional)'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => void handlePickPostPhoto(e)}
                      className="hidden"
                    />
                  </label>

                  <button
                    type="submit"
                    disabled={isPublishingPost || !postTitle.trim() || !postContent.trim()}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white text-xs sm:text-sm font-extrabold cursor-pointer"
                  >
                    {isPublishingPost ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Send className="w-4 h-4" />
                    )}
                    <span>Terbitkan</span>
                  </button>
                </div>

                {postImage && (
                  <div className="relative w-44 rounded-xl overflow-hidden border border-slate-700">
                    <img src={postImage} alt="Preview" className="w-full h-28 object-cover" />
                    <button
                      type="button"
                      onClick={() => setPostImage('')}
                      className="absolute top-1.5 right-1.5 p-1 rounded-lg bg-rose-600 text-white cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                )}
              </form>
            )}

            {/* Filter Bar */}
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-1.5 flex-wrap">
                {(
                  [
                    { id: 'all', label: 'Semua' },
                    { id: 'karya_proyek', label: 'Karya & Proyek' },
                    { id: 'tips_belajar', label: 'Tips Belajar' },
                    { id: 'refleksi_pancasila', label: 'Refleksi Pancasila' },
                    { id: 'motivasi', label: 'Motivasi' },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFilterCategory(f.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                      filterCategory === f.id
                        ? 'bg-sky-600 border-sky-400 text-white'
                        : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => void loadInitialPosts()}
                className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 cursor-pointer"
                title="Muat Ulang Feed"
              >
                <RefreshCw className={`w-4 h-4 ${isLoadingPosts ? 'animate-spin' : ''}`} />
              </button>
            </div>

            {/* Feed Cards */}
            {isLoadingPosts && posts.length === 0 ? (
              <div className="rounded-2xl bg-slate-900 border border-slate-800 p-10 text-center text-sm text-slate-400">
                Memuat inspirasi teman-teman...
              </div>
            ) : visiblePosts.length === 0 ? (
              <div className="rounded-2xl bg-slate-900 border border-slate-800 p-10 text-center space-y-2">
                <Sparkles className="w-8 h-8 text-amber-400 mx-auto" />
                <div className="text-sm font-bold text-white">Jadilah yang pertama berbagi!</div>
                <p className="text-xs text-slate-400">
                  Klik tombol &ldquo;+ Bagikan Inspirasi&rdquo; di atas untuk membagikan karya atau
                  semangat belajarmu.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {visiblePosts.map((post) => {
                  const catMeta = INSPIRATION_CATEGORY_META[post.category];
                  const isLiked = post.likedByCodes.includes(snapshot.accessCode);
                  const commentsOpen = openCommentsPostId === post.id;
                  const comments = commentsByPost[post.id] ?? [];

                  return (
                    <article
                      key={post.id}
                      className="rounded-2xl bg-slate-900 border border-slate-800 p-4 sm:p-5 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            className={`w-9 h-9 rounded-xl font-black text-xs flex items-center justify-center shrink-0 ${
                              post.authorRole === 'guru'
                                ? 'bg-amber-500/20 text-amber-300 border border-amber-400/40'
                                : 'bg-sky-500/20 text-sky-300 border border-sky-400/40'
                            }`}
                          >
                            {post.authorName.slice(0, 2).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-sm font-extrabold text-white truncate">
                                {post.authorName}
                              </span>
                              <span className="px-1.5 py-0.5 rounded-md bg-slate-800 text-[10px] font-bold text-slate-300">
                                {post.authorRole === 'guru' ? 'Guru' : `Kls ${post.className}`}
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-500">
                              {formatShortDate(post.createdAt)}
                            </div>
                          </div>
                        </div>

                        <span
                          className={`px-2.5 py-1 rounded-lg border text-[10px] font-extrabold shrink-0 ${catMeta.badgeClass}`}
                        >
                          {catMeta.label}
                        </span>
                      </div>

                      <div className="space-y-1.5">
                        <h3 className="text-sm sm:text-base font-extrabold text-white">
                          {post.title}
                        </h3>
                        <p className="text-xs sm:text-sm text-slate-200 leading-relaxed whitespace-pre-line">
                          {post.content}
                        </p>
                      </div>

                      {post.imageDataUrl && (
                        <img
                          src={post.imageDataUrl}
                          alt={post.title}
                          className="w-full max-h-72 object-contain rounded-xl bg-slate-950 border border-slate-800"
                        />
                      )}

                      {/* Like & Comment Actions */}
                      <div className="pt-2 border-t border-slate-800/80 flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => void handleToggleLike(post)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                            isLiked
                              ? 'bg-rose-500/20 border-rose-500/50 text-rose-300'
                              : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-rose-500/40'
                          }`}
                        >
                          <Heart className={`w-3.5 h-3.5 ${isLiked ? 'fill-rose-400' : ''}`} />
                          <span>{post.likeCount} Suka</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => void handleToggleComments(post.id)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                            commentsOpen
                              ? 'bg-sky-500/20 border-sky-500/50 text-sky-300'
                              : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-sky-500/40'
                          }`}
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>{post.commentCount} Komentar</span>
                        </button>
                      </div>

                      {/* Expandable Comments Section */}
                      {commentsOpen && (
                        <div className="pt-2 space-y-2.5">
                          {loadingCommentsId === post.id ? (
                            <div className="text-xs text-slate-400 flex items-center gap-1.5">
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              <span>Memuat komentar...</span>
                            </div>
                          ) : comments.length === 0 ? (
                            <div className="text-xs text-slate-500">
                              Belum ada komentar. Beri apresiasi pertamamu!
                            </div>
                          ) : (
                            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                              {comments.map((cmt) => (
                                <div
                                  key={cmt.id}
                                  className="rounded-xl bg-slate-950/80 border border-slate-800 px-3 py-2 text-xs"
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="font-bold text-sky-300">
                                      {cmt.authorName}{' '}
                                      <span className="text-[10px] text-slate-500 font-normal">
                                        ({cmt.authorRole === 'guru' ? 'Guru' : `Kls ${cmt.className}`})
                                      </span>
                                    </span>
                                    <span className="text-[10px] text-slate-500">
                                      {formatShortDate(cmt.createdAt)}
                                    </span>
                                  </div>
                                  <p className="text-slate-200 mt-1">{cmt.text}</p>
                                </div>
                              ))}
                            </div>
                          )}

                          <div className="flex gap-2">
                            <input
                              type="text"
                              maxLength={260}
                              value={commentDrafts[post.id] || ''}
                              onChange={(e) =>
                                setCommentDrafts((prev) => ({
                                  ...prev,
                                  [post.id]: e.target.value,
                                }))
                              }
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  void handleSendComment(post.id);
                                }
                              }}
                              placeholder="Tulis komentar positif..."
                              className="flex-1 px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
                            />
                            <button
                              type="button"
                              disabled={
                                sendingCommentId === post.id ||
                                !(commentDrafts[post.id] || '').trim()
                              }
                              onClick={() => void handleSendComment(post.id)}
                              className="px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
                            >
                              {sendingCommentId === post.id ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Send className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                        </div>
                      )}
                    </article>
                  );
                })}

                {hasMorePosts && (
                  <div className="text-center pt-2">
                    <button
                      type="button"
                      disabled={isLoadingPosts}
                      onClick={() => void loadMorePosts()}
                      className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-sky-300 cursor-pointer"
                    >
                      {isLoadingPosts ? 'Memuat...' : 'Muat Lebih Banyak Inspirasi'}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="sm:hidden fixed bottom-0 inset-x-0 z-30 bg-slate-950/95 backdrop-blur-md border-t border-slate-800 px-2 py-1.5 grid grid-cols-4 gap-1">
        {(
          [
            { id: 'capaian', label: 'Capaian', icon: Award },
            { id: 'ujian', label: 'Ujian QR', icon: BookOpenCheck },
            { id: 'tugas', label: 'Tugas', icon: Upload },
            { id: 'inspirasi', label: 'Inspirasi', icon: Sparkles },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex flex-col items-center justify-center py-1.5 rounded-xl text-[10px] font-bold transition-colors cursor-pointer ${
                active ? 'bg-sky-600/25 text-sky-300' : 'text-slate-400'
              }`}
            >
              <Icon className="w-4 h-4 mb-0.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};

export default StudentPortalView;
