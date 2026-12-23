import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BookOpenCheck,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  Download,
  FileSpreadsheet,
  GraduationCap,
  Plus,
  Printer,
  QrCode,
  Save,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { CURRICULUM_CHAPTERS, type ChapterData, type SemesterNumber } from '../data/curriculum';
import { getTodayDateKey, type ClassRoster } from '../data/classroomData';
import {
  FORMATIVE_SOURCE_LABELS,
  KKTP_LEVEL_META,
  buildAutoFormativeRecommendation,
  clampScoreOrNull,
  computeFormativeClassAnalytics,
  computeSummativeRaporSummary,
  downloadCsvFile,
  makeSummativeRecordId,
  type FormativeAssessmentRecord,
  type FormativeSourceType,
  type KktpMasteryLevel,
  type SummativeAssessmentRecord,
  type SummativeWeightConfig,
} from '../data/teacherGradebook';
import { printOrFallbackPdf } from '../lib/printDocument';
import { formatWitaDateKeyShort } from '../lib/witaTime';

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function downloadHtmlDocumentFallback(
  fileName: string,
  title: string,
  styles: string,
  bodyHtml: string
): Promise<{ fileName: string }> {
  const fullHtml = `<!doctype html><html lang="id"><head><meta charset="utf-8" /><title>${escapeHtml(
    title
  )}</title><style>${styles}</style></head><body><div id="pak-guru-print-sheet">${bodyHtml}</div></body></html>`;
  const blob = new Blob([fullHtml], { type: 'text/html;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  return { fileName };
}

interface TeacherGradebookModalProps {
  isOpen: boolean;
  initialTab?: 'formatif' | 'sumatif';
  rosters: ClassRoster[];
  activeChapter: ChapterData;
  academicYear: string;
  teacherName: string;
  schoolName: string;
  formativeRecords: FormativeAssessmentRecord[];
  summativeMap: Record<string, SummativeAssessmentRecord>;
  summativeWeights: SummativeWeightConfig;
  onAddFormativeRecord: (record: FormativeAssessmentRecord) => void;
  onDeleteFormativeRecord: (recordId: string) => void;
  onSaveSummativeRecord: (record: SummativeAssessmentRecord) => void;
  onSaveSummativeWeights: (weights: SummativeWeightConfig) => void;
  onOpenSummativeQrManager?: (tab?: 'exams' | 'tasks' | 'inspirasi') => void;
  onClose: () => void;
}

export const TeacherGradebookModal: React.FC<TeacherGradebookModalProps> = ({
  isOpen,
  initialTab = 'formatif',
  rosters,
  activeChapter,
  academicYear,
  teacherName,
  schoolName,
  formativeRecords,
  summativeMap,
  summativeWeights,
  onAddFormativeRecord,
  onDeleteFormativeRecord,
  onSaveSummativeRecord,
  onSaveSummativeWeights,
  onOpenSummativeQrManager,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'formatif' | 'sumatif'>(initialTab);

  // Sync tab when modal opens with explicit initialTab
  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
    }
  }, [isOpen, initialTab]);

  // Shared Class Selector
  const [selectedClassId, setSelectedClassId] = useState<string>(rosters[0]?.id ?? '');
  const selectedRoster = useMemo(
    () => rosters.find((r) => r.id === selectedClassId) ?? rosters[0] ?? null,
    [rosters, selectedClassId]
  );

  useEffect(() => {
    if (rosters.length > 0 && !rosters.some((r) => r.id === selectedClassId)) {
      const gradeMatch = rosters.find((r) => r.grade === activeChapter.grade);
      setSelectedClassId(gradeMatch?.id ?? rosters[0].id);
    }
  }, [rosters, selectedClassId, activeChapter.grade]);

  const activeGrade = selectedRoster?.grade ?? activeChapter.grade;

  // Chapters belonging to selected class grade
  const gradeChapters = useMemo(
    () =>
      CURRICULUM_CHAPTERS.filter((c) => c.grade === activeGrade).sort(
        (a, b) => a.chapterNumber - b.chapterNumber
      ),
    [activeGrade]
  );

  // ==================== FORMATIVE STATE ====================
  const [formativeChapterId, setFormativeChapterId] = useState<string>(activeChapter.id);
  const [formativeSourceFilter, setFormativeSourceFilter] = useState<FormativeSourceType | 'all'>('all');
  const [showManualForm, setShowManualForm] = useState<boolean>(false);
  const [manualStudentId, setManualStudentId] = useState<string>('');
  const [manualSource, setManualSource] = useState<FormativeSourceType>('observasi');
  const [manualKktp, setManualKktp] = useState<KktpMasteryLevel>('baik');
  const [manualWeakTopic, setManualWeakTopic] = useState<string>('');
  const [manualNotes, setManualNotes] = useState<string>('');
  const [manualRecommendation, setManualRecommendation] = useState<string>('');

  useEffect(() => {
    if (!gradeChapters.some((c) => c.id === formativeChapterId) && gradeChapters[0]) {
      setFormativeChapterId(gradeChapters[0].id);
    }
  }, [gradeChapters, formativeChapterId]);

  useEffect(() => {
    if (selectedRoster?.students[0] && !selectedRoster.students.some((s) => s.id === manualStudentId)) {
      setManualStudentId(selectedRoster.students[0].id);
    }
  }, [selectedRoster, manualStudentId]);

  const formativeChapter = useMemo(
    () => gradeChapters.find((c) => c.id === formativeChapterId) ?? gradeChapters[0] ?? activeChapter,
    [gradeChapters, formativeChapterId, activeChapter]
  );

  const filteredFormativeRecords = useMemo(() => {
    return formativeRecords
      .filter((r) => {
        if (selectedRoster && r.classId !== selectedRoster.id) return false;
        if (formativeChapter && r.chapterId !== formativeChapter.id) return false;
        if (formativeSourceFilter !== 'all' && r.source !== formativeSourceFilter) return false;
        return true;
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [formativeRecords, selectedRoster, formativeChapter, formativeSourceFilter]);

  const formativeAnalytics = useMemo(
    () =>
      computeFormativeClassAnalytics(
        filteredFormativeRecords,
        selectedRoster?.students ?? [],
        formativeChapter.title
      ),
    [filteredFormativeRecords, selectedRoster, formativeChapter.title]
  );

  // ==================== SUMMATIVE STATE ====================
  const [selectedSemester, setSelectedSemester] = useState<SemesterNumber>(1);
  const [showWeightEditor, setShowWeightEditor] = useState<boolean>(false);
  const [draftWeights, setDraftWeights] = useState<SummativeWeightConfig>(summativeWeights);
  const [editingDescStudentId, setEditingDescStudentId] = useState<string | null>(null);
  const [draftDescription, setDraftDescription] = useState<string>('');
  const [copiedStudentId, setCopiedStudentId] = useState<string | null>(null);
  const [statusToast, setStatusToast] = useState<string | null>(null);

  useEffect(() => {
    setDraftWeights(summativeWeights);
  }, [summativeWeights]);

  const semesterChapters = useMemo(
    () => gradeChapters.filter((c) => c.semester === selectedSemester),
    [gradeChapters, selectedSemester]
  );

  const flashToast = (msg: string) => {
    setStatusToast(msg);
    window.setTimeout(() => setStatusToast((cur) => (cur === msg ? null : cur)), 3200);
  };

  // Escape key closes modal
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  // Class-level Summative KPIs (must stay above early return to obey Rules of Hooks)
  const summativeKpis = useMemo(() => {
    const students = selectedRoster?.students ?? [];
    let graded = 0;
    let sumScore = 0;
    let tuntas = 0;
    let highest = 0;
    students.forEach((st) => {
      const rec = summativeMap[makeSummativeRecordId(selectedRoster?.id ?? '', selectedSemester, st.id)];
      const res = computeSummativeRaporSummary(rec, semesterChapters, summativeWeights);
      if (res.finalScore !== null) {
        graded += 1;
        sumScore += res.finalScore;
        if (res.isTuntas) tuntas += 1;
        if (res.finalScore > highest) highest = res.finalScore;
      }
    });
    return {
      totalStudents: students.length,
      graded,
      avgRapor: graded > 0 ? Math.round((sumScore / graded) * 10) / 10 : 0,
      tuntas,
      highest,
    };
  }, [selectedRoster, summativeMap, selectedSemester, semesterChapters, summativeWeights]);

  if (!isOpen) return null;

  // ==================== FORMATIVE HANDLERS ====================
  const handleSubmitManualFormative = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRoster) return;
    const student = selectedRoster.students.find((s) => s.id === manualStudentId);
    if (!student) return;

    const meta = KKTP_LEVEL_META[manualKktp];
    const weakList = manualWeakTopic
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 4);

    const recAction =
      manualRecommendation.trim() ||
      buildAutoFormativeRecommendation({
        studentName: student.name,
        isTuntas: meta.isTuntas,
        kktpLevel: manualKktp,
        weakIndicators: weakList,
        chapterTitle: formativeChapter.title,
      });

    const record: FormativeAssessmentRecord = {
      id: `fmt_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      dateKey: getTodayDateKey(),
      classId: selectedRoster.id,
      className: selectedRoster.className,
      grade: selectedRoster.grade,
      chapterId: formativeChapter.id,
      chapterNumber: formativeChapter.chapterNumber,
      chapterTitle: formativeChapter.title,
      element: formativeChapter.element,
      studentId: student.id,
      studentName: student.name,
      source: manualSource,
      kktpLevel: manualKktp,
      isTuntas: meta.isTuntas,
      correctCount: 0,
      totalQuestions: 0,
      scorePercent: meta.defaultPercent,
      weakIndicators: weakList,
      strongIndicators: meta.isTuntas ? [formativeChapter.element] : [],
      observationNotes:
        manualNotes.trim() ||
        `${FORMATIVE_SOURCE_LABELS[manualSource]} · Ketercapaian ${meta.shortLabel}.`,
      recommendedAction: recAction,
      recordedBy: 'guru',
      createdAt: new Date().toISOString(),
    };

    onAddFormativeRecord(record);
    setManualWeakTopic('');
    setManualNotes('');
    setManualRecommendation('');
    setShowManualForm(false);
    flashToast(`Catatan formatif ${student.name} (${meta.shortLabel}) berhasil disimpan.`);
  };

  const handleExportFormativeCsv = () => {
    if (!selectedRoster) return;
    const headers = [
      'Tanggal',
      'Kelas',
      'Bab',
      'Nama Siswa',
      'Sumber Formatif',
      'Skor Diagnostik (%)',
      'Status KKTP',
      'Bagian Perlu Diperbaiki',
      'Catatan Observasi',
      'Rekomendasi Tindak Lanjut Guru',
    ];
    const rows = filteredFormativeRecords.map((r) => [
      r.dateKey,
      r.className,
      `Bab ${r.chapterNumber} - ${r.chapterTitle}`,
      r.studentName,
      FORMATIVE_SOURCE_LABELS[r.source],
      r.totalQuestions > 0 ? `${r.scorePercent}% (${r.correctCount}/${r.totalQuestions})` : `${r.scorePercent}%`,
      KKTP_LEVEL_META[r.kktpLevel].label,
      r.weakIndicators.join('; ') || '-',
      r.observationNotes,
      r.recommendedAction,
    ]);
    downloadCsvFile(
      `Evaluasi_Formatif_${selectedRoster.className}_Bab${formativeChapter.chapterNumber}.csv`,
      headers,
      rows
    );
    flashToast('File CSV Laporan Evaluasi Formatif berhasil diunduh.');
  };

  const handlePrintFormativePdf = () => {
    if (!selectedRoster) return;
    const rowsHtml = filteredFormativeRecords
      .map(
        (r, idx) => `
      <tr>
        <td style="text-align:center">${idx + 1}</td>
        <td>${escapeHtml(formatWitaDateKeyShort(r.dateKey))}</td>
        <td><strong>${escapeHtml(r.studentName)}</strong></td>
        <td>${escapeHtml(FORMATIVE_SOURCE_LABELS[r.source])}</td>
        <td style="text-align:center">${
          r.totalQuestions > 0 ? `${r.correctCount}/${r.totalQuestions} (${r.scorePercent}%)` : `${r.scorePercent}%`
        }</td>
        <td style="text-align:center;font-weight:700;color:${r.isTuntas ? '#047857' : '#B45309'}">${
          r.isTuntas ? 'Tuntas' : 'Perlu Bimbingan'
        }</td>
        <td>${escapeHtml(r.weakIndicators.join(', ') || '-')}</td>
        <td>${escapeHtml(r.recommendedAction)}</td>
      </tr>`
      )
      .join('');

    const planHtml = formativeAnalytics.nextMeetingSuggestions
      .map((s) => `<li style="margin-bottom:4px">${escapeHtml(s)}</li>`)
      .join('');

    const styles = `
      @media print { @page { size: A4 landscape; margin: 12mm; } }
      #pak-guru-print-sheet { font-family: Arial, sans-serif; color: #0f172a; padding: 18px; font-size: 12px; background: #fff; }
      #pak-guru-print-sheet h1 { font-size: 16px; margin: 0 0 4px; }
      #pak-guru-print-sheet .sub { color: #475569; margin-bottom: 14px; }
      #pak-guru-print-sheet .note { background: #f0fdf4; border: 1px solid #bbf7d0; padding: 10px 12px; border-radius: 6px; margin-bottom: 14px; }
      #pak-guru-print-sheet table { width: 100%; border-collapse: collapse; margin-top: 10px; }
      #pak-guru-print-sheet th, #pak-guru-print-sheet td { border: 1px solid #cbd5e1; padding: 6px 8px; vertical-align: top; }
      #pak-guru-print-sheet th { background: #f1f5f9; font-size: 11px; text-align: left; }
    `;
    const bodyHtml = `
      <h1>LAPORAN ASESMEN FORMATIF (NON-RAPOR) — ${escapeHtml(schoolName)}</h1>
      <div class="sub">Mata Pelajaran: Pendidikan Pancasila · Kelas ${escapeHtml(selectedRoster.className)} · Bab ${formativeChapter.chapterNumber}: ${escapeHtml(formativeChapter.title)} · Tahun Ajaran ${escapeHtml(academicYear)} · Guru: ${escapeHtml(teacherName)}</div>
      <div class="note">
        <strong>Ringkasan Ketercapaian KKTP:</strong> ${formativeAnalytics.assessedStudentCount}/${formativeAnalytics.totalStudentsInClass} siswa dinilai · Tuntas: <strong>${formativeAnalytics.tuntasCount}</strong> (${formativeAnalytics.tuntasPercent}%) · Perlu Bimbingan: <strong>${formativeAnalytics.belumTuntasCount}</strong>.
        <br/><strong>Rekomendasi Tindakan Pertemuan Berikutnya:</strong>
        <ul style="margin:6px 0 0 18px;padding:0">${planHtml}</ul>
      </div>
      <table>
        <thead><tr><th>No</th><th>Tanggal</th><th>Nama Siswa</th><th>Sumber</th><th>Capaian</th><th>Status KKTP</th><th>Bagian Perlu Diperbaiki</th><th>Rekomendasi Tindakan Guru</th></tr></thead>
        <tbody>${rowsHtml || '<tr><td colspan="8" style="text-align:center">Belum ada catatan formatif.</td></tr>'}</tbody>
      </table>
    `;
    const docTitle = `Laporan Asesmen Formatif ${selectedRoster.className} Bab ${formativeChapter.chapterNumber}`;
    const fileName = `Laporan_Formatif_${selectedRoster.className}_Bab${formativeChapter.chapterNumber}.html`;

    void printOrFallbackPdf({
      styles,
      bodyHtml,
      documentTitle: docTitle,
      onFallbackPdf: () => downloadHtmlDocumentFallback(fileName, docTitle, styles, bodyHtml),
    });
  };

  // ==================== SUMMATIVE HANDLERS ====================
  const getOrCreateSummativeRecord = (studentId: string, studentName: string): SummativeAssessmentRecord => {
    const classId = selectedRoster?.id ?? 'kelas';
    const id = makeSummativeRecordId(classId, selectedSemester, studentId);
    const existing = summativeMap[id];
    if (existing) return existing;
    return {
      id,
      classId,
      className: selectedRoster?.className ?? `Kelas ${activeGrade}`,
      grade: activeGrade,
      semester: selectedSemester,
      academicYear,
      studentId,
      studentName,
      chapterScores: {},
      projectScore: null,
      portfolioScore: null,
      performanceScore: null,
      sasScore: null,
      customDescription: '',
      updatedAt: new Date().toISOString(),
    };
  };

  const handleUpdateSummativeScore = (
    studentId: string,
    studentName: string,
    field: 'chapter' | 'projectScore' | 'portfolioScore' | 'performanceScore' | 'sasScore',
    rawValue: string,
    chapterId?: string
  ) => {
    const base = getOrCreateSummativeRecord(studentId, studentName);
    const parsed = clampScoreOrNull(rawValue);
    const updated: SummativeAssessmentRecord = {
      ...base,
      studentName,
      academicYear,
      chapterScores:
        field === 'chapter' && chapterId
          ? { ...base.chapterScores, [chapterId]: parsed }
          : base.chapterScores,
      projectScore: field === 'projectScore' ? parsed : base.projectScore,
      portfolioScore: field === 'portfolioScore' ? parsed : base.portfolioScore,
      performanceScore: field === 'performanceScore' ? parsed : base.performanceScore,
      sasScore: field === 'sasScore' ? parsed : base.sasScore,
      updatedAt: new Date().toISOString(),
    };
    onSaveSummativeRecord(updated);
  };

  const handleSaveCustomDescription = (studentId: string, studentName: string) => {
    const base = getOrCreateSummativeRecord(studentId, studentName);
    onSaveSummativeRecord({
      ...base,
      customDescription: draftDescription.trim().slice(0, 500),
      updatedAt: new Date().toISOString(),
    });
    setEditingDescStudentId(null);
    flashToast(`Deskripsi e-Rapor ${studentName} disimpan.`);
  };

  const handleCopyDescription = async (studentId: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedStudentId(studentId);
      window.setTimeout(() => setCopiedStudentId(null), 1800);
    } catch {
      flashToast('Salin teks deskripsi dari kotak edit.');
    }
  };

  const handleSaveWeights = () => {
    const total = draftWeights.slmWeight + draftWeights.nonTestWeight + draftWeights.sasWeight;
    if (total !== 100) {
      flashToast(`Total bobot harus 100% (saat ini ${total}%).`);
      return;
    }
    onSaveSummativeWeights(draftWeights);
    setShowWeightEditor(false);
    flashToast('Bobot perhitungan Nilai Akhir Rapor berhasil diperbarui.');
  };

  const handleExportSummativeCsv = () => {
    if (!selectedRoster) return;
    const headers = [
      'No',
      'Nama Siswa',
      ...semesterChapters.map((c) => `SLM Bab ${c.chapterNumber}`),
      'Rata-rata SLM',
      'Proyek Besar',
      'Portofolio',
      'Unjuk Kerja',
      'SAS/SAT',
      'Nilai Akhir Rapor',
      'Predikat',
      'Deskripsi Capaian e-Rapor',
    ];
    const rows = selectedRoster.students.map((st) => {
      const rec = summativeMap[makeSummativeRecordId(selectedRoster.id, selectedSemester, st.id)];
      const sum = computeSummativeRaporSummary(rec, semesterChapters, summativeWeights);
      const desc = rec?.customDescription?.trim() || sum.autoDescription;
      return [
        st.number,
        st.name,
        ...semesterChapters.map((c) => rec?.chapterScores?.[c.id] ?? ''),
        sum.slmAvg ?? '',
        rec?.projectScore ?? '',
        rec?.portfolioScore ?? '',
        rec?.performanceScore ?? '',
        rec?.sasScore ?? '',
        sum.finalScore ?? '',
        sum.predicateCode,
        desc,
      ];
    });
    downloadCsvFile(
      `Leger_Sumatif_Rapor_${selectedRoster.className}_Sem${selectedSemester}.csv`,
      headers,
      rows
    );
    flashToast('File Excel/CSV Leger Sumatif & Deskripsi e-Rapor berhasil diunduh.');
  };

  const handlePrintSummativePdf = () => {
    if (!selectedRoster) return;
    const chapHeaders = semesterChapters.map((c) => `<th style="text-align:center">Bab ${c.chapterNumber}</th>`).join('');
    const rowsHtml = selectedRoster.students
      .map((st) => {
        const rec = summativeMap[makeSummativeRecordId(selectedRoster.id, selectedSemester, st.id)];
        const sum = computeSummativeRaporSummary(rec, semesterChapters, summativeWeights);
        const desc = rec?.customDescription?.trim() || sum.autoDescription;
        const chapCells = semesterChapters
          .map((c) => `<td style="text-align:center">${rec?.chapterScores?.[c.id] ?? '-'}</td>`)
          .join('');
        return `<tr>
          <td style="text-align:center">${st.number}</td>
          <td><strong>${escapeHtml(st.name)}</strong></td>
          ${chapCells}
          <td style="text-align:center">${rec?.projectScore ?? '-'}</td>
          <td style="text-align:center">${rec?.portfolioScore ?? '-'}</td>
          <td style="text-align:center">${rec?.performanceScore ?? '-'}</td>
          <td style="text-align:center">${rec?.sasScore ?? '-'}</td>
          <td style="text-align:center;font-weight:800;font-size:13px">${sum.finalScore ?? '-'}</td>
          <td style="text-align:center;font-weight:700">${escapeHtml(sum.predicateCode)}</td>
          <td style="font-size:11px">${escapeHtml(desc)}</td>
        </tr>`;
      })
      .join('');

    const styles = `
      @media print { @page { size: A4 landscape; margin: 10mm; } }
      #pak-guru-print-sheet { font-family: Arial, sans-serif; color: #0f172a; padding: 16px; font-size: 11px; background: #fff; }
      #pak-guru-print-sheet h1 { font-size: 15px; margin: 0 0 4px; }
      #pak-guru-print-sheet .sub { color: #475569; margin-bottom: 12px; }
      #pak-guru-print-sheet table { width: 100%; border-collapse: collapse; }
      #pak-guru-print-sheet th, #pak-guru-print-sheet td { border: 1px solid #cbd5e1; padding: 5px 6px; vertical-align: top; }
      #pak-guru-print-sheet th { background: #f1f5f9; font-size: 10px; }
    `;
    const bodyHtml = `
      <h1>LEGER NILAI SUMATIF & DESKRIPSI E-RAPOR — ${escapeHtml(schoolName)}</h1>
      <div class="sub">Mata Pelajaran: Pendidikan Pancasila · Kelas ${escapeHtml(selectedRoster.className)} · Semester ${selectedSemester === 1 ? '1 (Ganjil)' : '2 (Genap)'} · Tahun Ajaran ${escapeHtml(academicYear)} · Bobot: SLM ${summativeWeights.slmWeight}% / Proyek-Portofolio-Unjuk Kerja ${summativeWeights.nonTestWeight}% / SAS ${summativeWeights.sasWeight}% · Guru: ${escapeHtml(teacherName)}</div>
      <table>
        <thead><tr><th>No</th><th>Nama Siswa</th>${chapHeaders}<th>Proyek</th><th>Portofolio</th><th>Unjuk Kerja</th><th>SAS</th><th>Rapor</th><th>Pred</th><th>Deskripsi Capaian e-Rapor</th></tr></thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    `;
    const docTitle = `Leger Nilai Sumatif & Rapor ${selectedRoster.className} Sem ${selectedSemester}`;
    const fileName = `Leger_Sumatif_Rapor_${selectedRoster.className}_Sem${selectedSemester}.html`;

    void printOrFallbackPdf({
      styles,
      bodyHtml,
      documentTitle: docTitle,
      onFallbackPdf: () => downloadHtmlDocumentFallback(fileName, docTitle, styles, bodyHtml),
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Buku Administrasi Nilai Pegangan Guru Kurikulum Merdeka"
    >
      <div className="w-full max-w-7xl max-h-[94vh] rounded-2xl bg-slate-950 border border-slate-800 shadow-2xl flex flex-col overflow-hidden text-slate-100">
        {/* ==================== HEADER BAR ==================== */}
        <div className="px-4 sm:px-6 py-3.5 bg-slate-900 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-extrabold text-white tracking-tight flex items-center gap-2">
              <GraduationCap className="w-5 h-5 text-emerald-400 shrink-0" />
              <span className="truncate">Buku Administrasi Nilai Pegangan Guru</span>
            </h2>
            <p className="text-xs text-slate-400 mt-0.5 truncate">
              Kurikulum Merdeka · {schoolName} · Tahun Ajaran {academicYear} · Data Formatif & Sumatif Terpisah
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Primary Separated Assessment Mode Switcher */}
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-950 border border-slate-800">
              <button
                type="button"
                onClick={() => setActiveTab('formatif')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab === 'formatif'
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800'
                }`}
              >
                <BookOpenCheck className="w-3.5 h-3.5" />
                <span>Nilai Formatif (Non-Rapor)</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('sumatif')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                  activeTab === 'sumatif'
                    ? 'bg-sky-600 text-white'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800'
                }`}
              >
                <Award className="w-3.5 h-3.5" />
                <span>Nilai Sumatif & Rapor</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
              aria-label="Tutup Buku Nilai"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Toast feedback */}
        {statusToast && (
          <div className="px-4 sm:px-6 py-2 bg-emerald-950/90 border-b border-emerald-800 text-emerald-200 text-xs font-semibold flex items-center gap-2 shrink-0">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{statusToast}</span>
          </div>
        )}

        {/* ==================== BODY CONTENT ==================== */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          {/* Shared Class Selector Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-800">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-slate-400" />
                <span className="text-xs font-semibold text-slate-300">Kelas:</span>
                <select
                  value={selectedRoster?.id ?? ''}
                  onChange={(e) => setSelectedClassId(e.target.value)}
                  className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs sm:text-sm font-bold text-white focus:outline-none focus:border-sky-500"
                >
                  {rosters.map((r) => (
                    <option key={r.id} value={r.id}>
                      Kelas {r.className} (Kelas {r.grade} · {r.students.length} siswa)
                    </option>
                  ))}
                </select>
              </div>

              {activeTab === 'formatif' ? (
                <>
                  <select
                    value={formativeChapter.id}
                    onChange={(e) => setFormativeChapterId(e.target.value)}
                    className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs sm:text-sm font-semibold text-slate-100 focus:outline-none focus:border-emerald-500 max-w-[280px]"
                  >
                    {gradeChapters.map((c) => (
                      <option key={c.id} value={c.id}>
                        Bab {c.chapterNumber}: {c.title}
                      </option>
                    ))}
                  </select>

                  <select
                    value={formativeSourceFilter}
                    onChange={(e) =>
                      setFormativeSourceFilter(e.target.value as FormativeSourceType | 'all')
                    }
                    className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-semibold text-slate-200 focus:outline-none focus:border-emerald-500"
                  >
                    <option value="all">Semua Sumber Formatif</option>
                    {Object.entries(FORMATIVE_SOURCE_LABELS).map(([key, label]) => (
                      <option key={key} value={key}>
                        {label}
                      </option>
                    ))}
                  </select>
                </>
              ) : (
                <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-900 border border-slate-800">
                  <button
                    type="button"
                    onClick={() => setSelectedSemester(1)}
                    className={`px-3 py-1 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                      selectedSemester === 1
                        ? 'bg-sky-600 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Semester 1 (Bab 1–3)
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedSemester(2)}
                    className={`px-3 py-1 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                      selectedSemester === 2
                        ? 'bg-sky-600 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Semester 2 (Bab 4–6)
                  </button>
                </div>
              )}
            </div>

            {/* Export & Action Buttons */}
            <div className="flex flex-wrap items-center gap-2">
              {activeTab === 'formatif' ? (
                <>
                  <button
                    type="button"
                    onClick={() => setShowManualForm((v) => !v)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Catat Formatif Manual</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleExportFormativeCsv}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Unduh CSV</span>
                  </button>
                  <button
                    type="button"
                    onClick={handlePrintFormativePdf}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5 text-sky-400" />
                    <span>Cetak PDF</span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setShowWeightEditor((v) => !v)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    <span>Atur Bobot ({summativeWeights.slmWeight}/{summativeWeights.nonTestWeight}/{summativeWeights.sasWeight})</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleExportSummativeCsv}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Unduh Excel/CSV e-Rapor</span>
                  </button>
                  <button
                    type="button"
                    onClick={handlePrintSummativePdf}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Cetak Leger PDF</span>
                  </button>
                </>
              )}
            </div>
          </div>

          {/* ===================================================================== */}
          {/* TAB 1: PENILAIAN FORMATIF (TERPISAH DARI RAPOR — EVALUASI & TINDAKAN) */}
          {/* ===================================================================== */}
          {activeTab === 'formatif' && (
            <div className="space-y-5">
              {/* Principle Notice */}
              <div className="rounded-xl bg-emerald-950/40 border border-emerald-800/70 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-emerald-100">
                <div>
                  <span className="font-bold text-emerald-300">Prinsip Asesmen Formatif Kurikulum Merdeka: </span>
                  Data di bawah ini <strong>tidak dimasukkan ke Nilai Rapor</strong>. Digunakan khusus untuk melihat ketercapaian belajar saat itu (termasuk hasil otomatis <strong>5 Game Lomba 3D JOE vs JORA</strong> — minimal 6/10 benar = Tuntas), menemukan bagian materi yang perlu diperbaiki, dan menyusun tindakan guru pada pertemuan berikutnya.
                </div>
              </div>

              {/* 4 KPI Summary Strip */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="rounded-xl bg-slate-900 border border-slate-800 p-4">
                  <div className="text-xs text-slate-400">Siswa Sudah Dievaluasi</div>
                  <div className="text-2xl font-black font-mono tabular-nums text-white mt-1">
                    {formativeAnalytics.assessedStudentCount}
                    <span className="text-sm font-semibold text-slate-500">
                      {' '}/ {formativeAnalytics.totalStudentsInClass}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    Kelas {selectedRoster?.className ?? '-'} · Bab {formativeChapter.chapterNumber}
                  </div>
                </div>

                <div className="rounded-xl bg-slate-900 border border-slate-800 p-4">
                  <div className="text-xs text-slate-400">Tuntas KKTP (≥ 60% · min. 6/10)</div>
                  <div className="text-2xl font-black font-mono tabular-nums text-emerald-400 mt-1">
                    {formativeAnalytics.tuntasCount}
                    <span className="text-sm font-semibold text-emerald-300/80 ml-1.5">
                      ({formativeAnalytics.tuntasPercent}%)
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    Siap lanjut / pengayaan
                  </div>
                </div>

                <div className="rounded-xl bg-slate-900 border border-slate-800 p-4">
                  <div className="text-xs text-slate-400">Perlu Bimbingan / Remedial</div>
                  <div className="text-2xl font-black font-mono tabular-nums text-amber-400 mt-1">
                    {formativeAnalytics.belumTuntasCount}
                    <span className="text-sm font-semibold text-slate-500 ml-1">siswa</span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    Prioritas pendampingan pertemuan berikutnya
                  </div>
                </div>

                <div className="rounded-xl bg-slate-900 border border-slate-800 p-4">
                  <div className="text-xs text-slate-400">Fokus Bagian Perlu Diperbaiki</div>
                  <div className="text-sm font-bold text-rose-300 mt-1.5 line-clamp-2 leading-snug">
                    {formativeAnalytics.indicatorStats.find((i) => i.needsRepair)?.indicator ??
                      (formativeAnalytics.assessedStudentCount > 0
                        ? 'Semua indikator tuntas baik'
                        : 'Menunggu data evaluasi')}
                  </div>
                </div>
              </div>

              {/* Manual Formative Quick Input Drawer */}
              {showManualForm && (
                <form
                  onSubmit={handleSubmitManualFormative}
                  className="rounded-xl bg-slate-900 border border-emerald-700/60 p-4 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                      <ClipboardCheck className="w-4 h-4 text-emerald-400" />
                      <span>Tambah Catatan Formatif (Kuis, Lisan, Diskusi, Refleksi, Observasi)</span>
                    </h3>
                    <button
                      type="button"
                      onClick={() => setShowManualForm(false)}
                      className="text-xs text-slate-400 hover:text-white cursor-pointer"
                    >
                      Tutup
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                        Nama Siswa
                      </label>
                      <select
                        value={manualStudentId}
                        onChange={(e) => setManualStudentId(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-semibold text-white"
                      >
                        {(selectedRoster?.students ?? []).map((st) => (
                          <option key={st.id} value={st.id}>
                            {st.number}. {st.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                        Bentuk Asesmen Formatif
                      </label>
                      <select
                        value={manualSource}
                        onChange={(e) => setManualSource(e.target.value as FormativeSourceType)}
                        className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-semibold text-white"
                      >
                        <option value="kuis_singkat">Kuis Singkat</option>
                        <option value="tanya_jawab">Tanya Jawab Lisan</option>
                        <option value="diskusi_kelompok">Diskusi Kelompok</option>
                        <option value="refleksi">Lembar Refleksi</option>
                        <option value="observasi">Catatan Observasi Guru</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                        Ketercapaian KKTP
                      </label>
                      <select
                        value={manualKktp}
                        onChange={(e) => setManualKktp(e.target.value as KktpMasteryLevel)}
                        className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-semibold text-white"
                      >
                        <option value="perlu_bimbingan">Perlu Bimbingan (Belum Tuntas)</option>
                        <option value="cukup">Cukup (Tuntas)</option>
                        <option value="baik">Baik (Tuntas)</option>
                        <option value="sangat_baik">Sangat Baik (Tuntas)</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                        Bagian Materi Belum Dikuasai (opsional, pisah koma)
                      </label>
                      <input
                        type="text"
                        value={manualWeakTopic}
                        onChange={(e) => setManualWeakTopic(e.target.value)}
                        placeholder="Mis. Studi kasus norma hukum, Piagam Jakarta"
                        className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                        Catatan Observasi Guru
                      </label>
                      <input
                        type="text"
                        value={manualNotes}
                        onChange={(e) => setManualNotes(e.target.value)}
                        placeholder="Mis. Aktif berpendapat namun masih ragu saat analisis kasus"
                        className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                        Rekomendasi Tindakan Pertemuan Berikutnya (kosongkan = otomatis)
                      </label>
                      <input
                        type="text"
                        value={manualRecommendation}
                        onChange={(e) => setManualRecommendation(e.target.value)}
                        placeholder="Otomatis disusun jika dikosongkan"
                        className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>Simpan Catatan Formatif</span>
                    </button>
                  </div>
                </form>
              )}

              {/* 2-Column Diagnostic Insight: Weak Material Map + Teacher Next-Meeting Action Plan */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* Peta Evaluasi Bagian Materi yang Perlu Diperbaiki */}
                <div className="rounded-xl bg-slate-900 border border-slate-800 p-4 space-y-3">
                  <div>
                    <h3 className="text-sm font-bold text-white">
                      Evaluasi Bagian Materi yang Perlu Diperbaiki
                    </h3>
                    <p className="text-xs text-slate-400">
                      Persentase ketuntasan per indikator soal di Bab {formativeChapter.chapterNumber}
                    </p>
                  </div>

                  {formativeAnalytics.indicatorStats.length === 0 ? (
                    <div className="py-6 text-center text-xs text-slate-500">
                      Belum ada data indikator. Mainkan <strong>5 Game Lomba 3D JOE vs JORA</strong> di Tahap 5 atau catat evaluasi formatif agar grafik kelemahan materi tampil otomatis.
                    </div>
                  ) : (
                    <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
                      {formativeAnalytics.indicatorStats.slice(0, 8).map((stat) => (
                        <div key={stat.indicator} className="space-y-1">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-semibold text-slate-200 truncate">
                              {stat.indicator}
                            </span>
                            <span
                              className={`font-mono tabular-nums font-bold shrink-0 ${
                                stat.needsRepair ? 'text-amber-400' : 'text-emerald-400'
                              }`}
                            >
                              {stat.masteryPercent}% {stat.needsRepair ? '· Perlu Diperbaiki' : '· Kuat'}
                            </span>
                          </div>
                          <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                stat.needsRepair ? 'bg-amber-500' : 'bg-emerald-500'
                              }`}
                              style={{ width: `${Math.max(6, stat.masteryPercent)}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Rekomendasi Tindakan Guru untuk Pertemuan Berikutnya */}
                <div className="rounded-xl bg-slate-900 border border-slate-800 p-4 space-y-3">
                  <div>
                    <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-amber-400" />
                      <span>Rekomendasi Tindakan Guru Pertemuan Berikutnya</span>
                    </h3>
                    <p className="text-xs text-slate-400">
                      Disusun otomatis dari hasil evaluasi kelas untuk memperbaiki pembelajaran
                    </p>
                  </div>

                  <ul className="space-y-2 text-xs text-slate-200 leading-relaxed">
                    {formativeAnalytics.nextMeetingSuggestions.map((sug, i) => (
                      <li
                        key={i}
                        className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 flex items-start gap-2"
                      >
                        <span className="font-mono font-bold text-emerald-400 shrink-0">
                          0{i + 1}.
                        </span>
                        <span>{sug}</span>
                      </li>
                    ))}
                  </ul>

                  {formativeAnalytics.remedialStudents.length > 0 && (
                    <div className="pt-2 border-t border-slate-800 text-xs">
                      <div className="font-bold text-amber-300 flex items-center gap-1.5 mb-1">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        <span>Daftar Siswa Pendampingan Khusus ({formativeAnalytics.remedialStudents.length}):</span>
                      </div>
                      <p className="text-slate-300 leading-relaxed">
                        {formativeAnalytics.remedialStudents
                          .map((s) => `${s.studentName} (${s.scorePercent}%)`)
                          .join(' · ')}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Formative Records Table */}
              <div className="rounded-xl bg-slate-900 border border-slate-800 overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
                  <h3 className="text-sm font-bold text-white">
                    Rekap Catatan Asesmen Formatif ({filteredFormativeRecords.length} catatan)
                  </h3>
                  <span className="text-xs text-slate-400">
                    Otomatis dari 5 Game Lomba 3D JOE &amp; JORA serta Catatan Manual Guru
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-950/70 text-slate-400 border-b border-slate-800">
                        <th className="py-2.5 px-3 font-semibold">Tanggal</th>
                        <th className="py-2.5 px-3 font-semibold">Nama Siswa</th>
                        <th className="py-2.5 px-3 font-semibold">Sumber</th>
                        <th className="py-2.5 px-3 font-semibold text-right">Capaian</th>
                        <th className="py-2.5 px-3 font-semibold">Status KKTP</th>
                        <th className="py-2.5 px-3 font-semibold">Bagian Perlu Diperbaiki</th>
                        <th className="py-2.5 px-3 font-semibold">Rekomendasi Tindak Lanjut</th>
                        <th className="py-2.5 px-3 font-semibold text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/80">
                      {filteredFormativeRecords.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="py-10 text-center text-slate-500">
                            Belum ada catatan formatif untuk Kelas {selectedRoster?.className ?? '-'} Bab {formativeChapter.chapterNumber}. Mainkan salah satu dari 5 Game Lomba 3D JOE vs JORA di Tahap 5 atau klik &quot;Catat Formatif Manual&quot;.
                          </td>
                        </tr>
                      ) : (
                        filteredFormativeRecords.map((rec) => (
                          <tr key={rec.id} className="hover:bg-slate-800/40">
                            <td className="py-2.5 px-3 font-mono tabular-nums text-slate-400 whitespace-nowrap">
                              {formatWitaDateKeyShort(rec.dateKey)}
                            </td>
                            <td className="py-2.5 px-3 font-bold text-white whitespace-nowrap">
                              {rec.studentName}
                            </td>
                            <td className="py-2.5 px-3 text-slate-300 whitespace-nowrap">
                              {FORMATIVE_SOURCE_LABELS[rec.source]}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold text-slate-200 whitespace-nowrap">
                              {rec.totalQuestions > 0
                                ? `${rec.correctCount}/${rec.totalQuestions} (${rec.scorePercent}%)`
                                : `${rec.scorePercent}%`}
                            </td>
                            <td className="py-2.5 px-3 whitespace-nowrap">
                              <span
                                className={`font-bold ${
                                  rec.isTuntas ? 'text-emerald-400' : 'text-amber-400'
                                }`}
                              >
                                {KKTP_LEVEL_META[rec.kktpLevel].label}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 text-slate-300 max-w-[180px]">
                              {rec.weakIndicators.length > 0 ? rec.weakIndicators.join(' · ') : '—'}
                            </td>
                            <td className="py-2.5 px-3 text-slate-300 max-w-[260px] leading-snug">
                              {rec.recommendedAction}
                            </td>
                            <td className="py-2.5 px-3 text-right">
                              <button
                                type="button"
                                onClick={() => onDeleteFormativeRecord(rec.id)}
                                title="Hapus catatan formatif ini"
                                className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-slate-800 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ===================================================================== */}
          {/* TAB 2: PENILAIAN SUMATIF & NILAI RAPOR (SLM, PROYEK, PORTOFOLIO, SAS) */}
          {/* ===================================================================== */}
          {activeTab === 'sumatif' && (
            <div className="space-y-5">
              {/* Summative Principle Notice */}
              <div className="rounded-xl bg-sky-950/40 border border-sky-800/70 p-3.5 text-xs text-sky-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <span className="font-bold text-sky-300">Prinsip Asesmen Sumatif &amp; Nilai Rapor: </span>
                  Kumpulan nilai <strong>Ulangan Akhir Bab (Sumatif Lingkup Materi)</strong>, <strong>Proyek Besar</strong>, <strong>Portofolio</strong>, <strong>Unjuk Kerja</strong>, dan <strong>SAS/SAT</strong> diolah otomatis menjadi <strong>Nilai Akhir Rapor</strong> dan draf <strong>Deskripsi Capaian e-Rapor</strong> — sepenuhnya terpisah dari catatan Formatif.
                </div>
                {onOpenSummativeQrManager && (
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onOpenSummativeQrManager('exams')}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-extrabold cursor-pointer transition-colors"
                    >
                      <QrCode className="w-3.5 h-3.5" />
                      <span>Ujian QR (SLM / SAS)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenSummativeQrManager('tasks')}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold cursor-pointer transition-colors"
                    >
                      <ClipboardCheck className="w-3.5 h-3.5" />
                      <span>Tugas Rubrik 1-Klik</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Weight Config Drawer */}
              {showWeightEditor && (
                <div className="rounded-xl bg-slate-900 border border-amber-700/60 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-white">
                      Pengaturan Bobot Nilai Akhir Rapor & Ambang KKTP
                    </h3>
                    <span className="text-xs font-mono tabular-nums text-amber-300">
                      Total Bobot: {draftWeights.slmWeight + draftWeights.nonTestWeight + draftWeights.sasWeight}% (wajib 100%)
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                        Bobot Ulangan Akhir Bab (SLM %)
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={draftWeights.slmWeight}
                        onChange={(e) =>
                          setDraftWeights((w) => ({ ...w, slmWeight: Number(e.target.value) || 0 }))
                        }
                        className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-sm font-mono tabular-nums text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                        Bobot Proyek/Portofolio/Unjuk Kerja (%)
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={draftWeights.nonTestWeight}
                        onChange={(e) =>
                          setDraftWeights((w) => ({
                            ...w,
                            nonTestWeight: Number(e.target.value) || 0,
                          }))
                        }
                        className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-sm font-mono tabular-nums text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                        Bobot SAS / SAT (%)
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={draftWeights.sasWeight}
                        onChange={(e) =>
                          setDraftWeights((w) => ({ ...w, sasWeight: Number(e.target.value) || 0 }))
                        }
                        className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-sm font-mono tabular-nums text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                        Batas Tuntas KKTP (0–100)
                      </label>
                      <input
                        type="number"
                        min={50}
                        max={95}
                        value={draftWeights.kktpThreshold}
                        onChange={(e) =>
                          setDraftWeights((w) => ({
                            ...w,
                            kktpThreshold: Number(e.target.value) || 75,
                          }))
                        }
                        className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-sm font-mono tabular-nums text-white"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowWeightEditor(false)}
                      className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 text-xs font-semibold cursor-pointer"
                    >
                      Batal
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveWeights}
                      className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>Simpan Bobot Rapor</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Summative Class KPIs */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="rounded-xl bg-slate-900 border border-slate-800 p-4">
                  <div className="text-xs text-slate-400">Siswa Sudah Punya Nilai Rapor</div>
                  <div className="text-2xl font-black font-mono tabular-nums text-white mt-1">
                    {summativeKpis.graded}
                    <span className="text-sm font-semibold text-slate-500">
                      {' '}/ {summativeKpis.totalStudents}
                    </span>
                  </div>
                </div>
                <div className="rounded-xl bg-slate-900 border border-slate-800 p-4">
                  <div className="text-xs text-slate-400">Rata-rata Nilai Rapor Kelas</div>
                  <div className="text-2xl font-black font-mono tabular-nums text-sky-400 mt-1">
                    {summativeKpis.avgRapor > 0 ? summativeKpis.avgRapor : '—'}
                  </div>
                </div>
                <div className="rounded-xl bg-slate-900 border border-slate-800 p-4">
                  <div className="text-xs text-slate-400">Tuntas KKTP (≥ {summativeWeights.kktpThreshold})</div>
                  <div className="text-2xl font-black font-mono tabular-nums text-emerald-400 mt-1">
                    {summativeKpis.tuntas}
                    <span className="text-sm font-semibold text-slate-500 ml-1">siswa</span>
                  </div>
                </div>
                <div className="rounded-xl bg-slate-900 border border-slate-800 p-4">
                  <div className="text-xs text-slate-400">Nilai Rapor Tertinggi</div>
                  <div className="text-2xl font-black font-mono tabular-nums text-amber-400 mt-1">
                    {summativeKpis.highest > 0 ? summativeKpis.highest : '—'}
                  </div>
                </div>
              </div>

              {/* High-Density Summative Spreadsheet Grid */}
              <div className="rounded-xl bg-slate-900 border border-slate-800 overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-white">
                    Leger Nilai Sumatif — Kelas {selectedRoster?.className ?? '-'} · Semester {selectedSemester === 1 ? '1 (Ganjil)' : '2 (Genap)'}
                  </h3>
                  <span className="text-xs text-slate-400">
                    Ketik nilai 0–100 langsung di kolom · Nilai Akhir Rapor & Deskripsi e-Rapor terhitung otomatis
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-950/80 text-slate-400 border-b border-slate-800">
                        <th className="py-2.5 px-2.5 font-semibold text-center w-10">No</th>
                        <th className="py-2.5 px-3 font-semibold min-w-[165px]">Nama Siswa</th>
                        {semesterChapters.map((chap) => (
                          <th
                            key={chap.id}
                            className="py-2.5 px-2 font-semibold text-center w-20"
                            title={`Ulangan Akhir Bab ${chap.chapterNumber}: ${chap.title}`}
                          >
                            Bab {chap.chapterNumber}
                          </th>
                        ))}
                        <th className="py-2.5 px-2 font-semibold text-center w-20" title="Nilai Proyek Besar (Tahap 6)">
                          Proyek
                        </th>
                        <th className="py-2.5 px-2 font-semibold text-center w-20" title="Nilai Portofolio">
                          Portofolio
                        </th>
                        <th className="py-2.5 px-2 font-semibold text-center w-20" title="Nilai Unjuk Kerja / Presentasi">
                          Unjuk Kerja
                        </th>
                        <th className="py-2.5 px-2 font-semibold text-center w-20" title="Sumatif Akhir Semester (SAS / SAT)">
                          SAS/SAT
                        </th>
                        <th className="py-2.5 px-3 font-semibold text-right w-24 text-sky-300">
                          Nilai Rapor
                        </th>
                        <th className="py-2.5 px-3 font-semibold min-w-[210px]">
                          Deskripsi e-Rapor
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/80">
                      {(selectedRoster?.students ?? []).map((st) => {
                        const recId = makeSummativeRecordId(
                          selectedRoster?.id ?? '',
                          selectedSemester,
                          st.id
                        );
                        const rec = summativeMap[recId];
                        const summary = computeSummativeRaporSummary(
                          rec,
                          semesterChapters,
                          summativeWeights
                        );
                        const effectiveDesc =
                          rec?.customDescription?.trim() || summary.autoDescription;
                        const isEditingDesc = editingDescStudentId === st.id;

                        return (
                          <tr key={st.id} className="hover:bg-slate-800/35">
                            <td className="py-2 px-2.5 text-center font-mono tabular-nums text-slate-400">
                              {st.number}
                            </td>
                            <td className="py-2 px-3 font-semibold text-white whitespace-nowrap">
                              {st.name}
                            </td>

                            {semesterChapters.map((chap) => (
                              <td key={chap.id} className="py-1.5 px-1.5 text-center">
                                <input
                                  type="number"
                                  min={0}
                                  max={100}
                                  value={rec?.chapterScores?.[chap.id] ?? ''}
                                  onChange={(e) =>
                                    handleUpdateSummativeScore(
                                      st.id,
                                      st.name,
                                      'chapter',
                                      e.target.value,
                                      chap.id
                                    )
                                  }
                                  placeholder="—"
                                  className="w-16 px-1.5 py-1 rounded-md bg-slate-950 border border-slate-700 focus:border-sky-500 text-center font-mono tabular-nums text-xs text-white focus:outline-none"
                                />
                              </td>
                            ))}

                            {(
                              [
                                ['projectScore', rec?.projectScore],
                                ['portfolioScore', rec?.portfolioScore],
                                ['performanceScore', rec?.performanceScore],
                                ['sasScore', rec?.sasScore],
                              ] as const
                            ).map(([fieldKey, val]) => (
                              <td key={fieldKey} className="py-1.5 px-1.5 text-center">
                                <input
                                  type="number"
                                  min={0}
                                  max={100}
                                  value={val ?? ''}
                                  onChange={(e) =>
                                    handleUpdateSummativeScore(
                                      st.id,
                                      st.name,
                                      fieldKey,
                                      e.target.value
                                    )
                                  }
                                  placeholder="—"
                                  className="w-16 px-1.5 py-1 rounded-md bg-slate-950 border border-slate-700 focus:border-sky-500 text-center font-mono tabular-nums text-xs text-white focus:outline-none"
                                />
                              </td>
                            ))}

                            <td className="py-2 px-3 text-right whitespace-nowrap">
                              {summary.finalScore !== null ? (
                                <div>
                                  <span
                                    className={`text-sm font-black font-mono tabular-nums ${
                                      summary.isTuntas ? 'text-emerald-400' : 'text-amber-400'
                                    }`}
                                  >
                                    {summary.finalScore}
                                  </span>
                                  <span className="ml-1.5 text-[11px] font-bold text-slate-400">
                                    ({summary.predicateCode})
                                  </span>
                                </div>
                              ) : (
                                <span className="text-slate-600 font-mono">—</span>
                              )}
                            </td>

                            <td className="py-2 px-3">
                              {isEditingDesc ? (
                                <div className="space-y-1.5">
                                  <textarea
                                    rows={3}
                                    value={draftDescription}
                                    onChange={(e) => setDraftDescription(e.target.value)}
                                    className="w-full p-2 rounded-lg bg-slate-950 border border-sky-500 text-[11px] text-white leading-snug"
                                  />
                                  <div className="flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => handleSaveCustomDescription(st.id, st.name)}
                                      className="px-2.5 py-1 rounded bg-sky-600 text-white text-[11px] font-bold cursor-pointer"
                                    >
                                      Simpan
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setEditingDescStudentId(null)}
                                      className="px-2 py-1 rounded bg-slate-800 text-slate-300 text-[11px] cursor-pointer"
                                    >
                                      Batal
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <div className="flex items-start justify-between gap-2">
                                  <p className="text-[11px] text-slate-300 line-clamp-2 leading-snug">
                                    {effectiveDesc}
                                  </p>
                                  <div className="flex items-center gap-1 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() => void handleCopyDescription(st.id, effectiveDesc)}
                                      title="Salin deskripsi untuk e-Rapor"
                                      className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                                    >
                                      {copiedStudentId === st.id ? (
                                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                                      ) : (
                                        <Copy className="w-3.5 h-3.5" />
                                      )}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditingDescStudentId(st.id);
                                        setDraftDescription(effectiveDesc);
                                      }}
                                      title="Ubah deskripsi manual"
                                      className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-[10px] font-semibold text-sky-300 cursor-pointer"
                                    >
                                      Edit
                                    </button>
                                  </div>
                                </div>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
