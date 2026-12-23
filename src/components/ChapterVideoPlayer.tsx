import React, { useEffect, useRef, useState } from 'react';
import {
  ExternalLink,
  Film,
  Link2,
  Loader2,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Youtube,
} from 'lucide-react';
import type { ChapterData, ChapterVideoMeta } from '../data/curriculum';

interface VerifiedChapterVideo {
  videoId: string;
  title: string;
  author: string;
  url: string;
  thumbnailUrl: string;
}

interface ChapterVideoPlayerProps {
  chapter: ChapterData;
  videoMeta: ChapterVideoMeta;
  playYouTubeSignal?: number;
  requestedVideoIndex?: number;
  isVideoFullscreen?: boolean;
  onSetVideoFullscreen?: (fs: boolean) => void;
}

const clientVideoCache = new Map<string, VerifiedChapterVideo[]>();

function parseYouTubeIdFromUrl(raw: string): string | null {
  const input = raw.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(input)) return input;
  const patterns = [
    /(?:youtube\.com\/watch\?[^\s]*v=)([a-zA-Z0-9_-]{11})/,
    /(?:youtu\.be\/)([a-zA-Z0-9_-]{11})/,
    /(?:youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/,
    /(?:youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/,
  ];
  for (const re of patterns) {
    const m = input.match(re);
    if (m?.[1]) return m[1];
  }
  return null;
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
      if (lines.length >= maxLines) break;
    } else {
      current = test;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

export const ChapterVideoPlayer: React.FC<ChapterVideoPlayerProps> = ({
  chapter,
  videoMeta,
  playYouTubeSignal = 0,
  requestedVideoIndex = 0,
  isVideoFullscreen = false,
  onSetVideoFullscreen,
}) => {
  const [playerMode, setPlayerMode] = useState<'youtube' | 'animasi'>('youtube');
  const [videos, setVideos] = useState<VerifiedChapterVideo[]>([]);
  const [selectedVideoIdx, setSelectedVideoIdx] = useState(0);
  const [loadingVideos, setLoadingVideos] = useState(false);
  const [customUrl, setCustomUrl] = useState('');
  const [customVideoId, setCustomVideoId] = useState<string | null>(null);
  const [showCustomInput, setShowCustomInput] = useState(false);
  const [customError, setCustomError] = useState<string | null>(null);
  const [autoplayEnabled, setAutoplayEnabled] = useState(false);
  const [playNonce, setPlayNonce] = useState(0);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const lastSignalRef = useRef<number>(0);

  // Built-in 16:9 Animated Motion Video state
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isPlayingAnim, setIsPlayingAnim] = useState(true);
  const [animProgress, setAnimProgress] = useState(0); // 0..1
  const animProgressRef = useRef(0);
  const isPlayingRef = useRef(true);

  const TOTAL_ANIM_DURATION = 30; // 30 seconds across 5 crisp animated scenes

  useEffect(() => {
    isPlayingRef.current = isPlayingAnim;
  }, [isPlayingAnim]);

  // Respond immediately to Robot JOE's voice command "Putar video YouTube"
  useEffect(() => {
    if (playYouTubeSignal <= 0 || playYouTubeSignal === lastSignalRef.current) return;
    lastSignalRef.current = playYouTubeSignal;
    setPlayerMode('youtube');
    setAutoplayEnabled(true);
    setPlayNonce((n) => n + 1);
    if (requestedVideoIndex >= 0 && videos.length > 0) {
      setSelectedVideoIdx(Math.min(videos.length - 1, requestedVideoIndex));
    }
    // Also poke existing YouTube iframe via postMessage API if already mounted
    try {
      iframeRef.current?.contentWindow?.postMessage(
        JSON.stringify({ event: 'command', func: 'playVideo', args: [] }),
        '*'
      );
    } catch {
      // iframe remount via playNonce handles autoplay cleanly
    }
  }, [playYouTubeSignal, requestedVideoIndex, videos.length]);

  // Reset per chapter & fetch verified YouTube educational videos automatically
  useEffect(() => {
    setSelectedVideoIdx(0);
    setCustomVideoId(null);
    setCustomUrl('');
    setCustomError(null);
    animProgressRef.current = 0;
    setAnimProgress(0);
    setIsPlayingAnim(true);

    const cacheKey = `${chapter.id}-k${chapter.grade}`;
    if (clientVideoCache.has(cacheKey)) {
      const cached = clientVideoCache.get(cacheKey) ?? [];
      setVideos(cached);
      setPlayerMode(cached.length > 0 || playYouTubeSignal > 0 ? 'youtube' : 'animasi');
      return;
    }

    let cancelled = false;
    const fetchVideos = async () => {
      setLoadingVideos(true);
      try {
        const res = await fetch('/api/chapter-videos', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chapterId: chapter.id,
            chapterTitle: chapter.title,
            grade: chapter.grade,
            element: chapter.element,
          }),
        });
        const data = (await res.json()) as { videos?: VerifiedChapterVideo[] };
        if (cancelled) return;
        const found = Array.isArray(data.videos) ? data.videos : [];
        clientVideoCache.set(cacheKey, found);
        setVideos(found);
        // Automatically show YouTube if verified videos found, otherwise instant built-in animated video
        setPlayerMode(found.length > 0 ? 'youtube' : 'animasi');
      } catch {
        if (!cancelled) {
          setVideos([]);
          setPlayerMode('animasi');
        }
      } finally {
        if (!cancelled) setLoadingVideos(false);
      }
    };

    void fetchVideos();
    return () => {
      cancelled = true;
    };
  }, [chapter.element, chapter.grade, chapter.id, chapter.title]);

  const handleRefreshYouTube = async () => {
    setLoadingVideos(true);
    try {
      const res = await fetch('/api/chapter-videos', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chapterId: chapter.id,
          chapterTitle: chapter.title,
          grade: chapter.grade,
          element: chapter.element,
          forceRefresh: true,
        }),
      });
      const data = (await res.json()) as { videos?: VerifiedChapterVideo[] };
      const found = Array.isArray(data.videos) ? data.videos : [];
      clientVideoCache.set(`${chapter.id}-k${chapter.grade}`, found);
      setVideos(found);
      setSelectedVideoIdx(0);
      if (found.length > 0) setPlayerMode('youtube');
    } catch {
      // keep existing fallback
    } finally {
      setLoadingVideos(false);
    }
  };

  const handleApplyCustomUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const id = parseYouTubeIdFromUrl(customUrl);
    if (!id) {
      setCustomError('Masukkan tautan YouTube yang valid (mis. https://youtu.be/...).');
      return;
    }
    setCustomError(null);
    setCustomVideoId(id);
    setPlayerMode('youtube');
    setShowCustomInput(false);
  };

  // Built-in 16:9 HTML5 Canvas Animated Classroom Video Explainer
  useEffect(() => {
    if (playerMode !== 'animasi') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTs = performance.now();

    const scenes =
      Array.isArray(videoMeta.scenes) && videoMeta.scenes.length > 0
        ? videoMeta.scenes
        : [
            {
              badge: `KELAS ${chapter.grade} · BAB ${chapter.chapterNumber}`,
              heading: chapter.title,
              caption: videoMeta.focusObservation || chapter.title,
            },
          ];
    const sceneCount = scenes.length;

    const drawFrame = (now: number) => {
      const dt = Math.max(0, Math.min(0.05, (now - lastTs) / 1000));
      lastTs = now;

      if (isPlayingRef.current) {
        animProgressRef.current = Math.max(0, animProgressRef.current + dt / TOTAL_ANIM_DURATION);
        if (animProgressRef.current >= 1) {
          animProgressRef.current = 0; // loop smoothly for classroom viewing
        }
        setAnimProgress(animProgressRef.current);
      }

      const progress = Math.max(0, Math.min(0.999999, animProgressRef.current));
      const exactScene = progress * sceneCount;
      const sceneIdx = Math.max(0, Math.min(sceneCount - 1, Math.floor(exactScene)));
      const localT = Math.max(0, Math.min(1, exactScene - sceneIdx)); // 0..1 within current scene
      const scene = scenes[sceneIdx] ?? scenes[0];
      if (!scene) return;

      const W = 960;
      const H = 540;

      // Dynamic rich royal cobalt & sapphire gradient backdrop
      const grad = ctx.createLinearGradient(0, 0, W, H);
      grad.addColorStop(0, '#091a42');
      grad.addColorStop(0.55, '#133688');
      grad.addColorStop(1, '#0b2256');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      // Gentle animated kinetic circles / light rings in background
      const tSec = now * 0.001;
      ctx.save();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
      ctx.lineWidth = 2;
      for (let r = 0; r < 3; r++) {
        const radius = 140 + r * 95 + Math.sin(tSec * 1.1 + r) * 14;
        ctx.beginPath();
        ctx.arc(W * 0.82, H * 0.28, radius, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();

      // Subtle floating golden particles
      ctx.save();
      for (let p = 0; p < 12; p++) {
        const px = ((p * 97 + tSec * 22) % (W + 40)) - 20;
        const py = 70 + ((p * 63) % (H - 140)) + Math.sin(tSec * 1.5 + p) * 12;
        ctx.fillStyle = p % 2 === 0 ? 'rgba(251, 191, 36, 0.25)' : 'rgba(56, 189, 248, 0.25)';
        ctx.beginPath();
        ctx.arc(px, py, 3 + (p % 3), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // Top classroom header strip
      ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.fillRect(0, 0, W, 62);
      ctx.fillStyle = '#bae6fd';
      ctx.font = '700 18px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText('VIDEO ANIMASI PEMBELAJARAN · SMPN 2 BIAU', 44, 38);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#fde047';
      ctx.font = '600 17px "JetBrains Mono", monospace';
      ctx.fillText(`ADEGAN ${sceneIdx + 1} / ${sceneCount}`, W - 44, 38);
      ctx.textAlign = 'left';

      // Smooth fade-in & slight slide-up transition per scene
      const enterAlpha = Math.min(1, localT * 4.5);
      const exitAlpha = localT > 0.9 ? Math.max(0, (1 - localT) * 10) : 1;
      const alpha = Math.min(enterAlpha, exitAlpha);
      const slideOffset = (1 - Math.min(1, localT * 4.5)) * 22;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(0, slideOffset);

      // Scene Badge Accent Bar
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.roundRect(44, 108, 10, 34, 5);
      ctx.fill();

      ctx.fillStyle = '#fde68a';
      ctx.font = '700 22px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillText(scene.badge, 68, 132);

      // Main Scene Heading
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 40px "Plus Jakarta Sans", system-ui, sans-serif';
      const titleLines = wrapCanvasText(ctx, scene.heading, W - 120, 2);
      titleLines.forEach((line, i) => {
        ctx.fillText(line, 44, 198 + i * 50);
      });

      // Explanatory Narration Card
      const cardY = titleLines.length > 1 ? 286 : 244;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.64)';
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(44, cardY, W - 88, 168, 18);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#e2e8f0';
      ctx.font = '500 23px "DM Sans", system-ui, sans-serif';
      const captionLines = wrapCanvasText(ctx, scene.caption, W - 144, 4);
      captionLines.forEach((line, i) => {
        ctx.fillText(line, 72, cardY + 46 + i * 34);
      });

      ctx.restore();

      // Bottom Scene Progress Indicator Dots / Timeline
      const barY = H - 36;
      const segW = (W - 88 - (sceneCount - 1) * 10) / sceneCount;
      for (let i = 0; i < sceneCount; i++) {
        const sx = 44 + i * (segW + 10);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.18)';
        ctx.beginPath();
        ctx.roundRect(sx, barY, segW, 7, 4);
        ctx.fill();

        const fillRatio = i < sceneIdx ? 1 : i === sceneIdx ? localT : 0;
        if (fillRatio > 0) {
          ctx.fillStyle = '#38bdf8';
          ctx.beginPath();
          ctx.roundRect(sx, barY, segW * fillRatio, 7, 4);
          ctx.fill();
        }
      }

      rafId = requestAnimationFrame(drawFrame);
    };

    rafId = requestAnimationFrame(drawFrame);
    return () => cancelAnimationFrame(rafId);
  }, [playerMode, videoMeta.scenes]);

  const activeVideo = customVideoId
    ? {
        videoId: customVideoId,
        title: `Video Pilihan Guru — ${chapter.title}`,
        author: 'Tautan YouTube Guru',
        url: `https://www.youtube.com/watch?v=${customVideoId}`,
        thumbnailUrl: '',
      }
    : videos[selectedVideoIdx] ?? null;

  const youtubeSearchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(
    videoMeta.searchQuery
  )}`;

  return (
    <div className="space-y-4">
      {/* Player Source Switcher & Custom URL Controls */}
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 border border-slate-200 flex-wrap max-w-full">
          <button
            type="button"
            onClick={() => setPlayerMode('youtube')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              playerMode === 'youtube'
                ? 'bg-sky-700 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Youtube className="w-3.5 h-3.5" />
            <span>Video YouTube</span>
          </button>
          <button
            type="button"
            onClick={() => setPlayerMode('animasi')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              playerMode === 'animasi'
                ? 'bg-sky-700 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Film className="w-3.5 h-3.5" />
            <span>Video Animasi Kelas</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowCustomInput((v) => !v)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer"
          >
            <Link2 className="w-3.5 h-3.5" />
            <span>Tempel Link YouTube</span>
          </button>

          {playerMode === 'youtube' && (
            <button
              type="button"
              onClick={() => void handleRefreshYouTube()}
              disabled={loadingVideos}
              title="Cari ulang rekomendasi video YouTube untuk bab ini"
              className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 disabled:opacity-50 transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingVideos ? 'animate-spin' : ''}`} />
            </button>
          )}
        </div>
      </div>

      {/* Optional Custom YouTube URL Input */}
      {showCustomInput && (
        <form
          onSubmit={handleApplyCustomUrl}
          className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-2"
        >
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <input
              type="text"
              value={customUrl}
              onChange={(e) => setCustomUrl(e.target.value)}
              placeholder="Tempel tautan YouTube (mis. https://www.youtube.com/watch?v=...)"
              className="flex-1 min-w-0 px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
            <button
              type="submit"
              className="px-3.5 py-1.5 rounded-lg bg-sky-700 hover:bg-sky-600 text-white text-xs font-semibold whitespace-nowrap cursor-pointer"
            >
              Putar Video
            </button>
          </div>
          {customError && <p className="text-xs text-rose-600 break-words">{customError}</p>}
        </form>
      )}

      {/* 16:9 Projector Video Screen (or Full-Viewport Cinema Fullscreen YouTube Overlay) */}
      {playerMode === 'youtube' ? (
        <div className="space-y-2.5">
          {isVideoFullscreen ? (
            <div className="fixed inset-0 z-50 w-full h-[100dvh] max-w-full overflow-hidden bg-black flex flex-col">
              {/* Thin Fullscreen Cinema Top Bar */}
              <div className="px-3 sm:px-4 py-2.5 bg-slate-950/95 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2 sm:gap-3 shrink-0">
                <div className="flex items-start sm:items-center gap-2 min-w-0 flex-1 text-white">
                  <Youtube className="w-4 h-4 text-rose-500 shrink-0 mt-0.5 sm:mt-0" />
                  <span className="text-xs sm:text-sm font-bold leading-snug break-words">
                    {activeVideo?.title || `Video YouTube · Kelas ${chapter.grade} Bab ${chapter.chapterNumber}`}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap shrink-0">
                  {videos.length > 1 &&
                    !customVideoId &&
                    videos.map((v, idx) => (
                      <button
                        key={v.videoId}
                        type="button"
                        onClick={() => {
                          setSelectedVideoIdx(idx);
                          setAutoplayEnabled(true);
                          setPlayNonce((n) => n + 1);
                        }}
                        className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer ${
                          idx === selectedVideoIdx
                            ? 'bg-sky-600 text-white'
                            : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                        }`}
                      >
                        Video {idx + 1}
                      </button>
                    ))}
                  <button
                    type="button"
                    onClick={() => onSetVideoFullscreen?.(false)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold whitespace-nowrap cursor-pointer"
                  >
                    <Minimize2 className="w-3.5 h-3.5 shrink-0" />
                    <span>Keluar Fullscreen</span>
                  </button>
                </div>
              </div>

              {/* 100% Fullscreen YouTube Embed */}
              <div className="relative flex-1 min-h-0 w-full bg-black">
                {loadingVideos ? (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-slate-200 p-6 text-center">
                    <Loader2 className="w-9 h-9 text-sky-400 animate-spin" />
                    <p className="text-sm font-semibold">
                      Memuat & memutar video pembelajaran YouTube untuk Bab {chapter.chapterNumber}...
                    </p>
                  </div>
                ) : activeVideo ? (
                  <iframe
                    ref={iframeRef}
                    key={`fs-${activeVideo.videoId}-${playNonce}`}
                    src={`https://www.youtube-nocookie.com/embed/${activeVideo.videoId}?rel=0&modestbranding=1&enablejsapi=1&playsinline=1${
                      autoplayEnabled ? '&autoplay=1' : ''
                    }`}
                    title={activeVideo.title}
                    className="w-full h-full border-0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                    allowFullScreen
                  />
                ) : (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-slate-200 p-6 text-center">
                    <Youtube className="w-10 h-10 text-rose-400" />
                    <p className="text-sm font-bold">Video YouTube belum ditemukan otomatis untuk bab ini.</p>
                    <button
                      type="button"
                      onClick={() => onSetVideoFullscreen?.(false)}
                      className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold cursor-pointer"
                    >
                      Kembali ke Slide
                    </button>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="relative aspect-video w-full max-w-4xl mx-auto rounded-xl overflow-hidden bg-slate-950 border border-slate-300 shadow-inner">
              {loadingVideos ? (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 text-slate-300 p-4 text-center">
                  <Loader2 className="w-7 h-7 text-sky-400 animate-spin" />
                  <p className="text-xs font-medium">
                    Mencari video pembelajaran YouTube terverifikasi untuk Bab {chapter.chapterNumber}...
                  </p>
                </div>
              ) : activeVideo ? (
                <iframe
                  ref={iframeRef}
                  key={`${activeVideo.videoId}-${playNonce}`}
                  src={`https://www.youtube-nocookie.com/embed/${activeVideo.videoId}?rel=0&modestbranding=1&enablejsapi=1&playsinline=1${
                    autoplayEnabled ? '&autoplay=1' : ''
                  }`}
                  title={activeVideo.title}
                  className="w-full h-full border-0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
                  allowFullScreen
                />
              ) : (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center text-slate-200">
                <Film className="w-8 h-8 text-sky-400" />
                <div className="space-y-1 max-w-sm">
                  <p className="text-sm font-semibold">
                    Video YouTube belum dimuat otomatis untuk bab ini
                  </p>
                  <p className="text-xs text-slate-400">
                    Anda dapat memutar Video Animasi Kelas secara langsung atau menempel link YouTube pilihan Anda.
                  </p>
                </div>
                <div className="flex items-center gap-2 flex-wrap justify-center">
                  <button
                    type="button"
                    onClick={() => setPlayerMode('animasi')}
                    className="px-3.5 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold cursor-pointer"
                  >
                    Putar Video Animasi Kelas
                  </button>
                  <a
                    href={youtubeSearchUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-semibold"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Cari di YouTube
                  </a>
                </div>
              </div>
            )}
            </div>
          )}

          {/* Video Switcher & Fullscreen Strip (if multiple verified videos found) */}
          {activeVideo && (
            <div className="flex items-start sm:items-center justify-between gap-2 flex-wrap text-xs">
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-slate-900 leading-snug break-words">{activeVideo.title}</p>
                <p className="text-slate-500 leading-snug break-words">{activeVideo.author}</p>
              </div>
              <div className="flex items-center gap-1.5 flex-wrap shrink-0">
                {onSetVideoFullscreen && (
                  <button
                    type="button"
                    onClick={() => {
                      setAutoplayEnabled(true);
                      setPlayNonce((n) => n + 1);
                      onSetVideoFullscreen(true);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer"
                    title="Putar video YouTube layar penuh (Fullscreen)"
                  >
                    <Maximize2 className="w-3 h-3" />
                    <span>Putar Fullscreen</span>
                  </button>
                )}
                {videos.length > 1 &&
                  !customVideoId &&
                  videos.map((v, idx) => (
                    <button
                      key={v.videoId}
                      type="button"
                      onClick={() => setSelectedVideoIdx(idx)}
                      className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                        idx === selectedVideoIdx
                          ? 'bg-sky-700 text-white'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      Video {idx + 1}
                    </button>
                  ))}
                <a
                  href={activeVideo.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium"
                  title="Buka video di tab baru"
                >
                  <ExternalLink className="w-3 h-3" />
                  YouTube
                </a>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Built-in 16:9 Animated Classroom Motion Video (100% Reliable Offline/Firewall-Safe) */
        <div className="space-y-2.5">
          <div className="relative aspect-video w-full max-w-4xl mx-auto rounded-xl overflow-hidden bg-slate-950 border border-slate-300 shadow-inner">
            <canvas
              ref={canvasRef}
              width={960}
              height={540}
              className="w-full h-full block object-contain"
            />
          </div>

          {/* Playback Controls for Built-in Motion Video */}
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 sm:gap-3 px-3 py-2 rounded-lg bg-slate-100 border border-slate-200">
            <button
              type="button"
              onClick={() => setIsPlayingAnim((p) => !p)}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-sky-700 hover:bg-sky-600 text-white text-xs font-semibold cursor-pointer shrink-0"
            >
              {isPlayingAnim ? (
                <>
                  <Pause className="w-3.5 h-3.5" />
                  Jeda
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" />
                  Putar
                </>
              )}
            </button>

            <input
              type="range"
              min={0}
              max={1000}
              value={Math.round(animProgress * 1000)}
              onChange={(e) => {
                const next = Number(e.target.value) / 1000;
                animProgressRef.current = next;
                setAnimProgress(next);
              }}
              aria-label="Garis waktu video animasi"
              className="flex-1 accent-sky-700 cursor-pointer"
            />

            <span className="text-xs font-mono tabular-nums text-slate-600 shrink-0">
              {Math.round(animProgress * TOTAL_ANIM_DURATION)}d / {TOTAL_ANIM_DURATION}d
            </span>

            <button
              type="button"
              onClick={() => {
                animProgressRef.current = 0;
                setAnimProgress(0);
                setIsPlayingAnim(true);
              }}
              title="Ulangi dari awal"
              className="p-1.5 rounded-md bg-white border border-slate-200 text-slate-700 hover:bg-slate-200 cursor-pointer shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Guided Classroom Viewing Focus Card */}
      <div className="rounded-xl bg-sky-50 border border-sky-200 p-3.5 sm:p-4 space-y-1">
        <p className="text-xs font-bold text-sky-800 break-words">Fokus Pengamatan Siswa Saat Menonton</p>
        <p className="text-xs sm:text-sm text-slate-700 leading-relaxed break-words">{videoMeta.focusObservation}</p>
      </div>
    </div>
  );
};
