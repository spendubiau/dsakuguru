import { CURRICULUM_CHAPTERS, type ChapterData, type GradeLevel, type SemesterNumber } from './curriculum';
import {
  computeAttendanceCounts,
  type AttendanceStatus,
  type ClassRoster,
  type DailyAttendanceRecord,
  type StudentEntry,
} from './classroomData';
import { PANCASILA_CHARACTER_BADGES, type StudentPointEvent } from './characterPoints';
import {
  computeSummativeRaporSummary,
  DEFAULT_SUMMATIVE_WEIGHTS,
  makeSummativeRecordId,
  type FormativeAssessmentRecord,
  type SummativeAssessmentRecord,
  type SummativeWeightConfig,
} from './teacherGradebook';
import {
  buildChapterFormativeBank,
  type FairFormativeQuestion,
} from '../lib/formativeQuestionBank';

import {
  ensureAccessCodesForRosters,
  generateRandomAccessCode,
  isValidStudentAccessCodeFormat,
  loadStudentAccessCodes,
  loadStudentCustomNotes,
  makeStudentCodeKey,
  normalizeAccessCode,
  saveStudentAccessCodes,
  saveStudentCustomNotes,
  type StudentAccessCodeMap,
  type StudentCustomNoteMap,
} from '../lib/studentCodeUtils';

export {
  ensureAccessCodesForRosters,
  generateRandomAccessCode,
  isValidStudentAccessCodeFormat,
  loadStudentAccessCodes,
  loadStudentCustomNotes,
  makeStudentCodeKey,
  normalizeAccessCode,
  saveStudentAccessCodes,
  saveStudentCustomNotes,
  type StudentAccessCodeMap,
  type StudentCustomNoteMap,
};

// ==================== STUDENT PORTAL SNAPSHOT ====================

export interface StudentPortalAttendanceSummary {
  hadir: number;
  izin: number;
  sakit: number;
  alpha: number;
  totalDays: number;
  attendancePercent: number;
  recentDates: { date: string; status: AttendanceStatus }[];
}

export interface StudentPortalActivitySummary {
  totalPoints: number;
  badgeLabels: string[];
  recentEvents: {
    dateKey: string;
    points: number;
    badgeLabel: string;
    reason: string;
    awardedBy: 'joe' | 'jora' | 'guru';
  }[];
}

export interface StudentPortalFormativeSummary {
  totalRecords: number;
  tuntasCount: number;
  perluBimbinganCount: number;
  avgScore: number;
  recentRecords: {
    dateKey: string;
    chapterNumber: number;
    chapterTitle: string;
    scorePercent: number;
    isTuntas: boolean;
    kktpLevel: string;
    weakIndicators: string[];
    recommendedAction: string;
  }[];
}

export interface StudentPortalSummativeSummary {
  semester: SemesterNumber;
  slmAvg: number | null;
  nonTestAvg: number | null;
  projectScore: number | null;
  portfolioScore: number | null;
  performanceScore: number | null;
  sasScore: number | null;
  finalScore: number | null;
  predicate: string;
  isTuntas: boolean;
  chapterScores: { chapterId: string; chapterNumber: number; title: string; score: number | null }[];
  raporDescription: string;
}

export interface StudentPortalSnapshot {
  accessCode: string;
  teacherId: string;
  schoolName: string;
  teacherName: string;
  academicYear: string;
  activeSemester: 'Ganjil' | 'Genap';
  classId: string;
  className: string;
  grade: GradeLevel;
  studentId: string;
  studentNumber: number;
  studentName: string;
  attendance: StudentPortalAttendanceSummary;
  activity: StudentPortalActivitySummary;
  formative: StudentPortalFormativeSummary;
  summative: StudentPortalSummativeSummary;
  autoTeacherNote: string;
  customTeacherNote: string;
  updatedAt: string;
}

export function buildAutoStudentFeedbackNote(params: {
  studentName: string;
  attendance: StudentPortalAttendanceSummary;
  activity: StudentPortalActivitySummary;
  formative: StudentPortalFormativeSummary;
  summative: StudentPortalSummativeSummary;
}): string {
  const { studentName, attendance, activity, formative, summative } = params;
  const parts: string[] = [];

  if (attendance.totalDays > 0) {
    if (attendance.attendancePercent >= 90) {
      parts.push(
        `Kehadiran ${studentName} sangat disiplin (${attendance.attendancePercent}% hadir).`
      );
    } else if (attendance.alpha >= 2) {
      parts.push(
        `Perlu peningkatan kedisiplinan kehadiran (${attendance.alpha} hari tanpa keterangan).`
      );
    } else {
      parts.push(`Kehadiran tercatat baik (${attendance.hadir} hari hadir).`);
    }
  }

  if (activity.totalPoints >= 40) {
    parts.push(
      `Keaktifan belajar luar biasa dengan ${activity.totalPoints} poin karakter Pancasila.`
    );
  } else if (activity.totalPoints > 0) {
    parts.push(
      `Sudah aktif berpartisipasi (${activity.totalPoints} poin karakter) — terus tingkatkan keberanian berpendapat di kelas.`
    );
  }

  if (formative.totalRecords > 0) {
    if (formative.perluBimbinganCount === 0) {
      parts.push(
        `Seluruh evaluasi formatif (${formative.tuntasCount} sesi) tuntas dengan rata-rata ${formative.avgScore}%.`
      );
    } else {
      const latestWeak = formative.recentRecords.find((r) => !r.isTuntas);
      parts.push(
        `Capaian formatif: ${formative.tuntasCount} tuntas dan ${formative.perluBimbinganCount} perlu penguatan${
          latestWeak ? ` (fokus ulangi materi Bab ${latestWeak.chapterNumber}: ${latestWeak.chapterTitle})` : ''
        }.`
      );
    }
  }

  if (summative.finalScore !== null) {
    parts.push(
      summative.isTuntas
        ? `Capaian sumatif sementara ${summative.finalScore} (Predikat ${summative.predicate} · Tuntas). Pertahankan prestasi hebat ini!`
        : `Capaian sumatif sementara ${summative.finalScore} (masih perlu pendampingan agar mencapai KKTP). Lengkapi tugas proyek/portofolio dan ulangi latihan soal.`
    );
  }

  if (parts.length === 0) {
    return `Selamat datang di Ruang Murid SMPN 2 BIAU, ${studentName}! Ikuti pembelajaran bersama Pak Guru Asari, JOE & JORA, kerjakan evaluasi dengan jujur, dan bagikan karya terbaikmu di Dashboard Inspirasi.`;
  }

  return parts.join(' ').slice(0, 600);
}

export function buildStudentPortalSnapshot(params: {
  accessCode: string;
  teacherId: string;
  schoolName: string;
  teacherName: string;
  academicYear: string;
  activeSemester: 'Ganjil' | 'Genap';
  roster: ClassRoster;
  student: StudentEntry;
  attendanceMap: Record<string, DailyAttendanceRecord>;
  characterPointEvents: StudentPointEvent[];
  formativeRecords: FormativeAssessmentRecord[];
  summativeMap: Record<string, SummativeAssessmentRecord>;
  summativeWeights?: SummativeWeightConfig;
  customTeacherNote?: string;
}): StudentPortalSnapshot {
  const {
    accessCode,
    teacherId,
    schoolName,
    teacherName,
    academicYear,
    activeSemester,
    roster,
    student,
    attendanceMap,
    characterPointEvents,
    formativeRecords,
    summativeMap,
    summativeWeights = DEFAULT_SUMMATIVE_WEIGHTS,
    customTeacherNote = '',
  } = params;

  // 1. Attendance Summary
  const classAttendanceRecords = Object.values(attendanceMap)
    .filter((rec) => rec && rec.classId === roster.id)
    .sort((a, b) => b.date.localeCompare(a.date));

  let hadir = 0;
  let izin = 0;
  let sakit = 0;
  let alpha = 0;
  const recentDates: { date: string; status: AttendanceStatus }[] = [];

  for (const rec of classAttendanceRecords) {
    const stStatus = rec.statuses?.[student.id];
    if (!stStatus || stStatus === 'belum') continue;
    if (stStatus === 'hadir') hadir += 1;
    else if (stStatus === 'izin') izin += 1;
    else if (stStatus === 'sakit') sakit += 1;
    else if (stStatus === 'alpha') alpha += 1;
    if (recentDates.length < 10) {
      recentDates.push({ date: rec.date, status: stStatus });
    }
  }
  const totalDays = hadir + izin + sakit + alpha;
  const attendancePercent = totalDays > 0 ? Math.round((hadir / totalDays) * 100) : 0;

  // Also ensure unused helper reference stays clean
  void computeAttendanceCounts;

  const attendance: StudentPortalAttendanceSummary = {
    hadir,
    izin,
    sakit,
    alpha,
    totalDays,
    attendancePercent,
    recentDates,
  };

  // 2. Character Points & Activity Summary
  const studentPoints = characterPointEvents
    .filter((ev) => ev.classId === roster.id && ev.studentId === student.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const totalPoints = studentPoints.reduce((acc, ev) => acc + (Number(ev.points) || 0), 0);
  const badgeLabelSet = new Set<string>();
  const recentEvents = studentPoints.slice(0, 8).map((ev) => {
    const badgeInfo = PANCASILA_CHARACTER_BADGES.find((b) => b.id === ev.badgeId);
    const badgeLabel = badgeInfo?.shortLabel ?? ev.badgeId;
    badgeLabelSet.add(badgeLabel);
    return {
      dateKey: ev.dateKey,
      points: ev.points,
      badgeLabel,
      reason: ev.reason.slice(0, 140),
      awardedBy: ev.awardedBy,
    };
  });
  for (const ev of studentPoints) {
    const badgeInfo = PANCASILA_CHARACTER_BADGES.find((b) => b.id === ev.badgeId);
    if (badgeInfo) badgeLabelSet.add(badgeInfo.shortLabel);
  }

  const activity: StudentPortalActivitySummary = {
    totalPoints,
    badgeLabels: Array.from(badgeLabelSet).slice(0, 6),
    recentEvents,
  };

  // 3. Formative Summary
  const studentFormatives = formativeRecords
    .filter((r) => r.classId === roster.id && r.studentId === student.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const tuntasCount = studentFormatives.filter((r) => r.isTuntas).length;
  const perluBimbinganCount = studentFormatives.length - tuntasCount;
  const avgScore =
    studentFormatives.length > 0
      ? Math.round(
          studentFormatives.reduce((acc, r) => acc + r.scorePercent, 0) / studentFormatives.length
        )
      : 0;

  const formative: StudentPortalFormativeSummary = {
    totalRecords: studentFormatives.length,
    tuntasCount,
    perluBimbinganCount,
    avgScore,
    recentRecords: studentFormatives.slice(0, 10).map((r) => ({
      dateKey: r.dateKey,
      chapterNumber: r.chapterNumber,
      chapterTitle: r.chapterTitle.slice(0, 100),
      scorePercent: r.scorePercent,
      isTuntas: r.isTuntas,
      kktpLevel: r.kktpLevel,
      weakIndicators: r.weakIndicators.slice(0, 3),
      recommendedAction: r.recommendedAction.slice(0, 220),
    })),
  };

  // 4. Summative Summary (Active Semester)
  const semesterNum: SemesterNumber = activeSemester === 'Genap' ? 2 : 1;
  const semChapters = CURRICULUM_CHAPTERS.filter(
    (c) => c.grade === roster.grade && c.semester === semesterNum
  ).sort((a, b) => a.chapterNumber - b.chapterNumber);

  const sumKey = makeSummativeRecordId(roster.id, semesterNum, student.id);
  const sumRec = summativeMap[sumKey];
  const computed = computeSummativeRaporSummary(sumRec, semChapters, summativeWeights);

  const summative: StudentPortalSummativeSummary = {
    semester: semesterNum,
    slmAvg: computed.slmAvg,
    nonTestAvg: computed.nonTestAvg,
    projectScore: sumRec?.projectScore ?? null,
    portfolioScore: sumRec?.portfolioScore ?? null,
    performanceScore: sumRec?.performanceScore ?? null,
    sasScore: sumRec?.sasScore ?? null,
    finalScore: computed.finalScore,
    predicate: computed.predicateCode,
    isTuntas: computed.isTuntas,
    chapterScores: semChapters.map((ch) => ({
      chapterId: ch.id,
      chapterNumber: ch.chapterNumber,
      title: ch.title.slice(0, 80),
      score: sumRec?.chapterScores?.[ch.id] ?? null,
    })),
    raporDescription: computed.autoDescription.slice(0, 400),
  };

  const autoTeacherNote = buildAutoStudentFeedbackNote({
    studentName: student.name,
    attendance,
    activity,
    formative,
    summative,
  });

  return {
    accessCode,
    teacherId,
    schoolName: schoolName.slice(0, 120),
    teacherName: teacherName.slice(0, 80),
    academicYear: academicYear.slice(0, 30),
    activeSemester,
    classId: roster.id,
    className: roster.className,
    grade: roster.grade,
    studentId: student.id,
    studentNumber: student.number,
    studentName: student.name,
    attendance,
    activity,
    formative,
    summative,
    autoTeacherNote,
    customTeacherNote: customTeacherNote.trim().slice(0, 400),
    updatedAt: new Date().toISOString(),
  };
}

// ==================== QR SUMMATIVE EXAM (SLM & SAS) ====================

export type SummativeExamType = 'slm' | 'sas';

export interface SummativeExamSession {
  id: string; // e.g. `EXAM-7A-X4K9`
  teacherId: string;
  classId: string;
  className: string;
  grade: GradeLevel;
  semester: SemesterNumber;
  examType: SummativeExamType;
  chapterId: string; // For SLM: specific chapterId; for SAS: 'SAS_SEM1' or 'SAS_SEM2'
  chapterIds: string[]; // Chapters to draw questions from
  title: string;
  questionCount: number; // 10, 15, 20, or 30
  durationMinutes: number; // 15, 30, 45, 60
  isActive: boolean;
  antiCheatNote: string;
  createdAt: string;
}

export interface SummativeExamSubmission {
  id: string; // `${sessionId}__${accessCode}`
  sessionId: string;
  teacherId: string;
  classId: string;
  className: string;
  grade: GradeLevel;
  semester: SemesterNumber;
  examType: SummativeExamType;
  chapterId: string;
  studentId: string;
  studentName: string;
  accessCode: string;
  correctCount: number;
  totalQuestions: number;
  scorePercent: number;
  durationSeconds: number;
  syncedToGradebook: boolean;
  submittedAt: string;
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function seededShuffle<T>(arr: T[], seedStr: string): T[] {
  const copy = [...arr];
  let s = hashSeed(seedStr) || 1;
  for (let i = copy.length - 1; i > 0; i--) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    const j = s % (i + 1);
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

/**
 * Generates a fair, unique, deterministic question set for a student taking an SLM or SAS exam
 * directly from the local curriculum bank (0 Firestore reads for questions!).
 */
export function buildSummativeExamQuestions(params: {
  chapterIds: string[];
  questionCount: number;
  studentSeed: string;
}): FairFormativeQuestion[] {
  const { chapterIds, questionCount, studentSeed } = params;
  const targetChapters: ChapterData[] = chapterIds
    .map((id) => CURRICULUM_CHAPTERS.find((c) => c.id === id))
    .filter((c): c is ChapterData => Boolean(c));

  if (targetChapters.length === 0) return [];

  const poolByChapter = targetChapters.map((ch) =>
    seededShuffle(buildChapterFormativeBank(ch), `${studentSeed}_${ch.id}`)
  );

  // Round-robin pick from chapters so SAS exams balance every chapter fairly
  const picked: FairFormativeQuestion[] = [];
  const seenIds = new Set<string>();
  let cursor = 0;
  let safety = 0;

  while (picked.length < questionCount && safety < 500) {
    safety += 1;
    let addedInRound = false;
    for (let c = 0; c < poolByChapter.length && picked.length < questionCount; c++) {
      const q = poolByChapter[c][cursor];
      if (q && !seenIds.has(q.id)) {
        seenIds.add(q.id);
        // Shuffle options per student for extra anti-cheat fairness!
        const indexedOpts = q.options.map((text, idx) => ({
          text,
          isCorrect: idx === q.correctIndex,
        }));
        const shuffledOpts = seededShuffle(indexedOpts, `${studentSeed}_${q.id}_opts`);
        const newCorrectIdx = shuffledOpts.findIndex((o) => o.isCorrect);
        picked.push({
          ...q,
          options: [
            shuffledOpts[0].text,
            shuffledOpts[1].text,
            shuffledOpts[2].text,
            shuffledOpts[3].text,
          ],
          correctIndex: (newCorrectIdx >= 0 ? newCorrectIdx : 0) as 0 | 1 | 2 | 3,
        });
        addedInRound = true;
      }
    }
    cursor += 1;
    if (!addedInRound) break;
  }

  return seededShuffle(picked, `${studentSeed}_final_order`);
}

// ==================== STUDENT TASK UPLOAD (PROYEK / PORTOFOLIO / UNJUK KERJA) ====================

export type StudentTaskCategory = 'proyek' | 'portofolio' | 'unjuk_kerja';
export type TaskRubricLevel = 'kurang' | 'cukup' | 'baik' | 'sangat_baik';

export const TASK_CATEGORY_LABELS: Record<StudentTaskCategory, string> = {
  proyek: 'Proyek Besar',
  portofolio: 'Portofolio',
  unjuk_kerja: 'Unjuk Kerja / Presentasi',
};

export const TASK_RUBRIC_PRESETS: {
  level: TaskRubricLevel;
  label: string;
  score: number;
  color: string;
}[] = [
  { level: 'kurang', label: 'Perlu Bimbingan', score: 65, color: 'amber' },
  { level: 'cukup', label: 'Cukup', score: 76, color: 'sky' },
  { level: 'baik', label: 'Baik', score: 86, color: 'indigo' },
  { level: 'sangat_baik', label: 'Sangat Baik', score: 95, color: 'emerald' },
];

export interface StudentTaskSubmission {
  id: string;
  teacherId: string;
  classId: string;
  className: string;
  grade: GradeLevel;
  semester: SemesterNumber;
  studentId: string;
  studentName: string;
  accessCode: string;
  category: StudentTaskCategory;
  chapterId: string;
  chapterNumber: number;
  chapterTitle: string;
  title: string;
  description: string;
  imageDataUrl: string; // Auto-compressed <= 75 KB JPEG dataURL or ''
  externalLink: string; // Optional Drive / YouTube / Canva link
  status: 'submitted' | 'graded';
  rubricLevel: TaskRubricLevel | '';
  score: number; // -1 when ungraded, 0..100 when graded
  teacherFeedback: string;
  submittedAt: string;
  gradedAt: string;
}

// ==================== DASHBOARD INSPIRASI MURID (SOCIAL LEARNING FEED) ====================

export type InspirationCategory =
  | 'karya_proyek'
  | 'tips_belajar'
  | 'refleksi_pancasila'
  | 'motivasi';

export const INSPIRATION_CATEGORY_META: Record<
  InspirationCategory,
  { label: string; badgeClass: string }
> = {
  karya_proyek: {
    label: 'Karya & Proyek',
    badgeClass: 'bg-sky-500/20 text-sky-300 border-sky-500/40',
  },
  tips_belajar: {
    label: 'Tips Belajar',
    badgeClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
  },
  refleksi_pancasila: {
    label: 'Refleksi Pancasila',
    badgeClass: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
  },
  motivasi: {
    label: 'Semangat & Motivasi',
    badgeClass: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
  },
};

export interface InspirationPost {
  id: string;
  authorCode: string;
  authorName: string;
  authorRole: 'murid' | 'guru';
  className: string;
  grade: GradeLevel | 0;
  category: InspirationCategory;
  title: string;
  content: string;
  imageDataUrl: string; // Compressed <= 75 KB JPEG or ''
  likeCount: number;
  likedByCodes: string[]; // Bounded <= 120
  commentCount: number;
  isPinned: boolean;
  createdAt: string;
}

export interface InspirationComment {
  id: string;
  postId: string;
  authorCode: string;
  authorName: string;
  authorRole: 'murid' | 'guru';
  className: string;
  text: string;
  createdAt: string;
}

// ==================== CLIENT-SIDE IMAGE COMPRESSOR (QUOTA GUARD) ====================

/**
 * Compresses any uploaded student photo on a browser Canvas to a lightweight JPEG Data URL
 * (max width 760px, <= ~75 KB) so Firestore storage stays tiny and mobile loads stay fast.
 */
export async function compressImageFileToDataUrl(
  file: File,
  maxWidth = 760,
  maxBytes = 75_000
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca berkas gambar.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format gambar tidak valid.'));
      img.onload = () => {
        const scale = img.width > maxWidth ? maxWidth / img.width : 1;
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas browser tidak tersedia.'));
          return;
        }
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);

        let quality = 0.78;
        let dataUrl = canvas.toDataURL('image/jpeg', quality);
        while (dataUrl.length > maxBytes * 1.37 && quality > 0.32) {
          quality -= 0.1;
          dataUrl = canvas.toDataURL('image/jpeg', quality);
        }

        // If still slightly large, downscale dimensions once more
        if (dataUrl.length > 130_000) {
          const canvas2 = document.createElement('canvas');
          canvas2.width = Math.round(w * 0.65);
          canvas2.height = Math.round(h * 0.65);
          const ctx2 = canvas2.getContext('2d');
          if (ctx2) {
            ctx2.fillStyle = '#0f172a';
            ctx2.fillRect(0, 0, canvas2.width, canvas2.height);
            ctx2.drawImage(img, 0, 0, canvas2.width, canvas2.height);
            dataUrl = canvas2.toDataURL('image/jpeg', 0.62);
          }
        }
        resolve(dataUrl);
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}
