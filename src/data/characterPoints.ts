import type { ClassRoster } from './classroomData';

export type CharacterBadgeId =
  | 'beriman'
  | 'berkebinekaan'
  | 'gotong_royong'
  | 'mandiri'
  | 'bernalar_kritis'
  | 'kreatif';

export interface CharacterBadgeMeta {
  id: CharacterBadgeId;
  label: string;
  shortLabel: string;
  silaRef: string;
  description: string;
  accentText: string;
  accentBg: string;
  accentBorder: string;
}

export const PANCASILA_CHARACTER_BADGES: CharacterBadgeMeta[] = [
  {
    id: 'beriman',
    label: 'Beriman & Berakhlak Mulia',
    shortLabel: 'Berakhlak',
    silaRef: 'Sila 1',
    description: 'Memimpin doa, jujur, santun, dan menghormati guru serta teman.',
    accentText: 'text-amber-300',
    accentBg: 'bg-amber-500/15',
    accentBorder: 'border-amber-400/40',
  },
  {
    id: 'berkebinekaan',
    label: 'Berkebinekaan Global',
    shortLabel: 'Toleransi',
    silaRef: 'Sila 2 & 3',
    description: 'Menghargai perbedaan suku, agama, budaya daerah Buol, dan pendapat teman.',
    accentText: 'text-rose-300',
    accentBg: 'bg-rose-500/15',
    accentBorder: 'border-rose-400/40',
  },
  {
    id: 'gotong_royong',
    label: 'Gotong Royong',
    shortLabel: 'Gotong Royong',
    silaRef: 'Sila 3 & 5',
    description: 'Aktif membantu teman, kompak dalam kerja kelompok, dan peduli kelas.',
    accentText: 'text-emerald-300',
    accentBg: 'bg-emerald-500/15',
    accentBorder: 'border-emerald-400/40',
  },
  {
    id: 'mandiri',
    label: 'Mandiri & Disiplin',
    shortLabel: 'Mandiri',
    silaRef: 'Sila 2 & 5',
    description: 'Berani maju ke depan kelas, bertanggung jawab, dan tepat waktu.',
    accentText: 'text-sky-300',
    accentBg: 'bg-sky-500/15',
    accentBorder: 'border-sky-400/40',
  },
  {
    id: 'bernalar_kritis',
    label: 'Bernalar Kritis',
    shortLabel: 'Kritis',
    silaRef: 'Sila 4',
    description: 'Menjawab pertanyaan HOTS, memberi argumen logis, dan aktif bermusyawarah.',
    accentText: 'text-indigo-300',
    accentBg: 'bg-indigo-500/15',
    accentBorder: 'border-indigo-400/40',
  },
  {
    id: 'kreatif',
    label: 'Kreatif & Solutif',
    shortLabel: 'Kreatif',
    silaRef: 'Sila 4 & 5',
    description: 'Mengusulkan ide segar dan solusi nyata untuk masalah di sekolah.',
    accentText: 'text-teal-300',
    accentBg: 'bg-teal-500/15',
    accentBorder: 'border-teal-400/40',
  },
];

export function getCharacterBadgeMeta(badgeId: CharacterBadgeId): CharacterBadgeMeta {
  return (
    PANCASILA_CHARACTER_BADGES.find((b) => b.id === badgeId) ?? PANCASILA_CHARACTER_BADGES[4]
  );
}

export function resolveCharacterBadgeId(raw?: string): CharacterBadgeId {
  const q = String(raw || '')
    .toLowerCase()
    .trim();
  if (/iman|akhlak|doa|jujur|sopan|santun|ibadah/.test(q)) return 'beriman';
  if (/bineka|bhinneka|toleran|budaya|buol|hormat|beda/.test(q)) return 'berkebinekaan';
  if (/gotong|royong|bantu|tolong|kelompok|kompak|peduli|kerjasama/.test(q)) return 'gotong_royong';
  if (/mandiri|disiplin|tanggung|berani|maju|inisiatif/.test(q)) return 'mandiri';
  if (/kreatif|ide|solusi|karya|inovasi/.test(q)) return 'kreatif';
  return 'bernalar_kritis';
}

export interface StudentPointEvent {
  id: string;
  classId: string;
  className: string;
  studentId: string;
  studentName: string;
  points: number;
  badgeId: CharacterBadgeId;
  reason: string;
  dateKey: string; // YYYY-MM-DD (WITA)
  createdAt: string; // ISO string
  awardedBy: 'joe' | 'jora' | 'guru';
}

export interface StudentCharacterSummary {
  studentId: string;
  studentNumber: number;
  studentName: string;
  classId: string;
  className: string;
  totalPoints: number;
  eventCount: number;
  badges: Record<CharacterBadgeId, number>;
  topBadgeId: CharacterBadgeId | null;
  lastReason: string;
  lastDateKey: string;
}

const CHARACTER_POINTS_STORAGE_KEY = 'pak_guru_asari_character_points_v1';

export function loadCharacterPointEvents(): StudentPointEvent[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(CHARACTER_POINTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item) => item && typeof item === 'object' && typeof item.studentName === 'string')
      .slice(0, 600);
  } catch {
    return [];
  }
}

export function saveCharacterPointEvents(events: StudentPointEvent[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      CHARACTER_POINTS_STORAGE_KEY,
      JSON.stringify(events.slice(0, 600))
    );
  } catch {
    // ignore storage quota error
  }
}

export function buildCharacterLeaderboard(
  rosters: ClassRoster[],
  events: StudentPointEvent[],
  filterClassId: string = 'ALL'
): StudentCharacterSummary[] {
  const targetRosters =
    filterClassId === 'ALL' ? rosters : rosters.filter((r) => r.id === filterClassId);

  const summaryMap = new Map<string, StudentCharacterSummary>();

  targetRosters.forEach((roster) => {
    roster.students.forEach((student) => {
      const key = `${roster.id}::${student.id}`;
      summaryMap.set(key, {
        studentId: student.id,
        studentNumber: student.number,
        studentName: student.name,
        classId: roster.id,
        className: roster.className,
        totalPoints: 0,
        eventCount: 0,
        badges: {
          beriman: 0,
          berkebinekaan: 0,
          gotong_royong: 0,
          mandiri: 0,
          bernalar_kritis: 0,
          kreatif: 0,
        },
        topBadgeId: null,
        lastReason: '',
        lastDateKey: '',
      });
    });
  });

  events.forEach((ev) => {
    if (filterClassId !== 'ALL' && ev.classId !== filterClassId) return;
    const key = `${ev.classId}::${ev.studentId}`;
    let entry = summaryMap.get(key);
    if (!entry) {
      entry = {
        studentId: ev.studentId,
        studentNumber: 0,
        studentName: ev.studentName,
        classId: ev.classId,
        className: ev.className,
        totalPoints: 0,
        eventCount: 0,
        badges: {
          beriman: 0,
          berkebinekaan: 0,
          gotong_royong: 0,
          mandiri: 0,
          bernalar_kritis: 0,
          kreatif: 0,
        },
        topBadgeId: null,
        lastReason: '',
        lastDateKey: '',
      };
      summaryMap.set(key, entry);
    }
    entry.totalPoints += Number(ev.points) || 0;
    entry.eventCount += 1;
    entry.badges[ev.badgeId] = (entry.badges[ev.badgeId] || 0) + 1;
    if (!entry.lastDateKey || ev.createdAt >= entry.lastDateKey) {
      entry.lastReason = ev.reason;
      entry.lastDateKey = ev.dateKey;
    }
  });

  const list = Array.from(summaryMap.values()).map((entry) => {
    let topBadge: CharacterBadgeId | null = null;
    let bestCount = 0;
    (Object.entries(entry.badges) as [CharacterBadgeId, number][]).forEach(([bId, cnt]) => {
      if (cnt > bestCount) {
        bestCount = cnt;
        topBadge = bId;
      }
    });
    return { ...entry, topBadgeId: topBadge };
  });

  return list.sort(
    (a, b) =>
      b.totalPoints - a.totalPoints ||
      b.eventCount - a.eventCount ||
      a.className.localeCompare(b.className, 'id-ID') ||
      a.studentNumber - b.studentNumber
  );
}
