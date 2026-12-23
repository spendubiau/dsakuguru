import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'Terjadi kesalahan tidak terduga pada aplikasi.',
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('App ErrorBoundary caught error:', error, info);
    const msg = error?.message || '';
    const isStaleBundleMismatch =
      msg.includes("reading 'useMemo'") ||
      msg.includes("reading 'useState'") ||
      msg.includes("reading 'useEffect'") ||
      msg.includes('Invalid hook call') ||
      /failed to fetch dynamically imported module/i.test(msg) ||
      /importing a module script failed/i.test(msg) ||
      /error loading dynamically imported module/i.test(msg) ||
      /loading chunk .* failed/i.test(msg);

    if (isStaleBundleMismatch && typeof window !== 'undefined') {
      const recoveryKey = 'pak_guru_sw_cache_recovered';
      if (!sessionStorage.getItem(recoveryKey)) {
        sessionStorage.setItem(recoveryKey, '1');
        void this.clearCacheAndReload();
      }
    }
  }

  private async clearCacheAndReload(): Promise<void> {
    try {
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.update().catch(() => undefined)));
      }
    } catch {
      // ignore cache cleanup failures
    }
    window.location.reload();
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen w-full bg-slate-950 text-slate-100 flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-2xl bg-slate-900 border border-slate-700 p-6 space-y-4">
            <h1 className="text-lg font-bold text-white">Gangguan Sementara</h1>
            <p className="text-sm text-slate-300 break-words">{this.state.errorMessage}</p>
            <button
              type="button"
              onClick={() => void this.clearCacheAndReload()}
              className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold cursor-pointer"
            >
              Muat Ulang Aplikasi
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
