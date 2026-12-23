import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowDown,
  ArrowRight,
  BookOpen,
  Compass,
  Eye,
  Globe2,
  Home,
  Lightbulb,
  Maximize2,
  MessageSquare,
  Presentation,
  Scale,
  School,
  ShieldCheck,
  Sparkles,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import type { ChapterData, ChapterSlide } from '../data/curriculum';

const SLIDE_IMAGES = {
  pancasila: '/src/assets/images/slide_pancasila_hero_1796628858896.jpg',
  uud: '/src/assets/images/slide_uud_hukum_1796628860426.jpg',
  bhinneka: '/src/assets/images/slide_bhinneka_budaya_1796628861374.jpg',
  nkri: '/src/assets/images/slide_nkri_nusantara_1796628862832.jpg',
  diskusi: '/src/assets/images/slide_diskusi_kelas_1796628863901.jpg',
  digital: '/src/assets/images/slide_literasi_digital_1796628863767.jpg',
} as const;

interface ThemePalette {
  accentBg: string;
  accentText: string;
  accentBorder: string;
  strokeHex: string;
  glowHex: string;
  gradientClass: string;
  elementLabel: string;
}

function getChapterVisualTheme(chapter: ChapterData): {
  imageSrc: string;
  imageAlt: string;
  palette: ThemePalette;
} {
  const isDigitalChapter =
    chapter.id === 'k8-bab6' ||
    chapter.id === 'k9-bab3' ||
    chapter.title.toLowerCase().includes('digital') ||
    chapter.title.toLowerCase().includes('informasi');

  if (isDigitalChapter) {
    return {
      imageSrc: SLIDE_IMAGES.digital,
      imageAlt: `Ilustrasi ${chapter.title} — literasi digital dan etika pelajar SMP`,
      palette: {
        accentBg: 'bg-cyan-500/15',
        accentText: 'text-cyan-300',
        accentBorder: 'border-cyan-400/40',
        strokeHex: '#38bdf8',
        glowHex: '#22d3ee',
        gradientClass: 'from-[#091c47] via-[#0e3276] to-[#0b3d5c]',
        elementLabel: chapter.element,
      },
    };
  }

  switch (chapter.element) {
    case 'Pancasila':
      return {
        imageSrc: SLIDE_IMAGES.pancasila,
        imageAlt: `Ilustrasi ${chapter.title} — nilai luhur Pancasila di lingkungan sekolah`,
        palette: {
          accentBg: 'bg-amber-400/15',
          accentText: 'text-amber-300',
          accentBorder: 'border-amber-400/40',
          strokeHex: '#fbbf24',
          glowHex: '#f59e0b',
          gradientClass: 'from-[#0b1f52] via-[#143785] to-[#1e3a6e]',
          elementLabel: 'Elemen Pancasila',
        },
      };
    case 'UUD NRI Tahun 1945':
      return {
        imageSrc: SLIDE_IMAGES.uud,
        imageAlt: `Ilustrasi ${chapter.title} — konstitusi, norma, dan keadilan hukum`,
        palette: {
          accentBg: 'bg-sky-400/15',
          accentText: 'text-sky-300',
          accentBorder: 'border-sky-400/40',
          strokeHex: '#38bdf8',
          glowHex: '#0ea5e9',
          gradientClass: 'from-[#0a1d4a] via-[#133880] to-[#0f2c64]',
          elementLabel: 'Elemen UUD NRI 1945',
        },
      };
    case 'Bhinneka Tunggal Ika':
      return {
        imageSrc: SLIDE_IMAGES.bhinneka,
        imageAlt: `Ilustrasi ${chapter.title} — keragaman budaya dan persatuan Nusantara`,
        palette: {
          accentBg: 'bg-emerald-400/15',
          accentText: 'text-emerald-300',
          accentBorder: 'border-emerald-400/40',
          strokeHex: '#34d399',
          glowHex: '#10b981',
          gradientClass: 'from-[#0a2346] via-[#114266] to-[#0c3c4f]',
          elementLabel: 'Elemen Bhinneka Tunggal Ika',
        },
      };
    case 'NKRI':
    default:
      return {
        imageSrc: SLIDE_IMAGES.nkri,
        imageAlt: `Ilustrasi ${chapter.title} — kesatuan wilayah NKRI dan gotong royong`,
        palette: {
          accentBg: 'bg-teal-400/15',
          accentText: 'text-teal-300',
          accentBorder: 'border-teal-400/40',
          strokeHex: '#2dd4bf',
          glowHex: '#14b8a6',
          gradientClass: 'from-[#091f4a] via-[#103b78] to-[#0c4559]',
          elementLabel: 'Elemen NKRI',
        },
      };
  }
}

function getContextIcon(label: string, idx: number) {
  const lower = label.toLowerCase();
  if (lower.includes('sekolah') || lower.includes('kelas') || idx === 0) {
    return School;
  }
  if (lower.includes('rumah') || lower.includes('keluarga') || idx === 1) {
    return Home;
  }
  return Globe2;
}

interface SlideVisualInfographicProps {
  chapter: ChapterData;
  slide: ChapterSlide;
  highlightedPointIndex: number | null;
  isFullscreen?: boolean;
}

export const SlideVisualInfographic: React.FC<SlideVisualInfographicProps> = ({
  chapter,
  slide,
  highlightedPointIndex,
  isFullscreen = false,
}) => {
  const [zoomedImage, setZoomedImage] = useState<{ src: string; alt: string; caption: string } | null>(
    null
  );

  const { imageSrc, imageAlt, palette } = getChapterVisualTheme(chapter);

  // Slide 1: Editorial Hero Illustration + Animated Observation Spotlight
  const renderSlide1Visual = () => (
    <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-900 shadow-md group">
      <div
        className={`relative w-full overflow-hidden ${
          isFullscreen
            ? 'min-h-[195px] h-48 sm:h-56 md:h-64 lg:h-72 max-h-[34dvh]'
            : 'min-h-[175px] h-44 sm:h-52 md:h-56'
        }`}
      >
        <motion.img
          key={`${chapter.id}-hero`}
          src={imageSrc}
          alt={imageAlt}
          initial={{ scale: 1.07, opacity: 0.7 }}
          animate={{ scale: 1.0, opacity: 1 }}
          transition={{ duration: 1.4, ease: 'easeOut' }}
          className="w-full h-full object-cover"
        />

        {/* Subtle animated light sweep */}
        <motion.div
          aria-hidden="true"
          initial={{ x: '-100%' }}
          animate={{ x: '220%' }}
          transition={{ duration: 3.6, repeat: Infinity, repeatDelay: 4.5, ease: 'easeInOut' }}
          className="pointer-events-none absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/15 to-transparent -skew-x-12"
        />

        {/* Bottom editorial scrim */}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-950/40 to-slate-950/20" />

        {/* Overlay content structured via flex-col justify-between so top and bottom never collide */}
        <div className="absolute inset-0 p-3 sm:p-4 flex flex-col justify-between gap-2">
          {/* Top-left Animated Observation Tag & Top-right Zoom */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-950/80 border border-white/15 text-[11px] font-semibold text-sky-200 max-w-full"
            >
              <Eye className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span className="break-words leading-snug">
                Berkesadaran (Mindful) · {palette.elementLabel}
              </span>
            </motion.div>

            <button
              type="button"
              onClick={() =>
                setZoomedImage({
                  src: imageSrc,
                  alt: imageAlt,
                  caption: `Bab ${chapter.chapterNumber}: ${chapter.title} (${palette.elementLabel})`,
                })
              }
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-950/75 hover:bg-slate-900 border border-white/15 text-[11px] font-medium text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              title="Perbesar gambar ilustrasi untuk layar kelas"
            >
              <Maximize2 className="w-3 h-3 shrink-0" />
              <span>Perbesar</span>
            </button>
          </div>

          {/* Bottom Floating Animated Focus Strip */}
          <div className="flex items-end justify-between gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                Bab {chapter.chapterNumber} · Kelas {chapter.grade} SMP
              </p>
              <p
                className={`font-bold text-white leading-snug break-words ${
                  isFullscreen ? 'text-sm sm:text-lg lg:text-xl' : 'text-sm lg:text-base'
                }`}
              >
                {chapter.title}
              </p>
            </div>
            <motion.div
              animate={{ scale: [1, 1.08, 1] }}
              transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
              className="shrink-0 w-9 h-9 rounded-full bg-amber-400/20 border border-amber-300/60 flex items-center justify-center text-amber-200"
              aria-hidden="true"
            >
              <Compass className="w-4 h-4" />
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );

  // Slide 2: Animated 3-Pillar Infographic Flow (Synchronized with highlightedPointIndex)
  const renderSlide2Visual = () => {
    const pillars = chapter.inti.materiPoin;
    const pillarIcons = [BookOpen, Scale, ShieldCheck];

    return (
      <div
        className={`relative rounded-xl overflow-hidden bg-gradient-to-br ${palette.gradientClass} text-white p-4 border border-slate-800 shadow-md`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-sky-200">
            <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span className="break-words">Infografis 3 Pilar Konsep Inti</span>
          </div>
          <span className="text-[11px] font-mono text-sky-200/80">
            Alur Pemahaman Runtut
          </span>
        </div>

        {/* Animated SVG Energy Flow Connector behind the 3 pillar nodes */}
        <div className="relative">
          <svg
            viewBox="0 0 600 40"
            className="hidden sm:block absolute top-6 left-0 w-full h-8 pointer-events-none"
            aria-hidden="true"
          >
            <line
              x1="95"
              y1="20"
              x2="505"
              y2="20"
              stroke="rgba(255,255,255,0.16)"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <motion.line
              x1="95"
              y1="20"
              x2="505"
              y2="20"
              stroke={palette.strokeHex}
              strokeWidth="3"
              strokeDasharray="10 10"
              strokeLinecap="round"
              animate={{ strokeDashoffset: [40, 0] }}
              transition={{ duration: 1.8, repeat: Infinity, ease: 'linear' }}
            />
          </svg>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 relative z-10">
            {pillars.map((p, idx) => {
              const pointNum = idx + 1;
              const isActive = highlightedPointIndex === pointNum;
              const Icon = pillarIcons[idx] ?? BookOpen;
              return (
                <motion.div
                  key={p.judul}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{
                    opacity: 1,
                    y: 0,
                    scale: isActive ? 1.03 : 1,
                  }}
                  transition={{ delay: idx * 0.12, duration: 0.35 }}
                  className={`rounded-xl p-3 border transition-colors ${
                    isActive
                      ? 'bg-sky-400/25 border-amber-300 shadow-lg shadow-sky-950/50'
                      : 'bg-slate-950/45 border-white/15'
                  }`}
                >
                  <div className="flex items-center gap-2 mb-1.5">
                    <motion.div
                      animate={
                        isActive
                          ? { scale: [1, 1.15, 1] }
                          : { scale: [1, 1.04, 1] }
                      }
                      transition={{
                        duration: isActive ? 1.2 : 3.2,
                        delay: idx * 0.4,
                        repeat: Infinity,
                        ease: 'easeInOut',
                      }}
                      className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                        isActive
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-white/15 text-sky-200'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                    </motion.div>
                    <span className="text-[11px] font-mono font-bold text-amber-300">
                      PILAR 0{pointNum}
                    </span>
                  </div>
                  <p
                    className={`font-bold text-white leading-snug break-words ${
                      isFullscreen ? 'text-xs sm:text-sm' : 'text-xs'
                    }`}
                  >
                    {p.judul}
                  </p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>
    );
  };

  // Slide 3: Responsive Concept Synthesis Map + Visual Inset (Zero Text Truncation)
  const renderSlide3Visual = () => {
    const pillars = chapter.inti.materiPoin;

    return (
      <div
        className={`relative rounded-xl overflow-hidden bg-gradient-to-br ${palette.gradientClass} text-white p-4 border border-slate-800 shadow-md`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-300">
            <Lightbulb className="w-3.5 h-3.5 shrink-0" />
            <span className="break-words">Peta Konsep &amp; Sintesis Materi</span>
          </div>
          <button
            type="button"
            onClick={() =>
              setZoomedImage({
                src: imageSrc,
                alt: imageAlt,
                caption: `Visualisasi Bab ${chapter.chapterNumber}: ${chapter.title}`,
              })
            }
            className="text-[11px] text-sky-200 hover:text-white underline underline-offset-2 whitespace-nowrap cursor-pointer"
          >
            Lihat Ilustrasi Penuh
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-stretch">
          {/* Left: Responsive Hub-and-Spoke Synthesis Diagram (100% Wrapped Text, Zero Cutoff) */}
          <div className="lg:col-span-8 flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            {/* 3 Source Pillar Cards */}
            <div className="flex-1 min-w-0 space-y-2">
              {pillars.map((p, i) => (
                <motion.div
                  key={p.judul}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.08, duration: 0.25 }}
                  className="flex items-start gap-2.5 px-3 py-2 rounded-lg bg-slate-950/65 border border-sky-200/30"
                >
                  <span
                    className="inline-flex items-center justify-center w-5 h-5 rounded-full text-[10px] font-extrabold text-slate-950 shrink-0 mt-0.5"
                    style={{ backgroundColor: palette.strokeHex }}
                  >
                    {i + 1}
                  </span>
                  <p
                    className={`font-semibold text-slate-50 leading-snug break-words min-w-0 flex-1 ${
                      isFullscreen ? 'text-xs sm:text-sm' : 'text-xs'
                    }`}
                  >
                    {p.judul}
                  </p>
                </motion.div>
              ))}
            </div>

            {/* Responsive Convergence Arrow */}
            <div className="flex items-center justify-center shrink-0 text-amber-300" aria-hidden="true">
              <motion.div
                animate={{ x: [0, 3, 0] }}
                transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
                className="hidden sm:flex w-8 h-8 rounded-full bg-amber-400/15 border border-amber-300/40 items-center justify-center"
              >
                <ArrowRight className="w-4 h-4" />
              </motion.div>
              <motion.div
                animate={{ y: [0, 3, 0] }}
                transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
                className="flex sm:hidden w-7 h-7 rounded-full bg-amber-400/15 border border-amber-300/40 items-center justify-center"
              >
                <ArrowDown className="w-4 h-4" />
              </motion.div>
            </div>

            {/* Central Synthesis Core Card */}
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.3 }}
              className="sm:w-[44%] shrink-0 rounded-2xl bg-amber-500/20 border-2 border-amber-400 p-3.5 sm:p-4 text-center flex flex-col items-center justify-center shadow-lg shadow-amber-950/20"
            >
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-200 mb-1">
                Inti Pemahaman
              </span>
              <p
                className={`font-bold text-white leading-snug break-words ${
                  isFullscreen ? 'text-sm sm:text-base' : 'text-xs sm:text-sm'
                }`}
              >
                {chapter.title}
              </p>
              <span className="text-[11px] font-semibold text-sky-200 mt-1.5">
                Kelas {chapter.grade} · Bab {chapter.chapterNumber}
              </span>
            </motion.div>
          </div>

          {/* Right: Crisp Chapter Illustration Inset */}
          <div className="lg:col-span-4 flex">
            <motion.button
              type="button"
              whileHover={{ scale: 1.02 }}
              onClick={() =>
                setZoomedImage({
                  src: imageSrc,
                  alt: imageAlt,
                  caption: `Bab ${chapter.chapterNumber}: ${chapter.title}`,
                })
              }
              className="relative w-full h-40 sm:h-44 lg:h-auto lg:min-h-[156px] rounded-lg overflow-hidden border border-white/20 block cursor-pointer group"
            >
              <img
                src={imageSrc}
                alt={imageAlt}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-transparent flex items-end p-2">
                <span className="text-[10px] font-semibold text-white/95 flex items-center gap-1">
                  <Maximize2 className="w-2.5 h-2.5" />
                  Ilustrasi Bab
                </span>
              </div>
            </motion.button>
          </div>
        </div>
      </div>
    );
  };

  // Slide 4: Animated 3-Context Real-Life Infographic Map (Sekolah · Rumah · Masyarakat/Digital)
  const renderSlide4Visual = () => {
    const contexts = chapter.inti.contohNyata;

    return (
      <div className="rounded-xl overflow-hidden border border-sky-200 bg-gradient-to-br from-sky-50 via-white to-amber-50/60 p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-sky-800">
            <Compass className="w-3.5 h-3.5 text-amber-600 shrink-0" />
            <span className="break-words">Infografis Penerapan Nyata Siswa SMP</span>
          </div>
          <span className="text-[11px] font-semibold text-slate-500">
            3 Lingkungan Sehari-hari
          </span>
        </div>

        <div className="relative">
          {/* Animated horizontal pathway */}
          <svg
            viewBox="0 0 600 24"
            className="hidden sm:block absolute top-5 left-0 w-full h-6 pointer-events-none"
            aria-hidden="true"
          >
            <line
              x1="90"
              y1="12"
              x2="510"
              y2="12"
              stroke="#bae6fd"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <motion.line
              x1="90"
              y1="12"
              x2="510"
              y2="12"
              stroke="#0284c7"
              strokeWidth="3"
              strokeDasharray="8 8"
              animate={{ strokeDashoffset: [32, 0] }}
              transition={{ duration: 1.9, repeat: Infinity, ease: 'linear' }}
            />
          </svg>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 relative z-10">
            {contexts.map((item, idx) => {
              const pointNum = idx + 1;
              const isActive = highlightedPointIndex === pointNum;
              const Icon = getContextIcon(item.konteks, idx);
              return (
                <motion.div
                  key={item.konteks}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{
                    opacity: 1,
                    y: 0,
                    scale: isActive ? 1.03 : 1,
                  }}
                  transition={{ delay: idx * 0.1, duration: 0.3 }}
                  className={`rounded-xl p-3 border transition-all ${
                    isActive
                      ? 'bg-sky-700 text-white border-sky-700 shadow-md'
                      : 'bg-white text-slate-800 border-sky-200/80'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <motion.div
                      animate={isActive ? { rotate: [0, -8, 8, 0] } : {}}
                      transition={{ duration: 1.4, repeat: isActive ? Infinity : 0, repeatDelay: 1 }}
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                        isActive
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-sky-100 text-sky-700'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </motion.div>
                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-[10px] font-mono font-bold uppercase ${
                          isActive ? 'text-amber-300' : 'text-sky-600'
                        }`}
                      >
                        Contoh 0{pointNum}
                      </p>
                      <p
                        className={`font-bold leading-snug break-words ${
                          isFullscreen ? 'text-xs sm:text-sm' : 'text-xs'
                        }`}
                      >
                        {item.konteks}
                      </p>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>
    );
  };

  // Slide 5: Menggembirakan (Joyful) — Classroom Collaboration Illustration + 4 Joyful Learning Steps
  const renderSlide5JoyfulVisual = () => {
    const steps = [
      { num: 1, label: 'Aktivitas Interaktif', sub: 'Permainan & Tantangan Kelas', icon: Sparkles },
      { num: 2, label: 'Diskusi Sokratik Ceria', sub: 'Tukar Pendapat Santun', icon: MessageSquare },
      { num: 3, label: 'Praktik Kolaboratif', sub: 'Aksi Kreatif Bersama', icon: Wrench },
      { num: 4, label: 'Apresiasi & Refleksi', sub: 'Pengalaman Belajar Positif', icon: Presentation },
    ];

    return (
      <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-900 text-white shadow-md">
        <div className="grid grid-cols-1 md:grid-cols-12">
          {/* Left: Illustrated Classroom Collaboration Photo */}
          <div className="md:col-span-5 relative h-44 sm:h-52 md:h-auto md:min-h-[195px] overflow-hidden">
            <motion.img
              src={SLIDE_IMAGES.diskusi}
              alt="Ilustrasi pembelajaran interaktif dan menyenangkan siswa SMP"
              initial={{ scale: 1.06 }}
              animate={{ scale: 1 }}
              transition={{ duration: 1.2, ease: 'easeOut' }}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-transparent" />
            <button
              type="button"
              onClick={() =>
                setZoomedImage({
                  src: SLIDE_IMAGES.diskusi,
                  alt: 'Ilustrasi pembelajaran interaktif dan menyenangkan siswa SMP',
                  caption: `Menggembirakan (Joyful) — Bab ${chapter.chapterNumber}: ${chapter.title}`,
                })
              }
              className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1 px-2 py-1 rounded-md bg-slate-950/75 hover:bg-slate-900 border border-white/15 text-[11px] font-medium text-white cursor-pointer"
            >
              <Maximize2 className="w-3 h-3" />
              <span>Perbesar</span>
            </button>
          </div>

          {/* Right: Animated Joyful Flow Infographic */}
          <div className="md:col-span-7 p-4 bg-gradient-to-br from-[#0e2559] to-[#163a84] flex flex-col justify-center">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-300 mb-3">
              <Users className="w-3.5 h-3.5 shrink-0" />
              <span className="break-words">Tahap Menggembirakan (Joyful) · Interaktif &amp; Positif</span>
            </div>

            <div className="space-y-2">
              {steps.map((s, idx) => {
                const isActive = highlightedPointIndex === s.num;
                const Icon = s.icon;
                return (
                  <motion.div
                    key={s.num}
                    initial={{ opacity: 0, x: 12 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: idx * 0.1 }}
                    className={`flex items-center gap-3 px-3 py-2 rounded-lg border transition-colors ${
                      isActive
                        ? 'bg-sky-400/25 border-amber-300'
                        : 'bg-slate-950/40 border-white/10'
                    }`}
                  >
                    <motion.div
                      animate={isActive ? { scale: [1, 1.15, 1] } : {}}
                      transition={{ duration: 1.2, repeat: isActive ? Infinity : 0 }}
                      className={`w-7 h-7 rounded-md flex items-center justify-center shrink-0 ${
                        isActive
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-sky-500/25 text-sky-200'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                    </motion.div>
                    <div className="min-w-0 flex-1">
                      <p
                        className={`font-bold text-white leading-snug break-words ${
                          isFullscreen ? 'text-xs sm:text-sm' : 'text-xs'
                        }`}
                      >
                        {s.num}. {s.label}
                      </p>
                      <p className="text-[11px] text-sky-200/80 leading-snug break-words">{s.sub}</p>
                    </div>
                    {isActive && (
                      <span className="text-[10px] font-bold text-amber-300 shrink-0">
                        Aktif
                      </span>
                    )}
                  </motion.div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <>
      {slide.slideNumber === 1 && renderSlide1Visual()}
      {slide.slideNumber === 3 && (
        <div className="space-y-3">
          {renderSlide2Visual()}
          {renderSlide3Visual()}
        </div>
      )}
      {slide.slideNumber === 4 && renderSlide4Visual()}
      {slide.slideNumber === 5 && renderSlide5JoyfulVisual()}

      {/* Classroom Projector Lightbox for Enlarged Illustration */}
      <AnimatePresence>
        {zoomedImage && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setZoomedImage(null)}
            className="fixed inset-0 z-50 bg-slate-950/85 flex items-center justify-center p-4 sm:p-8"
          >
            <motion.div
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
              className="relative max-w-4xl w-full rounded-2xl overflow-hidden bg-slate-900 border border-slate-700 shadow-2xl"
            >
              <div className="flex items-start sm:items-center justify-between gap-3 px-4 py-3 bg-slate-900 border-b border-slate-800 text-white">
                <p className="text-xs sm:text-sm font-semibold leading-snug break-words min-w-0 flex-1">
                  {zoomedImage.caption}
                </p>
                <button
                  type="button"
                  onClick={() => setZoomedImage(null)}
                  aria-label="Tutup pratinjau gambar"
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 shrink-0 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="bg-slate-950">
                <img
                  src={zoomedImage.src}
                  alt={zoomedImage.alt}
                  className="w-full max-h-[75vh] object-contain mx-auto"
                />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
