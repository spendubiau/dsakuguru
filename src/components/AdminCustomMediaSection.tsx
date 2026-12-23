import React, { useRef, useState } from 'react';
import {
  Check,
  Image as ImageIcon,
  Loader2,
  Music,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import { SCHOOL_COURTYARD_IMAGE } from '../lib/robotTextures';
import type { CustomStageBackgroundItem } from '../lib/customMediaStore';

function formatBytesIndonesian(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

interface AdminCustomMediaSectionProps {
  onUploadCustomTrack: (
    file: File,
    meta: { title: string; badge: string; description: string }
  ) => Promise<void>;
  customBackgrounds: CustomStageBackgroundItem[];
  activeStageBackgroundId: string;
  onSelectStageBackground: (id: string) => void;
  onUploadCustomBackground: (
    file: File,
    meta: { name: string; description: string }
  ) => Promise<void>;
  onDeleteCustomBackground: (id: string) => Promise<void>;
}

const MAX_AUDIO_BYTES = 25 * 1024 * 1024; // 25 MB
const MAX_IMAGE_BYTES = 15 * 1024 * 1024; // 15 MB

export const AdminCustomMediaSection: React.FC<AdminCustomMediaSectionProps> = ({
  onUploadCustomTrack,
  customBackgrounds,
  activeStageBackgroundId,
  onSelectStageBackground,
  onUploadCustomBackground,
  onDeleteCustomBackground,
}) => {
  // Custom Track Upload Form State
  const audioInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedAudioFile, setSelectedAudioFile] = useState<File | null>(null);
  const [trackTitle, setTrackTitle] = useState<string>('');
  const [trackBadge, setTrackBadge] = useState<string>('Lagu Daerah Buol');
  const [trackDesc, setTrackDesc] = useState<string>('');
  const [isUploadingAudio, setIsUploadingAudio] = useState<boolean>(false);
  const [audioNotice, setAudioNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Custom Background Upload Form State
  const bgInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedBgFile, setSelectedBgFile] = useState<File | null>(null);
  const [bgName, setBgName] = useState<string>('');
  const [bgDesc, setBgDesc] = useState<string>('');
  const [isUploadingBg, setIsUploadingBg] = useState<boolean>(false);
  const [bgNotice, setBgNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const handleAudioFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setAudioNotice(null);
    if (!file) return;
    if (file.size > MAX_AUDIO_BYTES) {
      setAudioNotice({
        type: 'err',
        text: 'Ukuran file audio terlalu besar (maksimal 25 MB).',
      });
      return;
    }
    setSelectedAudioFile(file);
    if (!trackTitle.trim()) {
      setTrackTitle(file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '));
    }
  };

  const handleUploadAudioSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAudioFile) {
      setAudioNotice({ type: 'err', text: 'Pilih file audio MP3/WAV/M4A terlebih dahulu.' });
      return;
    }
    setIsUploadingAudio(true);
    setAudioNotice(null);
    try {
      await onUploadCustomTrack(selectedAudioFile, {
        title: trackTitle.trim() || selectedAudioFile.name.replace(/\.[^.]+$/, ''),
        badge: trackBadge.trim() || 'Lagu Kustom',
        description: trackDesc.trim(),
      });
      setSelectedAudioFile(null);
      setTrackTitle('');
      setTrackDesc('');
      if (audioInputRef.current) audioInputRef.current.value = '';
      setAudioNotice({
        type: 'ok',
        text: 'Lagu berhasil ditambahkan ke playlist & langsung tersedia untuk JOE & JORA!',
      });
    } catch {
      setAudioNotice({
        type: 'err',
        text: 'Gagal menyimpan file lagu ke penyimpanan perangkat.',
      });
    } finally {
      setIsUploadingAudio(false);
    }
  };

  const handleBgFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setBgNotice(null);
    if (!file) return;
    if (file.size > MAX_IMAGE_BYTES) {
      setBgNotice({
        type: 'err',
        text: 'Ukuran foto latar terlalu besar (maksimal 15 MB).',
      });
      return;
    }
    setSelectedBgFile(file);
    if (!bgName.trim()) {
      setBgName(file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '));
    }
  };

  const handleUploadBgSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBgFile) {
      setBgNotice({ type: 'err', text: 'Pilih file foto JPG/PNG/WebP terlebih dahulu.' });
      return;
    }
    setIsUploadingBg(true);
    setBgNotice(null);
    try {
      await onUploadCustomBackground(selectedBgFile, {
        name: bgName.trim() || selectedBgFile.name.replace(/\.[^.]+$/, ''),
        description: bgDesc.trim(),
      });
      setSelectedBgFile(null);
      setBgName('');
      setBgDesc('');
      if (bgInputRef.current) bgInputRef.current.value = '';
      setBgNotice({
        type: 'ok',
        text: 'Foto latar panggung berhasil disimpan dan langsung dipasang di belakang JOE & JORA!',
      });
    } catch {
      setBgNotice({
        type: 'err',
        text: 'Gagal menyimpan foto latar ke penyimpanan perangkat.',
      });
    } finally {
      setIsUploadingBg(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* ==================== UPLOAD LAGU KUSTOM (MP3/WAV) ==================== */}
      <div className="rounded-2xl bg-slate-950 border border-sky-500/35 p-4 sm:p-5 space-y-3.5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h4 className="text-sm font-extrabold text-white flex items-center gap-2">
              <Music className="w-4 h-4 text-amber-400" />
              <span>Unggah Lagu Kustom ke Playlist (MP3 / WAV / M4A)</span>
            </h4>
            <p className="text-xs text-slate-400 mt-0.5">
              Tambahkan lagu daerah Buol, lagu wajib nasional, atau musik kegiatan SMPN 2 BIAU sendiri. Tersimpan permanen di perangkat (offline-ready).
            </p>
          </div>
        </div>

        <form onSubmit={(e) => void handleUploadAudioSubmit(e)} className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                Pilih File Audio (Maks 25 MB)
              </label>
              <input
                ref={audioInputRef}
                type="file"
                accept="audio/mpeg,audio/mp3,audio/wav,audio/ogg,audio/mp4,audio/x-m4a,.mp3,.wav,.m4a,.ogg"
                onChange={handleAudioFilePick}
                className="w-full text-xs text-slate-300 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-sky-600 file:text-white file:font-bold file:cursor-pointer bg-slate-900 border border-slate-700 rounded-xl p-1"
              />
              {selectedAudioFile && (
                <div className="text-[11px] text-emerald-300 mt-1 truncate tabular-nums">
                  Siap unggah: {selectedAudioFile.name} ({formatBytesIndonesian(selectedAudioFile.size)})
                </div>
              )}
            </div>

            <div>
              <label
                htmlFor="custom-track-title"
                className="block text-[11px] font-semibold text-slate-300 mb-1"
              >
                Judul Lagu
              </label>
              <input
                id="custom-track-title"
                type="text"
                value={trackTitle}
                onChange={(e) => setTrackTitle(e.target.value)}
                maxLength={80}
                placeholder="Mis. Indonesia Raya / Garuda Pancasila"
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
              />
            </div>

            <div>
              <label
                htmlFor="custom-track-badge"
                className="block text-[11px] font-semibold text-slate-300 mb-1"
              >
                Kategori Lagu
              </label>
              <select
                id="custom-track-badge"
                value={trackBadge}
                onChange={(e) => setTrackBadge(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white focus:outline-none focus:border-amber-400"
              >
                <option value="Lagu Daerah Buol">Lagu Daerah Buol</option>
                <option value="Lagu Wajib Nasional">Lagu Wajib Nasional</option>
                <option value="Mars Sekolah">Mars Sekolah</option>
                <option value="Musik Kelas">Musik Kelas</option>
              </select>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <input
              type="text"
              value={trackDesc}
              onChange={(e) => setTrackDesc(e.target.value)}
              maxLength={180}
              placeholder="Deskripsi singkat lagu (opsional)..."
              className="flex-1 px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
            />
            <button
              type="submit"
              disabled={!selectedAudioFile || isUploadingAudio}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-45 text-slate-950 text-xs font-extrabold transition-colors whitespace-nowrap cursor-pointer"
            >
              {isUploadingAudio ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Upload className="w-4 h-4" />
              )}
              <span>Simpan ke Playlist</span>
            </button>
          </div>
        </form>

        {audioNotice && (
          <div
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold border ${
              audioNotice.type === 'ok'
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
                : 'bg-rose-500/15 border-rose-500/40 text-rose-200'
            }`}
          >
            {audioNotice.text}
          </div>
        )}
      </div>

      {/* ==================== MANAJER FOTO LATAR PANGGUNG 3D ==================== */}
      <div className="rounded-2xl bg-slate-950 border border-slate-800 p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-sm font-extrabold text-white flex items-center gap-2">
              <ImageIcon className="w-4 h-4 text-sky-400" />
              <span>Manajer Foto Latar Panggung 3D (Background JOE &amp; JORA)</span>
            </h4>
            <p className="text-xs text-slate-400 mt-0.5">
              Unggah foto halaman sekolah, ruang kelas, atau kegiatan SMPN 2 BIAU sebagai latar panggung 3D secara instan.
            </p>
          </div>
          {activeStageBackgroundId !== 'default' && (
            <button
              type="button"
              onClick={() => onSelectStageBackground('default')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-200 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Kembalikan Latar Tugu Buol</span>
            </button>
          )}
        </div>

        {/* Upload New Background Photo Form */}
        <form
          onSubmit={(e) => void handleUploadBgSubmit(e)}
          className="rounded-xl bg-slate-900/75 border border-slate-800 p-3.5 space-y-2.5"
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                Pilih Foto Latar (JPG / PNG / WebP)
              </label>
              <input
                ref={bgInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
                onChange={handleBgFilePick}
                className="w-full text-xs text-slate-300 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-sky-600 file:text-white file:font-bold file:cursor-pointer bg-slate-950 border border-slate-700 rounded-xl p-1"
              />
            </div>
            <div>
              <label
                htmlFor="custom-bg-name"
                className="block text-[11px] font-semibold text-slate-300 mb-1"
              >
                Nama Foto Latar
              </label>
              <input
                id="custom-bg-name"
                type="text"
                value={bgName}
                onChange={(e) => setBgName(e.target.value)}
                maxLength={72}
                placeholder="Mis. Lapangan Upacara SMPN 2 BIAU"
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
              />
            </div>
            <div className="flex items-end">
              <button
                type="submit"
                disabled={!selectedBgFile || isUploadingBg}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-45 text-white text-xs font-extrabold transition-colors whitespace-nowrap cursor-pointer"
              >
                {isUploadingBg ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Upload className="w-4 h-4" />
                )}
                <span>Unggah &amp; Pasang Latar</span>
              </button>
            </div>
          </div>
          {bgNotice && (
            <div
              className={`px-3 py-2 rounded-lg text-xs font-semibold border ${
                bgNotice.type === 'ok'
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
                  : 'bg-rose-500/15 border-rose-500/40 text-rose-200'
              }`}
            >
              {bgNotice.text}
            </div>
          )}
        </form>

        {/* Gallery of Default + Custom Backgrounds */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {/* Default Built-in Background Card */}
          <div
            className={`rounded-xl overflow-hidden border transition-colors flex flex-col ${
              activeStageBackgroundId === 'default'
                ? 'border-amber-400 bg-amber-500/10'
                : 'border-slate-800 bg-slate-900/70'
            }`}
          >
            <div className="h-28 w-full bg-slate-900 overflow-hidden relative">
              <img
                src={SCHOOL_COURTYARD_IMAGE}
                alt="Tugu Kota Buol Sunset (Bawaan)"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-3 flex-1 flex flex-col justify-between gap-2">
              <div>
                <div className="text-xs font-bold text-white truncate">
                  Tugu Kota Buol (Sunset)
                </div>
                <div className="text-[11px] text-slate-400">Latar bawaan utama</div>
              </div>
              <button
                type="button"
                disabled={activeStageBackgroundId === 'default'}
                onClick={() => onSelectStageBackground('default')}
                className={`w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                  activeStageBackgroundId === 'default'
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-400/40 cursor-default'
                    : 'bg-slate-800 hover:bg-slate-700 text-white cursor-pointer'
                }`}
              >
                <Check className="w-3.5 h-3.5" />
                <span>{activeStageBackgroundId === 'default' ? 'Sedang Aktif' : 'Gunakan Latar'}</span>
              </button>
            </div>
          </div>

          {/* Custom Uploaded Backgrounds */}
          {customBackgrounds.map((bg) => {
            const isActive = activeStageBackgroundId === bg.id;
            return (
              <div
                key={bg.id}
                className={`rounded-xl overflow-hidden border transition-colors flex flex-col ${
                  isActive
                    ? 'border-amber-400 bg-amber-500/10'
                    : 'border-slate-800 bg-slate-900/70'
                }`}
              >
                <div className="h-28 w-full bg-slate-900 overflow-hidden relative">
                  <img
                    src={bg.objectUrl}
                    alt={bg.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-3 flex-1 flex flex-col justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-white truncate">{bg.name}</div>
                    <div className="text-[11px] text-slate-400 tabular-nums">
                      Kustom · {formatBytesIndonesian(bg.fileSize)}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={isActive}
                      onClick={() => onSelectStageBackground(bg.id)}
                      className={`flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                        isActive
                          ? 'bg-amber-500/20 text-amber-300 border border-amber-400/40 cursor-default'
                          : 'bg-sky-600 hover:bg-sky-500 text-white cursor-pointer'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{isActive ? 'Aktif' : 'Gunakan'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void onDeleteCustomBackground(bg.id)}
                      aria-label={`Hapus foto latar ${bg.name}`}
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-600/30 border border-slate-700 hover:border-rose-500/50 text-slate-300 hover:text-rose-200 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
