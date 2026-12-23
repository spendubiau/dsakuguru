import React, { useCallback, useEffect, useMemo, useState } from 'react';
import type { QueryDocumentSnapshot } from 'firebase/firestore';
import {
  ArrowLeft,
  GraduationCap,
  Heart,
  Loader2,
  MessageCircle,
  Moon,
  RefreshCw,
  Search,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { useAppThemeMode } from '../lib/themeMode';
import {
  INSPIRATION_CATEGORY_META,
  type InspirationCategory,
  type InspirationComment,
  type InspirationPost,
} from '../data/studentPortal';
import {
  listInspirationComments,
  listInspirationPostsPage,
  toggleLikeInspirationPost,
} from '../lib/studentPortalCloud';

const PANEL_LOGO_URL = '/assets/aistudio/Chibi_Indonesian_Traditional_Couple_ae984812.png';

interface PublicInspirationGalleryViewProps {
  schoolName: string;
  teacherName: string;
  academicYear: string;
  activeSemester: 'Ganjil' | 'Genap';
  onBackToPortal: () => void;
  backLabel?: string;
}

const VISITOR_CODE_STORAGE_KEY = 'smpn2biau_public_visitor_code_v1';

function getOrCreateVisitorCode(): string {
  try {
    const existing = window.localStorage.getItem(VISITOR_CODE_STORAGE_KEY);
    if (existing && /^VIS-[A-Z0-9]{6}$/.test(existing)) return existing;
    const rand = Math.random().toString(36).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6).padEnd(6, 'X');
    const code = `VIS-${rand}`;
    window.localStorage.setItem(VISITOR_CODE_STORAGE_KEY, code);
    return code;
  } catch {
    return 'VIS-PUBLIC';
  }
}

function formatShortDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return iso.slice(0, 10);
  }
}

export const PublicInspirationGalleryView: React.FC<PublicInspirationGalleryViewProps> = ({
  schoolName,
  teacherName,
  academicYear,
  activeSemester,
  onBackToPortal,
  backLabel = 'Beranda',
}) => {
  const { isDay, toggleThemeMode } = useAppThemeMode();
  const visitorCode = useMemo(() => getOrCreateVisitorCode(), []);

  const [posts, setPosts] = useState<InspirationPost[]>([]);
  const [lastDoc, setLastDoc] = useState<QueryDocumentSnapshot | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  const [selectedCategory, setSelectedCategory] = useState<InspirationCategory | 'all'>('all');
  const [selectedClass, setSelectedClass] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Detail modal + comments
  const [activePost, setActivePost] = useState<InspirationPost | null>(null);
  const [commentsByPost, setCommentsByPost] = useState<Record<string, InspirationComment[]>>({});
  const [loadingCommentsId, setLoadingCommentsId] = useState<string | null>(null);

  const loadInitialPosts = useCallback(async () => {
    setIsLoading(true);
    try {
      const page = await listInspirationPostsPage(24, null);
      setPosts(page.posts);
      setLastDoc(page.lastDoc);
      setHasMore(page.hasMore);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadInitialPosts();
  }, [loadInitialPosts]);

  const handleLoadMore = async () => {
    if (!hasMore || !lastDoc || isLoadingMore) return;
    setIsLoadingMore(true);
    try {
      const page = await listInspirationPostsPage(24, lastDoc);
      setPosts((prev) => {
        const existingIds = new Set(prev.map((p) => p.id));
        const nextItems = page.posts.filter((p) => !existingIds.has(p.id));
        return [...prev, ...nextItems];
      });
      setLastDoc(page.lastDoc);
      setHasMore(page.hasMore);
    } finally {
      setIsLoadingMore(false);
    }
  };

  const availableClasses = useMemo(() => {
    const set = new Set<string>();
    posts.forEach((p) => {
      if (p.className && p.authorRole === 'murid') set.add(p.className);
    });
    return Array.from(set).sort();
  }, [posts]);

  const visiblePosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return posts.filter((post) => {
      if (selectedCategory !== 'all' && post.category !== selectedCategory) return false;
      if (selectedClass !== 'all' && post.className !== selectedClass) return false;
      if (q) {
        const hay = `${post.title} ${post.content} ${post.authorName} ${post.className}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [posts, selectedCategory, selectedClass, searchQuery]);

  const handleLikePost = async (post: InspirationPost) => {
    const updated = await toggleLikeInspirationPost(post, visitorCode);
    setPosts((prev) => prev.map((p) => (p.id === post.id ? updated : p)));
    setActivePost((prev) => (prev && prev.id === post.id ? updated : prev));
  };

  const handleOpenPostDetail = async (post: InspirationPost) => {
    setActivePost(post);
    if (!commentsByPost[post.id]) {
      setLoadingCommentsId(post.id);
      try {
        const list = await listInspirationComments(post.id);
        setCommentsByPost((prev) => ({ ...prev, [post.id]: list }));
      } finally {
        setLoadingCommentsId(null);
      }
    }
  };

  return (
    <div
      className={`min-h-dvh w-full overflow-x-hidden flex flex-col transition-colors duration-300 ${
        isDay ? 'bg-slate-50 text-slate-900' : 'bg-slate-950 text-white'
      }`}
    >
      {/* Sticky Top Header */}
      <header
        className={`sticky top-0 z-30 backdrop-blur-md border-b ${
          isDay
            ? 'bg-white/95 border-slate-200'
            : 'bg-slate-950/92 border-slate-800/90'
        }`}
      >
        <div className="max-w-6xl mx-auto px-3.5 sm:px-6 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={onBackToPortal}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer shrink-0 transition-colors ${
                isDay
                  ? 'bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-700'
                  : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-200'
              }`}
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">{backLabel}</span>
            </button>

            <div className="w-9 h-9 rounded-xl overflow-hidden border border-amber-400/60 bg-white p-0.5 shrink-0">
              <img
                src={PANEL_LOGO_URL}
                alt="JOE & JORA"
                className="w-full h-full object-contain"
              />
            </div>

            <div className="min-w-0">
              <h1 className={`text-sm sm:text-base font-black truncate ${isDay ? 'text-slate-900' : 'text-white'}`}>
                Ruang Inspirasi Murid
              </h1>
              <p className={`text-[11px] truncate ${isDay ? 'text-slate-500' : 'text-slate-400'}`}>
                JOE &amp; JORA · TA {academicYear} ({activeSemester})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleThemeMode}
              title={isDay ? 'Ganti ke Mode Malam' : 'Ganti ke Mode Siang'}
              aria-label={isDay ? 'Ganti ke Mode Malam' : 'Ganti ke Mode Siang'}
              className={`p-2 rounded-xl border cursor-pointer transition-colors ${
                isDay
                  ? 'bg-amber-50 hover:bg-amber-100 border-amber-300 text-amber-700'
                  : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-amber-300'
              }`}
            >
              {isDay ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => void loadInitialPosts()}
              title="Muat Ulang Karya"
              aria-label="Muat Ulang Karya"
              className={`p-2 rounded-xl border cursor-pointer ${
                isDay
                  ? 'bg-slate-100 hover:bg-slate-200 border-slate-200 text-slate-600'
                  : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-300 hover:text-white'
              }`}
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            </button>

            <button
              type="button"
              onClick={onBackToPortal}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-extrabold cursor-pointer transition-colors"
            >
              <GraduationCap className="w-4 h-4" />
              <span className="hidden sm:inline">Masuk Ruang Murid</span>
              <span className="sm:hidden">Login</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-6xl mx-auto px-3.5 sm:px-6 py-5 sm:py-7 space-y-5">
        {/* Editorial Intro Banner */}
        <section className="rounded-2xl bg-gradient-to-br from-slate-900 via-indigo-950/70 to-slate-900 border border-slate-800 p-4 sm:p-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>Galeri Karya &amp; Semangat Belajar Pendidikan Pancasila</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
              Karya Inspirasi Murid {schoolName}
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
              Jelajahi karya proyek, tips belajar, refleksi nilai Pancasila, dan motivasi positif
              yang dibagikan langsung oleh murid kelas 7, 8, dan 9 bimbingan {teacherName}.
            </p>
          </div>

          <div className="text-xs text-slate-400 shrink-0 sm:text-right">
            <div className="text-2xl font-black text-white tabular-nums">{visiblePosts.length}</div>
            <div>Karya Ditampilkan</div>
          </div>
        </section>

        {/* Search & Interactive Category / Class Filter Controls */}
        <section className="space-y-3">
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1 min-w-0">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari judul karya, nama murid, atau kelas..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-900 border border-slate-800 focus:border-sky-400 focus:outline-none text-xs sm:text-sm text-white placeholder:text-slate-500"
              />
            </div>

            {availableClasses.length > 0 && (
              <select
                value={selectedClass}
                onChange={(e) => setSelectedClass(e.target.value)}
                aria-label="Filter Kelas"
                className="px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-800 focus:border-sky-400 focus:outline-none text-xs sm:text-sm font-bold text-slate-200 sm:w-44"
              >
                <option value="all">Semua Kelas</option>
                {availableClasses.map((cls) => (
                  <option key={cls} value={cls}>
                    Kelas {cls}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {(
              [
                { id: 'all', label: 'Semua Karya' },
                { id: 'karya_proyek', label: 'Karya & Proyek' },
                { id: 'tips_belajar', label: 'Tips Belajar' },
                { id: 'refleksi_pancasila', label: 'Refleksi Pancasila' },
                { id: 'motivasi', label: 'Motivasi' },
              ] as const
            ).map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  selectedCategory === cat.id
                    ? 'bg-sky-600 text-white shadow'
                    : 'bg-slate-900 border border-slate-800 text-slate-300 hover:border-slate-600'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </section>

        {/* Gallery Grid */}
        {isLoading && posts.length === 0 ? (
          <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-12 text-center flex flex-col items-center justify-center gap-3 text-slate-400">
            <Loader2 className="w-6 h-6 text-sky-400 animate-spin" />
            <span className="text-sm font-semibold">Memuat karya inspirasi para murid...</span>
          </div>
        ) : visiblePosts.length === 0 ? (
          <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-10 text-center space-y-3">
            <Sparkles className="w-8 h-8 text-amber-400 mx-auto" />
            <div className="text-base font-extrabold text-white">
              {posts.length === 0
                ? 'Belum ada karya inspirasi yang diterbitkan'
                : 'Tidak ada karya yang cocok dengan pencarian'}
            </div>
            <p className="text-xs sm:text-sm text-slate-400 max-w-md mx-auto leading-relaxed">
              {posts.length === 0
                ? 'Murid dapat masuk ke Ruang Murid menggunakan kode rahasia Kartu 3D JOE & JORA untuk mulai membagikan karya proyek dan inspirasi belajar!'
                : 'Coba ubah kata kunci pencarian atau pilih kategori "Semua Karya".'}
            </p>
            {posts.length === 0 && (
              <button
                type="button"
                onClick={onBackToPortal}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs sm:text-sm font-extrabold cursor-pointer mt-1"
              >
                <GraduationCap className="w-4 h-4" />
                <span>Masuk Ruang Murid untuk Berbagi Karya</span>
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {visiblePosts.map((post) => {
                const catMeta = INSPIRATION_CATEGORY_META[post.category];
                const isLiked = post.likedByCodes.includes(visitorCode);

                return (
                  <article
                    key={post.id}
                    className="rounded-2xl bg-slate-900 border border-slate-800 hover:border-slate-700 transition-colors overflow-hidden flex flex-col justify-between shadow-lg"
                  >
                    <div
                      onClick={() => void handleOpenPostDetail(post)}
                      className="cursor-pointer flex-1 flex flex-col"
                    >
                      {post.imageDataUrl && (
                        <div className="w-full h-48 bg-slate-950 border-b border-slate-800 overflow-hidden">
                          <img
                            src={post.imageDataUrl}
                            alt={post.title}
                            loading="lazy"
                            className="w-full h-full object-cover hover:scale-[1.02] transition-transform duration-300"
                          />
                        </div>
                      )}

                      <div className="p-4 space-y-2.5 flex-1 flex flex-col">
                        <div className="text-[11px] font-semibold text-slate-400 flex items-center gap-1.5 flex-wrap">
                          <span className="text-sky-300 font-bold">{catMeta.label}</span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {post.authorRole === 'guru' ? 'Guru' : `Kelas ${post.className}`}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{formatShortDate(post.createdAt)}</span>
                        </div>

                        <h3 className="text-base font-extrabold text-white leading-snug break-words">
                          {post.title}
                        </h3>

                        <p className="text-xs sm:text-sm text-slate-300 leading-relaxed line-clamp-4 whitespace-pre-line break-words flex-1">
                          {post.content}
                        </p>

                        <div className="pt-1 text-xs font-bold text-slate-200 truncate">
                          Oleh {post.authorName}
                        </div>
                      </div>
                    </div>

                    {/* Footer Actions */}
                    <div className="px-4 py-3 border-t border-slate-800/80 bg-slate-950/40 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void handleLikePost(post)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                            isLiked
                              ? 'bg-rose-500/20 border-rose-500/45 text-rose-300'
                              : 'bg-slate-900 border-slate-800 text-slate-300 hover:border-rose-500/40'
                          }`}
                        >
                          <Heart className={`w-3.5 h-3.5 ${isLiked ? 'fill-rose-400' : ''}`} />
                          <span className="tabular-nums">{post.likeCount}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => void handleOpenPostDetail(post)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-slate-900 border border-slate-800 text-slate-300 hover:border-sky-500/40 cursor-pointer"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span className="tabular-nums">{post.commentCount}</span>
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => void handleOpenPostDetail(post)}
                        className="text-xs font-bold text-sky-400 hover:text-sky-300 cursor-pointer"
                      >
                        Lihat Detail
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>

            {hasMore && (
              <div className="text-center pt-2">
                <button
                  type="button"
                  disabled={isLoadingMore}
                  onClick={() => void handleLoadMore()}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs sm:text-sm font-bold text-sky-300 cursor-pointer"
                >
                  {isLoadingMore && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{isLoadingMore ? 'Memuat...' : 'Muat Lebih Banyak Karya'}</span>
                </button>
              </div>
            )}
          </>
        )}
      </main>

      <footer className="text-center py-4 px-4 text-[11px] text-slate-500 border-t border-slate-900">
        {schoolName} · Ruang Inspirasi Murid Pendidikan Pancasila bersama JOE &amp; JORA
      </footer>

      {/* Detail & Comments Modal */}
      {activePost && (
        <div
          onClick={() => setActivePost(null)}
          className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-3 sm:p-5"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[90dvh] rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl overflow-hidden flex flex-col"
          >
            {/* Modal Header */}
            <div className="px-4 sm:px-5 py-3.5 border-b border-slate-800 bg-slate-950 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-xs font-bold text-sky-300">
                  {INSPIRATION_CATEGORY_META[activePost.category].label} ·{' '}
                  {activePost.authorRole === 'guru' ? 'Guru' : `Kelas ${activePost.className}`}
                </div>
                <div className="text-sm font-extrabold text-white truncate">
                  {activePost.authorName} · {formatShortDate(activePost.createdAt)}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActivePost(null)}
                aria-label="Tutup"
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Scrollable Body */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
              {activePost.imageDataUrl && (
                <div className="rounded-xl overflow-hidden bg-slate-950 border border-slate-800">
                  <img
                    src={activePost.imageDataUrl}
                    alt={activePost.title}
                    className="w-full max-h-[420px] object-contain mx-auto"
                  />
                </div>
              )}

              <div className="space-y-2">
                <h3 className="text-lg sm:text-xl font-black text-white leading-snug break-words">
                  {activePost.title}
                </h3>
                <p className="text-sm text-slate-200 leading-relaxed whitespace-pre-line break-words">
                  {activePost.content}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => void handleLikePost(activePost)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                    activePost.likedByCodes.includes(visitorCode)
                      ? 'bg-rose-500/20 border-rose-500/50 text-rose-300'
                      : 'bg-slate-950 border-slate-700 text-slate-200 hover:border-rose-400'
                  }`}
                >
                  <Heart
                    className={`w-4 h-4 ${
                      activePost.likedByCodes.includes(visitorCode) ? 'fill-rose-400' : ''
                    }`}
                  />
                  <span>{activePost.likeCount} Apresiasi Suka</span>
                </button>

                <span className="text-xs text-slate-400">
                  Ingin ikut berkomentar? Masuk melalui <strong>Ruang Murid</strong>.
                </span>
              </div>

              {/* Comments List */}
              <div className="space-y-2.5 pt-1">
                <div className="text-xs font-extrabold text-slate-300 uppercase tracking-wider">
                  Komentar ({(commentsByPost[activePost.id] ?? []).length || activePost.commentCount})
                </div>

                {loadingCommentsId === activePost.id ? (
                  <div className="text-xs text-slate-400 flex items-center gap-2 py-2">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Memuat komentar...</span>
                  </div>
                ) : (commentsByPost[activePost.id] ?? []).length === 0 ? (
                  <p className="text-xs text-slate-500">Belum ada komentar pada karya ini.</p>
                ) : (
                  <div className="space-y-2">
                    {(commentsByPost[activePost.id] ?? []).map((cmt) => (
                      <div
                        key={cmt.id}
                        className="rounded-xl bg-slate-950 border border-slate-800 px-3.5 py-2.5 text-xs space-y-1"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-bold text-sky-300">
                            {cmt.authorName}{' '}
                            <span className="text-[11px] font-normal text-slate-400">
                              ({cmt.authorRole === 'guru' ? 'Guru' : `Kelas ${cmt.className}`})
                            </span>
                          </span>
                          <span className="text-[10px] text-slate-500">
                            {formatShortDate(cmt.createdAt)}
                          </span>
                        </div>
                        <p className="text-slate-200 leading-relaxed break-words">{cmt.text}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PublicInspirationGalleryView;
