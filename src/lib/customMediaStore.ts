/**
 * Persistent browser-local IndexedDB store for teacher-uploaded custom classroom music (MP3/WAV/OGG/M4A)
 * and custom 3D stage background photos (JPG/PNG/WebP).
 *
 * Uses IndexedDB Blobs instead of Firestore documents (1 MB cap) or localStorage (5 MB cap)
 * so Pak Guru Asari can store full-length songs and HD school photos reliably offline & across reloads.
 */

const DB_NAME = 'pak_guru_asari_custom_media_v1';
const DB_VERSION = 1;
const TRACK_STORE = 'customTracks';
const BG_STORE = 'customBackgrounds';
const ACTIVE_BG_STORAGE_KEY = 'pak_guru_asari_active_stage_bg_v1';

export interface StoredCustomTrackRecord {
  id: string;
  title: string;
  shortLabel: string;
  badge: string;
  description: string;
  mimeType: string;
  fileSize: number;
  createdAt: number;
  blob: Blob;
}

export interface CustomMusicTrackItem {
  id: string;
  title: string;
  shortLabel: string;
  badge: string;
  description: string;
  mimeType: string;
  fileSize: number;
  createdAt: number;
  objectUrl: string;
}

export interface StoredCustomBackgroundRecord {
  id: string;
  name: string;
  description: string;
  mimeType: string;
  fileSize: number;
  createdAt: number;
  blob: Blob;
}

export interface CustomStageBackgroundItem {
  id: string;
  name: string;
  description: string;
  mimeType: string;
  fileSize: number;
  createdAt: number;
  objectUrl: string;
}

function isIndexedDbSupported(): boolean {
  return typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined';
}

function openMediaDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!isIndexedDbSupported()) {
      reject(new Error('IndexedDB tidak tersedia di browser ini.'));
      return;
    }
    const req = window.indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(TRACK_STORE)) {
        db.createObjectStore(TRACK_STORE, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(BG_STORE)) {
        db.createObjectStore(BG_STORE, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Gagal membuka penyimpanan media lokal.'));
  });
}

export async function loadCustomMusicTracks(): Promise<CustomMusicTrackItem[]> {
  if (!isIndexedDbSupported()) return [];
  try {
    const db = await openMediaDb();
    const records = await new Promise<StoredCustomTrackRecord[]>((resolve, reject) => {
      const tx = db.transaction(TRACK_STORE, 'readonly');
      const store = tx.objectStore(TRACK_STORE);
      const req = store.getAll();
      req.onsuccess = () => resolve((req.result as StoredCustomTrackRecord[]) || []);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return records
      .sort((a, b) => a.createdAt - b.createdAt)
      .map((rec) => ({
        id: rec.id,
        title: rec.title,
        shortLabel: rec.shortLabel,
        badge: rec.badge,
        description: rec.description,
        mimeType: rec.mimeType,
        fileSize: rec.fileSize,
        createdAt: rec.createdAt,
        objectUrl: URL.createObjectURL(rec.blob),
      }));
  } catch {
    return [];
  }
}

export async function saveCustomMusicTrack(
  file: File,
  meta: { title: string; badge?: string; description?: string }
): Promise<CustomMusicTrackItem> {
  const cleanTitle = meta.title.trim().slice(0, 80) || file.name.replace(/\.[^.]+$/, '');
  const cleanBadge = (meta.badge || 'Lagu Kustom').trim().slice(0, 28);
  const cleanDesc =
    (meta.description || '').trim().slice(0, 180) ||
    `Lagu unggahan Pak Guru Asari (${file.name}).`;

  const record: StoredCustomTrackRecord = {
    id: `custom_track_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    title: cleanTitle,
    shortLabel: cleanTitle,
    badge: cleanBadge,
    description: cleanDesc,
    mimeType: file.type || 'audio/mpeg',
    fileSize: file.size,
    createdAt: Date.now(),
    blob: file,
  };

  const db = await openMediaDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(TRACK_STORE, 'readwrite');
    tx.objectStore(TRACK_STORE).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Gagal menyimpan file lagu.'));
  });
  db.close();

  return {
    id: record.id,
    title: record.title,
    shortLabel: record.shortLabel,
    badge: record.badge,
    description: record.description,
    mimeType: record.mimeType,
    fileSize: record.fileSize,
    createdAt: record.createdAt,
    objectUrl: URL.createObjectURL(record.blob),
  };
}

export async function deleteCustomMusicTrack(id: string): Promise<void> {
  if (!isIndexedDbSupported()) return;
  const db = await openMediaDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(TRACK_STORE, 'readwrite');
    tx.objectStore(TRACK_STORE).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

export async function loadCustomStageBackgrounds(): Promise<CustomStageBackgroundItem[]> {
  if (!isIndexedDbSupported()) return [];
  try {
    const db = await openMediaDb();
    const records = await new Promise<StoredCustomBackgroundRecord[]>((resolve, reject) => {
      const tx = db.transaction(BG_STORE, 'readonly');
      const store = tx.objectStore(BG_STORE);
      const req = store.getAll();
      req.onsuccess = () => resolve((req.result as StoredCustomBackgroundRecord[]) || []);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return records
      .sort((a, b) => b.createdAt - a.createdAt)
      .map((rec) => ({
        id: rec.id,
        name: rec.name,
        description: rec.description,
        mimeType: rec.mimeType,
        fileSize: rec.fileSize,
        createdAt: rec.createdAt,
        objectUrl: URL.createObjectURL(rec.blob),
      }));
  } catch {
    return [];
  }
}

export async function saveCustomStageBackground(
  file: File,
  meta: { name: string; description?: string }
): Promise<CustomStageBackgroundItem> {
  const cleanName = meta.name.trim().slice(0, 72) || file.name.replace(/\.[^.]+$/, '');
  const cleanDesc =
    (meta.description || '').trim().slice(0, 140) || 'Foto latar panggung unggahan guru.';

  const record: StoredCustomBackgroundRecord = {
    id: `custom_bg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name: cleanName,
    description: cleanDesc,
    mimeType: file.type || 'image/jpeg',
    fileSize: file.size,
    createdAt: Date.now(),
    blob: file,
  };

  const db = await openMediaDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(BG_STORE, 'readwrite');
    tx.objectStore(BG_STORE).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Gagal menyimpan foto latar.'));
  });
  db.close();

  return {
    id: record.id,
    name: record.name,
    description: record.description,
    mimeType: record.mimeType,
    fileSize: record.fileSize,
    createdAt: record.createdAt,
    objectUrl: URL.createObjectURL(record.blob),
  };
}

export async function deleteCustomStageBackground(id: string): Promise<void> {
  if (!isIndexedDbSupported()) return;
  const db = await openMediaDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(BG_STORE, 'readwrite');
    tx.objectStore(BG_STORE).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

export function loadActiveStageBackgroundId(): string {
  if (typeof window === 'undefined') return 'default';
  try {
    return window.localStorage.getItem(ACTIVE_BG_STORAGE_KEY) || 'default';
  } catch {
    return 'default';
  }
}

export function saveActiveStageBackgroundId(id: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ACTIVE_BG_STORAGE_KEY, id || 'default');
  } catch {
    // Ignore storage errors
  }
}
