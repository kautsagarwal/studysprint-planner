/**
 * StudySprint — Shared Domain Types, Constants & Subject Color Palette
 * Supports core requirements F1–F6 with calibrated functional surface colors.
 */

export type TabKey = 'intro' | 'dashboard';

export type ConfidenceLevel = 1 | 2 | 3 | 4 | 5;

export interface StudyLog {
  id: string;
  /** Local ISO calendar date string: YYYY-MM-DD */
  date: string;
  subject: string;
  minutes: number;
  confidence: ConfidenceLevel;
  /** Epoch timestamp used to sort newest added first on identical dates (F2) */
  createdAt: number;
  /** Marks initial first-visit demo records so users can inspect or clear them cleanly */
  isSample?: boolean;
}

export interface StudyLogDraft {
  date: string;
  subject: string;
  minutes: string;
  confidence: number | null;
}

export interface ValidationErrors {
  date?: string;
  subject?: string;
  minutes?: string;
  confidence?: string;
}

export interface FilterCriteria {
  search: string;
  subject: string;
  startDate: string;
  endDate: string;
}

export interface SubjectSummary {
  subject: string;
  totalMinutes: number;
  totalHours: number;
  sessionCount: number;
  avgConfidence: number;
  lastStudiedDate: string;
}

export interface InactivityAlert {
  subject: string;
  daysSinceLastStudy: number;
  lastStudiedDate: string;
  message: string;
}

export interface WeeklyGoalAlert {
  met: boolean;
  targetHours: number;
  weeklyHours: number;
  shortfallHours: number;
  message: string;
}

export interface DashboardStats {
  weeklyMinutes: number;
  weeklyHours: number;
  weeklySessionCount: number;
  progressPercent: number;
  currentStreakDays: number;
  weakestSubject: SubjectSummary | null;
  subjectBreakdownAll: SubjectSummary[];
  subjectBreakdownWeekly: SubjectSummary[];
  inactivityAlerts: InactivityAlert[];
  weeklyGoalAlert: WeeklyGoalAlert;
}

export const COMMON_SUBJECTS = [
  'Maths',
  'Science',
  'English',
  'History',
  'Computer Science',
  'Geography',
] as const;

export const CONFIDENCE_LABELS: Record<ConfidenceLevel, string> = {
  1: 'Very Low',
  2: 'Low',
  3: 'Moderate',
  4: 'High',
  5: 'Very High',
};

export const DEFAULT_WEEKLY_GOAL_HOURS = 10;

/**
 * Calibrated subject accent map shared across Bar Chart, Donut Chart, and History Ledger pills.
 */
export const SUBJECT_COLOR_MAP: Record<string, string> = {
  maths: '#6366F1',
  science: '#14B8A6',
  english: '#F59E0B',
  history: '#EC4899',
  'computer science': '#8B5CF6',
  geography: '#10B981',
};

export const CUSTOM_SUBJECT_COLOR = '#06B6D4';

/**
 * Resolves a consistent hex color for any common or custom subject name.
 */
export function getSubjectColor(subject: string): string {
  const normalized = subject.trim().toLowerCase();
  return SUBJECT_COLOR_MAP[normalized] ?? CUSTOM_SUBJECT_COLOR;
}
