import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  Cloud,
  Loader2,
  LogIn,
  Save,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import type { ChapterData, RobotTaskMode } from '../data/curriculum';
import type { TranscriptTurn } from '../hooks/usePakGuruLive';
import {
  deleteTeacherSession,
  loadTeacherSessions,
  saveTeachingSession,
  type SavedTeachingSession,
  type SessionAnalysisResult,
  type User,
} from '../lib/firebase';
import { formatWitaDateTime } from '../lib/witaTime';

interface AnalysisDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  chapter: ChapterData;
  taskMode: RobotTaskMode;
  transcript: TranscriptTurn[];
  user: User | null;
  onSignIn: () => Promise<void>;
  autoAnalyzeSignal?: number;
}

export const AnalysisDrawer: React.FC<AnalysisDrawerProps> = ({
  isOpen,
  onClose,
  chapter,
  taskMode,
  transcript,
  user,
  onSignIn,
  autoAnalyzeSignal = 0,
}) => {
  // Quota Saver mode ON by default as required
  const [quotaSaverEnabled, setQuotaSaverEnabled] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [analysisResult, setAnalysisResult] = useState<SessionAnalysisResult | null>(null);

  const [savingCloud, setSavingCloud] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [savedSessions, setSavedSessions] = useState<SavedTeachingSession[]>([]);
  const [expandedSessionId, setExpandedSessionId] = useState<string | null>(null);
  const lastHandledAnalyzeSignalRef = React.useRef<number>(autoAnalyzeSignal);

  useEffect(() => {
    if (!isOpen || !user) {
      if (!user) setSavedSessions([]);
      return;
    }
    let active = true;
    const fetchHistory = async () => {
      setLoadingHistory(true);
      try {
        const items = await loadTeacherSessions();
        if (active) setSavedSessions(items);
      } catch (err) {
        console.error(err);
      } finally {
        if (active) setLoadingHistory(false);
      }
    };
    void fetchHistory();
    return () => {
      active = false;
    };
  }, [isOpen, user]);

  // Voice-command auto-trigger for AI session analysis
  useEffect(() => {
    if (!isOpen) return;
    if (autoAnalyzeSignal === lastHandledAnalyzeSignalRef.current) return;
    lastHandledAnalyzeSignalRef.current = autoAnalyzeSignal;
    if (analyzing || transcript.length === 0) return;

    setAnalysisError(null);
    setSaveMessage(null);
    setAnalyzing(true);
    void (async () => {
      try {
        const res = await fetch('/api/analyze-session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chapterTitle: `Bab ${chapter.chapterNumber}: ${chapter.title}`,
            grade: chapter.grade,
            element: chapter.element,
            taskMode,
            transcript,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Gagal menjalankan analisis AI.');
        }
        setAnalysisResult(data as SessionAnalysisResult);
      } catch (err) {
        setAnalysisError(err instanceof Error ? err.message : String(err));
      } finally {
        setAnalyzing(false);
      }
    })();
  }, [
    analyzing,
    autoAnalyzeSignal,
    chapter.chapterNumber,
    chapter.element,
    chapter.grade,
    chapter.title,
    isOpen,
    taskMode,
    transcript,
  ]);

  if (!isOpen) return null;

  const studentTurnsCount = transcript.filter((t) => t.speaker === 'siswa').length;

  const handleAnalyzeOnce = async () => {
    setAnalysisError(null);
    setSaveMessage(null);
    setAnalyzing(true);
    try {
      const res = await fetch('/api/analyze-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chapterTitle: `Bab ${chapter.chapterNumber}: ${chapter.title}`,
          grade: chapter.grade,
          element: chapter.element,
          taskMode,
          transcript,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Gagal menjalankan analisis AI.');
      }
      setAnalysisResult(data as SessionAnalysisResult);
    } catch (err) {
      setAnalysisError(err instanceof Error ? err.message : String(err));
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSaveToCloud = async () => {
    if (!user) return;
    setSavingCloud(true);
    setSaveMessage(null);
    try {
      const preview = transcript
        .slice(-20)
        .map((t) => `${t.speaker === 'siswa' ? 'Siswa' : 'Pak Guru'}: ${t.text}`)
        .join('\n')
        .slice(0, 1900);

      await saveTeachingSession({
        chapterId: chapter.id,
        chapterTitle: `Bab ${chapter.chapterNumber}: ${chapter.title}`,
        grade: chapter.grade,
        element: chapter.element,
        taskMode,
        turnCount: transcript.length,
        transcriptPreview:
          preview || 'Sesi pemaparan kelas tanpa transkrip lisan yang terekam.',
        analysis: analysisResult,
      });

      setSaveMessage('Riwayat sesi berhasil disimpan ke Cloud Firestore.');
      const refreshed = await loadTeacherSessions();
      setSavedSessions(refreshed);
    } catch (err) {
      setSaveMessage(
        `Gagal menyimpan sesi: ${err instanceof Error ? err.message : String(err)}`
      );
    } finally {
      setSavingCloud(false);
    }
  };

  const handleDeleteSaved = async (sessionId: string) => {
    try {
      await deleteTeacherSession(sessionId);
      setSavedSessions((prev) => prev.filter((s) => s.id !== sessionId));
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Analisis AI dan Hemat Kuota"
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/75"
    >
      <div className="w-full max-w-lg h-full bg-slate-900 border-l border-slate-700 text-slate-100 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 bg-slate-950 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <BarChart3 className="w-5 h-5 text-sky-400 shrink-0" />
            <div className="min-w-0">
              <h2 className="text-base font-bold text-white truncate">
                Analisis AI &amp; Hemat Kuota
              </h2>
              <p className="text-xs text-slate-400 truncate">
                Evaluasi Taksonomi Bloom, Berpikir Kritis &amp; Riwayat Cloud
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup Laci Analisis AI"
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {/* Mode Hemat Kuota Toggle */}
          <section className="rounded-xl bg-slate-950/70 border border-slate-800 p-4 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <h3 className="text-sm font-bold text-white">Mode Hemat Kuota</h3>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={quotaSaverEnabled}
                onClick={() => setQuotaSaverEnabled((v) => !v)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  quotaSaverEnabled
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-800 text-slate-300'
                }`}
              >
                {quotaSaverEnabled ? 'Aktif (Default)' : 'Nonaktif'}
              </button>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Saat aktif, percakapan dikumpulkan lokal selama mengajar tanpa memanggil API analisis di setiap giliran bicara. Tekan tombol <strong>Analisis Sesi (1x)</strong> setelah sesi selesai agar hemat kuota API.
            </p>
            <div className="flex items-center justify-between text-xs text-slate-400 pt-1 border-t border-slate-800">
              <span>Percakapan terkumpul sesi ini</span>
              <span className="font-mono tabular-nums text-sky-400 font-semibold">
                {transcript.length} giliran · {studentTurnsCount} suara siswa
              </span>
            </div>

            <button
              type="button"
              onClick={handleAnalyzeOnce}
              disabled={analyzing || transcript.length === 0}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              {analyzing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Menganalisis Interaksi Kelas...</span>
                </>
              ) : (
                <>
                  <BarChart3 className="w-4 h-4" />
                  <span>Analisis Sesi (1x)</span>
                </>
              )}
            </button>

            {analysisError && (
              <p className="text-xs text-rose-400 bg-rose-950/50 border border-rose-900 rounded-lg p-2.5">
                {analysisError}
              </p>
            )}
          </section>

          {/* AI Analysis Evaluation Result */}
          {analysisResult && (
            <section className="rounded-xl bg-slate-950/70 border border-sky-800/70 p-4 space-y-4">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="text-sm font-bold text-white">Hasil Evaluasi Jawaban Lisan</h3>
                <span className="text-xs font-mono tabular-nums text-sky-400 font-semibold">
                  {analysisResult.bloomLabel}
                </span>
              </div>

              {/* Critical Thinking Score Bar */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-300 font-medium">Skor Berpikir Kritis</span>
                  <span className="font-mono tabular-nums text-base font-bold text-white">
                    {analysisResult.criticalThinkingScore} / 100
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-sky-500 transition-all duration-300"
                    style={{ width: `${analysisResult.criticalThinkingScore}%` }}
                  />
                </div>
              </div>

              <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
                {analysisResult.summary}
              </p>

              <div className="space-y-3 text-xs sm:text-sm">
                <div>
                  <h4 className="text-xs font-semibold text-emerald-400 mb-1">Kekuatan</h4>
                  <ul className="list-disc list-inside space-y-1 text-slate-200">
                    {analysisResult.strengths.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h4 className="text-xs font-semibold text-amber-400 mb-1">
                    Arahan Pengembangan
                  </h4>
                  <ul className="list-disc list-inside space-y-1 text-slate-200">
                    {analysisResult.improvementAreas.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h4 className="text-xs font-semibold text-sky-400 mb-1">
                    Nilai Pancasila yang Tercermin
                  </h4>
                  <ul className="list-disc list-inside space-y-1 text-slate-200">
                    {analysisResult.pancasilaValues.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </section>
          )}

          {/* Cloud History Section (Firebase Auth + Firestore) */}
          <section className="rounded-xl bg-slate-950/70 border border-slate-800 p-4 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Cloud className="w-4 h-4 text-sky-400 shrink-0" />
                <h3 className="text-sm font-bold text-white">Riwayat Sesi (Cloud Firestore)</h3>
              </div>
            </div>

            {!user ? (
              <div className="space-y-3">
                <p className="text-xs text-slate-300 leading-relaxed">
                  Masuk dengan akun Google untuk menyimpan rekam interaksi kelas dan hasil evaluasi Taksonomi Bloom ke database cloud secara aman.
                </p>
                <button
                  type="button"
                  onClick={() => void onSignIn()}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white text-slate-900 hover:bg-slate-200 text-xs font-semibold transition-colors cursor-pointer"
                >
                  <LogIn className="w-4 h-4" />
                  Masuk dengan Akun Google
                </button>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between gap-2 text-xs text-slate-300">
                  <span className="truncate">Guru: {user.displayName || user.email}</span>
                  <button
                    type="button"
                    onClick={handleSaveToCloud}
                    disabled={savingCloud}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {savingCloud ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Save className="w-3.5 h-3.5" />
                    )}
                    Simpan Sesi Ini
                  </button>
                </div>

                {saveMessage && (
                  <p className="text-xs text-emerald-300 bg-emerald-950/50 border border-emerald-800 rounded-lg px-3 py-2">
                    {saveMessage}
                  </p>
                )}

                {loadingHistory ? (
                  <div className="flex items-center gap-2 text-xs text-slate-400 py-3">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Memuat riwayat sesi...</span>
                  </div>
                ) : savedSessions.length === 0 ? (
                  <p className="text-xs text-slate-400 py-2">
                    Belum ada riwayat sesi tersimpan. Klik &ldquo;Simpan Sesi Ini&rdquo; setelah mengajar.
                  </p>
                ) : (
                  <div className="space-y-2.5 pt-1">
                    {savedSessions.map((sess) => {
                      const isExpanded = expandedSessionId === sess.id;
                      const dateLabel = sess.createdAt
                        ? formatWitaDateTime(sess.createdAt)
                        : 'Baru saja';
                      return (
                        <div
                          key={sess.id}
                          className="rounded-lg bg-slate-900 border border-slate-800 p-3 space-y-2"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedSessionId(isExpanded ? null : sess.id)
                              }
                              className="text-left min-w-0 flex-1 cursor-pointer"
                            >
                              <div className="text-xs font-bold text-white truncate">
                                Kelas {sess.grade} · {sess.chapterTitle}
                              </div>
                              <div className="text-[11px] text-slate-400 flex items-center gap-1.5 mt-0.5 flex-wrap">
                                <span>{dateLabel}</span>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono tabular-nums text-sky-400">
                                  Skor {sess.criticalThinkingScore} ({sess.bloomCode})
                                </span>
                              </div>
                            </button>

                            <button
                              type="button"
                              onClick={() => void handleDeleteSaved(sess.id)}
                              aria-label="Hapus riwayat sesi"
                              className="p-1.5 rounded-md text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          {isExpanded && (
                            <div className="pt-2 border-t border-slate-800 space-y-2 text-xs text-slate-300">
                              <p>{sess.summary}</p>
                              {sess.pancasilaValues.length > 0 && (
                                <p className="text-sky-300">
                                  Nilai Pancasila: {sess.pancasilaValues.join(', ')}
                                </p>
                              )}
                              {sess.transcriptPreview && (
                                <pre className="whitespace-pre-wrap font-sans text-[11px] text-slate-400 bg-slate-950 rounded-md p-2 max-h-36 overflow-y-auto">
                                  {sess.transcriptPreview}
                                </pre>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </section>

          {/* Current Session Live Transcript Preview */}
          {transcript.length > 0 && (
            <section className="rounded-xl bg-slate-950/70 border border-slate-800 p-4 space-y-2.5">
              <h3 className="text-xs font-bold text-slate-300">
                Catatan Percakapan Sesi Berjalan ({transcript.length})
              </h3>
              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {transcript.slice(-20).map((turn) => (
                  <div
                    key={turn.id}
                    className={`rounded-lg p-2.5 text-xs leading-relaxed ${
                      turn.speaker === 'siswa'
                        ? 'bg-emerald-950/40 border border-emerald-900/60 text-emerald-100'
                        : 'bg-slate-900 border border-slate-800 text-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px] font-semibold mb-0.5 text-slate-400">
                      <span>{turn.speaker === 'siswa' ? 'Siswa' : 'Pak Guru Asari'}</span>
                      <span className="font-mono tabular-nums">{turn.timestamp}</span>
                    </div>
                    <p>{turn.text}</p>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
};
