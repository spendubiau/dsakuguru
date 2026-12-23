import { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardPaste,
  Download,
  FileSpreadsheet,
  FileUp,
  RotateCcw,
  Upload,
} from 'lucide-react';
import type { ClassRoster } from '../data/classroomData';
import {
  downloadStudentCsvTemplate,
  exportStudentsCsv,
  parseStudentImportInput,
  type StudentImportMode,
} from '../lib/studentRosterCsv';

interface AdminStudentImportExportPanelProps {
  rosters: ClassRoster[];
  todayKey: string;
  onApplyImportedRosters: (nextRosters: ClassRoster[]) => void;
}

type InputSourceMode = 'file' | 'paste';

export function AdminStudentImportExportPanel({
  rosters,
  todayKey,
  onApplyImportedRosters,
}: AdminStudentImportExportPanelProps) {
  const [exportClassId, setExportClassId] = useState<string>('ALL');
  const [inputSource, setInputSource] = useState<InputSourceMode>('file');
  const [targetClassId, setTargetClassId] = useState<string>('AUTO');
  const [newClassName, setNewClassName] = useState<string>('');
  const [newClassGrade, setNewClassGrade] = useState<7 | 8 | 9>(7);
  const [importMode, setImportMode] = useState<StudentImportMode>('merge');
  const [rawText, setRawText] = useState<string>('');
  const [loadedFileName, setLoadedFileName] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const csvFileInputRef = useRef<HTMLInputElement | null>(null);

  const preview = useMemo(() => {
    if (!rawText.trim()) return null;
    return parseStudentImportInput({
      rawText,
      existingRosters: rosters,
      targetClassId,
      newClassName,
      newClassGrade,
      mode: importMode,
    });
  }, [rawText, rosters, targetClassId, newClassName, newClassGrade, importMode]);

  const handleExportStudents = () => {
    const res = exportStudentsCsv(rosters, exportClassId, todayKey);
    setFeedback({
      type: 'success',
      text: `${res.studentCount} data siswa dari ${res.classCount} kelas berhasil diekspor (${res.fileName}).`,
    });
  };

  const handleDownloadTemplate = () => {
    const fileName = downloadStudentCsvTemplate();
    setFeedback({
      type: 'success',
      text: `Template siap pakai diunduh (${fileName}). Isi di Excel / Google Sheets lalu unggah kembali.`,
    });
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const content = await file.text();
      setRawText(content);
      setLoadedFileName(file.name);
      setFeedback(null);
    } catch {
      setFeedback({
        type: 'error',
        text: 'File tidak dapat dibaca. Pastikan file berformat CSV atau TXT.',
      });
    }
  };

  const handleConfirmImport = () => {
    if (!preview) return;
    if (preview.addedCount === 0 && importMode === 'merge') {
      setFeedback({
        type: 'error',
        text:
          preview.skippedDuplicates > 0
            ? 'Semua siswa pada daftar sudah terdaftar di kelas tersebut.'
            : 'Belum ada data siswa baru yang dapat diimpor.',
      });
      return;
    }

    onApplyImportedRosters(preview.nextRosters);

    const classLabels = preview.affectedClasses.map((c) => `Kelas ${c.className}`).join(', ');
    const actionVerb = importMode === 'replace' ? 'diperbarui' : 'ditambahkan';
    setFeedback({
      type: 'success',
      text: `${preview.addedCount} siswa berhasil ${actionVerb} (${classLabels})${
        preview.skippedDuplicates > 0
          ? ` · ${preview.skippedDuplicates} duplikat dilewati`
          : ''
      }.`,
    });
    setRawText('');
    setLoadedFileName(null);
    setNewClassName('');
  };

  const handleClearImport = () => {
    setRawText('');
    setLoadedFileName(null);
    setFeedback(null);
  };

  const canConfirmImport =
    Boolean(preview) &&
    preview!.affectedClasses.length > 0 &&
    (preview!.addedCount > 0 || (importMode === 'replace' && preview!.totalRowsParsed > 0)) &&
    !(targetClassId === '__NEW__' && !newClassName.trim());

  return (
    <div className="space-y-4">
      {/* ==================== EKSPOR & TEMPLATE BAR ==================== */}
      <div className="rounded-xl bg-slate-950/90 border border-slate-800/90 p-4 sm:p-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-white">
              Ekspor Daftar Siswa (CSV / Excel)
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Unduh seluruh daftar siswa untuk arsip Excel, atau ambil template kosong agar mudah mengisi banyak nama sekaligus.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <select
              value={exportClassId}
              onChange={(e) => setExportClassId(e.target.value)}
              aria-label="Pilih kelas untuk ekspor siswa"
              className="px-3 py-2 rounded-lg bg-slate-900 border border-slate-700/90 text-xs font-medium text-slate-100 focus:outline-none focus:border-sky-500"
            >
              <option value="ALL">Semua Kelas ({rosters.length})</option>
              {rosters.map((r) => (
                <option key={r.id} value={r.id}>
                  Kelas {r.className} ({r.students.length} siswa)
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={handleExportStudents}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Ekspor CSV</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700/90 text-slate-200 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
              <span>Template Excel</span>
            </button>
          </div>
        </div>
      </div>

      {/* ==================== IMPOR CEPAT SISWA ==================== */}
      <div className="rounded-xl bg-slate-950/90 border border-slate-800/90 p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-white">
              Impor Cepat Data Siswa
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Unggah file CSV dari Excel/Dapodik atau tempel langsung daftar nama dari Excel / WhatsApp (1 baris = 1 siswa).
            </p>
          </div>

          {/* Segmented source toggle */}
          <div className="inline-flex p-0.5 rounded-lg bg-slate-900 border border-slate-800 shrink-0 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setInputSource('file')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                inputSource === 'file'
                  ? 'bg-slate-800 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <FileUp className="w-3.5 h-3.5" />
              <span>Unggah File</span>
            </button>
            <button
              type="button"
              onClick={() => setInputSource('paste')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                inputSource === 'paste'
                  ? 'bg-slate-800 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <ClipboardPaste className="w-3.5 h-3.5" />
              <span>Tempel Cepat</span>
            </button>
          </div>
        </div>

        {/* Configuration row: Target Class + Import Mode */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-medium text-slate-400 mb-1.5">
              Tujuan Kelas
            </label>
            <select
              value={targetClassId}
              onChange={(e) => setTargetClassId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700/90 text-xs font-medium text-slate-100 focus:outline-none focus:border-sky-500"
            >
              <option value="AUTO">Otomatis ikuti kolom Kelas di file / teks</option>
              {rosters.map((r) => (
                <option key={r.id} value={r.id}>
                  Masukkan ke Kelas {r.className} ({r.students.length} siswa saat ini)
                </option>
              ))}
              <option value="__NEW__">+ Buat Kelas Baru...</option>
            </select>

            {targetClassId === '__NEW__' && (
              <div className="mt-2 flex items-center gap-2">
                <input
                  type="text"
                  maxLength={16}
                  value={newClassName}
                  onChange={(e) => setNewClassName(e.target.value)}
                  placeholder="Nama kelas (misal: 7C)"
                  className="flex-1 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-500"
                />
                <select
                  value={newClassGrade}
                  onChange={(e) => setNewClassGrade(Number(e.target.value) as 7 | 8 | 9)}
                  aria-label="Tingkat kelas baru"
                  className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-sky-500"
                >
                  <option value={7}>Kelas 7</option>
                  <option value={8}>Kelas 8</option>
                  <option value={9}>Kelas 9</option>
                </select>
              </div>
            )}
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-400 mb-1.5">
              Cara Penggabungan Data
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setImportMode('merge')}
                className={`px-3 py-2 rounded-lg border text-left transition-colors cursor-pointer ${
                  importMode === 'merge'
                    ? 'bg-sky-500/10 border-sky-500/50 text-white'
                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                <div className="text-xs font-semibold">Tambahkan</div>
                <div className="text-[11px] text-slate-400">Lewati nama duplikat</div>
              </button>
              <button
                type="button"
                onClick={() => setImportMode('replace')}
                className={`px-3 py-2 rounded-lg border text-left transition-colors cursor-pointer ${
                  importMode === 'replace'
                    ? 'bg-amber-500/10 border-amber-500/50 text-white'
                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                <div className="text-xs font-semibold">Ganti Isi Kelas</div>
                <div className="text-[11px] text-slate-400">Hanya kelas terkait</div>
              </button>
            </div>
          </div>
        </div>

        {/* Input Zone: File Upload OR Paste Textarea */}
        {inputSource === 'file' ? (
          <div className="rounded-lg border border-dashed border-slate-700/90 bg-slate-900/50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-200 truncate">
                {loadedFileName
                  ? `File siap diproses: ${loadedFileName}`
                  : 'Pilih file .CSV atau .TXT (mendukung pemisah koma, titik koma Excel, dan tab)'}
              </p>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Format kolom fleksibel: Kelas, Tingkat, No Absen, Nama Siswa — atau cukup daftar nama per baris.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => csvFileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-white transition-colors whitespace-nowrap cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5 text-sky-400" />
                <span>{loadedFileName ? 'Ganti File' : 'Pilih File CSV / TXT'}</span>
              </button>
              <input
                ref={csvFileInputRef}
                type="file"
                accept=".csv,.txt,.tsv,text/csv,text/plain"
                onChange={(e) => void handleFileChange(e)}
                className="hidden"
              />
            </div>
          </div>
        ) : (
          <div className="space-y-1.5">
            <textarea
              rows={5}
              value={rawText}
              onChange={(e) => {
                setRawText(e.target.value);
                setLoadedFileName(null);
                setFeedback(null);
              }}
              placeholder={
                targetClassId === 'AUTO'
                  ? 'Contoh salin dari Excel / CSV:\n7A, Ahmad Fauzan\n7A, Aisyah Putri Ramadhani\n7B, Bunga Rahmawati\n\nAtau pilih Tujuan Kelas di atas lalu tempel daftar nama langsung (1 baris 1 nama).'
                  : 'Tempel daftar nama siswa di sini (1 baris 1 siswa), contoh:\n1. Ahmad Fauzan\n2. Aisyah Putri Ramadhani\n3. Budi Santoso'
              }
              className="w-full px-3.5 py-2.5 rounded-lg bg-slate-900 border border-slate-700/90 text-xs text-slate-100 placeholder:text-slate-500 font-mono leading-relaxed focus:outline-none focus:border-sky-500 resize-y"
            />
          </div>
        )}

        {/* Live Preview Summary */}
        {preview && (
          <div className="rounded-lg bg-slate-900/90 border border-slate-800 p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
              <div className="text-xs font-semibold text-white tabular-nums">
                Pratinjau Impor:{' '}
                <span className="text-emerald-400">+{preview.addedCount} siswa</span>
                <span className="text-slate-400 font-normal">
                  {' '}
                  · {preview.affectedClasses.length} kelas
                  {preview.skippedDuplicates > 0
                    ? ` · ${preview.skippedDuplicates} duplikat dilewati`
                    : ''}
                </span>
              </div>
              <button
                type="button"
                onClick={handleClearImport}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400 hover:text-slate-200 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Bersihkan</span>
              </button>
            </div>

            {preview.affectedClasses.length > 0 && (
              <div className="divide-y divide-slate-800/80">
                {preview.affectedClasses.map((cls) => (
                  <div
                    key={cls.classId}
                    className="py-2 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs"
                  >
                    <div className="min-w-0">
                      <span className="font-semibold text-slate-100">
                        Kelas {cls.className}
                      </span>
                      <span className="text-slate-400 ml-2">
                        {cls.isNewClass
                          ? 'Kelas baru'
                          : `${cls.beforeCount} → ${cls.afterCount} siswa`}
                      </span>
                      {cls.sampleNames.length > 0 && (
                        <p className="text-[11px] text-slate-400 truncate mt-0.5">
                          {cls.sampleNames.join(', ')}
                          {cls.addedCount > cls.sampleNames.length
                            ? `, +${cls.addedCount - cls.sampleNames.length} lainnya`
                            : ''}
                        </p>
                      )}
                    </div>
                    <span className="text-[11px] font-semibold text-emerald-400 tabular-nums shrink-0">
                      +{cls.addedCount} siswa
                    </span>
                  </div>
                ))}
              </div>
            )}

            {preview.warnings.length > 0 && (
              <div className="space-y-1">
                {preview.warnings.map((w, idx) => (
                  <p
                    key={idx}
                    className="flex items-start gap-1.5 text-[11px] text-amber-300"
                  >
                    <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span>{w}</span>
                  </p>
                ))}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={handleClearImport}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-300 transition-colors cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={!canConfirmImport}
                onClick={handleConfirmImport}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Simpan &amp; Impor Siswa</span>
              </button>
            </div>
          </div>
        )}

        {/* Operation Feedback */}
        {feedback && (
          <div
            className={`rounded-lg px-3.5 py-2.5 text-xs flex items-center gap-2 border ${
              feedback.type === 'success'
                ? 'bg-emerald-950/50 border-emerald-500/35 text-emerald-200'
                : 'bg-rose-950/50 border-rose-500/35 text-rose-200'
            }`}
          >
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}
      </div>
    </div>
  );
}
