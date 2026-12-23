import { createRoot } from 'react-dom/client';
import { PortalRoot } from './PortalRoot.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <PortalRoot />
  </ErrorBoundary>
);

// Clean up any legacy offline service workers & caches silently
if ('serviceWorker' in navigator) {
  navigator.serviceWorker
    .getRegistrations()
    .then((regs) => {
      for (const reg of regs) {
        void reg.unregister();
      }
    })
    .catch(() => undefined);
}
if ('caches' in window) {
  caches
    .keys()
    .then((keys) => {
      for (const key of keys) {
        if (key.startsWith('guru-asari-')) {
          void caches.delete(key);
        }
      }
    })
    .catch(() => undefined);
}
