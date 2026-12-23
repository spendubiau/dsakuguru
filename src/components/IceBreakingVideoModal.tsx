import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Film,
  Play,
  X,
} from 'lucide-react';
import {
  ICE_BREAKING_VIDEOS,
  ICE_BREAKING_VIDEO_CATEGORIES,
  getYoutubeEmbedUrl,
  getYoutubeThumbnailUrl,
  type IceBreakingVideoCategory,
  type IceBreakingVideoItem,
} from '../data/iceBreakingVideos';

export interface IceBreakingScrollCommand {
  direction: 'up' | 'down' | 'top' | 'bottom';
  nonce: number;
}

interface IceBreakingVideoModalProps {
  isOpen: boolean;
  activeVideoId: string | null;
  scrollCommand: IceBreakingScrollCommand | null;
  onSelectVideo: (video: IceBreakingVideoItem) => void;
  onBackToGrid: () => void;
  onClose: () => void;
}

const PosterArtworkBackdrop: React.FC<{ video: IceBreakingVideoItem }> = ({ video }) => {
  const { from, via, to, accent } = video.palette;
  const gradId = `ibv-grad-${video.number}`;

  return (
    <svg
      viewBox="0 0 320 180"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className="absolute inset-0 w-full h-full"
    >
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={from} />
          <stop offset="52%" stopColor={via} />
          <stop offset="100%" stopColor={to} />
        </linearGradient>
      </defs>
      <rect width="320" height="180" fill={`url(#${gradId})`} />

      {video.motif === 'rays' && (
        <g opacity="0.22" fill={accent}>
          <polygon points="160,90 0,0 70,0" />
          <polygon points="160,90 140,0 210,0" />
          <polygon points="160,90 270,0 320,40" />
          <polygon points="160,90 320,110 320,180" />
          <polygon points="160,90 120,180 40,180" />
        </g>
      )}
      {video.motif === 'waves' && (
        <g fill="none" stroke={accent} strokeWidth="2.5" opacity="0.26">
          <path d="M0 125 Q80 85 160 125 T320 125" />
          <path d="M0 145 Q80 105 160 145 T320 145" />
          <path d="M0 55 Q80 25 160 55 T320 55" />
        </g>
      )}
      {video.motif === 'rings' && (
        <g fill="none" stroke={accent} opacity="0.24">
          <circle cx="265" cy="40" r="32" strokeWidth="2" />
          <circle cx="265" cy="40" r="56" strokeWidth="1.5" />
          <circle cx="265" cy="40" r="82" strokeWidth="1" />
        </g>
      )}
      {video.motif === 'bolts' && (
        <g fill={accent} opacity="0.22">
          <polygon points="245,15 215,82 242,82 222,145 278,66 250,66" />
          <rect x="24" y="138" width="90" height="4" rx="2" />
          <rect x="24" y="148" width="56" height="4" rx="2" />
        </g>
      )}
      {video.motif === 'prism' && (
        <g fill="none" stroke={accent} strokeWidth="2" opacity="0.25">
          <polygon points="255,22 302,102 208,102" />
          <polygon points="255,44 288,100 222,100" />
          <line x1="18" y1="150" x2="140" y2="150" />
        </g>
      )}
      {video.motif === 'pulse' && (
        <g fill="none" stroke={accent} strokeWidth="3" opacity="0.28" strokeLinecap="round">
          <polyline points="12,92 84,92 104,50 126,132 148,70 168,104 196,92 308,92" />
        </g>
      )}
    </svg>
  );
};

interface VideoPosterCardProps {
  video: IceBreakingVideoItem;
  onSelect: (video: IceBreakingVideoItem) => void;
}

const VideoPosterCard: React.FC<VideoPosterCardProps> = ({ video, onSelect }) => {
  const [thumbFailed, setThumbFailed] = useState(false);

  return (
    <button
      type="button"
      onClick={() => onSelect(video)}
      className="group relative text-left rounded-2xl overflow-hidden bg-slate-900 border border-slate-800 hover:border-amber-400/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 transition-transform duration-200 hover:-translate-y-0.5 flex flex-col cursor-pointer"
    >
      {/* 16:9 Cool Poster Frame */}
      <div className="relative aspect-video w-full overflow-hidden bg-slate-950">
        <PosterArtworkBackdrop video={video} />

        {!thumbFailed && (
          <img
            src={getYoutubeThumbnailUrl(video.youtubeId)}
            alt={`Poster Video Ice Breaking ${video.number}: ${video.title}`}
            referrerPolicy="no-referrer"
            loading="lazy"
            onError={() => setThumbFailed(true)}
            className="absolute inset-0 w-full h-full object-cover opacity-82 group-hover:scale-105 transition-transform duration-300"
          />
        )}

        {/* Measured cinema scrim so title & number are crystal clear on projector */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/45 to-slate-950/35"
        />

        {/* Top row: Bold Editorial Number + Play Cue */}
        <div className="absolute top-2.5 inset-x-3 flex items-center justify-between gap-2">
          <span className="font-mono tabular-nums text-lg sm:text-xl font-black tracking-tight text-amber-300 drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]">
            {String(video.number).padStart(2, '0')}
          </span>
          <span className="w-8 h-8 rounded-full bg-amber-400/95 text-slate-950 flex items-center justify-center shadow-lg transition-transform duration-200 group-hover:scale-110">
            <Play className="w-4 h-4 fill-current ml-0.5" />
          </span>
        </div>

        {/* Bottom Poster Title Lockup */}
        <div className="absolute bottom-2.5 inset-x-3 space-y-0.5">
          <p className="text-[11px] font-semibold text-amber-200/95 truncate drop-shadow">
            {video.categoryLabel} · {video.channel}
          </p>
          <h3 className="text-sm sm:text-[15px] font-extrabold text-white leading-snug line-clamp-2 drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)]">
            {video.title}
          </h3>
        </div>
      </div>

      {/* Concise Poster Footer */}
      <div className="px-3 py-2 bg-slate-950/95 border-t border-slate-800/80 flex items-center justify-between gap-2">
        <span className="text-[11px] text-slate-400 truncate">{video.subtitle}</span>
        <span className="text-[11px] font-bold text-amber-300 group-hover:text-amber-200 whitespace-nowrap shrink-0">
          Putar
        </span>
      </div>
    </button>
  );
};

export const IceBreakingVideoModal: React.FC<IceBreakingVideoModalProps> = ({
  isOpen,
  activeVideoId,
  scrollCommand,
  onSelectVideo,
  onBackToGrid,
  onClose,
}) => {
  const [activeCategory, setActiveCategory] = useState<'all' | IceBreakingVideoCategory>('all');
  const [scrollProgress, setScrollProgress] = useState<{ canUp: boolean; canDown: boolean }>({
    canUp: false,
    canDown: true,
  });
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  const filteredVideos = useMemo(() => {
    if (activeCategory === 'all') return ICE_BREAKING_VIDEOS;
    return ICE_BREAKING_VIDEOS.filter((v) => v.category === activeCategory);
  }, [activeCategory]);

  const activeVideo = useMemo(
    () => (activeVideoId ? ICE_BREAKING_VIDEOS.find((v) => v.id === activeVideoId) ?? null : null),
    [activeVideoId]
  );

  const updateScrollAffordance = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    setScrollProgress({
      canUp: el.scrollTop > 24,
      canDown: el.scrollTop + el.clientHeight < el.scrollHeight - 24,
    });
  };

  useEffect(() => {
    if (!isOpen || activeVideo) return;
    const timer = window.setTimeout(updateScrollAffordance, 80);
    return () => window.clearTimeout(timer);
  }, [isOpen, activeVideo, activeCategory]);

  // Execute voice-triggered scroll commands ("scroll ke bawah", "geser ke atas", etc.)
  useEffect(() => {
    if (!isOpen || !scrollCommand || activeVideo) return;
    const el = scrollContainerRef.current;
    if (!el) return;
    const step = Math.max(320, Math.round(el.clientHeight * 0.72));
    if (scrollCommand.direction === 'down') {
      el.scrollBy({ top: step, behavior: 'smooth' });
    } else if (scrollCommand.direction === 'up') {
      el.scrollBy({ top: -step, behavior: 'smooth' });
    } else if (scrollCommand.direction === 'top') {
      el.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (scrollCommand.direction === 'bottom') {
      el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
    }
    const timer = window.setTimeout(updateScrollAffordance, 420);
    return () => window.clearTimeout(timer);
  }, [isOpen, scrollCommand, activeVideo]);

  if (!isOpen) return null;

  const handleManualScroll = (direction: 'up' | 'down') => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const step = Math.max(320, Math.round(el.clientHeight * 0.72));
    el.scrollBy({ top: direction === 'down' ? step : -step, behavior: 'smooth' });
  };

  const activeIndex = activeVideo
    ? ICE_BREAKING_VIDEOS.findIndex((v) => v.id === activeVideo.id)
    : -1;
  const prevVideo =
    activeIndex >= 0
      ? ICE_BREAKING_VIDEOS[(activeIndex - 1 + ICE_BREAKING_VIDEOS.length) % ICE_BREAKING_VIDEOS.length]
      : null;
  const nextVideo =
    activeIndex >= 0
      ? ICE_BREAKING_VIDEOS[(activeIndex + 1) % ICE_BREAKING_VIDEOS.length]
      : null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Ice Breaking Video YouTube"
      className="fixed inset-0 z-50 bg-slate-950/88 backdrop-blur-md flex items-center justify-center p-2 sm:p-4"
    >
      <div className="w-full max-w-[1400px] h-[94vh] rounded-2xl bg-slate-950 border border-slate-800 shadow-2xl flex flex-col overflow-hidden">
        {/* Top Bar */}
        <div className="px-4 sm:px-6 py-3.5 border-b border-slate-800 bg-slate-950 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            {activeVideo ? (
              <button
                type="button"
                onClick={onBackToGrid}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Daftar Poster (14 Video)</span>
              </button>
            ) : (
              <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center shrink-0">
                <Film className="w-5 h-5 text-amber-300" />
              </div>
            )}
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-extrabold text-white truncate">
                {activeVideo
                  ? `${String(activeVideo.number).padStart(2, '0')}. ${activeVideo.title}`
                  : 'Ice Breaking Video · 14 Pilihan Senam & Penyegar Kelas'}
              </h2>
              <p className="text-xs text-slate-400 truncate">
                {activeVideo
                  ? `${activeVideo.categoryLabel} · ${activeVideo.channel} · ${activeVideo.subtitle}`
                  : 'Perintahkan JOE/JORA: "Putar nomor 1–14", sebut judulnya, atau ucapkan "Scroll ke bawah / ke atas".'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {!activeVideo && (
              <div className="hidden sm:flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleManualScroll('up')}
                  disabled={!scrollProgress.canUp}
                  title="Geser daftar video ke atas"
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-35 border border-slate-700 text-slate-200 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                  <span>Ke Atas</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleManualScroll('down')}
                  disabled={!scrollProgress.canDown}
                  title="Geser daftar video ke bawah"
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-35 border border-slate-700 text-slate-200 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                  <span>Ke Bawah</span>
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup Ice Breaking Video"
              className="w-9 h-9 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Mode A: Theater Video Player */}
        {activeVideo ? (
          <div className="flex-1 min-h-0 flex flex-col bg-black">
            <div className="flex-1 min-h-0 relative w-full">
              <iframe
                key={activeVideo.youtubeId}
                src={getYoutubeEmbedUrl(activeVideo.youtubeId)}
                title={activeVideo.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                allowFullScreen
                className="w-full h-full border-0"
              />
            </div>

            {/* Bottom Player Controls */}
            <div className="px-4 sm:px-6 py-3 bg-slate-950 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2">
                {prevVideo && (
                  <button
                    type="button"
                    onClick={() => onSelectVideo(prevVideo)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>
                      {String(prevVideo.number).padStart(2, '0')}. {prevVideo.title}
                    </span>
                  </button>
                )}
                {nextVideo && (
                  <button
                    type="button"
                    onClick={() => onSelectVideo(nextVideo)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <span>
                      Berikutnya: {String(nextVideo.number).padStart(2, '0')}. {nextVideo.title}
                    </span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                )}
              </div>

              <a
                href={activeVideo.youtubeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-sky-300 text-xs font-semibold whitespace-nowrap"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Buka di YouTube</span>
              </a>
            </div>
          </div>
        ) : (
          /* Mode B: Full-Screen 14-Video Poster Gallery */
          <>
            {/* Interactive Filter Tabs */}
            <div className="px-4 sm:px-6 py-2.5 border-b border-slate-800/80 bg-slate-900/50 flex flex-wrap items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-950 border border-slate-800 overflow-x-auto">
                {ICE_BREAKING_VIDEO_CATEGORIES.map((cat) => {
                  const count =
                    cat.id === 'all'
                      ? ICE_BREAKING_VIDEOS.length
                      : ICE_BREAKING_VIDEOS.filter((v) => v.category === cat.id).length;
                  const active = activeCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        setActiveCategory(cat.id);
                        scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-amber-500 text-slate-950'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {cat.label} ({count})
                    </button>
                  );
                })}
              </div>

              <p className="text-xs text-slate-400 hidden lg:block">
                Contoh perintah suara: &ldquo;Putar Ice Breaking Maumere&rdquo; · &ldquo;Putar nomor 14&rdquo; · &ldquo;Skrol ke bawah&rdquo;
              </p>
            </div>

            {/* Scrollable Poster Grid — shows all 14 posters cleanly */}
            <div
              ref={scrollContainerRef}
              onScroll={updateScrollAffordance}
              className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3.5">
                {filteredVideos.map((video) => (
                  <VideoPosterCard
                    key={video.id}
                    video={video}
                    onSelect={onSelectVideo}
                  />
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
