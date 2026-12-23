export interface JournalActiveStudent {
  studentName: string;
  points: number;
  badgeLabel: string;
}

export interface TeachingJournalEntry {
  id: string;
  dateKey: string; // YYYY-MM-DD (WITA)
  dateLabel: string;
  classId: string;
  className: string;
  grade: number;
  chapterId: string;
  chapterNumber: number;
  chapterTitle: string;
  element: string;
  attendanceSummary: {
    hadir: number;
    izin: number;
    sakit: number;
    alpha: number;
    total: number;
  };
  activeStudents: JournalActiveStudent[];
  reflectionPulse: {
    sangatPaham: number;
    cukupPaham: number;
    perluPendampingan: number;
  };
  studentQuotes: string[];
  debateTopic: string;
  teacherNotes: string;
  followUpPlan: string;
  createdAt: string;
}

const TEACHING_JOURNAL_STORAGE_KEY = 'pak_guru_asari_teaching_journals_v1';

export function loadTeachingJournals(): TeachingJournalEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(TEACHING_JOURNAL_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item) => item && typeof item === 'object' && typeof item.chapterTitle === 'string')
      .slice(0, 120);
  } catch {
    return [];
  }
}

export function saveTeachingJournals(entries: TeachingJournalEntry[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      TEACHING_JOURNAL_STORAGE_KEY,
      JSON.stringify(entries.slice(0, 120))
    );
  } catch {
    // ignore storage quota errors
  }
}
