import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  BarChart3,
  BookMarked,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronRight,
  Clapperboard,
  ClipboardCheck,
  Cloud,
  CloudOff,
  Copy,
  CreditCard,
  Database,
  Download,
  ExternalLink,
  FileDown,
  FileSpreadsheet,
  FileText,
  Film,
  KeyRound,
  LayoutDashboard,
  LayoutGrid,
  Loader2,
  Lock,
  LogIn,
  LogOut,
  MessageCircleHeart,
  Mic,
  Music,
  NotebookPen,
  PhoneOff,
  Play,
  Plus,
  Presentation,
  Printer,
  QrCode,
  Radio,
  RefreshCw,
  Repeat,
  Save,
  Settings,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Square,
  Star,
  Trash2,
  Trophy,
  Unlock,
  Upload,
  Users,
  Volume2,
  X,
} from 'lucide-react';
import { CURRICULUM_CHAPTERS, type ChapterData, type GradeLevel, type SemesterNumber } from '../data/curriculum';
import {
  EDUCATION_LEVELS,
  SUBJECT_CATALOG,
  formatSubjectDisplayName,
  getDisplayGradeNumber,
  getEducationLevelMeta,
  getSubjectMeta,
  inferEducationLevelFromText,
  inferSubjectIdFromName,
  loadCachedSubjectChapters,
  saveCachedSubjectChapters,
  type EducationLevel,
  type SubjectId,
} from '../data/subjectCatalog';
import type { CharacterBadgeId, StudentPointEvent } from '../data/characterPoints';
import type { TeachingJournalEntry } from '../data/teachingJournal';
import {
  AdminAttendanceChartsPanel,
  AdminCharacterTabPanel,
  AdminJournalTabPanel,
} from './AdminAnalyticsExtras';
import {
  computeAttendanceCounts,
  getAttendanceRecordKey,
  getTodayDateKey,
  normalizeClassName,
  type AttendanceStatus,
  type ClassRoster,
  type DailyAttendanceRecord,
} from '../data/classroomData';
import { formatWitaDateKeyShort, formatWitaDateTime } from '../lib/witaTime';
import {
  ADMIN_EMAIL,
  deleteTeacherSession,
  isAdminUser,
  loadTeacherSessions,
  saveLocalAdminPin,
  type AdminSchoolSettings,
  type ParsedAuthError,
  type SavedTeachingSession,
  type User,
} from '../lib/firebase';
import {
  loadAdminVoiceLockEnabled,
  saveAdminVoiceLockEnabled,
  type TeacherVoiceProfile,
  type VoiceSensitivity,
} from '../lib/voicePrint';
import { AdminVoiceGate } from './AdminVoiceGate';
import {
  getEnabledMusicTracks,
  getMusicTrackById,
  mergeClassroomMusicTracks,
  type ClassroomMusicSettings,
  type ClassroomMusicTrack,
  type MusicTrackId,
} from '../data/classroomMusic';
import type { CustomStageBackgroundItem } from '../lib/customMediaStore';
import { AdminCustomMediaSection } from './AdminCustomMediaSection';
import { exportDailyRollCallPdf } from '../lib/attendancePdfExport';
import { printOrFallbackPdf } from '../lib/printDocument';
import { PdfExportToast, type PdfToastMessage } from './PdfExportToast';
import { AdminStudentImportExportPanel } from './AdminStudentImportExportPanel';
import { exportStudentsCsv } from '../lib/studentRosterCsv';

type AdminTab =
  | 'overview'
  | 'classes'
  | 'attendance'
  | 'character'
  | 'journal'
  | 'music'
  | 'settings'
  | 'sessions';

interface AdminDashboardModalProps {
  isOpen: boolean;
  onClose: () => void;
  unlockedByRobotVoice?: boolean;
  user: User | null;
  isSigningIn: boolean;
  authNotice: ParsedAuthError | null;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  adminSettings: AdminSchoolSettings;
  onSaveAdminSettings: (
    next: AdminSchoolSettings,
    syncToCloud: boolean
  ) => Promise<{ cloudSynced: boolean; error?: string }>;
  rosters: ClassRoster[];
  attendanceMap: Record<string, DailyAttendanceRecord>;
  onImportBackup: (payload: {
    rosters?: ClassRoster[];
    attendanceMap?: Record<string, DailyAttendanceRecord>;
    adminSettings?: Partial<AdminSchoolSettings>;
  }) => void;
  voiceProfile: TeacherVoiceProfile | null;
  voiceProfileActive: boolean;
  onSaveVoiceProfile: (profile: TeacherVoiceProfile) => void;
  autoSync: boolean;
  isDockCollapsed: boolean;
  onToggleAutoSync: (next: boolean) => void;
  onToggleDockCollapsed: (next: boolean) => void;
  onOpenRosterManager: () => void;
  onOpenAttendanceForClass: (classId: string) => void;
  onOpenVoiceEnrollment: () => void;
  onOpenSlideBoard: () => void;
  onOpenRemotePairing: () => void;
  connectedRemotes?: number;
  hostRoomCode?: string;
  onOpenAnalysis: () => void;
  onOpenSummary: () => void;
  onOpenMonthlyReport: () => void;
  onOpenLkpdGenerator: () => void;
  onOpenGuide?: () => void;
  onOpenRoleplayTheater?: () => void;
  onOpenStudentCertificate?: () => void;
  onOpenGradebook?: (initialTab?: 'formatif' | 'sumatif') => void;
  onOpenStudentCards?: () => void;
  onOpenSummativeQrManager?: (tab?: 'exams' | 'tasks' | 'inspirasi') => void;
  isLive?: boolean;
  isConnecting?: boolean;
  activeRobots?: 'joe' | 'jora' | 'both' | 'none';
  onActivateLive?: () => void;
  onStopLive?: () => void;
  onToggleOpeningMusic?: () => void;
  onOpenCurriculum?: () => void;
  onOpenExitTicket?: () => void;
  onOpenIceBreaking?: () => void;
  onOpenInspirationGallery?: () => void;
  onOpenPublicSpeaking?: () => void;
  onCurriculumGenerated?: () => void;
  musicSettings: ClassroomMusicSettings;
  activeMusicTrack: MusicTrackId;
  isMusicPlaying: boolean;
  onUpdateMusicSettings: (
    updater:
      | ClassroomMusicSettings
      | ((prev: ClassroomMusicSettings) => ClassroomMusicSettings)
  ) => void;
  onTogglePlayMusicTrack: (trackId: MusicTrackId) => void;
  onStopMusic: () => void;
  customMusicTracks?: ClassroomMusicTrack[];
  onUploadCustomMusicTrack?: (
    file: File,
    meta: { title: string; badge: string; description: string }
  ) => Promise<void>;
  onDeleteCustomMusicTrack?: (trackId: string) => Promise<void>;
  customStageBackgrounds?: CustomStageBackgroundItem[];
  activeStageBackgroundId?: string;
  onSelectStageBackground?: (id: string) => void;
  onUploadCustomStageBackground?: (
    file: File,
    meta: { name: string; description: string }
  ) => Promise<void>;
  onDeleteCustomStageBackground?: (id: string) => Promise<void>;
  activeClassId: string;
  activeChapter: ChapterData;
  characterPointEvents: StudentPointEvent[];
  teachingJournals: TeachingJournalEntry[];
  lastDebateTopic: string;
  onAwardCharacterPoints: (payload: {
    classId: string;
    studentId: string;
    studentName: string;
    points: number;
    badgeId: CharacterBadgeId;
    reason: string;
    awardedBy: 'joe' | 'jora' | 'guru';
  }) => void;
  onDeleteCharacterPointEvent: (eventId: string) => void;
  onSaveTeachingJournal: (entry: TeachingJournalEntry) => void;
  onDeleteTeachingJournal: (journalId: string) => void;
}

const STATUS_LABELS: Record<AttendanceStatus, string> = {
  hadir: 'Hadir',
  izin: 'Izin',
  sakit: 'Sakit',
  alpha: 'Alpha',
  belum: 'Belum Diabsen',
};

const STATUS_STYLES: Record<AttendanceStatus, string> = {
  hadir: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
  izin: 'bg-sky-500/20 text-sky-300 border-sky-500/40',
  sakit: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
  alpha: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
  belum: 'bg-slate-800 text-slate-400 border-slate-700',
};

function formatDateIndonesian(dateKey: string): string {
  return formatWitaDateKeyShort(dateKey);
}

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function AdminDashboardModal({
  isOpen,
  onClose,
  unlockedByRobotVoice = false,
  user,
  isSigningIn,
  authNotice,
  onSignIn,
  onSignOut,
  adminSettings,
  onSaveAdminSettings,
  rosters,
  attendanceMap,
  onImportBackup,
  voiceProfile,
  voiceProfileActive,
  onSaveVoiceProfile,
  autoSync,
  isDockCollapsed,
  onToggleAutoSync,
  onToggleDockCollapsed,
  onOpenRosterManager,
  onOpenAttendanceForClass,
  onOpenVoiceEnrollment,
  onOpenSlideBoard,
  onOpenRemotePairing,
  connectedRemotes = 0,
  hostRoomCode,
  onOpenAnalysis,
  onOpenSummary,
  onOpenMonthlyReport,
  onOpenLkpdGenerator,
  onOpenGuide,
  onOpenRoleplayTheater,
  onOpenStudentCertificate,
  onOpenGradebook,
  onOpenStudentCards,
  onOpenSummativeQrManager,
  isLive = false,
  isConnecting = false,
  activeRobots = 'both',
  onActivateLive,
  onStopLive,
  onToggleOpeningMusic,
  onOpenCurriculum,
  onOpenExitTicket,
  onOpenIceBreaking,
  onOpenInspirationGallery,
  onOpenPublicSpeaking,
  onCurriculumGenerated,
  musicSettings,
  activeMusicTrack,
  isMusicPlaying,
  onUpdateMusicSettings,
  onTogglePlayMusicTrack,
  onStopMusic,
  customMusicTracks = [],
  onUploadCustomMusicTrack,
  onDeleteCustomMusicTrack,
  customStageBackgrounds = [],
  activeStageBackgroundId = 'default',
  onSelectStageBackground,
  onUploadCustomStageBackground,
  onDeleteCustomStageBackground,
  activeClassId,
  activeChapter,
  characterPointEvents,
  teachingJournals,
  lastDebateTopic,
  onAwardCharacterPoints,
  onDeleteCharacterPointEvent,
  onSaveTeachingJournal,
  onDeleteTeachingJournal,
}: AdminDashboardModalProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [adminVoiceLockEnabled, setAdminVoiceLockEnabled] = useState<boolean>(() =>
    loadAdminVoiceLockEnabled()
  );
  const [isUnlocked, setIsUnlocked] = useState<boolean>(() => !loadAdminVoiceLockEnabled());

  // Attendance tab filter state
  const todayKey = useMemo(() => getTodayDateKey(), []);
  const [filterClassId, setFilterClassId] = useState<string>('ALL');
  const [filterDate, setFilterDate] = useState<string>(todayKey);
  const [copiedWa, setCopiedWa] = useState<boolean>(false);
  const [isExportingAttendancePdf, setIsExportingAttendancePdf] = useState<boolean>(false);
  const [isPrintingAttendance, setIsPrintingAttendance] = useState<boolean>(false);
  const [pdfToast, setPdfToast] = useState<PdfToastMessage | null>(null);

  // Backup import state
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [backupNotice, setBackupNotice] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Quick create / delete class state inside Kelas & Siswa tab
  const [newClassName, setNewClassName] = useState<string>('');
  const [newClassGrade, setNewClassGrade] = useState<7 | 8 | 9>(7);
  const [classFormNotice, setClassFormNotice] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [confirmDeleteClassId, setConfirmDeleteClassId] = useState<string | null>(null);

  // Settings form state
  const [draftSettings, setDraftSettings] = useState<AdminSchoolSettings>(adminSettings);
  const [isSavingSettings, setIsSavingSettings] = useState<boolean>(false);
  const [settingsFeedback, setSettingsFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [isGeneratingAiCurriculum, setIsGeneratingAiCurriculum] = useState<boolean>(false);
  const [voiceLockFeedback, setVoiceLockFeedback] = useState<string | null>(null);

  // Cloud sessions state
  const [sessions, setSessions] = useState<SavedTeachingSession[]>([]);
  const [loadingSessions, setLoadingSessions] = useState<boolean>(false);
  const [sessionsError, setSessionsError] = useState<string | null>(null);
  const [deletingSessionId, setDeletingSessionId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const isVerifiedAdmin = isAdminUser(user);
  const currentAppUrl = typeof window !== 'undefined' ? window.location.href : '/';

  // Sync draft settings whenever parent settings change or modal opens
  useEffect(() => {
    if (isOpen) {
      // Clear any leftover legacy local PIN — Admin Dashboard now uses voice verification without PIN
      saveLocalAdminPin('');
      setDraftSettings(adminSettings);
      setSettingsFeedback(null);
      setBackupNotice(null);
      setVoiceLockFeedback(null);
      const voiceLockOn = loadAdminVoiceLockEnabled();
      setAdminVoiceLockEnabled(voiceLockOn);
      if (!voiceLockOn || unlockedByRobotVoice) {
        setIsUnlocked(true);
      } else {
        setIsUnlocked(false);
      }
    } else {
      const voiceLockOn = loadAdminVoiceLockEnabled();
      setIsUnlocked(!voiceLockOn);
    }
  }, [adminSettings, isOpen, unlockedByRobotVoice]);

  // Load cloud sessions when signed in and modal opens
  const refreshSessions = async () => {
    if (!user) {
      setSessions([]);
      return;
    }
    setLoadingSessions(true);
    setSessionsError(null);
    try {
      const list = await loadTeacherSessions();
      setSessions(list);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setSessionsError(
        msg.includes('permission') || msg.includes('PERMISSION_DENIED')
          ? 'Tidak memiliki izin membaca arsip cloud. Pastikan masuk dengan akun Google yang terverifikasi.'
          : 'Gagal memuat arsip sesi dari Cloud. Periksa koneksi internet Anda.'
      );
    } finally {
      setLoadingSessions(false);
    }
  };

  useEffect(() => {
    if (isOpen && user) {
      void refreshSessions();
    } else if (!user) {
      setSessions([]);
    }
  }, [isOpen, user]);

  // Available dates across all attendance records + today
  const availableDates = useMemo(() => {
    const set = new Set<string>([todayKey]);
    for (const rec of Object.values(attendanceMap)) {
      if (rec?.date) set.add(rec.date);
    }
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [attendanceMap, todayKey]);

  // Aggregate stats for Overview
  const stats = useMemo(() => {
    const totalClasses = rosters.length;
    const totalStudents = rosters.reduce((acc, r) => acc + r.students.length, 0);
    let todayHadir = 0;
    let todayRecorded = 0;
    let todayTotal = 0;

    for (const roster of rosters) {
      const rec = attendanceMap[getAttendanceRecordKey(roster.id, todayKey)];
      const counts = computeAttendanceCounts(roster, rec?.statuses ?? {});
      todayHadir += counts.hadir;
      todayRecorded += counts.total - counts.belum;
      todayTotal += counts.total;
    }

    const attendancePct =
      todayRecorded > 0 ? Math.round((todayHadir / todayRecorded) * 100) : 0;

    return {
      totalClasses,
      totalStudents,
      todayHadir,
      todayRecorded,
      todayTotal,
      attendancePct,
      totalChapters: CURRICULUM_CHAPTERS.length,
      totalCaseStudies: CURRICULUM_CHAPTERS.length * 10,
    };
  }, [attendanceMap, rosters, todayKey]);

  // Filtered attendance rows for Tab 2
  const attendanceReport = useMemo(() => {
    const selectedRosters =
      filterClassId === 'ALL' ? rosters : rosters.filter((r) => r.id === filterClassId);

    const rows: {
      classId: string;
      className: string;
      studentNumber: number;
      studentName: string;
      status: AttendanceStatus;
    }[] = [];

    let hadir = 0;
    let izin = 0;
    let sakit = 0;
    let alpha = 0;
    let belum = 0;

    for (const roster of selectedRosters) {
      const rec = attendanceMap[getAttendanceRecordKey(roster.id, filterDate)];
      const statuses = rec?.statuses ?? {};
      for (const s of roster.students) {
        const status: AttendanceStatus = statuses[s.id] ?? 'belum';
        rows.push({
          classId: roster.id,
          className: roster.className,
          studentNumber: s.number,
          studentName: s.name,
          status,
        });
        if (status === 'hadir') hadir++;
        else if (status === 'izin') izin++;
        else if (status === 'sakit') sakit++;
        else if (status === 'alpha') alpha++;
        else belum++;
      }
    }

    const total = rows.length;
    const recorded = total - belum;
    const pct = recorded > 0 ? Math.round((hadir / recorded) * 100) : 0;

    return { rows, total, hadir, izin, sakit, alpha, belum, pct };
  }, [attendanceMap, filterClassId, filterDate, rosters]);

  if (!isOpen) return null;

  const handleExportCsv = () => {
    const header = ['Tanggal', 'Kelas', 'No Absen', 'Nama Siswa', 'Status Kehadiran'];
    const lines = [
      header.map(escapeCsvCell).join(','),
      ...attendanceReport.rows.map((r) =>
        [
          filterDate,
          `Kelas ${r.className}`,
          r.studentNumber,
          r.studentName,
          STATUS_LABELS[r.status],
        ]
          .map(escapeCsvCell)
          .join(',')
      ),
    ];
    const csvBlob = new Blob(['\uFEFF' + lines.join('\r\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(csvBlob);
    const a = document.createElement('a');
    const clsSuffix =
      filterClassId === 'ALL'
        ? 'semua-kelas'
        : (rosters.find((r) => r.id === filterClassId)?.className || 'kelas').toLowerCase();
    a.href = url;
    a.download = `rekap-absensi-${clsSuffix}-${filterDate}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleExportAttendancePdf = async () => {
    if (isExportingAttendancePdf) return;
    setIsExportingAttendancePdf(true);
    try {
      const selectedRoster =
        filterClassId === 'ALL' ? null : rosters.find((r) => r.id === filterClassId) ?? null;
      const scopeLabel = selectedRoster
        ? `Kelas ${selectedRoster.className} (Fase D · Kelas ${selectedRoster.grade} SMP)`
        : `Semua Kelas (${rosters.length} Kelas)`;
      const classSlug = selectedRoster ? `Kelas_${selectedRoster.className}` : 'Semua_Kelas';
      const dateLabel = formatDateIndonesian(filterDate);

      const { fileName } = await exportDailyRollCallPdf({
        scopeLabel,
        classSlug,
        dateKey: filterDate,
        dateLabel,
        includeClassColumn: filterClassId === 'ALL',
        schoolSettings: {
          schoolName: adminSettings.schoolName,
          teacherName: adminSettings.teacherName,
          subjectName: adminSettings.subjectName,
          academicYear: adminSettings.academicYear,
          activeSemester: adminSettings.activeSemester,
        },
        summary: {
          total: attendanceReport.total,
          hadir: attendanceReport.hadir,
          izin: attendanceReport.izin,
          sakit: attendanceReport.sakit,
          alpha: attendanceReport.alpha,
          belum: attendanceReport.belum,
          attendancePct: attendanceReport.pct,
        },
        rows: attendanceReport.rows.map((r) => ({
          className: r.className,
          studentNumber: r.studentNumber,
          studentName: r.studentName,
          status: r.status,
        })),
      });

      setPdfToast({
        id: Date.now(),
        type: 'success',
        title: 'PDF Rekap Presensi Harian Diunduh',
        detail: `${selectedRoster ? `Kelas ${selectedRoster.className}` : 'Semua Kelas'} (${dateLabel}) disimpan sebagai ${fileName}.`,
      });
    } catch {
      setPdfToast({
        id: Date.now(),
        type: 'error',
        title: 'Gagal Membuat PDF Presensi',
        detail: 'Terjadi kendala saat menyiapkan dokumen PDF. Silakan coba lagi.',
      });
    } finally {
      setIsExportingAttendancePdf(false);
    }
  };

  const handlePrintAttendance = async () => {
    if (isPrintingAttendance) return;
    setIsPrintingAttendance(true);
    const esc = (v: string) =>
      v
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');

    const selectedRoster =
      filterClassId === 'ALL' ? null : rosters.find((r) => r.id === filterClassId) ?? null;
    const scopeLabel = selectedRoster
      ? `Kelas ${selectedRoster.className} (Fase D · Kelas ${selectedRoster.grade} SMP)`
      : `Semua Kelas (${rosters.length} Kelas)`;
    const classSlug = selectedRoster ? `Kelas_${selectedRoster.className}` : 'Semua_Kelas';
    const dateLabel = formatDateIndonesian(filterDate);
    const includeClassCol = filterClassId === 'ALL';

    const rowsHtml = attendanceReport.rows
      .map(
        (r) => `
      <tr>
        ${includeClassCol ? `<td style="text-align:center;"><strong>${esc(r.className)}</strong></td>` : ''}
        <td style="text-align:center;">${r.studentNumber}</td>
        <td>${esc(r.studentName)}</td>
        <td style="text-align:center;"><strong>${esc(STATUS_LABELS[r.status])}</strong></td>
      </tr>`
      )
      .join('');

    const styles = `
      #pak-guru-print-sheet h1, #pak-guru-print-sheet h2 { margin: 0; text-align: center; color: #0f172a; }
      #pak-guru-print-sheet h1 { font-size: 13pt; font-weight: 800; }
      #pak-guru-print-sheet h2 { font-size: 10.5pt; font-weight: 600; color: #334155; margin-top: 2px; }
      #pak-guru-print-sheet .sub { text-align: center; font-size: 9pt; color: #475569; margin: 4px 0 12px; border-bottom: 2px solid #0d2459; padding-bottom: 8px; }
      #pak-guru-print-sheet .kpi { display: flex; justify-content: space-between; gap: 8px; margin-bottom: 12px; }
      #pak-guru-print-sheet .kpi div { flex: 1; border: 1px solid #94a3b8; border-radius: 4px; padding: 6px; text-align: center; font-size: 8.5pt; }
      #pak-guru-print-sheet table { width: 100%; border-collapse: collapse; font-size: 8.8pt; }
      #pak-guru-print-sheet th, #pak-guru-print-sheet td { border: 1px solid #64748b; padding: 4.5px 6px; color: #0f172a; }
      #pak-guru-print-sheet th { background: #e2e8f0; font-weight: 700; }
      #pak-guru-print-sheet .footer { margin-top: 22px; text-align: right; font-size: 9.5pt; page-break-inside: avoid; }
    `;

    const bodyHtml = `
      <h1>REKAPITULASI PRESENSI HARIAN SISWA</h1>
      <h2>${esc(adminSettings.schoolName)} — ${esc(adminSettings.subjectName.toUpperCase())}</h2>
      <div class="sub">${esc(scopeLabel)} · Tanggal: ${esc(dateLabel)} · TA ${esc(adminSettings.academicYear)} (Semester ${esc(adminSettings.activeSemester)})</div>
      <div class="kpi">
        <div><strong>${attendanceReport.total}</strong><br/>Total Siswa</div>
        <div><strong>${attendanceReport.hadir} (${attendanceReport.pct}%)</strong><br/>Hadir</div>
        <div><strong>${attendanceReport.izin}</strong><br/>Izin</div>
        <div><strong>${attendanceReport.sakit}</strong><br/>Sakit</div>
        <div><strong>${attendanceReport.alpha}</strong><br/>Alpha</div>
      </div>
      <table>
        <thead>
          <tr>
            ${includeClassCol ? '<th style="width:14%;">Kelas</th>' : ''}
            <th style="width:10%;">No</th>
            <th>Nama Siswa</th>
            <th style="width:24%;">Status Kehadiran</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
      <div class="footer">
        <p>Guru ${esc(adminSettings.subjectName)},</p>
        <div style="height:48px;"></div>
        <p><strong>${esc(adminSettings.teacherName)}</strong></p>
      </div>
    `;

    try {
      const result = await printOrFallbackPdf({
        documentTitle: `Rekap Presensi Harian ${classSlug} - ${filterDate}`,
        styles,
        bodyHtml,
        onFallbackPdf: () =>
          exportDailyRollCallPdf({
            scopeLabel,
            classSlug,
            dateKey: filterDate,
            dateLabel,
            includeClassColumn: includeClassCol,
            schoolSettings: {
              schoolName: adminSettings.schoolName,
              teacherName: adminSettings.teacherName,
              subjectName: adminSettings.subjectName,
              academicYear: adminSettings.academicYear,
              activeSemester: adminSettings.activeSemester,
            },
            summary: {
              total: attendanceReport.total,
              hadir: attendanceReport.hadir,
              izin: attendanceReport.izin,
              sakit: attendanceReport.sakit,
              alpha: attendanceReport.alpha,
              belum: attendanceReport.belum,
              attendancePct: attendanceReport.pct,
            },
            rows: attendanceReport.rows.map((r) => ({
              className: r.className,
              studentNumber: r.studentNumber,
              studentName: r.studentName,
              status: r.status,
            })),
            autoPrint: true,
          }),
      });

      if (result.mode === 'pdf-fallback') {
        setPdfToast({
          id: Date.now(),
          type: 'success',
          title: 'PDF Presensi Siap Cetak Diunduh',
          detail: `Dialog cetak langsung dibatasi pada tampilan pratinjau. File ${result.fileName} sudah diunduh dan siap langsung dicetak.`,
        });
      }
    } catch {
      setPdfToast({
        id: Date.now(),
        type: 'error',
        title: 'Gagal Mencetak Presensi',
        detail: 'Silakan gunakan tombol "Unduh PDF" untuk mencetak dari file PDF.',
      });
    } finally {
      setIsPrintingAttendance(false);
    }
  };

  const handleCopyWhatsApp = async () => {
    const classLabel =
      filterClassId === 'ALL'
        ? 'Semua Kelas'
        : `Kelas ${rosters.find((r) => r.id === filterClassId)?.className ?? ''}`;
    const absentLines = attendanceReport.rows
      .filter((r) => r.status === 'izin' || r.status === 'sakit' || r.status === 'alpha')
      .map(
        (r) =>
          `- ${r.studentName} (${r.className}): ${STATUS_LABELS[r.status]}`
      );

    const text = [
      `*REKAP ABSENSI ${adminSettings.schoolName.toUpperCase()}*`,
      `Guru: ${adminSettings.teacherName}`,
      `Mapel: ${adminSettings.subjectName}`,
      `Tanggal: ${formatDateIndonesian(filterDate)}`,
      `Cakupan: ${classLabel}`,
      ``,
      `Hadir: ${attendanceReport.hadir} | Izin: ${attendanceReport.izin} | Sakit: ${attendanceReport.sakit} | Alpha: ${attendanceReport.alpha} | Belum: ${attendanceReport.belum}`,
      `Persentase Hadir: ${attendanceReport.pct}%`,
      ...(absentLines.length > 0
        ? ['', '*Catatan Tidak Hadir:*', ...absentLines]
        : ['', '_Semua siswa yang terabsen hadir dengan baik._']),
    ].join('\n');

    try {
      await navigator.clipboard.writeText(text);
      setCopiedWa(true);
      window.setTimeout(() => setCopiedWa(false), 2500);
    } catch {
      setCopiedWa(false);
    }
  };

  const handleExportJsonBackup = () => {
    const payload = {
      app: 'Pak Guru Asari - JOE',
      version: 1,
      exportedAt: new Date().toISOString(),
      adminSettings,
      rosters,
      attendanceMap,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `backup-admin-pak-guru-asari-${todayKey}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setBackupNotice({
      type: 'success',
      text: 'File cadangan JSON berhasil diunduh ke perangkat Anda.',
    });
  };

  const handleImportJsonFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as {
        rosters?: unknown;
        attendanceMap?: unknown;
        adminSettings?: unknown;
      };
      const hasValidRosters = Array.isArray(parsed.rosters) && parsed.rosters.length > 0;
      const hasValidAttendance =
        parsed.attendanceMap && typeof parsed.attendanceMap === 'object';
      const hasValidSettings =
        parsed.adminSettings && typeof parsed.adminSettings === 'object';

      if (!hasValidRosters && !hasValidAttendance && !hasValidSettings) {
        setBackupNotice({
          type: 'error',
          text: 'Format file JSON tidak dikenali sebagai cadangan Dashboard Admin.',
        });
        return;
      }

      onImportBackup({
        rosters: hasValidRosters ? (parsed.rosters as ClassRoster[]) : undefined,
        attendanceMap: hasValidAttendance
          ? (parsed.attendanceMap as Record<string, DailyAttendanceRecord>)
          : undefined,
        adminSettings: hasValidSettings
          ? (parsed.adminSettings as Partial<AdminSchoolSettings>)
          : undefined,
      });

      setBackupNotice({
        type: 'success',
        text: 'Data cadangan berhasil dipulihkan ke aplikasi!',
      });
    } catch {
      setBackupNotice({
        type: 'error',
        text: 'File gagal dibaca. Pastikan file adalah cadangan JSON yang valid.',
      });
    }
  };

  const handleQuickAddClass = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = normalizeClassName(newClassName).slice(0, 30);
    if (!cleaned) {
      setClassFormNotice({
        type: 'error',
        text: 'Masukkan nama kelas terlebih dahulu (misalnya: 7C, 8B, atau 9D).',
      });
      return;
    }

    if (rosters.some((r) => normalizeClassName(r.className) === cleaned)) {
      setClassFormNotice({
        type: 'error',
        text: `Kelas ${cleaned} sudah terdaftar.`,
      });
      return;
    }

    const inferredGrade: 7 | 8 | 9 = cleaned.startsWith('9')
      ? 9
      : cleaned.startsWith('8')
        ? 8
        : cleaned.startsWith('7')
          ? 7
          : newClassGrade;

    const baseSlug = cleaned.toLowerCase().replace(/[^a-z0-9]/g, '') || 'baru';
    let candidateId = `kelas-${baseSlug}`.slice(0, 64);
    if (rosters.some((r) => r.id === candidateId)) {
      candidateId = `kelas-${baseSlug}-${Date.now().toString(36)}`.slice(0, 64);
    }

    const created: ClassRoster = {
      id: candidateId,
      className: cleaned,
      grade: inferredGrade,
      students: [],
    };

    onImportBackup({ rosters: [...rosters, created] });
    setNewClassName('');
    setNewClassGrade(inferredGrade);
    setClassFormNotice({
      type: 'success',
      text: `Kelas ${cleaned} (Tingkat ${inferredGrade}) berhasil dibuat! Anda bisa langsung impor CSV atau tambah siswa.`,
    });
  };

  const handleQuickDeleteClass = (classId: string) => {
    if (rosters.length <= 1) return;
    const target = rosters.find((r) => r.id === classId);
    const next = rosters.filter((r) => r.id !== classId);
    onImportBackup({ rosters: next });
    setConfirmDeleteClassId(null);
    if (target) {
      setClassFormNotice({
        type: 'success',
        text: `Kelas ${target.className} telah dihapus dari daftar rombel.`,
      });
    }
  };

  const handleSaveSettingsSubmit = async (syncToCloud: boolean) => {
    setIsSavingSettings(true);
    setSettingsFeedback(null);
    const result = await onSaveAdminSettings(draftSettings, syncToCloud);
    setIsSavingSettings(false);
    if (result.error) {
      setSettingsFeedback({
        type: 'error',
        text: `Pengaturan tersimpan di perangkat lokal, namun gagal sinkron ke Cloud: ${result.error}`,
      });
    } else if (result.cloudSynced) {
      setSettingsFeedback({
        type: 'success',
        text: 'Pengaturan profil & sekolah berhasil disimpan lokal dan disinkronkan ke Cloud Firebase!',
      });
    } else {
      setSettingsFeedback({
        type: 'success',
        text: 'Pengaturan profil & sekolah berhasil disimpan di perangkat lokal.',
      });
    }
  };

  const handleToggleAdminVoiceLock = (enabled: boolean) => {
    saveAdminVoiceLockEnabled(enabled);
    setAdminVoiceLockEnabled(enabled);
    setVoiceLockFeedback(
      enabled
        ? 'Verifikasi suara Pak Guru Asari diaktifkan. Dashboard Admin akan selalu memverifikasi suara Anda tanpa PIN.'
        : 'Kunci verifikasi suara Admin dinonaktifkan sementara.'
    );
  };

  const handleVoiceSensitivityChange = (nextSens: VoiceSensitivity) => {
    if (!voiceProfile) return;
    onSaveVoiceProfile({ ...voiceProfile, sensitivity: nextSens });
    setVoiceLockFeedback(`Ketelitian verifikasi suara diubah ke "${nextSens}".`);
  };

  const handleDeleteSession = async (sessionId: string) => {
    setDeletingSessionId(sessionId);
    try {
      await deleteTeacherSession(sessionId);
      setSessions((prev) => prev.filter((s) => s.id !== sessionId));
      setConfirmDeleteId(null);
    } catch {
      setSessionsError('Gagal menghapus arsip sesi. Coba muat ulang.');
    } finally {
      setDeletingSessionId(null);
    }
  };

  const navGroups: {
    groupLabel: string;
    items: {
      id: AdminTab;
      label: string;
      description: string;
      icon: typeof LayoutDashboard;
    }[];
  }[] = [
    {
      groupLabel: '01 · Utama',
      items: [
        {
          id: 'overview',
          label: 'Ringkasan',
          description: 'Ringkasan kelas, presensi hari ini, dan pintasan perangkat mengajar.',
          icon: LayoutDashboard,
        },
      ],
    },
    {
      groupLabel: '02 · Siswa & Kelas',
      items: [
        {
          id: 'classes',
          label: 'Kelas & Siswa',
          description: 'Ekspor & impor cepat siswa (CSV/Excel), daftar rombel, dan cadangan data.',
          icon: Users,
        },
        {
          id: 'attendance',
          label: 'Rekap Absensi',
          description: 'Laporan kehadiran harian, ekspor PDF/CSV, salin WhatsApp, dan grafik.',
          icon: ClipboardCheck,
        },
        {
          id: 'character',
          label: 'Karakter & Poin',
          description: 'Poin keaktifan murid dan lencana karakter Profil Pelajar Pancasila.',
          icon: Award,
        },
      ],
    },
    {
      groupLabel: '03 · Pembelajaran',
      items: [
        {
          id: 'journal',
          label: 'Jurnal Mengajar',
          description: 'Catatan agenda pertemuan harian dan arsip aktivitas pembelajaran.',
          icon: BookMarked,
        },
        {
          id: 'music',
          label: 'Musik & Latar',
          description: 'Audio pembuka kelas, unggah musik kustom, dan latar panggung 3D.',
          icon: Music,
        },
      ],
    },
    {
      groupLabel: '04 · Sistem',
      items: [
        {
          id: 'settings',
          label: 'Profil & Pengaturan',
          description: 'Identitas guru & sekolah, preferensi JOE & JORA, serta keamanan akses.',
          icon: Settings,
        },
        {
          id: 'sessions',
          label: 'Riwayat Cloud',
          description: 'Arsip sesi pembelajaran dan evaluasi yang tersinkron di Cloud.',
          icon: Cloud,
        },
      ],
    },
  ];

  const allNavItems = navGroups.flatMap((g) => g.items);
  const currentSection = allNavItems.find((item) => item.id === activeTab) ?? allNavItems[0];

  const liveBotLabel =
    activeRobots === 'jora'
      ? 'JORA'
      : activeRobots === 'both'
        ? 'JOE & JORA'
        : 'JOE';

  const overviewGroups = [
    {
      step: '01',
      title: 'Ruang Kelas & Mengajar',
      items: [
        ...(onActivateLive && onStopLive
          ? [
              {
                key: 'live-robot',
                title: isLive || isConnecting ? 'Hentikan Suara Live' : `Aktifkan ${liveBotLabel}`,
                subtitle: isConnecting
                  ? 'Menghubungkan asisten...'
                  : isLive
                    ? `Suara ${liveBotLabel} sedang aktif`
                    : 'Mulai sesi suara asisten kelas',
                icon: isLive || isConnecting ? PhoneOff : Radio,
                iconClass: isLive || isConnecting ? 'text-rose-400' : 'text-sky-400',
                onClick: () => {
                  if (isLive || isConnecting) {
                    onStopLive();
                  } else {
                    onClose();
                    onActivateLive();
                  }
                },
              },
            ]
          : []),
        ...(onOpenCurriculum
          ? [
              {
                key: 'curriculum',
                title: 'Materi Kurikulum',
                subtitle: `Kelas ${activeChapter.grade} · Bab ${activeChapter.chapterNumber}`,
                icon: LayoutGrid,
                iconClass: 'text-sky-400',
                onClick: () => {
                  onClose();
                  onOpenCurriculum();
                },
              },
            ]
          : []),
        {
          key: 'slide-board',
          title: 'Papan Slide',
          subtitle: 'Presentasi & materi interaktif',
          icon: Presentation,
          iconClass: 'text-sky-400',
          onClick: () => {
            onClose();
            onOpenSlideBoard();
          },
        },
        {
          key: 'live-attendance',
          title: 'Absensi Live',
          subtitle: 'Papan presensi suara kelas',
          icon: ClipboardCheck,
          iconClass: 'text-emerald-400',
          onClick: () => {
            onClose();
            onOpenAttendanceForClass(activeClassId || rosters[0]?.id || '');
          },
        },
        {
          key: 'summary',
          title: 'Rangkuman Materi',
          subtitle: 'Ringkasan bab untuk siswa',
          icon: NotebookPen,
          iconClass: 'text-emerald-400',
          onClick: () => {
            onClose();
            onOpenSummary();
          },
        },
        ...(onOpenExitTicket
          ? [
              {
                key: 'reflection',
                title: 'Refleksi 2 Menit',
                subtitle: 'Exit ticket & jurnal otomatis',
                icon: MessageCircleHeart,
                iconClass: 'text-indigo-400',
                onClick: () => {
                  onClose();
                  onOpenExitTicket();
                },
              },
            ]
          : []),
        ...(onOpenIceBreaking
          ? [
              {
                key: 'ice-breaking',
                title: 'Ice Breaking',
                subtitle: 'Galeri 14 video penyegar kelas',
                icon: Film,
                iconClass: 'text-amber-400',
                onClick: () => {
                  onClose();
                  onOpenIceBreaking();
                },
              },
            ]
          : []),
        ...(onOpenInspirationGallery
          ? [
              {
                key: 'inspiration-gallery',
                title: 'Dashboard Inspirasi',
                subtitle: 'Aktivitas berbagi Ruang Murid',
                icon: Sparkles,
                iconClass: 'text-amber-300',
                onClick: () => {
                  onClose();
                  onOpenInspirationGallery();
                },
              },
            ]
          : []),
        ...(onOpenPublicSpeaking
          ? [
              {
                key: 'public-speaking',
                title: 'Materi Khusus · Public Speaking',
                subtitle: 'Grafik motion & latihan mic SMP',
                icon: Mic,
                iconClass: 'text-sky-400',
                onClick: () => {
                  onClose();
                  onOpenPublicSpeaking();
                },
              },
            ]
          : []),
        ...(onToggleOpeningMusic
          ? [
              {
                key: 'opening-music',
                title: isMusicPlaying ? 'Matikan Musik' : 'Putar Musik Pembuka',
                subtitle: getMusicTrackById(
                  isMusicPlaying ? activeMusicTrack : musicSettings.defaultTrack,
                  customMusicTracks
                ).shortLabel,
                icon: Music,
                iconClass: isMusicPlaying ? 'text-amber-400' : 'text-amber-300',
                onClick: () => {
                  onToggleOpeningMusic();
                },
              },
            ]
          : []),
      ],
    },
    {
      step: '02',
      title: 'Evaluasi & Laporan',
      items: [
        ...(onOpenGradebook
          ? [
              {
                key: 'gradebook',
                title: 'Buku Nilai Guru',
                subtitle: 'Formatif & sumatif rapor',
                icon: BookMarked,
                iconClass: 'text-emerald-400',
                onClick: () => {
                  onClose();
                  onOpenGradebook('formatif');
                },
              },
            ]
          : []),
        {
          key: 'monthly',
          title: 'Rekap Bulanan',
          subtitle: 'Laporan PDF & wali kelas',
          icon: BarChart3,
          iconClass: 'text-sky-400',
          onClick: () => {
            onClose();
            onOpenMonthlyReport();
          },
        },
        ...(onOpenSummativeQrManager
          ? [
              {
                key: 'qr-exams',
                title: 'Ujian QR & Tugas',
                subtitle: 'SLM/SAS, rubrik & inspirasi',
                icon: QrCode,
                iconClass: 'text-violet-400',
                onClick: () => {
                  onClose();
                  onOpenSummativeQrManager('exams');
                },
              },
            ]
          : []),
        {
          key: 'analysis',
          title: 'Analisis AI',
          subtitle: 'Evaluasi tingkat Bloom',
          icon: BarChart3,
          iconClass: 'text-indigo-400',
          onClick: () => {
            onClose();
            onOpenAnalysis();
          },
        },
      ],
    },
    {
      step: '03',
      title: 'Kelas & Administrasi Murid',
      items: [
        {
          key: 'roster-manager',
          title: 'Edit Manual Kelas',
          subtitle: 'Tambah / ubah satu per satu',
          icon: Users,
          iconClass: 'text-sky-400',
          onClick: () => {
            onClose();
            onOpenRosterManager();
          },
        },
        ...(onOpenStudentCards
          ? [
              {
                key: 'student-cards',
                title: 'Kartu Murid 3D',
                subtitle: 'Kode acak & cetak A4',
                icon: CreditCard,
                iconClass: 'text-cyan-400',
                onClick: () => {
                  onClose();
                  onOpenStudentCards();
                },
              },
            ]
          : []),
        {
          key: 'lkpd',
          title: 'LKPD & Rubrik',
          subtitle: 'Lembar kerja siap cetak PDF',
          icon: FileText,
          iconClass: 'text-amber-400',
          onClick: () => {
            onClose();
            onOpenLkpdGenerator();
          },
        },
        ...(onOpenStudentCertificate
          ? [
              {
                key: 'certificate',
                title: 'Piagam Teladan',
                subtitle: 'Cetak PDF & panggung',
                icon: Trophy,
                iconClass: 'text-amber-300',
                onClick: () => {
                  onClose();
                  onOpenStudentCertificate();
                },
              },
            ]
          : []),
      ],
    },
    {
      step: '04',
      title: 'Media & Perangkat Kelas',
      items: [
        ...(onOpenRoleplayTheater
          ? [
              {
                key: 'roleplay',
                title: 'Sandiwara Pancasila',
                subtitle: 'Akting JOE & JORA',
                icon: Clapperboard,
                iconClass: 'text-amber-400',
                onClick: () => {
                  onClose();
                  onOpenRoleplayTheater();
                },
              },
            ]
          : []),
        {
          key: 'music',
          title: `Musik & Latar (${5 + customMusicTracks.length})`,
          subtitle: isMusicPlaying
            ? `Diputar: ${getMusicTrackById(activeMusicTrack, customMusicTracks).shortLabel}`
            : `Default: ${getMusicTrackById(musicSettings.defaultTrack, customMusicTracks).shortLabel}`,
          icon: Music,
          iconClass: 'text-amber-300',
          onClick: () => setActiveTab('music'),
        },
        {
          key: 'remote',
          title: 'Kontrol dari HP (PID)',
          subtitle:
            connectedRemotes > 0
              ? `${connectedRemotes} HP terhubung · Ruang ${hostRoomCode || ''}`
              : hostRoomCode
              ? `Scan QR · Kode ${hostRoomCode}`
              : 'Kendali Papan Interaktif dari HP',
          icon: Smartphone,
          iconClass: connectedRemotes > 0 ? 'text-emerald-400' : 'text-sky-400',
          onClick: () => {
            onClose();
            onOpenRemotePairing();
          },
        },
        {
          key: 'voice',
          title: 'Kenali Suara',
          subtitle: voiceProfileActive ? 'Sidik suara aktif' : 'Belum direkam',
          icon: ShieldCheck,
          iconClass: voiceProfileActive ? 'text-emerald-400' : 'text-slate-400',
          onClick: () => {
            onClose();
            onOpenVoiceEnrollment();
          },
        },
        ...(onOpenGuide
          ? [
              {
                key: 'guide',
                title: 'Panduan Lengkap',
                subtitle: 'Daftar perintah JOE & JORA',
                icon: BookOpen,
                iconClass: 'text-sky-400',
                onClick: () => {
                  onClose();
                  onOpenGuide();
                },
              },
            ]
          : []),
      ],
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-sm p-2 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Dashboard Admin Pak Guru Asari"
    >
      <div className="relative w-full max-w-[1220px] h-[92dvh] max-h-[860px] rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl flex flex-col overflow-hidden text-slate-100">
        {/* ==================== COMPACT HEADER ==================== */}
        <header className="px-4 sm:px-6 py-3 bg-slate-950 border-b border-slate-800/90 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-sky-500/15 border border-sky-500/30 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-4 h-4 text-sky-400" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-white tracking-tight truncate">
                Ruang Admin · {adminSettings.teacherName}
              </h2>
              <p className="text-[11px] text-slate-400 truncate">
                {adminSettings.schoolName} · {adminSettings.subjectName} · TA{' '}
                {adminSettings.academicYear} (Semester {adminSettings.activeSemester})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden sm:inline-flex items-center gap-1.5 text-xs text-slate-400 whitespace-nowrap">
              <span
                className={`w-2 h-2 rounded-full ${
                  isVerifiedAdmin
                    ? 'bg-emerald-400'
                    : user
                      ? 'bg-sky-400'
                      : 'bg-amber-400'
                }`}
              />
              {isVerifiedAdmin
                ? 'Cloud Terverifikasi'
                : user
                  ? 'Cloud Aktif'
                  : 'Mode Lokal'}
            </span>

            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup Dashboard Admin"
              className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-white transition-colors cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* ==================== ACCESS GATE ==================== */}
        {!isUnlocked ? (
          <AdminVoiceGate
            voiceProfile={voiceProfile}
            isVerifiedGoogleAdmin={isVerifiedAdmin}
            onUnlocked={() => setIsUnlocked(true)}
            onSaveVoiceProfile={(built) => {
              onSaveVoiceProfile(built);
              saveAdminVoiceLockEnabled(true);
              setAdminVoiceLockEnabled(true);
            }}
          />
        ) : (
          <div className="flex-1 min-h-0 flex flex-col md:flex-row">
            {/* ==================== DESKTOP SEQUENTIAL SIDEBAR ==================== */}
            <aside className="hidden md:flex md:flex-col w-56 lg:w-60 shrink-0 bg-slate-950/90 border-r border-slate-800/90">
              <nav
                aria-label="Navigasi Ruang Admin"
                className="flex-1 overflow-y-auto px-3 py-4 space-y-5"
              >
                {navGroups.map((group) => (
                  <div key={group.groupLabel} className="space-y-1">
                    <div className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                      {group.groupLabel}
                    </div>
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      const active = activeTab === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setActiveTab(item.id)}
                          className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs transition-colors cursor-pointer text-left ${
                            active
                              ? 'bg-sky-500/15 text-sky-300 font-semibold'
                              : 'text-slate-400 hover:text-slate-100 hover:bg-slate-900 font-medium'
                          }`}
                        >
                          <Icon
                            className={`w-4 h-4 shrink-0 ${
                              active ? 'text-sky-400' : 'text-slate-500'
                            }`}
                          />
                          <span className="truncate">{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                ))}
              </nav>

              {/* Sidebar Cloud Account Footer */}
              <div className="p-3 border-t border-slate-800/90 space-y-2.5">
                {user ? (
                  <div className="flex items-center justify-between gap-2 px-1">
                    <div className="min-w-0">
                      <div className="text-[11px] font-semibold text-slate-200 truncate">
                        {user.displayName || adminSettings.teacherName}
                      </div>
                      <div className="text-[10px] text-slate-500 truncate">{user.email}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => void onSignOut()}
                      title="Keluar Akun Google"
                      className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={isSigningIn}
                    onClick={() => void onSignIn()}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700/90 text-xs font-semibold text-slate-200 transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {isSigningIn ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <LogIn className="w-3.5 h-3.5 text-sky-400" />
                    )}
                    <span>{isSigningIn ? 'Menghubungkan...' : 'Hubungkan Google'}</span>
                  </button>
                )}
              </div>
            </aside>

            {/* ==================== MOBILE COMPACT TAB BAR ==================== */}
            <div className="md:hidden px-3 py-2 bg-slate-950/80 border-b border-slate-800 flex items-center gap-1.5 overflow-x-auto shrink-0">
              {allNavItems.map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-sky-600 text-white'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* ==================== MAIN CONTENT WORKSPACE ==================== */}
            <main className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 lg:p-7">
              <div className="max-w-5xl mx-auto space-y-6">
                {/* Clean Section Heading */}
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-4 border-b border-slate-800/80">
                  <div>
                    <h3 className="text-lg font-bold text-white tracking-tight">
                      {currentSection.label}
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">{currentSection.description}</p>
                  </div>
                  {activeTab === 'overview' && (
                    <button
                      type="button"
                      onClick={() => setActiveTab('classes')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold transition-colors whitespace-nowrap self-start sm:self-auto cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Ekspor / Impor Siswa</span>
                    </button>
                  )}
                </div>

              {/* ---------- TAB 1: RINGKASAN (OVERVIEW) ---------- */}
              {activeTab === 'overview' && (
                <div className="space-y-6">
                  {/* Compact Cloud Sync Strip */}
                  {!user ? (
                    <div className="rounded-xl bg-slate-950/90 border border-slate-800/90 px-4 py-3.5 space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <CloudOff className="w-4 h-4 text-amber-400 shrink-0" />
                          <p className="text-xs text-slate-300 leading-relaxed">
                            <span className="font-semibold text-white">Mode Lokal Aktif.</span>{' '}
                            Masuk Google ({ADMIN_EMAIL}) opsional untuk sinkronisasi profil &amp; arsip lintas perangkat.
                          </p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            disabled={isSigningIn}
                            onClick={() => void onSignIn()}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-200 disabled:opacity-60 text-slate-950 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer"
                          >
                            {isSigningIn ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <LogIn className="w-3.5 h-3.5" />
                            )}
                            <span>{isSigningIn ? 'Membuka...' : 'Masuk Google'}</span>
                          </button>
                          <a
                            href={currentAppUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-medium text-slate-300 transition-colors whitespace-nowrap"
                            title="Buka aplikasi di tab browser baru agar popup login Google tidak diblokir frame preview"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                            <span>Tab Baru</span>
                          </a>
                        </div>
                      </div>

                      {authNotice && (
                        <div className="rounded-lg bg-amber-950/50 border border-amber-500/35 px-3 py-2.5 text-xs text-amber-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <p className="leading-relaxed">{authNotice.message}</p>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              disabled={isSigningIn}
                              onClick={() => void onSignIn()}
                              className="px-2.5 py-1 rounded-md bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold cursor-pointer whitespace-nowrap"
                            >
                              Coba Lagi
                            </button>
                            {authNotice.isPopupIssue && (
                              <a
                                href={currentAppUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-900 hover:bg-slate-800 border border-amber-400/40 text-amber-200 font-medium whitespace-nowrap"
                              >
                                <ExternalLink className="w-3 h-3" />
                                <span>Tab Baru</span>
                              </a>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="rounded-xl bg-slate-950/70 border border-slate-800/80 px-4 py-2.5 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0 text-xs text-slate-300">
                        <Cloud className="w-4 h-4 text-emerald-400 shrink-0" />
                        <span className="truncate">
                          Tersinkron ke Cloud sebagai{' '}
                          <strong className="text-white font-semibold">{user.email}</strong>
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => void onSignOut()}
                        className="text-xs font-medium text-slate-400 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Keluar
                      </button>
                    </div>
                  )}

                  {/* Clean 4-Column KPI Strip */}
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                    <button
                      type="button"
                      onClick={() => setActiveTab('classes')}
                      className="rounded-xl bg-slate-950/85 hover:bg-slate-950 border border-slate-800/90 hover:border-slate-700 p-4 text-left transition-colors cursor-pointer"
                    >
                      <div className="flex items-center justify-between text-xs text-slate-400">
                        <span>Total Siswa</span>
                        <Users className="w-4 h-4 text-sky-400" />
                      </div>
                      <div className="mt-2 text-2xl font-bold text-white tabular-nums">
                        {stats.totalStudents}
                      </div>
                      <p className="text-[11px] text-slate-400 mt-1">
                        {stats.totalClasses} rombongan belajar
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveTab('attendance')}
                      className="rounded-xl bg-slate-950/85 hover:bg-slate-950 border border-slate-800/90 hover:border-slate-700 p-4 text-left transition-colors cursor-pointer"
                    >
                      <div className="flex items-center justify-between text-xs text-slate-400">
                        <span>Presensi Hari Ini</span>
                        <ClipboardCheck className="w-4 h-4 text-emerald-400" />
                      </div>
                      <div className="mt-2 text-2xl font-bold text-emerald-400 tabular-nums">
                        {stats.todayRecorded > 0 ? `${stats.attendancePct}%` : '—'}
                      </div>
                      <p className="text-[11px] text-slate-400 mt-1 tabular-nums">
                        {stats.todayHadir} hadir · {stats.todayRecorded}/{stats.todayTotal} terabsen
                      </p>
                    </button>

                    <div className="rounded-xl bg-slate-950/85 border border-slate-800/90 p-4">
                      <div className="flex items-center justify-between text-xs text-slate-400">
                        <span>Kurikulum Fase D</span>
                        <BookOpen className="w-4 h-4 text-amber-400" />
                      </div>
                      <div className="mt-2 text-2xl font-bold text-white tabular-nums">
                        {stats.totalChapters}{' '}
                        <span className="text-xs font-medium text-slate-400">Bab</span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-1">
                        {stats.totalCaseStudies} studi kasus aktif
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setActiveTab('sessions')}
                      className="rounded-xl bg-slate-950/85 hover:bg-slate-950 border border-slate-800/90 hover:border-slate-700 p-4 text-left transition-colors cursor-pointer"
                    >
                      <div className="flex items-center justify-between text-xs text-slate-400">
                        <span>Arsip Cloud</span>
                        <Cloud className="w-4 h-4 text-sky-400" />
                      </div>
                      <div className="mt-2 text-2xl font-bold text-white tabular-nums">
                        {user ? sessions.length : '—'}{' '}
                        <span className="text-xs font-medium text-slate-400">sesi</span>
                      </div>
                      <p className="text-[11px] text-slate-400 mt-1">
                        {user ? 'Tersimpan di Firestore' : 'Perlu login Google'}
                      </p>
                    </button>
                  </div>

                  {/* Active Announcement (only when configured) */}
                  {adminSettings.announcement.trim() && (
                    <div className="rounded-xl bg-slate-950/70 border border-slate-800 border-l-2 border-l-sky-400 px-4 py-3">
                      <div className="text-[11px] font-semibold text-sky-400">
                        Pengumuman Aktif Kelas
                      </div>
                      <p className="text-xs text-slate-200 mt-1 leading-relaxed">
                        {adminSettings.announcement}
                      </p>
                    </div>
                  )}

                  {/* Sequentially Ordered Teacher Tools */}
                  <div className="space-y-5">
                    {overviewGroups.map((group) => (
                      <section key={group.step} className="space-y-2.5">
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-mono text-slate-500">
                            {group.step}
                          </span>
                          <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                            {group.title}
                          </h4>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                          {group.items.map((tool) => {
                            const Icon = tool.icon;
                            return (
                              <button
                                key={tool.key}
                                type="button"
                                onClick={tool.onClick}
                                className="group flex items-center justify-between gap-3 px-3.5 py-3 rounded-xl bg-slate-950/80 hover:bg-slate-800/80 border border-slate-800/90 hover:border-slate-700 text-left transition-colors cursor-pointer"
                              >
                                <div className="flex items-center gap-3 min-w-0">
                                  <Icon className={`w-4 h-4 shrink-0 ${tool.iconClass}`} />
                                  <div className="min-w-0">
                                    <div className="text-xs font-semibold text-slate-100 truncate">
                                      {tool.title}
                                    </div>
                                    <div className="text-[11px] text-slate-400 truncate mt-0.5">
                                      {tool.subtitle}
                                    </div>
                                  </div>
                                </div>
                                <ChevronRight className="w-3.5 h-3.5 text-slate-600 group-hover:text-slate-300 shrink-0 transition-colors" />
                              </button>
                            );
                          })}
                        </div>
                      </section>
                    ))}
                  </div>
                </div>
              )}

              {/* ---------- TAB 2: REKAP & LAPORAN ABSENSI ---------- */}
              {activeTab === 'attendance' && (
                <div className="space-y-4">
                  <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3 rounded-2xl bg-slate-950 border border-slate-800 p-4">
                    <div className="flex flex-wrap items-end gap-3">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-400 mb-1">
                          Filter Kelas
                        </label>
                        <select
                          value={filterClassId}
                          onChange={(e) => setFilterClassId(e.target.value)}
                          className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs font-semibold text-white focus:outline-none focus:border-sky-500"
                        >
                          <option value="ALL">Semua Kelas ({rosters.length})</option>
                          {rosters.map((r) => (
                            <option key={r.id} value={r.id}>
                              Kelas {r.className} ({r.students.length} siswa)
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-slate-400 mb-1">
                          Tanggal Presensi
                        </label>
                        <select
                          value={filterDate}
                          onChange={(e) => setFilterDate(e.target.value)}
                          className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs font-semibold text-white focus:outline-none focus:border-sky-500"
                        >
                          {availableDates.map((d) => (
                            <option key={d} value={d}>
                              {formatDateIndonesian(d)}
                              {d === todayKey ? ' (Hari Ini)' : ''}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenMonthlyReport();
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold transition-colors cursor-pointer"
                      >
                        <BarChart3 className="w-3.5 h-3.5" />
                        <span>Rekap Bulanan</span>
                      </button>
                      <button
                        type="button"
                        disabled={isExportingAttendancePdf}
                        onClick={() => void handleExportAttendancePdf()}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-65 disabled:cursor-wait text-white text-xs font-bold transition-colors cursor-pointer"
                      >
                        {isExportingAttendancePdf ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>Membuat PDF...</span>
                          </>
                        ) : (
                          <>
                            <FileDown className="w-3.5 h-3.5" />
                            <span>Unduh PDF</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        disabled={isPrintingAttendance}
                        onClick={() => void handlePrintAttendance()}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-65 disabled:cursor-wait border border-slate-700 text-slate-100 text-xs font-bold transition-colors cursor-pointer"
                      >
                        {isPrintingAttendance ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>Menyiapkan...</span>
                          </>
                        ) : (
                          <>
                            <Printer className="w-3.5 h-3.5" />
                            <span>Cetak</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={handleExportCsv}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors cursor-pointer"
                      >
                        <FileSpreadsheet className="w-3.5 h-3.5" />
                        <span>CSV</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleCopyWhatsApp()}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 text-xs font-bold transition-colors cursor-pointer"
                      >
                        {copiedWa ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                            <span>Tersalin!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Salin WA</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Attendance Summary Strip */}
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
                    {[
                      { label: 'Total', value: attendanceReport.total, cls: 'text-white' },
                      { label: 'Hadir', value: attendanceReport.hadir, cls: 'text-emerald-400' },
                      { label: 'Izin', value: attendanceReport.izin, cls: 'text-sky-400' },
                      { label: 'Sakit', value: attendanceReport.sakit, cls: 'text-amber-400' },
                      { label: 'Alpha', value: attendanceReport.alpha, cls: 'text-rose-400' },
                      { label: 'Belum', value: attendanceReport.belum, cls: 'text-slate-400' },
                    ].map((item) => (
                      <div
                        key={item.label}
                        className="rounded-xl bg-slate-950 border border-slate-800 px-3 py-2.5 text-center"
                      >
                        <div className={`text-lg font-extrabold tabular-nums ${item.cls}`}>
                          {item.value}
                        </div>
                        <div className="text-[11px] text-slate-400">{item.label}</div>
                      </div>
                    ))}
                  </div>

                  {/* Table */}
                  <div className="rounded-2xl bg-slate-950 border border-slate-800 overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-slate-900/90 border-b border-slate-800 text-slate-400">
                            <th className="py-2.5 px-3 font-bold">Kelas</th>
                            <th className="py-2.5 px-3 font-bold">No</th>
                            <th className="py-2.5 px-3 font-bold">Nama Siswa</th>
                            <th className="py-2.5 px-3 font-bold text-right">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/70">
                          {attendanceReport.rows.map((row) => (
                            <tr
                              key={`${row.classId}-${row.studentNumber}-${row.studentName}`}
                              className="hover:bg-slate-900/50"
                            >
                              <td className="py-2 px-3 font-semibold text-sky-300 whitespace-nowrap">
                                {row.className}
                              </td>
                              <td className="py-2 px-3 font-mono text-slate-400 tabular-nums">
                                {row.studentNumber}
                              </td>
                              <td className="py-2 px-3 font-medium text-slate-100">
                                {row.studentName}
                              </td>
                              <td className="py-2 px-3 text-right">
                                <span
                                  className={`inline-block px-2.5 py-0.5 rounded-md border text-[11px] font-bold ${STATUS_STYLES[row.status]}`}
                                >
                                  {STATUS_LABELS[row.status]}
                                </span>
                              </td>
                            </tr>
                          ))}
                          {attendanceReport.rows.length === 0 && (
                            <tr>
                              <td colSpan={4} className="py-8 text-center text-slate-400">
                                Belum ada data siswa untuk filter yang dipilih.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Grafik Kehadiran Bulanan / Semester & Ekspor Excel/PDF */}
                  <AdminAttendanceChartsPanel
                    rosters={rosters}
                    attendanceMap={attendanceMap}
                    adminSettings={adminSettings}
                  />
                </div>
              )}

              {/* ---------- TAB: POIN KEAKTIFAN & LENCANA KARAKTER PANCASILA ---------- */}
              {activeTab === 'character' && (
                <AdminCharacterTabPanel
                  rosters={rosters}
                  events={characterPointEvents}
                  adminSettings={adminSettings}
                  onAwardPoints={onAwardCharacterPoints}
                  onDeleteEvent={onDeleteCharacterPointEvent}
                />
              )}

              {/* ---------- TAB: JURNAL MENGAJAR HARIAN OTOMATIS ---------- */}
              {activeTab === 'journal' && (
                <AdminJournalTabPanel
                  rosters={rosters}
                  activeClassId={activeClassId}
                  activeChapter={activeChapter}
                  attendanceMap={attendanceMap}
                  characterPointEvents={characterPointEvents}
                  lastDebateTopic={lastDebateTopic}
                  journals={teachingJournals}
                  adminSettings={adminSettings}
                  onSaveJournal={onSaveTeachingJournal}
                  onDeleteJournal={onDeleteTeachingJournal}
                />
              )}

              {/* ---------- TAB 3: KELOLA KELAS & EKSPOR/IMPOR SISWA ---------- */}
              {activeTab === 'classes' && (
                <div className="space-y-6">
                  {/* Step 1: Tambah Kelas Baru (Langsung di Menu Kelas & Siswa) */}
                  <div className="rounded-xl bg-slate-950/90 border border-slate-800/90 p-4 sm:p-5 space-y-3">
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                      <div className="min-w-0">
                        <h4 className="text-sm font-semibold text-white">Tambah Kelas Baru</h4>
                        <p className="text-xs text-slate-400 mt-0.5">
                          Buat rombongan belajar baru (mis. 7C, 8B, 9D) secara instan sebelum mengisi atau mengimpor daftar siswa.
                        </p>
                      </div>

                      <form
                        onSubmit={handleQuickAddClass}
                        className="flex flex-wrap items-center gap-2 shrink-0"
                      >
                        <input
                          type="text"
                          maxLength={20}
                          value={newClassName}
                          onChange={(e) => {
                            const val = e.target.value;
                            setNewClassName(val);
                            const norm = normalizeClassName(val);
                            if (norm.startsWith('7')) setNewClassGrade(7);
                            else if (norm.startsWith('8')) setNewClassGrade(8);
                            else if (norm.startsWith('9')) setNewClassGrade(9);
                            setClassFormNotice(null);
                          }}
                          placeholder="Nama kelas (mis. 7C)"
                          aria-label="Nama kelas baru"
                          className="w-40 sm:w-44 px-3 py-2 rounded-lg bg-slate-900 border border-slate-700/90 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-500"
                        />
                        <select
                          value={newClassGrade}
                          onChange={(e) => setNewClassGrade(Number(e.target.value) as 7 | 8 | 9)}
                          aria-label="Tingkat kelas"
                          className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-700/90 text-xs font-medium text-slate-100 focus:outline-none focus:border-sky-500"
                        >
                          <option value={7}>Kelas 7</option>
                          <option value={8}>Kelas 8</option>
                          <option value={9}>Kelas 9</option>
                        </select>
                        <button
                          type="submit"
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Tambah Kelas</span>
                        </button>
                      </form>
                    </div>

                    {classFormNotice && (
                      <div
                        className={`rounded-lg px-3.5 py-2 text-xs font-medium border ${
                          classFormNotice.type === 'success'
                            ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-200'
                            : 'bg-rose-950/60 border-rose-500/40 text-rose-200'
                        }`}
                      >
                        {classFormNotice.text}
                      </div>
                    )}
                  </div>

                  {/* Step 2: Ekspor & Impor Cepat Data Siswa (CSV / Excel / Tempel Cepat) */}
                  <AdminStudentImportExportPanel
                    rosters={rosters}
                    todayKey={todayKey}
                    onApplyImportedRosters={(nextRosters) =>
                      onImportBackup({ rosters: nextRosters })
                    }
                  />

                  {/* Step 3: Daftar Rombongan Belajar */}
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                        Daftar Rombongan Belajar ({rosters.length} Kelas · {stats.totalStudents}{' '}
                        Siswa)
                      </h4>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenRosterManager();
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-sky-300 transition-colors cursor-pointer"
                      >
                        <Users className="w-3.5 h-3.5" />
                        <span>Kelola Manual Siswa</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                      {rosters.map((roster) => {
                        const rec = attendanceMap[getAttendanceRecordKey(roster.id, todayKey)];
                        const counts = computeAttendanceCounts(roster, rec?.statuses ?? {});
                        const confirmingDelete = confirmDeleteClassId === roster.id;
                        return (
                          <div
                            key={roster.id}
                            className="rounded-xl bg-slate-950/90 border border-slate-800/90 p-4 flex flex-col justify-between gap-3"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div>
                                <h5 className="text-sm font-bold text-white">
                                  Kelas {roster.className}
                                </h5>
                                <p className="text-xs text-slate-400 mt-0.5 tabular-nums">
                                  Tingkat {roster.grade} SMP · {roster.students.length} siswa
                                </p>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <span className="text-[11px] font-semibold text-emerald-400 tabular-nums">
                                  Hadir {counts.hadir}/{counts.total}
                                </span>
                                {rosters.length > 1 && !confirmingDelete && (
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteClassId(roster.id)}
                                    title={`Hapus Kelas ${roster.className}`}
                                    aria-label={`Hapus Kelas ${roster.className}`}
                                    className="p-1 rounded-md text-slate-500 hover:text-rose-400 hover:bg-slate-900 transition-colors cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </div>

                            {confirmingDelete && (
                              <div className="rounded-lg bg-rose-950/50 border border-rose-500/40 px-3 py-2 flex items-center justify-between gap-2 text-xs">
                                <span className="text-rose-200">
                                  Hapus Kelas {roster.className}?
                                </span>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => handleQuickDeleteClass(roster.id)}
                                    className="px-2.5 py-1 rounded-md bg-rose-600 hover:bg-rose-500 text-white font-semibold cursor-pointer"
                                  >
                                    Ya, Hapus
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteClassId(null)}
                                    className="px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium cursor-pointer"
                                  >
                                    Batal
                                  </button>
                                </div>
                              </div>
                            )}

                            <div className="text-[11px] text-slate-400 line-clamp-2">
                              {roster.students.length > 0 ? (
                                <>
                                  {roster.students
                                    .slice(0, 6)
                                    .map((s) => s.name)
                                    .join(', ')}
                                  {roster.students.length > 6
                                    ? `, +${roster.students.length - 6} lainnya`
                                    : ''}
                                </>
                              ) : (
                                <span className="italic text-slate-500">
                                  Belum ada siswa terdaftar di kelas ini.
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-2 pt-2.5 border-t border-slate-800/80">
                              <button
                                type="button"
                                onClick={() => {
                                  onClose();
                                  onOpenAttendanceForClass(roster.id);
                                }}
                                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors cursor-pointer"
                              >
                                <ClipboardCheck className="w-3.5 h-3.5" />
                                <span>Mulai Absensi</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => exportStudentsCsv(rosters, roster.id, todayKey)}
                                title={`Unduh CSV siswa Kelas ${roster.className}`}
                                className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700/90 text-slate-200 text-xs font-medium transition-colors cursor-pointer"
                              >
                                <Download className="w-3.5 h-3.5 text-sky-400" />
                                <span>CSV</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  onClose();
                                  onOpenRosterManager();
                                }}
                                className="inline-flex items-center justify-center px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 text-xs font-medium transition-colors cursor-pointer"
                              >
                                <span>Edit</span>
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Step 3: Cadangan Penuh Sistem (JSON) — Secondary Utility */}
                  <div className="rounded-xl bg-slate-950/65 border border-slate-800/80 px-4 py-3.5 space-y-2.5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="min-w-0">
                        <h4 className="text-xs font-semibold text-slate-200">
                          Cadangan Penuh Sistem (JSON)
                        </h4>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          Cadangkan sekaligus kelas, riwayat absensi, dan profil sekolah untuk pindah perangkat.
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={handleExportJsonBackup}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5 text-sky-400" />
                          <span>Ekspor JSON</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <Upload className="w-3.5 h-3.5 text-amber-400" />
                          <span>Pulihkan JSON</span>
                        </button>
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="application/json,.json"
                          onChange={(e) => void handleImportJsonFile(e)}
                          className="hidden"
                        />
                      </div>
                    </div>

                    {backupNotice && (
                      <div
                        className={`rounded-lg px-3 py-2 text-xs font-medium border ${
                          backupNotice.type === 'success'
                            ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-200'
                            : 'bg-rose-950/60 border-rose-500/40 text-rose-200'
                        }`}
                      >
                        {backupNotice.text}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* ---------- TAB 4: PROFIL SEKOLAH & PENGATURAN JOE ---------- */}
              {activeTab === 'settings' && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                  {/* Profile Form */}
                  <div className="lg:col-span-2 rounded-2xl bg-slate-950 border border-slate-800 p-4 sm:p-5 space-y-4">
                    <div>
                      <h3 className="text-sm font-bold text-white">
                        Identitas Guru & Profil Sekolah
                      </h3>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Digunakan pada header aplikasi, laporan absensi, dan sinkronisasi Cloud
                        Admin.
                      </p>
                    </div>

                    {/* Multi-Jenjang & Multi-Mata Pelajaran Selector (On-Demand) */}
                    {(() => {
                      const activeLevel: EducationLevel =
                        draftSettings.educationLevel ??
                        inferEducationLevelFromText(
                          `${draftSettings.subjectName} ${draftSettings.schoolName}`
                        );
                      const activeSubjId: SubjectId =
                        draftSettings.subjectId ?? inferSubjectIdFromName(draftSettings.subjectName);
                      const levelMeta = getEducationLevelMeta(activeLevel);
                      const subjMeta = getSubjectMeta(activeSubjId);
                      const isDefaultPancasilaSmp =
                        activeLevel === 'SMP' && activeSubjId === 'pendidikan_pancasila';
                      const hasAiCached = Boolean(
                        loadCachedSubjectChapters(activeLevel, activeSubjId)
                      );

                      const handleSelectLevel = (nextLevel: EducationLevel) => {
                        const nextName =
                          nextLevel === 'SMP' && activeSubjId === 'pendidikan_pancasila'
                            ? 'Pendidikan Pancasila (Kurikulum Merdeka Fase D)'
                            : formatSubjectDisplayName(
                                nextLevel,
                                activeSubjId,
                                draftSettings.subjectName
                              );
                        setDraftSettings((s) => ({
                          ...s,
                          educationLevel: nextLevel,
                          subjectId: activeSubjId,
                          subjectName: nextName,
                        }));
                      };

                      const handleSelectSubject = (nextSubjId: SubjectId) => {
                        const nextName =
                          activeLevel === 'SMP' && nextSubjId === 'pendidikan_pancasila'
                            ? 'Pendidikan Pancasila (Kurikulum Merdeka Fase D)'
                            : nextSubjId === 'custom'
                            ? ''
                            : formatSubjectDisplayName(activeLevel, nextSubjId);
                        setDraftSettings((s) => ({
                          ...s,
                          educationLevel: activeLevel,
                          subjectId: nextSubjId,
                          subjectName: nextName || s.subjectName,
                        }));
                      };

                      const handleGenerateAiChapters = async () => {
                        setIsGeneratingAiCurriculum(true);
                        setSettingsFeedback(null);
                        try {
                          const targetSubjectName =
                            activeSubjId === 'custom' && draftSettings.subjectName.trim()
                              ? draftSettings.subjectName.trim()
                              : subjMeta.name;
                          const resp = await fetch('/api/generate-subject-curriculum', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                              educationLevel: activeLevel,
                              subjectName: targetSubjectName,
                              schoolName: draftSettings.schoolName,
                              teacherName: draftSettings.teacherName,
                            }),
                          });
                          const data = (await resp.json()) as {
                            chapters?: Array<{
                              chapterNumber?: number;
                              semester?: number;
                              title?: string;
                              summary?: string;
                              apersepsi?: string;
                              motivasi?: string;
                              tujuan?: string;
                              materiPoin?: Array<{ judul: string; uraian: string }>;
                              intiPemahaman?: string;
                              contohNyata?: Array<{ konteks: string; uraian: string }>;
                              diskusiSokratik?: string;
                              tugasKelompok?: string;
                              kesimpulan?: string;
                              refleksi?: string;
                              evaluasiLisan?: string[];
                            }>;
                            error?: string;
                          };
                          if (!resp.ok || !Array.isArray(data.chapters) || data.chapters.length === 0) {
                            throw new Error(data.error || 'Respons kurikulum AI kosong.');
                          }
                          const slots: GradeLevel[] = [7, 8, 9];
                          const built: ChapterData[] = [];
                          slots.forEach((slot, tierIdx) => {
                            const dispGrade = getDisplayGradeNumber(slot, activeLevel);
                            data.chapters!.forEach((raw, idx) => {
                              const chapNum = Number(raw.chapterNumber) || idx + 1;
                              const sem: SemesterNumber = raw.semester === 2 || chapNum > 3 ? 2 : 1;
                              const titleBase = String(raw.title || `Bab ${chapNum}`).trim();
                              const title =
                                tierIdx === 0
                                  ? titleBase
                                  : tierIdx === 1
                                  ? `${titleBase} (Pendalaman)`
                                  : `${titleBase} (Proyek & Aplikasi)`;
                              const mp = Array.isArray(raw.materiPoin) ? raw.materiPoin : [];
                              const cn = Array.isArray(raw.contohNyata) ? raw.contohNyata : [];
                              const ev = Array.isArray(raw.evaluasiLisan) ? raw.evaluasiLisan : [];
                              built.push({
                                id: `${activeLevel.toLowerCase()}-${activeSubjId}-ai-g${dispGrade}-b${chapNum}`,
                                grade: slot,
                                semester: sem,
                                chapterNumber: chapNum,
                                title,
                                element: subjMeta.elementDefault,
                                summary: String(raw.summary || title),
                                pendahuluan: {
                                  salamDoa: `Assalamualaikum dan salam semangat Kelas ${dispGrade}! Mari berdoa sebelum belajar ${targetSubjectName}.`,
                                  apersepsi: String(raw.apersepsi || `Apa yang kalian ketahui tentang ${titleBase}?`),
                                  motivasi: String(raw.motivasi || `Materi ${titleBase} sangat bermanfaat dalam kehidupan sehari-hari.`),
                                  tujuan: String(raw.tujuan || `Siswa mampu memahami dan menerapkan ${titleBase}.`),
                                },
                                inti: {
                                  fokusPengamatan: `Amati konsep dan contoh nyata terkait ${titleBase}.`,
                                  materiPoin: [
                                    mp[0] ?? { judul: 'Konsep Utama', uraian: String(raw.summary || titleBase) },
                                    mp[1] ?? { judul: 'Prinsip & Langkah', uraian: `Langkah kerja ${titleBase}.` },
                                    mp[2] ?? { judul: 'Penerapan Nyata', uraian: `Aplikasi ${titleBase} di sekolah.` },
                                  ],
                                  intiPemahaman: String(raw.intiPemahaman || raw.summary || titleBase),
                                  contohNyata: [
                                    cn[0] ?? { konteks: 'Sekolah', uraian: `Contoh ${titleBase} di lingkungan sekolah.` },
                                    cn[1] ?? { konteks: 'Rumah', uraian: `Contoh ${titleBase} di rumah.` },
                                    cn[2] ?? { konteks: 'Masyarakat', uraian: `Manfaat ${titleBase} di masyarakat.` },
                                  ],
                                  diskusiSokratik: String(raw.diskusiSokratik || `Bagaimana cara terbaik menerapkan ${titleBase}?`),
                                  praktikSingkat: `Latihan terbimbing: terapkan konsep ${titleBase} pada 1 contoh nyata di kelas.`,
                                  presentasiKelompok: String(raw.tugasKelompok || `Diskusikan 1 studi kasus ${titleBase} lalu presentasikan di depan kelas.`),
                                },
                                penutup: {
                                  kesimpulan: String(raw.kesimpulan || `Inti pembelajaran hari ini adalah ${titleBase}.`),
                                  refleksi: String(raw.refleksi || `Apa hal baru yang paling menarik dari ${titleBase}?`),
                                  evaluasiLisan: [
                                    ev[0] || `Jelaskan inti dari ${titleBase}!`,
                                    ev[1] || `Berikan 1 contoh penerapan ${titleBase}!`,
                                  ],
                                  doaPenutup: `Mari kita tutup pelajaran ${targetSubjectName} hari ini dengan doa bersama.`,
                                },
                              });
                            });
                          });
                          saveCachedSubjectChapters(activeLevel, activeSubjId, built);
                          onCurriculumGenerated?.();
                          setSettingsFeedback({
                            type: 'success',
                            text: `Kurikulum AI (${data.chapters.length} bab ${targetSubjectName} · ${levelMeta.label}) berhasil disusun & disimpan ringan di perangkat! Klik "Simpan Lokal" untuk mengaktifkan.`,
                          });
                        } catch (err) {
                          setSettingsFeedback({
                            type: 'error',
                            text:
                              err instanceof Error
                                ? err.message
                                : 'Gagal menyusun kurikulum AI. Kurikulum bawaan tetap siap dipakai.',
                          });
                        } finally {
                          setIsGeneratingAiCurriculum(false);
                        }
                      };

                      return (
                        <div className="rounded-xl bg-slate-900/90 border border-sky-800/60 p-3.5 space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <h4 className="text-xs font-bold text-sky-300">
                                Jenjang Pendidikan &amp; Mata Pelajaran Aktif
                              </h4>
                              <p className="text-[11px] text-slate-400">
                                Dimuat sesuai pilihan (on-demand) agar aplikasi tetap ringan.
                              </p>
                            </div>
                            <span className="text-[11px] font-mono text-slate-300">
                              {levelMeta.label} · {levelMeta.defaultGradeLabel}
                            </span>
                          </div>

                          {/* Jenjang Segmented Buttons */}
                          <div className="grid grid-cols-4 gap-1.5">
                            {EDUCATION_LEVELS.map((lvl) => (
                              <button
                                key={lvl.id}
                                type="button"
                                onClick={() => handleSelectLevel(lvl.id)}
                                className={`py-2 px-2 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                                  activeLevel === lvl.id
                                    ? 'bg-sky-600 border-sky-400 text-white'
                                    : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-600'
                                }`}
                              >
                                {lvl.label}
                              </button>
                            ))}
                          </div>

                          {/* Subject Selector + Optional AI Generate */}
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 items-end">
                            <div>
                              <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                                Pilih Mata Pelajaran
                              </label>
                              <select
                                value={activeSubjId}
                                onChange={(e) => handleSelectSubject(e.target.value as SubjectId)}
                                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-semibold text-white focus:outline-none focus:border-sky-500"
                              >
                                {SUBJECT_CATALOG.map((subj) => (
                                  <option key={subj.id} value={subj.id}>
                                    {subj.name}
                                  </option>
                                ))}
                              </select>
                            </div>

                            {!isDefaultPancasilaSmp ? (
                              <button
                                type="button"
                                disabled={isGeneratingAiCurriculum}
                                onClick={() => void handleGenerateAiChapters()}
                                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs font-bold cursor-pointer"
                              >
                                {isGeneratingAiCurriculum ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <Sparkles className="w-3.5 h-3.5" />
                                )}
                                <span>
                                  {isGeneratingAiCurriculum
                                    ? 'Menyusun Bab AI...'
                                    : hasAiCached
                                    ? 'Perbarui Bab AI'
                                    : 'Susun Bab Otomatis (AI)'}
                                </span>
                              </button>
                            ) : (
                              <div className="px-3 py-2 rounded-xl bg-slate-950/70 border border-slate-800 text-[11px] text-emerald-300 font-medium">
                                18 Bab Lengkap Pendidikan Pancasila SMP aktif.
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })()}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label className="block text-xs font-semibold text-slate-300 mb-1">
                          Nama Guru
                        </label>
                        <input
                          type="text"
                          maxLength={80}
                          value={draftSettings.teacherName}
                          onChange={(e) =>
                            setDraftSettings((s) => ({ ...s, teacherName: e.target.value }))
                          }
                          className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white focus:outline-none focus:border-sky-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-300 mb-1">
                          Nama Sekolah
                        </label>
                        <input
                          type="text"
                          maxLength={120}
                          value={draftSettings.schoolName}
                          onChange={(e) =>
                            setDraftSettings((s) => ({ ...s, schoolName: e.target.value }))
                          }
                          className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white focus:outline-none focus:border-sky-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-300 mb-1">
                          Label Mata Pelajaran (Tampil di Header &amp; Laporan)
                        </label>
                        <input
                          type="text"
                          maxLength={100}
                          value={draftSettings.subjectName}
                          onChange={(e) =>
                            setDraftSettings((s) => ({ ...s, subjectName: e.target.value }))
                          }
                          className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white focus:outline-none focus:border-sky-500"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        <div>
                          <label className="block text-xs font-semibold text-slate-300 mb-1">
                            Tahun Ajaran
                          </label>
                          <input
                            type="text"
                            maxLength={30}
                            value={draftSettings.academicYear}
                            onChange={(e) =>
                              setDraftSettings((s) => ({ ...s, academicYear: e.target.value }))
                            }
                            className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white focus:outline-none focus:border-sky-500"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-300 mb-1">
                            Semester
                          </label>
                          <select
                            value={draftSettings.activeSemester}
                            onChange={(e) =>
                              setDraftSettings((s) => ({
                                ...s,
                                activeSemester: e.target.value === 'Genap' ? 'Genap' : 'Ganjil',
                              }))
                            }
                            className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white focus:outline-none focus:border-sky-500"
                          >
                            <option value="Ganjil">Ganjil</option>
                            <option value="Genap">Genap</option>
                          </select>
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1">
                        Pesan / Pengumuman Kelas
                      </label>
                      <textarea
                        rows={3}
                        maxLength={300}
                        value={draftSettings.announcement}
                        onChange={(e) =>
                          setDraftSettings((s) => ({ ...s, announcement: e.target.value }))
                        }
                        className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-sm text-white focus:outline-none focus:border-sky-500 resize-none"
                      />
                    </div>

                    {settingsFeedback && (
                      <div
                        className={`rounded-xl px-3.5 py-2.5 text-xs font-medium border ${
                          settingsFeedback.type === 'success'
                            ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-200'
                            : 'bg-rose-950/60 border-rose-500/40 text-rose-200'
                        }`}
                      >
                        {settingsFeedback.text}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-2.5 pt-1">
                      <button
                        type="button"
                        disabled={isSavingSettings}
                        onClick={() => void handleSaveSettingsSubmit(false)}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>Simpan Lokal</span>
                      </button>

                      <button
                        type="button"
                        disabled={isSavingSettings || !user}
                        onClick={() => void handleSaveSettingsSubmit(true)}
                        title={
                          user
                            ? 'Simpan di perangkat & sinkronkan ke Firestore Cloud'
                            : 'Masuk akun Google terlebih dahulu untuk sinkronisasi Cloud'
                        }
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                      >
                        {isSavingSettings ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Cloud className="w-3.5 h-3.5" />
                        )}
                        <span>Simpan & Sinkron Cloud</span>
                      </button>
                    </div>
                  </div>

                  {/* Right column: JOE Controls & Local Admin PIN */}
                  <div className="space-y-4">
                    <div className="rounded-2xl bg-slate-950 border border-slate-800 p-4 space-y-3">
                      <h3 className="text-sm font-bold text-white">Pengaturan Robot JOE</h3>

                      <label className="flex items-center justify-between gap-3 text-xs text-slate-200 cursor-pointer">
                        <span>Auto-Sync Slide Otomatis</span>
                        <input
                          type="checkbox"
                          checked={autoSync}
                          onChange={(e) => {
                            const next = e.target.checked;
                            onToggleAutoSync(next);
                            setDraftSettings((s) => ({ ...s, autoSyncDefault: next }));
                          }}
                          className="w-4 h-4 accent-sky-500"
                        />
                      </label>

                      <label className="flex items-center justify-between gap-3 text-xs text-slate-200 cursor-pointer">
                        <span>Sembunyikan Panel Kontrol Bawah</span>
                        <input
                          type="checkbox"
                          checked={isDockCollapsed}
                          onChange={(e) => {
                            const next = e.target.checked;
                            onToggleDockCollapsed(next);
                            setDraftSettings((s) => ({ ...s, hideControlDockOnStart: next }));
                          }}
                          className="w-4 h-4 accent-sky-500"
                        />
                      </label>

                      <div className="pt-2 border-t border-slate-800 flex items-center justify-between gap-2">
                        <div className="text-xs">
                          <div className="font-semibold text-slate-200">Sidik Suara Guru</div>
                          <div className="text-[11px] text-slate-400">
                            {voiceProfileActive ? 'Aktif & siap perintah langsung' : 'Belum aktif'}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onOpenVoiceEnrollment();
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-300 text-xs font-bold cursor-pointer"
                        >
                          Atur
                        </button>
                      </div>
                    </div>

                    {/* Voice Verification Admin Security (No PIN) */}
                    <div className="rounded-2xl bg-slate-950 border border-slate-800 p-4 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Mic className="w-4 h-4 text-emerald-400" />
                          <h3 className="text-sm font-bold text-white">
                            Verifikasi Suara Admin (Tanpa PIN)
                          </h3>
                        </div>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${
                            adminVoiceLockEnabled && voiceProfileActive
                              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                              : 'bg-slate-800 border-slate-700 text-slate-400'
                          }`}
                        >
                          {adminVoiceLockEnabled && voiceProfileActive ? 'Aktif' : 'Siaga'}
                        </span>
                      </div>

                      <p className="text-[11px] text-slate-400 leading-relaxed">
                        {voiceProfile
                          ? `Dashboard Admin terbuka otomatis saat mengenali suara asli ${voiceProfile.ownerName} (~${Math.round(voiceProfile.meanPitchHz)} Hz, ${voiceProfile.sampleFrames} sampel vokal) tanpa perlu mengetik PIN.`
                          : 'Rekam sidik suara Pak Guru Asari sekali saja agar Dashboard Admin terkunci aman dan hanya terbuka oleh suara Anda.'}
                      </p>

                      <label className="flex items-center justify-between gap-3 text-xs text-slate-200 cursor-pointer pt-1">
                        <span>Wajib Verifikasi Suara saat Buka Admin</span>
                        <input
                          type="checkbox"
                          checked={adminVoiceLockEnabled}
                          onChange={(e) => handleToggleAdminVoiceLock(e.target.checked)}
                          className="w-4 h-4 accent-emerald-500"
                        />
                      </label>

                      {voiceProfile && (
                        <div className="flex items-center justify-between gap-2 pt-1">
                          <span className="text-[11px] font-semibold text-slate-300">
                            Ketelitian Suara:
                          </span>
                          <div className="flex items-center gap-1 p-0.5 rounded-lg bg-slate-900 border border-slate-800">
                            {(['longgar', 'standar', 'ketat'] as VoiceSensitivity[]).map((lvl) => (
                              <button
                                key={lvl}
                                type="button"
                                onClick={() => handleVoiceSensitivityChange(lvl)}
                                className={`px-2 py-1 rounded-md text-[11px] font-semibold capitalize cursor-pointer ${
                                  voiceProfile.sensitivity === lvl
                                    ? 'bg-emerald-600 text-white'
                                    : 'text-slate-400 hover:text-white'
                                }`}
                              >
                                {lvl}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenVoiceEnrollment();
                        }}
                        className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-emerald-300 text-xs font-bold cursor-pointer"
                      >
                        <Mic className="w-3.5 h-3.5" />
                        <span>
                          {voiceProfile
                            ? 'Rekam Ulang / Uji Suara Pak Guru Asari'
                            : 'Rekam Suara Pak Guru Asari Sekarang'}
                        </span>
                      </button>

                      {voiceLockFeedback && (
                        <p className="text-[11px] text-emerald-300">{voiceLockFeedback}</p>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* ---------- TAB 5: RIWAYAT SESI CLOUD ---------- */}
              {activeTab === 'sessions' && (
                <div className="space-y-4">
                  {!user ? (
                    <div className="rounded-2xl bg-slate-950 border border-slate-800 p-6 text-center space-y-3">
                      <CloudOff className="w-8 h-8 text-amber-400 mx-auto" />
                      <h3 className="text-base font-bold text-white">
                        Masuk Akun Google untuk Melihat Arsip Cloud
                      </h3>
                      <p className="text-xs text-slate-400 max-w-md mx-auto leading-relaxed">
                        Riwayat analisis pembelajaran & skor berpikir kritis siswa tersimpan aman
                        di Firestore Cloud. Jika popup login diblokir di mode preview, buka
                        aplikasi di Tab Baru lalu klik Masuk.
                      </p>
                      <div className="flex items-center justify-center gap-2.5 flex-wrap pt-1">
                        <button
                          type="button"
                          disabled={isSigningIn}
                          onClick={() => void onSignIn()}
                          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white hover:bg-slate-200 text-slate-950 text-xs font-extrabold cursor-pointer"
                        >
                          {isSigningIn ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <LogIn className="w-3.5 h-3.5" />
                          )}
                          <span>Masuk Akun Google</span>
                        </button>
                        <a
                          href={currentAppUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-sky-300 text-xs font-bold"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>Buka di Tab Baru</span>
                        </a>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <h3 className="text-sm font-bold text-white">
                            Arsip Sesi Mengajar Cloud ({sessions.length})
                          </h3>
                          <p className="text-xs text-slate-400">
                            Akun aktif: {user.email}
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={loadingSessions}
                          onClick={() => void refreshSessions()}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-200 cursor-pointer"
                        >
                          <RefreshCw
                            className={`w-3.5 h-3.5 ${loadingSessions ? 'animate-spin' : ''}`}
                          />
                          <span>Muat Ulang</span>
                        </button>
                      </div>

                      {sessionsError && (
                        <div className="rounded-xl bg-rose-950/60 border border-rose-500/40 px-4 py-3 text-xs text-rose-200">
                          {sessionsError}
                        </div>
                      )}

                      {loadingSessions ? (
                        <div className="py-12 text-center text-xs text-slate-400 flex flex-col items-center gap-2">
                          <Loader2 className="w-5 h-5 animate-spin text-sky-400" />
                          <span>Mengambil arsip sesi dari Firestore Cloud...</span>
                        </div>
                      ) : sessions.length === 0 ? (
                        <div className="rounded-2xl bg-slate-950 border border-slate-800 p-8 text-center space-y-2">
                          <p className="text-sm font-bold text-slate-200">
                            Belum ada sesi mengajar tersimpan di Cloud
                          </p>
                          <p className="text-xs text-slate-400">
                            Jalankan sesi suara bersama JOE lalu simpan hasilnya melalui menu
                            Analisis AI.
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {sessions.map((s) => (
                            <div
                              key={s.id}
                              className="rounded-2xl bg-slate-950 border border-slate-800 p-4 space-y-2"
                            >
                              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span className="px-2 py-0.5 rounded-md bg-sky-500/20 text-sky-300 text-[11px] font-bold">
                                      Kelas {s.grade}
                                    </span>
                                    <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 text-[11px] font-bold tabular-nums">
                                      Skor Kritis: {s.criticalThinkingScore}
                                    </span>
                                    <span className="px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 text-[11px] font-semibold">
                                      {s.bloomLabel || s.bloomCode}
                                    </span>
                                  </div>
                                  <h4 className="text-sm font-bold text-white mt-1.5">
                                    {s.chapterTitle}
                                  </h4>
                                  <p className="text-[11px] text-slate-400 mt-0.5">
                                    {s.createdAt ? formatWitaDateTime(s.createdAt) : 'Baru saja'}{' '}
                                    · {s.turnCount} interaksi suara · Elemen {s.element}
                                  </p>
                                </div>

                                <div className="flex items-center gap-1.5 shrink-0">
                                  {confirmDeleteId === s.id ? (
                                    <>
                                      <button
                                        type="button"
                                        disabled={deletingSessionId === s.id}
                                        onClick={() => void handleDeleteSession(s.id)}
                                        className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-bold cursor-pointer"
                                      >
                                        {deletingSessionId === s.id ? 'Menghapus...' : 'Ya, Hapus'}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setConfirmDeleteId(null)}
                                        className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-semibold cursor-pointer"
                                      >
                                        Batal
                                      </button>
                                    </>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteId(s.id)}
                                      className="p-1.5 rounded-lg bg-slate-900 hover:bg-rose-950/70 border border-slate-800 text-slate-400 hover:text-rose-300 transition-colors cursor-pointer"
                                      title="Hapus arsip sesi ini"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </div>
                              </div>

                              {s.summary && (
                                <p className="text-xs text-slate-300 leading-relaxed pt-1 border-t border-slate-800/70">
                                  {s.summary}
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}

              {/* ---------- TAB: MUSIK, PLAYLIST KUSTOM & LATAR PANGGUNG ---------- */}
              {activeTab === 'music' && (() => {
                const allTracks = mergeClassroomMusicTracks(customMusicTracks);
                const activeTrackObj = getMusicTrackById(activeMusicTrack, customMusicTracks);
                const enabledTracksCount = getEnabledMusicTracks(
                  musicSettings,
                  customMusicTracks
                ).length;
                const volumePct = Math.round(musicSettings.volume * 100);

                return (
                  <div className="space-y-4">
                    {/* Master Now Playing & Playback Control Card */}
                    <div className="rounded-2xl bg-slate-950 border border-slate-800 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div
                          className={`w-12 h-12 rounded-2xl border flex items-center justify-center shrink-0 transition-colors ${
                            isMusicPlaying
                              ? 'bg-amber-500/20 border-amber-400/60 text-amber-300 shadow-[0_0_20px_rgba(251,191,36,0.25)]'
                              : 'bg-slate-900 border-slate-800 text-slate-400'
                          }`}
                        >
                          <Music className="w-6 h-6" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="text-sm sm:text-base font-extrabold text-white truncate">
                              Playlist Lagu Kelas &amp; Latar Panggung 3D
                            </h3>
                            <span
                              className={`px-2 py-0.5 rounded-md text-[11px] font-bold border ${
                                isMusicPlaying
                                  ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                                  : 'bg-slate-900 border-slate-700 text-slate-400'
                              }`}
                            >
                              {isMusicPlaying ? 'Sedang Diputar' : 'Siap Diputar'}
                            </span>
                          </div>
                          <p className="text-xs text-slate-400 mt-0.5">
                            {isMusicPlaying
                              ? `Aktif sekarang: ${activeTrackObj.title}`
                              : `Lagu default tombol musik: ${getMusicTrackById(musicSettings.defaultTrack, customMusicTracks).title}`}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {isMusicPlaying ? (
                          <button
                            type="button"
                            onClick={onStopMusic}
                            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition-colors cursor-pointer"
                          >
                            <Square className="w-3.5 h-3.5 fill-current" />
                            <span>Hentikan Musik</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onTogglePlayMusicTrack(musicSettings.defaultTrack)}
                            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold transition-colors cursor-pointer"
                          >
                            <Play className="w-3.5 h-3.5 fill-current" />
                            <span>Putar Lagu Default</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Track Catalog Cards (Built-in + Custom Uploaded Songs) */}
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                          Daftar {allTracks.length} Pilihan Lagu ({customMusicTracks.length} Lagu Kustom)
                        </h4>
                        <span className="text-[11px] text-slate-400 tabular-nums">
                          {enabledTracksCount} dari {allTracks.length} aktif di pilihan robot
                        </span>
                      </div>

                      <div className="grid grid-cols-1 gap-3">
                        {allTracks.map((track) => {
                          const isThisPlaying = isMusicPlaying && activeMusicTrack === track.id;
                          const isDefault = musicSettings.defaultTrack === track.id;
                          const isEnabledForVoice = musicSettings.trackEnabled[track.id] !== false;
                          const isOnlyEnabledTrack = isEnabledForVoice && enabledTracksCount <= 1;

                          return (
                            <div
                              key={track.id}
                              className={`rounded-2xl border p-4 transition-colors ${
                                isThisPlaying
                                  ? 'bg-amber-500/10 border-amber-400/60'
                                  : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                              }`}
                            >
                              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3.5">
                                <div className="flex items-start gap-3 min-w-0">
                                  <div
                                    className={`w-9 h-9 rounded-xl border flex items-center justify-center text-xs font-black tabular-nums shrink-0 ${
                                      isThisPlaying
                                        ? 'bg-amber-400 text-slate-950 border-amber-300'
                                        : 'bg-slate-900 text-slate-300 border-slate-700'
                                    }`}
                                  >
                                    {String(track.number).padStart(2, '0')}
                                  </div>
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-2 flex-wrap">
                                      <span className="text-sm font-bold text-white">
                                        {track.title}
                                      </span>
                                      <span className="px-2 py-0.5 rounded-md bg-slate-900 border border-slate-700 text-[11px] font-semibold text-sky-300">
                                        {track.badge}
                                      </span>
                                      {isDefault && (
                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/20 border border-amber-500/40 text-[11px] font-bold text-amber-300">
                                          <Star className="w-3 h-3 fill-current" />
                                          Default
                                        </span>
                                      )}
                                      {isThisPlaying && (
                                        <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-500/40 text-[11px] font-bold text-emerald-300">
                                          Sedang Diputar
                                        </span>
                                      )}
                                    </div>
                                    <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                                      {track.description}
                                    </p>
                                  </div>
                                </div>

                                <div className="flex items-center gap-2 flex-wrap shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => onTogglePlayMusicTrack(track.id)}
                                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                                      isThisPlaying
                                        ? 'bg-rose-600 hover:bg-rose-500 text-white'
                                        : 'bg-sky-600 hover:bg-sky-500 text-white'
                                    }`}
                                  >
                                    {isThisPlaying ? (
                                      <>
                                        <Square className="w-3.5 h-3.5 fill-current" />
                                        <span>Hentikan</span>
                                      </>
                                    ) : (
                                      <>
                                        <Play className="w-3.5 h-3.5 fill-current" />
                                        <span>Putar</span>
                                      </>
                                    )}
                                  </button>

                                  <button
                                    type="button"
                                    disabled={isDefault}
                                    onClick={() =>
                                      onUpdateMusicSettings((prev) => ({
                                        ...prev,
                                        defaultTrack: track.id,
                                        trackEnabled: {
                                          ...prev.trackEnabled,
                                          [track.id]: true,
                                        },
                                      }))
                                    }
                                    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-colors ${
                                      isDefault
                                        ? 'bg-amber-500/15 border-amber-500/40 text-amber-300 cursor-default'
                                        : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-200 cursor-pointer'
                                    }`}
                                  >
                                    <Star
                                      className={`w-3.5 h-3.5 ${isDefault ? 'fill-current' : ''}`}
                                    />
                                    <span>{isDefault ? 'Lagu Default' : 'Jadikan Default'}</span>
                                  </button>

                                  <button
                                    type="button"
                                    disabled={isOnlyEnabledTrack}
                                    title={
                                      isOnlyEnabledTrack
                                        ? 'Minimal 1 lagu harus tetap aktif untuk pilihan robot'
                                        : isEnabledForVoice
                                        ? 'Nonaktifkan dari daftar pilihan suara robot'
                                        : 'Aktifkan dalam daftar pilihan suara robot'
                                    }
                                    onClick={() => {
                                      if (isOnlyEnabledTrack) return;
                                      onUpdateMusicSettings((prev) => {
                                        const nextEnabled = {
                                          ...prev.trackEnabled,
                                          [track.id]: !isEnabledForVoice,
                                        };
                                        const fallbackDefault =
                                          !nextEnabled[prev.defaultTrack]
                                            ? (allTracks.find(
                                                (t) => nextEnabled[t.id] !== false
                                              )?.id ?? 'instrumen')
                                            : prev.defaultTrack;
                                        return {
                                          ...prev,
                                          defaultTrack: fallbackDefault,
                                          trackEnabled: nextEnabled,
                                        };
                                      });
                                    }}
                                    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-colors ${
                                      isOnlyEnabledTrack
                                        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300/70 cursor-not-allowed'
                                        : isEnabledForVoice
                                        ? 'bg-emerald-500/15 hover:bg-emerald-500/25 border-emerald-500/40 text-emerald-300 cursor-pointer'
                                        : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-400 cursor-pointer'
                                    }`}
                                  >
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    <span>{isEnabledForVoice ? 'Aktif di Robot' : 'Nonaktif'}</span>
                                  </button>

                                  {track.isCustom && onDeleteCustomMusicTrack && (
                                    <button
                                      type="button"
                                      onClick={() => void onDeleteCustomMusicTrack(track.id)}
                                      aria-label={`Hapus lagu kustom ${track.title}`}
                                      className="p-2 rounded-xl bg-slate-900 hover:bg-rose-600/25 border border-slate-700 hover:border-rose-500/50 text-slate-300 hover:text-rose-200 transition-colors cursor-pointer"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Custom Music Upload & Custom 3D Stage Background Photo Manager */}
                    {onUploadCustomMusicTrack &&
                      onSelectStageBackground &&
                      onUploadCustomStageBackground &&
                      onDeleteCustomStageBackground && (
                        <AdminCustomMediaSection
                          onUploadCustomTrack={onUploadCustomMusicTrack}
                          customBackgrounds={customStageBackgrounds}
                          activeStageBackgroundId={activeStageBackgroundId}
                          onSelectStageBackground={onSelectStageBackground}
                          onUploadCustomBackground={onUploadCustomStageBackground}
                          onDeleteCustomBackground={onDeleteCustomStageBackground}
                        />
                      )}

                    {/* Volume & Robot Voice Behavior Controls */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                      {/* Volume Control */}
                      <div className="rounded-2xl bg-slate-950 border border-slate-800 p-4 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <Volume2 className="w-4 h-4 text-sky-400" />
                            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-200">
                              Volume Musik Kelas
                            </h4>
                          </div>
                          <span className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-xs font-extrabold text-amber-300 tabular-nums">
                            {volumePct}%
                          </span>
                        </div>

                        <input
                          type="range"
                          min={10}
                          max={100}
                          step={5}
                          value={volumePct}
                          aria-label="Atur persentase volume musik kelas"
                          onChange={(e) => {
                            const nextVal = Math.min(
                              1,
                              Math.max(0.1, Number(e.target.value) / 100)
                            );
                            onUpdateMusicSettings((prev) => ({ ...prev, volume: nextVal }));
                          }}
                          className="w-full accent-amber-400 cursor-pointer"
                        />

                        <p className="text-[11px] text-slate-400 leading-relaxed">
                          Volume otomatis mengecil lembut saat JOE atau JORA sedang berbicara agar
                          suara asisten robot tetap jernih di dalam kelas.
                        </p>
                      </div>

                      {/* Robot Voice Behavior Toggles */}
                      <div className="rounded-2xl bg-slate-950 border border-slate-800 p-4 space-y-3">
                        <div className="flex items-center gap-2">
                          <Mic className="w-4 h-4 text-emerald-400" />
                          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-200">
                            Perilaku Perintah Suara JOE &amp; JORA
                          </h4>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            onUpdateMusicSettings((prev) => ({
                              ...prev,
                              askBeforePlaying: !prev.askBeforePlaying,
                            }))
                          }
                          className="w-full flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-900/90 hover:bg-slate-800/90 border border-slate-800 text-left transition-colors cursor-pointer"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-white">
                              Tawarkan Pilihan Lagu Saat Diperintah &quot;Putar Musik&quot;
                            </div>
                            <div className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
                              Robot menampilkan form daftar 5 lagu beserta gambar posternya di tengah
                              antara JOE &amp; JORA lalu langsung menanyakan lagu pilihan Pak Guru Asari.
                            </div>
                          </div>
                          <span
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold shrink-0 border ${
                              musicSettings.askBeforePlaying
                                ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                                : 'bg-slate-800 border-slate-700 text-slate-400'
                            }`}
                          >
                            {musicSettings.askBeforePlaying ? 'AKTIF' : 'MATI'}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            onUpdateMusicSettings((prev) => ({
                              ...prev,
                              loop: !prev.loop,
                            }))
                          }
                          className="w-full flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-900/90 hover:bg-slate-800/90 border border-slate-800 text-left transition-colors cursor-pointer"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <Repeat className="w-4 h-4 text-sky-400 shrink-0" />
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-white">
                                Putar Berulang Otomatis (Loop)
                              </div>
                              <div className="text-[11px] text-slate-400">
                                Lagu terus mengalun hingga diperintahkan berhenti.
                              </div>
                            </div>
                          </div>
                          <span
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold shrink-0 border ${
                              musicSettings.loop
                                ? 'bg-sky-500/20 border-sky-500/40 text-sky-300'
                                : 'bg-slate-800 border-slate-700 text-slate-400'
                            }`}
                          >
                            {musicSettings.loop ? 'AKTIF' : 'MATI'}
                          </span>
                        </button>
                      </div>
                    </div>

                    {/* Voice Command Guide */}
                    <div className="rounded-2xl bg-sky-950/35 border border-sky-500/30 p-4 space-y-2">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-sky-300">
                        Panduan Perintah Suara ke JOE &amp; JORA
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-xs text-slate-200">
                        <div className="rounded-xl bg-slate-950/80 border border-slate-800 px-3 py-2">
                          <div className="font-bold text-amber-300">&quot;Putar musik&quot;</div>
                          <div className="text-[11px] text-slate-400 mt-0.5">
                            Robot menawarkan 3 pilihan versi lagu
                          </div>
                        </div>
                        <div className="rounded-xl bg-slate-950/80 border border-slate-800 px-3 py-2">
                          <div className="font-bold text-white">&quot;Versi instrumen&quot;</div>
                          <div className="text-[11px] text-slate-400 mt-0.5">
                            Langsung putar Bvuoyo Lripu Instrumen
                          </div>
                        </div>
                        <div className="rounded-xl bg-slate-950/80 border border-slate-800 px-3 py-2">
                          <div className="font-bold text-white">&quot;Versi vokal anak&quot;</div>
                          <div className="text-[11px] text-slate-400 mt-0.5">
                            Langsung putar Bvuoyo Lripu Vokal Anak
                          </div>
                        </div>
                        <div className="rounded-xl bg-slate-950/80 border border-slate-800 px-3 py-2">
                          <div className="font-bold text-white">&quot;Versi dewasa&quot;</div>
                          <div className="text-[11px] text-slate-400 mt-0.5">
                            Langsung putar Bvuoyo Lripu Vokal Dewasa
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })()}
              </div>
            </main>
          </div>
        )}
      </div>
      <PdfExportToast toast={pdfToast} onDismiss={() => setPdfToast(null)} />
    </div>
  );
}
