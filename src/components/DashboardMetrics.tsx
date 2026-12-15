import { useState } from 'react';
import { Check, Pencil, X } from 'lucide-react';
import { DashboardStats } from '../types/study';
import { formatHoursNumber, formatMinutesCompact } from '../utils/dateUtils';

interface DashboardMetricsProps {
  stats: DashboardStats;
  weeklyGoalHours: number;
  onUpdateWeeklyGoal: (hours: number) => void;
}

/**
 * F5 — Balanced 2-Card Unified KPI Row
 * - Left Card (Calm Sky/Teal #0EA5E9 / #14B8A6): Weekly Study Goal & Last 7 Days
 * - Right Card (Soft Amber #F59E0B): Weakest Subject
 */
export function DashboardMetrics({
  stats,
  weeklyGoalHours,
  onUpdateWeeklyGoal,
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

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {/* Left Card — Weekly Study Goal & Last 7 Days (Calm Sky / Teal #0EA5E9 / #14B8A6) */}
        <div className="surface-card surface-card-lift relative flex flex-col justify-between overflow-hidden rounded-[18px] bg-[#121922] p-5 sm:p-6">
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-[2.5px]"
            style={{
              background: stats.weeklyGoalAlert.met
                ? 'linear-gradient(90deg, #10B981, #14B8A6)'
                : 'linear-gradient(90deg, #0EA5E9, #14B8A6)',
            }}
          />

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-medium text-slate-300">
                  Weekly Study Goal &amp; Last 7 Days
                </p>
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums transition-colors ${
                    stats.currentStreakDays > 0
                      ? 'border-[#F59E0B]/35 bg-[#F59E0B]/12 text-amber-200'
                      : 'border-white/[0.1] bg-white/[0.04] text-slate-400'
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
                  className="inline-flex min-h-[32px] items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-[#38BDF8] transition-colors hover:bg-[#0EA5E9]/15 hover:text-sky-200 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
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
                    className="input-focus-glow w-24 rounded-lg border border-white/[0.1] bg-[#0D0F14] px-3 py-1.5 font-mono text-sm text-slate-100 tabular-nums"
                    autoFocus
                  />
                  <span className="text-xs text-slate-400">hrs / week</span>
                  <button
                    type="submit"
                    aria-label="Save weekly target"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#0EA5E9] text-white transition-all hover:bg-sky-400 active:scale-95"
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
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.1] text-slate-300 transition-colors hover:bg-white/[0.06]"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
                {goalError && (
                  <p role="alert" className="animate-error-fade text-xs text-rose-400">
                    {goalError}
                  </p>
                )}
              </form>
            ) : (
              <div className="mt-2.5 flex flex-wrap items-baseline justify-between gap-2">
                <div className="flex items-baseline gap-2.5">
                  <span className="font-display text-3xl font-bold tracking-[-0.02em] text-white tabular-nums sm:text-4xl">
                    {safePercent}%
                  </span>
                  <span
                    className={`text-xs font-medium ${
                      stats.weeklyGoalAlert.met ? 'text-[#10B981]' : 'text-[#14B8A6]'
                    }`}
                  >
                    {stats.weeklyGoalAlert.met ? 'Target reached' : 'Weekly momentum'}
                  </span>
                </div>
                <span className="font-mono text-xs text-slate-400 tabular-nums">
                  {formatMinutesCompact(stats.weeklyMinutes)} · {stats.weeklySessionCount}{' '}
                  {stats.weeklySessionCount === 1 ? 'session' : 'sessions'}
                </span>
              </div>
            )}

            {/* Explicit Merged 7-Day Hours & Target Copy */}
            <p className="mt-2 text-sm text-slate-300 tabular-nums">
              <span className="font-semibold text-white">{weeklyHoursFormatted} hrs</span>{' '}
              studied in last 7 days{' '}
              <span className="text-slate-400">(of {targetHoursFormatted} hrs weekly target)</span>
            </p>
          </div>

          {/* Animated Progress Bar (600ms cubic-bezier(0.22, 1, 0.36, 1)) */}
          <div className="mt-4">
            <div
              role="progressbar"
              aria-label="Weekly study goal progress"
              aria-valuenow={clampedBarPercent}
              aria-valuemin={0}
              aria-valuemax={100}
              className="h-2.5 w-full overflow-hidden rounded-full bg-[#0D0F14] ring-1 ring-inset ring-white/[0.07]"
            >
              <div
                className="h-full rounded-full transition-[width] duration-[600ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
                style={{
                  width: `${Math.min(100, clampedBarPercent)}%`,
                  maxWidth: '100%',
                  background: stats.weeklyGoalAlert.met
                    ? 'linear-gradient(90deg, #10B981, #14B8A6)'
                    : 'linear-gradient(90deg, #0EA5E9, #14B8A6)',
                }}
              />
            </div>
          </div>
        </div>

        {/* Right Card — Weakest Subject (Soft Amber #F59E0B) */}
        <div className="surface-card surface-card-lift relative flex flex-col justify-between overflow-hidden rounded-[18px] bg-[#191714] p-5 sm:p-6">
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-[2.5px] bg-[#F59E0B]"
          />

          <div>
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-medium text-slate-300">Weakest Subject</p>
              <span className="text-xs font-medium text-[#F59E0B]">Priority focus</span>
            </div>

            {stats.weakestSubject ? (
              <div className="mt-3">
                <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                  <span className="font-display text-2xl font-bold tracking-[-0.02em] text-white sm:text-3xl">
                    {stats.weakestSubject.subject}
                  </span>
                  <span className="text-slate-500" aria-hidden="true">
                    •
                  </span>
                  <span className="font-mono text-lg font-semibold text-[#F59E0B] tabular-nums">
                    {stats.weakestSubject.avgConfidence.toFixed(1)}/5
                  </span>
                </div>
                <p className="mt-1.5 text-sm text-slate-400">
                  Lowest average recorded confidence across your study sessions
                </p>
              </div>
            ) : (
              <div className="mt-3">
                <span className="font-display text-2xl font-semibold text-slate-300">
                  No data yet
                </span>
                <p className="mt-1.5 text-sm text-slate-500">
                  Log your first study session to surface subjects needing extra focus.
                </p>
              </div>
            )}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-white/[0.07] pt-3 text-xs text-slate-400">
            {stats.weakestSubject ? (
              <>
                <span className="font-mono text-slate-200 tabular-nums">
                  {formatMinutesCompact(stats.weakestSubject.totalMinutes)} logged
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {stats.weakestSubject.sessionCount}{' '}
                  {stats.weakestSubject.sessionCount === 1 ? 'entry' : 'entries'}
                </span>
                <span aria-hidden="true">·</span>
                <span>Target 4.0+/5 confidence</span>
              </>
            ) : (
              <span>Updates automatically as you log sessions</span>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
