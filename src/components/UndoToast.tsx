import { useEffect, useState } from 'react';
import { RotateCcw, X } from 'lucide-react';

export interface ToastPayload {
  id: number;
  message: string;
  hasUndo: boolean;
  durationMs: number;
}

interface UndoToastProps {
  toast: ToastPayload | null;
  isClosing: boolean;
  onUndo: () => void;
  onDismiss: () => void;
}

/**
 * Classic Timed Undo Toast
 * - Warm papyrus & natural walnut surface (#FFFDF9 / #DFD3C0)
 * - Subtle 5-second countdown indicator (both numeric and linear bar)
 * - Crisp terracotta "Undo" action button
 * - Positioned cleanly on 375px mobile above bottom edge/safe-area without overlapping buttons
 */
export function UndoToast({ toast, isClosing, onUndo, onDismiss }: UndoToastProps) {
  const [secondsLeft, setSecondsLeft] = useState<number>(5);

  useEffect(() => {
    if (!toast || !toast.hasUndo) return;

    const totalSec = Math.max(1, Math.ceil(toast.durationMs / 1000));
    setSecondsLeft(totalSec);

    const startedAt = Date.now();
    const intervalId = window.setInterval(() => {
      const elapsed = Date.now() - startedAt;
      const remaining = Math.max(1, Math.ceil((toast.durationMs - elapsed) / 1000));
      setSecondsLeft(remaining);
    }, 250);

    return () => window.clearInterval(intervalId);
  }, [toast]);

  if (!toast) return null;

  return (
    <div
      key={toast.id}
      role="status"
      aria-live="polite"
      className={`fixed bottom-[max(1.25rem,calc(env(safe-area-inset-bottom,0px)+1rem))] left-4 right-4 z-50 mx-auto max-w-sm overflow-hidden rounded-[14px] border border-[#CBBBA2] bg-[#FFFDF9]/96 text-[#1F1B16] shadow-[0_14px_32px_-10px_rgba(72,54,34,0.28)] backdrop-blur-md sm:left-auto sm:right-5 sm:bottom-5 sm:mx-0 sm:w-auto sm:min-w-[320px] ${
        isClosing ? 'animate-toast-out pointer-events-none' : 'animate-toast-in'
      }`}
    >
      <div className="flex items-center justify-between gap-2.5 px-3.5 py-2.5 sm:px-4 sm:py-3">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <span className="truncate text-xs font-medium text-[#1F1B16]">{toast.message}</span>
          {toast.hasUndo && (
            <span
              aria-hidden="true"
              className="shrink-0 font-mono text-[11px] font-medium text-[#73685B] tabular-nums"
            >
              {secondsLeft}s
            </span>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {toast.hasUndo && (
            <button
              type="button"
              onClick={onUndo}
              style={{ background: 'linear-gradient(135deg, #B85D3B, #9A4829)' }}
              className="press-spring inline-flex min-h-[34px] items-center gap-1.5 rounded-[9px] px-3 py-1.5 text-xs font-semibold text-white shadow-[0_3px_10px_rgba(184,93,59,0.25)] transition-all hover:brightness-110 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B85D3B]"
            >
              <RotateCcw className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>Undo</span>
            </button>
          )}

          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss notification"
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-[#73685B] transition-colors hover:bg-[#EFE6D5] hover:text-[#1F1B16] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C6239]"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Subtle 5-second countdown indicator */}
      {toast.hasUndo && (
        <div aria-hidden="true" className="h-[2.5px] w-full bg-[#EDE3D2]">
          <div
            className="animate-toast-countdown h-full w-full"
            style={{
              background: 'linear-gradient(90deg, #B85D3B, #8C6239)',
              animationDuration: `${toast.durationMs}ms`,
            }}
          />
        </div>
      )}
    </div>
  );
}
