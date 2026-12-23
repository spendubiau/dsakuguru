import type { ClassRoster } from '../data/classroomData';

// Lightweight student access-code & local storage utilities.
// Kept separate from src/data/studentPortal.ts so the initial Portal Gateway,
// studentPortalCloud, and Ruang Guru App do not eagerly bundle curriculum/quiz data.

// Unambiguous uppercase alphanumeric characters (excludes 0/O, 1/I/L)
const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const STUDENT_CODES_STORAGE_KEY = 'smpn2biau_student_access_codes_v1';
const CUSTOM_TEACHER_NOTES_STORAGE_KEY = 'smpn2biau_student_custom_notes_v1';

export type StudentAccessCodeMap = Record<string, string>; // key: `${classId}__${studentId}` -> `B2U-XXXXXX`
export type StudentCustomNoteMap = Record<string, string>; // key: `${classId}__${studentId}` -> custom note

export function makeStudentCodeKey(classId: string, studentId: string): string {
  return `${classId}__${studentId}`;
}

export function normalizeAccessCode(raw: string): string {
  const upper = raw.trim().toUpperCase();
  const directMatch = upper.match(/B2U[-_\s]?([A-HJ-NP-Z2-9]{6})/);
  if (directMatch) {
    return `B2U-${directMatch[1]}`;
  }
  const cleaned = upper.replace(/[^A-Z0-9]/g, '');
  if (cleaned.startsWith('B2U') && cleaned.length === 9) {
    return `B2U-${cleaned.slice(3)}`;
  }
  if (cleaned.length === 6) {
    return `B2U-${cleaned}`;
  }
  return upper;
}

export function isValidStudentAccessCodeFormat(code: string): boolean {
  return /^B2U-[A-HJ-NP-Z2-9]{6}$/.test(code);
}

export function generateRandomAccessCode(existingCodes: Set<string>): string {
  for (let attempt = 0; attempt < 120; attempt++) {
    let suffix = '';
    const rand = new Uint32Array(6);
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
      crypto.getRandomValues(rand);
      for (let i = 0; i < 6; i++) {
        suffix += CODE_ALPHABET[rand[i] % CODE_ALPHABET.length];
      }
    } else {
      for (let i = 0; i < 6; i++) {
        suffix += CODE_ALPHABET[Math.floor(Math.random() * CODE_ALPHABET.length)];
      }
    }
    const candidate = `B2U-${suffix}`;
    if (!existingCodes.has(candidate)) {
      existingCodes.add(candidate);
      return candidate;
    }
  }
  return `B2U-${Date.now().toString(36).toUpperCase().slice(-6)}`;
}

export function loadStudentAccessCodes(): StudentAccessCodeMap {
  try {
    const raw = window.localStorage.getItem(STUDENT_CODES_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as StudentAccessCodeMap) : {};
  } catch {
    return {};
  }
}

export function saveStudentAccessCodes(map: StudentAccessCodeMap): void {
  try {
    window.localStorage.setItem(STUDENT_CODES_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore storage quota errors
  }
}

export function ensureAccessCodesForRosters(
  rosters: ClassRoster[],
  currentMap: StudentAccessCodeMap
): { map: StudentAccessCodeMap; changed: boolean } {
  const next: StudentAccessCodeMap = { ...currentMap };
  const used = new Set<string>(Object.values(next).filter(isValidStudentAccessCodeFormat));
  let changed = false;

  for (const roster of rosters) {
    for (const st of roster.students) {
      const key = makeStudentCodeKey(roster.id, st.id);
      const existing = next[key];
      if (!existing || !isValidStudentAccessCodeFormat(existing)) {
        next[key] = generateRandomAccessCode(used);
        changed = true;
      }
    }
  }

  return { map: next, changed };
}

export function loadStudentCustomNotes(): StudentCustomNoteMap {
  try {
    const raw = window.localStorage.getItem(CUSTOM_TEACHER_NOTES_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as StudentCustomNoteMap) : {};
  } catch {
    return {};
  }
}

export function saveStudentCustomNotes(map: StudentCustomNoteMap): void {
  try {
    window.localStorage.setItem(CUSTOM_TEACHER_NOTES_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // ignore
  }
}
