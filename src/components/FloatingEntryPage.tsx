import { useEffect, useRef } from 'react';
import { Star } from 'lucide-react';
import { ConfidenceLevel, CONFIDENCE_LABELS } from '../types/study';
import { formatDisplayDate } from '../utils/dateUtils';

export interface FloatingPagePayload {
  id: string;
  subject: string;
  date: string;
  minutes: number;
  confidence: ConfidenceLevel;
  accentColor: string;
  fromDocX: number;
  fromDocY: number;
  fromWidth: number;
  fallbackToDocX: number;
  fallbackToDocY: number;
}

interface FloatingEntryPageProps {
  flights: FloatingPagePayload[];
  targetContainerRef: React.RefObject<HTMLDivElement | null>;
  onApproachingTarget?: (id: string) => void;
  onFlightComplete: (id: string) => void;
}

function easeOutCubic(t: number): number {
  const inv = 1 - t;
  return 1 - inv * inv * inv;
}

/**
 * Spring-weighted arc easing: brisk, buoyant launch followed by damped air-resistance settling.
 */
function easeSpringArc(t: number): number {
  const clamped = Math.min(1, Math.max(0, t));
  return 1 - Math.pow(1 - clamped, 3.35);
}

interface SinglePaperSheetProps {
  flight: FloatingPagePayload;
  targetContainerRef: React.RefObject<HTMLDivElement | null>;
  onApproachingTarget?: (id: string) => void;
  onComplete: (id: string) => void;
}

function SinglePaperSheet({
  flight,
  targetContainerRef,
  onApproachingTarget,
  onComplete,
}: SinglePaperSheetProps) {
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const creaseRef = useRef<HTMLDivElement | null>(null);
  const shadowRef = useRef<HTMLDivElement | null>(null);
  const approachedRef = useRef(false);
  const completedRef = useRef(false);
  const scrolledRef = useRef(false);

  useEffect(() => {
    const el = sheetRef.current;
    if (!el) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) {
      if (!completedRef.current) {
        completedRef.current = true;
        onComplete(flight.id);
      }
      return;
    }

    const totalDuration = 760;
    const foldEnd = 0.25;
    const arcEnd = 0.89;
    const startTime = performance.now();
    const startDocX = flight.fromDocX;
    const startDocY = flight.fromDocY;

    let rafId = 0;

    const step = (now: number) => {
      const elapsed = now - startTime;
      const rawT = Math.min(1, elapsed / totalDuration);

      // On 375px mobile / stacked viewports, begin smooth scroll into Saved Study History right as sheet detaches
      if (!scrolledRef.current && rawT >= 0.16) {
        scrolledRef.current = true;
        const liveTarget = targetContainerRef.current?.getBoundingClientRect() ?? null;
        if (liveTarget && (liveTarget.top > window.innerHeight - 110 || liveTarget.top < 70)) {
          const targetDocTop = liveTarget.top + window.scrollY;
          window.scrollTo({
            top: Math.max(0, targetDocTop - Math.min(210, window.innerHeight * 0.34)),
            behavior: 'smooth',
          });
        }
      }

      // Open the top receiving slot in Saved Study History just before the paper arrives
      if (!approachedRef.current && rawT >= 0.52) {
        approachedRef.current = true;
        onApproachingTarget?.(flight.id);
      }

      // Dynamically track the live receiving slot center (works across desktop F-pattern & 375px mobile scroll)
      const liveRect = targetContainerRef.current?.getBoundingClientRect() ?? null;
      const isDesktopGrid = window.innerWidth >= 640;
      const fallbackOffsetY = isDesktopGrid ? 32 : 56;

      const endDocX = liveRect
        ? liveRect.left + liveRect.width / 2 + window.scrollX
        : flight.fallbackToDocX;
      const endDocY = liveRect
        ? liveRect.top +
          (liveRect.height > 24 ? liveRect.height / 2 : fallbackOffsetY) +
          window.scrollY
        : flight.fallbackToDocY;

      const deltaX = endDocX - startDocX;
      const deltaY = endDocY - startDocY;
      const dist = Math.hypot(deltaX, deltaY);

      let docX = startDocX;
      let docY = startDocY;
      let scaleX = 1;
      let scaleY = 1;
      let tiltDeg = 0;
      let rotateXDeg = 0;
      let opacity = 1;
      let creaseOpacity = 0;
      let airborneShadow = 0.6;

      if (rawT < foldEnd) {
        // Phase 1: Entry form condenses & folds inward into compact physical paper sheet
        const f = easeOutCubic(rawT / foldEnd);
        docX = startDocX;
        docY = startDocY + Math.sin(Math.PI * f) * 4;
        scaleX = 1.14 - 0.16 * f;
        scaleY = 1.08 - 0.1 * f;
        rotateXDeg = 12 * (1 - f);
        tiltDeg = -1.2 * f;
        opacity = Math.min(1, rawT / 0.05);
        creaseOpacity = Math.sin(Math.PI * f) * 0.85;
        airborneShadow = 0.25 + 0.5 * f;
      } else if (rawT < arcEnd) {
        // Phase 2: Physical sheet detaches and glides along spring-weighted Bezier arc
        const u = easeSpringArc((rawT - foldEnd) / (arcEnd - foldEnd));
        const liftY = Math.min(132, Math.max(48, dist * 0.23));
        const sideBiasX =
          Math.abs(deltaX) < 36 ? (window.innerWidth < 640 ? 22 : 34) : deltaX * 0.09;
        const controlDocX = (startDocX + endDocX) / 2 - sideBiasX;
        const controlDocY = Math.min(startDocY, endDocY) - liftY;

        const inv = 1 - u;
        docX = inv * inv * startDocX + 2 * inv * u * controlDocX + u * u * endDocX;
        docY = inv * inv * startDocY + 2 * inv * u * controlDocY + u * u * endDocY;

        const midArc = Math.sin(Math.PI * u);
        scaleX = 0.98 + 0.06 * midArc;
        scaleY = 0.98 + 0.06 * midArc;
        tiltDeg = midArc * (deltaX >= 0 ? -3.4 : 3.4);
        rotateXDeg = midArc * 4;
        opacity = 0.99;
        creaseOpacity = Math.max(0, 0.28 * (1 - u * 1.8));
        airborneShadow = 0.75 + 0.25 * midArc;
      } else {
        // Phase 3: Paper sheet settles flush into the opened top slot of Saved Study History
        const s = easeOutCubic((rawT - arcEnd) / (1 - arcEnd));
        docX = endDocX;
        docY = endDocY;
        scaleX = 1 - 0.015 * s;
        scaleY = 1 - 0.025 * s;
        tiltDeg = 0;
        rotateXDeg = 0;
        opacity = s < 0.25 ? 0.99 : Math.max(0, 0.99 * (1 - (s - 0.25) / 0.75));
        creaseOpacity = 0;
        airborneShadow = 0.75 * (1 - s);
      }

      const viewX = docX - window.scrollX;
      const viewY = docY - window.scrollY;

      el.style.transform = `translate3d(${viewX.toFixed(1)}px, ${viewY.toFixed(1)}px, 0) translate(-50%, -50%) perspective(900px) rotateX(${rotateXDeg.toFixed(2)}deg) rotate(${tiltDeg.toFixed(2)}deg) scale(${scaleX.toFixed(3)}, ${scaleY.toFixed(3)})`;
      el.style.opacity = opacity.toFixed(3);

      if (creaseRef.current) {
        creaseRef.current.style.opacity = creaseOpacity.toFixed(3);
      }
      if (shadowRef.current) {
        shadowRef.current.style.opacity = airborneShadow.toFixed(3);
      }

      if (rawT < 1) {
        rafId = window.requestAnimationFrame(step);
      } else if (!completedRef.current) {
        completedRef.current = true;
        onComplete(flight.id);
      }
    };

    rafId = window.requestAnimationFrame(step);

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [flight, targetContainerRef, onApproachingTarget, onComplete]);

  const initialViewX = flight.fromDocX - (typeof window !== 'undefined' ? window.scrollX : 0);
  const initialViewY = flight.fromDocY - (typeof window !== 'undefined' ? window.scrollY : 0);
  const sheetWidth = Math.max(246, Math.min(336, flight.fromWidth));

  return (
    <div
      ref={sheetRef}
      style={{
        width: `${sheetWidth}px`,
        transform: `translate3d(${initialViewX}px, ${initialViewY}px, 0) translate(-50%, -50%) perspective(900px) rotateX(12deg) scale(1.14, 1.08)`,
        opacity: 0.2,
        willChange: 'transform, opacity',
      }}
      className="fixed top-0 left-0 z-50"
    >
      {/* Dynamic Paper Cast Shadow */}
      <div
        ref={shadowRef}
        aria-hidden="true"
        style={{
          opacity: 0.35,
          boxShadow:
            '0 22px 36px -10px rgba(62, 42, 20, 0.32), 0 8px 16px -6px rgba(62, 42, 20, 0.2)',
        }}
        className="pointer-events-none absolute inset-1 rounded-[3px]"
      />

      {/* Physical Ruled Parchment Paper Sheet with Dog-Ear Corner Fold */}
      <div
        style={{
          clipPath: 'polygon(0 0, calc(100% - 18px) 0, 100% 18px, 100% 100%, 0 100%)',
          backgroundColor: '#FAF1DF',
          backgroundImage: `
            linear-gradient(168deg, #FCF7EA 0%, #F7ECDA 56%, #F0E1C4 100%),
            repeating-linear-gradient(180deg, transparent 0px, transparent 21px, rgba(140, 98, 57, 0.09) 21px, rgba(140, 98, 57, 0.09) 22px)
          `,
          boxShadow: 'inset 0 0 0 1px rgba(140, 98, 57, 0.34), inset 0 1px 0 rgba(255, 255, 255, 0.85)',
        }}
        className="relative overflow-hidden rounded-[3px] px-4 py-3.5 pl-8 text-[#1F1B16]"
      >
        {/* Classic Left Stationery Margin Rule */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 bottom-0 left-[22px] w-px bg-[#B85D3B]/25"
        />

        {/* Subtle Horizontal Fold Crease Shadow (visible during condense/fold phase) */}
        <div
          ref={creaseRef}
          aria-hidden="true"
          style={{
            opacity: 0.6,
            background:
              'linear-gradient(180deg, transparent 0%, rgba(140, 98, 57, 0.18) 48%, rgba(255, 255, 255, 0.55) 52%, transparent 100%)',
          }}
          className="pointer-events-none absolute inset-x-0 top-1/2 h-4 -translate-y-1/2"
        />

        {/* Physical Dog-Ear Folded Top-Right Paper Corner */}
        <svg
          aria-hidden="true"
          width="18"
          height="18"
          viewBox="0 0 18 18"
          className="pointer-events-none absolute top-0 right-0 drop-shadow-[-1px_1px_2px_rgba(68,48,24,0.22)]"
        >
          <polygon points="0,0 18,18 0,18" fill="#E8D6B5" />
          <polyline
            points="0,0 0,18 18,18"
            fill="none"
            stroke="rgba(140,98,57,0.38)"
            strokeWidth="0.9"
          />
        </svg>

        {/* Top Row: Subject & Date (inset from dog-ear corner) */}
        <div className="flex items-baseline justify-between gap-3 pr-3">
          <div className="flex min-w-0 items-center gap-2">
            <span
              aria-hidden="true"
              className="h-2 w-2 shrink-0 rounded-full"
              style={{ backgroundColor: flight.accentColor }}
            />
            <span className="truncate font-display text-[13px] font-bold text-[#1F1B16]">
              {flight.subject}
            </span>
          </div>
          <span className="shrink-0 font-mono text-[11px] font-medium text-[#574E43] tabular-nums">
            {formatDisplayDate(flight.date)}
          </span>
        </div>

        {/* Bottom Ruled Line: Minutes & Confidence Level */}
        <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-[#8C6239]/20 pt-2 text-xs">
          <span className="font-mono font-semibold text-[#1F1B16] tabular-nums">
            {flight.minutes} min
          </span>
          <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-[#4A5940] tabular-nums">
            <Star className="h-3 w-3 fill-current text-[#5E6F52]" aria-hidden="true" />
            {flight.confidence}/5 · {CONFIDENCE_LABELS[flight.confidence]}
          </span>
        </div>
      </div>
    </div>
  );
}

/**
 * Physical warm paper-sheet detach & spring-weighted glide overlay:
 * Condenses out of the entry form bearing exact entered details, arcs smoothly into
 * the opened top slot of Saved Study History, and settles flush into place.
 */
export function FloatingEntryPage({
  flights,
  targetContainerRef,
  onApproachingTarget,
  onFlightComplete,
}: FloatingEntryPageProps) {
  if (flights.length === 0) return null;

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
      {flights.map((flight) => (
        <SinglePaperSheet
          key={flight.id}
          flight={flight}
          targetContainerRef={targetContainerRef}
          onApproachingTarget={onApproachingTarget}
          onComplete={onFlightComplete}
        />
      ))}
    </div>
  );
}
