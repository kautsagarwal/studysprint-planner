import { DEFAULT_WEEKLY_GOAL_HOURS, StudyLog } from '../types/study';
import { getRelativeDateString } from './dateUtils';

const LOGS_STORAGE_KEY = 'studysprint_logs_v1';
const GOAL_STORAGE_KEY = 'studysprint_weekly_goal_v1';
const INITIALIZED_STORAGE_KEY = 'studysprint_initialized_v1';

/**
 * Generates 5 realistic fictional sample logs using relative local dates
 * within the last 7 days. Intentionally leaves Science unstudied for 4 days
 * with low confidence (2/5) so F5 Weakest Subject, charts, and F6 Smart Alerts
 * immediately showcase live reactivity on first load.
 */
export function createSampleStudyLogs(): StudyLog[] {
  const now = Date.now();
  return [
    {
      id: 'sample-maths-today',
      date: getRelativeDateString(0),
      subject: 'Maths',
      minutes: 65,
      confidence: 4,
      createdAt: now - 1000 * 60 * 15,
      isSample: true,
    },
    {
      id: 'sample-english-1d',
      date: getRelativeDateString(1),
      subject: 'English',
      minutes: 45,
      confidence: 4,
      createdAt: now - 1000 * 60 * 60 * 24,
      isSample: true,
    },
    {
      id: 'sample-history-2d',
      date: getRelativeDateString(2),
      subject: 'History',
      minutes: 50,
      confidence: 3,
      createdAt: now - 1000 * 60 * 60 * 48,
      isSample: true,
    },
    {
      id: 'sample-maths-2d',
      date: getRelativeDateString(2),
      subject: 'Maths',
      minutes: 40,
      confidence: 5,
      createdAt: now - 1000 * 60 * 60 * 50,
      isSample: true,
    },
    {
      id: 'sample-science-4d',
      date: getRelativeDateString(4),
      subject: 'Science',
      minutes: 55,
      confidence: 2,
      createdAt: now - 1000 * 60 * 60 * 96,
      isSample: true,
    },
  ];
}

/**
 * Loads study logs from localStorage.
 * First visit only (when localStorage has never been initialized): seeds realistic sample logs.
 */
export function loadStudyLogs(): StudyLog[] {
  try {
    const rawLogs = window.localStorage.getItem(LOGS_STORAGE_KEY);
    const isInitialized = window.localStorage.getItem(INITIALIZED_STORAGE_KEY);

    if (rawLogs === null && !isInitialized) {
      const sampleLogs = createSampleStudyLogs();
      window.localStorage.setItem(LOGS_STORAGE_KEY, JSON.stringify(sampleLogs));
      window.localStorage.setItem(INITIALIZED_STORAGE_KEY, 'true');
      return sampleLogs;
    }

    if (!rawLogs) {
      return [];
    }

    const parsed = JSON.parse(rawLogs);
    if (!Array.isArray(parsed)) return [];

    return parsed.filter(
      (item): item is StudyLog =>
        item &&
        typeof item.id === 'string' &&
        typeof item.date === 'string' &&
        typeof item.subject === 'string' &&
        typeof item.minutes === 'number' &&
        typeof item.confidence === 'number' &&
        typeof item.createdAt === 'number'
    );
  } catch {
    return [];
  }
}

export function saveStudyLogs(logs: StudyLog[]): void {
  try {
    window.localStorage.setItem(LOGS_STORAGE_KEY, JSON.stringify(logs));
    window.localStorage.setItem(INITIALIZED_STORAGE_KEY, 'true');
  } catch {
    // Ignore storage quota errors in restricted preview modes
  }
}

export function loadWeeklyGoal(): number {
  try {
    const raw = window.localStorage.getItem(GOAL_STORAGE_KEY);
    if (!raw) return DEFAULT_WEEKLY_GOAL_HOURS;
    const num = Number(raw);
    if (!Number.isFinite(num) || num <= 0 || num > 168) {
      return DEFAULT_WEEKLY_GOAL_HOURS;
    }
    return num;
  } catch {
    return DEFAULT_WEEKLY_GOAL_HOURS;
  }
}

export function saveWeeklyGoal(hours: number): void {
  try {
    window.localStorage.setItem(GOAL_STORAGE_KEY, String(hours));
  } catch {
    // Ignore storage quota errors
  }
}
