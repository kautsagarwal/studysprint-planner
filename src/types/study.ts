/**
 * Eduscorium — Shared Domain Types, Constants & Subject Color Palette
 * Supports core requirements F1–F6 with calibrated functional surface colors.
 */

export type TabKey = 'intro' | 'planner' | 'focus-notes';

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

export interface SelfAuditRecord {
  id: string;
  date: string;
  subject: string;
  minutes: number;
  confidence: ConfidenceLevel;
  conceptUnderstood: string;
  problemsSolved: string;
  doubtsNoted: string;
  loggedToPlanner: boolean;
  createdAt: number;
}

export type NoteBlockType = 'concept' | 'formula' | 'doubt' | 'cue';

export interface NoteBlock {
  id: string;
  type: NoteBlockType;
  content: string;
}

export interface DigitalNote {
  id: string;
  title: string;
  subject: string;
  pinned: boolean;
  blocks: NoteBlock[];
  updatedAt: number;
  createdAt: number;
}

export const NOTE_BLOCK_META: Record<
  NoteBlockType,
  { label: string; color: string; placeholder: string }
> = {
  concept: {
    label: 'Key Concept',
    color: '#9A4829',
    placeholder: 'Summarize the core idea using **bold** or *italic* emphasis...',
  },
  formula: {
    label: 'Formula / Rule',
    color: '#4A5940',
    placeholder: 'Write equations or syntax like `E = mc^2` or `- step by step`...',
  },
  doubt: {
    label: 'Doubt / Mistake',
    color: '#B45309',
    placeholder: 'Note pitfalls to double-check or questions to revisit...',
  },
  cue: {
    label: 'Revision Cue',
    color: '#7C4A2D',
    placeholder: 'Add active recall prompts or bulleted self-test cues (`- Question`)...',
  },
};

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
 * Calibrated subject accent map shared across Bar Chart, Donut Chart, History Ledger, and Digital Notes.
 */
export const SUBJECT_COLOR_MAP: Record<string, string> = {
  maths: '#B85D3B',
  science: '#5E6F52',
  english: '#D97706',
  history: '#9E4747',
  'computer science': '#8C6239',
  geography: '#2F855A',
  physics: '#B45309',
  chemistry: '#6B7F5E',
  biology: '#15803D',
  economics: '#C27803',
};

export const CUSTOM_SUBJECT_COLOR = '#A1623B';

/**
 * Resolves a consistent hex color for any common or custom subject name.
 */
export function getSubjectColor(subject: string): string {
  const normalized = subject.trim().toLowerCase();
  return SUBJECT_COLOR_MAP[normalized] ?? CUSTOM_SUBJECT_COLOR;
}
