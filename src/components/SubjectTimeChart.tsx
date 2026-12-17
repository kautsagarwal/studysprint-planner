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
 * High-contrast frosted archival tooltip:
 * Deep ink-charcoal subject title + warm stone-walnut duration readout.
 */
function CustomChartTooltip({ active, payload }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0]?.payload;
  const mins = Number(payload[0]?.value ?? item?.minutes ?? 0);
  if (!item || !Number.isFinite(mins)) return null;

  return (
    <div
      style={{
        background: 'rgba(255, 253, 249, 0.96)',
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
        border: '1px solid #DFD3C0',
        borderRadius: '12px',
        boxShadow: '0 14px 28px -10px rgba(62, 43, 24, 0.2), inset 0 1px 0 rgba(255, 255, 255, 0.9)',
      }}
      className="px-3.5 py-2.5 text-left"
    >
      <div className="flex items-center gap-2">
        <span
          aria-hidden="true"
          className="h-2.5 w-2.5 shrink-0 rounded-full"
          style={{ backgroundColor: item.color }}
        />
        <span className="text-[13px] font-semibold text-[#1F1B16]">{item.subject}</span>
      </div>
      <div className="mt-1 font-mono text-xs text-[#574E43] tabular-nums">
        {mins} min ({formatHoursNumber(mins / 60)} hrs)
      </div>
      <div className="mt-0.5 font-mono text-[11px] font-medium text-[#4A5940] tabular-nums">
        Avg confidence {item.avgConfidence.toFixed(1)}/5 · {item.sessions}{' '}
        {item.sessions === 1 ? 'session' : 'sessions'}
      </div>
    </div>
  );
}

/**
 * F5 — Zone 2: Study Time per Subject Chart Card (Analytics Zone)
 * - Surface: Soft sage-emerald watercolor tint (#F4FAF6) topped with 2.5px Sage/Teal accent bar
 * - Custom frosted ivory Tooltip + subtle warm cursor highlight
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
      className="surface-card surface-card-lift relative overflow-hidden rounded-[18px] !border-[#5E6F52]/28 bg-[#EDF1E8] p-5 sm:p-7"
    >
      {/* Zone 2 Accent Bar: 2.5px Botanical Olive / Forest Sage */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-[2.5px]"
        style={{ background: 'linear-gradient(90deg, #5E6F52, #15803D)' }}
      />

      <div className="flex flex-col gap-3.5 border-b border-[#D5DFCD] pb-4 sm:flex-row sm:items-center sm:justify-between sm:pb-5">
        <div>
          <h3 id="subject-chart-heading" className="text-base font-semibold text-[#1F1B16]">
            Study Time per Subject
          </h3>
          <p className="mt-1 text-xs text-[#574E43]">
            Total minutes and hours logged per subject ({chartScope === 'weekly' ? 'last 7 days' : 'all time'}).
          </p>
        </div>

        {/* Warm Glass Segmented Toggles */}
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
              className={`relative z-10 min-h-[32px] px-3 py-1 text-xs font-semibold whitespace-nowrap transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5E6F52] rounded-[9px] ${
                chartScope === 'all' ? 'text-[#1F1B16]' : 'text-[#574E43] hover:text-[#1F1B16]'
              }`}
            >
              All Time
            </button>
            <button
              type="button"
              onClick={() => setChartScope('weekly')}
              aria-pressed={chartScope === 'weekly'}
              className={`relative z-10 min-h-[32px] px-3 py-1 text-xs font-semibold whitespace-nowrap transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5E6F52] rounded-[9px] ${
                chartScope === 'weekly' ? 'text-[#1F1B16]' : 'text-[#574E43] hover:text-[#1F1B16]'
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
              className={`relative z-10 min-h-[32px] px-3 py-1 text-xs font-semibold whitespace-nowrap transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5E6F52] rounded-[9px] ${
                chartType === 'bar' ? 'text-[#1F1B16]' : 'text-[#574E43] hover:text-[#1F1B16]'
              }`}
            >
              Bar Chart
            </button>
            <button
              type="button"
              onClick={() => setChartType('donut')}
              aria-pressed={chartType === 'donut'}
              className={`relative z-10 min-h-[32px] px-3 py-1 text-xs font-semibold whitespace-nowrap transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5E6F52] rounded-[9px] ${
                chartType === 'donut' ? 'text-[#1F1B16]' : 'text-[#574E43] hover:text-[#1F1B16]'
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
          <div className="flex h-[220px] flex-col items-center justify-center rounded-[12px] border border-dashed border-[#C5D1B9] bg-[#FFFDF9]/80 px-6 text-center">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#5E6F52]/14 text-[#4A5940]">
              <BarChart3 className="h-5 w-5" aria-hidden="true" />
            </div>
            <p className="mt-3 text-sm font-semibold text-[#1F1B16]">
              {chartScope === 'weekly'
                ? 'No study sessions in the last 7 days'
                : 'No study data to chart yet'}
            </p>
            <p className="mt-1 max-w-xs text-xs text-[#574E43]">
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
                  stroke="rgba(140, 98, 57, 0.16)"
                  vertical={false}
                />
                <XAxis
                  dataKey="subject"
                  interval={0}
                  minTickGap={4}
                  tickFormatter={(value: string) =>
                    typeof value === 'string' && value.length > 9
                      ? `${value.slice(0, 8)}…`
                      : value
                  }
                  tick={{ fill: '#3A3229', fontSize: 11 }}
                  axisLine={{ stroke: 'rgba(140, 98, 57, 0.24)' }}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: '#574E43', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  unit="m"
                  width={44}
                />
                <Tooltip
                  content={<CustomChartTooltip />}
                  cursor={{ fill: 'rgba(140, 98, 57, 0.06)', radius: 8 }}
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
                    stroke="#EDF1E8"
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
                  className="flex items-center justify-between gap-3 border-b border-[#D5DFCD] pb-1.5 text-xs last:border-b-0 last:pb-0"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      aria-hidden="true"
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="truncate font-medium text-[#1F1B16]">{item.subject}</span>
                  </div>
                  <div className="shrink-0 text-right font-mono text-[#1F1B16] tabular-nums">
                    {formatMinutesCompact(item.minutes)}{' '}
                    <span className="text-[#574E43]">({item.avgConfidence.toFixed(1)}/5)</span>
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
