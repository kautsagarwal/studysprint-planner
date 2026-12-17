import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  BellRing,
  CheckCircle2,
  ClipboardCheck,
  Filter,
  SlidersHorizontal,
} from 'lucide-react';
import { ConstellationCanvas } from './ConstellationCanvas';

interface IntroViewProps {
  onLaunchDashboard: () => void;
}

interface ReadinessStage {
  step: number;
  label: string;
  shortLabel: string;
  headline: string;
  detail: string;
  readinessPercent: number;
  confidenceLabel: string;
  weeklyHoursLabel: string;
  accentColor: string;
  alertPreview: string;
}

const READINESS_STAGES: ReadinessStage[] = [
  {
    step: 1,
    label: 'Honest Logging',
    shortLabel: 'Log Honestly',
    headline: 'Rate what you actually understood—not just hours spent.',
    detail:
      'Logging a 45-minute Science session with a candid 2/5 confidence rating gives Eduscorium real signal instead of vanity time totals.',
    readinessPercent: 28,
    confidenceLabel: 'Science · 2.0 / 5',
    weeklyHoursLabel: '2.5 / 10 hrs',
    accentColor: '#B85D3B',
    alertPreview: 'Entry logged: Science (45m · 2/5 Low Confidence)',
  },
  {
    step: 2,
    label: 'Spot Weaknesses',
    shortLabel: 'Spot Gaps',
    headline: 'Weakest subjects and 3+ day inactivity surface automatically.',
    detail:
      'Instead of guessing what to revise next, your dashboard immediately highlights your lowest-confidence subject and flags neglected topics.',
    readinessPercent: 52,
    confidenceLabel: 'Weakest · Science (2.0/5)',
    weeklyHoursLabel: '5.4 / 10 hrs',
    accentColor: '#D97706',
    alertPreview: 'Smart Alert: Slipping a bit on Science (4 days) — time to lock in.',
  },
  {
    step: 3,
    label: 'Targeted Revision',
    shortLabel: 'Revise Smart',
    headline: 'Channel study minutes directly into high-leverage topics.',
    detail:
      'Focused revision clears inactivity warnings instantly, balances your per-subject time chart, and pushes your rolling 7-day goal bar forward.',
    readinessPercent: 78,
    confidenceLabel: 'Science · 3.8 / 5 (+1.8)',
    weeklyHoursLabel: '8.2 / 10 hrs',
    accentColor: '#5E6F52',
    alertPreview: 'Locked in · 1.8 hours short of weekly target',
  },
  {
    step: 4,
    label: 'Exam Readiness',
    shortLabel: 'Exam Ready',
    headline: 'Consistent weekly pacing turns confidence into exam-day calm.',
    detail:
      'Every tracked subject stays fresh, your weekly goal hits 100%, and your confidence ledger shows verified mastery across the syllabus.',
    readinessPercent: 96,
    confidenceLabel: 'All Subjects · 4.6 / 5',
    weeklyHoursLabel: '10.5 / 10 hrs',
    accentColor: '#15803D',
    alertPreview: 'Locked in — weekly target of 10 hours hit!',
  },
];

const HOW_IT_WORKS_CARDS = [
  {
    index: '01',
    title: 'Validated Session Logging',
    description:
      'Capture Date, Subject (common or custom), Minutes Studied, and 1–5 Confidence with strict validation guarding against blank fields, negative minutes, and future dates.',
    icon: ClipboardCheck,
    accent: '#B85D3B',
  },
  {
    index: '02',
    title: 'Persistent Newest-First Ledger',
    description:
      'Every study log persists locally in your browser via localStorage with zero accounts required—staying cleanly sorted newest-first across browser refreshes.',
    icon: CheckCircle2,
    accent: '#D97706',
  },
  {
    index: '03',
    title: 'Instant Edit & Safe Delete',
    description:
      'Refine any session field or remove outdated records with inline confirmation. Weekly totals, weakest subject detection, charts, and alerts update immediately.',
    icon: SlidersHorizontal,
    accent: '#8C6239',
  },
  {
    index: '04',
    title: 'Real-Time Search & Filtering',
    description:
      'Filter your archive instantly by keyword, subject category, or custom start/end date range with a single-click reset.',
    icon: Filter,
    accent: '#9A4829',
  },
  {
    index: '05',
    title: 'Weekly Goals & Subject Analytics',
    description:
      'Measure hours across a rolling 7-day window (today plus 6 prior days), identify your lowest-confidence subject automatically, and toggle between Bar and Donut charts.',
    icon: BarChart3,
    accent: '#5E6F52',
  },
  {
    index: '06',
    title: 'Date-Aware Smart Alerts',
    description:
      'Receive automatic revision reminders whenever any subject goes unstudied for 3+ days, alongside real-time weekly target shortfall or completion feedback.',
    icon: BellRing,
    accent: '#15803D',
  },
];

/**
 * Intro View (Default First-Visit Landing Screen)
 * Features:
 * - Interactive HTML5 Canvas constellation particle background
 * - Interactive "Honest Logging -> Exam Readiness" progression preview
 * - Scroll-reveal feature cards explaining Eduscorium's 6 core workflows
 * - Smooth "Letsss Gooo!" CTA transitioning directly to Dashboard
 */
export function IntroView({ onLaunchDashboard }: IntroViewProps) {
  const [activeStageIdx, setActiveStageIdx] = useState<number>(0);
  const [visibleCards, setVisibleCards] = useState<Record<string, boolean>>({});
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);

  const currentStage = READINESS_STAGES[activeStageIdx];

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion || typeof IntersectionObserver === 'undefined') {
      const allVisible: Record<string, boolean> = {};
      HOW_IT_WORKS_CARDS.forEach((c) => {
        allVisible[c.index] = true;
      });
      setVisibleCards(allVisible);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const key = entry.target.getAttribute('data-card-index');
            if (key) {
              setVisibleCards((prev) => ({ ...prev, [key]: true }));
            }
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -24px 0px' }
    );

    cardRefs.current.forEach((el) => {
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  return (
    <div className="space-y-10">
      {/* Hero Banner with Subtle Interactive Warm-Ink Constellation Canvas */}
      <section
        className="animate-fade-rise surface-card relative overflow-hidden rounded-[20px] bg-[#FCF7EC] px-6 py-14 sm:px-12 sm:py-20"
        style={{ animationDelay: '0ms' }}
      >
        <ConstellationCanvas particleCount={44} interactive />

        <div className="relative z-10 mx-auto max-w-3xl text-center">
          <p className="text-xs font-semibold tracking-wide text-[#5E6F52]">
            Eduscorium · Smart Study Planner · Private Browser Persistence
          </p>
          <h1 className="mt-3.5 font-display text-3xl font-bold tracking-[-0.025em] text-[#1F1B16] sm:text-5xl sm:leading-[1.08]">
            Turn honest daily study logs into calm, measurable exam readiness.
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-[15px] text-[#574E43] leading-relaxed sm:text-base">
            Track real study minutes and 1–5 confidence ratings, watch rolling 7-day goal progress update live, and get date-aware revision reminders—with zero sign-up or cloud friction.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onLaunchDashboard}
              style={{ background: 'linear-gradient(135deg, #8C6239, #B85D3B)' }}
              className="press-spring group inline-flex min-h-[48px] items-center gap-2 rounded-full px-7 py-3 text-sm font-semibold text-[#FFFDF9] shadow-[0_8px_22px_rgba(140,98,57,0.24)] transition-all duration-200 hover:-translate-y-0.5 hover:brightness-110 hover:shadow-[0_12px_28px_rgba(140,98,57,0.3)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C6239] sm:text-base"
            >
              <span>Letsss Gooo!</span>
              <ArrowRight
                className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </button>
          </div>
        </div>
      </section>

      {/* Interactive "Honest Logging -> Exam Readiness" Progression Preview */}
      <section
        aria-labelledby="readiness-preview-heading"
        className="animate-fade-rise surface-card relative overflow-hidden rounded-[20px] bg-[#FFFDF9] p-5 sm:p-7"
        style={{ animationDelay: '70ms' }}
      >
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-[2.5px] transition-colors duration-300"
          style={{
            background: `linear-gradient(90deg, #8C6239, ${currentStage.accentColor})`,
          }}
        />

        <div className="flex flex-col gap-3 border-b border-[#E6DAC7] pb-5 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-xs font-semibold text-[#8C6239]">Interactive Preview</p>
            <h2
              id="readiness-preview-heading"
              className="mt-1 font-display text-xl font-bold tracking-[-0.02em] text-[#1F1B16] sm:text-2xl"
            >
              Honest Logging → Exam Readiness
            </h2>
          </div>
          <p className="max-w-md text-xs text-[#574E43] leading-relaxed">
            Step through the four stages below to preview how candid confidence ratings transform into weekly mastery.
          </p>
        </div>

        {/* Interactive Stage Selector Bar */}
        <div
          role="tablist"
          aria-label="Honest Logging to Exam Readiness stages"
          className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4"
        >
          {READINESS_STAGES.map((stage, idx) => {
            const isActive = idx === activeStageIdx;
            const isPast = idx < activeStageIdx;
            return (
              <button
                key={stage.step}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveStageIdx(idx)}
                className={`press-spring flex min-h-[48px] flex-col items-start justify-center rounded-[12px] border px-3.5 py-2.5 text-left transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C6239] ${
                  isActive
                    ? 'border-[#8C6239]/45 bg-[#F5EFE4] text-[#1F1B16] shadow-sm'
                    : isPast
                      ? 'border-[#DFD3C0] bg-[#FAF6EE] text-[#574E43] hover:border-[#C8B69B]'
                      : 'border-[#E6DAC7] bg-[#FFFDF9] text-[#73685B] hover:border-[#C8B69B] hover:text-[#1F1B16]'
                }`}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span
                    className="font-mono text-[11px] font-semibold tabular-nums"
                    style={{ color: isActive || isPast ? stage.accentColor : '#73685B' }}
                  >
                    0{stage.step}
                  </span>
                  <span className="font-mono text-[11px] text-[#73685B] tabular-nums">
                    {stage.readinessPercent}%
                  </span>
                </div>
                <span className="mt-1 text-xs font-semibold sm:text-[13px]">
                  <span className="hidden sm:inline">{stage.label}</span>
                  <span className="sm:hidden">{stage.shortLabel}</span>
                </span>
              </button>
            );
          })}
        </div>

        {/* Live Stage Detail & Animated Readiness Meter */}
        <div
          key={currentStage.step}
          className="animate-chart-morph mt-5 grid grid-cols-1 gap-5 rounded-[14px] border border-[#E6DAC7] bg-[#F8F3E9] p-5 lg:grid-cols-12 lg:items-center"
        >
          <div className="lg:col-span-7">
            <h3 className="font-display text-base font-semibold text-[#1F1B16] sm:text-lg">
              {currentStage.headline}
            </h3>
            <p className="mt-1.5 text-sm text-[#574E43] leading-relaxed">{currentStage.detail}</p>
            <div className="mt-4 rounded-[10px] border border-[#DFD3C0] bg-[#FFFDF9] px-3.5 py-2.5 text-xs text-[#1F1B16]">
              <span
                className="mr-2 inline-block h-2 w-2 rounded-full align-middle"
                style={{ backgroundColor: currentStage.accentColor }}
                aria-hidden="true"
              />
              <span className="align-middle">{currentStage.alertPreview}</span>
            </div>
          </div>

          <div className="space-y-3.5 border-t border-[#DFD3C0] pt-4 lg:col-span-5 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-6">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs font-medium text-[#574E43]">Exam Readiness Index</span>
              <span
                className="font-display text-2xl font-bold tabular-nums"
                style={{ color: currentStage.accentColor }}
              >
                {currentStage.readinessPercent}%
              </span>
            </div>

            <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#E8DEC9] ring-1 ring-inset ring-[#D8CBB4]">
              <div
                className="h-full rounded-full transition-[width] duration-[550ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
                style={{
                  width: `${currentStage.readinessPercent}%`,
                  background: `linear-gradient(90deg, #8C6239, ${currentStage.accentColor})`,
                }}
              />
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div className="rounded-[10px] border border-[#DFD3C0] bg-[#FFFDF9] px-3 py-2">
                <p className="text-[11px] text-[#73685B]">Confidence Signal</p>
                <p className="mt-0.5 font-mono text-xs font-semibold text-[#1F1B16] tabular-nums">
                  {currentStage.confidenceLabel}
                </p>
              </div>
              <div className="rounded-[10px] border border-[#DFD3C0] bg-[#FFFDF9] px-3 py-2">
                <p className="text-[11px] text-[#73685B]">7-Day Pace</p>
                <p className="mt-0.5 font-mono text-xs font-semibold text-[#1F1B16] tabular-nums">
                  {currentStage.weeklyHoursLabel}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Scroll-Reveal How Eduscorium Works Grid */}
      <section
        aria-labelledby="how-it-works-heading"
        className="animate-fade-rise"
        style={{ animationDelay: '120ms' }}
      >
        <div className="max-w-2xl">
          <h2
            id="how-it-works-heading"
            className="font-display text-2xl font-bold tracking-[-0.02em] text-[#1F1B16]"
          >
            How Eduscorium Works
          </h2>
          <p className="mt-2 text-sm text-[#574E43] leading-relaxed">
            Six focused workflows engineered for instant clarity—no clutter, no logins, no lost progress.
          </p>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {HOW_IT_WORKS_CARDS.map((card, idx) => {
            const Icon = card.icon;
            const isRevealed = visibleCards[card.index];
            return (
              <div
                key={card.index}
                ref={(el) => {
                  cardRefs.current[idx] = el;
                }}
                data-card-index={card.index}
                style={{ transitionDelay: `${(idx % 3) * 55}ms` }}
                className={`surface-card surface-card-lift rounded-[18px] bg-[#FFFDF9] p-6 transition-[opacity,transform] duration-500 ease-out ${
                  isRevealed ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className="font-mono text-xs font-semibold"
                    style={{ color: card.accent }}
                  >
                    {card.index}.
                  </span>
                  <div
                    className="flex h-9 w-9 items-center justify-center rounded-[10px]"
                    style={{
                      backgroundColor: `${card.accent}1A`,
                      color: card.accent,
                    }}
                  >
                    <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                  </div>
                </div>
                <h3 className="mt-4 font-display text-base font-semibold text-[#1F1B16]">
                  {card.title}
                </h3>
                <p className="mt-2 text-sm text-[#574E43] leading-relaxed">{card.description}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Bottom Launch Strip */}
      <section
        className="animate-fade-rise surface-card rounded-[18px] bg-[#F5EFE4] p-6 sm:p-8"
        style={{ animationDelay: '170ms' }}
      >
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div className="max-w-2xl">
            <h2 className="font-display text-lg font-semibold text-[#1F1B16]">
              Ready to lock in your study week?
            </h2>
            <p className="mt-1.5 text-sm text-[#574E43] leading-relaxed">
              Your logs and weekly goal stay saved directly in your browser’s localStorage—refresh safely anytime without losing your timeline.
            </p>
          </div>
          <button
            type="button"
            onClick={onLaunchDashboard}
            style={{ background: 'linear-gradient(135deg, #8C6239, #B85D3B)' }}
            className="press-spring inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-full px-6 py-2.5 text-sm font-semibold text-[#FFFDF9] shadow-[0_6px_18px_rgba(140,98,57,0.24)] transition-all hover:brightness-110 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C6239]"
          >
            Letsss Gooo!
          </button>
        </div>
      </section>
    </div>
  );
}
