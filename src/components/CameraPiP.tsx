import React from 'react';
import { Camera, RefreshCw, X } from 'lucide-react';

interface CameraPiPProps {
  isOpen: boolean;
  cameraChecking: boolean;
  cameraFacing: 'user' | 'environment';
  hasMultipleCameras: boolean;
  attachVideoElement: (el: HTMLVideoElement | null) => void;
  onSwitchCamera: () => void;
  onClose: () => void;
}

export const CameraPiP: React.FC<CameraPiPProps> = ({
  isOpen,
  cameraChecking,
  cameraFacing,
  hasMultipleCameras,
  attachVideoElement,
  onSwitchCamera,
  onClose,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed bottom-24 left-4 z-30 w-56 sm:w-64 rounded-2xl bg-slate-950 border border-sky-500/50 shadow-2xl overflow-hidden">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-2 px-3 py-1.5 bg-slate-900 border-b border-slate-800 text-[11px] text-slate-200">
        <div className="flex items-center gap-1.5 min-w-0">
          <Camera className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          <span className="font-semibold truncate">
            {cameraChecking ? 'Memeriksa gerakan...' : 'Kamera Kelas Live'}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onSwitchCamera}
            title={
              hasMultipleCameras
                ? 'Ganti perangkat webcam'
                : cameraFacing === 'user'
                ? 'Ganti ke kamera belakang'
                : 'Ganti ke kamera depan'
            }
            className="p-1 rounded-md text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Matikan kamera"
            className="p-1 rounded-md text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Live Video Stream */}
      <div className="relative aspect-[4/3] w-full bg-slate-900">
        <video
          ref={attachVideoElement}
          autoPlay
          playsInline
          muted
          className={`w-full h-full object-cover ${cameraFacing === 'user' ? 'scale-x-[-1]' : ''}`}
        />
      </div>
    </div>
  );
};
