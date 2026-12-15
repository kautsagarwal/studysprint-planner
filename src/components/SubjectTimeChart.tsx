import { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3 } from 'lucide-react';
import { DashboardStats, getSubjectColor } from '../types/study';
import { formatHoursNumber, formatMinutesCompact } from '../utils/dateUtils';

interface SubjectTimeChartProps {
  stats: DashboardStats;
}

interface ChartDatum {
  subject: string;
  minutes: number;
  hours: number;
  sessions: number;
  avgConfidence: number;
  color: string;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    value?: number;
    payload?: ChartDatum;
  }>;
}

/**
 * High-contrast frosted glass Recharts tooltip:
 * Crisp white (#F8FAFC) subject title + bright cyan/slate (#CBD5E1) duration readout.
 */
function CustomChartTooltip({ active, payload }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0]?.payload;
  const mins = Number(payload[0]?.value ?? item?.minutes ?? 0);
  if (!item || !Number.isFinite(mins)) return null;

  return (
    <div
      style={{
        background: 'rgba(15, 23, 42, 0.92)',
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
        border: '1px solid rgba(255, 255, 255, 0.12)',
        borderRadius: '12px',
        boxShadow: '0 14px 28px -10px rgba(0, 0, 0, 0.72), inset 0 1px 0 rgba(255, 255, 255, 0.1)',
      }}
      className="px-3.5 py-2.5 text-left"
    >
      <div className="flex items-center gap-2">
        <span
          aria-hidden="true"
          className="h-2.5 w-2.5 shrink-0 rounded-full"
          style={{ backgroundColor: item.color }}
        />
        <span className="text-[13px] font-semibold text-[#F8FAFC]">{item.subject}</span>
      </div>
      <div className="mt-1 font-mono text-xs text-[#CBD5E1] tabular-nums">
        {mins} min ({formatHoursNumber(mins / 60)} hrs)
      </div>
      <div className="mt-0.5 font-mono text-[11px] text-cyan-300/90 tabular-nums">
        Avg confidence {item.avgConfidence.toFixed(1)}/5 · {item.sessions}{' '}
        {item.sessions === 1 ? 'session' : 'sessions'}
      </div>
    </div>
  );
}

/**
 * F5 — Zone 2: Study Time per Subject Chart Card (Analytics Zone)
 * - Surface: Deep cool slate-teal (#101C21) topped with 2.5px Teal/Emerald accent bar (#14B8A6)
 * - Custom frosted glass Tooltip + subtle cursor highlight (no harsh white outline box)
 * - Distinct calibrated subject color map shared across Bar Chart, Donut Chart & History Ledger
 */
export function SubjectTimeChart({ stats }: SubjectTimeChartProps) {
  const [chartScope, setChartScope] = useState<'all' | 'weekly'>('all');
  const [chartType, setChartType] = useState<'bar' | 'donut'>('bar');

  const chartSource =
    chartScope === 'weekly' ? stats.subjectBreakdownWeekly : stats.subjectBreakdownAll;

  const chartData: ChartDatum[] = chartSource
    .filter((item) => Number.isFinite(item.totalMinutes) && item.totalMinutes > 0)
    .map((item) => ({
      subject: item.subject,
      minutes: item.totalMinutes,
      hours: Number((item.totalMinutes / 60).toFixed(2)),
      sessions: item.sessionCount,
      avgConfidence: Number.isFinite(item.avgConfidence) ? item.avgConfidence : 0,
      color: getSubjectColor(item.subject),
    }));

  const morphKey = `${chartScope}-${chartType}`;

  return (
    <section
      aria-labelledby="subject-chart-heading"
      className="surface-card surface-card-lift relative overflow-hidden rounded-[18px] bg-[#101C21] p-5 sm:p-6"
    >
      {/* Zone 2 Accent Bar: 2.5px Teal / Emerald */}
      <div aria-hidden="true" className="absolute inset-x-0 top-0 h-[2.5px] bg-[#14B8A6]" />

      <div className="flex flex-col gap-3 border-b border-white/[0.07] pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h3 id="subject-chart-heading" className="text-base font-semibold text-white">
              Study Time per Subject
            </h3>
            <span className="text-[11px] font-medium text-[#2DD4BF]">Analytics</span>
          </div>
          <p className="mt-0.5 text-xs text-slate-400">
            Total minutes and hours logged per subject ({chartScope === 'weekly' ? 'last 7 days' : 'all time'}).
          </p>
        </div>

        {/* Liquid Glass Segmented Toggles */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Scope Toggle: All Time / Last 7 Days */}
          <div
            role="group"
            aria-label="Chart time range"
            className="glass-segmented relative inline-grid grid-cols-2 rounded-[12px] p-1"
          >
            <span
              aria-hidden="true"
              className="glass-pill-indicator pointer-events-none absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-[9px]"
              style={{
                transform: chartScope === 'all' ? 'translateX(0%)' : 'translateX(100%)',
              }}
            />
            <button
              type="button"
              onClick={() => setChartScope('all')}
              aria-pressed={chartScope === 'all'}
              className={`relative z-10 min-h-[32px] px-3 py-1 text-xs font-medium whitespace-nowrap transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400 rounded-[9px] ${
                chartScope === 'all' ? 'text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              All Time
            </button>
            <button
              type="button"
              onClick={() => setChartScope('weekly')}
              aria-pressed={chartScope === 'weekly'}
              className={`relative z-10 min-h-[32px] px-3 py-1 text-xs font-medium whitespace-nowrap transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400 rounded-[9px] ${
                chartScope === 'weekly' ? 'text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Last 7 Days
            </button>
          </div>

          {/* Chart Type Toggle: Bar Chart / Donut Chart */}
          <div
            role="group"
            aria-label="Chart visualization type"
            className="glass-segmented relative inline-grid grid-cols-2 rounded-[12px] p-1"
          >
            <span
              aria-hidden="true"
              className="glass-pill-indicator pointer-events-none absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-[9px]"
              style={{
                transform: chartType === 'bar' ? 'translateX(0%)' : 'translateX(100%)',
              }}
            />
            <button
              type="button"
              onClick={() => setChartType('bar')}
              aria-pressed={chartType === 'bar'}
              className={`relative z-10 min-h-[32px] px-3 py-1 text-xs font-medium whitespace-nowrap transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400 rounded-[9px] ${
                chartType === 'bar' ? 'text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Bar Chart
            </button>
            <button
              type="button"
              onClick={() => setChartType('donut')}
              aria-pressed={chartType === 'donut'}
              className={`relative z-10 min-h-[32px] px-3 py-1 text-xs font-medium whitespace-nowrap transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400 rounded-[9px] ${
                chartType === 'donut' ? 'text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Donut Chart
            </button>
          </div>
        </div>
      </div>

      {/* Compact 220px Chart Viewport with Smooth Cross-Fade/Morph */}
      <div
        key={morphKey}
        className="animate-chart-morph mt-4 [&_svg]:outline-none [&_.recharts-wrapper]:outline-none"
      >
        {chartData.length === 0 ? (
          <div className="flex h-[220px] flex-col items-center justify-center rounded-[12px] border border-dashed border-white/[0.08] bg-[#0D1519]/60 px-6 text-center">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#14B8A6]/12 text-[#14B8A6]">
              <BarChart3 className="h-5 w-5" aria-hidden="true" />
            </div>
            <p className="mt-3 text-sm font-semibold text-slate-200">
              {chartScope === 'weekly'
                ? 'No study sessions in the last 7 days'
                : 'No study data to chart yet'}
            </p>
            <p className="mt-1 max-w-xs text-xs text-slate-400">
              Log your first study session in the Action panel to see time per subject populate automatically.
            </p>
          </div>
        ) : chartType === 'bar' ? (
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                margin={{ top: 10, right: 12, left: 0, bottom: 4 }}
                barCategoryGap="26%"
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="rgba(255, 255, 255, 0.07)"
                  vertical={false}
                />
                <XAxis
                  dataKey="subject"
                  tick={{ fill: '#cbd5e1', fontSize: 12 }}
                  axisLine={{ stroke: 'rgba(255, 255, 255, 0.1)' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#94a3b8', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  unit="m"
                  width={44}
                />
                <Tooltip
                  content={<CustomChartTooltip />}
                  cursor={{ fill: 'rgba(255, 255, 255, 0.04)', radius: 8 }}
                />
                <Bar dataKey="minutes" radius={[7, 7, 0, 0]} maxBarSize={52} activeBar={false}>
                  {chartData.map((entry) => (
                    <Cell key={entry.subject} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="grid min-h-[220px] grid-cols-1 items-center gap-4 sm:grid-cols-12">
            <div className="h-[220px] w-full sm:col-span-6">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={chartData}
                    dataKey="minutes"
                    nameKey="subject"
                    cx="50%"
                    cy="50%"
                    innerRadius={54}
                    outerRadius={86}
                    paddingAngle={3}
                    stroke="#101C21"
                    strokeWidth={2}
                  >
                    {chartData.map((entry) => (
                      <Cell key={entry.subject} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomChartTooltip />} />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="space-y-2 sm:col-span-6">
              {chartData.map((item) => (
                <div
                  key={item.subject}
                  className="flex items-center justify-between gap-3 border-b border-white/[0.06] pb-1.5 text-xs last:border-b-0 last:pb-0"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      aria-hidden="true"
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="truncate font-medium text-slate-200">{item.subject}</span>
                  </div>
                  <div className="shrink-0 text-right font-mono text-slate-300 tabular-nums">
                    {formatMinutesCompact(item.minutes)}{' '}
                    <span className="text-slate-500">({item.avgConfidence.toFixed(1)}/5)</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
