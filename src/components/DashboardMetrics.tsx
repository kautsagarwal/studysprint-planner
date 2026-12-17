import { useState } from 'react';
import { Check, Pencil, Timer, X } from 'lucide-react';
import { DashboardStats } from '../types/study';
import { formatHoursNumber, formatMinutesCompact } from '../utils/dateUtils';

interface DashboardMetricsProps {
  stats: DashboardStats;
  weeklyGoalHours: number;
  onUpdateWeeklyGoal: (hours: number) => void;
  onReviseSubject?: (subject: string) => void;
  onStartFocusForSubject?: (subject: string) => void;
}

/**
 * F5 — Balanced 2-Card Unified KPI Row
 * - Left Card (Botanical Olive / Forest Sage #5E6F52 / #15803D): Weekly Study Goal & Last 7 Days
 * - Right Card (Warm Amber #D97706): Weakest Subject
 */
export function DashboardMetrics({
  stats,
  weeklyGoalHours,
  onUpdateWeeklyGoal,
  onReviseSubject,
  onStartFocusForSubject,
}: DashboardMetricsProps) {
  const [editingGoal, setEditingGoal] = useState(false);
  const [goalInput, setGoalInput] = useState(String(weeklyGoalHours));
  const [goalError, setGoalError] = useState('');

  const safePercent = Number.isFinite(stats.progressPercent) ? stats.progressPercent : 0;
  const clampedBarPercent = Math.min(100, Math.max(0, safePercent));
  const weeklyHoursFormatted = formatHoursNumber(
    Number.isFinite(stats.weeklyHours) ? stats.weeklyHours : 0
  );
  const targetHoursFormatted = formatHoursNumber(
    Number.isFinite(weeklyGoalHours) && weeklyGoalHours > 0 ? weeklyGoalHours : 10
  );

  const startEditingGoal = () => {
    setGoalInput(String(weeklyGoalHours));
    setGoalError('');
    setEditingGoal(true);
  };

  const handleSaveGoal = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number(goalInput.trim());
    if (!goalInput.trim() || !Number.isFinite(parsed) || parsed <= 0) {
      setGoalError('Enter a target greater than 0 hours.');
      return;
    }
    if (parsed > 168) {
      setGoalError('Weekly target cannot exceed 168 hours.');
      return;
    }
    const cleanHours = Math.round(parsed * 10) / 10;
    onUpdateWeeklyGoal(cleanHours);
    setEditingGoal(false);
    setGoalError('');
  };

  return (
    <section aria-labelledby="dashboard-overview-heading">
      <h2 id="dashboard-overview-heading" className="sr-only">
        Weekly Study Snapshot
      </h2>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 md:gap-6">
        {/* Left Card — Weekly Study Goal & Last 7 Days (Botanical Olive / Sage Watercolor Wash) */}
        <div className="surface-card surface-card-lift relative flex flex-col justify-between overflow-hidden rounded-[18px] !border-[#5E6F52]/30 bg-[#EDF1E8] p-5 sm:p-7">
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-[2.5px]"
            style={{ background: 'linear-gradient(90deg, #5E6F52, #15803D)' }}
          />

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-medium text-[#3D4B43]">
                  Weekly Study Goal &amp; Last 7 Days
                </p>
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums transition-colors ${
                    stats.currentStreakDays > 0
                      ? 'border-[#D97706]/35 bg-[#FEF5E2] text-[#92400E]'
                      : 'border-[#DFD3C0] bg-[#FAF6EE] text-[#73685B]'
                  }`}
                >
                  <span aria-hidden="true">🔥</span>
                  <span>{stats.currentStreakDays}-Day Streak</span>
                </span>
              </div>
              {!editingGoal && (
                <button
                  type="button"
                  onClick={startEditingGoal}
                  className="press-spring inline-flex min-h-[32px] items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold text-[#4A5940] transition-colors hover:bg-[#5E6F52]/12 hover:text-[#166534] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5E6F52]"
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  Edit Target
                </button>
              )}
            </div>

            {editingGoal ? (
              <form onSubmit={handleSaveGoal} noValidate className="mt-3 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <label htmlFor="weekly-goal-input" className="sr-only">
                    Weekly study target in hours
                  </label>
                  <input
                    id="weekly-goal-input"
                    type="number"
                    step="0.5"
                    min="0.5"
                    max="168"
                    value={goalInput}
                    onChange={(e) => {
                      setGoalInput(e.target.value);
                      if (goalError) setGoalError('');
                    }}
                    className="input-focus-glow w-24 rounded-lg border border-[#CBBBA2] bg-[#FFFDF9] px-3 py-1.5 font-mono text-sm text-[#1F1B16] tabular-nums"
                    autoFocus
                  />
                  <span className="text-xs text-[#574E43]">hrs / week</span>
                  <button
                    type="submit"
                    aria-label="Save weekly target"
                    className="press-spring inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#059669] text-white transition-all hover:bg-[#047857]"
                  >
                    <Check className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label="Cancel editing target"
                    onClick={() => {
                      setEditingGoal(false);
                      setGoalError('');
                    }}
                    className="press-spring inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#DFD3C0] bg-[#FFFDF9] text-[#574E43] transition-colors hover:bg-[#F5EFE4]"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
                {goalError && (
                  <p role="alert" className="animate-error-fade text-xs font-medium text-[#BE123C]">
                    {goalError}
                  </p>
                )}
              </form>
            ) : (
              <div className="mt-3 flex flex-wrap items-baseline justify-between gap-2">
                <div className="flex items-baseline gap-2.5">
                  <span className="font-display text-3xl font-bold tracking-[-0.02em] text-[#1F1B16] tabular-nums sm:text-4xl">
                    {safePercent}%
                  </span>
                  <span
                    className={`text-xs font-semibold ${
                      stats.weeklyGoalAlert.met ? 'text-[#166534]' : 'text-[#4A5940]'
                    }`}
                  >
                    {stats.weeklyGoalAlert.met ? 'Locked in · Target hit' : 'Weekly momentum'}
                  </span>
                </div>
                <span className="font-mono text-xs text-[#574E43] tabular-nums">
                  {formatMinutesCompact(stats.weeklyMinutes)} · {stats.weeklySessionCount}{' '}
                  {stats.weeklySessionCount === 1 ? 'session' : 'sessions'}
                </span>
              </div>
            )}

            {/* Explicit Merged 7-Day Hours & Target Copy */}
            <p className="mt-2.5 text-sm text-[#3F4838] tabular-nums">
              <span className="font-semibold text-[#1F1B16]">{weeklyHoursFormatted} hrs</span>{' '}
              studied in last 7 days{' '}
              <span className="text-[#574E43]">(of {targetHoursFormatted} hrs weekly target)</span>
            </p>
          </div>

          {/* Animated Progress Bar (600ms cubic-bezier(0.22, 1, 0.36, 1), clamped at 100%) */}
          <div className="mt-5">
            <div
              role="progressbar"
              aria-label="Weekly study goal progress"
              aria-valuenow={clampedBarPercent}
              aria-valuemin={0}
              aria-valuemax={100}
              className="h-2.5 w-full overflow-hidden rounded-full bg-[#DCE4D5] ring-1 ring-inset ring-[#C5D1B9]"
            >
              <div
                className="h-full rounded-full transition-[width] duration-[600ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
                style={{
                  width: `${Math.min(100, clampedBarPercent)}%`,
                  maxWidth: '100%',
                  background: 'linear-gradient(90deg, #5E6F52, #15803D)',
                }}
              />
            </div>
          </div>
        </div>

        {/* Right Card — Weakest Subject (Soft Warm Amber-Parchment Wash) */}
        <div className="surface-card surface-card-lift relative flex flex-col justify-between overflow-hidden rounded-[18px] !border-[#D97706]/28 bg-[#FDF8EC] p-5 sm:p-7">
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-[2.5px] bg-[#D97706]"
          />

          <div>
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-medium text-[#574E43]">Weakest Subject</p>
              <span className="text-xs font-semibold text-[#B45309]">Priority focus</span>
            </div>

            {stats.weakestSubject ? (
              <div className="mt-3">
                <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                  <span className="font-display text-2xl font-bold tracking-[-0.02em] text-[#1F1B16] sm:text-3xl">
                    {stats.weakestSubject.subject}
                  </span>
                  <span className="text-[#C8B69B]" aria-hidden="true">
                    •
                  </span>
                  <span className="font-mono text-lg font-semibold text-[#B45309] tabular-nums">
                    {stats.weakestSubject.avgConfidence.toFixed(1)}/5
                  </span>
                </div>
                <p className="mt-1.5 text-sm text-[#574E43]">
                  Lowest average recorded confidence across your study sessions
                </p>
              </div>
            ) : (
              <div className="mt-3">
                <span className="font-display text-2xl font-semibold text-[#574E43]">
                  No data yet
                </span>
                <p className="mt-1.5 text-sm text-[#73685B]">
                  Log your first study session to surface subjects needing extra focus.
                </p>
              </div>
            )}
          </div>

          <div className="mt-4 border-t border-[#E6DAC7] pt-3">
            {stats.weakestSubject ? (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#574E43]">
                  <span className="font-mono font-medium text-[#1F1B16] tabular-nums">
                    {formatMinutesCompact(stats.weakestSubject.totalMinutes)} logged
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {stats.weakestSubject.sessionCount}{' '}
                    {stats.weakestSubject.sessionCount === 1 ? 'entry' : 'entries'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>Target 4.0+/5 confidence</span>
                </div>
                {(onReviseSubject || onStartFocusForSubject) && (
                  <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
                    {onReviseSubject && (
                      <button
                        type="button"
                        onClick={() => onReviseSubject(stats.weakestSubject!.subject)}
                        className="press-spring inline-flex min-h-[38px] items-center justify-center rounded-[10px] border border-[#D97706]/40 bg-[#FFFDF9] px-3 py-1.5 text-xs font-semibold text-[#92400E] transition-colors hover:bg-[#FEF3C7] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D97706]"
                      >
                        Log Revision
                      </button>
                    )}
                    {onStartFocusForSubject && (
                      <button
                        type="button"
                        onClick={() => onStartFocusForSubject(stats.weakestSubject!.subject)}
                        className="press-spring inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-[10px] bg-[#5E6F52] px-3 py-1.5 text-xs font-semibold text-white shadow-[0_3px_10px_rgba(94,111,82,0.2)] transition-all hover:bg-[#4A5940] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5E6F52]"
                      >
                        <Timer className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>25m Focus</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <span className="text-xs text-[#574E43]">
                Updates automatically as you log sessions
              </span>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
