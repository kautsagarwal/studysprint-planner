import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  Pencil,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import {
  COMMON_SUBJECTS,
  CONFIDENCE_LABELS,
  ConfidenceLevel,
  FilterCriteria,
  getSubjectColor,
  StudyLog,
  ValidationErrors,
} from '../types/study';
import {
  formatDisplayDate,
  formatMinutesCompact,
  formatRelativeDayTag,
  getTodayDateString,
} from '../utils/dateUtils';
import { filterStudyLogs, validateStudyEntry } from '../utils/studyAnalytics';

interface StudyHistoryListProps {
  logs: StudyLog[];
  highlightedLogId?: string | null;
  isReceivingSlotOpen?: boolean;
  listTopRef?: React.RefObject<HTMLDivElement | null>;
  receivingSlotRef?: React.RefObject<HTMLDivElement | null>;
  onUpdateLog: (id: string, updated: Omit<StudyLog, 'id' | 'createdAt'>) => void;
  onDeleteLog: (id: string) => void;
  onLoadSampleData?: () => void;
}

const INITIAL_FILTERS: FilterCriteria = {
  search: '',
  subject: 'ALL',
  startDate: '',
  endDate: '',
};

/**
 * F2–F4 — Zone 3: Saved Study History Card (Archive / Ledger Zone)
 * - Surface: Warm archival ivory (#FFFDF9) topped with 2.5px Natural Walnut bar (#8C6239)
 * - Scannable ledger with alternating row surfaces (#FCF8F0 and #F7F1E5), hairline dividers,
 *   and distinct color-coded subject pills matching Zone 2 analytics charts
 * - Exact desktop grid: 1.2fr 1fr 0.85fr 0.95fr 144px; align-items: center; gap: 12px;
 * - Mobile (< 640px): stacked cards with full-width Edit and Delete buttons
 * - FLIP row slide-down + 1.2s terracotta/olive border shimmer on newly landed/edited rows
 */
export function StudyHistoryList({
  logs,
  highlightedLogId = null,
  isReceivingSlotOpen = false,
  listTopRef,
  receivingSlotRef,
  onUpdateLog,
  onDeleteLog,
  onLoadSampleData,
}: StudyHistoryListProps) {
  const [filters, setFilters] = useState<FilterCriteria>(INITIAL_FILTERS);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState<boolean>(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDate, setEditDate] = useState('');
  const [editSubject, setEditSubject] = useState('');
  const [editMinutes, setEditMinutes] = useState('');
  const [editConfidence, setEditConfidence] = useState<ConfidenceLevel>(3);
  const [editConfidenceAnimNonce, setEditConfidenceAnimNonce] = useState<number>(0);
  const [editErrors, setEditErrors] = useState<ValidationErrors>({});
  const [editShakeNonce, setEditShakeNonce] = useState<number>(0);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  const rowRefs = useRef<Map<string, HTMLElement>>(new Map());
  const prevTopsRef = useRef<Map<string, number>>(new Map());

  const subjectOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of COMMON_SUBJECTS) {
      map.set(s.toLowerCase(), s);
    }
    for (const log of logs) {
      const key = log.subject.trim().toLowerCase();
      if (key && !map.has(key)) {
        map.set(key, log.subject.trim());
      }
    }
    return Array.from(map.values()).sort((a, b) => a.localeCompare(b));
  }, [logs]);

  const filteredLogs = useMemo(() => filterStudyLogs(logs, filters), [logs, filters]);

  // FLIP animation: smoothly slide existing rows downward when a new top entry lands
  useLayoutEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const nextTops = new Map<string, number>();

    rowRefs.current.forEach((node, id) => {
      const rect = node.getBoundingClientRect();
      nextTops.set(id, rect.top);

      if (prefersReducedMotion) return;

      const prevTop = prevTopsRef.current.get(id);
      if (prevTop !== undefined) {
        const deltaY = prevTop - rect.top;
        if (Math.abs(deltaY) > 1 && Math.abs(deltaY) < 420) {
          node.style.transition = 'none';
          node.style.transform = `translate3d(0, ${deltaY}px, 0)`;
          void node.getBoundingClientRect();
          node.style.transition = 'transform 340ms cubic-bezier(0.22, 1, 0.36, 1)';
          node.style.transform = 'translate3d(0, 0, 0)';
        }
      }
    });

    prevTopsRef.current = nextTops;
  }, [filteredLogs]);

  const secondaryFilterCount =
    (filters.subject !== 'ALL' ? 1 : 0) +
    (filters.startDate !== '' ? 1 : 0) +
    (filters.endDate !== '' ? 1 : 0);

  const hasActiveFilters = filters.search.trim() !== '' || secondaryFilterCount > 0;

  const startEditing = (log: StudyLog) => {
    setPendingDeleteId(null);
    setEditingId(log.id);
    setEditDate(log.date);
    setEditSubject(log.subject);
    setEditMinutes(String(log.minutes));
    setEditConfidence(log.confidence);
    setEditErrors({});
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditErrors({});
  };

  const confirmDeleteWithTransition = (id: string) => {
    setPendingDeleteId(null);
    onDeleteLog(id);
  };

  const handleSaveEdit = (e: React.FormEvent, id: string) => {
    e.preventDefault();
    const result = validateStudyEntry(
      {
        date: editDate,
        subject: editSubject,
        minutes: editMinutes,
        confidence: editConfidence,
      },
      { existingLogs: logs, excludeId: id }
    );

    if (!result.valid || !result.normalized) {
      setEditErrors(result.errors);
      setEditShakeNonce((n) => n + 1);
      return;
    }

    onUpdateLog(id, result.normalized);
    setEditingId(null);
    setEditErrors({});
  };

  const getConfidenceAccentClass = (level: ConfidenceLevel) => {
    if (level <= 2) return 'text-[#B45309]';
    if (level === 3) return 'text-[#4A5940]';
    return 'text-[#15803D]';
  };

  // Semantic sliding glass pill styling for inline Edit Confidence selector
  const editConfidenceMeta =
    editConfidence <= 2
      ? {
          textClass: editConfidence === 1 ? 'text-rose-700' : 'text-amber-700',
          pillBg:
            editConfidence === 1
              ? 'linear-gradient(135deg, rgba(244, 63, 94, 0.18), rgba(245, 158, 11, 0.14))'
              : 'linear-gradient(135deg, rgba(245, 158, 11, 0.22), rgba(217, 119, 6, 0.14))',
          pillBorder:
            editConfidence === 1 ? 'rgba(225, 29, 72, 0.42)' : 'rgba(217, 119, 6, 0.48)',
          starClass: editConfidence === 1 ? 'text-rose-600' : 'text-amber-600',
        }
      : editConfidence === 3
        ? {
            textClass: 'text-[#4A5940]',
            pillBg: 'linear-gradient(135deg, rgba(94, 111, 82, 0.22), rgba(140, 98, 57, 0.12))',
            pillBorder: 'rgba(94, 111, 82, 0.45)',
            starClass: 'text-[#5E6F52]',
          }
        : {
            textClass: 'text-[#047857]',
            pillBg: 'linear-gradient(135deg, rgba(5, 150, 105, 0.2), rgba(94, 111, 82, 0.14))',
            pillBorder: 'rgba(5, 150, 105, 0.45)',
            starClass: 'text-[#059669]',
          };

  const filterSignature = `${filters.search}|${filters.subject}|${filters.startDate}|${filters.endDate}`;

  return (
    <section
      aria-labelledby="saved-history-heading"
      className="surface-card surface-card-lift relative overflow-hidden rounded-[18px] !border-[#DFD3C0] bg-[#FFFDF9] p-5 sm:p-7"
    >
      {/* Zone 3 Accent Hairline: Natural Walnut Wood */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-[2.5px]"
        style={{ background: 'linear-gradient(90deg, #8C6239, #B8956A, #8C6239)' }}
      />

      {/* Header */}
      <div className="flex flex-wrap items-baseline justify-between gap-2.5 border-b border-[#E8DEC9] pb-4 sm:pb-5">
        <div>
          <h2 id="saved-history-heading" className="text-base font-semibold text-[#1F1B16]">
            Saved Study History
          </h2>
          <p className="mt-1 text-xs text-[#574E43]">
            Sorted newest first. Search, filter, edit, or delete any study record.
          </p>
        </div>
        <span className="font-mono text-xs text-[#574E43] tabular-nums">
          Showing {filteredLogs.length} of {logs.length} {logs.length === 1 ? 'entry' : 'entries'}
        </span>
      </div>

      {/* F4 — Filter and Search Controls */}
      <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-12">
        {/* 1. Search Box + Mobile Filters Toggle */}
        <div className="flex items-center gap-2 sm:col-span-2 xl:col-span-4">
          <div className="relative flex-1">
            <label htmlFor="history-search" className="sr-only">
              Search logs by subject or confidence
            </label>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#73685B]"
              aria-hidden="true"
            />
            <input
              id="history-search"
              type="text"
              placeholder="Search subject or rating..."
              value={filters.search}
              onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value }))}
              className="input-focus-glow min-h-[40px] w-full rounded-[10px] border border-[#DFD3C0] bg-[#F7F1E6] py-2 pl-9 pr-3 text-sm text-[#1F1B16] placeholder:text-[#8C7F70]"
            />
          </div>

          <button
            type="button"
            onClick={() => setMobileFiltersOpen((open) => !open)}
            aria-expanded={mobileFiltersOpen}
            aria-controls="history-secondary-filters"
            className={`inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-[10px] border px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C6239] sm:hidden ${
              mobileFiltersOpen || secondaryFilterCount > 0
                ? 'border-[#8C6239]/55 bg-[#EFE6D5] text-[#1F1B16]'
                : 'border-[#DFD3C0] bg-[#F7F1E6] text-[#574E43]'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Filters{secondaryFilterCount > 0 ? ` (${secondaryFilterCount})` : ''}</span>
          </button>
        </div>

        {/* 2. Subject Category Dropdown */}
        <div
          id="history-secondary-filters"
          className={`${mobileFiltersOpen ? 'block' : 'hidden sm:block'} xl:col-span-3`}
        >
          <label htmlFor="history-subject-filter" className="sr-only">
            Filter by subject
          </label>
          <select
            id="history-subject-filter"
            value={filters.subject}
            onChange={(e) => setFilters((prev) => ({ ...prev, subject: e.target.value }))}
            className="input-focus-glow min-h-[40px] w-full rounded-[10px] border border-[#DFD3C0] bg-[#F7F1E6] px-3 py-2 text-sm text-[#1F1B16]"
          >
            <option value="ALL" className="bg-[#FFFDF9] text-[#1F1B16]">
              All Subjects
            </option>
            {subjectOptions.map((subject) => (
              <option key={subject} value={subject} className="bg-[#FFFDF9] text-[#1F1B16]">
                {subject}
              </option>
            ))}
          </select>
        </div>

        {/* 3. Date Range Filter (Start & End Date) */}
        <div
          className={`${
            mobileFiltersOpen ? 'grid' : 'hidden sm:grid'
          } grid-cols-2 gap-2 sm:col-span-2 xl:col-span-4`}
        >
          <div>
            <label htmlFor="filter-start-date" className="sr-only">
              Start date
            </label>
            <input
              id="filter-start-date"
              type="date"
              value={filters.startDate}
              max={filters.endDate || getTodayDateString()}
              onChange={(e) => setFilters((prev) => ({ ...prev, startDate: e.target.value }))}
              title="Start date"
              className="input-focus-glow min-h-[40px] w-full rounded-[10px] border border-[#DFD3C0] bg-[#F7F1E6] px-2.5 py-2 font-mono text-xs text-[#1F1B16] tabular-nums"
            />
          </div>
          <div>
            <label htmlFor="filter-end-date" className="sr-only">
              End date
            </label>
            <input
              id="filter-end-date"
              type="date"
              value={filters.endDate}
              min={filters.startDate || undefined}
              max={getTodayDateString()}
              onChange={(e) => setFilters((prev) => ({ ...prev, endDate: e.target.value }))}
              title="End date"
              className="input-focus-glow min-h-[40px] w-full rounded-[10px] border border-[#DFD3C0] bg-[#F7F1E6] px-2.5 py-2 font-mono text-xs text-[#1F1B16] tabular-nums"
            />
          </div>
        </div>

        {/* Reset Filters Button */}
        <div className={`${mobileFiltersOpen ? 'block' : 'hidden sm:block'} xl:col-span-1`}>
          <button
            type="button"
            onClick={() => setFilters(INITIAL_FILTERS)}
            disabled={!hasActiveFilters}
            title="Reset all filters"
            className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-[10px] border border-[#DFD3C0] bg-[#F7F1E6] px-3 py-2 text-xs font-medium text-[#574E43] transition-colors hover:border-[#8C6239]/50 hover:text-[#1F1B16] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C6239]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="xl:sr-only">Reset Filters</span>
          </button>
        </div>
      </div>

      {/* Active Filter Status */}
      {hasActiveFilters && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#574E43]">
          <span>
            Active filters applied
            {filters.startDate ? ` · From ${formatDisplayDate(filters.startDate)}` : ''}
            {filters.endDate ? ` · To ${formatDisplayDate(filters.endDate)}` : ''}
          </span>
          <button
            type="button"
            onClick={() => setFilters(INITIAL_FILTERS)}
            className="font-semibold text-[#8C6239] hover:text-[#6E4A28] underline underline-offset-2"
          >
            Reset Filters
          </button>
        </div>
      )}

      {/* F2 & F3 — Scannable Warm Parchment Ledger */}
      <div ref={listTopRef} className="mt-5 sm:mt-6">
        {logs.length === 0 ? (
          <div>
            <div
              ref={receivingSlotRef}
              aria-hidden="true"
              className={`grid transition-[grid-template-rows,opacity,margin] duration-[240ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                isReceivingSlotOpen
                  ? 'mb-3 grid-rows-[1fr] opacity-100'
                  : 'mb-0 grid-rows-[0fr] opacity-0'
              }`}
            >
              <div className="overflow-hidden">
                <div className="min-h-[96px] rounded-[13px] border border-dashed border-[#B85D3B]/45 bg-[#FAF2E2]/90 shadow-[inset_0_2px_8px_rgba(140,98,57,0.08)] sm:min-h-[64px]" />
              </div>
            </div>

            <div className="animate-filter-settle flex flex-col items-center justify-center rounded-[14px] border border-dashed border-[#D6C7B2] bg-[#FAF6EE] px-6 py-12 text-center">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EDE3D2] text-[#6E4A28]">
                <BookOpen className="h-5 w-5" aria-hidden="true" />
              </div>
              <p className="mt-3.5 text-sm font-semibold text-[#1F1B16]">Your study ledger is empty</p>
              <p className="mt-1.5 max-w-sm text-xs text-[#574E43] leading-relaxed">
                Log your first study session above to start building your timeline, or load sample records to explore the dashboard.
              </p>
              {onLoadSampleData && (
                <button
                  type="button"
                  onClick={onLoadSampleData}
                  className="mt-5 inline-flex min-h-[40px] items-center rounded-full border border-[#DFD3C0] bg-[#FFFDF9] px-5 py-2 text-xs font-semibold text-[#1F1B16] transition-all hover:border-[#8C6239]/55 hover:bg-[#F5EFE4] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C6239]"
                >
                  Load Sample Data
                </button>
              )}
            </div>
          </div>
        ) : filteredLogs.length === 0 ? (
          <div>
            <div
              ref={receivingSlotRef}
              aria-hidden="true"
              className={`grid transition-[grid-template-rows,opacity,margin] duration-[240ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                isReceivingSlotOpen
                  ? 'mb-3 grid-rows-[1fr] opacity-100'
                  : 'mb-0 grid-rows-[0fr] opacity-0'
              }`}
            >
              <div className="overflow-hidden">
                <div className="min-h-[96px] rounded-[13px] border border-dashed border-[#B85D3B]/45 bg-[#FAF2E2]/90 shadow-[inset_0_2px_8px_rgba(140,98,57,0.08)] sm:min-h-[64px]" />
              </div>
            </div>

            <div
              key={`empty-${filterSignature}`}
              className="animate-filter-settle rounded-[14px] border border-dashed border-[#D6C7B2] bg-[#FAF6EE] px-6 py-11 text-center"
            >
              <p className="text-sm font-semibold text-[#1F1B16]">No matching sessions found</p>
              <p className="mt-1.5 text-xs text-[#574E43]">
                Try broadening your search text, subject filter, or date range.
              </p>
              <button
                type="button"
                onClick={() => setFilters(INITIAL_FILTERS)}
                className="mt-4 inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[#DFD3C0] bg-[#FFFDF9] px-4 py-1.5 text-xs font-medium text-[#1F1B16] transition-colors hover:bg-[#F5EFE4]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset Filters
              </button>
            </div>
          </div>
        ) : (
          <div>
            {/* Desktop Column Header (>= 640px): exact 1.2fr 1fr 0.85fr 0.95fr 144px */}
            <div className="mb-2.5 hidden px-4 py-1.5 text-[11px] font-semibold tracking-wide text-[#73685B] sm:grid sm:grid-cols-[1.2fr_1fr_0.85fr_0.95fr_144px] sm:items-center sm:gap-3">
              <div>Date</div>
              <div>Subject</div>
              <div className="text-right">Duration</div>
              <div className="text-right">Confidence</div>
              <div className="text-right">Actions</div>
            </div>

            <div className="space-y-2.5 sm:space-y-3">
              {/* Smoothly Opening Top Row Slot (below column headers) for Incoming Paper Sheet */}
              <div
                ref={receivingSlotRef}
                aria-hidden="true"
                className={`grid transition-[grid-template-rows,opacity,margin] duration-[240ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  isReceivingSlotOpen
                    ? 'mb-2.5 grid-rows-[1fr] opacity-100 sm:mb-3'
                    : '!mt-0 mb-0 grid-rows-[0fr] opacity-0'
                }`}
              >
                <div className="overflow-hidden">
                  <div className="min-h-[112px] rounded-[13px] border border-dashed border-[#B85D3B]/45 bg-[#FAF2E2]/90 shadow-[inset_0_2px_8px_rgba(140,98,57,0.08)] sm:min-h-[64px]" />
                </div>
              </div>
              {filteredLogs.map((log, rowIndex) => {
                const isEditing = editingId === log.id;
                const isConfirmingDelete = pendingDeleteId === log.id;
                const isHighlighted = highlightedLogId === log.id;
                const relativeTag = formatRelativeDayTag(log.date);
                const subjectColor = getSubjectColor(log.subject);
                const alternatingCardBg =
                  rowIndex % 2 === 0 ? 'bg-[#FCF8F0]' : 'bg-[#F7F1E5]';

                if (isEditing) {
                  return (
                    <form
                      key={log.id}
                      onSubmit={(e) => handleSaveEdit(e, log.id)}
                      noValidate
                      className="space-y-3.5 rounded-[14px] border border-[#B85D3B]/35 bg-[#F8EAE3] p-4 sm:p-5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-[#9A4829]">
                          Editing Study Entry
                        </span>
                        <button
                          type="button"
                          onClick={cancelEditing}
                          className="text-xs font-medium text-[#574E43] hover:text-[#1F1B16]"
                        >
                          Cancel
                        </button>
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                        {/* Edit Date */}
                        <div className="group">
                          <label
                            htmlFor={`edit-date-${log.id}`}
                            className="block text-xs font-medium text-[#3A3229] transition-colors group-focus-within:text-[#B85D3B]"
                          >
                            Date
                          </label>
                          <div
                            key={editErrors.date ? `ed-date-${editShakeNonce}` : 'ed-date-ok'}
                            className={editErrors.date ? 'animate-validation-shake' : ''}
                          >
                            <input
                              id={`edit-date-${log.id}`}
                              type="date"
                              value={editDate}
                              max={getTodayDateString()}
                              onChange={(e) => {
                                setEditDate(e.target.value);
                                if (editErrors.date || editErrors.minutes) {
                                  setEditErrors((prev) => ({
                                    ...prev,
                                    date: undefined,
                                    minutes: undefined,
                                  }));
                                }
                              }}
                              className={`input-focus-glow mt-1 min-h-[40px] w-full rounded-[9px] border bg-[#FFFDF9] px-3 py-1.5 font-mono text-xs text-[#1F1B16] tabular-nums ${
                                editErrors.date
                                  ? 'input-focus-glow-error border-rose-500'
                                  : 'border-[#D8CEBE]'
                              }`}
                            />
                          </div>
                          {editErrors.date && (
                            <p role="alert" className="animate-error-fade mt-1 text-xs text-rose-600">
                              {editErrors.date}
                            </p>
                          )}
                        </div>

                        {/* Edit Subject */}
                        <div className="group">
                          <label
                            htmlFor={`edit-subject-${log.id}`}
                            className="block text-xs font-medium text-[#3A3229] transition-colors group-focus-within:text-[#B85D3B]"
                          >
                            Subject
                          </label>
                          <div
                            key={editErrors.subject ? `ed-subj-${editShakeNonce}` : 'ed-subj-ok'}
                            className={editErrors.subject ? 'animate-validation-shake' : ''}
                          >
                            <input
                              id={`edit-subject-${log.id}`}
                              type="text"
                              list={`subject-datalist-${log.id}`}
                              value={editSubject}
                              onChange={(e) => {
                                setEditSubject(e.target.value);
                                if (editErrors.subject) {
                                  setEditErrors((prev) => ({ ...prev, subject: undefined }));
                                }
                              }}
                              maxLength={50}
                              className={`input-focus-glow mt-1 min-h-[40px] w-full rounded-[9px] border bg-[#FFFDF9] px-3 py-1.5 text-xs text-[#1F1B16] ${
                                editErrors.subject
                                  ? 'input-focus-glow-error border-rose-500'
                                  : 'border-[#D8CEBE]'
                              }`}
                            />
                          </div>
                          <datalist id={`subject-datalist-${log.id}`}>
                            {subjectOptions.map((s) => (
                              <option key={s} value={s} />
                            ))}
                          </datalist>
                          {editErrors.subject && (
                            <p role="alert" className="animate-error-fade mt-1 text-xs text-rose-600">
                              {editErrors.subject}
                            </p>
                          )}
                        </div>

                        {/* Edit Minutes */}
                        <div className="group">
                          <label
                            htmlFor={`edit-minutes-${log.id}`}
                            className="block text-xs font-medium text-[#3A3229] transition-colors group-focus-within:text-[#B85D3B]"
                          >
                            Minutes studied
                          </label>
                          <div
                            key={editErrors.minutes ? `ed-min-${editShakeNonce}` : 'ed-min-ok'}
                            className={editErrors.minutes ? 'animate-validation-shake' : ''}
                          >
                            <input
                              id={`edit-minutes-${log.id}`}
                              type="number"
                              min="1"
                              max="720"
                              value={editMinutes}
                              onChange={(e) => {
                                setEditMinutes(e.target.value);
                                if (editErrors.minutes) {
                                  setEditErrors((prev) => ({ ...prev, minutes: undefined }));
                                }
                              }}
                              className={`input-focus-glow mt-1 min-h-[40px] w-full rounded-[9px] border bg-[#FFFDF9] px-3 py-1.5 font-mono text-xs text-[#1F1B16] tabular-nums ${
                                editErrors.minutes
                                  ? 'input-focus-glow-error border-rose-500'
                                  : 'border-[#D8CEBE]'
                              }`}
                            />
                          </div>
                          {editErrors.minutes && (
                            <p role="alert" className="animate-error-fade mt-1 text-xs text-rose-600">
                              {editErrors.minutes}
                            </p>
                          )}
                        </div>

                        {/* Edit Confidence — Sliding Glass Pill Selector */}
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="block text-xs font-medium text-[#3A3229]">
                              Confidence
                            </span>
                            <span
                              key={editConfidence}
                              className={`animate-label-slide font-mono text-[11px] font-semibold tabular-nums ${editConfidenceMeta.textClass}`}
                            >
                              {editConfidence}/5 · {CONFIDENCE_LABELS[editConfidence]}
                            </span>
                          </div>
                          <div
                            key={editErrors.confidence ? `ed-conf-${editShakeNonce}` : 'ed-conf-ok'}
                            className={`glass-segmented relative mt-1 grid grid-cols-5 gap-1 rounded-[10px] p-1 ${
                              editErrors.confidence ? 'animate-validation-shake border-rose-500/60' : ''
                            }`}
                          >
                            {/* Sliding Translucent Glass Active Pill */}
                            <span
                              aria-hidden="true"
                              className="pointer-events-none absolute top-1 bottom-1 left-1 rounded-[8px] transition-all duration-[280ms] ease-[cubic-bezier(0.22,1,0.36,1)]"
                              style={{
                                width: 'calc((100% - 8px) / 5)',
                                transform: `translateX(${(editConfidence - 1) * 100}%)`,
                                background: editConfidenceMeta.pillBg,
                                border: `1px solid ${editConfidenceMeta.pillBorder}`,
                                boxShadow:
                                  'inset 0 1px 0 rgba(255, 255, 255, 0.75), 0 3px 10px -4px rgba(72, 54, 34, 0.22)',
                              }}
                            />

                            {([1, 2, 3, 4, 5] as ConfidenceLevel[]).map((level) => {
                              const isSelected = editConfidence === level;
                              const isFilled = level <= editConfidence;
                              const starAnimClass = isSelected
                                ? level <= 2
                                  ? 'animate-star-tilt'
                                  : level === 3
                                    ? 'animate-star-mid'
                                    : 'animate-star-pop'
                                : '';

                              return (
                                <button
                                  key={level}
                                  type="button"
                                  onClick={() => {
                                    setEditConfidence(level);
                                    setEditConfidenceAnimNonce((n) => n + 1);
                                    if (editErrors.confidence) {
                                      setEditErrors((prev) => ({ ...prev, confidence: undefined }));
                                    }
                                  }}
                                  aria-pressed={isSelected}
                                  aria-label={`Set confidence to ${level} out of 5: ${CONFIDENCE_LABELS[level]}`}
                                  className={`relative z-10 flex min-h-[38px] flex-col items-center justify-center gap-0.5 rounded-[8px] transition-transform duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B85D3B] ${
                                    isSelected
                                      ? 'text-[#1F1B16]'
                                      : isFilled
                                        ? 'text-[#3A3229] hover:text-[#1F1B16]'
                                        : 'text-[#73685B] hover:text-[#3A3229]'
                                  }`}
                                >
                                  <Star
                                    key={
                                      isSelected
                                        ? `ed-star-${level}-${editConfidenceAnimNonce}`
                                        : `ed-star-${level}`
                                    }
                                    className={`h-3 w-3 transition-colors duration-200 ${
                                      isFilled
                                        ? `fill-current ${editConfidenceMeta.starClass}`
                                        : 'text-[#8C7F70]'
                                    } ${starAnimClass}`}
                                    aria-hidden="true"
                                  />
                                  <span className="font-mono text-[11px] font-semibold tabular-nums">
                                    {level}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                          {editErrors.confidence && (
                            <p role="alert" className="animate-error-fade mt-1 text-xs text-rose-600">
                              {editErrors.confidence}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                        <button
                          type="button"
                          onClick={cancelEditing}
                          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#D8CEBE] bg-[#FFFDF9] px-3.5 py-1.5 text-xs font-medium text-[#574E43] hover:bg-[#F5EFE4] whitespace-nowrap"
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                          Cancel
                        </button>
                        <button
                          type="submit"
                          style={{ background: 'linear-gradient(135deg, #B85D3B, #8C3F23)' }}
                          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-semibold text-white shadow-[0_4px_12px_rgba(184,93,59,0.22)] transition-all hover:brightness-110 active:scale-95 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B85D3B]"
                        >
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          Save Changes
                        </button>
                      </div>
                    </form>
                  );
                }

                return (
                  <article
                    key={log.id}
                    ref={(node) => {
                      if (node) {
                        rowRefs.current.set(log.id, node);
                      } else {
                        rowRefs.current.delete(log.id);
                      }
                    }}
                    className={`rounded-[13px] border border-[#E8DEC9] p-4 transition-[opacity,transform,background-color,border-color] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:border-[#CBB89D] hover:bg-[#F2E9D8] sm:px-4 sm:py-3.5 sm:grid sm:grid-cols-[1.2fr_1fr_0.85fr_0.95fr_144px] sm:items-center sm:gap-3 ${alternatingCardBg} ${
                      isHighlighted ? 'animate-row-receive' : ''
                    }`}
                  >
                    {/* Column 1 (1.2fr): Date */}
                    <div className="flex items-baseline justify-between gap-2 sm:block min-w-0">
                      <div className="truncate font-mono text-[13px] font-medium text-[#1F1B16] tabular-nums">
                        {formatDisplayDate(log.date)}
                      </div>
                      {relativeTag && (
                        <div className="text-[11px] text-[#73685B]">{relativeTag}</div>
                      )}
                    </div>

                    {/* Column 2 (1fr): Color-coded Subject Pill matching Zone 2 Charts */}
                    <div className="mt-2.5 flex min-w-0 items-center gap-2 sm:mt-0">
                      <span
                        className="inline-flex max-w-full items-center gap-1.5 truncate rounded-full border px-2.5 py-0.5 text-xs font-medium"
                        style={{
                          backgroundColor: `${subjectColor}1A`,
                          borderColor: `${subjectColor}4D`,
                          color: '#1F1B16',
                        }}
                      >
                        <span
                          aria-hidden="true"
                          className="h-1.5 w-1.5 shrink-0 rounded-full"
                          style={{ backgroundColor: subjectColor }}
                        />
                        <span className="truncate">{log.subject}</span>
                      </span>
                      {log.isSample && (
                        <span className="shrink-0 text-[10px] font-medium text-[#8C7F70]">Sample</span>
                      )}
                    </div>

                    {/* Mobile inline row for Duration & Confidence; Desktop Columns 3 & 4 */}
                    <div className="mt-3 flex items-center justify-between gap-4 border-t border-[#E8DEC9] pt-3 sm:contents">
                      {/* Column 3 (0.9fr): Duration */}
                      <div className="min-w-0 sm:text-right">
                        <span className="font-mono text-[13px] font-medium text-[#1F1B16] tabular-nums whitespace-nowrap">
                          {log.minutes} min
                        </span>
                        <span className="ml-1.5 font-mono text-[11px] text-[#73685B] tabular-nums sm:ml-0 sm:block">
                          {formatMinutesCompact(log.minutes)}
                        </span>
                      </div>

                      {/* Column 4 (0.9fr): Confidence */}
                      <div className="flex shrink-0 items-center gap-1.5 sm:justify-end">
                        <Star
                          className={`h-3.5 w-3.5 shrink-0 fill-current ${getConfidenceAccentClass(
                            log.confidence
                          )}`}
                          aria-hidden="true"
                        />
                        <span
                          className={`font-mono text-[13px] font-semibold tabular-nums whitespace-nowrap ${getConfidenceAccentClass(
                            log.confidence
                          )}`}
                        >
                          {log.confidence}/5
                        </span>
                        <span className="text-xs text-[#574E43] sm:hidden">
                          · {CONFIDENCE_LABELS[log.confidence]}
                        </span>
                      </div>
                    </div>

                    {/* Column 5 (144px): Actions — justify-self-end on desktop, full-width 2-col on mobile (< 640px) */}
                    <div className="mt-3.5 w-full sm:mt-0 sm:flex sm:w-auto sm:justify-self-end sm:justify-end">
                      {isConfirmingDelete ? (
                        <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:items-center sm:gap-1.5">
                          <button
                            type="button"
                            onClick={() => confirmDeleteWithTransition(log.id)}
                            className="inline-flex min-h-[38px] w-full items-center justify-center rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white transition-all hover:bg-rose-700 active:scale-95 whitespace-nowrap sm:min-h-[32px] sm:w-auto"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setPendingDeleteId(null)}
                            className="inline-flex min-h-[38px] w-full items-center justify-center rounded-lg border border-[#DFD3C0] bg-[#FFFDF9] px-2.5 py-1 text-xs font-medium text-[#574E43] transition-colors hover:bg-[#EFE6D5] whitespace-nowrap sm:min-h-[32px] sm:w-auto"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:items-center sm:gap-1.5">
                          <button
                            type="button"
                            onClick={() => startEditing(log)}
                            aria-label={`Edit ${log.subject} session on ${log.date}`}
                            className="inline-flex min-h-[40px] w-full items-center justify-center gap-1 rounded-lg border border-[#DFD3C0] bg-[#FFFDF9] px-2.5 py-1.5 text-xs font-medium text-[#3A3229] transition-all hover:border-[#8C6239]/45 hover:bg-[#EFE6D5] hover:text-[#1F1B16] active:scale-95 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C6239] sm:min-h-[32px] sm:w-auto sm:px-2"
                          >
                            <Pencil className="h-3 w-3 shrink-0" aria-hidden="true" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(null);
                              setPendingDeleteId(log.id);
                            }}
                            aria-label={`Delete ${log.subject} session on ${log.date}`}
                            className="inline-flex min-h-[40px] w-full items-center justify-center gap-1 rounded-lg border border-[#DFD3C0] bg-[#FFFDF9] px-2.5 py-1.5 text-xs font-medium text-[#3A3229] transition-all hover:border-rose-400 hover:bg-rose-50 hover:text-rose-700 active:scale-95 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 sm:min-h-[32px] sm:w-auto sm:px-2"
                          >
                            <Trash2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                            <span>Delete</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
