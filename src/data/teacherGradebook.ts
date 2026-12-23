import type { ChapterData, GradeLevel, SemesterNumber } from './curriculum';
import type { StudentEntry } from './classroomData';

// ==================== FORMATIVE ASSESSMENT (NON-RAPOR DIAGNOSTIC) ====================

export type FormativeSourceType =
  | 'game_tarik_tambang'
  | 'game_panjat_pinang'
  | 'game_makan_kerupuk'
  | 'game_balap_karung'
  | 'game_gebuk_bantal'
  | 'game_dayung_perahu'
  | 'game_balap_egrang'
  | 'game_kelereng_sendok'
  | 'game_paku_botol'
  | 'game_balap_bakiak'
  | 'kuis_singkat'
  | 'tanya_jawab'
  | 'diskusi_kelompok'
  | 'refleksi'
  | 'observasi';

export type KktpMasteryLevel = 'perlu_bimbingan' | 'cukup' | 'baik' | 'sangat_baik';

export interface FormativeAssessmentRecord {
  id: string;
  dateKey: string; // YYYY-MM-DD (WITA)
  classId: string;
  className: string;
  grade: GradeLevel;
  chapterId: string;
  chapterNumber: number;
  chapterTitle: string;
  element: string;
  studentId: string;
  studentName: string;
  source: FormativeSourceType;
  kktpLevel: KktpMasteryLevel;
  isTuntas: boolean;
  correctCount: number;
  totalQuestions: number;
  scorePercent: number; // Diagnostic % (0-100), strictly NOT mixed into Rapor
  weakIndicators: string[];
  strongIndicators: string[];
  observationNotes: string;
  recommendedAction: string;
  recordedBy: 'otomatis_game' | 'guru' | 'joe' | 'jora';
  createdAt: string; // ISO string
}

export const FORMATIVE_PASS_THRESHOLD = 60; // Minimal 6 benar dari 10 soal (60%) = Tuntas

export const FORMATIVE_SOURCE_LABELS: Record<FormativeSourceType, string> = {
  game_tarik_tambang: 'Game Tarik Tambang 3D JOE vs JORA',
  game_panjat_pinang: 'Game Panjat Pinang 3D JOE vs JORA',
  game_makan_kerupuk: 'Game Makan Kerupuk 3D JOE vs JORA',
  game_balap_karung: 'Game Balap Karung 3D JOE vs JORA',
  game_gebuk_bantal: 'Game Gebuk Bantal 3D JOE vs JORA',
  game_dayung_perahu: 'Game Dayung Perahu Teluk Buol 3D JOE vs JORA',
  game_balap_egrang: 'Game Balap Egrang Bambu 3D JOE vs JORA',
  game_kelereng_sendok: 'Game Lomba Kelereng Sendok 3D JOE vs JORA',
  game_paku_botol: 'Game Masukkan Paku ke Botol 3D JOE vs JORA',
  game_balap_bakiak: 'Game Balap Bakiak Nusantara 3D JOE vs JORA',
  kuis_singkat: 'Kuis Singkat',
  tanya_jawab: 'Tanya Jawab Lisan',
  diskusi_kelompok: 'Diskusi Kelompok',
  refleksi: 'Lembar Refleksi',
  observasi: 'Catatan Observasi Guru',
};

export const KKTP_LEVEL_META: Record<
  KktpMasteryLevel,
  { label: string; shortLabel: string; isTuntas: boolean; defaultPercent: number }
> = {
  perlu_bimbingan: {
    label: 'Perlu Bimbingan (< 6/10)',
    shortLabel: 'Perlu Bimbingan',
    isTuntas: false,
    defaultPercent: 50,
  },
  cukup: {
    label: 'Cukup / Tuntas (6–7/10)',
    shortLabel: 'Cukup (Tuntas)',
    isTuntas: true,
    defaultPercent: 65,
  },
  baik: {
    label: 'Baik / Tuntas (8/10)',
    shortLabel: 'Baik (Tuntas)',
    isTuntas: true,
    defaultPercent: 80,
  },
  sangat_baik: {
    label: 'Sangat Baik / Tuntas (9–10/10)',
    shortLabel: 'Sangat Baik',
    isTuntas: true,
    defaultPercent: 95,
  },
};

export function deriveKktpLevelFromPercent(
  percent: number,
  kktpThreshold = FORMATIVE_PASS_THRESHOLD
): { level: KktpMasteryLevel; isTuntas: boolean } {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  if (clamped >= 90) return { level: 'sangat_baik', isTuntas: true };
  if (clamped >= 75) return { level: 'baik', isTuntas: true };
  if (clamped >= kktpThreshold) return { level: 'cukup', isTuntas: true };
  return { level: 'perlu_bimbingan', isTuntas: false };
}

export function buildAutoFormativeRecommendation(params: {
  studentName: string;
  isTuntas: boolean;
  kktpLevel: KktpMasteryLevel;
  weakIndicators: string[];
  chapterTitle: string;
}): string {
  const { studentName, isTuntas, kktpLevel, weakIndicators, chapterTitle } = params;
  const topWeak = weakIndicators.slice(0, 2).join(' dan ');

  if (!isTuntas) {
    return topWeak
      ? `Berikan pendampingan terfokus kepada ${studentName} pada pertemuan berikutnya terkait indikator ${topWeak} (${chapterTitle}) melalui contoh konkret dan latihan terbimbing.`
      : `Berikan pendampingan remedial kepada ${studentName} dengan mengulang konsep inti "${chapterTitle}" secara bertahap sebelum lanjut ke lingkup materi berikutnya.`;
  }

  if (kktpLevel === 'sangat_baik') {
    return `${studentName} sudah sangat menguasai "${chapterTitle}". Libatkan sebagai tutor sebaya atau berikan tantangan studi kasus pengayaan pada pertemuan berikutnya.`;
  }

  if (topWeak) {
    return `${studentName} sudah tuntas KKTP, namun tetap perlu penguatan singkat pada aspek ${topWeak} saat apersepsi pertemuan berikutnya.`;
  }

  return `${studentName} sudah mencapai ketuntasan pada "${chapterTitle}". Pertahankan keaktifan melalui diskusi kelompok dan tugas proyek bab ini.`;
}

// ==================== SUMMATIVE ASSESSMENT (RAPOR & E-RAPOR) ====================

export interface SummativeAssessmentRecord {
  id: string; // `${classId}__sem${semester}__${studentId}`
  classId: string;
  className: string;
  grade: GradeLevel;
  semester: SemesterNumber;
  academicYear: string;
  studentId: string;
  studentName: string;
  /** Map of chapterId (e.g. 'k7-bab1') -> Ulangan Akhir Bab / Lingkup Materi score (0-100) */
  chapterScores: Record<string, number | null>;
  /** Proyek Besar (0-100) */
  projectScore: number | null;
  /** Portofolio (0-100) */
  portfolioScore: number | null;
  /** Unjuk Kerja / Presentasi (0-100) */
  performanceScore: number | null;
  /** Sumatif Akhir Semester / SAS / SAT (0-100) */
  sasScore: number | null;
  /** Optional custom teacher override for e-Rapor description */
  customDescription: string;
  updatedAt: string; // ISO string
}

export interface SummativeWeightConfig {
  slmWeight: number; // % Rata-rata Sumatif Lingkup Materi (Ulangan Akhir Bab)
  nonTestWeight: number; // % Rata-rata Proyek Besar, Portofolio, Unjuk Kerja
  sasWeight: number; // % Sumatif Akhir Semester (SAS / SAT)
  kktpThreshold: number; // Default 75
}

export const DEFAULT_SUMMATIVE_WEIGHTS: SummativeWeightConfig = {
  slmWeight: 50,
  nonTestWeight: 25,
  sasWeight: 25,
  kktpThreshold: 75,
};

export interface SummativeRaporResult {
  slmAvg: number | null;
  nonTestAvg: number | null;
  sasScore: number | null;
  finalScore: number | null;
  predicateCode: 'A' | 'B' | 'C' | 'D' | '-';
  predicateLabel: string;
  isTuntas: boolean;
  autoDescription: string;
  filledComponents: number;
}

export function makeSummativeRecordId(
  classId: string,
  semester: SemesterNumber,
  studentId: string
): string {
  return `${classId}__sem${semester}__${studentId}`;
}

export function clampScoreOrNull(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const num = Number(value);
  if (!Number.isFinite(num)) return null;
  return Math.max(0, Math.min(100, Math.round(num)));
}

export function computeSummativeRaporSummary(
  record: SummativeAssessmentRecord | null | undefined,
  semesterChapters: ChapterData[],
  weights: SummativeWeightConfig = DEFAULT_SUMMATIVE_WEIGHTS
): SummativeRaporResult {
  if (!record) {
    return {
      slmAvg: null,
      nonTestAvg: null,
      sasScore: null,
      finalScore: null,
      predicateCode: '-',
      predicateLabel: 'Belum Dinilai',
      isTuntas: false,
      autoDescription: 'Belum ada nilai sumatif yang dimasukkan untuk siswa ini.',
      filledComponents: 0,
    };
  }

  const chapterPairs: { chapter: ChapterData; score: number }[] = [];
  semesterChapters.forEach((chap) => {
    const sc = clampScoreOrNull(record.chapterScores?.[chap.id]);
    if (sc !== null) {
      chapterPairs.push({ chapter: chap, score: sc });
    }
  });

  const slmAvg =
    chapterPairs.length > 0
      ? Math.round(
          (chapterPairs.reduce((acc, item) => acc + item.score, 0) / chapterPairs.length) * 10
        ) / 10
      : null;

  const nonTestItems: { label: string; score: number }[] = [];
  const proj = clampScoreOrNull(record.projectScore);
  const port = clampScoreOrNull(record.portfolioScore);
  const perf = clampScoreOrNull(record.performanceScore);
  if (proj !== null) nonTestItems.push({ label: 'Proyek Besar', score: proj });
  if (port !== null) nonTestItems.push({ label: 'Portofolio', score: port });
  if (perf !== null) nonTestItems.push({ label: 'Unjuk Kerja', score: perf });

  const nonTestAvg =
    nonTestItems.length > 0
      ? Math.round(
          (nonTestItems.reduce((acc, item) => acc + item.score, 0) / nonTestItems.length) * 10
        ) / 10
      : null;

  const sasScore = clampScoreOrNull(record.sasScore);

  const weightedParts: { score: number; weight: number }[] = [];
  if (slmAvg !== null && weights.slmWeight > 0) {
    weightedParts.push({ score: slmAvg, weight: weights.slmWeight });
  }
  if (nonTestAvg !== null && weights.nonTestWeight > 0) {
    weightedParts.push({ score: nonTestAvg, weight: weights.nonTestWeight });
  }
  if (sasScore !== null && weights.sasWeight > 0) {
    weightedParts.push({ score: sasScore, weight: weights.sasWeight });
  }

  const totalWeightUsed = weightedParts.reduce((sum, p) => sum + p.weight, 0);
  const finalScore =
    totalWeightUsed > 0
      ? Math.round(
          weightedParts.reduce((sum, p) => sum + p.score * p.weight, 0) / totalWeightUsed
        )
      : null;

  let predicateCode: 'A' | 'B' | 'C' | 'D' | '-' = '-';
  let predicateLabel = 'Belum Dinilai';
  if (finalScore !== null) {
    if (finalScore >= 90) {
      predicateCode = 'A';
      predicateLabel = 'Sangat Baik';
    } else if (finalScore >= 80) {
      predicateCode = 'B';
      predicateLabel = 'Baik';
    } else if (finalScore >= weights.kktpThreshold) {
      predicateCode = 'C';
      predicateLabel = 'Cukup';
    } else {
      predicateCode = 'D';
      predicateLabel = 'Perlu Bimbingan';
    }
  }

  // Build Kurikulum Merdeka e-Rapor description (strength + growth area)
  let autoDescription = 'Belum ada nilai sumatif yang dimasukkan untuk menyusun deskripsi rapor.';
  if (finalScore !== null) {
    const sortedChapters = [...chapterPairs].sort((a, b) => b.score - a.score);
    const bestChap = sortedChapters[0];
    const lowestChap = sortedChapters[sortedChapters.length - 1];

    const bestNonTest = [...nonTestItems].sort((a, b) => b.score - a.score)[0];

    const strengthClause = bestChap
      ? `Menunjukkan penguasaan yang ${
          bestChap.score >= 90 ? 'sangat baik' : bestChap.score >= 80 ? 'baik' : 'cukup baik'
        } dalam memahami dan menerapkan materi ${bestChap.chapter.title}${
          bestNonTest && bestNonTest.score >= 80
            ? ` serta konsisten pada penilaian ${bestNonTest.label.toLowerCase()}`
            : ''
        }.`
      : bestNonTest
      ? `Menunjukkan capaian ${
          bestNonTest.score >= 85 ? 'sangat baik' : 'baik'
        } pada penilaian ${bestNonTest.label.toLowerCase()} Pendidikan Pancasila.`
      : `Menunjukkan penguasaan materi Pendidikan Pancasila pada kategori ${predicateLabel.toLowerCase()}.`;

    let growthClause = '';
    if (lowestChap && bestChap && lowestChap.chapter.id !== bestChap.chapter.id) {
      growthClause =
        lowestChap.score < weights.kktpThreshold
          ? ` Perlu bimbingan lebih lanjut dalam memahami dan menerapkan materi ${lowestChap.chapter.title}.`
          : ` Dapat terus ditingkatkan ketelitian dan penalaran kritisnya pada materi ${lowestChap.chapter.title}.`;
    } else if (sasScore !== null && sasScore < weights.kktpThreshold) {
      growthClause =
        ' Perlu penguatan kembali pada pemahaman konsep menyeluruh saat menghadapi evaluasi akhir semester.';
    } else {
      growthClause =
        ' Diharapkan terus mempertahankan sikap gotong royong dan bernalar kritis sesuai Profil Pelajar Pancasila.';
    }

    autoDescription = `${strengthClause}${growthClause}`;
  }

  const filledComponents =
    chapterPairs.length + nonTestItems.length + (sasScore !== null ? 1 : 0);

  return {
    slmAvg,
    nonTestAvg,
    sasScore,
    finalScore,
    predicateCode,
    predicateLabel,
    isTuntas: finalScore !== null && finalScore >= weights.kktpThreshold,
    autoDescription,
    filledComponents,
  };
}

// ==================== FORMATIVE CLASS ANALYTICS & NEXT-MEETING PLAN ====================

export interface FormativeIndicatorStat {
  indicator: string;
  missedCount: number;
  masteredCount: number;
  masteryPercent: number;
  needsRepair: boolean;
}

export interface FormativeClassAnalytics {
  totalStudentsInClass: number;
  assessedStudentCount: number;
  tuntasCount: number;
  belumTuntasCount: number;
  tuntasPercent: number;
  remedialStudents: { studentId: string; studentName: string; scorePercent: number; weakIndicators: string[] }[];
  enrichmentStudents: { studentId: string; studentName: string; scorePercent: number }[];
  indicatorStats: FormativeIndicatorStat[];
  nextMeetingSuggestions: string[];
}

export function computeFormativeClassAnalytics(
  records: FormativeAssessmentRecord[],
  students: StudentEntry[],
  chapterTitle: string
): FormativeClassAnalytics {
  // Latest record per student for clean per-student mastery tally
  const latestByStudent = new Map<string, FormativeAssessmentRecord>();
  const sorted = [...records].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  for (const rec of sorted) {
    if (!latestByStudent.has(rec.studentId)) {
      latestByStudent.set(rec.studentId, rec);
    }
  }

  const latestList = Array.from(latestByStudent.values());
  const assessedStudentCount = latestList.length;
  const tuntasList = latestList.filter((r) => r.isTuntas);
  const belumTuntasList = latestList.filter((r) => !r.isTuntas);

  const remedialStudents = belumTuntasList
    .map((r) => ({
      studentId: r.studentId,
      studentName: r.studentName,
      scorePercent: r.scorePercent,
      weakIndicators: r.weakIndicators,
    }))
    .sort((a, b) => a.scorePercent - b.scorePercent);

  const enrichmentStudents = latestList
    .filter((r) => r.kktpLevel === 'sangat_baik')
    .map((r) => ({
      studentId: r.studentId,
      studentName: r.studentName,
      scorePercent: r.scorePercent,
    }))
    .sort((a, b) => b.scorePercent - a.scorePercent);

  // Aggregate weak vs strong indicators across all filtered formative records
  const indicatorMap = new Map<string, { missed: number; mastered: number }>();
  for (const rec of latestList) {
    for (const w of rec.weakIndicators) {
      const key = w.trim();
      if (!key) continue;
      const cur = indicatorMap.get(key) ?? { missed: 0, mastered: 0 };
      cur.missed += 1;
      indicatorMap.set(key, cur);
    }
    for (const s of rec.strongIndicators) {
      const key = s.trim();
      if (!key) continue;
      const cur = indicatorMap.get(key) ?? { missed: 0, mastered: 0 };
      cur.mastered += 1;
      indicatorMap.set(key, cur);
    }
  }

  const indicatorStats: FormativeIndicatorStat[] = Array.from(indicatorMap.entries())
    .map(([indicator, stat]) => {
      const total = stat.missed + stat.mastered;
      const masteryPercent = total > 0 ? Math.round((stat.mastered / total) * 100) : 100;
      return {
        indicator,
        missedCount: stat.missed,
        masteredCount: stat.mastered,
        masteryPercent,
        needsRepair: masteryPercent < FORMATIVE_PASS_THRESHOLD,
      };
    })
    .sort((a, b) => a.masteryPercent - b.masteryPercent || b.missedCount - a.missedCount);

  const tuntasPercent =
    assessedStudentCount > 0 ? Math.round((tuntasList.length / assessedStudentCount) * 100) : 0;

  const nextMeetingSuggestions: string[] = [];
  if (assessedStudentCount === 0) {
    nextMeetingSuggestions.push(
      `Jalankan Game Evaluasi Formatif Tarik Tambang JOE vs JORA di Tahap 5 atau catat observasi/kuis singkat agar peta ketuntasan "${chapterTitle}" otomatis terbentuk.`
    );
  } else {
    const weakest = indicatorStats.filter((i) => i.needsRepair).slice(0, 2);
    if (weakest.length > 0) {
      nextMeetingSuggestions.push(
        `Ulangi penjelasan singkat (10 menit apersepsi) khusus pada bagian materi "${weakest
          .map((w) => w.indicator)
          .join('" dan "')}" dengan studi kasus nyata yang lebih dekat dengan kehidupan siswa.`
      );
    }
    if (remedialStudents.length > 0) {
      const names = remedialStudents
        .slice(0, 5)
        .map((s) => s.studentName)
        .join(', ');
      const extra =
        remedialStudents.length > 5 ? ` (+${remedialStudents.length - 5} siswa lainnya)` : '';
      nextMeetingSuggestions.push(
        `Berikan pendampingan kelompok kecil untuk ${remedialStudents.length} siswa belum tuntas (${names}${extra}) sebelum memasuki Sumatif Lingkup Materi.`
      );
    }
    if (enrichmentStudents.length > 0 && remedialStudents.length > 0) {
      const tutors = enrichmentStudents
        .slice(0, 3)
        .map((s) => s.studentName)
        .join(', ');
      nextMeetingSuggestions.push(
        `Terapkan strategi tutor sebaya: pasangkan ${tutors} (Sangat Baik) mendampingi teman yang masih perlu bimbingan saat diskusi kelompok.`
      );
    }
    if (tuntasPercent >= 85 && remedialStudents.length === 0) {
      nextMeetingSuggestions.push(
        `Ketuntasan kelas sangat tinggi (${tuntasPercent}%). Kelas siap melanjutkan ke Tahap 6 (Tugas Proyek) atau melaksanakan Asesmen Sumatif Akhir Bab.`
      );
    }
  }

  return {
    totalStudentsInClass: students.length,
    assessedStudentCount,
    tuntasCount: tuntasList.length,
    belumTuntasCount: belumTuntasList.length,
    tuntasPercent,
    remedialStudents,
    enrichmentStudents,
    indicatorStats,
    nextMeetingSuggestions,
  };
}

// ==================== LOCAL STORAGE PERSISTENCE ====================

const FORMATIVE_STORAGE_KEY = 'pak_guru_asari_formative_records_v1';
const SUMMATIVE_STORAGE_KEY = 'pak_guru_asari_summative_records_v1';
const WEIGHTS_STORAGE_KEY = 'pak_guru_asari_summative_weights_v1';

export function loadFormativeRecords(): FormativeAssessmentRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(FORMATIVE_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as FormativeAssessmentRecord[]) : [];
  } catch {
    return [];
  }
}

export function saveFormativeRecords(records: FormativeAssessmentRecord[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(FORMATIVE_STORAGE_KEY, JSON.stringify(records.slice(0, 600)));
  } catch {
    // ignore quota errors
  }
}

export function loadSummativeRecords(): Record<string, SummativeAssessmentRecord> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(SUMMATIVE_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object'
      ? (parsed as Record<string, SummativeAssessmentRecord>)
      : {};
  } catch {
    return {};
  }
}

export function saveSummativeRecords(records: Record<string, SummativeAssessmentRecord>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SUMMATIVE_STORAGE_KEY, JSON.stringify(records));
  } catch {
    // ignore quota errors
  }
}

export function loadSummativeWeights(): SummativeWeightConfig {
  if (typeof window === 'undefined') return DEFAULT_SUMMATIVE_WEIGHTS;
  try {
    const raw = window.localStorage.getItem(WEIGHTS_STORAGE_KEY);
    if (!raw) return DEFAULT_SUMMATIVE_WEIGHTS;
    const parsed = JSON.parse(raw) as Partial<SummativeWeightConfig>;
    return {
      slmWeight: Math.max(0, Math.min(100, Math.round(Number(parsed.slmWeight ?? 50)))),
      nonTestWeight: Math.max(0, Math.min(100, Math.round(Number(parsed.nonTestWeight ?? 25)))),
      sasWeight: Math.max(0, Math.min(100, Math.round(Number(parsed.sasWeight ?? 25)))),
      kktpThreshold: Math.max(50, Math.min(95, Math.round(Number(parsed.kktpThreshold ?? 75)))),
    };
  } catch {
    return DEFAULT_SUMMATIVE_WEIGHTS;
  }
}

export function saveSummativeWeights(weights: SummativeWeightConfig): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(WEIGHTS_STORAGE_KEY, JSON.stringify(weights));
  } catch {
    // ignore quota errors
  }
}

// ==================== CSV EXPORT HELPERS ====================

function escapeCsvCell(val: string | number | null | undefined): string {
  const s = val === null || val === undefined ? '' : String(val);
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function downloadCsvFile(filename: string, headers: string[], rows: (string | number | null)[][]): void {
  const bom = '\uFEFF';
  const csvBody = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((r) => r.map(escapeCsvCell).join(',')),
  ].join('\r\n');
  const blob = new Blob([bom + csvBody], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
