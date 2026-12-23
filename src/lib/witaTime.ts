/**
 * Central Sulawesi (Sulawesi Tengah / Kabupaten Buol) Timezone Utilities.
 * Strictly anchored to WITA (Waktu Indonesia Tengah, UTC+8 — Asia/Makassar).
 */

export const WITA_TIMEZONE = 'Asia/Makassar';
export const WITA_REGION_LABEL = 'Sulawesi Tengah (WITA)';

const witaDatePartsFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: WITA_TIMEZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

const witaHourFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: WITA_TIMEZONE,
  hour: '2-digit',
  hour12: false,
});

const witaLongDateFormatter = new Intl.DateTimeFormat('id-ID', {
  timeZone: WITA_TIMEZONE,
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

const witaShortDateFormatter = new Intl.DateTimeFormat('id-ID', {
  timeZone: WITA_TIMEZONE,
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

const witaTimeFormatter = new Intl.DateTimeFormat('id-ID', {
  timeZone: WITA_TIMEZONE,
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

const witaDateTimeFormatter = new Intl.DateTimeFormat('id-ID', {
  timeZone: WITA_TIMEZONE,
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

/**
 * Returns YYYY-MM-DD strictly in Asia/Makassar (WITA, UTC+8).
 */
export function getWitaDateKey(date: Date = new Date()): string {
  const parts = witaDatePartsFormatter.formatToParts(date);
  const year = parts.find((p) => p.type === 'year')?.value ?? '2026';
  const month = parts.find((p) => p.type === 'month')?.value ?? '01';
  const day = parts.find((p) => p.type === 'day')?.value ?? '01';
  return `${year}-${month}-${day}`;
}

/**
 * Returns full Indonesian date label in WITA, e.g. "Selasa, 8 Desember 2026".
 */
export function formatWitaDateLong(date: Date = new Date()): string {
  return witaLongDateFormatter.format(date);
}

/**
 * Formats a YYYY-MM-DD key safely in WITA, e.g. "Sel, 8 Des 2026".
 */
export function formatWitaDateKeyShort(dateKey: string): string {
  const parts = dateKey.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return dateKey;
  // Use 12:00 UTC (20:00 WITA) so the calendar day never shifts across timezones
  const safeUtcNoon = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2], 12, 0, 0));
  return witaShortDateFormatter.format(safeUtcNoon);
}

/**
 * Returns time formatted in WITA, e.g. "08.15 WITA".
 */
export function formatWitaTime(date: Date = new Date(), includeSuffix = true): string {
  const formatted = witaTimeFormatter.format(date);
  return includeSuffix ? `${formatted} WITA` : formatted;
}

/**
 * Returns date + time formatted in WITA, e.g. "8 Des 2026, 08.15 WITA".
 */
export function formatWitaDateTime(date: Date = new Date()): string {
  return `${witaDateTimeFormatter.format(date)} WITA`;
}

/**
 * Returns current Indonesian greeting period based on Sulawesi Tengah (WITA) clock.
 */
export function getWitaGreetingPeriod(
  date: Date = new Date()
): 'pagi' | 'siang' | 'sore' | 'malam' {
  const rawHour = Number(witaHourFormatter.format(date));
  const hour = Number.isNaN(rawHour) ? 8 : rawHour % 24;
  if (hour >= 4 && hour < 11) return 'pagi';
  if (hour >= 11 && hour < 15) return 'siang';
  if (hour >= 15 && hour < 18) return 'sore';
  return 'malam';
}

/**
 * Returns a human-readable snapshot of current Sulawesi Tengah date & time for robot context.
 */
export function getWitaClockContext(date: Date = new Date()): {
  dateKey: string;
  dateLabel: string;
  timeLabel: string;
  greetingPeriod: 'pagi' | 'siang' | 'sore' | 'malam';
} {
  return {
    dateKey: getWitaDateKey(date),
    dateLabel: formatWitaDateLong(date),
    timeLabel: formatWitaTime(date, true),
    greetingPeriod: getWitaGreetingPeriod(date),
  };
}
