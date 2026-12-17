import {
  ConfidenceLevel,
  CONFIDENCE_LABELS,
  DashboardStats,
  FilterCriteria,
  InactivityAlert,
  StudyLog,
  StudyLogDraft,
  SubjectSummary,
  ValidationErrors,
  WeeklyGoalAlert,
} from '../types/study';
import {
  diffCalendarDays,
  formatHoursNumber,
  getTodayDateString,
  isWithinLast7Days,
  parseValidLocalDate,
} from './dateUtils';

export interface ValidateStudyEntryOptions {
  todayStr?: string;
  existingLogs?: StudyLog[];
  excludeId?: string;
}

const MAX_SESSION_MINUTES = 720;
const MAX_DAILY_MINUTES = 1440;
const ALLOWED_SUBJECT_CHARS_REGEX = /^[a-zA-Z0-9\s\-&+.]+$/;
const HAS_LETTER_REGEX = /[a-zA-Z]/;

/**
 * Validates subject strings consistently across Planner entries and Digital Notes tags.
 */
export function validateSubjectName(subject: string): string | undefined {
  const trimmedSubject = subject.trim();
  if (!trimmedSubject) {
    return 'Please select or enter a subject.';
  }
  if (trimmedSubject.length > 50) {
    return 'Subject name must be 50 characters or fewer.';
  }
  if (
    trimmedSubject.length < 2 ||
    !HAS_LETTER_REGEX.test(trimmedSubject) ||
    !ALLOWED_SUBJECT_CHARS_REGEX.test(trimmedSubject)
  ) {
    return 'Enter a valid subject name (letters required).';
  }
  return undefined;
}

/**
 * F1 — Strict Validation for Study Log Entries
 * Rejects blank/empty fields, invalid subject names, zero/negative/non-numeric minutes,
 * single sessions > 720m, daily totals > 1440m, impossible or future dates,
 * and confidence ratings outside 1..5.
 */
export function validateStudyEntry(
  draft: StudyLogDraft,
  options: ValidateStudyEntryOptions = {}
): { valid: boolean; errors: ValidationErrors; normalized?: Omit<StudyLog, 'id' | 'createdAt'> } {
  const { todayStr = getTodayDateString(), existingLogs = [], excludeId } = options;
  const errors: ValidationErrors = {};

  // 1. Date validation: required, real calendar date, and not in the future
  const rawDate = draft.date.trim();
  if (!rawDate) {
    errors.date = 'Please select a study date.';
  } else {
    const parsedDate = parseValidLocalDate(rawDate);
    if (!parsedDate) {
      errors.date = 'Enter a valid calendar date (YYYY-MM-DD).';
    } else {
      const daysDiff = diffCalendarDays(rawDate, todayStr);
      if (daysDiff < 0) {
        errors.date = 'Future dates are not allowed. Choose today or an earlier date.';
      }
    }
  }

  // 2. Subject validation: trimmed, >= 2 chars, at least one letter, allowed characters only
  const trimmedSubject = draft.subject.trim();
  const subjectErr = validateSubjectName(draft.subject);
  if (subjectErr) {
    errors.subject = subjectErr;
  }

  // 3. Minutes studied validation: strictly positive, <= 720m/session, <= 1440m/day total
  const rawMinutes = draft.minutes.trim();
  const parsedMinutes = Number(rawMinutes);
  const roundedMinutes = Math.round(parsedMinutes);
  if (!rawMinutes) {
    errors.minutes = 'Enter how many minutes you studied.';
  } else if (!Number.isFinite(parsedMinutes) || Number.isNaN(parsedMinutes)) {
    errors.minutes = 'Minutes studied must be a valid number.';
  } else if (parsedMinutes <= 0 || roundedMinutes <= 0) {
    errors.minutes = 'Minutes studied must be greater than 0.';
  } else if (parsedMinutes > MAX_SESSION_MINUTES) {
    errors.minutes = 'A single study session cannot exceed 720 minutes (12 hours).';
  } else if (!errors.date && rawDate && existingLogs.length > 0) {
    const existingMinutesForDate = existingLogs.reduce((sum, log) => {
      if (excludeId && log.id === excludeId) return sum;
      return log.date === rawDate ? sum + log.minutes : sum;
    }, 0);
    if (existingMinutesForDate + roundedMinutes > MAX_DAILY_MINUTES) {
      errors.minutes = 'Total study time for this date cannot exceed 24 hours (1440 mins).';
    }
  }

  // 4. Confidence validation: integer between 1 and 5 inclusive
  if (
    draft.confidence === null ||
    draft.confidence === undefined ||
    !Number.isInteger(draft.confidence) ||
    draft.confidence < 1 ||
    draft.confidence > 5
  ) {
    errors.confidence = 'Choose a confidence rating from 1 (Very Low) to 5 (Very High).';
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    errors: {},
    normalized: {
      date: rawDate,
      subject: trimmedSubject,
      minutes: roundedMinutes,
      confidence: draft.confidence as ConfidenceLevel,
    },
  };
}

/**
 * F2 — Sort Saved History (Newest Date First, Most Recently Added First on Same Day)
 */
export function sortStudyLogsNewestFirst(logs: StudyLog[]): StudyLog[] {
  return [...logs].sort((a, b) => {
    const dateCompare = b.date.localeCompare(a.date);
    if (dateCompare !== 0) return dateCompare;
    return b.createdAt - a.createdAt;
  });
}

/**
 * F4 — Filter and Search Saved History
 * Filters by real-time search query (subject, confidence text/number, date),
 * subject category dropdown, and inclusive start/end date range.
 */
export function filterStudyLogs(logs: StudyLog[], criteria: FilterCriteria): StudyLog[] {
  const query = criteria.search.trim().toLowerCase();
  const selectedSubject = criteria.subject;
  const startDate = criteria.startDate.trim();
  const endDate = criteria.endDate.trim();

  return logs.filter((log) => {
    if (selectedSubject && selectedSubject !== 'ALL') {
      if (log.subject.toLowerCase() !== selectedSubject.toLowerCase()) {
        return false;
      }
    }

    if (startDate && parseValidLocalDate(startDate)) {
      if (log.date < startDate) return false;
    }

    if (endDate && parseValidLocalDate(endDate)) {
      if (log.date > endDate) return false;
    }

    if (query) {
      const confidenceWord = CONFIDENCE_LABELS[log.confidence].toLowerCase();
      const searchable = [
        log.subject.toLowerCase(),
        `${log.confidence}/5`,
        `confidence ${log.confidence}`,
        confidenceWord,
        log.date,
        `${log.minutes} min`,
        `${log.minutes}m`,
      ].join(' ');
      if (!searchable.includes(query)) {
        return false;
      }
    }

    return true;
  });
}

/**
 * Aggregates study records by subject (case-insensitive grouping while preserving clean display label).
 */
export function aggregateBySubject(logs: StudyLog[]): SubjectSummary[] {
  const map = new Map<
    string,
    {
      subject: string;
      totalMinutes: number;
      sessionCount: number;
      confidenceSum: number;
      lastStudiedDate: string;
    }
  >();

  for (const log of logs) {
    const key = log.subject.trim().toLowerCase();
    if (!key) continue;
    const safeMinutes = Number.isFinite(log.minutes) && log.minutes > 0 ? log.minutes : 0;
    const safeConfidence =
      Number.isFinite(log.confidence) && log.confidence >= 1 && log.confidence <= 5
        ? log.confidence
        : 3;

    const existing = map.get(key);
    if (!existing) {
      map.set(key, {
        subject: log.subject.trim(),
        totalMinutes: safeMinutes,
        sessionCount: 1,
        confidenceSum: safeConfidence,
        lastStudiedDate: log.date,
      });
    } else {
      existing.totalMinutes += safeMinutes;
      existing.sessionCount += 1;
      existing.confidenceSum += safeConfidence;
      if (log.date > existing.lastStudiedDate) {
        existing.lastStudiedDate = log.date;
      }
    }
  }

  return Array.from(map.values())
    .map((entry) => ({
      subject: entry.subject,
      totalMinutes: entry.totalMinutes,
      totalHours: Math.round((entry.totalMinutes / 60) * 100) / 100,
      sessionCount: entry.sessionCount,
      avgConfidence:
        entry.sessionCount > 0
          ? Math.round((entry.confidenceSum / entry.sessionCount) * 10) / 10
          : 0,
      lastStudiedDate: entry.lastStudiedDate,
    }))
    .sort((a, b) => b.totalMinutes - a.totalMinutes);
}

/**
 * F5 & F6 — Compute Full Dashboard Metrics & Dynamic Date-Aware Smart Alerts
 */
export function computeDashboardStats(
  logs: StudyLog[],
  weeklyGoalHours: number,
  todayStr: string = getTodayDateString()
): DashboardStats {
  const safeGoal =
    Number.isFinite(weeklyGoalHours) && weeklyGoalHours > 0 && weeklyGoalHours <= 168
      ? weeklyGoalHours
      : 10;

  // F5: Weekly window is strictly last 7 calendar days (today and the 6 days before it)
  const weeklyLogs = logs.filter((log) => isWithinLast7Days(log.date, todayStr));
  const weeklyMinutes = weeklyLogs.reduce(
    (sum, log) => sum + (Number.isFinite(log.minutes) && log.minutes > 0 ? log.minutes : 0),
    0
  );
  const weeklyHours = weeklyMinutes / 60;
  const rawPercent = safeGoal > 0 ? Math.round((weeklyHours / safeGoal) * 100) : 0;
  const progressPercent = Number.isFinite(rawPercent) ? Math.max(0, rawPercent) : 0;

  const subjectBreakdownAll = aggregateBySubject(logs);
  const subjectBreakdownWeekly = aggregateBySubject(weeklyLogs);

  // F5: Weakest subject — lowest average confidence across logged sessions
  let weakestSubject: SubjectSummary | null = null;
  if (subjectBreakdownAll.length > 0) {
    weakestSubject = [...subjectBreakdownAll].sort((a, b) => {
      if (a.avgConfidence !== b.avgConfidence) {
        return a.avgConfidence - b.avgConfidence;
      }
      // Tie-breaker: subject studied less recently surfaces first
      return a.lastStudiedDate.localeCompare(b.lastStudiedDate);
    })[0];
  }

  // F6 (1): Subject Inactivity Alerts — daysSinceLastStudy >= 3
  const inactivityAlerts: InactivityAlert[] = subjectBreakdownAll
    .map((item) => {
      const daysSinceLastStudy = diffCalendarDays(item.lastStudiedDate, todayStr);
      return {
        subject: item.subject,
        daysSinceLastStudy,
        lastStudiedDate: item.lastStudiedDate,
        message: `Slipping a bit on ${item.subject} (${daysSinceLastStudy} days) — time to lock in.`,
      };
    })
    .filter((alert) => Number.isFinite(alert.daysSinceLastStudy) && alert.daysSinceLastStudy >= 3)
    .sort((a, b) => b.daysSinceLastStudy - a.daysSinceLastStudy);

  // F6 (2): Weekly Target Gap Alert
  const rawShortfall = safeGoal - weeklyHours;
  const met = rawShortfall <= 0.001;
  const shortfallHours = met ? 0 : rawShortfall;
  const weeklyGoalAlert: WeeklyGoalAlert = {
    met,
    targetHours: safeGoal,
    weeklyHours,
    shortfallHours,
    message: met
      ? `Locked in — you hit your weekly target of ${formatHoursNumber(safeGoal)} hours!`
      : `You’re ${formatHoursNumber(shortfallHours)} hours short of this week’s target.`,
  };

  // Bonus: Consecutive calendar-day study streak (starts from today, or yesterday if today has no log yet; 0 if last log is 2+ days ago)
  const loggedDateSet = new Set(logs.map((log) => log.date));
  let currentStreakDays = 0;
  const todayObj = parseValidLocalDate(todayStr);
  if (todayObj && loggedDateSet.size > 0) {
    const startOffset = loggedDateSet.has(todayStr) ? 0 : 1;
    let offset = startOffset;
    while (true) {
      const cursor = new Date(
        todayObj.getFullYear(),
        todayObj.getMonth(),
        todayObj.getDate() - offset,
        12,
        0,
        0,
        0
      );
      const y = cursor.getFullYear();
      const m = String(cursor.getMonth() + 1).padStart(2, '0');
      const d = String(cursor.getDate()).padStart(2, '0');
      const key = `${y}-${m}-${d}`;
      if (loggedDateSet.has(key)) {
        currentStreakDays += 1;
        offset += 1;
      } else {
        break;
      }
    }
  }

  return {
    weeklyMinutes,
    weeklyHours,
    weeklySessionCount: weeklyLogs.length,
    progressPercent,
    currentStreakDays,
    weakestSubject,
    subjectBreakdownAll,
    subjectBreakdownWeekly,
    inactivityAlerts,
    weeklyGoalAlert,
  };
}
