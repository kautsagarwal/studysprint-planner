import { useEffect, useRef } from 'react';

export interface FlightPayload {
  id: string;
  label: string;
  accentColor: string;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
}

interface FlyingEntryPillProps {
  flights: FlightPayload[];
  onFlightComplete: (id: string) => void;
}

/**
 * Exact smooth quintic ease-out matching cubic-bezier(0.22, 1, 0.36, 1) feel.
 */
function easeOutQuinticBezier(t: number): number {
  const inv = 1 - t;
  return 1 - inv * inv * inv * inv;
}

interface SingleFlightProps {
  flight: FlightPayload;
  onComplete: (id: string) => void;
}

function SingleFlyingPill({ flight, onComplete }: SingleFlightProps) {
  const pillRef = useRef<HTMLDivElement | null>(null);
  const completedRef = useRef(false);

  useEffect(() => {
    const el = pillRef.current;
    if (!el) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) {
      if (!completedRef.current) {
        completedRef.current = true;
        onComplete(flight.id);
      }
      return;
    }

    const duration = 500;
    const startTime = performance.now();

    const startX = flight.fromX;
    const startY = flight.fromY;
    const endX = flight.toX;
    const endY = flight.toY;

    const midX = (startX + endX) / 2;
    const arcLift = Math.min(130, Math.max(54, Math.hypot(endX - startX, endY - startY) * 0.24));
    const controlX = midX + (endX >= startX ? -24 : 24);
    const controlY = Math.min(startY, endY) - arcLift;

    let rafId = 0;

    const step = (now: number) => {
      const elapsed = now - startTime;
      const rawT = Math.min(1, elapsed / duration);
      const t = easeOutQuinticBezier(rawT);

      const inv = 1 - t;
      const x = inv * inv * startX + 2 * inv * t * controlX + t * t * endX;
      const y = inv * inv * startY + 2 * inv * t * controlY + t * t * endY;

      const scale = rawT < 0.35 ? 1 + rawT * 0.18 : 1.063 - ((rawT - 0.35) / 0.65) * 0.26;
      const opacity = rawT < 0.78 ? 1 : Math.max(0, 1 - (rawT - 0.78) / 0.22);

      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%) scale(${scale.toFixed(3)})`;
      el.style.opacity = opacity.toFixed(3);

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
  }, [flight, onComplete]);

  return (
    <div
      ref={pillRef}
      style={{
        transform: `translate3d(${flight.fromX}px, ${flight.fromY}px, 0) translate(-50%, -50%) scale(1)`,
        opacity: 1,
        borderColor: `${flight.accentColor}70`,
        boxShadow: `0 12px 28px -8px ${flight.accentColor}66, inset 0 1px 0 rgba(255,255,255,0.22)`,
        willChange: 'transform, opacity',
      }}
      className="fixed top-0 left-0 z-50 inline-flex items-center gap-2 rounded-full border bg-[#191C26]/92 px-3.5 py-1.5 text-xs font-semibold text-white backdrop-blur-md whitespace-nowrap"
    >
      <span
        aria-hidden="true"
        className="h-2 w-2 rounded-full"
        style={{ backgroundColor: flight.accentColor }}
      />
      <span>{flight.label}</span>
    </div>
  );
}

/**
 * Lightweight fixed overlay rendering curved flying glass pills
 * from the Save Study Entry button into the top row of Saved Study History.
 */
export function FlyingEntryPill({ flights, onFlightComplete }: FlyingEntryPillProps) {
  if (flights.length === 0) return null;

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
      {flights.map((flight) => (
        <SingleFlyingPill key={flight.id} flight={flight} onComplete={onFlightComplete} />
      ))}
    </div>
  );
}
