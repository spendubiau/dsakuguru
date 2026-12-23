import React, { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AlertCircle, CheckCircle2, FileText, X } from 'lucide-react';

export interface PdfToastMessage {
  id: number;
  type: 'success' | 'error';
  title: string;
  detail: string;
}

interface PdfExportToastProps {
  toast: PdfToastMessage | null;
  onDismiss: () => void;
}

export const PdfExportToast: React.FC<PdfExportToastProps> = ({ toast, onDismiss }) => {
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => {
      onDismiss();
    }, 4500);
    return () => window.clearTimeout(timer);
  }, [toast, onDismiss]);

  return (
    <AnimatePresence>
      {toast && (
        <motion.div
          key={toast.id}
          initial={{ opacity: 0, y: 24, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 16, scale: 0.96 }}
          transition={{ type: 'spring', stiffness: 360, damping: 28 }}
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-[90] max-w-sm w-[calc(100vw-2.5rem)] pointer-events-auto"
        >
          <div
            className={`rounded-2xl border shadow-2xl px-4 py-3.5 flex items-start gap-3 ${
              toast.type === 'success'
                ? 'bg-slate-900 border-emerald-500/50 text-slate-100 shadow-emerald-950/50'
                : 'bg-slate-900 border-rose-500/50 text-slate-100 shadow-rose-950/50'
            }`}
          >
            <div
              className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 mt-0.5 ${
                toast.type === 'success'
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400'
                  : 'bg-rose-500/15 border-rose-500/40 text-rose-400'
              }`}
            >
              {toast.type === 'success' ? (
                <CheckCircle2 className="w-5 h-5" />
              ) : (
                <AlertCircle className="w-5 h-5" />
              )}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <FileText
                  className={`w-3.5 h-3.5 shrink-0 ${
                    toast.type === 'success' ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                />
                <p className="text-xs font-extrabold text-white truncate">{toast.title}</p>
              </div>
              <p className="text-[11px] text-slate-300 mt-1 leading-relaxed break-words">
                {toast.detail}
              </p>
            </div>

            <button
              type="button"
              onClick={onDismiss}
              aria-label="Tutup notifikasi"
              className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
