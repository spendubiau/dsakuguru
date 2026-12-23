import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  Check,
  Copy,
  ExternalLink,
  Smartphone,
  Sparkles,
  Wifi,
  X,
} from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';

interface RemotePairingModalProps {
  isOpen: boolean;
  roomCode: string;
  connectedRemotes: number;
  wsConnected: boolean;
  onClose: () => void;
  onOpenLocalRemoteMode: () => void;
}

export const RemotePairingModal: React.FC<RemotePairingModalProps> = ({
  isOpen,
  roomCode,
  connectedRemotes,
  wsConnected,
  onClose,
  onOpenLocalRemoteMode,
}) => {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);

  const remoteUrl = `${window.location.origin}/?mode=remote&room=${encodeURIComponent(roomCode)}`;

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    QRCode.toDataURL(remoteUrl, {
      width: 240,
      margin: 2,
      color: {
        dark: '#0f172a',
        light: '#ffffff',
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });

    return () => {
      active = false;
    };
  }, [isOpen, remoteUrl]);

  if (!isOpen) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(remoteUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-slate-950/80 flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl rounded-2xl bg-slate-900 border border-slate-700 text-slate-100 shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="px-5 py-4 bg-gradient-to-r from-[#0d2459] to-[#173b8f] border-b border-slate-700 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-sky-400/20 border border-sky-300/40 flex items-center justify-center">
              <Smartphone className="w-5 h-5 text-sky-200" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white leading-tight">
                Kontrol Papan Interaktif Digital dari HP Guru
              </h2>
              <p className="text-xs text-sky-200/90">
                Scan QR ini dari HP agar bisa mengendalikan JOE &amp; JORA, slide, presensi, musik, &amp; perintah suara jarak jauh
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup jendela Kontrol HP"
            className="p-1.5 rounded-lg bg-slate-950/40 hover:bg-slate-950/70 text-slate-200 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 grid grid-cols-1 sm:grid-cols-12 gap-5 items-center">
          {/* Left: Scannable QR Code */}
          <div className="sm:col-span-5 flex flex-col items-center gap-2.5">
            <div className="p-3 rounded-2xl bg-white shadow-lg border-4 border-sky-500/30">
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt={`QR Code Remote HP Guru ruang ${roomCode}`}
                  referrerPolicy="no-referrer"
                  className="w-44 h-44 block"
                />
              ) : (
                <div className="w-44 h-44 flex items-center justify-center text-xs text-slate-500">
                  Membuat QR...
                </div>
              )}
            </div>
            <div className="text-center">
              <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                Kode Ruang Papan Interaktif
              </p>
              <p className="text-2xl font-mono font-extrabold tracking-widest text-amber-300 mt-0.5">
                {roomCode}
              </p>
            </div>
          </div>

          {/* Right: Live Connection Status + Instructions + Android PWA Install */}
          <div className="sm:col-span-7 space-y-3.5">
            <div className="rounded-xl bg-slate-950/80 border border-slate-800 p-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs">
                <Wifi
                  className={`w-4 h-4 ${
                    connectedRemotes > 0
                      ? 'text-emerald-400'
                      : wsConnected
                      ? 'text-sky-400'
                      : 'text-amber-400'
                  }`}
                />
                <span className="font-semibold text-slate-100">
                  {connectedRemotes > 0
                    ? `${connectedRemotes} HP Guru Terhubung ke Papan`
                    : wsConnected
                    ? 'Siap Dipindai dari HP Guru'
                    : 'Menyambungkan server remote...'}
                </span>
              </div>
              {connectedRemotes > 0 && (
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
              )}
            </div>

            <ol className="text-xs text-slate-300 space-y-1.5 list-decimal list-inside leading-relaxed">
              <li>
                Scan <strong>QR Code</strong> di samping memakai kamera HP, atau buka aplikasi di HP lalu klik <strong>Remote HP</strong> dan masukkan kode <strong>{roomCode}</strong>.
              </li>
              <li>
                Dari HP, Anda bisa mengatur <strong>JOE &amp; JORA</strong>, kirim perintah suara/teks jarak jauh, pindah slide, mulai presensi, pilih pemimpin doa, hingga memutar musik daerah Buol.
              </li>
              <li>
                Tips cepat: di Papan Interaktif Digital, Anda juga bisa langsung berkata <strong>"Halo Joe, buka Remote HP"</strong> untuk menampilkan QR ini kapan saja.
              </li>
            </ol>

            {/* Copy Link & Local Preview Actions */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => void handleCopy()}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold transition-colors cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Link Disalin!' : 'Salin Link HP'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenLocalRemoteMode();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 text-xs font-semibold transition-colors cursor-pointer"
              >
                <ExternalLink className="w-3.5 h-3.5 text-sky-400" />
                <span>Pratinjau Tampilan HP</span>
              </button>
            </div>

            {/* Android / iOS PWA Install Bar */}
            <div className="pt-2 border-t border-slate-800 flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-1.5 text-[11px] text-emerald-300 font-medium">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Mendukung Instalasi Android (PWA)</span>
              </div>
              <PWAInstallButton compact alwaysShowGuide />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
