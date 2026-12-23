/**
 * Helper utilities for the "Unduh Aplikasi D'Saku Guru" Google Drive APK download button
 * on the initial Portal Gateway screen.
 */

const DSAKU_DRIVE_URL_STORAGE_KEY = 'dsaku_guru_google_drive_url_v2';

/**
 * Default Google Drive share URL embedded permanently for all visitors
 * (Aplikasi D'Saku Guru APK — File ID: 1rDBFQAnxeWYWhp3IivCLFfw9VPtJphMy).
 */
export const DEFAULT_DSAKU_DRIVE_URL =
  'https://drive.google.com/file/d/1rDBFQAnxeWYWhp3IivCLFfw9VPtJphMy/view?usp=sharing';

export interface ParsedDriveDownload {
  isValid: boolean;
  isGoogleDrive: boolean;
  isFolder: boolean;
  fileId: string | null;
  viewUrl: string;
  directDownloadUrl: string;
}

export function loadDSakuDriveUrl(): string {
  if (typeof window !== 'undefined') {
    try {
      const saved = window.localStorage.getItem(DSAKU_DRIVE_URL_STORAGE_KEY);
      if (saved && saved.trim()) {
        return saved.trim();
      }
    } catch {
      // ignore localStorage read errors
    }
  }
  return DEFAULT_DSAKU_DRIVE_URL;
}

export function saveDSakuDriveUrl(url: string): void {
  if (typeof window === 'undefined') return;
  try {
    const trimmed = extractFirstHttpUrl(url) ?? url.trim();
    if (!trimmed) {
      window.localStorage.removeItem(DSAKU_DRIVE_URL_STORAGE_KEY);
    } else {
      window.localStorage.setItem(DSAKU_DRIVE_URL_STORAGE_KEY, trimmed);
    }
  } catch {
    // ignore localStorage write errors
  }
}

/**
 * Extracts the first HTTP(S) URL even when pasted from Android Share sheet
 * along with extra file-name text, or normalizes a bare `drive.google.com/...`
 * link or raw Google Drive File ID.
 */
export function extractFirstHttpUrl(rawInput: string): string | null {
  const trimmed = rawInput.trim();
  if (!trimmed) return null;

  const match = trimmed.match(/https?:\/\/[^\s"'<>]+/i);
  if (match) {
    return match[0].replace(/[),.;]+$/, '');
  }

  // Handle pasted "drive.google.com/..." without https:// prefix
  const bareDriveMatch = trimmed.match(/drive\.google\.com\/[^\s"'<>]+/i);
  if (bareDriveMatch) {
    return `https://${bareDriveMatch[0].replace(/[),.;]+$/, '')}`;
  }

  // Handle raw Google Drive File ID (typically 20-44 alphanumeric/_/- chars)
  if (/^[a-zA-Z0-9_-]{18,60}$/.test(trimmed)) {
    return `https://drive.google.com/file/d/${trimmed}/view?usp=sharing`;
  }

  return null;
}

/**
 * Safely validates an HTTP(S) URL and converts Google Drive APK share links
 * into direct-download URLs (`drive.usercontent.google.com/download?...&confirm=t`)
 * so Android & desktop browsers download the .apk directly instead of showing
 * Google Drive's "File tidak didukung / Pratinjau tidak tersedia" screen.
 */
export function parseGoogleDriveDownloadLinks(rawInput: string): ParsedDriveDownload {
  const extracted = extractFirstHttpUrl(rawInput.trim());
  if (!extracted) {
    return {
      isValid: false,
      isGoogleDrive: false,
      isFolder: false,
      fileId: null,
      viewUrl: '',
      directDownloadUrl: '',
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(extracted);
  } catch {
    return {
      isValid: false,
      isGoogleDrive: false,
      isFolder: false,
      fileId: null,
      viewUrl: '',
      directDownloadUrl: '',
    };
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return {
      isValid: false,
      isGoogleDrive: false,
      isFolder: false,
      fileId: null,
      viewUrl: '',
      directDownloadUrl: '',
    };
  }

  const host = parsed.hostname.toLowerCase();
  const isGoogleDrive =
    host === 'drive.google.com' ||
    host === 'docs.google.com' ||
    host === 'drive.usercontent.google.com';

  if (!isGoogleDrive) {
    return {
      isValid: true,
      isGoogleDrive: false,
      isFolder: false,
      fileId: null,
      viewUrl: parsed.toString(),
      directDownloadUrl: parsed.toString(),
    };
  }

  // Folder link
  if (/\/drive\/(?:u\/\d+\/)?folders\/[a-zA-Z0-9_-]+/.test(parsed.pathname)) {
    return {
      isValid: true,
      isGoogleDrive: true,
      isFolder: true,
      fileId: null,
      viewUrl: parsed.toString(),
      directDownloadUrl: parsed.toString(),
    };
  }

  // Extract Google Drive file ID from /file/d/<ID>/..., /d/<ID>/..., or ?id=<ID>
  const pathMatch = parsed.pathname.match(/\/(?:file\/)?d\/([a-zA-Z0-9_-]{10,})/);
  const queryId = parsed.searchParams.get('id');
  const fileId =
    pathMatch?.[1] ?? (queryId && /^[a-zA-Z0-9_-]{10,}$/.test(queryId) ? queryId : null);

  if (fileId) {
    return {
      isValid: true,
      isGoogleDrive: true,
      isFolder: false,
      fileId,
      viewUrl: `https://drive.google.com/file/d/${fileId}/view?usp=sharing`,
      // Direct APK download endpoint that bypasses Drive's "No preview / Unsupported file" page
      directDownloadUrl: `https://drive.usercontent.google.com/download?id=${fileId}&export=download&confirm=t`,
    };
  }

  return {
    isValid: true,
    isGoogleDrive: true,
    isFolder: false,
    fileId: null,
    viewUrl: parsed.toString(),
    directDownloadUrl: parsed.toString(),
  };
}
