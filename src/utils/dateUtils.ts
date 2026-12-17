/**
 * Timezone-safe Local Calendar Date Utilities
 * All date comparisons use local calendar YYYY-MM-DD strings to prevent
 * UTC offset drift around midnight.
 */

const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * Formats a JS Date object into a local YYYY-MM-DD calendar string.
 */
export function formatLocalDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Returns today's real local calendar date as YYYY-MM-DD.
 */
export function getTodayDateString(): string {
  return formatLocalDate(new Date());
}

/**
 * Returns a local YYYY-MM-DD date string offset by `daysAgo` from today.
 * Example: daysAgo = 0 -> today, daysAgo = 6 -> 6 days before today.
 */
export function getRelativeDateString(daysAgo: number): string {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() - daysAgo);
  return formatLocalDate(d);
}

/**
 * Strictly validates that a string is a real, possible calendar date in YYYY-MM-DD format.
 * Rejects impossible dates such as 2026-02-30 or 2026-13-01.
 */
export function parseValidLocalDate(dateStr: string): Date | null {
  if (!dateStr || typeof dateStr !== 'string') return null;
  const trimmed = dateStr.trim();
  const match = ISO_DATE_PATTERN.exec(trimmed);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (year < 1970 || year > 2100) return null;
  if (month < 1 || month > 12) return null;
  if (day < 1 || day > 31) return null;

  const candidate = new Date(year, month - 1, day, 12, 0, 0, 0);
  if (
    Number.isNaN(candidate.getTime()) ||
    candidate.getFullYear() !== year ||
    candidate.getMonth() !== month - 1 ||
    candidate.getDate() !== day
  ) {
    return null;
  }

  return candidate;
}

/**
 * Computes exact integer calendar days from `earlierDateStr` to `laterDateStr`.
 * Positive result means `earlierDateStr` is in the past relative to `laterDateStr`.
 */
export function diffCalendarDays(earlierDateStr: string, laterDateStr: string): number {
  const earlier = parseValidLocalDate(earlierDateStr);
  const later = parseValidLocalDate(laterDateStr);
  if (!earlier || !later) return Number.NaN;

  const utcEarlier = Date.UTC(earlier.getFullYear(), earlier.getMonth(), earlier.getDate());
  const utcLater = Date.UTC(later.getFullYear(), later.getMonth(), later.getDate());
  return Math.round((utcLater - utcEarlier) / (1000 * 60 * 60 * 24));
}

/**
 * F5 Definition of "This Week":
 * Strictly the last 7 calendar days including today and the 6 days before it
 * (0 <= daysAgo <= 6).
 */
export function isWithinLast7Days(dateStr: string, todayStr: string = getTodayDateString()): boolean {
  const diff = diffCalendarDays(dateStr, todayStr);
  return Number.isFinite(diff) && diff >= 0 && diff <= 6;
}

/**
 * Formats YYYY-MM-DD into a crisp human-readable label like "Dec 10, 2026".
 */
export function formatDisplayDate(dateStr: string): string {
  const parsed = parseValidLocalDate(dateStr);
  if (!parsed) return dateStr;
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

/**
 * Returns a relative calendar description like "Today", "Yesterday", or "4d ago".
 */
export function formatRelativeDayTag(dateStr: string, todayStr: string = getTodayDateString()): string {
  const diff = diffCalendarDays(dateStr, todayStr);
  if (!Number.isFinite(diff)) return '';
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Yesterday';
  if (diff > 1) return `${diff}d ago`;
  return '';
}

/**
 * Formats minutes as "1h 15m" or "45m".
 */
export function formatMinutesCompact(minutes: number): string {
  if (!Number.isFinite(minutes)) return '0m';
  const rounded = Math.max(0, Math.round(minutes));
  const hrs = Math.floor(rounded / 60);
  const mins = rounded % 60;
  if (hrs === 0) return `${mins}m`;
  if (mins === 0) return `${hrs}h`;
  return `${hrs}h ${mins}m`;
}

/**
 * Formats hours cleanly to at most 1 decimal place (e.g., 7 -> "7", 5.75 -> "5.8").
 */
export function formatHoursNumber(hours: number): string {
  if (!Number.isFinite(hours)) return '0';
  const rounded = Math.round(Math.max(0, hours) * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}
