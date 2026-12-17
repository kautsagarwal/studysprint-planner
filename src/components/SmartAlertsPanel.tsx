import { AlertTriangle, BellRing, CheckCircle2, Clock, Target, Timer } from 'lucide-react';
import { DashboardStats } from '../types/study';
import { formatDisplayDate } from '../utils/dateUtils';

interface SmartAlertsPanelProps {
  stats: DashboardStats;
  totalLogCount: number;
  onQuickReviseSubject: (subject: string) => void;
  onStartFocusForSubject?: (subject: string) => void;
}

/**
 * F6 — Prominent Smart Alerts Callout Band (Dynamic & Date-Aware)
 * Designed as an unmistakable high-contrast callout within the warm papyrus & walnut palette:
 * - Warm Amber & Terracotta outer frame wash when action/revision is needed
 * - Deep Sage & Forest Emerald outer wash when weekly targets and cadence are locked in
 * - Crisp #FFFDF9 inner cards with bold 4px left accent bars and solid icon badges
 */
export function SmartAlertsPanel({
  stats,
  totalLogCount,
  onQuickReviseSubject,
  onStartFocusForSubject,
}: SmartAlertsPanelProps) {
  const { inactivityAlerts, weeklyGoalAlert } = stats;
  const hasInactivity = inactivityAlerts.length > 0;
  const needsAttention = hasInactivity || (totalLogCount > 0 && !weeklyGoalAlert.met);
  const allLockedIn = totalLogCount > 0 && !hasInactivity && weeklyGoalAlert.met;

  return (
    <section
      aria-labelledby="smart-alerts-heading"
      className={`surface-card-lift relative overflow-hidden rounded-[20px] border-[1.5px] p-5 transition-all sm:p-7 ${
        hasInactivity
          ? 'border-[#D97706]/55 bg-gradient-to-br from-[#FDF3DF] via-[#FFF9EE] to-[#FBECE5] shadow-[0_14px_32px_-14px_rgba(180,83,9,0.24)]'
          : needsAttention
            ? 'border-[#B85D3B]/45 bg-gradient-to-br from-[#FBEFE8] via-[#FFF9F4] to-[#FDF4E6] shadow-[0_14px_32px_-14px_rgba(184,93,59,0.2)]'
            : allLockedIn
              ? 'border-[#15803D]/40 bg-gradient-to-br from-[#EAF5EC] via-[#F7FBF6] to-[#EDF1E8] shadow-[0_14px_30px_-14px_rgba(21,128,61,0.18)]'
              : 'border-[#8C6239]/35 bg-gradient-to-br from-[#F6EFE2] via-[#FAF6EE] to-[#F3EADF] shadow-[0_10px_24px_-12px_rgba(110,75,46,0.16)]'
      }`}
    >
      {/* Bold 4px Semantic Top Accent Bar */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-1"
        style={{
          background: hasInactivity
            ? 'linear-gradient(90deg, #D97706, #B85D3B, #D97706)'
            : needsAttention
              ? 'linear-gradient(90deg, #B85D3B, #D97706)'
              : allLockedIn
                ? 'linear-gradient(90deg, #15803D, #5E6F52)'
                : 'linear-gradient(90deg, #8C6239, #B85D3B)',
        }}
      />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 sm:mb-5">
        <div className="flex items-center gap-3">
          <div
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px] text-white shadow-sm ${
              hasInactivity
                ? 'bg-gradient-to-br from-[#D97706] to-[#B45309]'
                : needsAttention
                  ? 'bg-gradient-to-br from-[#B85D3B] to-[#9A4829]'
                  : allLockedIn
                    ? 'bg-gradient-to-br from-[#15803D] to-[#4A5940]'
                    : 'bg-gradient-to-br from-[#8C6239] to-[#6E4B2E]'
            }`}
          >
            <BellRing className="h-4.5 w-4.5" aria-hidden="true" />
          </div>
          <div>
            <h2
              id="smart-alerts-heading"
              className="font-display text-base font-bold tracking-[-0.015em] text-[#1F1B16] sm:text-[17px]"
            >
              Smart Alerts
            </h2>
            <p className="text-xs font-medium text-[#574E43]">
              Live pacing &amp; date-aware revision triggers
            </p>
          </div>
        </div>

        <span
          className={`inline-flex items-center rounded-full border px-3 py-1 font-mono text-xs font-bold tabular-nums shadow-2xs ${
            totalLogCount === 0
              ? 'border-[#DFD3C0] bg-[#FFFDF9] text-[#574E43]'
              : hasInactivity
                ? 'border-[#D97706]/45 bg-[#FEF0CE] text-[#92400E]'
                : needsAttention
                  ? 'border-[#B85D3B]/40 bg-[#FCE6DC] text-[#9A4829]'
                  : 'border-[#15803D]/35 bg-[#DCF2E2] text-[#166534]'
          }`}
        >
          {totalLogCount === 0
            ? 'Awaiting first log'
            : hasInactivity
              ? `${inactivityAlerts.length} revision ${inactivityAlerts.length === 1 ? 'alert' : 'alerts'}`
              : needsAttention
                ? 'Target gap active'
                : 'All locked in'}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3.5 sm:gap-4 lg:grid-cols-2">
        {/* Alert 1: Weekly Target Gap (Warm Terracotta) / Completed Goal (Forest Emerald) */}
        <div
          role="status"
          className={`relative flex items-center gap-3.5 overflow-hidden rounded-[14px] border bg-[#FFFDF9] py-4 pr-4 pl-5 shadow-[0_4px_14px_-6px_rgba(87,78,67,0.14)] transition-colors duration-200 sm:pr-5 sm:pl-5 ${
            weeklyGoalAlert.met ? 'border-[#15803D]/35' : 'border-[#B85D3B]/40'
          }`}
        >
          <div
            aria-hidden="true"
            className={`absolute inset-y-0 left-0 w-1 ${
              weeklyGoalAlert.met ? 'bg-[#15803D]' : 'bg-[#B85D3B]'
            }`}
          />
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[11px] text-white shadow-xs ${
              weeklyGoalAlert.met ? 'bg-[#15803D]' : 'bg-[#B85D3B]'
            }`}
          >
            {weeklyGoalAlert.met ? (
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Target className="h-5 w-5" aria-hidden="true" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wide">
              <span className={weeklyGoalAlert.met ? 'text-[#166534]' : 'text-[#9A4829]'}>
                {weeklyGoalAlert.met ? 'Target Hit · Locked In' : 'Weekly Target Gap'}
              </span>
              <span className="text-[#C8B69B]" aria-hidden="true">
                ·
              </span>
              <span className="font-mono font-semibold normal-case tracking-normal text-[#574E43] tabular-nums">
                Last 7 days
              </span>
            </div>
            <p className="mt-1 text-[14px] font-semibold text-[#1F1B16] leading-snug">
              {weeklyGoalAlert.message}
            </p>
          </div>
        </div>

        {/* Alert 2: Subject Inactivity Reminders (Rich Amber / Terracotta Callout) */}
        {hasInactivity ? (
          <div className="flex flex-col gap-2.5">
            {inactivityAlerts.map((alert) => (
              <div
                key={alert.subject}
                role="alert"
                className="relative flex flex-col gap-3 overflow-hidden rounded-[14px] border border-[#D97706]/45 bg-[#FFFDF9] py-4 pr-4 pl-5 shadow-[0_4px_14px_-6px_rgba(180,83,9,0.18)] transition-colors duration-200 sm:flex-row sm:items-center sm:justify-between sm:pr-5 sm:pl-5"
              >
                <div
                  aria-hidden="true"
                  className="absolute inset-y-0 left-0 w-1 bg-gradient-to-b from-[#D97706] to-[#B85D3B]"
                />
                <div className="flex w-full min-w-0 flex-1 items-start gap-3 sm:items-center">
                  <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-[11px] bg-[#D97706] text-white shadow-xs sm:mt-0">
                    <AlertTriangle className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 text-[11px] font-bold uppercase tracking-wide">
                      <span className="text-[#B45309]">Subject Inactivity</span>
                      <span className="text-[#C8B69B]" aria-hidden="true">
                        ·
                      </span>
                      <span className="font-mono font-semibold normal-case tracking-normal text-[#574E43] tabular-nums">
                        Last {formatDisplayDate(alert.lastStudiedDate)}
                      </span>
                    </div>
                    <p className="mt-1 text-[14px] font-semibold text-[#1F1B16] leading-snug">
                      {alert.message}
                    </p>
                  </div>
                </div>
                <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:shrink-0 sm:items-center">
                  <button
                    type="button"
                    onClick={() => onQuickReviseSubject(alert.subject)}
                    className="press-spring inline-flex min-h-[38px] items-center justify-center rounded-full border border-[#D97706]/45 bg-[#FEF7E6] px-3 py-1.5 text-xs font-semibold text-[#92400E] shadow-2xs transition-all duration-150 hover:bg-[#FDE8BD] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D97706] sm:min-h-[36px] sm:px-3.5"
                  >
                    <span className="truncate">Revise {alert.subject}</span>
                  </button>
                  {onStartFocusForSubject && (
                    <button
                      type="button"
                      onClick={() => onStartFocusForSubject(alert.subject)}
                      className="press-spring inline-flex min-h-[38px] items-center justify-center gap-1 rounded-full bg-[#5E6F52] px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition-all duration-150 hover:bg-[#4A5940] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5E6F52] sm:min-h-[36px] sm:px-3.5"
                    >
                      <Timer className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>25m Focus</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : totalLogCount === 0 ? (
          <div className="relative flex items-center gap-3.5 overflow-hidden rounded-[14px] border border-[#DFD3C0] bg-[#FFFDF9] py-4 pr-4 pl-5 shadow-[0_4px_14px_-6px_rgba(87,78,67,0.1)] sm:pr-5 sm:pl-5">
            <div aria-hidden="true" className="absolute inset-y-0 left-0 w-1 bg-[#8C6239]" />
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[11px] bg-[#8C6239] text-white shadow-xs">
              <Clock className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wide">
                <span className="text-[#6E4B2E]">No logs yet</span>
                <span className="text-[#C8B69B]" aria-hidden="true">
                  ·
                </span>
                <span className="font-semibold normal-case tracking-normal text-[#574E43]">
                  Subject cadence
                </span>
              </div>
              <p className="mt-1 text-[14px] font-semibold text-[#1F1B16] leading-snug">
                Log your first session above to activate date-aware revision reminders.
              </p>
            </div>
          </div>
        ) : (
          <div className="relative flex items-center gap-3.5 overflow-hidden rounded-[14px] border border-[#5E6F52]/35 bg-[#FFFDF9] py-4 pr-4 pl-5 shadow-[0_4px_14px_-6px_rgba(94,111,82,0.14)] sm:pr-5 sm:pl-5">
            <div aria-hidden="true" className="absolute inset-y-0 left-0 w-1 bg-[#5E6F52]" />
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[11px] bg-[#5E6F52] text-white shadow-xs">
              <Clock className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wide">
                <span className="text-[#4A5940]">Locked in</span>
                <span className="text-[#C8B69B]" aria-hidden="true">
                  ·
                </span>
                <span className="font-semibold normal-case tracking-normal text-[#574E43]">
                  Subject cadence
                </span>
              </div>
              <p className="mt-1 text-[14px] font-semibold text-[#1F1B16] leading-snug">
                Locked in and right on pace — every tracked subject revised within the last 2 days.
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
