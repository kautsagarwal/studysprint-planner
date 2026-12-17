import { DigitalNote, SelfAuditRecord, StudyLog } from '../types/study';
import { PomodoroTimer, TimerMode } from './PomodoroTimer';
import { PostSessionAudit } from './PostSessionAudit';
import { SmartDigitalNotes } from './SmartDigitalNotes';

interface FocusNotesViewProps {
  existingLogs: StudyLog[];
  audits: SelfAuditRecord[];
  notes: DigitalNote[];
  timerMode: TimerMode;
  timerSecondsLeft: number;
  timerIsRunning: boolean;
  timerCompletedFocusCount: number;
  timerNotice: string | null;
  focusTargetSubject: string | null;
  syncedMinutesSignal: { minutes: number; nonce: number } | null;
  syncedSubjectSignal: { subject: string; nonce: number } | null;
  onSwitchTimerMode: (nextMode: TimerMode) => void;
  onToggleTimerRun: () => void;
  onResetTimer: () => void;
  onApplyMinutesToAudit: (minutes: number) => void;
  onClearFocusTargetSubject: () => void;
  onSaveAuditAndLogSession: (
    audit: Omit<SelfAuditRecord, 'id' | 'createdAt'>,
    logEntry: Omit<StudyLog, 'id' | 'createdAt'>
  ) => void;
  onDeleteAudit: (id: string) => void;
  onSaveNote: (note: DigitalNote) => void;
  onTogglePinNote: (noteId: string) => void;
  onDeleteNote: (noteId: string) => void;
  onLoadSampleNotes: () => void;
  onJumpToPlanner: () => void;
}

/**
 * Dedicated "Focus & Notes" Tab:
 * Houses the three cohesive digital study tools separated cleanly from F1–F6 Planner:
 * 1. Pomodoro Focus Timer (25m Focus / 5m Break)
 * 2. Post-Session Self-Audit (syncs one-click into F1–F2 Planner)
 * 3. Smart Digital Notes Studio
 */
export function FocusNotesView({
  existingLogs,
  audits,
  notes,
  timerMode,
  timerSecondsLeft,
  timerIsRunning,
  timerCompletedFocusCount,
  timerNotice,
  focusTargetSubject,
  syncedMinutesSignal,
  syncedSubjectSignal,
  onSwitchTimerMode,
  onToggleTimerRun,
  onResetTimer,
  onApplyMinutesToAudit,
  onClearFocusTargetSubject,
  onSaveAuditAndLogSession,
  onDeleteAudit,
  onSaveNote,
  onTogglePinNote,
  onDeleteNote,
  onLoadSampleNotes,
  onJumpToPlanner,
}: FocusNotesViewProps) {
  return (
    <div className="animate-view-enter space-y-8 lg:space-y-10">
      {/* Page Header */}
      <div className="animate-fade-rise" style={{ animationDelay: '0ms' }}>
        <h1 className="font-display text-2xl font-bold tracking-[-0.02em] text-[#1F1B16] sm:text-[26px]">
          Focus &amp; Notes
        </h1>
        <p className="mt-1 text-xs text-[#574E43]">
          Lock in timed focus sprints, reflect on what clicked, log directly to your Planner, and organize crisp notes.
        </p>
      </div>

      {/* Top Split: Pomodoro Focus Timer (left) + Post-Session Self-Audit (right) */}
      <div
        className="animate-fade-rise grid grid-cols-1 items-stretch gap-7 lg:grid-cols-[380px_minmax(0,1fr)] lg:gap-8"
        style={{ animationDelay: '60ms' }}
      >
        <PomodoroTimer
          mode={timerMode}
          secondsLeft={timerSecondsLeft}
          isRunning={timerIsRunning}
          completedFocusCount={timerCompletedFocusCount}
          justFinishedNotice={timerNotice}
          activeSubject={focusTargetSubject}
          onSwitchMode={onSwitchTimerMode}
          onToggleRun={onToggleTimerRun}
          onReset={onResetTimer}
          onApplyMinutesToAudit={onApplyMinutesToAudit}
          onClearActiveSubject={onClearFocusTargetSubject}
        />

        <PostSessionAudit
          existingLogs={existingLogs}
          audits={audits}
          syncedMinutesSignal={syncedMinutesSignal}
          syncedSubjectSignal={syncedSubjectSignal}
          onSaveAuditAndLogSession={onSaveAuditAndLogSession}
          onDeleteAudit={onDeleteAudit}
          onJumpToPlanner={onJumpToPlanner}
        />
      </div>

      {/* Bottom Full-Width Studio: Smart Digital Notes */}
      <div className="animate-fade-rise" style={{ animationDelay: '120ms' }}>
        <SmartDigitalNotes
          notes={notes}
          onSaveNote={onSaveNote}
          onTogglePin={onTogglePinNote}
          onDeleteNote={onDeleteNote}
          onLoadSampleNotes={onLoadSampleNotes}
        />
      </div>
    </div>
  );
}
