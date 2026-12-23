import React, { useMemo, useState } from 'react';
import { BookMarked, Play, X } from 'lucide-react';
import {
  CURRICULUM_CHAPTERS,
  ROBOT_TASK_LABELS,
  type ChapterData,
  type GradeLevel,
  type RobotTaskMode,
} from '../data/curriculum';
import { getChapterDeepLearningProfile } from '../data/chapterProjects';

import {
  getDisplayGradeNumber,
  getEducationLevelMeta,
  type EducationLevel,
} from '../data/subjectCatalog';

interface TeacherDashboardModalProps {
  isOpen: boolean;
  activeChapterId: string;
  activeTaskMode: RobotTaskMode;
  isLive: boolean;
  chapters?: ChapterData[];
  educationLevel?: EducationLevel;
  subjectName?: string;
  schoolName?: string;
  onClose: () => void;
  onSelectChapterOnly: (chapter: ChapterData, taskMode: RobotTaskMode) => void;
  onStartLiveWithChapter: (chapter: ChapterData, taskMode: RobotTaskMode) => void;
}

export const TeacherDashboardModal: React.FC<TeacherDashboardModalProps> = ({
  isOpen,
  activeChapterId,
  activeTaskMode,
  isLive,
  chapters = CURRICULUM_CHAPTERS,
  educationLevel = 'SMP',
  subjectName = 'Pendidikan Pancasila',
  schoolName = 'SMPN 2 BIAU',
  onClose,
  onSelectChapterOnly,
  onStartLiveWithChapter,
}) => {
  const effectiveChapters = chapters.length > 0 ? chapters : CURRICULUM_CHAPTERS;
  const levelMeta = getEducationLevelMeta(educationLevel);
  const initialChapter =
    effectiveChapters.find((c) => c.id === activeChapterId) ?? effectiveChapters[0];

  const [selectedGrade, setSelectedGrade] = useState<GradeLevel>(initialChapter.grade);
  const [previewChapterId, setPreviewChapterId] = useState<string>(initialChapter.id);
  const [chosenTask, setChosenTask] = useState<RobotTaskMode>(activeTaskMode);

  const gradeChapters = useMemo(
    () => effectiveChapters.filter((c) => c.grade === selectedGrade),
    [effectiveChapters, selectedGrade]
  );

  const semester1 = useMemo(
    () => gradeChapters.filter((c) => c.semester === 1),
    [gradeChapters]
  );
  const semester2 = useMemo(
    () => gradeChapters.filter((c) => c.semester === 2),
    [gradeChapters]
  );

  const selectedChapter = useMemo(() => {
    const found = effectiveChapters.find((c) => c.id === previewChapterId);
    if (found && found.grade === selectedGrade) return found;
    return gradeChapters[0] ?? effectiveChapters[0];
  }, [effectiveChapters, gradeChapters, previewChapterId, selectedGrade]);

  const deepLearningProfile = useMemo(
    () => getChapterDeepLearningProfile(selectedChapter.id),
    [selectedChapter.id]
  );

  if (!isOpen) return null;

  const handleGradeChange = (grade: GradeLevel) => {
    setSelectedGrade(grade);
    const first = effectiveChapters.find((c) => c.grade === grade);
    if (first) setPreviewChapterId(first.id);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Dasbor Guru ${subjectName}`}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-950/80"
    >
      <div className="w-full max-w-6xl h-[min(88vh,860px)] rounded-2xl bg-slate-900 border border-slate-700 text-slate-100 shadow-2xl flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="flex items-center justify-between gap-4 px-5 py-4 bg-slate-950 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <BookMarked className="w-5 h-5 text-sky-400 shrink-0" />
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold text-white truncate">
                Dasbor Guru — {schoolName} ({levelMeta.phaseLabel})
              </h2>
              <p className="text-xs text-slate-400 truncate">
                {subjectName} · {effectiveChapters.length} Bab Lengkap ({levelMeta.defaultGradeLabel} {levelMeta.shortLabel})
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup Dasbor Guru"
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Grade Selector Tabs */}
        <div className="px-5 py-3 bg-slate-950/70 border-b border-slate-800 flex items-center justify-between gap-4 flex-wrap shrink-0">
          <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-800">
            {([7, 8, 9] as GradeLevel[]).map((grade) => (
              <button
                key={grade}
                type="button"
                onClick={() => handleGradeChange(grade)}
                className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  selectedGrade === grade
                    ? 'bg-sky-600 text-white shadow-sm'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Kelas {getDisplayGradeNumber(grade, educationLevel)} {levelMeta.shortLabel}
              </button>
            ))}
          </div>

          <div className="text-xs text-slate-400">
            Menampilkan 6 Bab (Semester 1 &amp; Semester 2) · Kelas {selectedGrade}
          </div>
        </div>

        {/* Main 2-Column Body */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
          {/* Left Chapter List (Semester 1 & 2) */}
          <div className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-slate-800 overflow-y-auto p-4 space-y-5 bg-slate-950/40">
            <div>
              <h3 className="text-xs font-semibold text-sky-400 mb-2.5 px-1">
                Semester 1 (Bab 1 – Bab 3)
              </h3>
              <div className="space-y-1.5">
                {semester1.map((chap) => {
                  const isSelected = chap.id === selectedChapter.id;
                  return (
                    <button
                      key={chap.id}
                      type="button"
                      onClick={() => setPreviewChapterId(chap.id)}
                      className={`w-full text-left px-3.5 py-3 rounded-xl transition-colors border cursor-pointer ${
                        isSelected
                          ? 'bg-sky-600/20 border-sky-500 text-white'
                          : 'bg-slate-900/70 border-slate-800 text-slate-300 hover:bg-slate-800/80 hover:text-white'
                      }`}
                    >
                      <div className="flex items-center gap-2 text-xs text-slate-400 mb-0.5">
                        <span className="font-mono tabular-nums font-semibold text-sky-400">
                          Bab {chap.chapterNumber}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{chap.element}</span>
                      </div>
                      <div className="text-sm font-semibold leading-snug">{chap.title}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-sky-400 mb-2.5 px-1">
                Semester 2 (Bab 4 – Bab 6)
              </h3>
              <div className="space-y-1.5">
                {semester2.map((chap) => {
                  const isSelected = chap.id === selectedChapter.id;
                  return (
                    <button
                      key={chap.id}
                      type="button"
                      onClick={() => setPreviewChapterId(chap.id)}
                      className={`w-full text-left px-3.5 py-3 rounded-xl transition-colors border cursor-pointer ${
                        isSelected
                          ? 'bg-sky-600/20 border-sky-500 text-white'
                          : 'bg-slate-900/70 border-slate-800 text-slate-300 hover:bg-slate-800/80 hover:text-white'
                      }`}
                    >
                      <div className="flex items-center gap-2 text-xs text-slate-400 mb-0.5">
                        <span className="font-mono tabular-nums font-semibold text-sky-400">
                          Bab {chap.chapterNumber}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{chap.element}</span>
                      </div>
                      <div className="text-sm font-semibold leading-snug">{chap.title}</div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Detailed Lesson Plan */}
          <div className="lg:col-span-8 overflow-y-auto p-5 sm:p-6 space-y-6">
            <div>
              <div className="flex items-center gap-2 text-xs text-slate-400 mb-1">
                <span>Kelas {selectedChapter.grade} SMP</span>
                <span aria-hidden="true">·</span>
                <span>Semester {selectedChapter.semester}</span>
                <span aria-hidden="true">·</span>
                <span className="text-sky-400 font-medium">Elemen {selectedChapter.element}</span>
              </div>
              <h3 className="text-xl font-bold text-white text-balance">
                Bab {selectedChapter.chapterNumber}: {selectedChapter.title}
              </h3>
              <p className="text-sm text-slate-300 mt-1.5 leading-relaxed">
                {selectedChapter.summary}
              </p>
            </div>

            {/* 1. Tahap Berkesadaran (Mindful) — Pengantar & Tujuan */}
            <section className="rounded-xl bg-slate-950/70 border border-amber-800/50 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <h4 className="text-sm font-bold text-amber-400">
                  1. Berkesadaran (Mindful) — Pengantar &amp; Tujuan Belajar
                </h4>
                <span className="text-xs text-slate-400">Slide 1 · Keterlibatan Sadar</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs sm:text-sm">
                <div>
                  <p className="text-xs font-semibold text-slate-400 mb-0.5">Tujuan Pembelajaran</p>
                  <p className="text-slate-200 leading-relaxed">{selectedChapter.pendahuluan.tujuan}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-400 mb-0.5">Pemantik Kesadaran (Mindful)</p>
                  <p className="text-slate-200 leading-relaxed">{deepLearningProfile.mindfulReflection}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-400 mb-0.5">Apersepsi &amp; Motivasi</p>
                  <p className="text-slate-200 leading-relaxed">{selectedChapter.pendahuluan.apersepsi}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-400 mb-0.5">Fokus Pengamatan Awal</p>
                  <p className="text-slate-200 leading-relaxed">{selectedChapter.inti.fokusPengamatan}</p>
                </div>
              </div>
            </section>

            {/* 2. Tahap Video Materi */}
            <section className="rounded-xl bg-slate-950/70 border border-rose-900/50 p-4 space-y-1.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <h4 className="text-sm font-bold text-rose-400">
                  2. Video Materi Pembelajaran
                </h4>
                <span className="text-xs text-slate-400">Slide 2 · Tayangan YouTube Kelas</span>
              </div>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                Video pembelajaran YouTube terkait <strong className="text-white">{selectedChapter.title}</strong> lengkap dengan mode layar penuh proyektor dan fokus pengamatan siswa.
              </p>
            </section>

            {/* 3. Tahap Isi Materi Lengkap */}
            <section className="rounded-xl bg-slate-950/70 border border-sky-900/60 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <h4 className="text-sm font-bold text-sky-400">
                  3. Isi Materi Lengkap (Kurikulum Merdeka Fase D)
                </h4>
                <span className="text-xs text-slate-400">Slide 3 · Konsep Inti &amp; Pendalaman</span>
              </div>
              <div className="space-y-2.5">
                {selectedChapter.inti.materiPoin.map((pt, i) => (
                  <div key={i} className="text-xs sm:text-sm">
                    <span className="font-mono tabular-nums text-sky-400 font-semibold mr-1.5">
                      0{i + 1}.
                    </span>
                    <span className="font-semibold text-white">{pt.judul}: </span>
                    <span className="text-slate-300">{pt.uraian}</span>
                  </div>
                ))}
                <div className="pt-2 border-t border-slate-800 text-xs sm:text-sm">
                  <span className="font-semibold text-amber-300">Inti Pemahaman: </span>
                  <span className="text-slate-200">{selectedChapter.inti.intiPemahaman}</span>
                </div>
              </div>
            </section>

            {/* 4. Tahap Bermakna (Meaningful) */}
            <section className="rounded-xl bg-slate-950/70 border border-cyan-900/60 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <h4 className="text-sm font-bold text-cyan-400">
                  4. Bermakna (Meaningful) — Contoh Nyata &amp; 10 Studi Kasus
                </h4>
                <span className="text-xs text-slate-400">Slide 4 · Kehidupan Nyata Siswa SMP</span>
              </div>
              <div className="space-y-2">
                {selectedChapter.inti.contohNyata.map((cth, i) => (
                  <div key={i} className="text-xs sm:text-sm">
                    <span className="font-semibold text-cyan-300">{cth.konteks}: </span>
                    <span className="text-slate-300">{cth.uraian}</span>
                  </div>
                ))}
              </div>
            </section>

            {/* 5. Tahap Menggembirakan (Joyful) */}
            <section className="rounded-xl bg-slate-950/70 border border-indigo-900/60 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <h4 className="text-sm font-bold text-indigo-300">
                  5. Menggembirakan (Joyful) — Permainan Digital &amp; Interaktif
                </h4>
                <span className="text-xs text-slate-400">Slide 5 · Individu &amp; Kelompok</span>
              </div>
              <div className="text-xs sm:text-sm space-y-2">
                <div className="rounded-lg bg-indigo-950/50 border border-indigo-800/60 p-3 text-xs text-indigo-100 leading-relaxed">
                  <strong className="text-amber-300">5 Permainan Digital Bab Ini (Mode Individu &amp; Kelompok 2–4 Tim): </strong>
                  1) Cepat Tepat Pancasila (Timer 15 dtk &amp; Kombo) · 2) Pasangkan 5 Kartu Konsep &amp; Arti · 3) Roda Tantangan Interaktif · 4) Kuis Viral TV (Family 100 &amp; Bel Rebutan) · 5) Game Salah/Benar Kamera 2 Tim (Deteksi Gerak Live).
                </div>
                <div>
                  <span className="font-semibold text-white">{deepLearningProfile.joyfulActivity.judul}: </span>
                  <span className="text-slate-300">{deepLearningProfile.joyfulActivity.panduan}</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 border-t border-slate-800">
                  <div>
                    <p className="text-xs font-semibold text-slate-400 mb-0.5">Diskusi Sokratik</p>
                    <p className="text-slate-200 leading-relaxed">{selectedChapter.inti.diskusiSokratik}</p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-slate-400 mb-0.5">Praktik Kolaboratif</p>
                    <p className="text-slate-200 leading-relaxed">{selectedChapter.inti.praktikSingkat}</p>
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-slate-400 mb-0.5">Presentasi &amp; Apresiasi</p>
                    <p className="text-slate-200 leading-relaxed">{selectedChapter.inti.presentasiKelompok}</p>
                  </div>
                </div>
              </div>
            </section>

            {/* 6. Tahap Tugas Proyek (Individu & Kelompok) */}
            <section className="rounded-xl bg-slate-950/70 border border-emerald-900/60 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <h4 className="text-sm font-bold text-emerald-400">
                  6. Tugas Proyek (Individu &amp; Kelompok)
                </h4>
                <span className="text-xs text-slate-400">Slide 6 · Poster Digital · Presentasi · Video Tugas</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs sm:text-sm">
                {deepLearningProfile.projectTasks.map((task) => (
                  <div
                    key={task.id}
                    className="rounded-lg bg-slate-900/90 border border-slate-800 p-3 space-y-1"
                  >
                    <p className="text-[11px] font-bold text-emerald-300">
                      {task.mode} · {task.format}
                    </p>
                    <p className="font-semibold text-white leading-snug">{task.judul}</p>
                    <p className="text-xs text-slate-300 leading-relaxed">{task.targetProduk}</p>
                  </div>
                ))}
              </div>
            </section>

            {/* Penutup & Evaluasi Lisan (Guru Asli) */}
            <section className="rounded-xl bg-slate-950/70 border border-slate-800 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-sm font-bold text-slate-200">
                  Penutup &amp; Evaluasi Lisan — Panduan Pak Guru Asari
                </h4>
                <span className="text-xs text-slate-400">Kesimpulan · Refleksi · Evaluasi · Doa</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs sm:text-sm">
                <div>
                  <p className="text-xs font-semibold text-slate-400 mb-0.5">Kesimpulan</p>
                  <p className="text-slate-200 leading-relaxed">{selectedChapter.penutup.kesimpulan}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-400 mb-0.5">Refleksi</p>
                  <p className="text-slate-200 leading-relaxed">{selectedChapter.penutup.refleksi}</p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-400 mb-1">2 Soal Evaluasi Lisan</p>
                  <ol className="list-decimal list-inside space-y-1 text-slate-200">
                    {selectedChapter.penutup.evaluasiLisan.map((q, idx) => (
                      <li key={idx}>{q}</li>
                    ))}
                  </ol>
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-400 mb-0.5">Doa Penutup</p>
                  <p className="text-slate-200 leading-relaxed">{selectedChapter.penutup.doaPenutup}</p>
                </div>
              </div>
            </section>
          </div>
        </div>

        {/* Bottom Sticky Action Bar */}
        <div className="px-5 py-3.5 bg-slate-950 border-t border-slate-800 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 shrink-0">
          {/* Initial Task Selector */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-medium text-slate-400 whitespace-nowrap">
              Tugas Awal Robot:
            </span>
            <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-900 border border-slate-800 flex-wrap">
              {(['materi_lengkap', 'contoh_nyata', 'diskusi_praktik'] as RobotTaskMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setChosenTask(mode)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    chosenTask === mode
                      ? 'bg-sky-600 text-white'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {ROBOT_TASK_LABELS[mode].shortLabel}
                </button>
              ))}
            </div>
          </div>

          {/* Primary & Secondary Action Buttons */}
          <div className="flex items-center justify-end gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                onSelectChapterOnly(selectedChapter, chosenTask);
                onClose();
              }}
              className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-semibold border border-slate-700 transition-colors whitespace-nowrap cursor-pointer"
            >
              Pilih Materi Saja
            </button>
            <button
              type="button"
              onClick={() => {
                onStartLiveWithChapter(selectedChapter, chosenTask);
                onClose();
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              <span>
                {isLive
                  ? 'Pindah ke Materi Ini (Live)'
                  : 'Mulai Paparan Pak Guru Asari'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
