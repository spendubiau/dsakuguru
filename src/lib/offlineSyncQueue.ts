import type { ClassRoster, DailyAttendanceRecord } from '../data/classroomData';
import type { AdminSchoolSettings } from './firebase';

const OFFLINE_SYNC_QUEUE_KEY = 'pak_guru_asari_offline_sync_queue_v1';

export interface OfflineSyncQueueState {
  attendance: Record<string, DailyAttendanceRecord>;
  rosters: Record<string, ClassRoster>;
  deletedRosterIds: string[];
  adminSettings: AdminSchoolSettings | null;
  lastSyncedAt: string | null;
}

const EMPTY_QUEUE: OfflineSyncQueueState = {
  attendance: {},
  rosters: {},
  deletedRosterIds: [],
  adminSettings: null,
  lastSyncedAt: null,
};

export function loadOfflineSyncQueue(): OfflineSyncQueueState {
  if (typeof window === 'undefined') return { ...EMPTY_QUEUE };
  try {
    const raw = window.localStorage.getItem(OFFLINE_SYNC_QUEUE_KEY);
    if (!raw) return { ...EMPTY_QUEUE };
    const parsed = JSON.parse(raw) as Partial<OfflineSyncQueueState>;
    return {
      attendance: parsed.attendance && typeof parsed.attendance === 'object' ? parsed.attendance : {},
      rosters: parsed.rosters && typeof parsed.rosters === 'object' ? parsed.rosters : {},
      deletedRosterIds: Array.isArray(parsed.deletedRosterIds) ? parsed.deletedRosterIds : [],
      adminSettings: parsed.adminSettings ?? null,
      lastSyncedAt: typeof parsed.lastSyncedAt === 'string' ? parsed.lastSyncedAt : null,
    };
  } catch {
    return { ...EMPTY_QUEUE };
  }
}

function saveOfflineSyncQueue(queue: OfflineSyncQueueState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(OFFLINE_SYNC_QUEUE_KEY, JSON.stringify(queue));
  } catch {
    // Ignore storage quota issues
  }
}

export function getOfflinePendingCount(queue?: OfflineSyncQueueState): number {
  const q = queue ?? loadOfflineSyncQueue();
  return (
    Object.keys(q.attendance).length +
    Object.keys(q.rosters).length +
    q.deletedRosterIds.length +
    (q.adminSettings ? 1 : 0)
  );
}

export function enqueueOfflineAttendance(
  recKey: string,
  record: DailyAttendanceRecord
): number {
  const q = loadOfflineSyncQueue();
  q.attendance[recKey] = record;
  saveOfflineSyncQueue(q);
  return getOfflinePendingCount(q);
}

export function enqueueOfflineRoster(roster: ClassRoster): number {
  const q = loadOfflineSyncQueue();
  q.rosters[roster.id] = roster;
  q.deletedRosterIds = q.deletedRosterIds.filter((id) => id !== roster.id);
  saveOfflineSyncQueue(q);
  return getOfflinePendingCount(q);
}

export function enqueueOfflineDeletedRoster(rosterId: string): number {
  const q = loadOfflineSyncQueue();
  delete q.rosters[rosterId];
  if (!q.deletedRosterIds.includes(rosterId)) {
    q.deletedRosterIds.push(rosterId);
  }
  saveOfflineSyncQueue(q);
  return getOfflinePendingCount(q);
}

export function enqueueOfflineAdminSettings(settings: AdminSchoolSettings): number {
  const q = loadOfflineSyncQueue();
  q.adminSettings = settings;
  saveOfflineSyncQueue(q);
  return getOfflinePendingCount(q);
}

export async function flushOfflineSyncQueue(handlers: {
  saveAttendance: (rec: DailyAttendanceRecord) => Promise<void>;
  saveRoster: (roster: ClassRoster) => Promise<void>;
  deleteRoster: (rosterId: string) => Promise<void>;
  saveAdminSettings: (settings: AdminSchoolSettings) => Promise<void>;
}): Promise<{ syncedCount: number; remainingCount: number; lastSyncedAt: string | null }> {
  const q = loadOfflineSyncQueue();
  let syncedCount = 0;

  for (const [key, rec] of Object.entries(q.attendance)) {
    try {
      await handlers.saveAttendance(rec);
      delete q.attendance[key];
      syncedCount += 1;
    } catch {
      // Keep in queue for next retry
    }
  }

  for (const [id, roster] of Object.entries(q.rosters)) {
    try {
      await handlers.saveRoster(roster);
      delete q.rosters[id];
      syncedCount += 1;
    } catch {
      // Keep in queue for next retry
    }
  }

  const stillDeleted: string[] = [];
  for (const rosterId of q.deletedRosterIds) {
    try {
      await handlers.deleteRoster(rosterId);
      syncedCount += 1;
    } catch {
      stillDeleted.push(rosterId);
    }
  }
  q.deletedRosterIds = stillDeleted;

  if (q.adminSettings) {
    try {
      await handlers.saveAdminSettings(q.adminSettings);
      q.adminSettings = null;
      syncedCount += 1;
    } catch {
      // Keep in queue for next retry
    }
  }

  if (syncedCount > 0) {
    q.lastSyncedAt = new Date().toISOString();
  }
  saveOfflineSyncQueue(q);

  return {
    syncedCount,
    remainingCount: getOfflinePendingCount(q),
    lastSyncedAt: q.lastSyncedAt,
  };
}
