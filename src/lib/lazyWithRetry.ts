import { lazy, type ComponentType, type LazyExoticComponent } from 'react';

const CHUNK_RELOAD_GUARD_KEY = 'pak_guru_lazy_chunk_reloaded_v1';

function isDynamicImportFailure(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err || '');
  return (
    /failed to fetch dynamically imported module/i.test(msg) ||
    /importing a module script failed/i.test(msg) ||
    /error loading dynamically imported module/i.test(msg) ||
    /loading chunk .* failed/i.test(msg) ||
    /chunkloaderror/i.test(msg)
  );
}

/**
 * Resilient wrapper around React.lazy() that automatically retries transient
 * network/dev-server restart dynamic import failures and performs a guarded
 * single cache-refresh reload if a browser tab holds stale Vite chunk hashes.
 */
export function lazyWithRetry<T extends ComponentType<any>>(
  importer: () => Promise<{ default: T }>
): LazyExoticComponent<T> {
  return lazy(async () => {
    const retryDelays = [350, 800, 1400];
    let lastError: unknown;

    for (let attempt = 0; attempt <= retryDelays.length; attempt++) {
      try {
        const mod = await importer();
        if (typeof window !== 'undefined') {
          try {
            sessionStorage.removeItem(CHUNK_RELOAD_GUARD_KEY);
          } catch {
            // ignore storage errors
          }
        }
        return mod;
      } catch (err) {
        lastError = err;
        if (!isDynamicImportFailure(err) || attempt === retryDelays.length) {
          break;
        }
        await new Promise<void>((resolve) => setTimeout(resolve, retryDelays[attempt]));
      }
    }

    if (isDynamicImportFailure(lastError) && typeof window !== 'undefined') {
      try {
        const alreadyReloaded = sessionStorage.getItem(CHUNK_RELOAD_GUARD_KEY);
        if (!alreadyReloaded) {
          sessionStorage.setItem(CHUNK_RELOAD_GUARD_KEY, '1');
          window.location.reload();
          return await new Promise<{ default: T }>(() => {
            // Keep suspense pending while page reloads cleanly
          });
        }
      } catch {
        // fall through to ErrorBoundary if sessionStorage unavailable
      }
    }

    throw lastError;
  });
}
