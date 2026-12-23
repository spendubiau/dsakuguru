import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  type User,
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  getDoc,
  getDocFromServer,
  setDoc,
  updateDoc,
  collection,
  addDoc,
  getDocs,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import type {
  AttendanceStatus,
  ClassRoster,
  DailyAttendanceRecord,
} from '../data/classroomData';
import type { CharacterBadgeId, StudentPointEvent } from '../data/characterPoints';
import type { TeachingJournalEntry } from '../data/teachingJournal';
import {
  inferEducationLevelFromText,
  inferSubjectIdFromName,
  type EducationLevel,
  type SubjectId,
} from '../data/subjectCatalog';
import type {
  FormativeAssessmentRecord,
  FormativeSourceType,
  KktpMasteryLevel,
  SummativeAssessmentRecord,
} from '../data/teacherGradebook';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export const ADMIN_EMAIL = 'www.asari.im@gmail.com';

export function isAdminUser(user: User | null | undefined): boolean {
  if (!user || !user.email) return false;
  return Boolean(user.emailVerified) && user.email.trim().toLowerCase() === ADMIN_EMAIL;
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Startup connectivity test mandated by Firebase SDK guidelines
async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export interface ParsedAuthError {
  code: string;
  message: string;
  isPopupIssue: boolean;
  isSilentCancel: boolean;
}

export function parseGoogleAuthError(error: unknown): ParsedAuthError {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code || '')
      : '';
  const rawMessage = error instanceof Error ? error.message : String(error);

  if (code === 'auth/cancelled-popup-request' || rawMessage.includes('cancelled-popup-request')) {
    return {
      code: 'auth/cancelled-popup-request',
      message: 'Permintaan masuk sebelumnya sedang diproses. Silakan selesaikan jendela login Google yang terbuka.',
      isPopupIssue: true,
      isSilentCancel: true,
    };
  }

  if (code === 'auth/popup-closed-by-user' || rawMessage.includes('popup-closed-by-user')) {
    return {
      code: 'auth/popup-closed-by-user',
      message:
        'Jendela login Google ditutup sebelum selesai (atau otomatis tertutup di tampilan preview). Klik "Coba Masuk Lagi", atau klik "Buka di Tab Baru" agar login Google tidak terhalang popup browser.',
      isPopupIssue: true,
      isSilentCancel: false,
    };
  }

  if (code === 'auth/popup-blocked' || rawMessage.includes('popup-blocked')) {
    return {
      code: 'auth/popup-blocked',
      message:
        'Browser memblokir jendela login Google. Izinkan popup pada browser Anda atau buka aplikasi di Tab Baru lalu klik Masuk.',
      isPopupIssue: true,
      isSilentCancel: false,
    };
  }

  if (code === 'auth/network-request-failed' || rawMessage.includes('network-request-failed')) {
    return {
      code: 'auth/network-request-failed',
      message: 'Koneksi internet sedang terputus. Periksa jaringan Anda lalu coba masuk kembali.',
      isPopupIssue: false,
      isSilentCancel: false,
    };
  }

  if (code === 'auth/unauthorized-domain' || rawMessage.includes('unauthorized-domain')) {
    return {
      code: 'auth/unauthorized-domain',
      message:
        'Domain ini belum terdaftar di Firebase Auth. Silakan buka aplikasi melalui alamat preview resmi AI Studio.',
      isPopupIssue: false,
      isSilentCancel: false,
    };
  }

  return {
    code: code || 'auth/unknown',
    message: `Tidak dapat masuk dengan akun Google saat ini (${code || 'silakan coba lagi'}). Dashboard Admin tetap dapat digunakan dalam mode lokal.`,
    isPopupIssue: false,
    isSilentCancel: false,
  };
}

let pendingSignInPromise: Promise<User> | null = null;

export async function signInWithGoogle(): Promise<User> {
  if (pendingSignInPromise) {
    return pendingSignInPromise;
  }

  pendingSignInPromise = signInWithPopup(auth, googleProvider)
    .then((result) => result.user)
    .finally(() => {
      pendingSignInPromise = null;
    });

  return pendingSignInPromise;
}

export async function signOutTeacher(): Promise<void> {
  await signOut(auth);
}

export { onAuthStateChanged, type User };

// ==================== ADMIN PROFILE & SCHOOL SETTINGS ====================

export interface AdminSchoolSettings {
  teacherName: string;
  schoolName: string;
  educationLevel?: EducationLevel;
  subjectId?: SubjectId;
  subjectName: string;
  academicYear: string;
  activeSemester: 'Ganjil' | 'Genap';
  announcement: string;
  defaultSlideRole: 'slide_assistant' | 'joe_presenter';
  autoSyncDefault: boolean;
  hideControlDockOnStart: boolean;
  updatedAt?: Date | null;
}

const ADMIN_SETTINGS_STORAGE_KEY = 'pak_guru_asari_admin_settings_v1';
const ADMIN_PIN_STORAGE_KEY = 'pak_guru_asari_admin_pin_v1';
const ADMIN_SETTINGS_COLLECTION = 'adminSettings';

export const DEFAULT_ADMIN_SETTINGS: AdminSchoolSettings = {
  teacherName: 'Pak Guru Asari',
  schoolName: 'SMPN 2 BIAU',
  educationLevel: 'SMP',
  subjectId: 'pendidikan_pancasila',
  subjectName: 'Pendidikan Pancasila (Kurikulum Merdeka Fase D)',
  academicYear: '2025/2026',
  activeSemester: 'Ganjil',
  announcement:
    'Anak-anak hebat SMPN 2 BIAU, siapkan buku catatan dan aktiflah berdiskusi bersama Pak Guru Asari!',
  defaultSlideRole: 'slide_assistant',
  autoSyncDefault: true,
  hideControlDockOnStart: true,
  updatedAt: null,
};

function normalizeLegacySchoolName(raw: unknown): string {
  const cleaned = String(raw || DEFAULT_ADMIN_SETTINGS.schoolName).trim();
  if (!cleaned || /^smp\s+negeri\s+2\s+biau$/i.test(cleaned) || /^smpn\s+2\s+biau$/i.test(cleaned)) {
    return 'SMPN 2 BIAU';
  }
  return cleaned.slice(0, 120);
}

function normalizeEducationLevel(raw: unknown, fallbackText: string): EducationLevel {
  if (raw === 'SD' || raw === 'SMP' || raw === 'SMA' || raw === 'SMK') return raw;
  return inferEducationLevelFromText(fallbackText);
}

export function loadLocalAdminSettings(): AdminSchoolSettings {
  if (typeof window === 'undefined') return DEFAULT_ADMIN_SETTINGS;
  try {
    const raw = window.localStorage.getItem(ADMIN_SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_ADMIN_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AdminSchoolSettings>;
    const subjectName = String(parsed.subjectName || DEFAULT_ADMIN_SETTINGS.subjectName).slice(
      0,
      100
    );
    const schoolName = normalizeLegacySchoolName(parsed.schoolName);
    const educationLevel = normalizeEducationLevel(
      parsed.educationLevel,
      `${subjectName} ${schoolName}`
    );
    const subjectId: SubjectId =
      parsed.subjectId && typeof parsed.subjectId === 'string'
        ? (parsed.subjectId as SubjectId)
        : inferSubjectIdFromName(subjectName);
    return {
      teacherName: String(parsed.teacherName || DEFAULT_ADMIN_SETTINGS.teacherName).slice(0, 80),
      schoolName,
      educationLevel,
      subjectId,
      subjectName,
      academicYear: String(parsed.academicYear || DEFAULT_ADMIN_SETTINGS.academicYear).slice(0, 30),
      activeSemester: parsed.activeSemester === 'Genap' ? 'Genap' : 'Ganjil',
      announcement: String(parsed.announcement ?? DEFAULT_ADMIN_SETTINGS.announcement)
        .replace(/SMP NEGERI 2 BIAU/gi, 'SMPN 2 BIAU')
        .slice(0, 300),
      defaultSlideRole:
        parsed.defaultSlideRole === 'joe_presenter' ? 'joe_presenter' : 'slide_assistant',
      autoSyncDefault:
        typeof parsed.autoSyncDefault === 'boolean'
          ? parsed.autoSyncDefault
          : DEFAULT_ADMIN_SETTINGS.autoSyncDefault,
      hideControlDockOnStart:
        typeof parsed.hideControlDockOnStart === 'boolean'
          ? parsed.hideControlDockOnStart
          : DEFAULT_ADMIN_SETTINGS.hideControlDockOnStart,
      updatedAt: parsed.updatedAt ? new Date(parsed.updatedAt) : null,
    };
  } catch {
    return DEFAULT_ADMIN_SETTINGS;
  }
}

export function saveLocalAdminSettings(settings: AdminSchoolSettings): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      ADMIN_SETTINGS_STORAGE_KEY,
      JSON.stringify({ ...settings, updatedAt: new Date().toISOString() })
    );
  } catch {
    // ignore storage quota errors
  }
}

export function loadLocalAdminPin(): string {
  if (typeof window === 'undefined') return '';
  try {
    return window.localStorage.getItem(ADMIN_PIN_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function saveLocalAdminPin(pin: string): void {
  if (typeof window === 'undefined') return;
  try {
    const cleaned = pin.replace(/\D/g, '').slice(0, 6);
    if (!cleaned) {
      window.localStorage.removeItem(ADMIN_PIN_STORAGE_KEY);
    } else {
      window.localStorage.setItem(ADMIN_PIN_STORAGE_KEY, cleaned);
    }
  } catch {
    // ignore
  }
}

export async function loadCloudAdminSettings(): Promise<AdminSchoolSettings | null> {
  const uid = auth.currentUser?.uid;
  if (!uid) return null;
  const path = `${ADMIN_SETTINGS_COLLECTION}/${uid}`;
  try {
    const snap = await getDoc(doc(db, ADMIN_SETTINGS_COLLECTION, uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    const subjectName = String(data.subjectName || DEFAULT_ADMIN_SETTINGS.subjectName).slice(
      0,
      100
    );
    const schoolName = normalizeLegacySchoolName(data.schoolName);
    const localSaved = loadLocalAdminSettings();
    const educationLevel = normalizeEducationLevel(
      localSaved.educationLevel,
      `${subjectName} ${schoolName}`
    );
    const subjectId = inferSubjectIdFromName(subjectName);
    return {
      teacherName: String(data.teacherName || DEFAULT_ADMIN_SETTINGS.teacherName).slice(0, 80),
      schoolName,
      educationLevel,
      subjectId,
      subjectName,
      academicYear: String(data.academicYear || DEFAULT_ADMIN_SETTINGS.academicYear).slice(0, 30),
      activeSemester: data.activeSemester === 'Genap' ? 'Genap' : 'Ganjil',
      announcement: String(data.announcement || '')
        .replace(/SMP NEGERI 2 BIAU/gi, 'SMPN 2 BIAU')
        .slice(0, 300),
      defaultSlideRole:
        data.defaultSlideRole === 'joe_presenter' ? 'joe_presenter' : 'slide_assistant',
      autoSyncDefault: Boolean(data.autoSyncDefault),
      hideControlDockOnStart: Boolean(data.hideControlDockOnStart),
      updatedAt: data.updatedAt instanceof Timestamp ? data.updatedAt.toDate() : null,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveCloudAdminSettings(settings: AdminSchoolSettings): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('Masuk akun Google terlebih dahulu untuk menyinkronkan pengaturan ke Cloud.');
  }
  const path = `${ADMIN_SETTINGS_COLLECTION}/${uid}`;
  const ref = doc(db, ADMIN_SETTINGS_COLLECTION, uid);

  const sanitizedCore = {
    teacherName: String(settings.teacherName || 'Pak Guru Asari').trim().slice(0, 80) || 'Pak Guru Asari',
    schoolName: String(settings.schoolName || 'SMPN 2 BIAU').trim().slice(0, 120) || 'SMPN 2 BIAU',
    subjectName:
      String(settings.subjectName || 'Pendidikan Pancasila').trim().slice(0, 100) ||
      'Pendidikan Pancasila',
    academicYear: String(settings.academicYear || '2025/2026').trim().slice(0, 30) || '2025/2026',
    activeSemester: settings.activeSemester === 'Genap' ? 'Genap' : 'Ganjil',
    announcement: String(settings.announcement || '').trim().slice(0, 300),
    defaultSlideRole:
      settings.defaultSlideRole === 'joe_presenter' ? 'joe_presenter' : 'slide_assistant',
    autoSyncDefault: Boolean(settings.autoSyncDefault),
    hideControlDockOnStart: Boolean(settings.hideControlDockOnStart),
    updatedAt: serverTimestamp(),
  };

  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await updateDoc(ref, sanitizedCore);
    } else {
      await setDoc(ref, {
        teacherId: uid,
        ...sanitizedCore,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// ==================== TEACHING SESSIONS ARCHIVE ====================

export interface SessionAnalysisResult {
  criticalThinkingScore: number;
  bloomCode: string;
  bloomLabel: string;
  summary: string;
  strengths: string[];
  improvementAreas: string[];
  pancasilaValues: string[];
}

export interface SavedTeachingSession {
  id: string;
  teacherId: string;
  chapterId: string;
  chapterTitle: string;
  grade: number;
  element: string;
  taskMode: string;
  turnCount: number;
  transcriptPreview: string;
  criticalThinkingScore: number;
  bloomCode: string;
  bloomLabel: string;
  summary: string;
  strengths: string[];
  improvementAreas: string[];
  pancasilaValues: string[];
  createdAt: Date | null;
}

const SESSIONS_COLLECTION = 'teachingSessions';

export async function saveTeachingSession(input: {
  chapterId: string;
  chapterTitle: string;
  grade: number;
  element: string;
  taskMode: string;
  turnCount: number;
  transcriptPreview: string;
  analysis?: SessionAnalysisResult | null;
}): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('Silakan masuk dengan akun Google terlebih dahulu untuk menyimpan sesi.');
  }

  // Defensive payload clamping strictly adhering to firebase-blueprint.json & firestore.rules
  const sanitizeList = (list: string[] | undefined): string[] =>
    (list ?? [])
      .slice(0, 6)
      .map((item) => String(item).trim().slice(0, 260))
      .filter((item) => item.length > 0);

  const payload = {
    teacherId: uid,
    chapterId: String(input.chapterId).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40) || 'k7-bab1',
    chapterTitle: String(input.chapterTitle).trim().slice(0, 180),
    grade: Math.max(7, Math.min(9, Math.round(Number(input.grade) || 7))),
    element: String(input.element).trim().slice(0, 60),
    taskMode: String(input.taskMode).trim().slice(0, 40),
    turnCount: Math.max(0, Math.min(500, Math.round(Number(input.turnCount) || 0))),
    transcriptPreview: String(input.transcriptPreview).trim().slice(0, 2000),
    criticalThinkingScore: Math.max(
      0,
      Math.min(100, Math.round(Number(input.analysis?.criticalThinkingScore) || 0))
    ),
    bloomCode: String(input.analysis?.bloomCode || 'N/A').trim().slice(0, 10),
    bloomLabel: String(input.analysis?.bloomLabel || 'Belum dianalisis').trim().slice(0, 80),
    summary: String(input.analysis?.summary || 'Sesi mengajar tersimpan tanpa analisis AI.').trim().slice(0, 700),
    strengths: sanitizeList(input.analysis?.strengths),
    improvementAreas: sanitizeList(input.analysis?.improvementAreas),
    pancasilaValues: sanitizeList(input.analysis?.pancasilaValues),
    createdAt: serverTimestamp(),
  };

  try {
    const ref = await addDoc(collection(db, SESSIONS_COLLECTION), payload);
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, SESSIONS_COLLECTION);
  }
}

export async function loadTeacherSessions(): Promise<SavedTeachingSession[]> {
  const uid = auth.currentUser?.uid;
  if (!uid) return [];

  try {
    const q = query(
      collection(db, SESSIONS_COLLECTION),
      where('teacherId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(25)
    );
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => {
      const data = docSnap.data();
      const ts = data.createdAt instanceof Timestamp ? data.createdAt.toDate() : null;
      return {
        id: docSnap.id,
        teacherId: String(data.teacherId || uid),
        chapterId: String(data.chapterId || ''),
        chapterTitle: String(data.chapterTitle || ''),
        grade: Number(data.grade) || 7,
        element: String(data.element || 'Pancasila'),
        taskMode: String(data.taskMode || 'materi_lengkap'),
        turnCount: Number(data.turnCount) || 0,
        transcriptPreview: String(data.transcriptPreview || ''),
        criticalThinkingScore: Number(data.criticalThinkingScore) || 0,
        bloomCode: String(data.bloomCode || 'N/A'),
        bloomLabel: String(data.bloomLabel || ''),
        summary: String(data.summary || ''),
        strengths: Array.isArray(data.strengths) ? data.strengths.map(String) : [],
        improvementAreas: Array.isArray(data.improvementAreas)
          ? data.improvementAreas.map(String)
          : [],
        pancasilaValues: Array.isArray(data.pancasilaValues)
          ? data.pancasilaValues.map(String)
          : [],
        createdAt: ts,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, SESSIONS_COLLECTION);
  }
}

export async function deleteTeacherSession(sessionId: string): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  const path = `${SESSIONS_COLLECTION}/${sessionId}`;
  try {
    await deleteDoc(doc(db, SESSIONS_COLLECTION, sessionId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ==================== CLASS ROSTERS & DAILY ATTENDANCE (CLOUD FIRESTORE) ====================

const CLASS_ROSTERS_COLLECTION = 'classRosters';
const ATTENDANCE_RECORDS_COLLECTION = 'attendanceRecords';
const VALID_ATTENDANCE_STATUSES = new Set<AttendanceStatus>([
  'belum',
  'hadir',
  'izin',
  'sakit',
  'alpha',
]);

function sanitizeIdPart(raw: string, maxLen = 64): string {
  return String(raw || '')
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, maxLen) || 'item';
}

function makeRosterDocId(uid: string, classId: string): string {
  return `${sanitizeIdPart(uid, 56)}__${sanitizeIdPart(classId, 64)}`.slice(0, 128);
}

function makeAttendanceDocId(uid: string, classId: string, dateKey: string): string {
  return `${sanitizeIdPart(uid, 44)}__${sanitizeIdPart(classId, 56)}__${sanitizeIdPart(dateKey, 16)}`.slice(
    0,
    128
  );
}

export async function loadCloudClassRosters(): Promise<ClassRoster[]> {
  const uid = auth.currentUser?.uid;
  if (!uid || !auth.currentUser?.emailVerified) return [];

  try {
    const q = query(
      collection(db, CLASS_ROSTERS_COLLECTION),
      where('teacherId', '==', uid),
      limit(40)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((docSnap) => {
        const data = docSnap.data();
        const studentsRaw = Array.isArray(data.students) ? data.students : [];
        const students = studentsRaw
          .slice(0, 60)
          .map((st: Record<string, unknown>, idx: number) => ({
            id: sanitizeIdPart(String(st?.id || `s-${idx + 1}`), 64),
            number: Math.max(1, Math.min(60, Math.round(Number(st?.number) || idx + 1))),
            name: String(st?.name || `Siswa ${idx + 1}`).trim().slice(0, 100),
          }));
        const rawGrade = Math.round(Number(data.grade) || 7);
        const grade: 7 | 8 | 9 = rawGrade === 8 ? 8 : rawGrade === 9 ? 9 : 7;
        return {
          id: sanitizeIdPart(String(data.classId || docSnap.id), 64),
          className: String(data.className || '7A').trim().slice(0, 30),
          grade,
          students,
        };
      })
      .sort((a, b) => a.grade - b.grade || a.className.localeCompare(b.className, 'id-ID'));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, CLASS_ROSTERS_COLLECTION);
  }
}

export async function saveCloudClassRoster(roster: ClassRoster): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid || !auth.currentUser?.emailVerified) return;

  const cleanClassId = sanitizeIdPart(roster.id, 64);
  const docId = makeRosterDocId(uid, cleanClassId);
  const path = `${CLASS_ROSTERS_COLLECTION}/${docId}`;
  const ref = doc(db, CLASS_ROSTERS_COLLECTION, docId);

  const sanitizedStudents = (roster.students ?? []).slice(0, 60).map((s, idx) => ({
    id: sanitizeIdPart(s.id || `${cleanClassId}-s${idx + 1}`, 64),
    number: Math.max(1, Math.min(60, Math.round(Number(s.number) || idx + 1))),
    name: String(s.name || `Siswa ${idx + 1}`).trim().slice(0, 100) || `Siswa ${idx + 1}`,
  }));

  const coreFields = {
    className: String(roster.className || '7A').trim().slice(0, 30) || '7A',
    grade: Math.max(7, Math.min(9, Math.round(Number(roster.grade) || 7))),
    students: sanitizedStudents,
    updatedAt: serverTimestamp(),
  };

  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await updateDoc(ref, coreFields);
    } else {
      await setDoc(ref, {
        teacherId: uid,
        classId: cleanClassId,
        ...coreFields,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteCloudClassRoster(classId: string): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid || !auth.currentUser?.emailVerified) return;
  const docId = makeRosterDocId(uid, sanitizeIdPart(classId, 64));
  const path = `${CLASS_ROSTERS_COLLECTION}/${docId}`;
  try {
    await deleteDoc(doc(db, CLASS_ROSTERS_COLLECTION, docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function loadCloudAttendanceRecords(): Promise<Record<string, DailyAttendanceRecord>> {
  const uid = auth.currentUser?.uid;
  if (!uid || !auth.currentUser?.emailVerified) return {};

  try {
    const q = query(
      collection(db, ATTENDANCE_RECORDS_COLLECTION),
      where('teacherId', '==', uid),
      limit(360)
    );
    const snap = await getDocs(q);
    const result: Record<string, DailyAttendanceRecord> = {};
    for (const docSnap of snap.docs) {
      const data = docSnap.data();
      const classId = sanitizeIdPart(String(data.classId || ''), 64);
      const date = String(data.date || '');
      if (!classId || !/^\d{4}-\d{2}-\d{2}$/.test(date)) continue;
      const rawStatuses =
        data.statuses && typeof data.statuses === 'object'
          ? (data.statuses as Record<string, unknown>)
          : {};
      const statuses: Record<string, AttendanceStatus> = {};
      let count = 0;
      for (const [k, v] of Object.entries(rawStatuses)) {
        if (count >= 60) break;
        const st = String(v) as AttendanceStatus;
        if (VALID_ATTENDANCE_STATUSES.has(st)) {
          statuses[k] = st;
          count++;
        }
      }
      const updatedDate =
        data.updatedAt instanceof Timestamp ? data.updatedAt.toDate() : new Date();
      const recKey = `${classId}__${date}`;
      result[recKey] = {
        classId,
        date,
        statuses,
        updatedAt: updatedDate.toISOString(),
      };
    }
    return result;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, ATTENDANCE_RECORDS_COLLECTION);
  }
}

export async function saveCloudAttendanceRecord(record: DailyAttendanceRecord): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid || !auth.currentUser?.emailVerified) return;

  const cleanClassId = sanitizeIdPart(record.classId, 64);
  const cleanDate = String(record.date || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(cleanDate)) return;

  const docId = makeAttendanceDocId(uid, cleanClassId, cleanDate);
  const path = `${ATTENDANCE_RECORDS_COLLECTION}/${docId}`;
  const ref = doc(db, ATTENDANCE_RECORDS_COLLECTION, docId);

  const sanitizedStatuses: Record<string, AttendanceStatus> = {};
  let count = 0;
  for (const [studentId, status] of Object.entries(record.statuses ?? {})) {
    if (count >= 60) break;
    if (VALID_ATTENDANCE_STATUSES.has(status)) {
      sanitizedStatuses[sanitizeIdPart(studentId, 64)] = status;
      count++;
    }
  }

  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await updateDoc(ref, {
        statuses: sanitizedStatuses,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        teacherId: uid,
        classId: cleanClassId,
        date: cleanDate,
        statuses: sanitizedStatuses,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteCloudAttendanceRecord(
  classId: string,
  dateKey: string
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid || !auth.currentUser?.emailVerified) return;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return;
  const docId = makeAttendanceDocId(uid, sanitizeIdPart(classId, 64), dateKey);
  const path = `${ATTENDANCE_RECORDS_COLLECTION}/${docId}`;
  try {
    await deleteDoc(doc(db, ATTENDANCE_RECORDS_COLLECTION, docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ==================== CHARACTER POINTS & TEACHING JOURNALS (CLOUD FIRESTORE) ====================

const CHARACTER_POINTS_COLLECTION = 'characterPointEvents';
const TEACHING_JOURNALS_COLLECTION = 'teachingJournals';
const VALID_BADGE_IDS = new Set<CharacterBadgeId>([
  'beriman',
  'berkebinekaan',
  'gotong_royong',
  'mandiri',
  'bernalar_kritis',
  'kreatif',
]);

export async function loadCloudCharacterPointEvents(): Promise<StudentPointEvent[]> {
  const uid = auth.currentUser?.uid;
  if (!uid || !auth.currentUser?.emailVerified) return [];
  try {
    const q = query(
      collection(db, CHARACTER_POINTS_COLLECTION),
      where('teacherId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(300)
    );
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => {
      const data = docSnap.data();
      const rawBadge = String(data.badgeId || 'bernalar_kritis') as CharacterBadgeId;
      const badgeId: CharacterBadgeId = VALID_BADGE_IDS.has(rawBadge)
        ? rawBadge
        : 'bernalar_kritis';
      const rawAwardedBy = String(data.awardedBy || 'guru');
      const awardedBy: 'joe' | 'jora' | 'guru' =
        rawAwardedBy === 'joe' || rawAwardedBy === 'jora' ? rawAwardedBy : 'guru';
      const createdDate =
        data.createdAt instanceof Timestamp ? data.createdAt.toDate() : new Date();
      return {
        id: docSnap.id,
        classId: sanitizeIdPart(String(data.classId || 'kelas'), 64),
        className: String(data.className || '7A').slice(0, 30),
        studentId: sanitizeIdPart(String(data.studentId || 'siswa'), 64),
        studentName: String(data.studentName || 'Siswa').slice(0, 100),
        points: Math.max(1, Math.min(100, Math.round(Number(data.points) || 10))),
        badgeId,
        reason: String(data.reason || '').slice(0, 240),
        dateKey: String(data.dateKey || createdDate.toISOString().slice(0, 10)).slice(0, 10),
        awardedBy,
        createdAt: createdDate.toISOString(),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, CHARACTER_POINTS_COLLECTION);
  }
}

export async function saveCloudCharacterPointEvent(event: StudentPointEvent): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid || !auth.currentUser?.emailVerified) return;
  const docId = sanitizeIdPart(event.id, 128);
  const path = `${CHARACTER_POINTS_COLLECTION}/${docId}`;
  const cleanDateKey = /^\d{4}-\d{2}-\d{2}$/.test(event.dateKey)
    ? event.dateKey
    : new Date().toISOString().slice(0, 10);
  const badgeId: CharacterBadgeId = VALID_BADGE_IDS.has(event.badgeId)
    ? event.badgeId
    : 'bernalar_kritis';
  const awardedBy: 'joe' | 'jora' | 'guru' =
    event.awardedBy === 'joe' || event.awardedBy === 'jora' ? event.awardedBy : 'guru';
  try {
    await setDoc(doc(db, CHARACTER_POINTS_COLLECTION, docId), {
      teacherId: uid,
      classId: sanitizeIdPart(event.classId, 64),
      className: String(event.className || '7A').trim().slice(0, 30) || '7A',
      studentId: sanitizeIdPart(event.studentId, 64),
      studentName: String(event.studentName || 'Siswa').trim().slice(0, 100) || 'Siswa',
      points: Math.max(1, Math.min(100, Math.round(Number(event.points) || 10))),
      badgeId,
      reason: String(event.reason || '').trim().slice(0, 240),
      dateKey: cleanDateKey,
      awardedBy,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteCloudCharacterPointEvent(eventId: string): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid || !auth.currentUser?.emailVerified) return;
  const docId = sanitizeIdPart(eventId, 128);
  const path = `${CHARACTER_POINTS_COLLECTION}/${docId}`;
  try {
    await deleteDoc(doc(db, CHARACTER_POINTS_COLLECTION, docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function loadCloudTeachingJournals(): Promise<TeachingJournalEntry[]> {
  const uid = auth.currentUser?.uid;
  if (!uid || !auth.currentUser?.emailVerified) return [];
  try {
    const q = query(
      collection(db, TEACHING_JOURNALS_COLLECTION),
      where('teacherId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => {
      const data = docSnap.data();
      const createdDate =
        data.createdAt instanceof Timestamp ? data.createdAt.toDate() : new Date();
      const att = (data.attendanceSummary || {}) as Record<string, unknown>;
      const pulse = (data.reflectionPulse || {}) as Record<string, unknown>;
      const activeRaw = Array.isArray(data.activeStudents) ? data.activeStudents : [];
      return {
        id: docSnap.id,
        dateKey: String(data.dateKey || createdDate.toISOString().slice(0, 10)).slice(0, 10),
        dateLabel: String(data.dateLabel || '').slice(0, 60),
        classId: sanitizeIdPart(String(data.classId || 'kelas'), 64),
        className: String(data.className || '7A').slice(0, 30),
        grade: Math.max(7, Math.min(9, Math.round(Number(data.grade) || 7))),
        chapterId: sanitizeIdPart(String(data.chapterId || 'k7-bab1'), 40),
        chapterNumber: Math.max(1, Math.min(10, Math.round(Number(data.chapterNumber) || 1))),
        chapterTitle: String(data.chapterTitle || '').slice(0, 180),
        element: String(data.element || 'Pancasila').slice(0, 60),
        attendanceSummary: {
          hadir: Math.max(0, Math.min(100, Math.round(Number(att.hadir) || 0))),
          izin: Math.max(0, Math.min(100, Math.round(Number(att.izin) || 0))),
          sakit: Math.max(0, Math.min(100, Math.round(Number(att.sakit) || 0))),
          alpha: Math.max(0, Math.min(100, Math.round(Number(att.alpha) || 0))),
          total: Math.max(0, Math.min(100, Math.round(Number(att.total) || 0))),
        },
        activeStudents: activeRaw.slice(0, 12).map((st: Record<string, unknown>) => ({
          studentName: String(st?.studentName || 'Siswa').slice(0, 100),
          points: Math.max(0, Math.min(1000, Math.round(Number(st?.points) || 0))),
          badgeLabel: String(st?.badgeLabel || '').slice(0, 60),
        })),
        reflectionPulse: {
          sangatPaham: Math.max(0, Math.min(100, Math.round(Number(pulse.sangatPaham) || 0))),
          cukupPaham: Math.max(0, Math.min(100, Math.round(Number(pulse.cukupPaham) || 0))),
          perluPendampingan: Math.max(
            0,
            Math.min(100, Math.round(Number(pulse.perluPendampingan) || 0))
          ),
        },
        studentQuotes: Array.isArray(data.studentQuotes)
          ? data.studentQuotes.slice(0, 8).map((qText) => String(qText).slice(0, 260))
          : [],
        debateTopic: String(data.debateTopic || '').slice(0, 180),
        teacherNotes: String(data.teacherNotes || '').slice(0, 1000),
        followUpPlan: String(data.followUpPlan || '').slice(0, 600),
        createdAt: createdDate.toISOString(),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, TEACHING_JOURNALS_COLLECTION);
  }
}

export async function saveCloudTeachingJournal(entry: TeachingJournalEntry): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid || !auth.currentUser?.emailVerified) return;
  const docId = sanitizeIdPart(entry.id, 128);
  const path = `${TEACHING_JOURNALS_COLLECTION}/${docId}`;
  const ref = doc(db, TEACHING_JOURNALS_COLLECTION, docId);
  const cleanDateKey = /^\d{4}-\d{2}-\d{2}$/.test(entry.dateKey)
    ? entry.dateKey
    : new Date().toISOString().slice(0, 10);

  const mutableFields = {
    attendanceSummary: {
      hadir: Math.max(0, Math.min(100, Math.round(Number(entry.attendanceSummary.hadir) || 0))),
      izin: Math.max(0, Math.min(100, Math.round(Number(entry.attendanceSummary.izin) || 0))),
      sakit: Math.max(0, Math.min(100, Math.round(Number(entry.attendanceSummary.sakit) || 0))),
      alpha: Math.max(0, Math.min(100, Math.round(Number(entry.attendanceSummary.alpha) || 0))),
      total: Math.max(0, Math.min(100, Math.round(Number(entry.attendanceSummary.total) || 0))),
    },
    activeStudents: (entry.activeStudents ?? []).slice(0, 12).map((st) => ({
      studentName: String(st.studentName || 'Siswa').trim().slice(0, 100) || 'Siswa',
      points: Math.max(0, Math.min(1000, Math.round(Number(st.points) || 0))),
      badgeLabel: String(st.badgeLabel || '').trim().slice(0, 60),
    })),
    reflectionPulse: {
      sangatPaham: Math.max(0, Math.min(100, Math.round(Number(entry.reflectionPulse.sangatPaham) || 0))),
      cukupPaham: Math.max(0, Math.min(100, Math.round(Number(entry.reflectionPulse.cukupPaham) || 0))),
      perluPendampingan: Math.max(
        0,
        Math.min(100, Math.round(Number(entry.reflectionPulse.perluPendampingan) || 0))
      ),
    },
    studentQuotes: (entry.studentQuotes ?? [])
      .slice(0, 8)
      .map((s) => String(s).trim().slice(0, 260))
      .filter(Boolean),
    debateTopic: String(entry.debateTopic || '').trim().slice(0, 180),
    teacherNotes: String(entry.teacherNotes || '').trim().slice(0, 1000),
    followUpPlan: String(entry.followUpPlan || '').trim().slice(0, 600),
    updatedAt: serverTimestamp(),
  };

  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await updateDoc(ref, mutableFields);
    } else {
      await setDoc(ref, {
        teacherId: uid,
        dateKey: cleanDateKey,
        dateLabel: String(entry.dateLabel || cleanDateKey).trim().slice(0, 60) || cleanDateKey,
        classId: sanitizeIdPart(entry.classId, 64),
        className: String(entry.className || '7A').trim().slice(0, 30) || '7A',
        grade: Math.max(7, Math.min(9, Math.round(Number(entry.grade) || 7))),
        chapterId: sanitizeIdPart(entry.chapterId, 40),
        chapterNumber: Math.max(1, Math.min(10, Math.round(Number(entry.chapterNumber) || 1))),
        chapterTitle: String(entry.chapterTitle || 'Pendidikan Pancasila').trim().slice(0, 180) || 'Pendidikan Pancasila',
        element: String(entry.element || 'Pancasila').trim().slice(0, 60) || 'Pancasila',
        ...mutableFields,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteCloudTeachingJournal(journalId: string): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid || !auth.currentUser?.emailVerified) return;
  const docId = sanitizeIdPart(journalId, 128);
  const path = `${TEACHING_JOURNALS_COLLECTION}/${docId}`;
  try {
    await deleteDoc(doc(db, TEACHING_JOURNALS_COLLECTION, docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ==================== FORMATIVE & SUMMATIVE GRADEBOOK (CLOUD FIRESTORE) ====================

const FORMATIVE_COLLECTION = 'formativeAssessments';
const SUMMATIVE_COLLECTION = 'summativeAssessments';

const VALID_FORMATIVE_SOURCES = new Set<FormativeSourceType>([
  'game_tarik_tambang',
  'game_panjat_pinang',
  'game_makan_kerupuk',
  'game_balap_karung',
  'game_gebuk_bantal',
  'game_dayung_perahu',
  'game_balap_egrang',
  'game_kelereng_sendok',
  'game_paku_botol',
  'game_balap_bakiak',
  'kuis_singkat',
  'tanya_jawab',
  'diskusi_kelompok',
  'refleksi',
  'observasi',
]);

const VALID_KKTP_LEVELS = new Set<KktpMasteryLevel>([
  'perlu_bimbingan',
  'cukup',
  'baik',
  'sangat_baik',
]);

export async function loadCloudFormativeAssessments(): Promise<FormativeAssessmentRecord[]> {
  const uid = auth.currentUser?.uid;
  if (!uid || !auth.currentUser?.emailVerified) return [];
  try {
    const q = query(
      collection(db, FORMATIVE_COLLECTION),
      where('teacherId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(300)
    );
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => {
      const d = docSnap.data();
      const createdDate = d.createdAt instanceof Timestamp ? d.createdAt.toDate() : new Date();
      const rawSource = String(d.source || 'observasi') as FormativeSourceType;
      const rawKktp = String(d.kktpLevel || 'cukup') as KktpMasteryLevel;
      const rawGrade = Math.round(Number(d.grade) || 7);
      const grade: 7 | 8 | 9 = rawGrade === 8 ? 8 : rawGrade === 9 ? 9 : 7;
      const rawRecBy = String(d.recordedBy || 'guru');
      const recordedBy: 'otomatis_game' | 'guru' | 'joe' | 'jora' =
        rawRecBy === 'otomatis_game' || rawRecBy === 'joe' || rawRecBy === 'jora'
          ? rawRecBy
          : 'guru';

      return {
        id: docSnap.id,
        dateKey: String(d.dateKey || createdDate.toISOString().slice(0, 10)).slice(0, 10),
        classId: sanitizeIdPart(String(d.classId || 'kelas'), 64),
        className: String(d.className || '7A').slice(0, 30),
        grade,
        chapterId: sanitizeIdPart(String(d.chapterId || 'k7-bab1'), 40),
        chapterNumber: Math.max(1, Math.min(10, Math.round(Number(d.chapterNumber) || 1))),
        chapterTitle: String(d.chapterTitle || '').slice(0, 180),
        element: String(d.element || 'Pancasila').slice(0, 60),
        studentId: sanitizeIdPart(String(d.studentId || 'siswa'), 64),
        studentName: String(d.studentName || 'Siswa').slice(0, 100),
        source: VALID_FORMATIVE_SOURCES.has(rawSource) ? rawSource : 'observasi',
        kktpLevel: VALID_KKTP_LEVELS.has(rawKktp) ? rawKktp : 'cukup',
        isTuntas: Boolean(d.isTuntas),
        correctCount: Math.max(0, Math.min(20, Math.round(Number(d.correctCount) || 0))),
        totalQuestions: Math.max(0, Math.min(20, Math.round(Number(d.totalQuestions) || 0))),
        scorePercent: Math.max(0, Math.min(100, Math.round(Number(d.scorePercent) || 0))),
        weakIndicators: Array.isArray(d.weakIndicators)
          ? d.weakIndicators.slice(0, 6).map((x) => String(x).slice(0, 260))
          : [],
        strongIndicators: Array.isArray(d.strongIndicators)
          ? d.strongIndicators.slice(0, 6).map((x) => String(x).slice(0, 260))
          : [],
        observationNotes: String(d.observationNotes || '').slice(0, 400),
        recommendedAction: String(d.recommendedAction || '').slice(0, 400),
        recordedBy,
        createdAt: createdDate.toISOString(),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, FORMATIVE_COLLECTION);
  }
}

export async function saveCloudFormativeAssessment(record: FormativeAssessmentRecord): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid || !auth.currentUser?.emailVerified) return;
  const docId = sanitizeIdPart(record.id, 128);
  const path = `${FORMATIVE_COLLECTION}/${docId}`;
  const cleanDateKey = /^\d{4}-\d{2}-\d{2}$/.test(record.dateKey)
    ? record.dateKey
    : new Date().toISOString().slice(0, 10);

  const sanitizeArr = (arr: string[] | undefined): string[] =>
    (arr ?? [])
      .slice(0, 6)
      .map((s) => String(s).trim().slice(0, 260))
      .filter(Boolean);

  try {
    await setDoc(doc(db, FORMATIVE_COLLECTION, docId), {
      teacherId: uid,
      dateKey: cleanDateKey,
      classId: sanitizeIdPart(record.classId, 64),
      className: String(record.className || '7A').trim().slice(0, 30) || '7A',
      grade: Math.max(7, Math.min(9, Math.round(Number(record.grade) || 7))),
      chapterId: sanitizeIdPart(record.chapterId, 40),
      chapterNumber: Math.max(1, Math.min(10, Math.round(Number(record.chapterNumber) || 1))),
      chapterTitle: String(record.chapterTitle || 'Pendidikan Pancasila').trim().slice(0, 180) || 'Pendidikan Pancasila',
      element: String(record.element || 'Pancasila').trim().slice(0, 60) || 'Pancasila',
      studentId: sanitizeIdPart(record.studentId, 64),
      studentName: String(record.studentName || 'Siswa').trim().slice(0, 100) || 'Siswa',
      source: VALID_FORMATIVE_SOURCES.has(record.source) ? record.source : 'observasi',
      kktpLevel: VALID_KKTP_LEVELS.has(record.kktpLevel) ? record.kktpLevel : 'cukup',
      isTuntas: Boolean(record.isTuntas),
      correctCount: Math.max(0, Math.min(20, Math.round(Number(record.correctCount) || 0))),
      totalQuestions: Math.max(0, Math.min(20, Math.round(Number(record.totalQuestions) || 0))),
      scorePercent: Math.max(0, Math.min(100, Math.round(Number(record.scorePercent) || 0))),
      weakIndicators: sanitizeArr(record.weakIndicators),
      strongIndicators: sanitizeArr(record.strongIndicators),
      observationNotes: String(record.observationNotes || '').trim().slice(0, 400),
      recommendedAction: String(record.recommendedAction || '').trim().slice(0, 400),
      recordedBy:
        record.recordedBy === 'otomatis_game' ||
        record.recordedBy === 'joe' ||
        record.recordedBy === 'jora'
          ? record.recordedBy
          : 'guru',
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteCloudFormativeAssessment(recordId: string): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid || !auth.currentUser?.emailVerified) return;
  const docId = sanitizeIdPart(recordId, 128);
  const path = `${FORMATIVE_COLLECTION}/${docId}`;
  try {
    await deleteDoc(doc(db, FORMATIVE_COLLECTION, docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

function makeSummativeDocId(uid: string, recordId: string): string {
  return `${sanitizeIdPart(uid, 44)}__${sanitizeIdPart(recordId, 76)}`.slice(0, 128);
}

export async function loadCloudSummativeAssessments(): Promise<
  Record<string, SummativeAssessmentRecord>
> {
  const uid = auth.currentUser?.uid;
  if (!uid || !auth.currentUser?.emailVerified) return {};
  try {
    const q = query(
      collection(db, SUMMATIVE_COLLECTION),
      where('teacherId', '==', uid),
      limit(400)
    );
    const snap = await getDocs(q);
    const result: Record<string, SummativeAssessmentRecord> = {};
    for (const docSnap of snap.docs) {
      const d = docSnap.data();
      const classId = sanitizeIdPart(String(d.classId || 'kelas'), 64);
      const studentId = sanitizeIdPart(String(d.studentId || 'siswa'), 64);
      const semester: 1 | 2 = Number(d.semester) === 2 ? 2 : 1;
      const rawGrade = Math.round(Number(d.grade) || 7);
      const grade: 7 | 8 | 9 = rawGrade === 8 ? 8 : rawGrade === 9 ? 9 : 7;
      const localId = `${classId}__sem${semester}__${studentId}`;
      const rawScores =
        d.chapterScores && typeof d.chapterScores === 'object'
          ? (d.chapterScores as Record<string, unknown>)
          : {};
      const chapterScores: Record<string, number | null> = {};
      let cCount = 0;
      for (const [k, v] of Object.entries(rawScores)) {
        if (cCount >= 10) break;
        const n = Number(v);
        if (Number.isFinite(n) && n >= 0 && n <= 100) {
          chapterScores[k] = Math.round(n);
          cCount += 1;
        }
      }
      const decodeOpt = (v: unknown): number | null => {
        const n = Number(v);
        return Number.isFinite(n) && n >= 0 && n <= 100 ? Math.round(n) : null;
      };
      const updatedDate = d.updatedAt instanceof Timestamp ? d.updatedAt.toDate() : new Date();
      result[localId] = {
        id: localId,
        classId,
        className: String(d.className || '7A').slice(0, 30),
        grade,
        semester,
        academicYear: String(d.academicYear || '2025/2026').slice(0, 30),
        studentId,
        studentName: String(d.studentName || 'Siswa').slice(0, 100),
        chapterScores,
        projectScore: decodeOpt(d.projectScore),
        portfolioScore: decodeOpt(d.portfolioScore),
        performanceScore: decodeOpt(d.performanceScore),
        sasScore: decodeOpt(d.sasScore),
        customDescription: String(d.customDescription || '').slice(0, 500),
        updatedAt: updatedDate.toISOString(),
      };
    }
    return result;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, SUMMATIVE_COLLECTION);
  }
}

export async function saveCloudSummativeAssessment(
  record: SummativeAssessmentRecord
): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid || !auth.currentUser?.emailVerified) return;
  const docId = makeSummativeDocId(uid, record.id);
  const path = `${SUMMATIVE_COLLECTION}/${docId}`;
  const ref = doc(db, SUMMATIVE_COLLECTION, docId);

  const sanitizedChapterScores: Record<string, number> = {};
  let count = 0;
  for (const [chapId, val] of Object.entries(record.chapterScores ?? {})) {
    if (count >= 10) break;
    if (val !== null && val !== undefined && Number.isFinite(Number(val))) {
      sanitizedChapterScores[sanitizeIdPart(chapId, 40)] = Math.max(
        0,
        Math.min(100, Math.round(Number(val)))
      );
      count += 1;
    }
  }

  const encodeOpt = (v: number | null | undefined): number =>
    v !== null && v !== undefined && Number.isFinite(Number(v))
      ? Math.max(0, Math.min(100, Math.round(Number(v))))
      : -1;

  const mutableFields = {
    className: String(record.className || '7A').trim().slice(0, 30) || '7A',
    academicYear: String(record.academicYear || '2025/2026').trim().slice(0, 30) || '2025/2026',
    studentName: String(record.studentName || 'Siswa').trim().slice(0, 100) || 'Siswa',
    chapterScores: sanitizedChapterScores,
    projectScore: encodeOpt(record.projectScore),
    portfolioScore: encodeOpt(record.portfolioScore),
    performanceScore: encodeOpt(record.performanceScore),
    sasScore: encodeOpt(record.sasScore),
    customDescription: String(record.customDescription || '').trim().slice(0, 500),
    updatedAt: serverTimestamp(),
  };

  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await updateDoc(ref, mutableFields);
    } else {
      await setDoc(ref, {
        teacherId: uid,
        classId: sanitizeIdPart(record.classId, 64),
        grade: Math.max(7, Math.min(9, Math.round(Number(record.grade) || 7))),
        semester: record.semester === 2 ? 2 : 1,
        studentId: sanitizeIdPart(record.studentId, 64),
        ...mutableFields,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}



