import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { PortalGatewayScreen } from './components/PortalGatewayScreen';
import { JoeJoraLoader } from './components/JoeJoraLoader';
import {
  isValidStudentAccessCodeFormat,
  normalizeAccessCode,
} from './lib/studentCodeUtils';
import type { StudentPortalSnapshot } from './data/studentPortal';
import {
  auth,
  isAdminUser,
  loadLocalAdminSettings,
  onAuthStateChanged,
  type User,
} from './lib/firebase';
import {
  loadTeacherVoiceProfile,
  saveTeacherVoiceProfile,
  type TeacherVoiceProfile,
} from './lib/voicePrint';
import { lazyWithRetry } from './lib/lazyWithRetry';

const TeacherClassroomApp = lazyWithRetry(() => import('./App'));
const StudentPortalView = lazyWithRetry(() => import('./components/StudentPortalView'));
const PublicInspirationGalleryView = lazyWithRetry(
  () => import('./components/PublicInspirationGalleryView')
);

const TEACHER_VOICE_SESSION_KEY = 'pak_guru_asari_teacher_portal_unlocked_v1';

type PortalMode = 'gateway' | 'teacher' | 'remote' | 'student' | 'inspiration';

function readInitialUrlParams(): {
  isRemote: boolean;
  muridCode: string | null;
  ujianId: string | null;
} {
  if (typeof window === 'undefined') {
    return { isRemote: false, muridCode: null, ujianId: null };
  }
  const params = new URLSearchParams(window.location.search);
  const mode = params.get('mode');
  const rawMurid = params.get('murid');
  const rawUjian = params.get('ujian');
  const normalizedMurid = rawMurid ? normalizeAccessCode(rawMurid) : null;
  return {
    isRemote: mode === 'remote',
    muridCode:
      normalizedMurid && isValidStudentAccessCodeFormat(normalizedMurid)
        ? normalizedMurid
        : null,
    ujianId: rawUjian ? rawUjian.trim().toUpperCase().slice(0, 40) : null,
  };
}

export const PortalRoot: React.FC = () => {
  const initialParams = useMemo(() => readInitialUrlParams(), []);
  const [adminSettings, setAdminSettings] = useState(() => loadLocalAdminSettings());

  const [portalMode, setPortalMode] = useState<PortalMode>(() =>
    initialParams.isRemote ? 'teacher' : 'gateway'
  );
  const [studentSnapshot, setStudentSnapshot] = useState<StudentPortalSnapshot | null>(null);
  const [isAutoLoadingStudent, setIsAutoLoadingStudent] = useState<boolean>(
    Boolean(initialParams.muridCode)
  );
  const [voiceProfile, setVoiceProfile] = useState<TeacherVoiceProfile | null>(() =>
    loadTeacherVoiceProfile()
  );
  const [firebaseUser, setFirebaseUser] = useState<User | null>(auth.currentUser);
  const [isTeacherSessionUnlocked, setIsTeacherSessionUnlocked] = useState<boolean>(false);

  // Smooth initial app boot splash (skipped for remote / student QR deep-links)
  const [bootSplashState, setBootSplashState] = useState<'visible' | 'fading' | 'done'>(() =>
    initialParams.isRemote || initialParams.muridCode ? 'done' : 'visible'
  );
  // Smooth Ruang Guru entry transition overlay so Dashboard Ruang Guru opens with signature spinner
  const [teacherTransitionState, setTeacherTransitionState] = useState<'hidden' | 'visible' | 'fading'>('hidden');
  const teacherTransitionTimersRef = useRef<number[]>([]);

  useEffect(() => {
    if (initialParams.isRemote || initialParams.muridCode) return;
    const fadeTimer = window.setTimeout(() => setBootSplashState('fading'), 850);
    const doneTimer = window.setTimeout(() => setBootSplashState('done'), 1150);
    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
    };
  }, [initialParams.isRemote, initialParams.muridCode]);

  useEffect(() => {
    return () => {
      teacherTransitionTimersRef.current.forEach((id) => window.clearTimeout(id));
      teacherTransitionTimersRef.current = [];
    };
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setFirebaseUser(u);
    });
    return unsub;
  }, []);

  // Direct QR login for students (?murid=B2U-XXXXXX)
  useEffect(() => {
    if (!initialParams.muridCode) return;
    let cancelled = false;
    setIsAutoLoadingStudent(true);
    void import('./lib/studentPortalCloud')
      .then(({ fetchStudentPortalByCode }) =>
        fetchStudentPortalByCode(initialParams.muridCode!)
      )
      .then((snap) => {
        if (cancelled) return;
        if (snap) {
          setStudentSnapshot(snap);
          setPortalMode('student');
        }
      })
      .finally(() => {
        if (!cancelled) setIsAutoLoadingStudent(false);
      });
    return () => {
      cancelled = true;
    };
  }, [initialParams.muridCode]);

  const handleEnterTeacherPortal = () => {
    teacherTransitionTimersRef.current.forEach((id) => window.clearTimeout(id));
    teacherTransitionTimersRef.current = [];

    setIsTeacherSessionUnlocked(true);
    setTeacherTransitionState('visible');
    setPortalMode('teacher');

    const fadeTimer = window.setTimeout(() => setTeacherTransitionState('fading'), 750);
    const hideTimer = window.setTimeout(() => setTeacherTransitionState('hidden'), 1050);
    teacherTransitionTimersRef.current = [fadeTimer, hideTimer];
  };

  const handleReturnToGateway = () => {
    teacherTransitionTimersRef.current.forEach((id) => window.clearTimeout(id));
    teacherTransitionTimersRef.current = [];
    setTeacherTransitionState('hidden');
    try {
      window.sessionStorage.removeItem(TEACHER_VOICE_SESSION_KEY);
    } catch {
      // ignore
    }
    setIsTeacherSessionUnlocked(false);
    setPortalMode('gateway');
    // Refresh voice profile and active subject settings in case Pak Guru updated them inside Ruang Guru
    setVoiceProfile(loadTeacherVoiceProfile());
    setAdminSettings(loadLocalAdminSettings());
  };

  const handleExitStudentPortal = () => {
    setStudentSnapshot(null);
    setPortalMode('gateway');
    if (typeof window !== 'undefined' && window.location.search.includes('murid=')) {
      const cleanUrl = `${window.location.origin}${window.location.pathname}`;
      window.history.replaceState({}, '', cleanUrl);
    }
  };

  if (isAutoLoadingStudent) {
    return <JoeJoraLoader variant="student" />;
  }

  if (portalMode === 'student' && studentSnapshot) {
    return (
      <Suspense fallback={<JoeJoraLoader variant="student" />}>
        <StudentPortalView
          initialSnapshot={studentSnapshot}
          initialExamId={initialParams.ujianId}
          onExit={handleExitStudentPortal}
        />
      </Suspense>
    );
  }

  if (portalMode === 'remote') {
    return (
      <Suspense fallback={<JoeJoraLoader variant="teacher" />}>
        <TeacherClassroomApp initialForceRemote onReturnToGateway={handleReturnToGateway} />
      </Suspense>
    );
  }

  if (portalMode === 'teacher') {
    return (
      <>
        <Suspense fallback={<JoeJoraLoader variant="teacher" />}>
          <TeacherClassroomApp onReturnToGateway={handleReturnToGateway} />
        </Suspense>
        {teacherTransitionState !== 'hidden' && (
          <JoeJoraLoader
            variant="teacher"
            overlay
            fadingOut={teacherTransitionState === 'fading'}
          />
        )}
      </>
    );
  }

  if (portalMode === 'inspiration') {
    return (
      <Suspense fallback={<JoeJoraLoader variant="inspiration" />}>
        <PublicInspirationGalleryView
          schoolName={adminSettings.schoolName}
          teacherName={adminSettings.teacherName}
          academicYear={adminSettings.academicYear}
          activeSemester={adminSettings.activeSemester}
          onBackToPortal={() => setPortalMode('gateway')}
        />
      </Suspense>
    );
  }

  return (
    <>
      <PortalGatewayScreen
        schoolName={adminSettings.schoolName}
        teacherName={adminSettings.teacherName}
        subjectName={adminSettings.subjectName}
        academicYear={adminSettings.academicYear}
        activeSemester={adminSettings.activeSemester}
        pendingExamId={initialParams.ujianId}
        voiceProfile={voiceProfile}
        isVerifiedGoogleAdmin={isAdminUser(firebaseUser)}
        isTeacherSessionUnlocked={isTeacherSessionUnlocked}
        onSaveVoiceProfile={(profile) => {
          saveTeacherVoiceProfile(profile);
          setVoiceProfile(profile);
        }}
        onEnterTeacherPortal={handleEnterTeacherPortal}
        onOpenTeacherRemote={() => setPortalMode('remote')}
        onEnterStudentPortal={(snap) => {
          setStudentSnapshot(snap);
          setPortalMode('student');
        }}
        onOpenPublicInspiration={() => setPortalMode('inspiration')}
      />
      {bootSplashState !== 'done' && (
        <JoeJoraLoader
          variant="boot"
          overlay
          fadingOut={bootSplashState === 'fading'}
        />
      )}
    </>
  );
};
