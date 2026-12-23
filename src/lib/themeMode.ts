import { useCallback, useEffect, useSyncExternalStore } from 'react';

export type AppThemeMode = 'day' | 'night';

const THEME_STORAGE_KEY = 'pak_guru_asari_theme_mode_v2';
const THEME_CHANGE_EVENT = 'pak_guru_asari_theme_change';

type ThemeListener = () => void;
const listeners = new Set<ThemeListener>();

export function loadAppThemeMode(): AppThemeMode {
  if (typeof window === 'undefined') return 'day';
  try {
    const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (raw === 'day' || raw === 'night') return raw;
  } catch {
    // ignore storage errors
  }
  return 'day';
}

let currentThemeMode: AppThemeMode = loadAppThemeMode();

export function applyAppThemeToDocument(mode: AppThemeMode): void {
  if (typeof document === 'undefined') return;
  document.documentElement.dataset.theme = mode;
  document.documentElement.style.colorScheme = mode === 'day' ? 'light' : 'dark';
}

function notifyThemeListeners(): void {
  listeners.forEach((listener) => listener());
}

export function saveAppThemeMode(mode: AppThemeMode): void {
  currentThemeMode = mode;
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, mode);
  } catch {
    // ignore storage errors
  }
  applyAppThemeToDocument(mode);
  notifyThemeListeners();
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent<AppThemeMode>(THEME_CHANGE_EVENT, { detail: mode }));
  }
}

let windowListenersBound = false;

function ensureWindowListeners(): void {
  if (windowListenersBound || typeof window === 'undefined') return;
  windowListenersBound = true;

  window.addEventListener('storage', (ev: StorageEvent) => {
    if (ev.key === THEME_STORAGE_KEY && (ev.newValue === 'day' || ev.newValue === 'night')) {
      if (currentThemeMode !== ev.newValue) {
        currentThemeMode = ev.newValue;
        applyAppThemeToDocument(ev.newValue);
        notifyThemeListeners();
      }
    }
  });
}

function subscribeThemeMode(listener: ThemeListener): () => void {
  ensureWindowListeners();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getThemeSnapshot(): AppThemeMode {
  return currentThemeMode;
}

function getThemeServerSnapshot(): AppThemeMode {
  return 'day';
}

export function useAppThemeMode(): {
  themeMode: AppThemeMode;
  isDay: boolean;
  setThemeMode: (mode: AppThemeMode) => void;
  toggleThemeMode: () => void;
} {
  const themeMode = useSyncExternalStore(
    subscribeThemeMode,
    getThemeSnapshot,
    getThemeServerSnapshot
  );

  useEffect(() => {
    applyAppThemeToDocument(themeMode);
  }, [themeMode]);

  const setThemeMode = useCallback((next: AppThemeMode) => {
    saveAppThemeMode(next);
  }, []);

  const toggleThemeMode = useCallback(() => {
    const next: AppThemeMode = currentThemeMode === 'day' ? 'night' : 'day';
    saveAppThemeMode(next);
  }, []);

  return {
    themeMode,
    isDay: themeMode === 'day',
    setThemeMode,
    toggleThemeMode,
  };
}
