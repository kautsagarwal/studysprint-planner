import { useEffect, useRef } from 'react';

interface ConstellationCanvasProps {
  className?: string;
  particleCount?: number;
  interactive?: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  phase: number;
  tint: 'walnut' | 'olive';
}

/**
 * Polished HTML5 Canvas particle/constellation backdrop.
 * Features gentle luminance drift and subtle pointer constellation lines when interactive.
 * Respects prefers-reduced-motion and renders crisply on high-DPI screens.
 */
export function ConstellationCanvas({
  className = '',
  particleCount = 36,
  interactive = false,
}: ConstellationCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let animationFrameId = 0;
    let width = 0;
    let height = 0;
    let tick = 0;
    const pointer = { x: -9999, y: -9999, active: false };

    const particles: Particle[] = [];

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const rect = parent.getBoundingClientRect();
      width = Math.max(rect.width, 1);
      height = Math.max(rect.height, 1);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      if (particles.length === 0) {
        const count = width < 640 ? Math.max(16, Math.floor(particleCount * 0.6)) : particleCount;
        for (let i = 0; i < count; i += 1) {
          particles.push({
            x: Math.random() * width,
            y: Math.random() * height,
            vx: (Math.random() - 0.5) * 0.34,
            vy: (Math.random() - 0.5) * 0.34,
            radius: 1.2 + Math.random() * 1.45,
            phase: Math.random() * Math.PI * 2,
            tint: i % 3 === 0 ? 'olive' : 'walnut',
          });
        }
      }
    };

    const parentEl = canvas.parentElement;
    const handlePointerMove = (e: PointerEvent) => {
      if (!parentEl) return;
      const rect = parentEl.getBoundingClientRect();
      pointer.x = e.clientX - rect.left;
      pointer.y = e.clientY - rect.top;
      pointer.active = true;
    };
    const handlePointerLeave = () => {
      pointer.active = false;
    };

    if (interactive && !prefersReducedMotion && parentEl) {
      parentEl.addEventListener('pointermove', handlePointerMove, { passive: true });
      parentEl.addEventListener('pointerleave', handlePointerLeave, { passive: true });
    }

    const drawFrame = () => {
      tick += 0.015;
      ctx.clearRect(0, 0, width, height);
      const maxDist = Math.min(138, Math.max(88, width * 0.145));

      for (let i = 0; i < particles.length; i += 1) {
        const p = particles[i];
        if (!prefersReducedMotion) {
          p.x += p.vx;
          p.y += p.vy;
          if (p.x <= 0 || p.x >= width) p.vx *= -1;
          if (p.y <= 0 || p.y >= height) p.vy *= -1;
          p.x = Math.max(0, Math.min(width, p.x));
          p.y = Math.max(0, Math.min(height, p.y));
        }

        // Particle-to-particle constellation lines
        for (let j = i + 1; j < particles.length; j += 1) {
          const q = particles[j];
          const dx = p.x - q.x;
          const dy = p.y - q.y;
          const dist = Math.hypot(dx, dy);
          if (dist < maxDist) {
            const alpha = (1 - dist / maxDist) * 0.22;
            ctx.beginPath();
            ctx.strokeStyle =
              p.tint === 'olive' || q.tint === 'olive'
                ? `rgba(94, 111, 82, ${alpha.toFixed(3)})`
                : `rgba(140, 98, 57, ${alpha.toFixed(3)})`;
            ctx.lineWidth = 0.85;
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.stroke();
          }
        }

        // Gentle pointer constellation link on desktop hover
        if (interactive && pointer.active && !prefersReducedMotion) {
          const pdx = p.x - pointer.x;
          const pdy = p.y - pointer.y;
          const pdist = Math.hypot(pdx, pdy);
          if (pdist < 155) {
            const alpha = (1 - pdist / 155) * 0.3;
            ctx.beginPath();
            ctx.strokeStyle = `rgba(140, 98, 57, ${alpha.toFixed(3)})`;
            ctx.lineWidth = 0.95;
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(pointer.x, pointer.y);
            ctx.stroke();
          }
        }
      }

      for (const p of particles) {
        const twinkle = prefersReducedMotion ? 1 : 0.72 + 0.28 * Math.sin(tick * 2 + p.phase);
        const alpha = (p.tint === 'olive' ? 0.42 : 0.45) * twinkle;
        ctx.beginPath();
        ctx.fillStyle =
          p.tint === 'olive'
            ? `rgba(94, 111, 82, ${alpha.toFixed(3)})`
            : `rgba(140, 98, 57, ${alpha.toFixed(3)})`;
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!prefersReducedMotion) {
        animationFrameId = window.requestAnimationFrame(drawFrame);
      }
    };

    resize();
    drawFrame();

    const resizeObserver = new ResizeObserver(() => {
      resize();
      if (prefersReducedMotion) drawFrame();
    });
    if (parentEl) {
      resizeObserver.observe(parentEl);
    }

    return () => {
      if (animationFrameId) window.cancelAnimationFrame(animationFrameId);
      resizeObserver.disconnect();
      if (interactive && parentEl) {
        parentEl.removeEventListener('pointermove', handlePointerMove);
        parentEl.removeEventListener('pointerleave', handlePointerLeave);
      }
    };
  }, [particleCount, interactive]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}
    />
  );
}
