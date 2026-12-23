import { useCallback, useEffect, useRef, useState } from 'react';
import type { ClassRoster, DailyAttendanceRecord } from '../data/classroomData';
import { loadClassRosters } from '../data/classroomData';
import type { StudentPointEvent } from '../data/characterPoints';
import type {
  FormativeAssessmentRecord,
  SummativeAssessmentRecord,
  SummativeWeightConfig,
} from '../data/teacherGradebook';
import {
  ensureAccessCodesForRosters,
  loadStudentAccessCodes,
  loadStudentCustomNotes,
  makeStudentCodeKey,
  saveStudentAccessCodes,
  saveStudentCustomNotes,
  type StudentAccessCodeMap,
  type StudentCustomNoteMap,
} from '../lib/studentCodeUtils';
import { auth, type AdminSchoolSettings, type User } from '../lib/firebase';

interface UseStudentPortalSyncParams {
  user: User | null;
  rosters: ClassRoster[];
  adminSettings: AdminSchoolSettings;
  attendanceMap: Record<string, DailyAttendanceRecord>;
  characterPointEvents: StudentPointEvent[];
  formativeRecordsRef: React.MutableRefObject<FormativeAssessmentRecord[]>;
  summativeMapRef: React.MutableRefObject<Record<string, SummativeAssessmentRecord>>;
  summativeWeights: SummativeWeightConfig;
}

/**
 * Manages secret student access codes, teacher notes, toast messages, and
 * deferred background Student Portal snapshot syncing. Dynamically loads
 * studentPortal & studentPortalCloud so Ruang Guru startup stays lightweight.
 */
export function useStudentPortalSync({
  user,
  rosters,
  adminSettings,
  attendanceMap,
  characterPointEvents,
  formativeRecordsRef,
  summativeMapRef,
  summativeWeights,
}: UseStudentPortalSyncParams) {
  const [studentAccessCodes, setStudentAccessCodes] = useState<StudentAccessCodeMap>(() => {
    const initialRosters = loadClassRosters();
    const { map, changed } = ensureAccessCodesForRosters(initialRosters, loadStudentAccessCodes());
    if (changed) saveStudentAccessCodes(map);
    return map;
  });

  const [studentCustomNotes, setStudentCustomNotes] = useState<StudentCustomNoteMap>(() =>
    loadStudentCustomNotes()
  );

  const [portalToastMsg, setPortalToastMsg] = useState<string | null>(null);
  const lastAutoCloudPortalSigRef = useRef<string>('');

  const showPortalToast = useCallback((msg: string) => {
    setPortalToastMsg(msg);
    window.setTimeout(() => setPortalToastMsg((prev) => (prev === msg ? null : prev)), 3600);
  }, []);

  // Ensure every student in rosters always has a random secret access code (B2U-XXXXXX)
  useEffect(() => {
    setStudentAccessCodes((prev) => {
      const { map, changed } = ensureAccessCodesForRosters(rosters, prev);
      if (changed) {
        saveStudentAccessCodes(map);
        return map;
      }
      return prev;
    });
  }, [rosters]);

  // Deferred background snapshot refresh + Cloud publish (avoids blocking initial 3D render)
  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(() => {
      void (async () => {
        const [{ buildStudentPortalSnapshot }, { saveLocalStudentPortalSnapshotsBatch, syncStudentPortalToCloud }] =
          await Promise.all([
            import('../data/studentPortal'),
            import('../lib/studentPortalCloud'),
          ]);
        if (cancelled) return;

        const teacherUid = user?.uid || 'local_teacher';
        const allSnapshots = rosters.flatMap((roster) =>
          roster.students
            .map((st) => {
              const key = makeStudentCodeKey(roster.id, st.id);
              const code = studentAccessCodes[key];
              if (!code) return null;
              return buildStudentPortalSnapshot({
                accessCode: code,
                teacherId: teacherUid,
                schoolName: adminSettings.schoolName,
                teacherName: adminSettings.teacherName,
                academicYear: adminSettings.academicYear,
                activeSemester: adminSettings.activeSemester,
                roster,
                student: st,
                attendanceMap,
                characterPointEvents,
                formativeRecords: formativeRecordsRef.current,
                summativeMap: summativeMapRef.current,
                summativeWeights,
                customTeacherNote: studentCustomNotes[key] || '',
              });
            })
            .filter((s): s is NonNullable<typeof s> => Boolean(s))
        );

        if (allSnapshots.length === 0 || cancelled) return;
        saveLocalStudentPortalSnapshotsBatch(allSnapshots);

        if (!user?.emailVerified) return;
        const cloudSig = `${user.uid}|${allSnapshots
          .map((s) => s.accessCode)
          .sort()
          .join(',')}`;
        if (lastAutoCloudPortalSigRef.current === cloudSig) return;
        lastAutoCloudPortalSigRef.current = cloudSig;

        const batchSize = 5;
        for (let i = 0; i < allSnapshots.length; i += batchSize) {
          if (cancelled) return;
          const slice = allSnapshots.slice(i, i + batchSize);
          await Promise.all(slice.map((snap) => syncStudentPortalToCloud(snap)));
        }
      })();
    }, 900);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [
    user,
    rosters,
    studentAccessCodes,
    studentCustomNotes,
    adminSettings,
    attendanceMap,
    characterPointEvents,
    summativeWeights,
    formativeRecordsRef,
    summativeMapRef,
  ]);

  const handleRegenerateStudentCode = useCallback(
    (classId: string, studentId: string, _oldCode: string, newCode: string) => {
      const key = makeStudentCodeKey(classId, studentId);
      setStudentAccessCodes((prev) => {
        const next = { ...prev, [key]: newCode };
        saveStudentAccessCodes(next);
        return next;
      });
    },
    []
  );

  const handleSaveStudentCustomNote = useCallback(
    (classId: string, studentId: string, note: string) => {
      const key = makeStudentCodeKey(classId, studentId);
      setStudentCustomNotes((prev) => {
        const next = { ...prev, [key]: note };
        saveStudentCustomNotes(next);
        return next;
      });
    },
    []
  );

  const handleSyncStudentsToPortal = useCallback(
    async (classId: string, studentIds: string[]) => {
      const roster = rosters.find((r) => r.id === classId);
      if (!roster) return;
      const [{ buildStudentPortalSnapshot }, { syncStudentPortalToCloud }] = await Promise.all([
        import('../data/studentPortal'),
        import('../lib/studentPortalCloud'),
      ]);
      const teacherUid = auth.currentUser?.uid || 'local_teacher';
      const targetStudents = roster.students.filter((s) => studentIds.includes(s.id));
      for (const st of targetStudents) {
        const key = makeStudentCodeKey(roster.id, st.id);
        const code = studentAccessCodes[key];
        if (!code) continue;
        const snap = buildStudentPortalSnapshot({
          accessCode: code,
          teacherId: teacherUid,
          schoolName: adminSettings.schoolName,
          teacherName: adminSettings.teacherName,
          academicYear: adminSettings.academicYear,
          activeSemester: adminSettings.activeSemester,
          roster,
          student: st,
          attendanceMap,
          characterPointEvents,
          formativeRecords: formativeRecordsRef.current,
          summativeMap: summativeMapRef.current,
          summativeWeights,
          customTeacherNote: studentCustomNotes[key] || '',
        });
        await syncStudentPortalToCloud(snap);
      }
    },
    [
      rosters,
      studentAccessCodes,
      studentCustomNotes,
      adminSettings,
      attendanceMap,
      characterPointEvents,
      summativeWeights,
      formativeRecordsRef,
      summativeMapRef,
    ]
  );

  return {
    studentAccessCodes,
    studentCustomNotes,
    portalToastMsg,
    showPortalToast,
    handleRegenerateStudentCode,
    handleSaveStudentCustomNote,
    handleSyncStudentsToPortal,
  };
}
