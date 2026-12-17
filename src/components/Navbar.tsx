import { Plus } from 'lucide-react';
import { TabKey } from '../types/study';

interface NavbarProps {
  activeTab: TabKey;
  onSelectTab: (tab: TabKey) => void;
  onQuickLogClick: () => void;
  activeTimerBadge?: {
    formattedTime: string;
    mode: 'focus' | 'break';
    isRunning: boolean;
  } | null;
}

const NAV_ITEMS: { key: TabKey; label: string }[] = [
  { key: 'intro', label: 'Intro' },
  { key: 'planner', label: 'Planner' },
  { key: 'focus-notes', label: 'Focus & Notes' },
];

/**
 * Sticky 3-Zone Top Navigation Bar:
 * [Eduscorium Wordmark] — [Intro | Planner | Focus & Notes] — [+ Log Session pill button]
 */
export function Navbar({
  activeTab,
  onSelectTab,
  onQuickLogClick,
  activeTimerBadge = null,
}: NavbarProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-[#DFD3C0] bg-[#FAF6EE]/88 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-1.5 px-2.5 sm:gap-8 sm:px-6 lg:px-8">
        {/* Zone 1: Single-line Brand Wordmark with Folded Parchment Mastery Mark */}
        <button
          type="button"
          onClick={() => onSelectTab('planner')}
          className="press-spring flex shrink-0 items-center gap-2 text-left whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6E4B2E] rounded-lg sm:gap-2.5"
        >
          <span
            className="flex h-8 w-8 items-center justify-center rounded-[10px] border border-[#6E4B2E]/40 bg-gradient-to-br from-[#FFFDF9] to-[#F2E8D5] shadow-[0_3px_10px_rgba(110,75,46,0.16),inset_0_1px_0_rgba(255,255,255,0.9)] sm:h-9 sm:w-9"
          >
            <svg
              width="28"
              height="28"
              viewBox="0 0 28 28"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
              className="h-6 w-6 sm:h-7 sm:w-7"
            >
              {/* Back folded parchment sheet */}
              <path
                d="M5.5 7.5C5.5 6.4 6.4 5.5 7.5 5.5H16.5L19.5 8.5V20.5C19.5 21.6 18.6 22.5 17.5 22.5H7.5C6.4 22.5 5.5 21.6 5.5 20.5V7.5Z"
                fill="#F5EFE4"
                stroke="#6E4B2E"
                strokeWidth="1.35"
                strokeLinejoin="round"
              />
              {/* Front folded parchment sheet */}
              <path
                d="M8.5 9.5C8.5 8.4 9.4 7.5 10.5 7.5H18.8L22.5 11.2V21.5C22.5 22.6 21.6 23.5 20.5 23.5H10.5C9.4 23.5 8.5 22.6 8.5 21.5V9.5Z"
                fill="#FFFDF9"
                stroke="#6E4B2E"
                strokeWidth="1.4"
                strokeLinejoin="round"
              />
              {/* Top-right parchment dog-ear fold */}
              <path
                d="M18.8 7.5V10.4C18.8 10.84 19.16 11.2 19.6 11.2H22.5"
                stroke="#6E4B2E"
                strokeWidth="1.25"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Rising mastery line: botanical sage foundation ascending into terracotta peak */}
              <path
                d="M11 19.2L14.1 16.1L16.3 17.4L18.4 14.3"
                stroke="#5E6F52"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M17.2 16.0L20.3 12.6"
                stroke="#B85D3B"
                strokeWidth="2.15"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M17.9 12.4H20.5V15.0"
                stroke="#B85D3B"
                strokeWidth="1.95"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
          <span className="font-display text-[13.5px] font-bold tracking-[-0.02em] text-[#1F1B16] sm:text-[17px]">
            Eduscorium
          </span>
        </button>

        {/* Zone 2: Clean Typography Navigation Links (Intro | Planner | Focus & Notes) */}
        <nav aria-label="Primary navigation" className="flex items-center gap-2.5 sm:gap-8">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => onSelectTab(item.key)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative py-2 text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C6239] rounded-sm sm:text-sm ${
                  isActive ? 'text-[#1F1B16] font-semibold' : 'text-[#574E43] hover:text-[#1F1B16]'
                }`}
              >
                {item.key === 'focus-notes' && activeTimerBadge ? (
                  <span className="inline-flex items-center gap-1 sm:gap-1.5">
                    <span className="sm:hidden">Focus</span>
                    <span className="hidden sm:inline">{item.label}</span>
                    <span
                      aria-label={`Timer ${activeTimerBadge.isRunning ? 'running' : 'paused'} at ${activeTimerBadge.formattedTime}`}
                      className={`font-mono text-[10px] font-semibold tabular-nums sm:text-xs ${
                        activeTimerBadge.mode === 'focus' ? 'text-[#4A5940]' : 'text-[#9A4829]'
                      }`}
                    >
                      {activeTimerBadge.formattedTime}
                    </span>
                  </span>
                ) : (
                  item.label
                )}
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-0 -bottom-[17px] h-[2.5px] rounded-full transition-opacity duration-200 ${
                    isActive
                      ? 'bg-gradient-to-r from-[#8C6239] to-[#B85D3B] opacity-100'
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
            style={{ background: 'linear-gradient(135deg, #8C6239, #6E4A28)' }}
            className="press-spring inline-flex min-h-[34px] items-center gap-0.5 rounded-full px-2.5 py-1.5 text-[11px] font-semibold text-[#FFFDF9] shadow-[0_3px_12px_rgba(140,98,57,0.24)] transition-all duration-150 hover:brightness-110 hover:shadow-[0_6px_18px_rgba(140,98,57,0.3)] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C6239] sm:min-h-[38px] sm:gap-1.5 sm:px-4 sm:text-sm"
          >
            <Plus className="h-3 w-3 sm:h-4 sm:w-4" aria-hidden="true" />
            <span className="hidden sm:inline">Log Session</span>
            <span className="sm:hidden">Log</span>
          </button>
        </div>
      </div>
    </header>
  );
}
