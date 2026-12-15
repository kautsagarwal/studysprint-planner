import { Plus } from 'lucide-react';
import { TabKey } from '../types/study';

interface NavbarProps {
  activeTab: TabKey;
  onSelectTab: (tab: TabKey) => void;
  onQuickLogClick: () => void;
}

const NAV_ITEMS: { key: TabKey; label: string }[] = [
  { key: 'intro', label: 'Intro' },
  { key: 'dashboard', label: 'Dashboard' },
];

/**
 * Sticky 3-Zone Top Navigation Bar:
 * [StudySprint Wordmark] — [Intro | Dashboard] — [+ Log Session pill button]
 */
export function Navbar({ activeTab, onSelectTab, onQuickLogClick }: NavbarProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#0D0F14]/84 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:gap-8 sm:px-6 lg:px-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => onSelectTab('dashboard')}
          className="flex shrink-0 items-center gap-2 text-left whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded-lg sm:gap-2.5"
        >
          <span
            className="flex h-8 w-8 items-center justify-center rounded-[10px] text-white shadow-[0_4px_14px_rgba(20,184,166,0.22)] sm:h-9 sm:w-9"
            style={{ background: 'linear-gradient(135deg, #0EA5E9, #14B8A6)' }}
          >
            <svg
              width="28"
              height="28"
              viewBox="0 0 28 28"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              {/* Minimal open book at bottom */}
              <path
                d="M5 17.2C7.8 16.3 11.1 16.8 14 18.8V23.4C11.1 21.6 7.8 21.2 5 22.1V17.2Z"
                fill="rgba(255,255,255,0.16)"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M23 17.2C20.2 16.3 16.9 16.8 14 18.8V23.4C16.9 21.6 20.2 21.2 23 22.1V17.2Z"
                fill="rgba(255,255,255,0.16)"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Upward trending growth arrow rising directly from the center spine */}
              <path
                d="M14 18.6V13.4L17.2 10.3L21.4 6.1"
                stroke="currentColor"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M17.2 6.1H21.4V10.3"
                stroke="currentColor"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          <span className="font-display text-[16px] font-bold tracking-[-0.02em] text-slate-50 sm:text-[17px]">
            StudySprint
          </span>
        </button>

        {/* Zone 2: Clean Typography Navigation Links (Intro | Dashboard) */}
        <nav aria-label="Primary navigation" className="flex items-center gap-4 sm:gap-9">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => onSelectTab(item.key)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded-sm ${
                  isActive ? 'text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {item.label}
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-0 -bottom-[17px] h-[2px] rounded-full transition-opacity duration-200 ${
                    isActive
                      ? 'bg-gradient-to-r from-[#0EA5E9] to-[#14B8A6] opacity-100'
                      : 'opacity-0'
                  }`}
                />
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Pill Action (+ Log Session) */}
        <div className="flex shrink-0 items-center">
          <button
            type="button"
            onClick={onQuickLogClick}
            style={{ background: 'linear-gradient(135deg, #0EA5E9, #14B8A6)' }}
            className="inline-flex min-h-[36px] items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold text-white shadow-[0_2px_10px_rgba(20,184,166,0.18)] transition-all duration-150 hover:brightness-110 hover:shadow-[0_6px_22px_rgba(20,184,166,0.25)] active:scale-95 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-300 sm:min-h-[38px] sm:gap-1.5 sm:px-4 sm:text-sm"
          >
            <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Log Session</span>
            <span className="sm:hidden">Log</span>
          </button>
        </div>
      </div>
    </header>
  );
}
