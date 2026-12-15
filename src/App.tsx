import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { DashboardMetrics } from './components/DashboardMetrics';
import { FlightPayload, FlyingEntryPill } from './components/FlyingEntryPill';
import { IntroView } from './components/IntroView';
import { Navbar } from './components/Navbar';
import { SmartAlertsPanel } from './components/SmartAlertsPanel';
import { StudyEntryForm } from './components/StudyEntryForm';
import { StudyHistoryList } from './components/StudyHistoryList';
import { SubjectTimeChart } from './components/SubjectTimeChart';
import { getSubjectColor, StudyLog, TabKey } from './types/study';
import {
  createSampleStudyLogs,
  loadStudyLogs,
  loadWeeklyGoal,
  saveStudyLogs,
  saveWeeklyGoal,
} from './utils/storage';
import {
  computeDashboardStats,
  sortStudyLogsNewestFirst,
} from './utils/studyAnalytics';

const SESSION_ENTERED_KEY = 'studySprintEntered';

function getInitialTab(): TabKey {
  try {
    return window.sessionStorage.getItem(SESSION_ENTERED_KEY) === 'true'
      ? 'dashboard'
      : 'intro';
  } catch {
    return 'intro';
  }
}

function markDashboardEntered(): void {
  try {
    window.sessionStorage.setItem(SESSION_ENTERED_KEY, 'true');
  } catch {
    // Ignore restricted storage contexts
  }
}

/**
 * StudySprint — Smart Study Planner
 * Single-page responsive React application backed exclusively by browser localStorage.
 *
 * Navigation Persistence:
 * - Fresh visit (!sessionStorage.getItem('studySprintEntered')): lands on Intro view.
 * - Clicking "Let's Soar High 🚀", "Dashboard", or "+ Log Session" sets studySprintEntered = 'true'
 *   so browser refreshes (F5) keep the user directly on Dashboard with F2 records immediately visible.
 *
 * Three Distinct Functional Surface Zones on Dashboard:
 * - Zone 1 (Action): Warm charcoal-slate (#191C26) + Warm Coral/Amber accent bar (F1 Form)
 * - Zone 2 (Analytics): Deep cool slate-teal (#101C21) + Teal/Emerald accent bar (F5 Chart)
 * - Zone 3 (Ledger): Neutral stone-slate (#1C202B) + Soft Gold/Sand accent bar (F2–F4 History)
 */
export default function App() {
  const [activeTab, setActiveTab] = useState<TabKey>(getInitialTab);
  const [logs, setLogs] = useState<StudyLog[]>(() => sortStudyLogsNewestFirst(loadStudyLogs()));
  const [weeklyGoalHours, setWeeklyGoalHours] = useState<number>(() => loadWeeklyGoal());
  const [prefillSubject, setPrefillSubject] = useState<string | null>(null);
  const [highlightedLogId, setHighlightedLogId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [activeFlights, setActiveFlights] = useState<FlightPayload[]>([]);

  const entryFormRef = useRef<HTMLDivElement | null>(null);
  const historyListTopRef = useRef<HTMLDivElement | null>(null);
  const pendingFlightLogsRef = useRef<Map<string, StudyLog>>(new Map());
  const toastTimerRef = useRef<number | null>(null);
  const highlightTimerRef = useRef<number | null>(null);

  // Persist logs & weekly goal automatically in localStorage on every mutation
  useEffect(() => {
    saveStudyLogs(logs);
  }, [logs]);

  useEffect(() => {
    saveWeeklyGoal(weeklyGoalHours);
  }, [weeklyGoalHours]);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 3200);
  }, []);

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
        `Saved ${newLog.minutes}m of ${newLog.subject} (${newLog.confidence}/5 confidence).`
      );
    },
    [flashRow, showToast]
  );

  // Complete flying pill trajectory -> insert new row into Saved History with FLIP slide & shimmer
  const handleFlightComplete = useCallback(
    (flightId: string) => {
      setActiveFlights((prev) => prev.filter((f) => f.id !== flightId));
      const pendingLog = pendingFlightLogsRef.current.get(flightId);
      if (pendingLog) {
        pendingFlightLogsRef.current.delete(flightId);
        commitNewLog(pendingLog);
      }
    },
    [commitNewLog]
  );

  // F1: Add a new study session with curved flying glass pill from Save button -> Saved History
  const handleAddLog = useCallback(
    (entry: Omit<StudyLog, 'id' | 'createdAt'>, originRect?: DOMRect | null) => {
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

      if (!prefersReducedMotion && originRect && targetRect) {
        const flightId = `flight-${id}`;
        const fromX = originRect.left + originRect.width / 2;
        const fromY = originRect.top + originRect.height / 2;
        const toX = targetRect.left + Math.min(targetRect.width * 0.35, 190);
        const rawToY = targetRect.top + 52;
        const toY = Math.max(88, Math.min(window.innerHeight - 44, rawToY));

        pendingFlightLogsRef.current.set(flightId, newLog);
        setActiveFlights((prev) => [
          ...prev,
          {
            id: flightId,
            label: `${entry.subject} • ${entry.minutes}m`,
            accentColor: getSubjectColor(entry.subject),
            fromX,
            fromY,
            toX,
            toY,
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

  // F3: Delete a study session
  const handleDeleteLog = useCallback(
    (id: string) => {
      setLogs((prev) => prev.filter((item) => item.id !== id));
      showToast('Study entry deleted.');
    },
    [showToast]
  );

  // F5: Update weekly study hours target
  const handleUpdateWeeklyGoal = useCallback(
    (hours: number) => {
      setWeeklyGoalHours(hours);
      showToast(`Weekly target updated to ${hours} hours.`);
    },
    [showToast]
  );

  // Clear pre-loaded sample data for a clean slate
  const handleClearSampleData = useCallback(() => {
    setLogs((prev) => prev.filter((item) => !item.isSample));
    showToast('Sample data cleared. Ready for your own study logs.');
  }, [showToast]);

  // Reload sample data if user wants demo entries back on an empty workspace
  const handleLoadSampleData = useCallback(() => {
    setLogs(sortStudyLogsNewestFirst(createSampleStudyLogs()));
    showToast('Loaded sample study logs.');
  }, [showToast]);

  const handleSelectTab = useCallback((tab: TabKey) => {
    if (tab === 'dashboard') {
      markDashboardEntered();
    }
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const scrollToAndFocusForm = useCallback(() => {
    markDashboardEntered();
    const focusForm = () => {
      entryFormRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      const subjectSelect = document.getElementById('entry-subject');
      if (subjectSelect instanceof HTMLElement) {
        subjectSelect.focus({ preventScroll: true });
      }
    };

    if (activeTab !== 'dashboard') {
      setActiveTab('dashboard');
      window.setTimeout(focusForm, 100);
    } else {
      focusForm();
    }
  }, [activeTab]);

  const handleQuickReviseSubject = useCallback(
    (subject: string) => {
      setPrefillSubject(subject);
      scrollToAndFocusForm();
    },
    [scrollToAndFocusForm]
  );

  const handleSoarToDashboard = useCallback(() => {
    markDashboardEntered();
    setActiveTab('dashboard');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return (
    <div className="min-h-screen flex flex-col text-slate-100">
      <Navbar
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        onQuickLogClick={scrollToAndFocusForm}
      />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        {activeTab === 'intro' && (
          <div key="view-intro">
            <IntroView onLaunchDashboard={handleSoarToDashboard} />
          </div>
        )}

        {activeTab === 'dashboard' && (
          <div key="view-dashboard" className="space-y-6">
            {/* Dashboard Header Bar + Clear Sample Data */}
            <div
              className="animate-fade-rise flex flex-wrap items-center justify-between gap-3"
              style={{ animationDelay: '0ms' }}
            >
              <div>
                <h1 className="font-display text-2xl font-bold tracking-[-0.02em] text-white sm:text-[26px]">
                  Study Dashboard
                </h1>
                <p className="mt-0.5 text-xs text-slate-400">
                  All metrics, charts, and revision alerts recalculate instantaneously on every change.
                </p>
              </div>
              {hasSampleLogs && (
                <button
                  type="button"
                  onClick={handleClearSampleData}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-white/[0.1] bg-[#161923] px-4 py-1.5 text-xs font-medium text-slate-200 transition-all hover:border-rose-400/45 hover:bg-rose-500/12 hover:text-rose-200 active:scale-95 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Clear Sample Data
                </button>
              )}
            </div>

            {/* 1. TOP: Compact Side-by-Side Smart Alerts Strip (F6) */}
            <div className="animate-fade-rise" style={{ animationDelay: '50ms' }}>
              <SmartAlertsPanel
                stats={dashboardStats}
                totalLogCount={sortedLogs.length}
                onQuickReviseSubject={handleQuickReviseSubject}
              />
            </div>

            {/* 2. MIDDLE: Balanced 2-Card Unified KPI Row (Sky/Teal + Soft Amber, F5) */}
            <div className="animate-fade-rise" style={{ animationDelay: '100ms' }}>
              <DashboardMetrics
                stats={dashboardStats}
                weeklyGoalHours={weeklyGoalHours}
                onUpdateWeeklyGoal={handleUpdateWeeklyGoal}
              />
            </div>

            {/* 3. BOTTOM SPLIT WORKSPACE: Sticky Zone 1 Form (360px) + Zone 2 Chart & Zone 3 Ledger (1fr) */}
            <div
              className="animate-fade-rise grid grid-cols-1 items-start gap-6 lg:grid-cols-[360px_minmax(0,1fr)]"
              style={{ animationDelay: '150ms' }}
            >
              <div className="lg:sticky lg:top-20">
                <StudyEntryForm
                  existingLogs={allTrackedLogs}
                  onAddLog={handleAddLog}
                  prefillSubject={prefillSubject}
                  onPrefillConsumed={() => setPrefillSubject(null)}
                  formRef={entryFormRef}
                />
              </div>

              <div className="min-w-0 space-y-6">
                <SubjectTimeChart stats={dashboardStats} />

                <StudyHistoryList
                  logs={sortedLogs}
                  highlightedLogId={highlightedLogId}
                  listTopRef={historyListTopRef}
                  onUpdateLog={handleUpdateLog}
                  onDeleteLog={handleDeleteLog}
                  onLoadSampleData={handleLoadSampleData}
                />
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Quiet Footer */}
      <footer className="mt-12 border-t border-white/[0.07] bg-[#0D0F14]/90">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-5 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8">
          <p>StudySprint — Smart Study Planner · Data stored locally in your browser.</p>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => handleSelectTab('intro')}
              className="hover:text-slate-300 transition-colors"
            >
              Intro
            </button>
            <button
              type="button"
              onClick={() => handleSelectTab('dashboard')}
              className="hover:text-slate-300 transition-colors"
            >
              Dashboard
            </button>
          </div>
        </div>
      </footer>

      {/* Curved Flying Glass Pill Trajectory Overlay */}
      <FlyingEntryPill flights={activeFlights} onFlightComplete={handleFlightComplete} />

      {/* Non-blocking Live Toast Feedback */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 max-w-sm rounded-xl border border-white/[0.12] bg-[#191C26]/95 px-4 py-3 text-xs font-medium text-slate-100 shadow-lg shadow-black/60 backdrop-blur-md"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
