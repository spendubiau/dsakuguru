import {
  normalizeClassName,
  type ClassRoster,
  type StudentEntry,
} from '../data/classroomData';

export const MAX_STUDENTS_PER_CLASS = 60;

export type StudentImportMode = 'merge' | 'replace';

export interface StudentImportClassSummary {
  classId: string;
  className: string;
  grade: 7 | 8 | 9;
  isNewClass: boolean;
  beforeCount: number;
  afterCount: number;
  addedCount: number;
  skippedDuplicates: number;
  sampleNames: string[];
}

export interface StudentImportPreview {
  totalRowsParsed: number;
  addedCount: number;
  skippedDuplicates: number;
  skippedLimitCount: number;
  affectedClasses: StudentImportClassSummary[];
  nextRosters: ClassRoster[];
  warnings: string[];
}

function escapeCsvField(value: string | number): string {
  const str = String(value ?? '');
  if (/[",\n\r;]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function triggerCsvDownload(fileName: string, lines: string[]): void {
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Exports students from all classes or a single selected class as an Excel-compatible UTF-8 CSV.
 */
export function exportStudentsCsv(
  rosters: ClassRoster[],
  filterClassId: string | 'ALL' = 'ALL',
  dateSuffix?: string
): { fileName: string; studentCount: number; classCount: number } {
  const targetRosters =
    filterClassId === 'ALL'
      ? rosters
      : rosters.filter((r) => r.id === filterClassId);

  const header = ['Kelas', 'Tingkat', 'No Absen', 'Nama Siswa'];
  const rows: string[] = [header.map(escapeCsvField).join(',')];

  let studentCount = 0;
  for (const roster of targetRosters) {
    for (const student of roster.students) {
      studentCount += 1;
      rows.push(
        [roster.className, roster.grade, student.number, student.name]
          .map(escapeCsvField)
          .join(',')
      );
    }
  }

  const slug =
    filterClassId === 'ALL'
      ? 'semua-kelas'
      : `kelas-${normalizeClassName(targetRosters[0]?.className || 'data').toLowerCase()}`;
  const datePart = dateSuffix ? `-${dateSuffix}` : '';
  const fileName = `data-siswa-${slug}${datePart}.csv`;

  triggerCsvDownload(fileName, rows);
  return {
    fileName,
    studentCount,
    classCount: targetRosters.length,
  };
}

/**
 * Downloads a clean sample CSV template that opens directly in Excel / Google Sheets.
 */
export function downloadStudentCsvTemplate(): string {
  const fileName = 'template-impor-siswa-joe-jora.csv';
  const lines = [
    ['Kelas', 'Tingkat', 'No Absen', 'Nama Siswa'].map(escapeCsvField).join(','),
    ['7A', 7, 1, 'Ahmad Fauzan'].map(escapeCsvField).join(','),
    ['7A', 7, 2, 'Aisyah Putri Ramadhani'].map(escapeCsvField).join(','),
    ['7B', 7, 1, 'Bunga Rahmawati'].map(escapeCsvField).join(','),
    ['8A', 8, 1, 'Dimas Pratama'].map(escapeCsvField).join(','),
    ['9A', 9, 1, 'Siti Nurhaliza'].map(escapeCsvField).join(','),
  ];
  triggerCsvDownload(fileName, lines);
  return fileName;
}

/**
 * Parses a single delimited line respecting RFC 4180 double quotes.
 */
function parseDelimitedLine(line: string, delimiter: string): string[] {
  const cells: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          current += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      cells.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  cells.push(current.trim());
  return cells;
}

function detectDelimiter(lines: string[]): string | null {
  const sample = lines.slice(0, 10);
  const candidates: ('\t' | ';' | ',')[] = ['\t', ';', ','];
  let best: string | null = null;
  let bestScore = 0;

  for (const delim of candidates) {
    let score = 0;
    for (const line of sample) {
      if (line.includes(delim)) {
        score += parseDelimitedLine(line, delim).length - 1;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      best = delim;
    }
  }
  return bestScore > 0 ? best : null;
}

function isHeaderRow(cells: string[]): boolean {
  const joined = cells.map((c) => c.toLowerCase().trim()).join(' ');
  const headerHits = [
    /\bnama\b/,
    /\bkelas\b/,
    /\btingkat\b/,
    /\babsen\b/,
    /\bstudent\b/,
    /\bclass\b/,
    /\bnisn?\b/,
    /\bnomor\b/,
  ].filter((re) => re.test(joined)).length;

  return headerHits >= 1 && cells.some((c) => /nama|student|kelas|class/i.test(c));
}

function inferGradeFromClassName(className: string, explicitGrade?: string): 7 | 8 | 9 {
  if (explicitGrade) {
    const g = explicitGrade.replace(/[^0-9]/g, '');
    if (g === '7') return 7;
    if (g === '8') return 8;
    if (g === '9') return 9;
  }
  const normalized = normalizeClassName(className);
  if (normalized.startsWith('7') || normalized.startsWith('VII') && !normalized.startsWith('VIII')) {
    return 7;
  }
  if (normalized.startsWith('8') || normalized.startsWith('VIII')) {
    return 8;
  }
  if (normalized.startsWith('9') || normalized.startsWith('IX')) {
    return 9;
  }
  return 7;
}

function looksLikeClassCode(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 20) return false;
  return /^(kelas\s*)?([789]|vii|viii|ix)\s*[-.]?\s*[a-z0-9]{1,4}$/i.test(trimmed);
}

function looksLikeNumberOnly(value: string): boolean {
  return /^\d{1,3}[.)]?$/.test(value.trim());
}

function looksLikeGenderCode(value: string): boolean {
  return /^(l|p|laki-laki|perempuan|lk|pr)$/i.test(value.trim());
}

function looksLikeNisn(value: string): boolean {
  return /^\d{4,}$/.test(value.replace(/[\s.-]/g, ''));
}

function cleanStudentName(raw: string): string {
  // Strip leading list numbers like "1. ", "02) ", "- ", "• "
  const cleaned = raw
    .replace(/^\s*(?:\d{1,3}\s*[.):\-]\s*|[-•*]\s+)/, '')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned.slice(0, 100);
}

function makeSafeClassId(className: string): string {
  const slug = normalizeClassName(className).toLowerCase().replace(/[^a-z0-9]/g, '');
  const safe = slug ? `kelas-${slug}` : `kelas-${Date.now().toString(36)}`;
  return safe.slice(0, 64);
}

function makeStudentId(classId: string, number: number, existingIds: Set<string>): string {
  const prefix = classId.replace(/^kelas-/, '') || 'cls';
  let candidate = `${prefix}-s${number}`;
  if (!existingIds.has(candidate)) {
    existingIds.add(candidate);
    return candidate;
  }
  let suffix = 1;
  while (existingIds.has(`${prefix}-s${number}-${suffix}`)) {
    suffix += 1;
  }
  candidate = `${prefix}-s${number}-${suffix}`;
  existingIds.add(candidate);
  return candidate;
}

export interface ParseStudentImportOptions {
  rawText: string;
  existingRosters: ClassRoster[];
  /** 'AUTO' uses the Kelas column in the file/text; otherwise targets a specific classId or new class name */
  targetClassId: string | 'AUTO';
  newClassName?: string;
  newClassGrade?: 7 | 8 | 9;
  mode: StudentImportMode;
}

interface ParsedStudentRow {
  className: string;
  grade?: 7 | 8 | 9;
  studentName: string;
}

/**
 * Parses CSV / TSV / semicolon Excel sheets OR plain WhatsApp/Excel copied name lists
 * into a validated preview and next ClassRoster[] array ready to persist.
 */
export function parseStudentImportInput(
  options: ParseStudentImportOptions
): StudentImportPreview {
  const {
    rawText,
    existingRosters,
    targetClassId,
    newClassName = '',
    newClassGrade = 7,
    mode,
  } = options;

  const strippedText = rawText.replace(/^\uFEFF/, '');
  const rawLines = strippedText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  if (rawLines.length === 0) {
    return {
      totalRowsParsed: 0,
      addedCount: 0,
      skippedDuplicates: 0,
      skippedLimitCount: 0,
      affectedClasses: [],
      nextRosters: existingRosters,
      warnings: [],
    };
  }

  const delimiter = detectDelimiter(rawLines);
  const warnings: string[] = [];

  // Determine default fallback class when input rows don't specify a class column
  let fallbackClassName = '';
  let fallbackGrade: 7 | 8 | 9 = newClassGrade;

  if (targetClassId === '__NEW__') {
    fallbackClassName = normalizeClassName(newClassName).slice(0, 30);
    fallbackGrade = inferGradeFromClassName(fallbackClassName, String(newClassGrade));
  } else if (targetClassId !== 'AUTO') {
    const found = existingRosters.find((r) => r.id === targetClassId);
    if (found) {
      fallbackClassName = found.className;
      fallbackGrade = found.grade;
    }
  } else if (existingRosters[0]) {
    fallbackClassName = existingRosters[0].className;
    fallbackGrade = existingRosters[0].grade;
  }

  // Detect column indices from header if present
  let classColIdx = -1;
  let gradeColIdx = -1;
  let nameColIdx = -1;
  let startLineIdx = 0;

  if (delimiter) {
    const firstCells = parseDelimitedLine(rawLines[0], delimiter);
    if (isHeaderRow(firstCells)) {
      startLineIdx = 1;
      firstCells.forEach((cell, idx) => {
        const lower = cell.toLowerCase().trim();
        if (classColIdx === -1 && /\b(kelas|rombel|class)\b/.test(lower)) {
          classColIdx = idx;
        } else if (gradeColIdx === -1 && /\b(tingkat|grade|jenjang)\b/.test(lower)) {
          gradeColIdx = idx;
        } else if (nameColIdx === -1 && /\b(nama|student|murid|siswa)\b/.test(lower)) {
          nameColIdx = idx;
        }
      });
    }
  }

  const parsedRows: ParsedStudentRow[] = [];

  for (let i = startLineIdx; i < rawLines.length; i++) {
    const line = rawLines[i];
    if (!delimiter) {
      const name = cleanStudentName(line);
      if (name && !/^nama(\s+siswa)?$/i.test(name)) {
        parsedRows.push({
          className: fallbackClassName,
          grade: fallbackGrade,
          studentName: name,
        });
      }
      continue;
    }

    const cells = parseDelimitedLine(line, delimiter);
    if (cells.every((c) => !c)) continue;

    let rowClass = '';
    let rowGrade: 7 | 8 | 9 | undefined;
    let rowName = '';

    // 1. Use header-mapped columns if detected
    if (nameColIdx !== -1) {
      rowName = cleanStudentName(cells[nameColIdx] || '');
      if (classColIdx !== -1 && cells[classColIdx]) {
        rowClass = normalizeClassName(cells[classColIdx]).slice(0, 30);
      }
      if (gradeColIdx !== -1 && cells[gradeColIdx]) {
        rowGrade = inferGradeFromClassName(rowClass || fallbackClassName, cells[gradeColIdx]);
      }
    } else if (cells.length === 1) {
      rowName = cleanStudentName(cells[0]);
    } else {
      // 2. Smart heuristic inference when there is no header row
      for (const cell of cells) {
        if (!cell) continue;
        if (!rowClass && looksLikeClassCode(cell)) {
          rowClass = normalizeClassName(cell).slice(0, 30);
          continue;
        }
        if (looksLikeNumberOnly(cell)) {
          const n = Number(cell.replace(/[^0-9]/g, ''));
          if ((n === 7 || n === 8 || n === 9) && rowClass && !rowGrade) {
            rowGrade = n;
          }
          continue;
        }
        if (looksLikeGenderCode(cell) || looksLikeNisn(cell)) {
          continue;
        }
        const cleaned = cleanStudentName(cell);
        if (cleaned.length > rowName.length) {
          rowName = cleaned;
        }
      }
    }

    if (!rowName) continue;

    // Respect explicit target class override unless user chose AUTO
    const finalClassName =
      targetClassId === 'AUTO'
        ? rowClass || fallbackClassName
        : fallbackClassName || rowClass;

    if (!finalClassName) continue;

    const finalGrade =
      targetClassId === 'AUTO'
        ? rowGrade ?? inferGradeFromClassName(finalClassName)
        : fallbackGrade;

    parsedRows.push({
      className: finalClassName,
      grade: finalGrade,
      studentName: rowName,
    });
  }

  if (targetClassId === '__NEW__' && !fallbackClassName) {
    warnings.push('Masukkan nama kelas baru terlebih dahulu (misalnya: 7C atau 8B).');
    return {
      totalRowsParsed: parsedRows.length,
      addedCount: 0,
      skippedDuplicates: 0,
      skippedLimitCount: 0,
      affectedClasses: [],
      nextRosters: existingRosters,
      warnings,
    };
  }

  // Group parsed rows by normalized className
  const grouped = new Map<
    string,
    { className: string; grade: 7 | 8 | 9; names: string[] }
  >();

  for (const row of parsedRows) {
    const key = normalizeClassName(row.className);
    if (!key) continue;
    const existing = grouped.get(key);
    if (existing) {
      existing.names.push(row.studentName);
    } else {
      grouped.set(key, {
        className: key.slice(0, 30),
        grade: row.grade ?? inferGradeFromClassName(key),
        names: [row.studentName],
      });
    }
  }

  // Clone existing rosters to build nextRosters safely
  const nextRosters: ClassRoster[] = existingRosters.map((r) => ({
    ...r,
    students: r.students.map((s) => ({ ...s })),
  }));

  const affectedClasses: StudentImportClassSummary[] = [];
  let totalAdded = 0;
  let totalSkippedDuplicates = 0;
  let totalSkippedLimit = 0;

  for (const [normKey, group] of grouped.entries()) {
    let rosterIdx = nextRosters.findIndex(
      (r) => normalizeClassName(r.className) === normKey
    );
    const isNewClass = rosterIdx === -1;

    if (isNewClass) {
      let candidateId = makeSafeClassId(group.className);
      let suffix = 2;
      while (nextRosters.some((r) => r.id === candidateId)) {
        candidateId = `${makeSafeClassId(group.className)}-${suffix}`.slice(0, 64);
        suffix += 1;
      }
      const created: ClassRoster = {
        id: candidateId,
        className: group.className,
        grade: group.grade,
        students: [],
      };
      nextRosters.push(created);
      rosterIdx = nextRosters.length - 1;
    }

    const roster = nextRosters[rosterIdx];
    const beforeCount = roster.students.length;

    const baseStudents: StudentEntry[] = mode === 'replace' ? [] : [...roster.students];
    const seenLower = new Set(baseStudents.map((s) => s.name.trim().toLowerCase()));
    const existingIds = new Set(baseStudents.map((s) => s.id));

    let classAdded = 0;
    let classSkippedDup = 0;
    const addedNames: string[] = [];

    for (const rawName of group.names) {
      const lower = rawName.trim().toLowerCase();
      if (!lower) continue;
      if (seenLower.has(lower)) {
        classSkippedDup += 1;
        continue;
      }
      if (baseStudents.length >= MAX_STUDENTS_PER_CLASS) {
        totalSkippedLimit += 1;
        continue;
      }
      seenLower.add(lower);
      const nextNum = baseStudents.length + 1;
      baseStudents.push({
        id: makeStudentId(roster.id, nextNum, existingIds),
        number: nextNum,
        name: rawName,
      });
      classAdded += 1;
      addedNames.push(rawName);
    }

    // Ensure clean 1..N sequential numbers
    roster.students = baseStudents.map((s, idx) => ({
      ...s,
      number: idx + 1,
    }));

    totalAdded += classAdded;
    totalSkippedDuplicates += classSkippedDup;

    affectedClasses.push({
      classId: roster.id,
      className: roster.className,
      grade: roster.grade,
      isNewClass,
      beforeCount,
      afterCount: roster.students.length,
      addedCount: classAdded,
      skippedDuplicates: classSkippedDup,
      sampleNames: addedNames.slice(0, 5),
    });
  }

  if (totalSkippedLimit > 0) {
    warnings.push(
      `${totalSkippedLimit} baris dilewati karena batas maksimal ${MAX_STUDENTS_PER_CLASS} siswa per kelas.`
    );
  }

  if (parsedRows.length === 0) {
    warnings.push(
      'Tidak ditemukan baris nama siswa yang valid. Pastikan format sesuai contoh atau gunakan Template CSV.'
    );
  }

  return {
    totalRowsParsed: parsedRows.length,
    addedCount: totalAdded,
    skippedDuplicates: totalSkippedDuplicates,
    skippedLimitCount: totalSkippedLimit,
    affectedClasses,
    nextRosters,
    warnings,
  };
}
