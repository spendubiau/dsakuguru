import { getWitaDateKey } from '../lib/witaTime';

export type AttendanceStatus = 'belum' | 'hadir' | 'izin' | 'sakit' | 'alpha';

export interface StudentEntry {
  id: string;
  number: number;
  name: string;
}

export interface ClassRoster {
  id: string;
  className: string; // e.g. "7A", "7B", "8A", "9A"
  grade: 7 | 8 | 9;
  students: StudentEntry[];
}

export interface DailyAttendanceRecord {
  classId: string;
  date: string; // YYYY-MM-DD
  statuses: Record<string, AttendanceStatus>;
  updatedAt: string;
}

const ROSTERS_STORAGE_KEY = 'joe_asari_class_rosters_v1';
const ATTENDANCE_STORAGE_KEY = 'joe_asari_attendance_v1';

export function getTodayDateKey(): string {
  return getWitaDateKey();
}

export function normalizeClassName(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/KELAS/gi, '')
    .replace(/[^A-Z0-9]/g, '')
    .trim();
}

function makeStudents(prefix: string, names: string[]): StudentEntry[] {
  return names.map((name, idx) => ({
    id: `${prefix}-s${idx + 1}`,
    number: idx + 1,
    name,
  }));
}

export const DEFAULT_CLASS_ROSTERS: ClassRoster[] = [
  {
    id: 'kelas-7a',
    className: '7A',
    grade: 7,
    students: makeStudents('7a', [
      'Ahmad Fauzan',
      'Aisyah Putri Ramadhani',
      'Andi Muhammad Rizky',
      'Citra Lestari',
      'Dimas Pratama',
      'Fadilah Nurul Hikmah',
      'Muhammad Alif Saputra',
      'Nabila Azzahra',
      'Rafi Akbar',
      'Siti Nurhaliza',
    ]),
  },
  {
    id: 'kelas-7b',
    className: '7B',
    grade: 7,
    students: makeStudents('7b', [
      'Ardiansyah Putra',
      'Bunga Rahmawati',
      'Fajar Ramadhan',
      'Indah Permatasari',
      'M. Iqbal Hidayat',
      'Nadia Safitri',
      'Reza Mahendra',
      'Salwa Khairunnisa',
      'Taufik Hidayat',
      'Zahra Amalia',
    ]),
  },
  {
    id: 'kelas-8a',
    className: '8A',
    grade: 8,
    students: makeStudents('8a', [
      'Alifia Nur Fadillah',
      'Bagas Setiawan',
      'Dinda Ayu Lestari',
      'Farhan Maulana',
      'Gita Wulandari',
      'Ilham Kurniawan',
      'Mutiara Syafira',
      'Rizki Aditya',
      'Syifa Oktaviani',
      'Wahyu Nugroho',
    ]),
  },
  {
    id: 'kelas-9a',
    className: '9A',
    grade: 9,
    students: makeStudents('9a', [
      'Adinda Puspita',
      'Bayu Saputra',
      'Dewi Kartika',
      'Fikri Ramadhan',
      'Hana Salsabila',
      'Muhammad Rafli',
      'Putri Aulia',
      'Rendra Wijaya',
      'Tiara Anggraini',
      'Yusuf Pratama',
    ]),
  },
];

export function loadClassRosters(): ClassRoster[] {
  try {
    const raw = window.localStorage.getItem(ROSTERS_STORAGE_KEY);
    if (!raw) return DEFAULT_CLASS_ROSTERS;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return DEFAULT_CLASS_ROSTERS;
    return parsed;
  } catch {
    return DEFAULT_CLASS_ROSTERS;
  }
}

export function saveClassRosters(rosters: ClassRoster[]): void {
  try {
    window.localStorage.setItem(ROSTERS_STORAGE_KEY, JSON.stringify(rosters));
  } catch {
    // ignore storage quota errors
  }
}

export function loadAttendanceMap(): Record<string, DailyAttendanceRecord> {
  try {
    const raw = window.localStorage.getItem(ATTENDANCE_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveAttendanceMap(map: Record<string, DailyAttendanceRecord>): void {
  try {
    window.localStorage.setItem(ATTENDANCE_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage quota errors
  }
}

export function getAttendanceRecordKey(classId: string, dateKey = getTodayDateKey()): string {
  return `${classId}__${dateKey}`;
}

export function findClassByQuery(
  rosters: ClassRoster[],
  query: string
): ClassRoster | undefined {
  const norm = normalizeClassName(query);
  if (!norm) return rosters[0];
  return (
    rosters.find((r) => normalizeClassName(r.className) === norm) ??
    rosters.find((r) => normalizeClassName(r.className).includes(norm)) ??
    rosters.find((r) => norm.includes(normalizeClassName(r.className)))
  );
}

export function findStudentInRoster(
  roster: ClassRoster,
  query: string
): StudentEntry | undefined {
  const q = query.trim().toLowerCase();
  if (!q) return undefined;

  // Check if teacher/student gave an attendance number (e.g., "1", "nomor 3")
  const numMatch = q.match(/\b(\d{1,2})\b/);
  if (numMatch) {
    const num = Number(numMatch[1]);
    const byNum = roster.students.find((s) => s.number === num);
    if (byNum && q.replace(/[^a-z]/g, '').length <= 6) {
      return byNum;
    }
  }

  // Exact or substring match
  const exact = roster.students.find((s) => s.name.toLowerCase() === q);
  if (exact) return exact;

  const partial = roster.students.find((s) => s.name.toLowerCase().includes(q));
  if (partial) return partial;

  // Token match (first name / nickname)
  const tokens = q.split(/\s+/).filter((t) => t.length >= 2);
  let bestStudent: StudentEntry | undefined;
  let bestScore = 0;
  for (const student of roster.students) {
    const sLower = student.name.toLowerCase();
    let score = 0;
    for (const token of tokens) {
      if (sLower.includes(token)) score += token.length;
    }
    if (score > bestScore) {
      bestScore = score;
      bestStudent = student;
    }
  }
  return bestScore >= 3 ? bestStudent : undefined;
}

export function computeAttendanceCounts(
  roster: ClassRoster,
  statuses: Record<string, AttendanceStatus>
) {
  let hadir = 0;
  let izin = 0;
  let sakit = 0;
  let alpha = 0;
  let belum = 0;
  for (const s of roster.students) {
    const st = statuses[s.id] ?? 'belum';
    if (st === 'hadir') hadir++;
    else if (st === 'izin') izin++;
    else if (st === 'sakit') sakit++;
    else if (st === 'alpha') alpha++;
    else belum++;
  }
  return { total: roster.students.length, hadir, izin, sakit, alpha, belum };
}
