import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { DashboardMetrics } from './components/DashboardMetrics';
import { FloatingEntryPage, FloatingPagePayload } from './components/FloatingEntryPage';
import { FocusNotesView } from './components/FocusNotesView';
import { IntroView } from './components/IntroView';
import { Navbar } from './components/Navbar';
import {
  formatPomodoroClock,
  POMODORO_MODE_SECONDS,
  TimerMode,
} from './components/PomodoroTimer';
import { SmartAlertsPanel } from './components/SmartAlertsPanel';
import { StudyEntryForm } from './components/StudyEntryForm';
import { StudyHistoryList } from './components/StudyHistoryList';
import { SubjectTimeChart } from './components/SubjectTimeChart';
import { ToastPayload, UndoToast } from './components/UndoToast';
import {
  DigitalNote,
  getSubjectColor,
  SelfAuditRecord,
  StudyLog,
  TabKey,
} from './types/study';
import {
  createSampleDigitalNotes,
  createSampleStudyLogs,
  loadDigitalNotes,
  loadSelfAudits,
  loadStudyLogs,
  loadWeeklyGoal,
  saveDigitalNotes,
  saveSelfAudits,
  saveStudyLogs,
  saveWeeklyGoal,
} from './utils/storage';
import {
  computeDashboardStats,
  sortStudyLogsNewestFirst,
} from './utils/studyAnalytics';

const SESSION_ENTERED_KEY = 'eduscorium_entered';

function getInitialTab(): TabKey {
  try {
    return window.sessionStorage.getItem(SESSION_ENTERED_KEY) === 'true'
      ? 'planner'
      : 'intro';
  } catch {
    return 'intro';
  }
}

function markPlannerEntered(): void {
  try {
    window.sessionStorage.setItem(SESSION_ENTERED_KEY, 'true');
  } catch {
    // Ignore restricted storage contexts
  }
}

function playGentleChime(): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    [523.25, 659.25].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.14);
      gain.gain.setValueAtTime(0.001, now + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.11, now + idx * 0.14 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.14 + 0.55);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 0.58);
    });
  } catch {
    // Ignore audio context restrictions
  }
}

type UndoAction =
  | { kind: 'log'; log: StudyLog; index: number }
  | { kind: 'bulk-logs'; entries: { log: StudyLog; index: number }[] }
  | { kind: 'note'; note: DigitalNote; index: number }
  | { kind: 'audit'; audit: SelfAuditRecord; index: number };

/**
 * Eduscorium — Smart Study Planner
 * Single-page responsive React application backed exclusively by browser localStorage.
 *
 * Navigation Persistence:
 * - Fresh visit (!sessionStorage.getItem('eduscorium_entered')): lands on Intro view.
 * - Clicking "Letsss Gooo!", "Planner", or "+ Log Session" sets eduscorium_entered = 'true'
 *   so browser refreshes (F5) keep the user directly on Dashboard with F2 records immediately visible.
 *
 * Three Distinct Functional Surface Zones on Planner:
 * - Zone 1 (Action): Soft terracotta-sand wash (#F8EAE3) + Terracotta accent bar (F1 Form)
 * - Zone 2 (Analytics): Soft botanical olive-sage wash (#EDF1E8) + Olive/Emerald accent bar (F5 Chart)
 * - Zone 3 (Ledger): Warm archival ivory (#FFFDF9) + Natural walnut accent bar (F2–F4 History)
 */
export default function App() {
  const [activeTab, setActiveTab] = useState<TabKey>(getInitialTab);
  const [logs, setLogs] = useState<StudyLog[]>(() => sortStudyLogsNewestFirst(loadStudyLogs()));
  const [weeklyGoalHours, setWeeklyGoalHours] = useState<number>(() => loadWeeklyGoal());
  const [audits, setAudits] = useState<SelfAuditRecord[]>(() => loadSelfAudits());
  const [notes, setNotes] = useState<DigitalNote[]>(() => loadDigitalNotes());
  const [prefillSubject, setPrefillSubject] = useState<string | null>(null);
  const [highlightedLogId, setHighlightedLogId] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastPayload | null>(null);
  const [isToastClosing, setIsToastClosing] = useState<boolean>(false);
  const [activeFlights, setActiveFlights] = useState<FloatingPagePayload[]>([]);
  const [approachingFlightIds, setApproachingFlightIds] = useState<string[]>([]);

  // Lifted Pomodoro timer state so countdown continues seamlessly across tab switches
  const [timerMode, setTimerMode] = useState<TimerMode>('focus');
  const [timerSecondsLeft, setTimerSecondsLeft] = useState<number>(POMODORO_MODE_SECONDS.focus);
  const [timerIsRunning, setTimerIsRunning] = useState<boolean>(false);
  const [timerCompletedFocusCount, setTimerCompletedFocusCount] = useState<number>(0);
  const [timerNotice, setTimerNotice] = useState<string | null>(null);
  const [focusTargetSubject, setFocusTargetSubject] = useState<string | null>(null);
  const [syncedMinutesSignal, setSyncedMinutesSignal] = useState<{
    minutes: number;
    nonce: number;
  } | null>(null);
  const [syncedSubjectSignal, setSyncedSubjectSignal] = useState<{
    subject: string;
    nonce: number;
  } | null>(null);

  const entryFormRef = useRef<HTMLDivElement | null>(null);
  const historyListTopRef = useRef<HTMLDivElement | null>(null);
  const historyReceivingSlotRef = useRef<HTMLDivElement | null>(null);
  const pendingFlightLogsRef = useRef<Map<string, StudyLog>>(new Map());
  const toastTimerRef = useRef<number | null>(null);
  const toastCloseTimerRef = useRef<number | null>(null);
  const toastIdRef = useRef<number>(0);
  const undoActionRef = useRef<UndoAction | null>(null);
  const highlightTimerRef = useRef<number | null>(null);
  const timerEndTimeRef = useRef<number | null>(null);

  const logsRef = useRef<StudyLog[]>(logs);
  logsRef.current = logs;
  const notesRef = useRef<DigitalNote[]>(notes);
  notesRef.current = notes;
  const auditsRef = useRef<SelfAuditRecord[]>(audits);
  auditsRef.current = audits;

  // Persist logs, weekly goal, self-audits, and digital notes automatically in localStorage
  useEffect(() => {
    saveStudyLogs(logs);
  }, [logs]);

  useEffect(() => {
    saveWeeklyGoal(weeklyGoalHours);
  }, [weeklyGoalHours]);

  useEffect(() => {
    saveSelfAudits(audits);
  }, [audits]);

  useEffect(() => {
    saveDigitalNotes(notes);
  }, [notes]);

  const clearToastTimers = useCallback(() => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    if (toastCloseTimerRef.current) {
      window.clearTimeout(toastCloseTimerRef.current);
      toastCloseTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearToastTimers();
    };
  }, [clearToastTimers]);

  const dismissToastSmoothly = useCallback(() => {
    clearToastTimers();
    undoActionRef.current = null;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      setIsToastClosing(false);
      setToast(null);
      return;
    }

    setIsToastClosing(true);
    toastCloseTimerRef.current = window.setTimeout(() => {
      setIsToastClosing(false);
      setToast(null);
    }, 180);
  }, [clearToastTimers]);

  const showToast = useCallback(
    (message: string, undoAction?: UndoAction) => {
      clearToastTimers();
      setIsToastClosing(false);
      undoActionRef.current = undoAction ?? null;

      const durationMs = undoAction ? 5000 : 3200;
      const nextId = ++toastIdRef.current;

      setToast({
        id: nextId,
        message,
        hasUndo: Boolean(undoAction),
        durationMs,
      });

      toastTimerRef.current = window.setTimeout(() => {
        dismissToastSmoothly();
      }, durationMs);
    },
    [clearToastTimers, dismissToastSmoothly]
  );

  const flashRow = useCallback((id: string) => {
    setHighlightedLogId(null);
    window.requestAnimationFrame(() => {
      setHighlightedLogId(id);
    });
    if (highlightTimerRef.current) {
      window.clearTimeout(highlightTimerRef.current);
    }
    highlightTimerRef.current = window.setTimeout(() => {
      setHighlightedLogId(null);
    }, 1350);
  }, []);

  // Live recalculated F5 metrics & F6 smart alerts
  const sortedLogs = useMemo(() => sortStudyLogsNewestFirst(logs), [logs]);
  const allTrackedLogs = useMemo(
    () => [...sortedLogs, ...Array.from(pendingFlightLogsRef.current.values())],
    [sortedLogs, activeFlights]
  );
  const dashboardStats = useMemo(
    () => computeDashboardStats(sortedLogs, weeklyGoalHours),
    [sortedLogs, weeklyGoalHours]
  );

  const hasSampleLogs = useMemo(() => logs.some((log) => log.isSample), [logs]);

  const commitNewLog = useCallback(
    (newLog: StudyLog) => {
      setLogs((prev) => sortStudyLogsNewestFirst([newLog, ...prev]));
      flashRow(newLog.id);
      showToast(
        `Session saved — momentum intact (${newLog.minutes}m ${newLog.subject}, ${newLog.confidence}/5).`
      );
    },
    [flashRow, showToast]
  );

  const handleApproachingTarget = useCallback((flightId: string) => {
    setApproachingFlightIds((prev) => (prev.includes(flightId) ? prev : [...prev, flightId]));
  }, []);

  // Complete paper-sheet glide -> insert new row into the opened top slot of Saved Study History
  const handleFlightComplete = useCallback(
    (flightId: string) => {
      setActiveFlights((prev) => prev.filter((f) => f.id !== flightId));
      setApproachingFlightIds((prev) => prev.filter((id) => id !== flightId));
      const pendingLog = pendingFlightLogsRef.current.get(flightId);
      if (pendingLog) {
        pendingFlightLogsRef.current.delete(flightId);
        commitNewLog(pendingLog);
      }
    },
    [commitNewLog]
  );

  // F1: Add a new study session with translucent floating page lifting off entry form -> Saved Study History
  const handleAddLog = useCallback(
    (entry: Omit<StudyLog, 'id' | 'createdAt'>, formRect?: DOMRect | null) => {
      const id =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `log-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

      const newLog: StudyLog = {
        ...entry,
        id,
        createdAt: Date.now(),
        isSample: false,
      };

      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const targetRect = historyListTopRef.current?.getBoundingClientRect() ?? null;

      if (!prefersReducedMotion && formRect && targetRect) {
        const flightId = `flight-${id}`;
        const fromDocX = formRect.left + formRect.width / 2 + window.scrollX;
        const fromDocY =
          formRect.top + Math.min(200, Math.max(90, formRect.height * 0.42)) + window.scrollY;
        const fallbackToDocX = targetRect.left + targetRect.width / 2 + window.scrollX;
        const fallbackToDocY = targetRect.top + 48 + window.scrollY;

        pendingFlightLogsRef.current.set(flightId, newLog);
        setActiveFlights((prev) => [
          ...prev,
          {
            id: flightId,
            subject: entry.subject,
            date: entry.date,
            minutes: entry.minutes,
            confidence: entry.confidence,
            accentColor: getSubjectColor(entry.subject),
            fromDocX,
            fromDocY,
            fromWidth: formRect.width * 0.86,
            fallbackToDocX,
            fallbackToDocY,
          },
        ]);
      } else {
        commitNewLog(newLog);
      }
    },
    [commitNewLog]
  );

  // F3: Edit an existing study session
  const handleUpdateLog = useCallback(
    (id: string, updated: Omit<StudyLog, 'id' | 'createdAt'>) => {
      setLogs((prev) =>
        sortStudyLogsNewestFirst(
          prev.map((item) =>
            item.id === id
              ? {
                  ...item,
                  ...updated,
                  isSample: false,
                }
              : item
          )
        )
      );
      flashRow(id);
      showToast(`Updated ${updated.subject} session.`);
    },
    [flashRow, showToast]
  );

  // F3: Delete a study session with immediate localStorage write & 5-second Undo recovery
  const handleDeleteLog = useCallback(
    (id: string) => {
      const targetIndex = logsRef.current.findIndex((item) => item.id === id);
      const targetLog = targetIndex >= 0 ? logsRef.current[targetIndex] : null;
      const nextLogs = logsRef.current.filter((item) => item.id !== id);

      logsRef.current = nextLogs;
      saveStudyLogs(nextLogs);
      setLogs(nextLogs);

      if (targetLog) {
        showToast(`Entry deleted · ${targetLog.subject}`, {
          kind: 'log',
          log: targetLog,
          index: targetIndex,
        });
      } else {
        showToast('Entry deleted');
      }
    },
    [showToast]
  );

  // Restore deleted study entry/entries, note, or audit into exact original position & dismiss toast smoothly
  const handleUndo = useCallback(() => {
    const action = undoActionRef.current;
    if (!action) {
      dismissToastSmoothly();
      return;
    }

    if (action.kind === 'log') {
      const current = logsRef.current;
      if (!current.some((item) => item.id === action.log.id)) {
        const next = [...current];
        const insertAt = Math.max(0, Math.min(action.index, next.length));
        next.splice(insertAt, 0, action.log);
        const restored = sortStudyLogsNewestFirst(next);
        logsRef.current = restored;
        saveStudyLogs(restored);
        setLogs(restored);
      }
      flashRow(action.log.id);
    } else if (action.kind === 'bulk-logs') {
      const current = logsRef.current;
      const next = [...current];
      const ordered = [...action.entries].sort((a, b) => a.index - b.index);
      for (const { log, index } of ordered) {
        if (!next.some((item) => item.id === log.id)) {
          const insertAt = Math.max(0, Math.min(index, next.length));
          next.splice(insertAt, 0, log);
        }
      }
      const restored = sortStudyLogsNewestFirst(next);
      logsRef.current = restored;
      saveStudyLogs(restored);
      setLogs(restored);
      if (ordered[0]) {
        flashRow(ordered[0].log.id);
      }
    } else if (action.kind === 'note') {
      const current = notesRef.current;
      if (!current.some((n) => n.id === action.note.id)) {
        const next = [...current];
        const insertAt = Math.max(0, Math.min(action.index, next.length));
        next.splice(insertAt, 0, action.note);
        notesRef.current = next;
        saveDigitalNotes(next);
        setNotes(next);
      }
    } else if (action.kind === 'audit') {
      const current = auditsRef.current;
      if (!current.some((a) => a.id === action.audit.id)) {
        const next = [...current];
        const insertAt = Math.max(0, Math.min(action.index, next.length));
        next.splice(insertAt, 0, action.audit);
        auditsRef.current = next;
        saveSelfAudits(next);
        setAudits(next);
      }
    }

    dismissToastSmoothly();
  }, [dismissToastSmoothly, flashRow]);

  // F5: Update weekly study hours target
  const handleUpdateWeeklyGoal = useCallback(
    (hours: number) => {
      setWeeklyGoalHours(hours);
      showToast(`Weekly target updated to ${hours} hours.`);
    },
    [showToast]
  );

  // Bulk clear pre-loaded sample data with immediate localStorage write & 5-second Undo
  const handleClearSampleData = useCallback(() => {
    const removedEntries = logsRef.current
      .map((log, index) => ({ log, index }))
      .filter((entry) => entry.log.isSample);
    const nextLogs = logsRef.current.filter((item) => !item.isSample);

    logsRef.current = nextLogs;
    saveStudyLogs(nextLogs);
    setLogs(nextLogs);

    if (removedEntries.length > 0) {
      showToast(
        `Cleared ${removedEntries.length} sample ${removedEntries.length === 1 ? 'entry' : 'entries'}`,
        { kind: 'bulk-logs', entries: removedEntries }
      );
    } else {
      showToast('Sample data cleared.');
    }
  }, [showToast]);

  // Reload sample data if user wants demo entries back on an empty workspace
  const handleLoadSampleData = useCallback(() => {
    setLogs(sortStudyLogsNewestFirst(createSampleStudyLogs()));
    showToast('Loaded sample study logs.');
  }, [showToast]);

  // Focus & Notes: Self-Audit + shared F1–F2 Study Log creation
  const handleSaveAuditAndLogSession = useCallback(
    (
      auditData: Omit<SelfAuditRecord, 'id' | 'createdAt'>,
      logEntry: Omit<StudyLog, 'id' | 'createdAt'>
    ) => {
      const now = Date.now();
      const makeId = (prefix: string) =>
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? `${prefix}-${crypto.randomUUID()}`
          : `${prefix}-${now}-${Math.random().toString(36).slice(2, 8)}`;

      const newAudit: SelfAuditRecord = {
        ...auditData,
        id: makeId('audit'),
        createdAt: now,
      };
      const newLog: StudyLog = {
        ...logEntry,
        id: makeId('log'),
        createdAt: now,
        isSample: false,
      };

      setAudits((prev) => [newAudit, ...prev]);
      commitNewLog(newLog);
      showToast(`Locked in ${newLog.minutes}m of ${newLog.subject} — Planner & Self-Audit updated.`);
    },
    [commitNewLog, showToast]
  );

  const handleDeleteAudit = useCallback(
    (id: string) => {
      const targetIndex = auditsRef.current.findIndex((item) => item.id === id);
      const targetAudit = targetIndex >= 0 ? auditsRef.current[targetIndex] : null;
      const nextAudits = auditsRef.current.filter((item) => item.id !== id);

      auditsRef.current = nextAudits;
      saveSelfAudits(nextAudits);
      setAudits(nextAudits);

      if (targetAudit) {
        showToast(`Audit deleted · ${targetAudit.subject}`, {
          kind: 'audit',
          audit: targetAudit,
          index: targetIndex,
        });
      } else {
        showToast('Self-audit deleted');
      }
    },
    [showToast]
  );

  const handleSaveNote = useCallback(
    (note: DigitalNote) => {
      setNotes((prev) => {
        const exists = prev.some((n) => n.id === note.id);
        return exists ? prev.map((n) => (n.id === note.id ? note : n)) : [note, ...prev];
      });
      showToast('Note saved — ready for revision.');
    },
    [showToast]
  );

  const handleTogglePinNote = useCallback((noteId: string) => {
    setNotes((prev) =>
      prev.map((n) => (n.id === noteId ? { ...n, pinned: !n.pinned } : n))
    );
  }, []);

  const handleDeleteNote = useCallback(
    (noteId: string) => {
      const targetIndex = notesRef.current.findIndex((n) => n.id === noteId);
      const targetNote = targetIndex >= 0 ? notesRef.current[targetIndex] : null;
      const nextNotes = notesRef.current.filter((n) => n.id !== noteId);

      notesRef.current = nextNotes;
      saveDigitalNotes(nextNotes);
      setNotes(nextNotes);

      if (targetNote) {
        showToast(`Note deleted · ${targetNote.title}`, {
          kind: 'note',
          note: targetNote,
          index: targetIndex,
        });
      } else {
        showToast('Note deleted');
      }
    },
    [showToast]
  );

  const handleLoadSampleNotes = useCallback(() => {
    setNotes(createSampleDigitalNotes());
    showToast('Starter digital notes loaded.');
  }, [showToast]);

  const handleSelectTab = useCallback((tab: TabKey) => {
    if (tab !== 'intro') {
      markPlannerEntered();
    }
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const scrollToAndFocusForm = useCallback(() => {
    markPlannerEntered();
    const focusForm = () => {
      entryFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      const subjectSelect = document.getElementById('entry-subject');
      if (subjectSelect instanceof HTMLElement) {
        subjectSelect.focus({ preventScroll: true });
      }
    };

    if (activeTab !== 'planner') {
      setActiveTab('planner');
      window.setTimeout(focusForm, 100);
    } else {
      focusForm();
    }
  }, [activeTab]);

  const handleApplyMinutesToAudit = useCallback((mins: number) => {
    setSyncedMinutesSignal((prev) => ({
      minutes: mins,
      nonce: (prev?.nonce ?? 0) + 1,
    }));
  }, []);

  const handleSwitchTimerMode = useCallback((nextMode: TimerMode) => {
    setTimerIsRunning(false);
    timerEndTimeRef.current = null;
    setTimerMode(nextMode);
    setTimerSecondsLeft(POMODORO_MODE_SECONDS[nextMode]);
    setTimerNotice(null);
  }, []);

  const handleResetTimer = useCallback(() => {
    setTimerIsRunning(false);
    timerEndTimeRef.current = null;
    setTimerSecondsLeft(POMODORO_MODE_SECONDS[timerMode]);
    setTimerNotice(null);
  }, [timerMode]);

  const handleToggleTimerRun = useCallback(() => {
    setTimerNotice(null);
    if (timerIsRunning) {
      if (timerEndTimeRef.current) {
        const remaining = Math.max(0, Math.ceil((timerEndTimeRef.current - Date.now()) / 1000));
        setTimerSecondsLeft(remaining);
      }
      timerEndTimeRef.current = null;
      setTimerIsRunning(false);
      return;
    }

    const baseSeconds =
      timerSecondsLeft <= 0 ? POMODORO_MODE_SECONDS[timerMode] : timerSecondsLeft;
    if (timerSecondsLeft <= 0) {
      setTimerSecondsLeft(baseSeconds);
    }
    timerEndTimeRef.current = Date.now() + baseSeconds * 1000;
    setTimerIsRunning(true);
  }, [timerIsRunning, timerMode, timerSecondsLeft]);

  useEffect(() => {
    if (!timerIsRunning) return;

    let cycleCompleted = false;

    const tick = () => {
      if (cycleCompleted || !timerEndTimeRef.current) return;
      const remaining = Math.max(0, Math.ceil((timerEndTimeRef.current - Date.now()) / 1000));
      setTimerSecondsLeft(remaining);

      if (remaining <= 0) {
        cycleCompleted = true;
        playGentleChime();

        if (timerMode === 'focus') {
          setTimerCompletedFocusCount((c) => c + 1);
          handleApplyMinutesToAudit(25);
          // Automatically launch the 5-minute break immediately after the 25m focus sprint ends
          timerEndTimeRef.current = Date.now() + POMODORO_MODE_SECONDS.break * 1000;
          setTimerMode('break');
          setTimerSecondsLeft(POMODORO_MODE_SECONDS.break);
          setTimerIsRunning(true);
          const msg = '25m focus locked in — 5m break started automatically.';
          setTimerNotice(msg);
          showToast(msg);
        } else {
          timerEndTimeRef.current = null;
          setTimerIsRunning(false);
          const msg = '5m break done — ready to lock back in.';
          setTimerNotice(msg);
          showToast(msg);
        }
      }
    };

    tick();
    const intervalId = window.setInterval(tick, 250);
    return () => window.clearInterval(intervalId);
  }, [timerIsRunning, timerMode, handleApplyMinutesToAudit, showToast]);

  const handleQuickReviseSubject = useCallback(
    (subject: string) => {
      setPrefillSubject(subject);
      scrollToAndFocusForm();
    },
    [scrollToAndFocusForm]
  );

  const handleStartFocusForSubject = useCallback(
    (subject: string) => {
      markPlannerEntered();
      setFocusTargetSubject(subject);
      setSyncedSubjectSignal((prev) => ({
        subject,
        nonce: (prev?.nonce ?? 0) + 1,
      }));
      setTimerMode('focus');
      setTimerSecondsLeft(POMODORO_MODE_SECONDS.focus);
      timerEndTimeRef.current = Date.now() + POMODORO_MODE_SECONDS.focus * 1000;
      setTimerIsRunning(true);
      setTimerNotice(null);
      setActiveTab('focus-notes');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      showToast(`Started 25m focus sprint for ${subject}.`);
    },
    [showToast]
  );

  const handleEnterPlanner = useCallback(() => {
    markPlannerEntered();
    setActiveTab('planner');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const activeTimerBadge =
    timerIsRunning ||
    (timerSecondsLeft > 0 && timerSecondsLeft < POMODORO_MODE_SECONDS[timerMode])
      ? {
          formattedTime: formatPomodoroClock(timerSecondsLeft),
          mode: timerMode,
          isRunning: timerIsRunning,
        }
      : null;

  return (
    <div className="min-h-screen flex flex-col text-[#1F1B16]">
      <Navbar
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        onQuickLogClick={scrollToAndFocusForm}
        activeTimerBadge={activeTimerBadge}
      />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-7 sm:px-6 sm:py-10 lg:px-8">
        {activeTab === 'intro' && (
          <div key="view-intro" className="animate-view-enter">
            <IntroView onLaunchDashboard={handleEnterPlanner} />
          </div>
        )}

        {activeTab === 'planner' && (
          <div key="view-planner" className="animate-view-enter space-y-7 sm:space-y-9">
            {/* Planner Header Bar + Clear Sample Data */}
            <div
              className="animate-fade-rise flex flex-wrap items-center justify-between gap-3"
              style={{ animationDelay: '0ms' }}
            >
              <div>
                <h1 className="font-display text-2xl font-bold tracking-[-0.02em] text-[#1F1B16] sm:text-[26px]">
                  Study Planner
                </h1>
                <p className="mt-1 text-xs text-[#574E43]">
                  All metrics, charts, and revision alerts recalculate instantaneously on every change.
                </p>
              </div>
              {hasSampleLogs && (
                <button
                  type="button"
                  onClick={handleClearSampleData}
                  className="press-spring inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#6E4B2E]/30 bg-[#FFFDF9] px-4 py-1.5 text-xs font-medium text-[#574E43] transition-all hover:border-rose-400 hover:bg-rose-50 hover:text-rose-700 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Clear Sample Data
                </button>
              )}
            </div>

            {/* 1. TOP F-PATTERN SPLIT: Log Study Session (F1, Left) + Weekly Study Goal & Analytics (F5, Right) */}
            <div
              className="animate-fade-rise grid grid-cols-1 items-start gap-6 lg:grid-cols-[368px_minmax(0,1fr)] lg:gap-7"
              style={{ animationDelay: '55ms' }}
            >
              <StudyEntryForm
                existingLogs={allTrackedLogs}
                onAddLog={handleAddLog}
                prefillSubject={prefillSubject}
                onPrefillConsumed={() => setPrefillSubject(null)}
                formRef={entryFormRef}
              />

              <div className="min-w-0 space-y-6">
                <DashboardMetrics
                  stats={dashboardStats}
                  weeklyGoalHours={weeklyGoalHours}
                  onUpdateWeeklyGoal={handleUpdateWeeklyGoal}
                  onReviseSubject={handleQuickReviseSubject}
                  onStartFocusForSubject={handleStartFocusForSubject}
                />

                <SubjectTimeChart stats={dashboardStats} />
              </div>
            </div>

            {/* 2. MIDDLE FULL-WIDTH BAND: Smart Alerts (F6) */}
            <div className="animate-fade-rise" style={{ animationDelay: '110ms' }}>
              <SmartAlertsPanel
                stats={dashboardStats}
                totalLogCount={sortedLogs.length}
                onQuickReviseSubject={handleQuickReviseSubject}
                onStartFocusForSubject={handleStartFocusForSubject}
              />
            </div>

            {/* 3. BOTTOM FULL-WIDTH BAND: Saved Study History Ledger (F2–F4) */}
            <div className="animate-fade-rise" style={{ animationDelay: '165ms' }}>
              <StudyHistoryList
                logs={sortedLogs}
                highlightedLogId={highlightedLogId}
                isReceivingSlotOpen={approachingFlightIds.length > 0}
                listTopRef={historyListTopRef}
                receivingSlotRef={historyReceivingSlotRef}
                onUpdateLog={handleUpdateLog}
                onDeleteLog={handleDeleteLog}
                onLoadSampleData={handleLoadSampleData}
              />
            </div>
          </div>
        )}

        {activeTab === 'focus-notes' && (
          <div key="view-focus-notes">
            <FocusNotesView
              existingLogs={allTrackedLogs}
              audits={audits}
              notes={notes}
              timerMode={timerMode}
              timerSecondsLeft={timerSecondsLeft}
              timerIsRunning={timerIsRunning}
              timerCompletedFocusCount={timerCompletedFocusCount}
              timerNotice={timerNotice}
              focusTargetSubject={focusTargetSubject}
              syncedMinutesSignal={syncedMinutesSignal}
              syncedSubjectSignal={syncedSubjectSignal}
              onSwitchTimerMode={handleSwitchTimerMode}
              onToggleTimerRun={handleToggleTimerRun}
              onResetTimer={handleResetTimer}
              onApplyMinutesToAudit={handleApplyMinutesToAudit}
              onClearFocusTargetSubject={() => setFocusTargetSubject(null)}
              onSaveAuditAndLogSession={handleSaveAuditAndLogSession}
              onDeleteAudit={handleDeleteAudit}
              onSaveNote={handleSaveNote}
              onTogglePinNote={handleTogglePinNote}
              onDeleteNote={handleDeleteNote}
              onLoadSampleNotes={handleLoadSampleNotes}
              onJumpToPlanner={() => handleSelectTab('planner')}
            />
          </div>
        )}
      </main>

      {/* Quiet Parchment Footer (with bottom clearance on 375px mobile so fixed toast never overlaps buttons) */}
      <footer className="mt-14 border-t border-[#DFD3C0] bg-[#F5EFE4]/85">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 pt-5 pb-20 text-xs text-[#574E43] sm:flex-row sm:px-6 sm:py-5 lg:px-8">
          <p>Eduscorium — Smart Study Planner · Data stored locally in your browser.</p>
          <div className="flex flex-wrap items-center justify-center gap-5">
            <button
              type="button"
              onClick={() => handleSelectTab('intro')}
              className="hover:text-[#1F1B16] transition-colors"
            >
              Intro
            </button>
            <button
              type="button"
              onClick={() => handleSelectTab('planner')}
              className="hover:text-[#1F1B16] transition-colors"
            >
              Planner
            </button>
            <button
              type="button"
              onClick={() => handleSelectTab('focus-notes')}
              className="hover:text-[#1F1B16] transition-colors"
            >
              Focus &amp; Notes
            </button>
          </div>
        </div>
      </footer>

      {/* Physical Paper-Sheet Condense, Arc & Settle Overlay */}
      <FloatingEntryPage
        flights={activeFlights}
        targetContainerRef={historyReceivingSlotRef}
        onApproachingTarget={handleApproachingTarget}
        onFlightComplete={handleFlightComplete}
      />

      {/* Classic 5-Second Timed Undo Toast */}
      <UndoToast
        toast={toast}
        isClosing={isToastClosing}
        onUndo={handleUndo}
        onDismiss={dismissToastSmoothly}
      />
    </div>
  );
}
