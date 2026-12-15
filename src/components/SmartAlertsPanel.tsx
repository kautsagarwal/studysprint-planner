import { AlertTriangle, CheckCircle2, Clock, Target } from 'lucide-react';
import { DashboardStats } from '../types/study';
import { formatDisplayDate } from '../utils/dateUtils';

interface SmartAlertsPanelProps {
  stats: DashboardStats;
  totalLogCount: number;
  onQuickReviseSubject: (subject: string) => void;
}

/**
 * F6 — Compact Side-by-Side Smart Alerts Strip (Dynamic & Date-Aware)
 * Harmonizes with the calibrated obsidian canvas:
 * - Sky/Teal (#0EA5E9 / #14B8A6) for weekly target pacing and up-to-date cadence
 * - Soft Amber (#F59E0B) for >= 3 day subject inactivity reminders
 * - Emerald (#10B981) for achieved weekly goals
 */
export function SmartAlertsPanel({
  stats,
  totalLogCount,
  onQuickReviseSubject,
}: SmartAlertsPanelProps) {
  const { inactivityAlerts, weeklyGoalAlert } = stats;

  return (
    <section
      aria-labelledby="smart-alerts-heading"
      className="surface-card surface-card-lift rounded-[18px] bg-[#141720]/95 p-5 sm:px-6 sm:py-5"
    >
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2 id="smart-alerts-heading" className="text-sm font-semibold text-slate-100">
            Smart Alerts
          </h2>
          <span className="text-slate-600" aria-hidden="true">
            ·
          </span>
          <span className="text-xs text-slate-400">Live pacing &amp; revision triggers</span>
        </div>
        <span
          className={`font-mono text-xs tabular-nums ${
            totalLogCount === 0
              ? 'text-slate-400'
              : inactivityAlerts.length > 0
                ? 'text-[#F59E0B]'
                : 'text-[#14B8A6]'
          }`}
        >
          {totalLogCount === 0
            ? 'No logs yet'
            : inactivityAlerts.length > 0
              ? `${inactivityAlerts.length} revision ${inactivityAlerts.length === 1 ? 'reminder' : 'reminders'}`
              : 'Up to date'}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {/* Alert 1: Weekly Target Gap (Sky #0EA5E9) / Completed Goal (Emerald #10B981) */}
        <div
          role="status"
          className={`flex items-center gap-3.5 rounded-[14px] border px-4 py-3.5 transition-colors ${
            weeklyGoalAlert.met
              ? 'border-[#10B981]/25 bg-[#10B981]/[0.07]'
              : 'border-[#0EA5E9]/25 bg-[#0EA5E9]/[0.07]'
          }`}
        >
          <div
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] ${
              weeklyGoalAlert.met
                ? 'bg-[#10B981]/15 text-[#10B981]'
                : 'bg-[#0EA5E9]/15 text-[#0EA5E9]'
            }`}
          >
            {weeklyGoalAlert.met ? (
              <CheckCircle2 className="h-4.5 w-4.5" aria-hidden="true" />
            ) : (
              <Target className="h-4.5 w-4.5" aria-hidden="true" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 text-[11px] font-medium">
              <span className={weeklyGoalAlert.met ? 'text-[#10B981]' : 'text-[#38BDF8]'}>
                {weeklyGoalAlert.met ? 'Weekly Goal Completed' : 'Weekly Target Gap'}
              </span>
              <span className="text-slate-600" aria-hidden="true">
                ·
              </span>
              <span className="font-mono text-slate-400 tabular-nums">Last 7 days</span>
            </div>
            <p className="mt-0.5 text-sm font-medium text-slate-100 leading-snug">
              {weeklyGoalAlert.message}
            </p>
          </div>
        </div>

        {/* Alert 2: Subject Inactivity Reminders (Soft Amber #F59E0B), No logs yet (neutral), or Teal Up to date */}
        {inactivityAlerts.length > 0 ? (
          <div className="flex flex-col gap-2">
            {inactivityAlerts.map((alert) => (
              <div
                key={alert.subject}
                role="alert"
                className="flex flex-col gap-3 rounded-[14px] border border-[#F59E0B]/25 bg-[#F59E0B]/[0.07] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex w-full min-w-0 flex-1 items-start gap-3 sm:items-center">
                  <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[#F59E0B]/15 text-[#F59E0B] sm:mt-0">
                    <AlertTriangle className="h-4.5 w-4.5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 text-[11px] font-medium">
                      <span className="text-[#F59E0B]">Subject Inactivity</span>
                      <span className="text-slate-600" aria-hidden="true">
                        ·
                      </span>
                      <span className="font-mono text-slate-400 tabular-nums">
                        Last {formatDisplayDate(alert.lastStudiedDate)}
                      </span>
                    </div>
                    <p className="mt-0.5 text-sm font-medium text-slate-100 leading-snug">
                      {alert.message}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onQuickReviseSubject(alert.subject)}
                  className="inline-flex min-h-[38px] w-full shrink-0 items-center justify-center rounded-full border border-[#F59E0B]/35 bg-[#F59E0B]/12 px-4 py-1.5 text-xs font-semibold text-amber-200 transition-all duration-150 hover:bg-[#F59E0B]/22 active:scale-95 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 sm:min-h-[34px] sm:w-auto sm:px-3.5 sm:py-1"
                >
                  Revise {alert.subject}
                </button>
              </div>
            ))}
          </div>
        ) : totalLogCount === 0 ? (
          <div className="flex items-center gap-3.5 rounded-[14px] border border-slate-500/25 bg-slate-500/[0.07] px-4 py-3.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-slate-500/15 text-slate-300">
              <Clock className="h-4.5 w-4.5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[11px] font-medium">
                <span className="text-slate-300">No logs yet</span>
                <span className="text-slate-600" aria-hidden="true">
                  ·
                </span>
                <span className="text-slate-400">Subject cadence</span>
              </div>
              <p className="mt-0.5 text-sm font-medium text-slate-200 leading-snug">
                Log your first session below to activate date-aware revision reminders.
              </p>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-3.5 rounded-[14px] border border-[#14B8A6]/25 bg-[#14B8A6]/[0.07] px-4 py-3.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[#14B8A6]/15 text-[#14B8A6]">
              <Clock className="h-4.5 w-4.5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[11px] font-medium">
                <span className="text-[#2DD4BF]">Up to date</span>
                <span className="text-slate-600" aria-hidden="true">
                  ·
                </span>
                <span className="text-slate-400">Subject cadence</span>
              </div>
              <p className="mt-0.5 text-sm font-medium text-slate-100 leading-snug">
                Every tracked subject has been revised within the last 2 days.
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
