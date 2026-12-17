import { ArrowDownRight, Pause, Play, RotateCcw, Timer, X } from 'lucide-react';

export type TimerMode = 'focus' | 'break';

export const POMODORO_MODE_SECONDS: Record<TimerMode, number> = {
  focus: 25 * 60,
  break: 5 * 60,
};

export function formatPomodoroClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

interface PomodoroTimerProps {
  mode: TimerMode;
  secondsLeft: number;
  isRunning: boolean;
  completedFocusCount: number;
  justFinishedNotice: string | null;
  activeSubject?: string | null;
  onSwitchMode: (nextMode: TimerMode) => void;
  onToggleRun: () => void;
  onReset: () => void;
  onApplyMinutesToAudit: (minutes: number) => void;
  onClearActiveSubject?: () => void;
}

/**
 * Pomodoro Focus Timer:
 * - Precision circular SVG ring + linear progress bar with smooth cubic-bezier transitions
 * - 25m Focus & 5m Break modes with liquid-glass segmented toggle
 * - Controlled by root App state so countdowns keep running seamlessly across tab switches
 */
export function PomodoroTimer({
  mode,
  secondsLeft,
  isRunning,
  completedFocusCount,
  justFinishedNotice,
  activeSubject,
  onSwitchMode,
  onToggleRun,
  onReset,
  onApplyMinutesToAudit,
  onClearActiveSubject,
}: PomodoroTimerProps) {
  const totalDuration = POMODORO_MODE_SECONDS[mode];
  const elapsedSeconds = Math.max(0, totalDuration - secondsLeft);
  const progressRatio = Math.min(1, Math.max(0, elapsedSeconds / totalDuration));
  const progressPercent = Math.round(progressRatio * 100);
  const elapsedMinutes = Math.max(1, Math.round(elapsedSeconds / 60));

  // SVG Ring Geometry
  const ringSize = 188;
  const strokeWidth = 8;
  const radius = (ringSize - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - progressRatio);

  const accentColor = mode === 'focus' ? '#5E6F52' : '#8C6239';
  const secondaryColor = mode === 'focus' ? '#2E6F4E' : '#B85D3B';

  return (
    <section
      aria-labelledby="pomodoro-heading"
      className="surface-card surface-card-lift relative flex flex-col justify-between overflow-hidden rounded-[20px] !border-[#5E6F52]/28 bg-[#EDF1E8] p-5 sm:p-7"
    >
      {/* Botanical Olive / Terracotta Top Accent Hairline */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-[2.5px] transition-colors duration-300"
        style={{ background: `linear-gradient(90deg, ${accentColor}, ${secondaryColor})` }}
      />

      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D7DFCE] pb-4">
          <div className="flex items-center gap-2">
            <Timer className="h-4 w-4 text-[#4A5940]" aria-hidden="true" />
            <h2 id="pomodoro-heading" className="text-base font-semibold text-[#1F1B16]">
              Pomodoro Focus Timer
            </h2>
          </div>
          <span className="font-mono text-xs text-[#574E43] tabular-nums">
            {completedFocusCount} {completedFocusCount === 1 ? 'sprint' : 'sprints'} done
          </span>
        </div>

        {activeSubject && (
          <div className="mt-4 flex items-center justify-between gap-2 rounded-[10px] border border-[#5E6F52]/25 bg-[#FFFDF9]/80 px-3 py-2 text-xs text-[#3A3229]">
            <span className="truncate">
              Focus target: <strong className="font-semibold text-[#1F1B16]">{activeSubject}</strong>
            </span>
            {onClearActiveSubject && (
              <button
                type="button"
                onClick={onClearActiveSubject}
                aria-label="Clear focus subject"
                className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[#73685B] transition-colors hover:bg-[#EDE3D2] hover:text-[#1F1B16]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        )}

        {/* Liquid-Glass 25m Focus / 5m Break Mode Switcher */}
        <div className="mt-5 flex justify-center">
          <div
            role="group"
            aria-label="Timer mode"
            className="glass-segmented relative inline-grid w-full max-w-[260px] grid-cols-2 rounded-[12px] p-1"
          >
            <span
              aria-hidden="true"
              className="glass-pill-indicator pointer-events-none absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-[9px]"
              style={{
                transform: mode === 'focus' ? 'translateX(0%)' : 'translateX(100%)',
              }}
            />
            <button
              type="button"
              onClick={() => onSwitchMode('focus')}
              aria-pressed={mode === 'focus'}
              className={`relative z-10 min-h-[36px] rounded-[9px] px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5E6F52] ${
                mode === 'focus' ? 'text-[#1F1B16]' : 'text-[#574E43] hover:text-[#1F1B16]'
              }`}
            >
              25m Focus
            </button>
            <button
              type="button"
              onClick={() => onSwitchMode('break')}
              aria-pressed={mode === 'break'}
              className={`relative z-10 min-h-[36px] rounded-[9px] px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B85D3B] ${
                mode === 'break' ? 'text-[#1F1B16]' : 'text-[#574E43] hover:text-[#1F1B16]'
              }`}
            >
              5m Break
            </button>
          </div>
        </div>

        {/* Precision Circular SVG Progress Dial */}
        <div className="mt-6 flex flex-col items-center">
          <div className="relative flex h-[188px] w-[188px] items-center justify-center">
            <svg
              width={ringSize}
              height={ringSize}
              viewBox={`0 0 ${ringSize} ${ringSize}`}
              className="-rotate-90"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="eduscorium-timer-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor={accentColor} />
                  <stop offset="100%" stopColor={secondaryColor} />
                </linearGradient>
              </defs>
              <circle
                cx={ringSize / 2}
                cy={ringSize / 2}
                r={radius}
                fill="none"
                stroke="rgba(140, 98, 57, 0.14)"
                strokeWidth={strokeWidth}
              />
              <circle
                cx={ringSize / 2}
                cy={ringSize / 2}
                r={radius}
                fill="none"
                stroke="url(#eduscorium-timer-grad)"
                strokeWidth={strokeWidth}
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                style={{
                  transition: 'stroke-dashoffset 480ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
              />
            </svg>

            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-[11px] font-medium text-[#574E43]">
                {mode === 'focus' ? 'Locked In' : 'Break Reset'}
              </span>
              <span
                aria-live="off"
                className="mt-1 font-mono text-4xl font-bold tracking-tight text-[#1F1B16] tabular-nums"
              >
                {formatPomodoroClock(secondsLeft)}
              </span>
              <span className="mt-1 font-mono text-[11px] text-[#73685B] tabular-nums">
                {progressPercent}% elapsed
              </span>
            </div>
          </div>

          {/* Precision Linear Progress Bar */}
          <div className="mt-5 w-full max-w-[280px]">
            <div
              role="progressbar"
              aria-label="Timer session progress"
              aria-valuenow={progressPercent}
              aria-valuemin={0}
              aria-valuemax={100}
              className="h-2 w-full overflow-hidden rounded-full bg-[#DFE6D7] ring-1 ring-inset ring-[#C5D1B9]"
            >
              <div
                className="h-full rounded-full transition-[width] duration-[480ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
                style={{
                  width: `${progressPercent}%`,
                  background: `linear-gradient(90deg, ${accentColor}, ${secondaryColor})`,
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Tactile Controls & Elapsed Sync */}
      <div className="mt-6 space-y-3">
        <div className="grid grid-cols-[1fr_auto] gap-2.5">
          <button
            type="button"
            onClick={onToggleRun}
            style={{
              background: isRunning
                ? '#FFFDF9'
                : `linear-gradient(135deg, ${accentColor}, ${secondaryColor})`,
            }}
            className={`press-spring inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[12px] px-4 py-2.5 text-sm font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5E6F52] ${
              isRunning
                ? 'border border-[#DFD3C0] text-[#1F1B16] hover:bg-[#F5EFE4]'
                : 'text-white shadow-[0_6px_16px_rgba(94,111,82,0.24)] hover:brightness-110'
            }`}
          >
            {isRunning ? (
              <>
                <Pause className="h-4 w-4" aria-hidden="true" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play className="h-4 w-4" aria-hidden="true" />
                <span>{secondsLeft < totalDuration && secondsLeft > 0 ? 'Resume' : 'Start'}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onReset}
            aria-label="Reset timer"
            className="press-spring inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[12px] border border-[#DFD3C0] bg-[#FFFDF9] px-4 py-2.5 text-xs font-medium text-[#574E43] transition-colors hover:border-[#8C6239]/45 hover:text-[#1F1B16] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C6239]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset</span>
          </button>
        </div>

        {mode === 'focus' && elapsedSeconds >= 60 && (
          <button
            type="button"
            onClick={() => onApplyMinutesToAudit(elapsedMinutes)}
            className="press-spring flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-[10px] border border-[#5E6F52]/30 bg-[#E3EAD9] px-3 py-1.5 text-xs font-semibold text-[#4A5940] transition-colors hover:bg-[#D7E2C9]"
          >
            <ArrowDownRight className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Use {elapsedMinutes}m in Post-Session Self-Audit</span>
          </button>
        )}

        {justFinishedNotice && (
          <p role="status" className="animate-error-fade text-center text-xs font-semibold text-[#4A5940]">
            {justFinishedNotice}
          </p>
        )}
      </div>
    </section>
  );
}
