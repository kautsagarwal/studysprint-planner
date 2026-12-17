import {
  ConfidenceLevel,
  DEFAULT_WEEKLY_GOAL_HOURS,
  DigitalNote,
  NoteBlock,
  NoteBlockType,
  SelfAuditRecord,
  StudyLog,
} from '../types/study';
import { getRelativeDateString, parseValidLocalDate } from './dateUtils';

const LOGS_STORAGE_KEY = 'eduscorium_logs_v1';
const GOAL_STORAGE_KEY = 'eduscorium_weekly_goal_v1';
const INITIALIZED_STORAGE_KEY = 'eduscorium_initialized_v1';
const AUDITS_STORAGE_KEY = 'eduscorium_audits_v1';
const NOTES_STORAGE_KEY = 'eduscorium_notes_v1';
const NOTES_INITIALIZED_KEY = 'eduscorium_notes_initialized_v1';

const VALID_BLOCK_TYPES: readonly NoteBlockType[] = ['concept', 'formula', 'doubt', 'cue'];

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

function sanitizeStoredLog(raw: unknown): StudyLog | null {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = raw as Record<string, unknown>;

  if (typeof candidate.id !== 'string' || !candidate.id.trim()) return null;
  if (typeof candidate.date !== 'string' || !parseValidLocalDate(candidate.date)) return null;
  if (typeof candidate.subject !== 'string' || !candidate.subject.trim()) return null;
  if (
    typeof candidate.minutes !== 'number' ||
    !Number.isFinite(candidate.minutes) ||
    candidate.minutes <= 0 ||
    candidate.minutes > 1440
  ) {
    return null;
  }
  if (
    typeof candidate.confidence !== 'number' ||
    !Number.isInteger(candidate.confidence) ||
    candidate.confidence < 1 ||
    candidate.confidence > 5
  ) {
    return null;
  }
  if (typeof candidate.createdAt !== 'number' || !Number.isFinite(candidate.createdAt)) {
    return null;
  }

  return {
    id: candidate.id.trim(),
    date: candidate.date.trim(),
    subject: candidate.subject.trim().slice(0, 50),
    minutes: Math.round(candidate.minutes),
    confidence: candidate.confidence as ConfidenceLevel,
    createdAt: candidate.createdAt,
    ...(candidate.isSample === true ? { isSample: true } : {}),
  };
}

/**
 * Loads study logs from localStorage.
 * First visit only (when localStorage has never been initialized): seeds realistic sample logs.
 * Once initialized (even if all entries are deleted to []), never re-injects sample data.
 */
export function loadStudyLogs(): StudyLog[] {
  try {
    const rawLogs = window.localStorage.getItem(LOGS_STORAGE_KEY);
    const isInitialized = window.localStorage.getItem(INITIALIZED_STORAGE_KEY);

    if (rawLogs === null && isInitialized !== 'true') {
      const sampleLogs = createSampleStudyLogs();
      try {
        window.localStorage.setItem(LOGS_STORAGE_KEY, JSON.stringify(sampleLogs));
        window.localStorage.setItem(INITIALIZED_STORAGE_KEY, 'true');
      } catch {
        // Ignore quota/security errors when persisting initial sample seed
      }
      return sampleLogs;
    }

    if (!rawLogs) {
      return [];
    }

    const parsed: unknown = JSON.parse(rawLogs);
    if (!Array.isArray(parsed)) return [];

    const sanitized: StudyLog[] = [];
    for (const item of parsed) {
      const clean = sanitizeStoredLog(item);
      if (clean) sanitized.push(clean);
    }
    return sanitized;
  } catch {
    return [];
  }
}

export function saveStudyLogs(logs: StudyLog[]): void {
  try {
    window.localStorage.setItem(LOGS_STORAGE_KEY, JSON.stringify(logs));
    window.localStorage.setItem(INITIALIZED_STORAGE_KEY, 'true');
  } catch {
    // Ignore storage quota or restricted-mode errors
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
    return Math.round(num * 10) / 10;
  } catch {
    return DEFAULT_WEEKLY_GOAL_HOURS;
  }
}

export function saveWeeklyGoal(hours: number): void {
  try {
    if (!Number.isFinite(hours) || hours <= 0 || hours > 168) return;
    window.localStorage.setItem(GOAL_STORAGE_KEY, String(Math.round(hours * 10) / 10));
  } catch {
    // Ignore storage quota or restricted-mode errors
  }
}

function sanitizeStoredAudit(raw: unknown): SelfAuditRecord | null {
  if (!raw || typeof raw !== 'object') return null;
  const c = raw as Record<string, unknown>;
  if (typeof c.id !== 'string' || !c.id.trim()) return null;
  if (typeof c.date !== 'string' || !parseValidLocalDate(c.date)) return null;
  if (typeof c.subject !== 'string' || !c.subject.trim()) return null;
  if (typeof c.minutes !== 'number' || !Number.isFinite(c.minutes) || c.minutes <= 0 || c.minutes > 720) {
    return null;
  }
  if (
    typeof c.confidence !== 'number' ||
    !Number.isInteger(c.confidence) ||
    c.confidence < 1 ||
    c.confidence > 5
  ) {
    return null;
  }
  if (typeof c.createdAt !== 'number' || !Number.isFinite(c.createdAt)) return null;

  return {
    id: c.id.trim(),
    date: c.date.trim(),
    subject: c.subject.trim().slice(0, 50),
    minutes: Math.round(c.minutes),
    confidence: c.confidence as ConfidenceLevel,
    conceptUnderstood: typeof c.conceptUnderstood === 'string' ? c.conceptUnderstood.trim() : '',
    problemsSolved: typeof c.problemsSolved === 'string' ? c.problemsSolved.trim() : '',
    doubtsNoted: typeof c.doubtsNoted === 'string' ? c.doubtsNoted.trim() : '',
    loggedToPlanner: Boolean(c.loggedToPlanner),
    createdAt: c.createdAt,
  };
}

export function loadSelfAudits(): SelfAuditRecord[] {
  try {
    const raw = window.localStorage.getItem(AUDITS_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const out: SelfAuditRecord[] = [];
    for (const item of parsed) {
      const clean = sanitizeStoredAudit(item);
      if (clean) out.push(clean);
    }
    return out;
  } catch {
    return [];
  }
}

export function saveSelfAudits(audits: SelfAuditRecord[]): void {
  try {
    window.localStorage.setItem(AUDITS_STORAGE_KEY, JSON.stringify(audits));
  } catch {
    // Ignore quota or restricted-mode errors
  }
}

export function createSampleDigitalNotes(): DigitalNote[] {
  const now = Date.now();
  return [
    {
      id: 'sample-note-maths-quadratics',
      title: 'Quadratic Equations & Discriminant Rules',
      subject: 'Maths',
      pinned: true,
      createdAt: now - 1000 * 60 * 60 * 3,
      updatedAt: now - 1000 * 60 * 30,
      blocks: [
        {
          id: 'blk-m-1',
          type: 'concept',
          content:
            'The **discriminant** determines the nature of roots without fully solving the quadratic.',
        },
        {
          id: 'blk-m-2',
          type: 'formula',
          content:
            '- `D = b^2 - 4ac`\n- `D > 0`: two distinct real roots\n- `D = 0`: two equal real roots\n- `D < 0`: no real roots',
        },
        {
          id: 'blk-m-3',
          type: 'cue',
          content:
            '- Always rewrite into `ax^2 + bx + c = 0` before reading *a*, *b*, and *c*.',
        },
      ],
    },
    {
      id: 'sample-note-science-optics',
      title: 'Refraction & Lens Sign Convention',
      subject: 'Science',
      pinned: false,
      createdAt: now - 1000 * 60 * 60 * 24,
      updatedAt: now - 1000 * 60 * 60 * 12,
      blocks: [
        {
          id: 'blk-s-1',
          type: 'formula',
          content: '`1/f = 1/v - 1/u` and magnification `m = h_i / h_o = v / u`',
        },
        {
          id: 'blk-s-2',
          type: 'doubt',
          content:
            'Double-check **negative *u*** rule: object distance is always measured against incident light.',
        },
      ],
    },
  ];
}

function sanitizeNoteBlock(raw: unknown): NoteBlock | null {
  if (!raw || typeof raw !== 'object') return null;
  const c = raw as Record<string, unknown>;
  if (typeof c.id !== 'string' || !c.id.trim()) return null;
  if (typeof c.type !== 'string' || !VALID_BLOCK_TYPES.includes(c.type as NoteBlockType)) {
    return null;
  }
  if (typeof c.content !== 'string') return null;
  return {
    id: c.id.trim(),
    type: c.type as NoteBlockType,
    content: c.content,
  };
}

function sanitizeDigitalNote(raw: unknown): DigitalNote | null {
  if (!raw || typeof raw !== 'object') return null;
  const c = raw as Record<string, unknown>;
  if (typeof c.id !== 'string' || !c.id.trim()) return null;
  if (typeof c.title !== 'string' || !c.title.trim()) return null;
  if (typeof c.subject !== 'string' || !c.subject.trim()) return null;
  if (typeof c.createdAt !== 'number' || !Number.isFinite(c.createdAt)) return null;
  if (typeof c.updatedAt !== 'number' || !Number.isFinite(c.updatedAt)) return null;
  if (!Array.isArray(c.blocks)) return null;

  const blocks: NoteBlock[] = [];
  for (const blk of c.blocks) {
    const cleanBlk = sanitizeNoteBlock(blk);
    if (cleanBlk) blocks.push(cleanBlk);
  }
  if (blocks.length === 0) return null;

  return {
    id: c.id.trim(),
    title: c.title.trim().slice(0, 120),
    subject: c.subject.trim().slice(0, 50),
    pinned: Boolean(c.pinned),
    blocks,
    createdAt: c.createdAt,
    updatedAt: c.updatedAt,
  };
}

export function loadDigitalNotes(): DigitalNote[] {
  try {
    const raw = window.localStorage.getItem(NOTES_STORAGE_KEY);
    const initialized = window.localStorage.getItem(NOTES_INITIALIZED_KEY);

    if (raw === null && initialized !== 'true') {
      const sample = createSampleDigitalNotes();
      try {
        window.localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(sample));
        window.localStorage.setItem(NOTES_INITIALIZED_KEY, 'true');
      } catch {
        // Ignore quota/security errors
      }
      return sample;
    }

    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const out: DigitalNote[] = [];
    for (const item of parsed) {
      const clean = sanitizeDigitalNote(item);
      if (clean) out.push(clean);
    }
    return out;
  } catch {
    return [];
  }
}

export function saveDigitalNotes(notes: DigitalNote[]): void {
  try {
    window.localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(notes));
    window.localStorage.setItem(NOTES_INITIALIZED_KEY, 'true');
  } catch {
    // Ignore storage quota or restricted-mode errors
  }
}
