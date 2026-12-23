import {
  collection,
  deleteDoc,
  doc,
  documentId,
  getDoc,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  startAfter,
  Timestamp,
  updateDoc,
  where,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';
import {
  auth,
  db,
  handleFirestoreError,
  loadLocalAdminSettings,
  OperationType,
} from './firebase';
import {
  loadStudentAccessCodes,
  loadStudentCustomNotes,
  makeStudentCodeKey,
  normalizeAccessCode,
} from './studentCodeUtils';
import type {
  InspirationCategory,
  InspirationComment,
  InspirationPost,
  StudentPortalSnapshot,
  StudentTaskCategory,
  StudentTaskSubmission,
  SummativeExamSession,
  SummativeExamSubmission,
  TaskRubricLevel,
} from '../data/studentPortal';

const PORTALS_COLLECTION = 'studentPortals';
const EXAM_SESSIONS_COLLECTION = 'examSessions';
const EXAM_SUBMISSIONS_COLLECTION = 'examSubmissions';
const STUDENT_TASKS_COLLECTION = 'studentTasks';
const INSPIRATION_POSTS_COLLECTION = 'inspirationPosts';

const LOCAL_PORTALS_KEY = 'smpn2biau_local_portals_v1';
const LOCAL_EXAM_SESSIONS_KEY = 'smpn2biau_local_exam_sessions_v1';
const LOCAL_EXAM_SUBMISSIONS_KEY = 'smpn2biau_local_exam_submissions_v1';
const LOCAL_TASKS_KEY = 'smpn2biau_local_student_tasks_v1';
const LOCAL_INSPIRATION_POSTS_KEY = 'smpn2biau_local_inspiration_posts_v1';
const LOCAL_INSPIRATION_COMMENTS_KEY = 'smpn2biau_local_inspiration_comments_v1';

function readLocalJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeLocalJson(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore quota errors
  }
}

function toIsoString(val: unknown): string {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string' && val.trim()) return val;
  return new Date().toISOString();
}

function isTeacherAuthed(): boolean {
  return Boolean(auth.currentUser && auth.currentUser.emailVerified);
}

function sanitizeFirestoreIdField(raw: string, fallback: string): string {
  const cleaned = String(raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 64);
  return cleaned.length > 0 ? cleaned : fallback;
}

// ==================== 1. STUDENT PORTAL SNAPSHOTS ====================

export function saveLocalStudentPortalSnapshot(snapshot: StudentPortalSnapshot): void {
  const all = readLocalJson<Record<string, StudentPortalSnapshot>>(LOCAL_PORTALS_KEY, {});
  all[snapshot.accessCode] = snapshot;
  writeLocalJson(LOCAL_PORTALS_KEY, all);
}

export function saveLocalStudentPortalSnapshotsBatch(snapshots: StudentPortalSnapshot[]): void {
  if (snapshots.length === 0) return;
  const all = readLocalJson<Record<string, StudentPortalSnapshot>>(LOCAL_PORTALS_KEY, {});
  for (const snap of snapshots) {
    if (snap.accessCode) {
      all[snap.accessCode] = snap;
    }
  }
  writeLocalJson(LOCAL_PORTALS_KEY, all);
}

export function deleteLocalStudentPortalSnapshot(accessCode: string): void {
  const all = readLocalJson<Record<string, StudentPortalSnapshot>>(LOCAL_PORTALS_KEY, {});
  delete all[accessCode];
  writeLocalJson(LOCAL_PORTALS_KEY, all);
}

export async function syncStudentPortalToCloud(
  snapshot: StudentPortalSnapshot
): Promise<boolean> {
  const normalizedCode = normalizeAccessCode(snapshot.accessCode);
  if (!/^B2U-[A-HJ-NP-Z2-9]{6}$/.test(normalizedCode)) return false;

  const normalizedSnapshot: StudentPortalSnapshot = {
    ...snapshot,
    accessCode: normalizedCode,
  };
  saveLocalStudentPortalSnapshot(normalizedSnapshot);
  if (!isTeacherAuthed() || !auth.currentUser) return false;

  const teacherId = auth.currentUser.uid;
  const safeGrade = snapshot.grade === 8 ? 8 : snapshot.grade === 9 ? 9 : 7;
  const safeStudentNumber = Math.max(
    1,
    Math.min(60, Math.round(Number(snapshot.studentNumber) || 1))
  );

  const payload = {
    accessCode: normalizedCode,
    teacherId,
    schoolName: (snapshot.schoolName.trim() || 'SMPN 2 BIAU').slice(0, 120),
    teacherName: (snapshot.teacherName.trim() || 'Pak Guru Asari').slice(0, 80),
    academicYear: (snapshot.academicYear.trim() || '2025/2026').slice(0, 30),
    activeSemester: snapshot.activeSemester === 'Genap' ? 'Genap' : 'Ganjil',
    classId: sanitizeFirestoreIdField(snapshot.classId, 'kelas-7a'),
    className: (snapshot.className.trim() || '7A').slice(0, 30),
    grade: safeGrade,
    studentId: sanitizeFirestoreIdField(snapshot.studentId, `stu-${safeStudentNumber}`),
    studentNumber: safeStudentNumber,
    studentName: (snapshot.studentName.trim() || 'Murid').slice(0, 100),
    snapshotJson: JSON.stringify({
      attendance: snapshot.attendance,
      activity: snapshot.activity,
      formative: snapshot.formative,
      summative: snapshot.summative,
    }).slice(0, 16000),
    autoTeacherNote: (snapshot.autoTeacherNote || '').slice(0, 600),
    customTeacherNote: (snapshot.customTeacherNote || '').slice(0, 400),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, PORTALS_COLLECTION, normalizedCode), payload);
    return true;
  } catch (err) {
    console.warn('[syncStudentPortalToCloud]', err);
    return false;
  }
}

export async function deleteStudentPortalFromCloud(accessCode: string): Promise<void> {
  deleteLocalStudentPortalSnapshot(accessCode);
  if (!isTeacherAuthed()) return;
  try {
    await deleteDoc(doc(db, PORTALS_COLLECTION, accessCode));
  } catch {
    // Ignore if doc didn't exist yet
  }
}

async function buildSnapshotFromLocalRosterByCode(
  code: string
): Promise<StudentPortalSnapshot | null> {
  try {
    const codeMap = loadStudentAccessCodes();
    const hasMatchingCode = Object.values(codeMap).some(
      (stored) => normalizeAccessCode(stored || '') === code
    );
    if (!hasMatchingCode) return null;

    const [
      { loadAttendanceMap, loadClassRosters },
      { loadCharacterPointEvents },
      { loadFormativeRecords, loadSummativeRecords, loadSummativeWeights },
      { buildStudentPortalSnapshot },
    ] = await Promise.all([
      import('../data/classroomData'),
      import('../data/characterPoints'),
      import('../data/teacherGradebook'),
      import('../data/studentPortal'),
    ]);

    const rosters = loadClassRosters();
    for (const roster of rosters) {
      for (const student of roster.students) {
        const key = makeStudentCodeKey(roster.id, student.id);
        const storedCode = normalizeAccessCode(codeMap[key] || '');
        if (storedCode === code) {
          const settings = loadLocalAdminSettings();
          const customNotes = loadStudentCustomNotes();
          const built = buildStudentPortalSnapshot({
            accessCode: code,
            teacherId: auth.currentUser?.uid || 'local_teacher',
            schoolName: settings.schoolName || 'SMPN 2 BIAU',
            teacherName: settings.teacherName || 'Pak Guru Asari',
            academicYear: settings.academicYear || '2025/2026',
            activeSemester: settings.activeSemester === 'Genap' ? 'Genap' : 'Ganjil',
            roster,
            student,
            attendanceMap: loadAttendanceMap(),
            characterPointEvents: loadCharacterPointEvents(),
            formativeRecords: loadFormativeRecords(),
            summativeMap: loadSummativeRecords(),
            summativeWeights: loadSummativeWeights(),
            customTeacherNote: customNotes[key] || '',
          });
          saveLocalStudentPortalSnapshot(built);
          if (isTeacherAuthed()) {
            void syncStudentPortalToCloud(built);
          }
          return built;
        }
      }
    }
  } catch (err) {
    console.warn('[buildSnapshotFromLocalRosterByCode]', err);
  }
  return null;
}

export async function fetchStudentPortalByCode(
  rawCode: string
): Promise<StudentPortalSnapshot | null> {
  const code = normalizeAccessCode(rawCode);
  if (!/^B2U-[A-HJ-NP-Z2-9]{6}$/.test(code)) return null;

  try {
    const snap = await getDoc(doc(db, PORTALS_COLLECTION, code));
    if (snap.exists()) {
      const data = snap.data() as Record<string, unknown>;
      let parsedBody: Partial<StudentPortalSnapshot> = {};
      try {
        parsedBody = JSON.parse(String(data.snapshotJson || '{}')) as Partial<StudentPortalSnapshot>;
      } catch {
        parsedBody = {};
      }
      const hydrated: StudentPortalSnapshot = {
        accessCode: String(data.accessCode || code),
        teacherId: String(data.teacherId || ''),
        schoolName: String(data.schoolName || 'SMPN 2 BIAU'),
        teacherName: String(data.teacherName || 'Pak Guru Asari'),
        academicYear: String(data.academicYear || '2025/2026'),
        activeSemester: data.activeSemester === 'Genap' ? 'Genap' : 'Ganjil',
        classId: String(data.classId || ''),
        className: String(data.className || ''),
        grade: (Number(data.grade) === 8 ? 8 : Number(data.grade) === 9 ? 9 : 7),
        studentId: String(data.studentId || ''),
        studentNumber: Number(data.studentNumber || 1),
        studentName: String(data.studentName || 'Murid'),
        attendance: parsedBody.attendance ?? {
          hadir: 0,
          izin: 0,
          sakit: 0,
          alpha: 0,
          totalDays: 0,
          attendancePercent: 0,
          recentDates: [],
        },
        activity: parsedBody.activity ?? {
          totalPoints: 0,
          badgeLabels: [],
          recentEvents: [],
        },
        formative: parsedBody.formative ?? {
          totalRecords: 0,
          tuntasCount: 0,
          perluBimbinganCount: 0,
          avgScore: 0,
          recentRecords: [],
        },
        summative: parsedBody.summative ?? {
          semester: 1,
          slmAvg: null,
          nonTestAvg: null,
          projectScore: null,
          portfolioScore: null,
          performanceScore: null,
          sasScore: null,
          finalScore: null,
          predicate: '-',
          isTuntas: false,
          chapterScores: [],
          raporDescription: '',
        },
        autoTeacherNote: String(data.autoTeacherNote || ''),
        customTeacherNote: String(data.customTeacherNote || ''),
        updatedAt: toIsoString(data.updatedAt),
      };
      saveLocalStudentPortalSnapshot(hydrated);
      return hydrated;
    }
  } catch (err) {
    console.warn('[fetchStudentPortalByCode cloud fallback]', err);
  }

  // Fallback 1: cached local snapshots (same-device preview/testing)
  const localAll = readLocalJson<Record<string, StudentPortalSnapshot>>(LOCAL_PORTALS_KEY, {});
  if (localAll[code]) {
    return localAll[code];
  }

  // Fallback 2: live synthesis directly from local class rosters + generated secret access codes
  return buildSnapshotFromLocalRosterByCode(code);
}

// ==================== 2. QR SUMMATIVE EXAMS (SLM & SAS) ====================

export async function createExamSession(
  session: Omit<SummativeExamSession, 'teacherId' | 'createdAt'>
): Promise<SummativeExamSession> {
  const teacherId = auth.currentUser?.uid || 'local_teacher';
  const full: SummativeExamSession = {
    ...session,
    teacherId,
    createdAt: new Date().toISOString(),
  };

  const local = readLocalJson<SummativeExamSession[]>(LOCAL_EXAM_SESSIONS_KEY, []);
  writeLocalJson(LOCAL_EXAM_SESSIONS_KEY, [full, ...local.filter((s) => s.id !== full.id)].slice(0, 40));

  if (isTeacherAuthed() && auth.currentUser) {
    try {
      await setDoc(doc(db, EXAM_SESSIONS_COLLECTION, full.id), {
        id: full.id,
        teacherId: auth.currentUser.uid,
        classId: full.classId,
        className: full.className,
        grade: full.grade,
        semester: full.semester,
        examType: full.examType,
        chapterId: full.chapterId,
        chapterIds: full.chapterIds.slice(0, 6),
        title: full.title.slice(0, 140),
        questionCount: full.questionCount,
        durationMinutes: full.durationMinutes,
        isActive: full.isActive,
        antiCheatNote: full.antiCheatNote.slice(0, 260),
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `${EXAM_SESSIONS_COLLECTION}/${full.id}`);
    }
  }

  return full;
}

export async function listTeacherExamSessions(): Promise<SummativeExamSession[]> {
  const local = readLocalJson<SummativeExamSession[]>(LOCAL_EXAM_SESSIONS_KEY, []);
  if (!isTeacherAuthed() || !auth.currentUser) return local;

  try {
    const q = query(
      collection(db, EXAM_SESSIONS_COLLECTION),
      where('teacherId', '==', auth.currentUser.uid),
      limit(30)
    );
    const snap = await getDocs(q);
    const cloud: SummativeExamSession[] = snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      return {
        id: String(data.id || d.id),
        teacherId: String(data.teacherId || ''),
        classId: String(data.classId || ''),
        className: String(data.className || ''),
        grade: (Number(data.grade) === 8 ? 8 : Number(data.grade) === 9 ? 9 : 7),
        semester: Number(data.semester) === 2 ? 2 : 1,
        examType: data.examType === 'sas' ? 'sas' : 'slm',
        chapterId: String(data.chapterId || ''),
        chapterIds: Array.isArray(data.chapterIds) ? data.chapterIds.map(String) : [],
        title: String(data.title || 'Ujian Sumatif'),
        questionCount: Number(data.questionCount || 10),
        durationMinutes: Number(data.durationMinutes || 30),
        isActive: Boolean(data.isActive),
        antiCheatNote: String(data.antiCheatNote || ''),
        createdAt: toIsoString(data.createdAt),
      };
    });
    const mergedMap = new Map<string, SummativeExamSession>();
    for (const s of [...cloud, ...local]) {
      if (!mergedMap.has(s.id)) mergedMap.set(s.id, s);
    }
    const merged = Array.from(mergedMap.values()).sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    );
    writeLocalJson(LOCAL_EXAM_SESSIONS_KEY, merged.slice(0, 40));
    return merged;
  } catch (err) {
    console.warn('[listTeacherExamSessions fallback]', err);
    return local;
  }
}

export async function fetchExamSessionById(
  sessionId: string
): Promise<SummativeExamSession | null> {
  const cleanId = sessionId.trim().toUpperCase();
  if (!/^[A-Z0-9_-]{4,64}$/.test(cleanId)) return null;

  try {
    const snap = await getDoc(doc(db, EXAM_SESSIONS_COLLECTION, cleanId));
    if (snap.exists()) {
      const data = snap.data() as Record<string, unknown>;
      return {
        id: String(data.id || snap.id),
        teacherId: String(data.teacherId || ''),
        classId: String(data.classId || ''),
        className: String(data.className || ''),
        grade: (Number(data.grade) === 8 ? 8 : Number(data.grade) === 9 ? 9 : 7),
        semester: Number(data.semester) === 2 ? 2 : 1,
        examType: data.examType === 'sas' ? 'sas' : 'slm',
        chapterId: String(data.chapterId || ''),
        chapterIds: Array.isArray(data.chapterIds) ? data.chapterIds.map(String) : [],
        title: String(data.title || 'Ujian Sumatif'),
        questionCount: Number(data.questionCount || 10),
        durationMinutes: Number(data.durationMinutes || 30),
        isActive: Boolean(data.isActive),
        antiCheatNote: String(data.antiCheatNote || ''),
        createdAt: toIsoString(data.createdAt),
      };
    }
  } catch (err) {
    console.warn('[fetchExamSessionById fallback]', err);
  }

  const local = readLocalJson<SummativeExamSession[]>(LOCAL_EXAM_SESSIONS_KEY, []);
  return local.find((s) => s.id.toUpperCase() === cleanId) ?? null;
}

export async function listActiveExamSessionsForClass(
  classId: string
): Promise<SummativeExamSession[]> {
  const local = readLocalJson<SummativeExamSession[]>(LOCAL_EXAM_SESSIONS_KEY, []).filter(
    (s) => s.classId === classId && s.isActive
  );
  try {
    const q = query(
      collection(db, EXAM_SESSIONS_COLLECTION),
      where('classId', '==', classId),
      where('isActive', '==', true),
      limit(10)
    );
    const snap = await getDocs(q);
    const cloud: SummativeExamSession[] = snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      return {
        id: String(data.id || d.id),
        teacherId: String(data.teacherId || ''),
        classId: String(data.classId || ''),
        className: String(data.className || ''),
        grade: (Number(data.grade) === 8 ? 8 : Number(data.grade) === 9 ? 9 : 7),
        semester: Number(data.semester) === 2 ? 2 : 1,
        examType: data.examType === 'sas' ? 'sas' : 'slm',
        chapterId: String(data.chapterId || ''),
        chapterIds: Array.isArray(data.chapterIds) ? data.chapterIds.map(String) : [],
        title: String(data.title || 'Ujian Sumatif'),
        questionCount: Number(data.questionCount || 10),
        durationMinutes: Number(data.durationMinutes || 30),
        isActive: Boolean(data.isActive),
        antiCheatNote: String(data.antiCheatNote || ''),
        createdAt: toIsoString(data.createdAt),
      };
    });
    const map = new Map<string, SummativeExamSession>();
    for (const s of [...cloud, ...local]) {
      if (!map.has(s.id)) map.set(s.id, s);
    }
    return Array.from(map.values()).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch {
    return local;
  }
}

export async function toggleExamSessionActive(
  sessionId: string,
  nextActive: boolean
): Promise<void> {
  const local = readLocalJson<SummativeExamSession[]>(LOCAL_EXAM_SESSIONS_KEY, []);
  writeLocalJson(
    LOCAL_EXAM_SESSIONS_KEY,
    local.map((s) => (s.id === sessionId ? { ...s, isActive: nextActive } : s))
  );
  if (!isTeacherAuthed()) return;
  try {
    await updateDoc(doc(db, EXAM_SESSIONS_COLLECTION, sessionId), {
      isActive: nextActive,
    });
  } catch (err) {
    console.warn('[toggleExamSessionActive]', err);
  }
}

export async function deleteExamSession(sessionId: string): Promise<void> {
  const local = readLocalJson<SummativeExamSession[]>(LOCAL_EXAM_SESSIONS_KEY, []);
  writeLocalJson(
    LOCAL_EXAM_SESSIONS_KEY,
    local.filter((s) => s.id !== sessionId)
  );
  if (!isTeacherAuthed()) return;
  try {
    await deleteDoc(doc(db, EXAM_SESSIONS_COLLECTION, sessionId));
  } catch (err) {
    console.warn('[deleteExamSession]', err);
  }
}

// ==================== 3. EXAM SUBMISSIONS ====================

export async function submitSummativeExamAttempt(
  submission: Omit<SummativeExamSubmission, 'id' | 'submittedAt' | 'syncedToGradebook'>
): Promise<SummativeExamSubmission> {
  const docId = `${submission.sessionId}__${submission.accessCode}`;
  const full: SummativeExamSubmission = {
    ...submission,
    id: docId,
    syncedToGradebook: false,
    submittedAt: new Date().toISOString(),
  };

  const local = readLocalJson<SummativeExamSubmission[]>(LOCAL_EXAM_SUBMISSIONS_KEY, []);
  writeLocalJson(
    LOCAL_EXAM_SUBMISSIONS_KEY,
    [full, ...local.filter((s) => s.id !== docId)].slice(0, 300)
  );

  try {
    await setDoc(doc(db, EXAM_SUBMISSIONS_COLLECTION, docId), {
      sessionId: full.sessionId,
      teacherId: full.teacherId || 'teacher',
      classId: full.classId,
      className: full.className,
      grade: full.grade,
      semester: full.semester,
      examType: full.examType,
      chapterId: full.chapterId,
      studentId: full.studentId,
      studentName: full.studentName.slice(0, 100),
      accessCode: full.accessCode,
      correctCount: full.correctCount,
      totalQuestions: full.totalQuestions,
      scorePercent: full.scorePercent,
      durationSeconds: Math.max(1, Math.min(14400, Math.round(full.durationSeconds))),
      syncedToGradebook: false,
      submittedAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn('[submitSummativeExamAttempt cloud fallback]', err);
  }

  return full;
}

export async function getStudentExamSubmission(
  sessionId: string,
  accessCode: string
): Promise<SummativeExamSubmission | null> {
  const docId = `${sessionId}__${accessCode}`;
  try {
    const snap = await getDoc(doc(db, EXAM_SUBMISSIONS_COLLECTION, docId));
    if (snap.exists()) {
      const data = snap.data() as Record<string, unknown>;
      return {
        id: snap.id,
        sessionId: String(data.sessionId || sessionId),
        teacherId: String(data.teacherId || ''),
        classId: String(data.classId || ''),
        className: String(data.className || ''),
        grade: (Number(data.grade) === 8 ? 8 : Number(data.grade) === 9 ? 9 : 7),
        semester: Number(data.semester) === 2 ? 2 : 1,
        examType: data.examType === 'sas' ? 'sas' : 'slm',
        chapterId: String(data.chapterId || ''),
        studentId: String(data.studentId || ''),
        studentName: String(data.studentName || ''),
        accessCode: String(data.accessCode || accessCode),
        correctCount: Number(data.correctCount || 0),
        totalQuestions: Number(data.totalQuestions || 0),
        scorePercent: Number(data.scorePercent || 0),
        durationSeconds: Number(data.durationSeconds || 0),
        syncedToGradebook: Boolean(data.syncedToGradebook),
        submittedAt: toIsoString(data.submittedAt),
      };
    }
  } catch {
    // ignore
  }
  const local = readLocalJson<SummativeExamSubmission[]>(LOCAL_EXAM_SUBMISSIONS_KEY, []);
  return local.find((s) => s.id === docId) ?? null;
}

export async function listExamSubmissionsForSession(
  sessionId: string
): Promise<SummativeExamSubmission[]> {
  const local = readLocalJson<SummativeExamSubmission[]>(LOCAL_EXAM_SUBMISSIONS_KEY, []).filter(
    (s) => s.sessionId === sessionId
  );
  if (!isTeacherAuthed()) return local;

  try {
    const q = query(
      collection(db, EXAM_SUBMISSIONS_COLLECTION),
      where('sessionId', '==', sessionId),
      limit(60)
    );
    const snap = await getDocs(q);
    const cloud: SummativeExamSubmission[] = snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      return {
        id: d.id,
        sessionId: String(data.sessionId || sessionId),
        teacherId: String(data.teacherId || ''),
        classId: String(data.classId || ''),
        className: String(data.className || ''),
        grade: (Number(data.grade) === 8 ? 8 : Number(data.grade) === 9 ? 9 : 7),
        semester: Number(data.semester) === 2 ? 2 : 1,
        examType: data.examType === 'sas' ? 'sas' : 'slm',
        chapterId: String(data.chapterId || ''),
        studentId: String(data.studentId || ''),
        studentName: String(data.studentName || ''),
        accessCode: String(data.accessCode || ''),
        correctCount: Number(data.correctCount || 0),
        totalQuestions: Number(data.totalQuestions || 0),
        scorePercent: Number(data.scorePercent || 0),
        durationSeconds: Number(data.durationSeconds || 0),
        syncedToGradebook: Boolean(data.syncedToGradebook),
        submittedAt: toIsoString(data.submittedAt),
      };
    });
    const merged = new Map<string, SummativeExamSubmission>();
    for (const s of [...cloud, ...local]) {
      if (!merged.has(s.id)) merged.set(s.id, s);
    }
    return Array.from(merged.values()).sort((a, b) =>
      b.submittedAt.localeCompare(a.submittedAt)
    );
  } catch (err) {
    console.warn('[listExamSubmissionsForSession fallback]', err);
    return local;
  }
}

// ==================== 4. STUDENT TASK SUBMISSIONS (PROYEK / PORTOFOLIO / UNJUK KERJA) ====================

export async function submitStudentTask(params: {
  teacherId: string;
  classId: string;
  className: string;
  grade: 7 | 8 | 9;
  semester: 1 | 2;
  studentId: string;
  studentName: string;
  accessCode: string;
  category: StudentTaskCategory;
  chapterId: string;
  chapterNumber: number;
  chapterTitle: string;
  title: string;
  description: string;
  imageDataUrl: string;
  externalLink: string;
}): Promise<StudentTaskSubmission> {
  const id = `task_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const full: StudentTaskSubmission = {
    id,
    teacherId: params.teacherId || 'teacher',
    classId: params.classId,
    className: params.className,
    grade: params.grade,
    semester: params.semester,
    studentId: params.studentId,
    studentName: params.studentName.slice(0, 100),
    accessCode: params.accessCode,
    category: params.category,
    chapterId: params.chapterId,
    chapterNumber: params.chapterNumber,
    chapterTitle: params.chapterTitle.slice(0, 120),
    title: params.title.trim().slice(0, 140),
    description: params.description.trim().slice(0, 600),
    imageDataUrl: params.imageDataUrl.slice(0, 138000),
    externalLink: params.externalLink.trim().slice(0, 400),
    status: 'submitted',
    rubricLevel: '',
    score: -1,
    teacherFeedback: '',
    submittedAt: new Date().toISOString(),
    gradedAt: '',
  };

  const local = readLocalJson<StudentTaskSubmission[]>(LOCAL_TASKS_KEY, []);
  writeLocalJson(LOCAL_TASKS_KEY, [full, ...local].slice(0, 120));

  try {
    await setDoc(doc(db, STUDENT_TASKS_COLLECTION, id), {
      teacherId: full.teacherId,
      classId: full.classId,
      className: full.className,
      grade: full.grade,
      semester: full.semester,
      studentId: full.studentId,
      studentName: full.studentName,
      accessCode: full.accessCode,
      category: full.category,
      chapterId: full.chapterId,
      chapterNumber: full.chapterNumber,
      chapterTitle: full.chapterTitle,
      title: full.title,
      description: full.description,
      imageDataUrl: full.imageDataUrl,
      externalLink: full.externalLink,
      status: 'submitted',
      rubricLevel: '',
      score: -1,
      teacherFeedback: '',
      submittedAt: serverTimestamp(),
      gradedAt: '',
    });
  } catch (err) {
    console.warn('[submitStudentTask cloud fallback]', err);
  }

  return full;
}

function hydrateTaskDoc(id: string, data: Record<string, unknown>): StudentTaskSubmission {
  const cat = data.category;
  const category: StudentTaskCategory =
    cat === 'portofolio' || cat === 'unjuk_kerja' ? cat : 'proyek';
  const rLevel = data.rubricLevel;
  const rubricLevel: TaskRubricLevel | '' =
    rLevel === 'kurang' || rLevel === 'cukup' || rLevel === 'baik' || rLevel === 'sangat_baik'
      ? rLevel
      : '';
  return {
    id,
    teacherId: String(data.teacherId || ''),
    classId: String(data.classId || ''),
    className: String(data.className || ''),
    grade: Number(data.grade) === 8 ? 8 : Number(data.grade) === 9 ? 9 : 7,
    semester: Number(data.semester) === 2 ? 2 : 1,
    studentId: String(data.studentId || ''),
    studentName: String(data.studentName || ''),
    accessCode: String(data.accessCode || ''),
    category,
    chapterId: String(data.chapterId || ''),
    chapterNumber: Number(data.chapterNumber || 1),
    chapterTitle: String(data.chapterTitle || ''),
    title: String(data.title || ''),
    description: String(data.description || ''),
    imageDataUrl: String(data.imageDataUrl || ''),
    externalLink: String(data.externalLink || ''),
    status: data.status === 'graded' ? 'graded' : 'submitted',
    rubricLevel,
    score: Number(data.score ?? -1),
    teacherFeedback: String(data.teacherFeedback || ''),
    submittedAt: toIsoString(data.submittedAt),
    gradedAt: String(data.gradedAt || ''),
  };
}

export async function listStudentTasksByAccessCode(
  accessCode: string
): Promise<StudentTaskSubmission[]> {
  const local = readLocalJson<StudentTaskSubmission[]>(LOCAL_TASKS_KEY, []).filter(
    (t) => t.accessCode === accessCode
  );
  try {
    const q = query(
      collection(db, STUDENT_TASKS_COLLECTION),
      where('accessCode', '==', accessCode),
      limit(25)
    );
    const snap = await getDocs(q);
    const cloud = snap.docs.map((d) => hydrateTaskDoc(d.id, d.data() as Record<string, unknown>));
    const merged = new Map<string, StudentTaskSubmission>();
    for (const t of [...cloud, ...local]) {
      if (!merged.has(t.id)) merged.set(t.id, t);
    }
    return Array.from(merged.values()).sort((a, b) =>
      b.submittedAt.localeCompare(a.submittedAt)
    );
  } catch {
    return local;
  }
}

export async function listTeacherStudentTasks(
  classId?: string
): Promise<StudentTaskSubmission[]> {
  const localAll = readLocalJson<StudentTaskSubmission[]>(LOCAL_TASKS_KEY, []);
  const local = classId ? localAll.filter((t) => t.classId === classId) : localAll;
  if (!isTeacherAuthed()) return local;

  try {
    const q = classId
      ? query(collection(db, STUDENT_TASKS_COLLECTION), where('classId', '==', classId), limit(60))
      : query(collection(db, STUDENT_TASKS_COLLECTION), limit(60));
    const snap = await getDocs(q);
    const cloud = snap.docs.map((d) => hydrateTaskDoc(d.id, d.data() as Record<string, unknown>));
    const merged = new Map<string, StudentTaskSubmission>();
    for (const t of [...cloud, ...local]) {
      if (!merged.has(t.id)) merged.set(t.id, t);
    }
    return Array.from(merged.values()).sort((a, b) =>
      b.submittedAt.localeCompare(a.submittedAt)
    );
  } catch (err) {
    console.warn('[listTeacherStudentTasks fallback]', err);
    return local;
  }
}

export async function gradeStudentTask(params: {
  taskId: string;
  rubricLevel: TaskRubricLevel;
  score: number;
  teacherFeedback: string;
}): Promise<void> {
  const clampedScore = Math.max(0, Math.min(100, Math.round(params.score)));
  const gradedAt = new Date().toISOString();
  const feedback = params.teacherFeedback.trim().slice(0, 360);

  const local = readLocalJson<StudentTaskSubmission[]>(LOCAL_TASKS_KEY, []);
  writeLocalJson(
    LOCAL_TASKS_KEY,
    local.map((t) =>
      t.id === params.taskId
        ? {
            ...t,
            status: 'graded' as const,
            rubricLevel: params.rubricLevel,
            score: clampedScore,
            teacherFeedback: feedback,
            gradedAt,
          }
        : t
    )
  );

  if (!isTeacherAuthed()) return;
  try {
    await updateDoc(doc(db, STUDENT_TASKS_COLLECTION, params.taskId), {
      status: 'graded',
      rubricLevel: params.rubricLevel,
      score: clampedScore,
      teacherFeedback: feedback,
      gradedAt,
    });
  } catch (err) {
    console.warn('[gradeStudentTask]', err);
  }
}

export async function deleteStudentTask(taskId: string): Promise<void> {
  const local = readLocalJson<StudentTaskSubmission[]>(LOCAL_TASKS_KEY, []);
  writeLocalJson(
    LOCAL_TASKS_KEY,
    local.filter((t) => t.id !== taskId)
  );
  if (!isTeacherAuthed()) return;
  try {
    await deleteDoc(doc(db, STUDENT_TASKS_COLLECTION, taskId));
  } catch {
    // ignore
  }
}

// ==================== 5. DASHBOARD INSPIRASI MURID (PAGINATED SOCIAL FEED) ====================

function hydrateInspirationPost(id: string, data: Record<string, unknown>): InspirationPost {
  const rawCat = data.category;
  const category: InspirationCategory =
    rawCat === 'tips_belajar' || rawCat === 'refleksi_pancasila' || rawCat === 'motivasi'
      ? rawCat
      : 'karya_proyek';
  return {
    id,
    authorCode: String(data.authorCode || ''),
    authorName: String(data.authorName || 'Murid SMPN 2 BIAU'),
    authorRole: data.authorRole === 'guru' ? 'guru' : 'murid',
    className: String(data.className || ''),
    grade: Number(data.grade) === 7 ? 7 : Number(data.grade) === 8 ? 8 : Number(data.grade) === 9 ? 9 : 0,
    category,
    title: String(data.title || ''),
    content: String(data.content || ''),
    imageDataUrl: String(data.imageDataUrl || ''),
    likeCount: Number(data.likeCount || 0),
    likedByCodes: Array.isArray(data.likedByCodes) ? data.likedByCodes.map(String) : [],
    commentCount: Number(data.commentCount || 0),
    isPinned: Boolean(data.isPinned),
    createdAt: toIsoString(data.createdAt),
  };
}

export async function listInspirationPostsPage(
  pageSize = 12,
  cursorDoc?: QueryDocumentSnapshot | null
): Promise<{
  posts: InspirationPost[];
  lastDoc: QueryDocumentSnapshot | null;
  hasMore: boolean;
}> {
  const local = readLocalJson<InspirationPost[]>(LOCAL_INSPIRATION_POSTS_KEY, []);
  try {
    const q = cursorDoc
      ? query(
          collection(db, INSPIRATION_POSTS_COLLECTION),
          orderBy('createdAt', 'desc'),
          orderBy(documentId(), 'desc'),
          startAfter(cursorDoc),
          limit(pageSize)
        )
      : query(
          collection(db, INSPIRATION_POSTS_COLLECTION),
          orderBy('createdAt', 'desc'),
          orderBy(documentId(), 'desc'),
          limit(pageSize)
        );
    const snap = await getDocs(q);
    const cloudPosts = snap.docs.map((d) =>
      hydrateInspirationPost(d.id, d.data() as Record<string, unknown>)
    );
    const lastDoc = snap.docs.length > 0 ? snap.docs[snap.docs.length - 1] : null;
    if (!cursorDoc && cloudPosts.length > 0) {
      writeLocalJson(LOCAL_INSPIRATION_POSTS_KEY, cloudPosts.slice(0, 30));
    }
    return {
      posts: cloudPosts.length > 0 || cursorDoc ? cloudPosts : local.slice(0, pageSize),
      lastDoc,
      hasMore: snap.docs.length >= pageSize,
    };
  } catch (err) {
    console.warn('[listInspirationPostsPage fallback]', err);
    return {
      posts: cursorDoc ? [] : local.slice(0, pageSize),
      lastDoc: null,
      hasMore: false,
    };
  }
}

export async function createInspirationPost(params: {
  authorCode: string;
  authorName: string;
  authorRole: 'murid' | 'guru';
  className: string;
  grade: 7 | 8 | 9 | 0;
  category: InspirationCategory;
  title: string;
  content: string;
  imageDataUrl: string;
}): Promise<InspirationPost> {
  const id = `insp_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const full: InspirationPost = {
    id,
    authorCode: params.authorCode,
    authorName: params.authorName.trim().slice(0, 100),
    authorRole: params.authorRole,
    className: params.className.trim().slice(0, 30),
    grade: params.grade,
    category: params.category,
    title: params.title.trim().slice(0, 120),
    content: params.content.trim().slice(0, 500),
    imageDataUrl: params.imageDataUrl.slice(0, 138000),
    likeCount: 0,
    likedByCodes: [],
    commentCount: 0,
    isPinned: false,
    createdAt: new Date().toISOString(),
  };

  const local = readLocalJson<InspirationPost[]>(LOCAL_INSPIRATION_POSTS_KEY, []);
  writeLocalJson(LOCAL_INSPIRATION_POSTS_KEY, [full, ...local].slice(0, 50));

  try {
    await setDoc(doc(db, INSPIRATION_POSTS_COLLECTION, id), {
      authorCode: full.authorCode,
      authorName: full.authorName,
      authorRole: full.authorRole,
      className: full.className,
      grade: full.grade,
      category: full.category,
      title: full.title,
      content: full.content,
      imageDataUrl: full.imageDataUrl,
      likeCount: 0,
      likedByCodes: [],
      commentCount: 0,
      isPinned: false,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn('[createInspirationPost cloud fallback]', err);
  }

  return full;
}

export async function toggleLikeInspirationPost(
  post: InspirationPost,
  actorCode: string
): Promise<InspirationPost> {
  const alreadyLiked = post.likedByCodes.includes(actorCode);
  const nextLikedBy = alreadyLiked
    ? post.likedByCodes.filter((c) => c !== actorCode)
    : [...post.likedByCodes, actorCode].slice(0, 120);
  const nextLikeCount = Math.max(0, alreadyLiked ? post.likeCount - 1 : post.likeCount + 1);
  const updated: InspirationPost = {
    ...post,
    likeCount: nextLikeCount,
    likedByCodes: nextLikedBy,
  };

  const local = readLocalJson<InspirationPost[]>(LOCAL_INSPIRATION_POSTS_KEY, []);
  writeLocalJson(
    LOCAL_INSPIRATION_POSTS_KEY,
    local.map((p) => (p.id === post.id ? updated : p))
  );

  try {
    await updateDoc(doc(db, INSPIRATION_POSTS_COLLECTION, post.id), {
      likeCount: nextLikeCount,
      likedByCodes: nextLikedBy,
    });
  } catch (err) {
    console.warn('[toggleLikeInspirationPost cloud fallback]', err);
  }

  return updated;
}

export async function listInspirationComments(postId: string): Promise<InspirationComment[]> {
  const localMap = readLocalJson<Record<string, InspirationComment[]>>(
    LOCAL_INSPIRATION_COMMENTS_KEY,
    {}
  );
  const local = localMap[postId] ?? [];

  try {
    const q = query(
      collection(db, INSPIRATION_POSTS_COLLECTION, postId, 'comments'),
      orderBy('createdAt', 'asc'),
      limit(30)
    );
    const snap = await getDocs(q);
    const cloud: InspirationComment[] = snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      return {
        id: d.id,
        postId,
        authorCode: String(data.authorCode || ''),
        authorName: String(data.authorName || 'Murid'),
        authorRole: data.authorRole === 'guru' ? 'guru' : 'murid',
        className: String(data.className || ''),
        text: String(data.text || ''),
        createdAt: toIsoString(data.createdAt),
      };
    });
    if (cloud.length > 0) {
      localMap[postId] = cloud;
      writeLocalJson(LOCAL_INSPIRATION_COMMENTS_KEY, localMap);
      return cloud;
    }
    return local;
  } catch {
    return local;
  }
}

export async function addInspirationComment(params: {
  postId: string;
  authorCode: string;
  authorName: string;
  authorRole: 'murid' | 'guru';
  className: string;
  text: string;
}): Promise<InspirationComment> {
  const id = `cmt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const full: InspirationComment = {
    id,
    postId: params.postId,
    authorCode: params.authorCode,
    authorName: params.authorName.trim().slice(0, 100),
    authorRole: params.authorRole,
    className: params.className.trim().slice(0, 30),
    text: params.text.trim().slice(0, 280),
    createdAt: new Date().toISOString(),
  };

  const localMap = readLocalJson<Record<string, InspirationComment[]>>(
    LOCAL_INSPIRATION_COMMENTS_KEY,
    {}
  );
  localMap[params.postId] = [...(localMap[params.postId] ?? []), full].slice(-40);
  writeLocalJson(LOCAL_INSPIRATION_COMMENTS_KEY, localMap);

  const localPosts = readLocalJson<InspirationPost[]>(LOCAL_INSPIRATION_POSTS_KEY, []);
  writeLocalJson(
    LOCAL_INSPIRATION_POSTS_KEY,
    localPosts.map((p) =>
      p.id === params.postId ? { ...p, commentCount: p.commentCount + 1 } : p
    )
  );

  try {
    await setDoc(doc(db, INSPIRATION_POSTS_COLLECTION, params.postId, 'comments', id), {
      postId: params.postId,
      authorCode: full.authorCode,
      authorName: full.authorName,
      authorRole: full.authorRole,
      className: full.className,
      text: full.text,
      createdAt: serverTimestamp(),
    });
    await updateDoc(doc(db, INSPIRATION_POSTS_COLLECTION, params.postId), {
      commentCount: increment(1),
    });
  } catch (err) {
    console.warn('[addInspirationComment cloud fallback]', err);
  }

  return full;
}

export async function deleteInspirationPost(postId: string): Promise<void> {
  const local = readLocalJson<InspirationPost[]>(LOCAL_INSPIRATION_POSTS_KEY, []);
  writeLocalJson(
    LOCAL_INSPIRATION_POSTS_KEY,
    local.filter((p) => p.id !== postId)
  );
  if (!isTeacherAuthed()) return;
  try {
    await deleteDoc(doc(db, INSPIRATION_POSTS_COLLECTION, postId));
  } catch {
    // ignore
  }
}
