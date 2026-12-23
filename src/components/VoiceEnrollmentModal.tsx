import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Mic,
  ShieldCheck,
  Square,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import {
  buildTeacherVoiceProfile,
  extractVoiceFrameFeatures,
  matchVoiceFramesToProfile,
  type TeacherVoiceProfile,
  type VoiceFrameFeatures,
  type VoiceSensitivity,
} from '../lib/voicePrint';
import { resampleFloat32 } from '../lib/liveAudioEngine';

interface VoiceEnrollmentModalProps {
  isOpen: boolean;
  profile: TeacherVoiceProfile | null;
  onClose: () => void;
  onSaveProfile: (profile: TeacherVoiceProfile) => void;
  onClearProfile: () => void;
}

const SAMPLE_SENTENCE =
  'Halo Joe, Halo Jora, ini suara asli Pak Guru Asari, guru Pendidikan Pancasila di SMPN 2 BIAU. Buka materi hari ini, mulai presensi kelas, dan laksanakan hanya perintah dari suara saya.';

export const VoiceEnrollmentModal: React.FC<VoiceEnrollmentModalProps> = ({
  isOpen,
  profile,
  onClose,
  onSaveProfile,
  onClearProfile,
}) => {
  const [mode, setMode] = useState<'idle' | 'recording' | 'testing'>('idle');
  const [progressPct, setProgressPct] = useState(0);
  const [liveRms, setLiveRms] = useState(0);
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const [testScorePct, setTestScorePct] = useState<number | null>(null);
  const [testLivePitchHz, setTestLivePitchHz] = useState<number | null>(null);
  const [testMatched, setTestMatched] = useState<boolean>(false);
  const [sensitivity, setSensitivity] = useState<VoiceSensitivity>(
    profile?.sensitivity ?? 'standar'
  );

  const audioCtxRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const procRef = useRef<ScriptProcessorNode | null>(null);
  const timerRef = useRef<number | null>(null);
  const collectedFramesRef = useRef<VoiceFrameFeatures[]>([]);
  const ring16kRef = useRef<Float32Array>(new Float32Array(0));
  const lastTestFrameAtRef = useRef<number>(0);

  useEffect(() => {
    if (profile?.sensitivity) {
      setSensitivity(profile.sensitivity);
    }
  }, [profile?.sensitivity]);

  const stopAudioCapture = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (procRef.current) {
      procRef.current.onaudioprocess = null;
      try {
        procRef.current.disconnect();
      } catch {
        // ignore
      }
      procRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      void audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    ring16kRef.current = new Float32Array(0);
    setLiveRms(0);
    setMode('idle');
  };

  useEffect(() => {
    if (!isOpen) {
      stopAudioCapture();
      setStatusNote(null);
      setTestScorePct(null);
      setTestLivePitchHz(null);
    }
    return () => {
      stopAudioCapture();
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const isLegacyProfile = Boolean(profile && profile.profileVersion !== 4);

  /**
   * Feeds native microphone samples through the EXACT SAME 16kHz 1024-sample (64ms / 32ms hop)
   * acoustic pipeline used in live JOE & JORA sessions so enrollment & live detection match 100%.
   */
  const extractAligned16kFrames = (
    rawSamples: Float32Array,
    inputSampleRate: number
  ): VoiceFrameFeatures[] => {
    const pcm16k = resampleFloat32(rawSamples, inputSampleRate, 16000);
    const prev = ring16kRef.current;
    const combined = new Float32Array(prev.length + pcm16k.length);
    combined.set(prev, 0);
    combined.set(pcm16k, prev.length);

    const out: VoiceFrameFeatures[] = [];
    let offset = 0;
    while (combined.length - offset >= 1024) {
      const win1024 = combined.subarray(offset, offset + 1024);
      offset += 512; // 32ms hop
      const feat = extractVoiceFrameFeatures(win1024, 16000);
      if (feat) out.push(feat);
    }
    ring16kRef.current =
      offset > 0
        ? combined.slice(offset)
        : combined.length > 2048
        ? combined.slice(-1024)
        : combined;
    return out;
  };

  const startRecordingEnrollment = async () => {
    stopAudioCapture();
    setStatusNote(null);
    setProgressPct(0);
    collectedFramesRef.current = [];
    ring16kRef.current = new Float32Array(0);

    try {
      // Match EXACT mic constraints used in live voice sessions so frequency response matches 100%
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        video: false,
      });
      streamRef.current = stream;

      const ctx = new AudioContext({ latencyHint: 'interactive' });
      audioCtxRef.current = ctx;

      const src = ctx.createMediaStreamSource(stream);
      const proc = ctx.createScriptProcessor(2048, 1, 1);
      procRef.current = proc;

      proc.onaudioprocess = (ev) => {
        const data = ev.inputBuffer.getChannelData(0);
        let sq = 0;
        for (let i = 0; i < data.length; i++) sq += data[i] * data[i];
        const rms = Math.sqrt(sq / data.length);
        setLiveRms(Math.min(1, rms * 8));

        const extracted = extractAligned16kFrames(data, ctx.sampleRate);
        for (const feat of extracted) {
          collectedFramesRef.current.push(feat);
        }
      };

      const silent = ctx.createGain();
      silent.gain.value = 0;
      src.connect(proc);
      proc.connect(silent);
      silent.connect(ctx.destination);

      setMode('recording');
      const startedAt = Date.now();
      const durationMs = 6500;

      timerRef.current = window.setInterval(() => {
        const elapsed = Date.now() - startedAt;
        const pct = Math.min(100, Math.round((elapsed / durationMs) * 100));
        setProgressPct(pct);

        if (elapsed >= durationMs) {
          const frames = [...collectedFramesRef.current];
          stopAudioCapture();
          const built = buildTeacherVoiceProfile(frames, sensitivity);
          if (!built) {
            setStatusNote(
              'Suara terlalu pelan atau kurang panjang. Coba rekam ulang sambil membacakan seluruh kalimat contoh dengan suara normal dan jelas.'
            );
          } else {
            onSaveProfile(built);
            setStatusNote(
              `Sidik Suara Biometrik v4 True-FFT Pak Guru Asari tersimpan (${built.sampleFrames} sampel vokal, ${
                built.vocalPrototypes?.length ?? 0
              } klaster vokal A-I-U-E-O, nada dasar ~${Math.round(built.meanPitchHz)} Hz, mode ${sensitivity.toUpperCase()}). Klik "Uji Suara" untuk langsung mengetes!`
            );
          }
        }
      }, 100);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setStatusNote(`Mikrofon tidak dapat diakses: ${msg}`);
      stopAudioCapture();
    }
  };

  const startLiveVoiceTest = async () => {
    if (!profile) return;
    stopAudioCapture();
    setStatusNote(null);
    setTestScorePct(null);
    setTestLivePitchHz(null);
    collectedFramesRef.current = [];
    ring16kRef.current = new Float32Array(0);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        video: false,
      });
      streamRef.current = stream;

      const ctx = new AudioContext({ latencyHint: 'interactive' });
      audioCtxRef.current = ctx;
      const src = ctx.createMediaStreamSource(stream);
      const proc = ctx.createScriptProcessor(2048, 1, 1);
      procRef.current = proc;

      proc.onaudioprocess = (ev) => {
        const data = ev.inputBuffer.getChannelData(0);
        let sq = 0;
        for (let i = 0; i < data.length; i++) sq += data[i] * data[i];
        setLiveRms(Math.min(1, Math.sqrt(sq / data.length) * 8));

        const extracted = extractAligned16kFrames(data, ctx.sampleRate);
        const now = Date.now();
        for (const feat of extracted) {
          if (lastTestFrameAtRef.current > 0 && now - lastTestFrameAtRef.current > 500) {
            collectedFramesRef.current = [];
          }
          lastTestFrameAtRef.current = now;
          collectedFramesRef.current.push(feat);
          if (collectedFramesRef.current.length > 8) {
            collectedFramesRef.current.shift();
          }
          if (collectedFramesRef.current.length >= 3) {
            const res = matchVoiceFramesToProfile(collectedFramesRef.current, {
              ...profile,
              sensitivity,
            });
            setTestScorePct(Math.round(res.score * 100));
            setTestLivePitchHz(res.livePitchHz);
            setTestMatched(res.matched);
          }
        }
      };

      const silent = ctx.createGain();
      silent.gain.value = 0;
      src.connect(proc);
      proc.connect(silent);
      silent.connect(ctx.destination);
      setMode('testing');
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setStatusNote(`Gagal menguji mikrofon: ${msg}`);
      stopAudioCapture();
    }
  };

  const handleSensitivityChange = (nextSens: VoiceSensitivity) => {
    setSensitivity(nextSens);
    if (profile) {
      onSaveProfile({ ...profile, sensitivity: nextSens });
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/82 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-lg rounded-2xl bg-slate-900 border border-slate-700 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-5 py-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
            <div>
              <h2 className="text-sm font-extrabold text-white">
                Sidik Suara Biometrik Pak Guru Asari
              </h2>
              <p className="text-[11px] text-slate-400">
                JOE &amp; JORA hanya merespon dan mematuhi suara asli Pak Guru Asari
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup Pengenalan Suara"
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4 text-xs text-slate-200">
          {/* Current Status Box */}
          <div
            className={`rounded-xl p-3.5 border ${
              profile
                ? 'bg-emerald-950/45 border-emerald-500/45'
                : 'bg-amber-950/35 border-amber-500/40'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-bold">
                <CheckCircle2
                  className={`w-4 h-4 ${profile ? 'text-emerald-400' : 'text-amber-400'}`}
                />
                <span className={profile ? 'text-emerald-300' : 'text-amber-200'}>
                  {profile
                    ? `Sidik Suara Pak Guru Asari Aktif (${
                        profile.profileVersion === 4 ? 'Biometrik v4 True-FFT' : 'Format Lama'
                      })`
                    : 'Sidik Suara Belum Direkam'}
                </span>
              </div>
              {profile && (
                <button
                  type="button"
                  onClick={() => {
                    stopAudioCapture();
                    onClearProfile();
                    setStatusNote('Profil suara dihapus. Rekam kembali agar robot mengunci suara Pak Guru Asari.');
                  }}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-800 hover:bg-rose-900/70 text-rose-300 font-semibold cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Hapus</span>
                </button>
              )}
            </div>
            <p className="text-[11px] text-slate-300 mt-1.5 leading-relaxed">
              {profile
                ? `Nada dasar tersimpan ~${Math.round(profile.meanPitchHz)} Hz (${profile.sampleFrames} sampel vokal · mode ${profile.sensitivity.toUpperCase()}). Suara Pak Guru Asari dikenali cepat lintas vokal A-I-U-E-O, sementara suara orang lain ditolak dengan santun.`
                : 'Rekam suara Anda selama 6,5 detik sekali saja agar JOE & JORA peka mengenali suara asli Pak Guru Asari dan menolak suara orang lain dengan santun.'}
            </p>
          </div>

          {isLegacyProfile && (
            <div className="rounded-xl bg-amber-950/50 border border-amber-500/45 px-3.5 py-2.5 flex items-start gap-2.5 text-amber-100">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <div className="text-[11px] leading-relaxed">
                Klik <strong>Rekam Ulang Suara Saya</strong> (6,5 detik) sekali lagi untuk mengaktifkan mesin baru <strong>Biometrik v4 True-FFT (Multi-Vokal A-I-U-E-O)</strong> agar suara Pak Guru Asari langsung dikenali dengan sangat stabil di semua nada &amp; intonasi!
              </div>
            </div>
          )}

          {/* Reading Prompt Box */}
          <div className="rounded-xl bg-slate-950 border border-slate-800 p-3.5 space-y-2">
            <div className="text-[11px] font-bold uppercase tracking-wider text-sky-400">
              Bacakan kalimat ini dengan suara normal &amp; jelas (6,5 detik):
            </div>
            <p className="text-sm font-medium text-white leading-relaxed italic">
              "{SAMPLE_SENTENCE}"
            </p>

            {/* Live Audio Meter */}
            <div className="pt-1">
              <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
                <div
                  className={`h-full transition-all duration-75 ${
                    mode === 'recording' ? 'bg-sky-400' : 'bg-emerald-400'
                  }`}
                  style={{ width: `${Math.round(liveRms * 100)}%` }}
                />
              </div>
              {mode === 'recording' && (
                <div className="mt-1.5 flex items-center justify-between text-[11px] text-sky-300 font-semibold">
                  <span>Merekam sidik suara biometrik Pak Guru Asari...</span>
                  <span className="tabular-nums">{progressPct}%</span>
                </div>
              )}
            </div>
          </div>

          {/* Sensitivity Selector */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-slate-300">Tingkat Penguncian Suara:</span>
              <div className="flex items-center gap-1 p-0.5 rounded-lg bg-slate-950 border border-slate-800">
                {(['longgar', 'standar', 'ketat'] as VoiceSensitivity[]).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => handleSensitivityChange(lvl)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold capitalize cursor-pointer ${
                      sensitivity === lvl
                        ? 'bg-sky-600 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {lvl === 'standar' ? 'Standar ★' : lvl}
                  </button>
                ))}
              </div>
            </div>
            <p className="text-[10.5px] text-slate-400">
              {sensitivity === 'standar'
                ? 'Standar (Rekomendasi): Peka mengenali suara Pak Guru Asari di berbagai kata & jarak mic sambil menolak suara siswa/orang lain.'
                : sensitivity === 'ketat'
                ? 'Ketat: Penguncian paling ketat jika ada guru pria lain dengan nada suara mirip di ruangan yang sama.'
                : 'Longgar: Lebih toleran saat berbicara agak jauh dari mikrofon.'}
            </p>
          </div>

          {/* Live Test Feedback */}
          {mode === 'testing' && (
            <div
              className={`rounded-xl p-3 border flex items-center justify-between gap-3 ${
                testScorePct === null
                  ? 'bg-slate-950 border-sky-500/40'
                  : testMatched
                  ? 'bg-emerald-950/50 border-emerald-500/50'
                  : 'bg-rose-950/50 border-rose-500/50'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Volume2
                  className={`w-4 h-4 shrink-0 animate-pulse ${
                    testScorePct === null
                      ? 'text-sky-400'
                      : testMatched
                      ? 'text-emerald-400'
                      : 'text-rose-400'
                  }`}
                />
                <div className="min-w-0">
                  <div className="font-bold text-slate-100">
                    {testScorePct === null
                      ? 'Silakan bicara (atau uji suara orang lain)...'
                      : testMatched
                      ? 'COCOK · Suara Pak Guru Asari dikenali!'
                      : 'DITOLAK · Bukan suara Pak Guru Asari'}
                  </div>
                  {testLivePitchHz !== null && profile && (
                    <div className="text-[10.5px] text-slate-400">
                      Nada terbaca: ~{testLivePitchHz} Hz (Profil Pak Guru: ~{Math.round(profile.meanPitchHz)} Hz)
                    </div>
                  )}
                </div>
              </div>
              {testScorePct !== null && (
                <span
                  className={`font-mono font-extrabold text-sm tabular-nums shrink-0 ${
                    testMatched ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {testScorePct}%
                </span>
              )}
            </div>
          )}

          {statusNote && (
            <div className="rounded-xl bg-sky-950/60 border border-sky-500/40 px-3.5 py-2.5 text-sky-100 leading-relaxed">
              {statusNote}
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex items-center justify-between gap-2 pt-1">
            {mode === 'idle' ? (
              <button
                type="button"
                onClick={() => void startRecordingEnrollment()}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold cursor-pointer"
              >
                <Mic className="w-4 h-4" />
                <span>{profile ? 'Rekam Ulang Suara Saya' : 'Rekam Suara Pak Guru Asari'}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={stopAudioCapture}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer"
              >
                <Square className="w-3.5 h-3.5" />
                <span>Hentikan</span>
              </button>
            )}

            {profile && mode === 'idle' && (
              <button
                type="button"
                onClick={() => void startLiveVoiceTest()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-emerald-300 text-xs font-bold cursor-pointer"
              >
                <Volume2 className="w-4 h-4" />
                <span>Uji Suara</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
