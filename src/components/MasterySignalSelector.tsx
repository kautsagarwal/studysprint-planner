import { useEffect, useRef, useState } from 'react';
import { ConfidenceLevel } from '../types/study';

interface MasterySignalSelectorProps {
  value: ConfidenceLevel;
  onChange: (level: ConfidenceLevel) => void;
}

const MASTERY_LEVELS: readonly {
  level: ConfidenceLevel;
  caption: string;
  barHeight: number;
  fillColor: string;
  captionColor: string;
}[] = [
  {
    level: 1,
    caption: '1 · Foggy',
    barHeight: 14,
    fillColor: '#D97706',
    captionColor: '#B45309',
  },
  {
    level: 2,
    caption: '2 · Shaky',
    barHeight: 20,
    fillColor: '#F59E0B',
    captionColor: '#B45309',
  },
  {
    level: 3,
    caption: '3 · Developing',
    barHeight: 26,
    fillColor: '#5E6F52',
    captionColor: '#4A5940',
  },
  {
    level: 4,
    caption: '4 · Solid',
    barHeight: 32,
    fillColor: '#2F855A',
    captionColor: '#166534',
  },
  {
    level: 5,
    caption: '5 · Exam-Ready',
    barHeight: 38,
    fillColor: '#059669',
    captionColor: '#047857',
  },
];

const STAGE_HEIGHT = 68;
const BALL_REST_GAP = 10;

function getRestingY(level: ConfidenceLevel): number {
  const safeIndex = Math.min(MASTERY_LEVELS.length - 1, Math.max(0, Math.round(Number(level) || 3) - 1));
  const meta = MASTERY_LEVELS[safeIndex] ?? MASTERY_LEVELS[2];
  return STAGE_HEIGHT - meta.barHeight - BALL_REST_GAP;
}

/**
 * Interactive 5-Bar Mastery Signal Selector with Spring-Animated Bouncy Ball:
 * - Exclusively rendered inside Focus & Notes -> PostSessionAudit
 * - 5 ascending vertical bars scaling smoothly and tinting warm amber -> botanical olive -> forest emerald
 * - Tactile spring-physics indicator ball hops along an arc & settles with a damped bounce
 * - Single dynamic status caption below ("1 · Foggy" .. "5 · Exam-Ready")
 */
export function MasterySignalSelector({ value, onChange }: MasterySignalSelectorProps) {
  const [hoveredLevel, setHoveredLevel] = useState<ConfidenceLevel | null>(null);
  const [ballPos, setBallPos] = useState<{
    xPercent: number;
    yPx: number;
    scaleX: number;
    scaleY: number;
  }>(() => ({
    xPercent: (value - 1) * 20 + 10,
    yPx: getRestingY(value),
    scaleX: 1,
    scaleY: 1,
  }));

  const prevValueRef = useRef<ConfidenceLevel>(value);
  const currentPosRef = useRef<{ xPercent: number; yPx: number }>({
    xPercent: (value - 1) * 20 + 10,
    yPx: getRestingY(value),
  });

  useEffect(() => {
    const prevVal = prevValueRef.current;
    if (prevVal === value) return;
    prevValueRef.current = value;

    const toX = (value - 1) * 20 + 10;
    const toY = getRestingY(value);

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      currentPosRef.current = { xPercent: toX, yPx: toY };
      setBallPos({ xPercent: toX, yPx: toY, scaleX: 1, scaleY: 1 });
      return;
    }

    const fromX = currentPosRef.current.xPercent;
    const fromY = currentPosRef.current.yPx;
    const colDist = Math.abs(value - prevVal);
    const arcLift = 13 + colDist * 3.5;
    const hopDuration = 340 + colDist * 28;
    const bounceDuration = 280;
    const totalDuration = hopDuration + bounceDuration;
    const startTime = performance.now();

    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;

      if (elapsed < hopDuration) {
        const u = Math.min(1, elapsed / hopDuration);
        // Smooth ease-in-out horizontal glide
        const easeU = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
        const xPercent = fromX + (toX - fromX) * easeU;

        // Parabolic vertical hop peaking mid-flight
        const linearY = fromY + (toY - fromY) * easeU;
        const arcOffset = 4 * u * (1 - u) * arcLift;
        const yPx = linearY - arcOffset;

        // Subtle mid-air stretch
        const stretch = 1 + 4 * u * (1 - u) * 0.14;
        currentPosRef.current = { xPercent, yPx };
        setBallPos({
          xPercent,
          yPx,
          scaleX: 1 / Math.sqrt(stretch),
          scaleY: stretch,
        });
      } else {
        const bT = Math.min(1, (elapsed - hopDuration) / bounceDuration);
        // Damped harmonic bounce directly above the target bar
        const damping = Math.exp(-4.6 * bT);
        const bounceHeight = Math.abs(Math.sin(bT * Math.PI * 2.1)) * 9 * damping;
        const yPx = toY - bounceHeight;

        // Subtle landing squash right at impact (bT ~ 0 and bT ~ 0.48)
        const impactWave = Math.cos(bT * Math.PI * 4.2) * damping * 0.14;
        const scaleX = 1 + Math.max(-0.08, impactWave);
        const scaleY = 1 - Math.max(-0.08, impactWave);

        currentPosRef.current = { xPercent: toX, yPx };
        setBallPos({ xPercent: toX, yPx, scaleX, scaleY });
      }

      if (elapsed < totalDuration) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        currentPosRef.current = { xPercent: toX, yPx: toY };
        setBallPos({ xPercent: toX, yPx: toY, scaleX: 1, scaleY: 1 });
      }
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [value]);

  const displayLevel = hoveredLevel ?? value;
  const safeDisplayIdx = Math.min(MASTERY_LEVELS.length - 1, Math.max(0, Math.round(Number(displayLevel) || 3) - 1));
  const safeSelectedIdx = Math.min(MASTERY_LEVELS.length - 1, Math.max(0, Math.round(Number(value) || 3) - 1));
  const activeMeta = MASTERY_LEVELS[safeDisplayIdx] ?? MASTERY_LEVELS[2];
  const selectedMeta = MASTERY_LEVELS[safeSelectedIdx] ?? MASTERY_LEVELS[2];

  return (
    <div>
      <span id="mastery-signal-label" className="block text-xs font-medium text-[#574E43]">
        Mastery Signal
      </span>

      <div
        role="radiogroup"
        aria-labelledby="mastery-signal-label"
        onMouseLeave={() => setHoveredLevel(null)}
        className="relative mt-1.5 rounded-[14px] border border-[#DFD3C0] bg-[#F5EFE4] px-3 pt-2.5 pb-3"
      >
        {/* 5 Ascending Vertical Bars + Bouncy Ball Stage */}
        <div
          style={{ height: `${STAGE_HEIGHT}px` }}
          className="relative grid grid-cols-5 items-end"
        >
          {/* Spring-animated Bouncy Indicator Ball */}
          <div
            aria-hidden="true"
            style={{
              left: `${ballPos.xPercent}%`,
              top: `${ballPos.yPx}px`,
              transform: `translate(-50%, -50%) scale(${ballPos.scaleX.toFixed(3)}, ${ballPos.scaleY.toFixed(3)})`,
              backgroundColor: selectedMeta.fillColor,
              boxShadow: `0 4px 10px -2px ${selectedMeta.fillColor}77, inset 0 1.5px 2px rgba(255,255,255,0.65)`,
              transition: 'background-color 220ms ease',
              willChange: 'transform, left, top',
            }}
            className="pointer-events-none absolute z-10 h-3.5 w-3.5 rounded-full border border-white/80"
          />

          {MASTERY_LEVELS.map((item) => {
            const isSelected = value === item.level;
            const isFilled = item.level <= displayLevel;
            const barColor = isFilled ? activeMeta.fillColor : '#DDD1BE';

            return (
              <button
                key={item.level}
                type="button"
                role="radio"
                aria-checked={isSelected}
                aria-label={item.caption}
                onMouseEnter={() => setHoveredLevel(item.level)}
                onFocus={() => setHoveredLevel(item.level)}
                onBlur={() => setHoveredLevel(null)}
                onClick={() => onChange(item.level)}
                className="group relative flex h-full w-full flex-col items-center justify-end rounded-lg px-1 pb-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C6239]"
              >
                <span
                  aria-hidden="true"
                  style={{
                    height: `${item.barHeight}px`,
                    backgroundColor: barColor,
                    transform: isSelected
                      ? 'scaleY(1.1) scaleX(1.06)'
                      : isFilled
                        ? 'scaleY(1.03)'
                        : 'scaleY(1)',
                    transformOrigin: 'bottom center',
                    boxShadow: isFilled ? `0 4px 10px -4px ${barColor}70` : 'none',
                  }}
                  className="w-full max-w-[30px] rounded-t-[6px] rounded-b-[3px] transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]"
                />
              </button>
            );
          })}
        </div>

        {/* Number markers under each bar */}
        <div className="mt-1.5 grid grid-cols-5 text-center font-mono text-[11px] font-medium text-[#73685B] tabular-nums">
          {MASTERY_LEVELS.map((item) => (
            <span
              key={item.level}
              className={
                item.level === displayLevel ? 'font-bold text-[#1F1B16]' : 'text-[#73685B]'
              }
            >
              {item.level}
            </span>
          ))}
        </div>
      </div>

      {/* Single Dynamic Status Caption Below */}
      <p
        key={activeMeta.caption}
        className="animate-label-slide mt-2 text-center font-mono text-xs font-semibold tabular-nums"
        style={{ color: activeMeta.captionColor }}
      >
        {activeMeta.caption}
      </p>
    </div>
  );
}
