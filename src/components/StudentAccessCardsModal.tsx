import React, { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { jsPDF } from 'jspdf';
import {
  Check,
  CloudUpload,
  Copy,
  CreditCard,
  Link2,
  Loader2,
  Printer,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  StickyNote,
  X,
} from 'lucide-react';
const joeJoraCardImg = '/assets/aistudio/Chibi_Indonesian_Traditional_Couple_ae984812.png';
import type {
  ClassRoster,
  DailyAttendanceRecord,
  StudentEntry,
} from '../data/classroomData';
import type { StudentPointEvent } from '../data/characterPoints';
import type {
  FormativeAssessmentRecord,
  SummativeAssessmentRecord,
  SummativeWeightConfig,
} from '../data/teacherGradebook';
import {
  buildStudentPortalSnapshot,
  generateRandomAccessCode,
  makeStudentCodeKey,
  type StudentAccessCodeMap,
  type StudentCustomNoteMap,
} from '../data/studentPortal';
import {
  deleteStudentPortalFromCloud,
  syncStudentPortalToCloud,
} from '../lib/studentPortalCloud';
import { printOrFallbackPdf } from '../lib/printDocument';

interface StudentAccessCardsModalProps {
  isOpen: boolean;
  onClose: () => void;
  rosters: ClassRoster[];
  initialClassId: string;
  schoolName: string;
  teacherName: string;
  academicYear: string;
  activeSemester: 'Ganjil' | 'Genap';
  teacherId: string;
  accessCodeMap: StudentAccessCodeMap;
  customNoteMap: StudentCustomNoteMap;
  attendanceMap: Record<string, DailyAttendanceRecord>;
  characterPointEvents: StudentPointEvent[];
  formativeRecords: FormativeAssessmentRecord[];
  summativeMap: Record<string, SummativeAssessmentRecord>;
  summativeWeights?: SummativeWeightConfig;
  onRegenerateCode: (
    classId: string,
    studentId: string,
    oldCode: string,
    newCode: string
  ) => void;
  onSaveCustomNote: (classId: string, studentId: string, note: string) => void;
  onShowToast?: (msg: string) => void;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getStudentLoginUrl(code: string): string {
  if (typeof window === 'undefined') return `?murid=${encodeURIComponent(code)}`;
  return `${window.location.origin}${window.location.pathname}?murid=${encodeURIComponent(code)}`;
}

// Authentic Colorful Adat Buol Ornaments on Pure White Card Base (for live preview & A4 print)
const BUOL_SONGKET_BG_SVG_URI = `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' width='36' height='36' viewBox='0 0 36 36'>
    <path d='M18 2 L34 18 L18 34 L2 18 Z' fill='none' stroke='#d97706' stroke-opacity='0.09' stroke-width='0.9'/>
    <path d='M18 8 L28 18 L18 28 L8 18 Z' fill='none' stroke='#be123c' stroke-opacity='0.07' stroke-width='0.7'/>
    <polygon points='18,14 22,18 18,22 14,18' fill='#f59e0b' fill-opacity='0.08'/>
    <circle cx='18' cy='18' r='1.1' fill='#059669' fill-opacity='0.11'/>
    <circle cx='0' cy='0' r='1.2' fill='#d97706' fill-opacity='0.09'/>
    <circle cx='36' cy='0' r='1.2' fill='#d97706' fill-opacity='0.09'/>
    <circle cx='0' cy='36' r='1.2' fill='#d97706' fill-opacity='0.09'/>
    <circle cx='36' cy='36' r='1.2' fill='#d97706' fill-opacity='0.09'/>
  </svg>`
)}")`;

const BUOL_TUMPAL_BAND_SVG_URI = `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' width='28' height='12' viewBox='0 0 28 12'>
    <rect width='28' height='12' fill='#ffffff'/>
    <line x1='0' y1='1' x2='28' y2='1' stroke='#d97706' stroke-width='1.1'/>
    <line x1='0' y1='11' x2='28' y2='11' stroke='#d97706' stroke-width='1.1'/>
    <polygon points='0,6 4.5,2 9,6 4.5,10' fill='#f59e0b'/>
    <polygon points='14,6 18.5,2 23,6 18.5,10' fill='#be123c'/>
    <polygon points='7,6 11.5,2.5 16,6 11.5,9.5' fill='none' stroke='#059669' stroke-width='1'/>
    <polygon points='21,6 25.5,2.5 28,4.6 28,7.4 25.5,9.5' fill='none' stroke='#d97706' stroke-width='1'/>
    <circle cx='4.5' cy='6' r='1.25' fill='#be123c'/>
    <circle cx='18.5' cy='6' r='1.25' fill='#fbbf24'/>
    <circle cx='11.5' cy='6' r='1.15' fill='#059669'/>
    <circle cx='25.5' cy='6' r='1.15' fill='#f59e0b'/>
  </svg>`
)}")`;

const BuolCornerOrnament: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 28 28"
    fill="none"
    aria-hidden="true"
    className={`w-6 h-6 pointer-events-none select-none ${className}`}
  >
    <path
      d="M2 24V5C2 3.343 3.343 2 5 2H24"
      stroke="#d97706"
      strokeWidth="1.9"
      strokeLinecap="round"
    />
    <path
      d="M5.5 18V7.5C5.5 6.395 6.395 5.5 7.5 5.5H18"
      stroke="#059669"
      strokeWidth="1.1"
    />
    <polygon points="8.5,8.5 13,8.5 8.5,13" fill="#f59e0b" />
    <circle cx="5.2" cy="5.2" r="2" fill="#be123c" stroke="#fbbf24" strokeWidth="0.8" />
  </svg>
);

const BuolSongketBgPattern: React.FC = () => (
  <svg
    aria-hidden="true"
    className="pointer-events-none absolute inset-0 w-full h-full"
  >
    <defs>
      <pattern
        id="buolSongketBgTile"
        width="36"
        height="36"
        patternUnits="userSpaceOnUse"
      >
        <path
          d="M18 2 L34 18 L18 34 L2 18 Z"
          fill="none"
          stroke="#d97706"
          strokeOpacity="0.09"
          strokeWidth="0.9"
        />
        <path
          d="M18 8 L28 18 L18 28 L8 18 Z"
          fill="none"
          stroke="#be123c"
          strokeOpacity="0.07"
          strokeWidth="0.7"
        />
        <polygon points="18,14 22,18 18,22 14,18" fill="#f59e0b" fillOpacity="0.08" />
        <circle cx="18" cy="18" r="1.1" fill="#059669" fillOpacity="0.11" />
        <circle cx="0" cy="0" r="1.2" fill="#d97706" fillOpacity="0.09" />
        <circle cx="36" cy="0" r="1.2" fill="#d97706" fillOpacity="0.09" />
        <circle cx="0" cy="36" r="1.2" fill="#d97706" fillOpacity="0.09" />
        <circle cx="36" cy="36" r="1.2" fill="#d97706" fillOpacity="0.09" />
      </pattern>
    </defs>
    <rect width="100%" height="100%" fill="url(#buolSongketBgTile)" />
  </svg>
);

const BuolSongketStrip: React.FC<{ idSuffix: string }> = ({ idSuffix }) => (
  <svg
    aria-hidden="true"
    className="relative z-10 block w-full h-3 shrink-0"
    preserveAspectRatio="none"
  >
    <defs>
      <pattern
        id={`buolTumpalTile_${idSuffix}`}
        width="28"
        height="12"
        patternUnits="userSpaceOnUse"
      >
        <rect width="28" height="12" fill="#ffffff" />
        <line x1="0" y1="1" x2="28" y2="1" stroke="#d97706" strokeWidth="1.1" />
        <line x1="0" y1="11" x2="28" y2="11" stroke="#d97706" strokeWidth="1.1" />
        <polygon points="0,6 4.5,2 9,6 4.5,10" fill="#f59e0b" />
        <polygon points="14,6 18.5,2 23,6 18.5,10" fill="#be123c" />
        <polygon points="7,6 11.5,2.5 16,6 11.5,9.5" fill="none" stroke="#059669" strokeWidth="1" />
        <polygon points="21,6 25.5,2.5 28,4.6 28,7.4 25.5,9.5" fill="none" stroke="#d97706" strokeWidth="1" />
        <circle cx="4.5" cy="6" r="1.25" fill="#be123c" />
        <circle cx="18.5" cy="6" r="1.25" fill="#fbbf24" />
        <circle cx="11.5" cy="6" r="1.15" fill="#059669" />
        <circle cx="25.5" cy="6" r="1.15" fill="#f59e0b" />
      </pattern>
    </defs>
    <rect width="100%" height="100%" fill={`url(#buolTumpalTile_${idSuffix})`} />
  </svg>
);

async function loadImageAsDataUrl(url: string): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const targetW = 800;
        const targetH = 600;
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(url);
          return;
        }
        // Pure white backdrop so transparent PNG renders crisply without black artifacts
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, targetW, targetH);

        const iw = img.naturalWidth || targetW;
        const ih = img.naturalHeight || targetH;
        const padX = 16;
        const padY = 12;
        const scale = Math.min((targetW - padX * 2) / iw, (targetH - padY * 2) / ih);
        const drawW = iw * scale;
        const drawH = ih * scale;
        const offsetX = (targetW - drawW) / 2;
        const offsetY = (targetH - drawH) / 2;
        ctx.drawImage(img, offsetX, offsetY, drawW, drawH);

        resolve(canvas.toDataURL('image/png'));
      } catch {
        resolve(url);
      }
    };
    img.onerror = () => resolve(url);
    img.src = url;
  });
}

export const StudentAccessCardsModal: React.FC<StudentAccessCardsModalProps> = ({
  isOpen,
  onClose,
  rosters,
  initialClassId,
  schoolName,
  teacherName,
  academicYear,
  activeSemester,
  teacherId,
  accessCodeMap,
  customNoteMap,
  attendanceMap,
  characterPointEvents,
  formativeRecords,
  summativeMap,
  summativeWeights,
  onRegenerateCode,
  onSaveCustomNote,
  onShowToast,
}) => {
  const [selectedClassId, setSelectedClassId] = useState<string>(
    initialClassId || rosters[0]?.id || ''
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [previewStudentId, setPreviewStudentId] = useState<string>('');
  const [previewQrUrl, setPreviewQrUrl] = useState<string>('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [confirmRegenId, setConfirmRegenId] = useState<string | null>(null);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [draftNote, setDraftNote] = useState<string>('');
  const [syncProgress, setSyncProgress] = useState<{ done: number; total: number } | null>(null);
  const [isPrinting, setIsPrinting] = useState(false);

  useEffect(() => {
    if (isOpen && initialClassId) {
      setSelectedClassId(initialClassId);
    }
  }, [isOpen, initialClassId]);

  const activeRoster = useMemo(
    () => rosters.find((r) => r.id === selectedClassId) ?? rosters[0] ?? null,
    [rosters, selectedClassId]
  );

  const filteredStudents = useMemo(() => {
    if (!activeRoster) return [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return activeRoster.students;
    return activeRoster.students.filter((st) => {
      const code = accessCodeMap[makeStudentCodeKey(activeRoster.id, st.id)] || '';
      return (
        st.name.toLowerCase().includes(q) ||
        String(st.number).includes(q) ||
        code.toLowerCase().includes(q)
      );
    });
  }, [activeRoster, searchQuery, accessCodeMap]);

  const previewStudent: StudentEntry | null = useMemo(() => {
    if (!activeRoster || activeRoster.students.length === 0) return null;
    return (
      activeRoster.students.find((s) => s.id === previewStudentId) ??
      activeRoster.students[0]
    );
  }, [activeRoster, previewStudentId]);

  const previewCode = useMemo(() => {
    if (!activeRoster || !previewStudent) return 'B2U-SAMPLE';
    return (
      accessCodeMap[makeStudentCodeKey(activeRoster.id, previewStudent.id)] ||
      'B2U-SAMPLE'
    );
  }, [activeRoster, previewStudent, accessCodeMap]);

  useEffect(() => {
    if (!isOpen || !previewCode) return;
    let cancelled = false;
    void QRCode.toDataURL(getStudentLoginUrl(previewCode), {
      width: 200,
      margin: 1,
      color: { dark: '#0f172a', light: '#ffffff' },
    })
      .then((url) => {
        if (!cancelled) setPreviewQrUrl(url);
      })
      .catch(() => {
        if (!cancelled) setPreviewQrUrl('');
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen, previewCode]);

  if (!isOpen) return null;

  const buildSnapshotFor = (roster: ClassRoster, student: StudentEntry, overrideCode?: string, overrideNote?: string) => {
    const key = makeStudentCodeKey(roster.id, student.id);
    const code = overrideCode ?? accessCodeMap[key] ?? '';
    const customNote = overrideNote ?? customNoteMap[key] ?? '';
    return buildStudentPortalSnapshot({
      accessCode: code,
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
      summativeWeights,
      customTeacherNote: customNote,
    });
  };

  const handleCopyText = async (text: string, marker: string, toastMsg: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(marker);
      onShowToast?.(toastMsg);
      window.setTimeout(() => setCopiedId((prev) => (prev === marker ? null : prev)), 1800);
    } catch {
      onShowToast?.('Gagal menyalin otomatis. Salin kode secara manual.');
    }
  };

  const handleSyncEntireClass = async () => {
    if (!activeRoster || syncProgress) return;
    const students = activeRoster.students;
    setSyncProgress({ done: 0, total: students.length });
    let cloudSuccess = 0;

    // Upload in batches of 5 to keep Firestore & browser fast
    const batchSize = 5;
    for (let i = 0; i < students.length; i += batchSize) {
      const slice = students.slice(i, i + batchSize);
      const results = await Promise.all(
        slice.map(async (st) => {
          const snap = buildSnapshotFor(activeRoster, st);
          if (!snap.accessCode) return false;
          return syncStudentPortalToCloud(snap);
        })
      );
      cloudSuccess += results.filter(Boolean).length;
      setSyncProgress({
        done: Math.min(students.length, i + slice.length),
        total: students.length,
      });
    }

    setSyncProgress(null);
    onShowToast?.(
      cloudSuccess > 0
        ? `${students.length} kartu & capaian kelas ${activeRoster.className} disinkronkan ke Ruang Murid (${cloudSuccess} ke Cloud)!`
        : `${students.length} data Ruang Murid kelas ${activeRoster.className} tersimpan lokal (login Google untuk sinkronisasi ke HP murid).`
    );
  };

  const handleConfirmRegenerate = async (student: StudentEntry) => {
    if (!activeRoster) return;
    const key = makeStudentCodeKey(activeRoster.id, student.id);
    const oldCode = accessCodeMap[key] || '';
    const existingSet = new Set<string>(Object.values(accessCodeMap));
    const newCode = generateRandomAccessCode(existingSet);

    onRegenerateCode(activeRoster.id, student.id, oldCode, newCode);
    setConfirmRegenId(null);

    if (oldCode) {
      await deleteStudentPortalFromCloud(oldCode);
    }
    const snap = buildSnapshotFor(activeRoster, student, newCode);
    await syncStudentPortalToCloud(snap);
    onShowToast?.(`Kode akses baru untuk ${student.name}: ${newCode} (kode lama dinonaktifkan).`);
  };

  const handleSaveNoteAndSync = async (student: StudentEntry) => {
    if (!activeRoster) return;
    const trimmed = draftNote.trim();
    onSaveCustomNote(activeRoster.id, student.id, trimmed);
    setEditingNoteId(null);
    const snap = buildSnapshotFor(activeRoster, student, undefined, trimmed);
    await syncStudentPortalToCloud(snap);
    onShowToast?.(`Catatan guru untuk ${student.name} disimpan & disinkronkan ke Ruang Murid.`);
  };

  const handlePrintCards = async (studentsToPrint: StudentEntry[]) => {
    if (!activeRoster || studentsToPrint.length === 0 || isPrinting) return;
    setIsPrinting(true);
    try {
      const artworkDataUrl = await loadImageAsDataUrl(joeJoraCardImg);
      // Immediately persist & background-sync snapshots for all printed cards
      void Promise.all(
        studentsToPrint.map((st) => {
          const snap = buildSnapshotFor(activeRoster, st);
          return snap.accessCode ? syncStudentPortalToCloud(snap) : Promise.resolve(false);
        })
      );
      const cardData = await Promise.all(
        studentsToPrint.map(async (st) => {
          const code =
            accessCodeMap[makeStudentCodeKey(activeRoster.id, st.id)] || 'B2U-XXXXXX';
          const qrDataUrl = await QRCode.toDataURL(getStudentLoginUrl(code), {
            width: 240,
            margin: 1,
            color: { dark: '#0f172a', light: '#ffffff' },
          });
          return { student: st, code, qrDataUrl };
        })
      );

      // Build A4 HTML pages (8 cards per A4 page, 2x4 grid) with authentic Ornamen Adat Buol
      const pagesHtml: string[] = [];
      for (let i = 0; i < cardData.length; i += 8) {
        const chunk = cardData.slice(i, i + 8);
        const cardsMarkup = chunk
          .map(
            ({ student, code, qrDataUrl }) => `
          <div class="stu-card">
            <div class="buol-songket-strip"></div>
            <span class="buol-corner buol-tl"></span>
            <span class="buol-corner buol-tr"></span>
            <span class="buol-corner buol-bl"></span>
            <span class="buol-corner buol-br"></span>
            <div class="stu-card-header">
              <div class="stu-school-wrap">
                <div class="stu-school">${escapeHtml(schoolName)}</div>
                <div class="stu-sub">KARTU AKSES RUANG MURID · P. PANCASILA</div>
              </div>
              <div class="stu-badge">KLS ${escapeHtml(activeRoster.className)}</div>
            </div>
            <div class="stu-card-body">
              <div class="stu-art-col">
                <div class="stu-art-frame">
                  <img src="${artworkDataUrl}" alt="JOE & JORA 3D Adat Buol" class="stu-art" />
                </div>
                <div class="stu-art-caption">JOE &amp; JORA · ADAT BUOL</div>
              </div>
              <div class="stu-info-col">
                <div class="stu-label">NAMA PESERTA DIDIK</div>
                <div class="stu-name">${escapeHtml(student.name)}</div>
                <div class="stu-meta">No. Absen ${String(student.number).padStart(2, '0')} · TA ${escapeHtml(academicYear)} (${escapeHtml(activeSemester)})</div>
                <div class="stu-code-box">
                  <span class="stu-code-lbl">KODE RAHASIA MURID</span>
                  <span class="stu-code-val">${escapeHtml(code)}</span>
                </div>
              </div>
              <div class="stu-qr-col">
                <img src="${qrDataUrl}" alt="QR Login" class="stu-qr" />
                <div class="stu-qr-hint">Scan Login</div>
              </div>
            </div>
            <div class="stu-card-footer">
              <span>Guru: ${escapeHtml(teacherName)}</span>
              <span class="stu-footer-right">◆ Adat Buol · Jaga Kode Pribadimu ◆</span>
            </div>
            <div class="buol-songket-strip"></div>
          </div>`
          )
          .join('');
        pagesHtml.push(`<div class="a4-page">${cardsMarkup}</div>`);
      }

      const printStyles = `
        @media screen {
          #pak-guru-print-sheet { display: none; }
        }
        @media print {
          @page { size: A4 portrait; margin: 8mm; }
          body.pak-guru-printing > *:not(#pak-guru-print-sheet) { display: none !important; }
          #pak-guru-print-sheet { display: block !important; background: #ffffff; color: #0f172a; font-family: 'Segoe UI', Arial, sans-serif; }
          .a4-page {
            display: grid;
            grid-template-columns: repeat(2, 1fr);
            grid-auto-rows: 63.5mm;
            gap: 4.5mm;
            page-break-after: always;
          }
          .a4-page:last-child { page-break-after: auto; }
          .stu-card {
            position: relative;
            border: 1.5px solid #d97706;
            outline: 0.7px solid rgba(5, 150, 105, 0.35);
            outline-offset: -3px;
            border-radius: 9px;
            overflow: hidden;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
            background-color: #ffffff;
            background-image: ${BUOL_SONGKET_BG_SVG_URI};
            background-size: 28px 28px;
            color: #0f172a;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
            box-sizing: border-box;
          }
          .buol-songket-strip {
            height: 8px;
            width: 100%;
            background-image: ${BUOL_TUMPAL_BAND_SVG_URI};
            background-repeat: repeat-x;
            background-size: 21px 8px;
            flex-shrink: 0;
          }
          .buol-corner {
            position: absolute;
            width: 8px;
            height: 8px;
            border-color: #d97706;
            border-style: solid;
            pointer-events: none;
            z-index: 3;
          }
          .buol-tl { top: 9px; left: 4px; border-width: 1.6px 0 0 1.6px; }
          .buol-tr { top: 9px; right: 4px; border-width: 1.6px 1.6px 0 0; }
          .buol-bl { bottom: 9px; left: 4px; border-width: 0 0 1.6px 1.6px; }
          .buol-br { bottom: 9px; right: 4px; border-width: 0 1.6px 1.6px 0; }
          .stu-card-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 4px 10px;
            background: #ffffff;
            border-bottom: 1px solid rgba(217, 119, 6, 0.45);
          }
          .stu-school { font-size: 8.8px; font-weight: 800; letter-spacing: 0.5px; color: #92400e; }
          .stu-sub { font-size: 6.4px; color: #475569; letter-spacing: 0.45px; font-weight: 600; }
          .stu-badge {
            font-size: 7.8px; font-weight: 800;
            background: #ffffff;
            color: #9f1239;
            border: 1.2px solid #d97706;
            padding: 2px 6.5px; border-radius: 5px;
          }
          .stu-card-body {
            display: flex;
            align-items: center;
            gap: 7px;
            padding: 5px 9px;
            flex: 1;
          }
          .stu-art-col { width: 25.5mm; text-align: center; flex-shrink: 0; }
          .stu-art-frame {
            padding: 1.4px;
            border-radius: 7px;
            background: linear-gradient(135deg, #f59e0b, #be123c, #059669);
            display: inline-block;
          }
          .stu-art {
            width: 24.5mm; height: 18.5mm; object-fit: contain;
            background: #ffffff;
            border-radius: 5.5px;
            display: block;
          }
          .stu-art-caption { font-size: 5.4px; font-weight: 800; color: #b45309; margin-top: 2px; letter-spacing: 0.45px; }
          .stu-info-col { flex: 1; min-width: 0; }
          .stu-label { font-size: 6px; color: #64748b; font-weight: 700; letter-spacing: 0.55px; }
          .stu-name {
            font-size: 9.8px; font-weight: 800; color: #0f172a;
            line-height: 1.15; margin-top: 1px;
            overflow: hidden; text-overflow: ellipsis; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical;
          }
          .stu-meta { font-size: 6.5px; color: #475569; margin-top: 2px; }
          .stu-code-box {
            margin-top: 4.5px; background: #ffffff;
            border: 1.2px solid #d97706; border-radius: 6px;
            padding: 2.5px 6px; display: inline-flex; flex-direction: column;
          }
          .stu-code-lbl { font-size: 5.2px; color: #b45309; font-weight: 700; letter-spacing: 0.55px; }
          .stu-code-val { font-family: 'Courier New', monospace; font-size: 10.8px; font-weight: 800; color: #0f172a; letter-spacing: 1.1px; }
          .stu-qr-col { width: 18mm; text-align: center; flex-shrink: 0; }
          .stu-qr {
            width: 17mm; height: 17mm; border-radius: 5px;
            background: #ffffff; padding: 1.5px; display: block; margin: 0 auto;
            border: 1.2px solid #d97706;
          }
          .stu-qr-hint { font-size: 5.8px; color: #475569; margin-top: 2px; font-weight: 700; }
          .stu-card-footer {
            display: flex; justify-content: space-between; align-items: center;
            padding: 3px 9px; background: #ffffff;
            font-size: 6px; color: #475569; border-top: 1px solid rgba(217, 119, 6, 0.35);
          }
          .stu-footer-right { color: #9f1239; font-weight: 700; }
        }
      `;

      const fileName =
        studentsToPrint.length === 1
          ? `Kartu_Murid_AdatBuol_${activeRoster.className}_${studentsToPrint[0].name.replace(/\s+/g, '_')}.pdf`
          : `Kartu_Akses_Murid_AdatBuol_${activeRoster.className}.pdf`;

      const result = await printOrFallbackPdf({
        styles: printStyles,
        bodyHtml: pagesHtml.join(''),
        documentTitle: `Kartu Akses Ruang Murid Adat Buol ${activeRoster.className} - ${schoolName}`,
        onFallbackPdf: async () => {
          const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
          const cardW = 92;
          const cardH = 60;
          const marginX = 10;
          const marginY = 12;
          const gapX = 6;
          const gapY = 6;

          const drawBuolSongketBand = (bx: number, by: number, bw: number, bh: number) => {
            // Pure white band base with colorful royal Adat Buol geometric motifs (gold, ruby, emerald)
            pdf.setFillColor(255, 255, 255);
            pdf.rect(bx, by, bw, bh, 'F');
            pdf.setDrawColor(217, 119, 6);
            pdf.setLineWidth(0.26);
            pdf.line(bx, by + 0.25, bx + bw, by + 0.25);
            pdf.line(bx, by + bh - 0.25, bx + bw, by + bh - 0.25);

            const step = 4.6;
            const midY = by + bh / 2;
            let motifIdx = 0;
            for (let dx = bx + 2.3; dx <= bx + bw - 2; dx += step) {
              if (motifIdx % 3 === 0) {
                // Royal Gold Diamond + Ruby Core
                pdf.setFillColor(245, 158, 11);
                pdf.triangle(dx, by + 0.5, dx + 1.5, midY, dx - 1.5, midY, 'F');
                pdf.triangle(dx, by + bh - 0.5, dx + 1.5, midY, dx - 1.5, midY, 'F');
                pdf.setFillColor(190, 18, 60);
                pdf.circle(dx, midY, 0.38, 'F');
              } else if (motifIdx % 3 === 1) {
                // Ruby Red Diamond + Gold Core
                pdf.setFillColor(190, 18, 60);
                pdf.triangle(dx, by + 0.5, dx + 1.5, midY, dx - 1.5, midY, 'F');
                pdf.triangle(dx, by + bh - 0.5, dx + 1.5, midY, dx - 1.5, midY, 'F');
                pdf.setFillColor(251, 191, 36);
                pdf.circle(dx, midY, 0.38, 'F');
              } else {
                // Emerald Green Outline Diamond + Gold Core
                pdf.setDrawColor(5, 150, 105);
                pdf.setLineWidth(0.24);
                pdf.line(dx, by + 0.6, dx + 1.4, midY);
                pdf.line(dx + 1.4, midY, dx, by + bh - 0.6);
                pdf.line(dx, by + bh - 0.6, dx - 1.4, midY);
                pdf.line(dx - 1.4, midY, dx, by + 0.6);
                pdf.setFillColor(5, 150, 105);
                pdf.circle(dx, midY, 0.34, 'F');
              }
              motifIdx += 1;
            }
          };

          cardData.forEach(({ student, code, qrDataUrl }, idx) => {
            const posInPage = idx % 8;
            if (idx > 0 && posInPage === 0) {
              pdf.addPage();
            }
            const col = posInPage % 2;
            const row = Math.floor(posInPage / 2);
            const x = marginX + col * (cardW + gapX);
            const y = marginY + row * (cardH + gapY);

            // Clean pure white card base + royal gold outer border
            pdf.setFillColor(255, 255, 255);
            pdf.setDrawColor(217, 119, 6);
            pdf.setLineWidth(0.65);
            pdf.roundedRect(x, y, cardW, cardH, 2.5, 2.5, 'FD');

            // Subtle inner emerald ceremonial hairline
            pdf.setDrawColor(5, 150, 105);
            pdf.setLineWidth(0.16);
            pdf.roundedRect(x + 1.1, y + 1.1, cardW - 2.2, cardH - 2.2, 2, 2, 'S');

            // Top & Bottom colorful Adat Buol songket bands
            drawBuolSongketBand(x + 0.6, y + 0.6, cardW - 1.2, 2.8);
            drawBuolSongketBand(x + 0.6, y + cardH - 3.4, cardW - 1.2, 2.8);

            // Clean white header bar + gold divider
            pdf.setDrawColor(217, 119, 6);
            pdf.setLineWidth(0.3);
            pdf.line(x + 1.2, y + 13.2, x + cardW - 1.2, y + 13.2);

            // Colorful corner filigree accents (gold lines + ruby jewel dots)
            pdf.setDrawColor(217, 119, 6);
            pdf.setLineWidth(0.4);
            pdf.line(x + 2, y + 14.3, x + 5.2, y + 14.3);
            pdf.line(x + 2, y + 14.3, x + 2, y + 17.5);
            pdf.line(x + cardW - 5.2, y + 14.3, x + cardW - 2, y + 14.3);
            pdf.line(x + cardW - 2, y + 14.3, x + cardW - 2, y + 17.5);
            pdf.setFillColor(190, 18, 60);
            pdf.circle(x + 2.6, y + 14.9, 0.45, 'F');
            pdf.circle(x + cardW - 2.6, y + 14.9, 0.45, 'F');

            pdf.setTextColor(146, 64, 14);
            pdf.setFont('helvetica', 'bold');
            pdf.setFontSize(7.8);
            pdf.text(schoolName.slice(0, 32), x + 3.2, y + 7.6);

            pdf.setTextColor(71, 85, 105);
            pdf.setFont('helvetica', 'normal');
            pdf.setFontSize(5.7);
            pdf.text('KARTU AKSES RUANG MURID · P. PANCASILA', x + 3.2, y + 11.4);

            // Clean white class badge with gold border & ruby text
            pdf.setFillColor(255, 255, 255);
            pdf.setDrawColor(217, 119, 6);
            pdf.setLineWidth(0.35);
            pdf.roundedRect(x + cardW - 18.5, y + 5.1, 15.5, 5.8, 1.4, 1.4, 'FD');
            pdf.setTextColor(159, 18, 57);
            pdf.setFont('helvetica', 'bold');
            pdf.setFontSize(6.8);
            pdf.text(`KLS ${activeRoster.className}`, x + cardW - 10.75, y + 9, {
              align: 'center',
            });

            // 3D JOE & JORA Pakaian Adat Buol artwork with gold-ruby double frame
            pdf.setDrawColor(217, 119, 6);
            pdf.setLineWidth(0.5);
            pdf.roundedRect(x + 2.8, y + 15.8, 24.4, 18.4, 1.2, 1.2, 'S');
            if (artworkDataUrl.startsWith('data:image/')) {
              try {
                const imgFmt = artworkDataUrl.startsWith('data:image/png') ? 'PNG' : 'JPEG';
                pdf.addImage(artworkDataUrl, imgFmt, x + 3, y + 16, 24, 18);
              } catch {
                // skip if image fails
              }
            }
            pdf.setTextColor(180, 83, 9);
            pdf.setFont('helvetica', 'bold');
            pdf.setFontSize(5.2);
            pdf.text('JOE & JORA · ADAT BUOL', x + 15, y + 37.3, { align: 'center' });

            // Student details (dark crisp ink on white)
            pdf.setTextColor(100, 116, 139);
            pdf.setFont('helvetica', 'bold');
            pdf.setFontSize(5.3);
            pdf.text('NAMA PESERTA DIDIK', x + 29.8, y + 18.5);

            pdf.setTextColor(15, 23, 42);
            pdf.setFont('helvetica', 'bold');
            pdf.setFontSize(8.4);
            const nameLines = pdf.splitTextToSize(student.name, 38) as string[];
            pdf.text(nameLines.slice(0, 2), x + 29.8, y + 23);

            pdf.setTextColor(71, 85, 105);
            pdf.setFont('helvetica', 'normal');
            pdf.setFontSize(5.8);
            pdf.text(
              `No. ${String(student.number).padStart(2, '0')} · TA ${academicYear}`,
              x + 29.8,
              y + 30.8
            );

            // Clean white secret code box with gold border
            pdf.setFillColor(255, 255, 255);
            pdf.setDrawColor(217, 119, 6);
            pdf.setLineWidth(0.38);
            pdf.roundedRect(x + 29.8, y + 33.5, 37.5, 13, 1.8, 1.8, 'FD');

            pdf.setTextColor(180, 83, 9);
            pdf.setFont('helvetica', 'bold');
            pdf.setFontSize(5.2);
            pdf.text('KODE RAHASIA MURID', x + 31.8, y + 37.4);

            pdf.setTextColor(15, 23, 42);
            pdf.setFont('courier', 'bold');
            pdf.setFontSize(10);
            pdf.text(code, x + 31.8, y + 43.8);

            // QR Code with gold border
            if (qrDataUrl.startsWith('data:image/')) {
              pdf.setFillColor(255, 255, 255);
              pdf.setDrawColor(217, 119, 6);
              pdf.setLineWidth(0.38);
              pdf.roundedRect(x + cardW - 22, y + 16.5, 19, 19, 1.5, 1.5, 'FD');
              pdf.addImage(qrDataUrl, 'PNG', x + cardW - 21, y + 17.5, 17, 17);
            }
            pdf.setTextColor(71, 85, 105);
            pdf.setFont('helvetica', 'bold');
            pdf.setFontSize(5.4);
            pdf.text('Scan Login', x + cardW - 12.5, y + 39.2, { align: 'center' });

            // Clean white footer above bottom songket band
            pdf.setDrawColor(217, 119, 6);
            pdf.setLineWidth(0.22);
            pdf.line(x + 1.2, y + cardH - 9.2, x + cardW - 1.2, y + cardH - 9.2);
            pdf.setTextColor(71, 85, 105);
            pdf.setFont('helvetica', 'normal');
            pdf.setFontSize(5.3);
            pdf.text(`Guru: ${teacherName}`, x + 3.2, y + cardH - 5.3);
            pdf.setTextColor(159, 18, 57);
            pdf.setFont('helvetica', 'bold');
            pdf.text('Adat Buol · Jaga Kode Pribadimu', x + cardW - 3.2, y + cardH - 5.3, {
              align: 'right',
            });
          });

          pdf.save(fileName);
          return { fileName };
        },
      });

      if (result.mode === 'pdf-fallback') {
        onShowToast?.(`PDF Kartu Adat Buol 3D JOE & JORA siap cetak diunduh (${result.fileName}).`);
      } else {
        onShowToast?.('Dialog cetak kartu Adat Buol 3D JOE & JORA dibuka.');
      }
    } catch (err) {
      console.error(err);
      onShowToast?.('Gagal menyiapkan kartu cetak. Silakan coba lagi.');
    } finally {
      setIsPrinting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-md p-2 sm:p-4">
      <div className="w-full max-w-6xl max-h-[93vh] rounded-2xl bg-slate-900 border border-slate-700/80 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 sm:px-6 py-4 border-b border-slate-800 bg-slate-950/90 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-500/25 to-fuchsia-500/25 border border-sky-400/40 flex items-center justify-center shrink-0">
              <CreditCard className="w-5 h-5 text-sky-300" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-extrabold text-white truncate">
                Kartu Akses Ruang Murid 3D JOE &amp; JORA
              </h2>
              <p className="text-xs text-slate-400 truncate">
                Kode acak rahasia anti-tebak (bukan NISN) · Scan QR langsung buka capaian belajar
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white cursor-pointer"
            aria-label="Tutup"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Toolbar */}
        <div className="px-4 sm:px-6 py-3 border-b border-slate-800 bg-slate-900/95 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={activeRoster?.id || ''}
              onChange={(e) => {
                setSelectedClassId(e.target.value);
                setPreviewStudentId('');
                setConfirmRegenId(null);
              }}
              className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-sm font-bold text-white focus:outline-none focus:border-sky-400"
            >
              {rosters.map((r) => (
                <option key={r.id} value={r.id}>
                  Kelas {r.className} ({r.students.length} Murid)
                </option>
              ))}
            </select>

            <div className="relative">
              <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari nama / kode..."
                className="pl-9 pr-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400 w-44 sm:w-56"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={Boolean(syncProgress) || !activeRoster}
              onClick={() => void handleSyncEntireClass()}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs sm:text-sm font-bold cursor-pointer transition-colors"
            >
              {syncProgress ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>
                    Sinkron {syncProgress.done}/{syncProgress.total}...
                  </span>
                </>
              ) : (
                <>
                  <CloudUpload className="w-4 h-4" />
                  <span>Sinkron 1 Kelas ke Ruang Murid</span>
                </>
              )}
            </button>

            <button
              type="button"
              disabled={isPrinting || !activeRoster || activeRoster.students.length === 0}
              onClick={() => activeRoster && void handlePrintCards(activeRoster.students)}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white text-xs sm:text-sm font-bold cursor-pointer transition-colors"
            >
              {isPrinting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Printer className="w-4 h-4" />
              )}
              <span>Cetak Kartu 1 Kelas (A4)</span>
            </button>
          </div>
        </div>

        {/* Body Split: Left Live 3D Card Preview, Right Student Code List */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Live 3D JOE & JORA Card Preview */}
          <div className="lg:col-span-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sky-300">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Pratinjau Desain Kartu 3D</span>
              </div>
              {previewStudent && (
                <button
                  type="button"
                  disabled={isPrinting}
                  onClick={() => void handlePrintCards([previewStudent])}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-bold text-slate-200 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5 text-sky-400" />
                  <span>Cetak Kartu Ini</span>
                </button>
              )}
            </div>

            {/* Physical-Style 3D Student Access Card: Pure White Base + Colorful Ornamen Adat Buol */}
            <div className="relative rounded-2xl overflow-hidden border-2 border-amber-500 bg-white text-slate-900 shadow-2xl">
              {/* Whisper-soft Colorful Songket Buol Watermark */}
              <BuolSongketBgPattern />

              {/* Top Colorful Ornamen Adat Buol Strip */}
              <BuolSongketStrip idSuffix="top" />

              {/* Four Colorful Adat Buol Filigree Corner Brackets */}
              <BuolCornerOrnament className="absolute top-3.5 left-1.5 z-20" />
              <BuolCornerOrnament className="absolute top-3.5 right-1.5 z-20 scale-x-[-1]" />
              <BuolCornerOrnament className="absolute bottom-3.5 left-1.5 z-20 scale-y-[-1]" />
              <BuolCornerOrnament className="absolute bottom-3.5 right-1.5 z-20 scale-x-[-1] scale-y-[-1]" />

              {/* Top School Banner */}
              <div className="relative z-10 px-4 py-2.5 bg-white/95 border-b border-amber-500/45 flex items-center justify-between gap-2">
                <div className="pl-2 min-w-0">
                  <div className="text-xs font-extrabold tracking-wide text-amber-800 truncate">
                    {schoolName}
                  </div>
                  <div className="text-[10px] font-semibold tracking-wider text-slate-600 truncate">
                    KARTU AKSES RUANG MURID · P. PANCASILA
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-white border border-amber-500 text-rose-800 text-[11px] font-extrabold shrink-0 shadow-xs">
                  KLS {activeRoster?.className || '-'}
                </span>
              </div>

              {/* Card Main Content */}
              <div className="relative z-10 p-4 flex items-center gap-3.5">
                {/* 3D JOE & JORA Pakaian Adat Buol Portrait */}
                <div className="w-28 shrink-0 text-center">
                  <div className="p-[2px] rounded-xl bg-gradient-to-br from-amber-500 via-rose-700 to-emerald-600 shadow-md">
                    <div className="rounded-[10px] overflow-hidden bg-white">
                      <img
                        src={joeJoraCardImg}
                        alt="JOE & JORA Pakaian Adat Buol"
                        referrerPolicy="no-referrer"
                        className="w-28 h-21 object-contain bg-white p-0.5 block"
                      />
                    </div>
                  </div>
                  <div className="text-[8.5px] font-extrabold tracking-wider text-amber-800 mt-1.5">
                    JOE &amp; JORA · ADAT BUOL
                  </div>
                </div>

                {/* Student Info & Secret Code */}
                <div className="flex-1 min-w-0 space-y-1">
                  <div className="text-[10px] font-bold tracking-wider text-slate-500">
                    NAMA PESERTA DIDIK
                  </div>
                  <div className="text-sm sm:text-base font-extrabold text-slate-900 leading-tight line-clamp-2">
                    {previewStudent?.name || 'Pilih Murid'}
                  </div>
                  <div className="text-[11px] text-slate-600">
                    No. Absen {String(previewStudent?.number ?? 1).padStart(2, '0')} · TA{' '}
                    {academicYear}
                  </div>
                  <div className="pt-1.5">
                    <div className="inline-flex flex-col px-3 py-1.5 rounded-xl bg-white border border-amber-500 shadow-xs">
                      <span className="text-[9px] font-bold tracking-wider text-amber-700">
                        KODE RAHASIA MURID
                      </span>
                      <span className="font-mono text-base font-extrabold tracking-widest text-slate-900">
                        {previewCode}
                      </span>
                    </div>
                  </div>
                </div>

                {/* QR Login */}
                <div className="w-20 shrink-0 text-center">
                  <div className="w-20 h-20 rounded-xl bg-white p-1.5 border border-amber-500 flex items-center justify-center shadow-sm">
                    {previewQrUrl ? (
                      <img
                        src={previewQrUrl}
                        alt="QR Login Murid"
                        referrerPolicy="no-referrer"
                        className="w-full h-full"
                      />
                    ) : (
                      <Loader2 className="w-5 h-5 text-slate-500 animate-spin" />
                    )}
                  </div>
                  <div className="text-[9px] font-bold text-slate-600 mt-1">
                    Scan Login
                  </div>
                </div>
              </div>

              {/* Card Footer */}
              <div className="relative z-10 px-4 py-2 bg-white/95 border-t border-amber-500/35 flex items-center justify-between gap-2 text-[10px] text-slate-600">
                <span className="truncate font-medium">Guru: {teacherName}</span>
                <span className="text-rose-800 font-bold shrink-0">
                  ◆ Adat Buol · Jaga Kode Pribadimu ◆
                </span>
              </div>

              {/* Bottom Colorful Ornamen Adat Buol Strip */}
              <BuolSongketStrip idSuffix="bottom" />
            </div>

            {/* Security Explanation Box */}
            <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-3.5 space-y-2 text-xs text-slate-300">
              <div className="flex items-center gap-2 font-bold text-emerald-300">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>Keamanan Privasi Murid (Anti Intip Teman)</span>
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Setiap murid memiliki kode acak rahasia <code className="text-amber-300 font-mono">B2U-XXXXXX</code> (bukan NISN berurutan) sehingga teman sekelas tidak bisa menebak nilai orang lain. Jika kartu hilang, klik tombol <strong>Acak Ulang</strong> pada nama murid untuk langsung memblokir kode lama.
              </p>
              <p className="text-[11px] text-sky-300/90 leading-relaxed">
                Tip: Klik <strong>Sinkron 1 Kelas ke Ruang Murid</strong> setelah mengisi absen/nilai agar HP murid langsung menerima capaian terbaru!
              </p>
            </div>
          </div>

          {/* Student List with Secret Codes & Custom Teacher Notes */}
          <div className="lg:col-span-7 space-y-2.5">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>
                Menampilkan <strong className="text-white">{filteredStudents.length}</strong> murid ·
                Klik nama murid untuk pratinjau kartu 3D
              </span>
            </div>

            <div className="space-y-2 max-h-[56vh] overflow-y-auto pr-1">
              {filteredStudents.map((st) => {
                if (!activeRoster) return null;
                const key = makeStudentCodeKey(activeRoster.id, st.id);
                const code = accessCodeMap[key] || 'B2U-XXXXXX';
                const customNote = customNoteMap[key] || '';
                const isSelected = previewStudent?.id === st.id;
                const isEditingNote = editingNoteId === st.id;

                return (
                  <div
                    key={st.id}
                    onClick={() => setPreviewStudentId(st.id)}
                    className={`rounded-xl border p-3 transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-sky-950/40 border-sky-400/60'
                        : 'bg-slate-950/70 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-7 h-7 rounded-lg bg-slate-800 text-slate-300 text-xs font-bold flex items-center justify-center shrink-0">
                          {st.number}
                        </span>
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-white truncate">{st.name}</div>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="font-mono text-xs font-extrabold tracking-wider text-amber-300 bg-amber-500/10 border border-amber-500/30 px-2 py-0.5 rounded-md">
                              {code}
                            </span>
                            {customNote && (
                              <span className="text-[10px] text-emerald-300 font-semibold truncate max-w-[160px]">
                                · Catatan guru aktif
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div
                        className="flex items-center gap-1.5 shrink-0"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            void syncStudentPortalToCloud(buildSnapshotFor(activeRoster, st));
                            void handleCopyText(
                              code,
                              `code_${st.id}`,
                              `Kode ${st.name} (${code}) disalin!`
                            );
                          }}
                          title="Salin Kode Rahasia"
                          className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                        >
                          {copiedId === `code_${st.id}` ? (
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            void syncStudentPortalToCloud(buildSnapshotFor(activeRoster, st));
                            void handleCopyText(
                              getStudentLoginUrl(code),
                              `link_${st.id}`,
                              `Tautan login langsung untuk ${st.name} disalin!`
                            );
                          }}
                          title="Salin Link Login Langsung"
                          className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-300 cursor-pointer"
                        >
                          {copiedId === `link_${st.id}` ? (
                            <Check className="w-3.5 h-3.5 text-emerald-400" />
                          ) : (
                            <Link2 className="w-3.5 h-3.5" />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            if (isEditingNote) {
                              setEditingNoteId(null);
                            } else {
                              setEditingNoteId(st.id);
                              setDraftNote(customNote);
                            }
                          }}
                          title="Tulis Catatan Khusus Guru untuk Murid Ini"
                          className={`p-2 rounded-lg cursor-pointer ${
                            customNote
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                              : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                          }`}
                        >
                          <StickyNote className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => void handlePrintCards([st])}
                          title="Cetak 1 Kartu Ini"
                          className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                        >
                          <Printer className="w-3.5 h-3.5" />
                        </button>

                        {confirmRegenId === st.id ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => void handleConfirmRegenerate(st)}
                              className="px-2 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[11px] font-bold cursor-pointer"
                            >
                              Ya, Ganti
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmRegenId(null)}
                              className="px-2 py-1 rounded-lg bg-slate-800 text-slate-300 text-[11px] font-semibold cursor-pointer"
                            >
                              Batal
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmRegenId(st.id)}
                            title="Acak Ulang Kode (Blokir Kode Lama)"
                            className="p-2 rounded-lg bg-slate-800 hover:bg-rose-950/70 hover:text-rose-300 text-slate-400 cursor-pointer"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Inline Custom Teacher Note Editor */}
                    {isEditingNote && (
                      <div
                        className="mt-3 pt-3 border-t border-slate-800 space-y-2"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <label className="block text-[11px] font-bold text-emerald-300">
                          Pesan / Motivasi Khusus Pak Guru Asari untuk {st.name}:
                        </label>
                        <textarea
                          rows={2}
                          maxLength={380}
                          value={draftNote}
                          onChange={(e) => setDraftNote(e.target.value)}
                          placeholder="Contoh: Bagus sekali presentasi norma hari ini! Tingkatkan terus semangat belajarmu ya."
                          className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400"
                        />
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingNoteId(null)}
                            className="px-3 py-1.5 rounded-lg bg-slate-800 text-xs font-semibold text-slate-300 cursor-pointer"
                          >
                            Batal
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleSaveNoteAndSync(st)}
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white cursor-pointer"
                          >
                            Simpan &amp; Sinkron ke Ruang Murid
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}

              {filteredStudents.length === 0 && (
                <div className="rounded-xl bg-slate-950/60 border border-slate-800 p-8 text-center text-sm text-slate-400">
                  Tidak ada murid yang cocok dengan pencarian &ldquo;{searchQuery}&rdquo;.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
