import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Film,
  Image as ImageIcon,
  Layers,
  Presentation,
  Sparkles,
  User,
  Users,
} from 'lucide-react';
import type { ChapterData, ChapterProjectTask } from '../data/curriculum';

interface ProjectTaskBoardProps {
  chapter: ChapterData;
  projectTasks: ChapterProjectTask[];
  highlightedPointIndex: number | null;
  isFullscreen?: boolean;
}

type ProjectFilter = 'semua' | 'Individu' | 'Kelompok';

function getFormatIcon(format: ChapterProjectTask['format']) {
  switch (format) {
    case 'Poster Digital':
      return ImageIcon;
    case 'Presentasi Langsung':
      return Presentation;
    case 'Video Tugas':
      return Film;
    default:
      return Layers;
  }
}

export const ProjectTaskBoard: React.FC<ProjectTaskBoardProps> = ({
  chapter,
  projectTasks,
  highlightedPointIndex,
  isFullscreen = false,
}) => {
  const [filter, setFilter] = useState<ProjectFilter>('semua');

  const filteredTasks = useMemo(() => {
    if (filter === 'semua') return projectTasks;
    return projectTasks.filter((t) => t.mode === filter);
  }, [filter, projectTasks]);

  const individuCount = useMemo(
    () => projectTasks.filter((t) => t.mode === 'Individu').length,
    [projectTasks]
  );
  const kelompokCount = useMemo(
    () => projectTasks.filter((t) => t.mode === 'Kelompok').length,
    [projectTasks]
  );

  return (
    <div className="space-y-4">
      {/* Editorial Header Banner */}
      <div className="rounded-xl bg-gradient-to-br from-[#0c2356] via-[#13347b] to-[#0f3d5e] text-white p-4 sm:p-5 border border-slate-800 shadow-md">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-300 mb-1">
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>Tahap 6 · Proyek Nyata Kurikulum Merdeka</span>
            </div>
            <h3
              className={`font-bold text-white leading-snug break-words ${
                isFullscreen ? 'text-base sm:text-xl' : 'text-sm sm:text-base'
              }`}
            >
              Pilihan Tugas Proyek Individu &amp; Kelompok — Bab {chapter.chapterNumber}
            </h3>
            <p className="text-xs sm:text-sm text-sky-100/90 mt-1 leading-relaxed">
              Pilih atau kombinasikan proyek nyata berikut agar siswa menghasilkan karya bermakna sesuai minat dan gaya belajarnya.
            </p>
          </div>

          {/* Clean Segmented Filter */}
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-950/60 border border-white/15 shrink-0 self-start sm:self-center">
            {(
              [
                { key: 'semua', label: `Semua (${projectTasks.length})` },
                { key: 'Individu', label: `Individu (${individuCount})` },
                { key: 'Kelompok', label: `Kelompok (${kelompokCount})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFilter(tab.key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  filter === tab.key
                    ? 'bg-amber-400 text-slate-950 shadow-sm'
                    : 'text-sky-100 hover:bg-white/10'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Project Cards Grid */}
      <div
        className={
          isFullscreen && filteredTasks.length >= 2
            ? 'grid grid-cols-1 xl:grid-cols-2 gap-4'
            : 'space-y-3.5'
        }
      >
        {filteredTasks.map((task, idx) => {
          const originalIdx = projectTasks.findIndex((p) => p.id === task.id) + 1;
          const isHighlighted = highlightedPointIndex === originalIdx;
          const FormatIcon = getFormatIcon(task.format);
          const ModeIcon = task.mode === 'Individu' ? User : Users;
          const isOddLastInFullscreen =
            isFullscreen &&
            filteredTasks.length % 2 === 1 &&
            idx === filteredTasks.length - 1;

          return (
            <motion.article
              key={task.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.06, duration: 0.28 }}
              className={`rounded-xl border transition-all flex flex-col justify-between gap-3.5 ${
                isFullscreen ? 'p-4 sm:p-5' : 'p-4'
              } ${isOddLastInFullscreen ? 'xl:col-span-2' : ''} ${
                isHighlighted
                  ? 'bg-sky-50 border-sky-500 ring-2 ring-sky-500/30 shadow-sm'
                  : 'bg-white border-slate-200 shadow-sm'
              }`}
            >
              <div className="space-y-3">
                {/* Editorial Meta Line (Zero Pill Clutter) */}
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-semibold">
                    <span className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-slate-900 text-white font-mono text-xs font-bold shrink-0">
                      {originalIdx}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 font-bold ${
                        task.mode === 'Individu' ? 'text-emerald-700' : 'text-indigo-700'
                      }`}
                    >
                      <ModeIcon className="w-3.5 h-3.5 shrink-0" />
                      <span>Tugas {task.mode}</span>
                    </span>
                    <span className="text-slate-300" aria-hidden="true">
                      ·
                    </span>
                    <span className="inline-flex items-center gap-1 text-sky-800 font-bold">
                      <FormatIcon className="w-3.5 h-3.5 shrink-0 text-amber-600" />
                      <span>{task.format}</span>
                    </span>
                  </div>

                  <span className="inline-flex items-center gap-1 text-xs font-mono text-slate-500 whitespace-nowrap">
                    <Clock className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                    <span>{task.estimasiWaktu}</span>
                  </span>
                </div>

                {/* Title & Description */}
                <div>
                  <h4
                    className={`font-bold text-slate-900 leading-snug break-words ${
                      isFullscreen ? 'text-base sm:text-lg' : 'text-sm sm:text-base'
                    }`}
                  >
                    {task.judul}
                  </h4>
                  <p
                    className={`text-slate-700 leading-relaxed mt-1.5 break-words ${
                      isFullscreen ? 'text-sm sm:text-base' : 'text-xs sm:text-sm'
                    }`}
                  >
                    {task.deskripsi}
                  </p>
                </div>

                {/* Deliverable Summary */}
                <div className="rounded-lg bg-slate-50 border border-slate-200/80 px-3 py-2 text-xs sm:text-sm text-slate-800">
                  <span className="font-bold text-slate-900">Luaran / Produk Karya: </span>
                  <span>{task.targetProduk}</span>
                </div>

                {/* Steps & Assessment Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-sky-800 mb-1.5">
                      Langkah Kerja Singkat
                    </p>
                    <ol className="space-y-1.5">
                      {task.langkahKerja.map((step, sIdx) => (
                        <li
                          key={sIdx}
                          className={`flex items-start gap-2 text-slate-700 leading-snug ${
                            isFullscreen ? 'text-xs sm:text-sm' : 'text-xs'
                          }`}
                        >
                          <span className="font-mono font-bold text-sky-700 shrink-0">
                            {sIdx + 1}.
                          </span>
                          <span className="min-w-0 flex-1">{step}</span>
                        </li>
                      ))}
                    </ol>
                  </div>

                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-800 mb-1.5 flex items-center gap-1">
                      <ClipboardCheck className="w-3.5 h-3.5 shrink-0" />
                      <span>Kriteria Penilaian</span>
                    </p>
                    <ul className="space-y-1.5">
                      {task.kriteriaPenilaian.map((crit, cIdx) => (
                        <li
                          key={cIdx}
                          className={`flex items-start gap-2 text-slate-700 leading-snug ${
                            isFullscreen ? 'text-xs sm:text-sm' : 'text-xs'
                          }`}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                          <span className="min-w-0 flex-1">{crit}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </motion.article>
          );
        })}
      </div>
    </div>
  );
};
