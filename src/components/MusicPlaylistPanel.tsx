import React from 'react';
import { Disc3, Music, Play, Square, Volume2, X } from 'lucide-react';
import type { ClassroomMusicTrack, MusicTrackId } from '../data/classroomMusic';

interface MusicPlaylistPanelProps {
  isOpen: boolean;
  tracks: ClassroomMusicTrack[];
  activeTrackId: MusicTrackId;
  isPlaying: boolean;
  onSelectTrack: (trackId: MusicTrackId) => void;
  onStopMusic: () => void;
  onClose: () => void;
}

const SongPosterArtwork: React.FC<{
  track: ClassroomMusicTrack;
  isWide?: boolean;
}> = ({ track, isWide = false }) => {
  const trackId = track.id;
  const viewBox = isWide ? '0 0 460 176' : '0 0 320 190';

  if (trackId === 'instrumen') {
    return (
      <svg
        viewBox={viewBox}
        className="w-full h-full object-cover block"
        role="img"
        aria-label="Poster Lagu Bvuoyo Lripu Versi Instrumen"
      >
        <defs>
          <linearGradient id="bg-instrumen" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#0f172a" />
            <stop offset="48%" stopColor="#1e3a5f" />
            <stop offset="100%" stopColor="#78350f" />
          </linearGradient>
          <radialGradient id="glow-instrumen" cx="72%" cy="32%" r="55%">
            <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.52" />
            <stop offset="100%" stopColor="#fbbf24" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="100%" height="100%" fill="url(#bg-instrumen)" />
        <rect width="100%" height="100%" fill="url(#glow-instrumen)" />
        {/* Traditional Buol woven diamond border strip */}
        <path
          d="M0 16 L16 8 L32 16 L48 8 L64 16 L80 8 L96 16 L112 8 L128 16 L144 8 L160 16 L176 8 L192 16 L208 8 L224 16 L240 8 L256 16 L272 8 L288 16 L304 8 L320 16"
          fill="none"
          stroke="#fcd34d"
          strokeOpacity="0.32"
          strokeWidth="1.5"
        />
        {/* Golden sunset halo */}
        <circle cx="228" cy="70" r="38" fill="#f59e0b" fillOpacity="0.22" />
        <circle cx="228" cy="70" r="24" fill="#fde68a" fillOpacity="0.35" />
        {/* Flowing golden musical wave ribbons */}
        <path
          d="M-10 132 C55 92, 118 158, 185 112 C232 82, 275 115, 335 88"
          fill="none"
          stroke="#fbbf24"
          strokeWidth="3"
          strokeOpacity="0.85"
        />
        <path
          d="M-10 146 C65 112, 128 168, 198 124 C245 96, 282 128, 335 104"
          fill="none"
          stroke="#38bdf8"
          strokeWidth="2"
          strokeOpacity="0.65"
        />
        {/* Tugu Kota Buol silhouette */}
        <g transform="translate(210, 38)" fill="#fef3c7" fillOpacity="0.92">
          <rect x="14" y="16" width="8" height="82" rx="2" />
          <polygon points="18,0 26,18 10,18" fill="#fbbf24" />
          <rect x="6" y="88" width="24" height="10" rx="2" />
          <rect x="0" y="98" width="36" height="9" rx="2" />
          <circle cx="18" cy="36" r="6" fill="#0f172a" fillOpacity="0.55" />
        </g>
        {/* Musical notes */}
        <text x="28" y="68" fill="#fde68a" fontSize="26" fontWeight="700" opacity="0.88">
          ♪
        </text>
        <text x="64" y="92" fill="#7dd3fc" fontSize="20" fontWeight="700" opacity="0.78">
          ♫
        </text>
        <text x="152" y="54" fill="#fcd34d" fontSize="18" fontWeight="700" opacity="0.72">
          ♩
        </text>
        {/* Horizon hills */}
        <path
          d="M0 156 Q80 132 162 152 T320 144 L320 190 L0 190 Z"
          fill="#020617"
          fillOpacity="0.72"
        />
        {/* Editorial poster caption */}
        <text
          x="18"
          y="162"
          fill="#fbbf24"
          fontSize="10"
          fontWeight="800"
          letterSpacing="2.2"
        >
          KABUPATEN BUOL
        </text>
        <text x="18" y="180" fill="#ffffff" fontSize="15" fontWeight="800">
          BVUOYO LRIPU · INSTRUMEN
        </text>
      </svg>
    );
  }

  if (trackId === 'vokal_anak') {
    return (
      <svg
        viewBox={viewBox}
        className="w-full h-full object-cover block"
        role="img"
        aria-label="Poster Lagu Bvuoyo Lripu Versi Vokal Anak"
      >
        <defs>
          <linearGradient id="bg-anak" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#0369a1" />
            <stop offset="52%" stopColor="#0284c7" />
            <stop offset="100%" stopColor="#f59e0b" />
          </linearGradient>
          <radialGradient id="sun-anak" cx="76%" cy="28%" r="48%">
            <stop offset="0%" stopColor="#fef08a" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#fbbf24" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="100%" height="100%" fill="url(#bg-anak)" />
        <rect width="100%" height="100%" fill="url(#sun-anak)" />
        {/* Cheerful sun & rays */}
        <circle cx="244" cy="54" r="24" fill="#fef08a" fillOpacity="0.9" />
        <circle cx="244" cy="54" r="35" fill="none" stroke="#fef08a" strokeWidth="2" strokeDasharray="6 6" strokeOpacity="0.7" />
        {/* Playful rising melody arcs */}
        <path
          d="M12 118 Q86 68 158 106 T310 74"
          fill="none"
          stroke="#ffffff"
          strokeWidth="2.5"
          strokeOpacity="0.65"
        />
        {/* Joyful stars & notes */}
        <text x="30" y="64" fill="#fef08a" fontSize="28" fontWeight="800">
          ♫
        </text>
        <text x="90" y="48" fill="#ffffff" fontSize="20" fontWeight="700" opacity="0.9">
          ♪
        </text>
        <text x="148" y="80" fill="#fde68a" fontSize="24" fontWeight="800">
          ♪
        </text>
        {/* Stylized smiling choir silhouettes */}
        <g fill="#0c4a6e" fillOpacity="0.58">
          <circle cx="195" cy="112" r="11" />
          <path d="M179 144 C179 128, 211 128, 211 144 Z" />
          <circle cx="228" cy="105" r="12" />
          <path d="M210 144 C210 124, 246 124, 246 144 Z" />
          <circle cx="261" cy="113" r="11" />
          <path d="M245 144 C245 128, 277 128, 277 144 Z" />
        </g>
        {/* Coastal hills */}
        <path
          d="M0 146 Q92 122 178 144 T320 138 L320 190 L0 190 Z"
          fill="#082f49"
          fillOpacity="0.82"
        />
        <text
          x="18"
          y="162"
          fill="#fde047"
          fontSize="10"
          fontWeight="800"
          letterSpacing="2"
        >
          CERIA · SMPN 2 BIAU
        </text>
        <text x="18" y="180" fill="#ffffff" fontSize="15" fontWeight="800">
          BVUOYO LRIPU · VOKAL ANAK
        </text>
      </svg>
    );
  }

  if (trackId === 'vokal_dewasa') {
    return (
      <svg
        viewBox={viewBox}
        className="w-full h-full object-cover block"
        role="img"
        aria-label="Poster Lagu Bvuoyo Lripu Versi Vokal Dewasa"
      >
        <defs>
          <linearGradient id="bg-dewasa" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#450a0a" />
            <stop offset="50%" stopColor="#7f1d1d" />
            <stop offset="100%" stopColor="#92400e" />
          </linearGradient>
          <radialGradient id="halo-dewasa" cx="72%" cy="40%" r="52%">
            <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#fbbf24" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="100%" height="100%" fill="url(#bg-dewasa)" />
        <rect width="100%" height="100%" fill="url(#halo-dewasa)" />
        {/* Regal woven filigree frame */}
        <rect
          x="10"
          y="10"
          width="300"
          height="170"
          rx="10"
          fill="none"
          stroke="#fcd34d"
          strokeOpacity="0.34"
          strokeWidth="1.2"
        />
        {/* Golden acoustic crest & stylized Songkok Taud / Haruas motif */}
        <g transform="translate(198, 28)">
          <circle cx="44" cy="48" r="42" fill="#fbbf24" fillOpacity="0.16" stroke="#fcd34d" strokeOpacity="0.5" strokeWidth="1.5" />
          {/* Stylized Songkok Taud emblem */}
          <path
            d="M18 58 L26 28 Q44 20 62 28 L70 58 Z"
            fill="#1c1917"
            stroke="#fbbf24"
            strokeWidth="2"
          />
          <path
            d="M22 50 Q44 44 66 50"
            fill="none"
            stroke="#fcd34d"
            strokeWidth="2.4"
          />
          {/* Draped Haruas golden ribbon */}
          <path
            d="M14 68 Q44 58 74 68 Q62 84 44 82 Q26 84 14 68 Z"
            fill="#f59e0b"
            fillOpacity="0.82"
          />
        </g>
        {/* Equalizer vocal bars */}
        <g fill="#fde68a" fillOpacity="0.75">
          <rect x="26" y="76" width="5" height="24" rx="2.5" />
          <rect x="37" y="62" width="5" height="38" rx="2.5" />
          <rect x="48" y="48" width="5" height="52" rx="2.5" />
          <rect x="59" y="68" width="5" height="32" rx="2.5" />
          <rect x="70" y="56" width="5" height="44" rx="2.5" />
          <rect x="81" y="74" width="5" height="26" rx="2.5" />
        </g>
        {/* Bottom dark fade */}
        <path d="M0 138 L320 138 L320 190 L0 190 Z" fill="#1c0606" fillOpacity="0.72" />
        <text
          x="18"
          y="158"
          fill="#fcd34d"
          fontSize="10"
          fontWeight="800"
          letterSpacing="2"
        >
          WARISAN ADAT BUOL
        </text>
        <text x="18" y="176" fill="#ffffff" fontSize="14.5" fontWeight="800">
          BVUOYO LRIPU · VOKAL DEWASA
        </text>
      </svg>
    );
  }

  if (trackId === 'morindo') {
    return (
      <svg
        viewBox={viewBox}
        className="w-full h-full object-cover block"
        role="img"
        aria-label="Poster Lagu Daerah Buol Morindo"
      >
        <defs>
          <linearGradient id="bg-morindo" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#3b0764" />
            <stop offset="46%" stopColor="#be185d" />
            <stop offset="100%" stopColor="#ea580c" />
          </linearGradient>
          <radialGradient id="sunset-morindo" cx="62%" cy="56%" r="48%">
            <stop offset="0%" stopColor="#fef08a" stopOpacity="0.92" />
            <stop offset="50%" stopColor="#fb923c" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#be185d" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="100%" height="100%" fill="url(#bg-morindo)" />
        <rect width="100%" height="100%" fill="url(#sunset-morindo)" />
        {/* Warm coastal setting sun */}
        <circle cx="204" cy="100" r="34" fill="#fde68a" fillOpacity="0.88" />
        {/* Coastal Buol waves */}
        <path
          d="M0 120 Q80 108 160 120 T320 116 L320 190 L0 190 Z"
          fill="#1e1b4b"
          fillOpacity="0.8"
        />
        {/* Golden sun reflection lines on water */}
        <g stroke="#fde68a" strokeLinecap="round" strokeOpacity="0.65">
          <line x1="176" y1="128" x2="232" y2="128" strokeWidth="2.5" />
          <line x1="184" y1="136" x2="224" y2="136" strokeWidth="2" />
          <line x1="192" y1="143" x2="216" y2="143" strokeWidth="1.5" />
        </g>
        {/* Acoustic guitar silhouette on left */}
        <g transform="translate(26, 22) rotate(-14 30 60)" fill="#fff7ed" fillOpacity="0.9">
          <rect x="26" y="0" width="7" height="54" rx="3" />
          <ellipse cx="29.5" cy="66" rx="18" ry="16" />
          <ellipse cx="29.5" cy="90" rx="23" ry="20" />
          <circle cx="29.5" cy="76" r="7" fill="#7c2d12" />
        </g>
        <text x="112" y="54" fill="#fde68a" fontSize="22" fontWeight="700" opacity="0.88">
          ♪
        </text>
        <text x="266" y="48" fill="#fbcfe8" fontSize="20" fontWeight="700" opacity="0.85">
          ♫
        </text>
        <text
          x="18"
          y="160"
          fill="#fdba74"
          fontSize="10"
          fontWeight="800"
          letterSpacing="2.4"
        >
          LAGU DAERAH BUOL
        </text>
        <text x="18" y="179" fill="#ffffff" fontSize="18" fontWeight="900" letterSpacing="1">
          MORINDO
        </text>
      </svg>
    );
  }

  // Track 5: Gigile — Emerald twilight, acoustic guitar, Buol hills & warm gold lanterns
  if (trackId === 'gigile') {
    return (
    <svg
      viewBox={viewBox}
      className="w-full h-full object-cover block"
      role="img"
      aria-label="Poster Lagu Daerah Buol Gigile"
    >
      <defs>
        <linearGradient id="bg-gigile" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#022c22" />
          <stop offset="48%" stopColor="#0f766e" />
          <stop offset="100%" stopColor="#b45309" />
        </linearGradient>
        <radialGradient id="glow-gigile" cx="76%" cy="38%" r="54%">
          <stop offset="0%" stopColor="#fde047" stopOpacity="0.62" />
          <stop offset="55%" stopColor="#34d399" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#022c22" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="100%" height="100%" fill="url(#bg-gigile)" />
      <rect width="100%" height="100%" fill="url(#glow-gigile)" />
      {/* Decorative diamond border */}
      <path
        d="M0 14 L18 6 L36 14 L54 6 L72 14 L90 6 L108 14 L126 6 L144 14 L162 6 L180 14 L198 6 L216 14 L234 6 L252 14 L270 6 L288 14 L306 6 L324 14 L342 6 L360 14 L378 6 L396 14 L414 6 L432 14 L450 6 L468 14"
        fill="none"
        stroke="#fcd34d"
        strokeOpacity="0.34"
        strokeWidth="1.5"
      />
      {/* Sparkling lantern stars */}
      <circle cx="72" cy="36" r="2.2" fill="#fef08a" />
      <circle cx="144" cy="28" r="1.8" fill="#a7f3d0" />
      <circle cx="212" cy="42" r="2.5" fill="#fde68a" />
      <circle cx="288" cy="26" r="2" fill="#ffffff" />
      {/* Rhythmic percussion & melody rings on right */}
      <g transform={isWide ? 'translate(348, 86)' : 'translate(232, 84)'}>
        <circle cx="0" cy="0" r="56" fill="#fbbf24" fillOpacity="0.14" stroke="#fde68a" strokeWidth="1.6" strokeOpacity="0.55" />
        <circle cx="0" cy="0" r="39" fill="#064e3b" fillOpacity="0.72" stroke="#34d399" strokeWidth="1.8" strokeOpacity="0.78" />
        {/* Acoustic guitar rosette & strings */}
        <circle cx="0" cy="0" r="17" fill="#022c22" stroke="#fbbf24" strokeWidth="2.4" strokeDasharray="4 2" />
        <line x1="-6" y1="-52" x2="-6" y2="52" stroke="#fef3c7" strokeWidth="1.1" strokeOpacity="0.72" />
        <line x1="-2" y1="-54" x2="-2" y2="54" stroke="#fef3c7" strokeWidth="1.1" strokeOpacity="0.82" />
        <line x1="2" y1="-54" x2="2" y2="54" stroke="#fef3c7" strokeWidth="1.1" strokeOpacity="0.82" />
        <line x1="6" y1="-52" x2="6" y2="52" stroke="#fef3c7" strokeWidth="1.1" strokeOpacity="0.72" />
      </g>
      {/* Flowing musical waves */}
      <path
        d={
          isWide
            ? 'M-10 116 C82 72, 168 136, 252 88 C310 56, 375 104, 470 72'
            : 'M-10 118 C65 78, 128 138, 198 92 C242 66, 278 102, 330 76'
        }
        fill="none"
        stroke="#fde68a"
        strokeWidth="2.6"
        strokeOpacity="0.85"
      />
      <text x="24" y="64" fill="#fde047" fontSize="26" fontWeight="800">
        ♫
      </text>
      <text x="68" y="84" fill="#6ee7b7" fontSize="20" fontWeight="700">
        ♪
      </text>
      {/* Buol hillside silhouette */}
      <path
        d={
          isWide
            ? 'M0 128 Q115 104 230 124 T460 118 L460 176 L0 176 Z'
            : 'M0 134 Q82 112 166 134 T320 126 L320 190 L0 190 Z'
        }
        fill="#022c22"
        fillOpacity="0.84"
      />
      <text
        x="22"
        y={isWide ? '138' : '156'}
        fill="#6ee7b7"
        fontSize="10.5"
        fontWeight="800"
        letterSpacing="2.4"
      >
        LAGU DAERAH KABUPATEN BUOL
      </text>
      <text
        x="22"
        y={isWide ? '162' : '178'}
        fill="#ffffff"
        fontSize={isWide ? '24' : '19'}
        fontWeight="900"
        letterSpacing="1.6"
      >
        GIGILE
      </text>
    </svg>
    );
  }

  // Custom teacher-uploaded track poster (Vinyl & Studio Waves)
  const displayTitle = track.shortLabel.toUpperCase().slice(0, 24);
  const displayBadge = (track.badge || 'LAGU KUSTOM').toUpperCase().slice(0, 24);
  return (
    <svg
      viewBox={viewBox}
      className="w-full h-full object-cover block"
      role="img"
      aria-label={`Poster Lagu Kustom ${track.title}`}
    >
      <defs>
        <linearGradient id={`bg-custom-${track.number}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#0f172a" />
          <stop offset="50%" stopColor="#1e1b4b" />
          <stop offset="100%" stopColor="#0e7490" />
        </linearGradient>
        <radialGradient id={`glow-custom-${track.number}`} cx="74%" cy="42%" r="52%">
          <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.48" />
          <stop offset="60%" stopColor="#f59e0b" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#0f172a" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="100%" height="100%" fill={`url(#bg-custom-${track.number})`} />
      <rect width="100%" height="100%" fill={`url(#glow-custom-${track.number})`} />
      {/* Vinyl disc graphic */}
      <g transform={isWide ? 'translate(352, 86)' : 'translate(234, 82)'}>
        <circle cx="0" cy="0" r="52" fill="#020617" stroke="#38bdf8" strokeWidth="1.8" strokeOpacity="0.65" />
        <circle cx="0" cy="0" r="38" fill="none" stroke="#94a3b8" strokeWidth="1" strokeOpacity="0.35" />
        <circle cx="0" cy="0" r="28" fill="none" stroke="#94a3b8" strokeWidth="1" strokeOpacity="0.3" />
        <circle cx="0" cy="0" r="17" fill="#f59e0b" />
        <circle cx="0" cy="0" r="4.5" fill="#0f172a" />
      </g>
      {/* Equalizer bars */}
      <g fill="#7dd3fc" fillOpacity="0.72">
        <rect x="24" y="64" width="6" height="32" rx="3" />
        <rect x="36" y="46" width="6" height="50" rx="3" />
        <rect x="48" y="56" width="6" height="40" rx="3" />
        <rect x="60" y="38" width="6" height="58" rx="3" />
        <rect x="72" y="52" width="6" height="44" rx="3" />
        <rect x="84" y="68" width="6" height="28" rx="3" />
      </g>
      <path
        d={isWide ? 'M0 124 L460 124 L460 176 L0 176 Z' : 'M0 134 L320 134 L320 190 L0 190 Z'}
        fill="#020617"
        fillOpacity="0.78"
      />
      <text
        x="20"
        y={isWide ? '142' : '156'}
        fill="#fbbf24"
        fontSize="10"
        fontWeight="800"
        letterSpacing="2"
      >
        {displayBadge} · KOLEKSI GURU
      </text>
      <text
        x="20"
        y={isWide ? '164' : '178'}
        fill="#ffffff"
        fontSize={isWide ? '18' : '15'}
        fontWeight="900"
      >
        {displayTitle}
      </text>
    </svg>
  );
};

export const MusicPlaylistPanel: React.FC<MusicPlaylistPanelProps> = ({
  isOpen,
  tracks,
  activeTrackId,
  isPlaying,
  onSelectTrack,
  onStopMusic,
  onClose,
}) => {
  if (!isOpen) return null;

  const hasOddLastCard = tracks.length % 2 === 1;

  return (
    <div
      role="dialog"
      aria-label="Daftar Lagu Daerah Kabupaten Buol"
      className="w-full h-full bg-slate-950/92 backdrop-blur-md border border-amber-400/35 rounded-2xl shadow-2xl flex flex-col overflow-hidden pointer-events-auto"
    >
      {/* Header */}
      <div className="px-4 py-3 border-b border-slate-800/90 bg-gradient-to-r from-slate-900/95 via-amber-950/35 to-slate-900/95 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-400/45 flex items-center justify-center shrink-0">
            <Music className="w-4.5 h-4.5 text-amber-300" />
          </div>
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-extrabold text-white tracking-tight truncate">
              Daftar Lagu Daerah Buol
            </h2>
            <p className="text-[11px] text-amber-200/80 truncate">
              {tracks.length} Lagu · Ucapkan judul atau klik poster untuk memutar
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {isPlaying && (
            <button
              type="button"
              onClick={onStopMusic}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/45 text-rose-200 text-xs font-bold transition-colors cursor-pointer"
              title="Hentikan lagu yang sedang diputar"
            >
              <Square className="w-3 h-3 fill-current" />
              <span>Stop</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup daftar lagu"
            className="w-8 h-8 rounded-lg bg-slate-800/90 hover:bg-slate-700 border border-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Poster Grid */}
      <div className="flex-1 min-h-0 overflow-y-auto p-3 sm:p-3.5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {tracks.map((track, idx) => {
            const isThisPlaying = isPlaying && activeTrackId === track.id;
            const isFeaturedWide = hasOddLastCard && idx === tracks.length - 1;

            return (
              <button
                key={track.id}
                type="button"
                onClick={() => onSelectTrack(track.id)}
                className={`group relative text-left rounded-xl overflow-hidden border transition-all cursor-pointer flex flex-col ${
                  isFeaturedWide ? 'sm:col-span-2' : ''
                } ${
                  isThisPlaying
                    ? 'bg-amber-500/15 border-amber-400 shadow-lg shadow-amber-500/15 ring-1 ring-amber-400/50'
                    : 'bg-slate-900/90 hover:bg-slate-800/95 border-slate-800 hover:border-amber-400/55'
                }`}
              >
                {/* Illustrated Song Poster */}
                <div
                  className={`relative w-full overflow-hidden bg-slate-900 ${
                    isFeaturedWide ? 'h-32 sm:h-36' : 'h-28 sm:h-32'
                  }`}
                >
                  <SongPosterArtwork track={track} isWide={isFeaturedWide} />

                  {/* Track Number Badge */}
                  <span className="absolute top-2 left-2 inline-flex items-center justify-center px-2 py-0.5 rounded-md bg-slate-950/80 border border-white/20 text-[11px] font-black text-amber-300 tracking-wide tabular-nums">
                    {String(track.number).padStart(2, '0')}
                  </span>

                  {/* Status / Action Overlay */}
                  <span
                    className={`absolute top-2 right-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-extrabold border ${
                      isThisPlaying
                        ? 'bg-amber-500 text-slate-950 border-amber-200'
                        : 'bg-slate-950/75 text-slate-100 border-white/20 group-hover:bg-amber-500 group-hover:text-slate-950 group-hover:border-amber-200 transition-colors'
                    }`}
                  >
                    {isThisPlaying ? (
                      <>
                        <Volume2 className="w-3 h-3" />
                        <span>Diputar</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3 h-3 fill-current" />
                        <span>Putar</span>
                      </>
                    )}
                  </span>
                </div>

                {/* Song Metadata Footer */}
                <div className="p-2.5 sm:p-3 flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-xs sm:text-sm font-extrabold text-white truncate">
                        {track.shortLabel}
                      </span>
                      {track.id === 'gigile' && (
                        <span className="px-1.5 py-0.5 rounded bg-emerald-500/25 border border-emerald-400/45 text-[9px] font-black text-emerald-200 uppercase tracking-wider shrink-0">
                          Baru
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5 line-clamp-2 leading-snug">
                      {track.description}
                    </p>
                  </div>

                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border transition-colors ${
                      isThisPlaying
                        ? 'bg-amber-400/20 border-amber-400/60 text-amber-300'
                        : 'bg-slate-800/90 border-slate-700 text-slate-300 group-hover:bg-amber-500/20 group-hover:border-amber-400/50 group-hover:text-amber-200'
                    }`}
                  >
                    {isThisPlaying ? (
                      <Disc3 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Concise Bottom Voice Hint */}
      <div className="px-4 py-2.5 border-t border-slate-800/90 bg-slate-900/90 flex items-center justify-between gap-2 shrink-0">
        <span className="text-[11px] text-slate-300 truncate">
          Sebutkan judul lagu (mis. <strong className="text-amber-300">&ldquo;Gigile&rdquo;</strong>,{' '}
          <strong className="text-amber-300">&ldquo;Morindo&rdquo;</strong>, atau nomor{' '}
          <strong className="text-amber-300">1–{tracks.length}</strong>)
        </span>
        <span className="text-[10px] font-bold text-slate-400 shrink-0">
          JOE &amp; JORA Siap Joget
        </span>
      </div>
    </div>
  );
};
