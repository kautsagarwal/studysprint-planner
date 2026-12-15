import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Check, Pencil, RotateCcw, Search, Star, Trash2, X } from 'lucide-react';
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
  listTopRef?: React.RefObject<HTMLDivElement | null>;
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
 * - Surface: High-contrast neutral stone-slate (#1C202B) topped with 2.5px Soft Gold/Sand bar (#EAB308)
 * - Scannable ledger with alternating row surfaces (#161923 and #1A1E29), hairline dividers,
 *   and distinct color-coded subject pills matching Zone 2 analytics charts
 * - Exact desktop grid: 1.2fr 1fr 0.9fr 0.9fr 140px; align-items: center; gap: 12px;
 * - Mobile (< 640px): stacked cards with full-width Edit and Delete buttons
 * - FLIP row slide-down + 1.2s emerald/indigo border shimmer on newly landed/edited rows
 */
export function StudyHistoryList({
  logs,
  highlightedLogId = null,
  listTopRef,
  onUpdateLog,
  onDeleteLog,
  onLoadSampleData,
}: StudyHistoryListProps) {
  const [filters, setFilters] = useState<FilterCriteria>(INITIAL_FILTERS);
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

  const hasActiveFilters =
    filters.search.trim() !== '' ||
    filters.subject !== 'ALL' ||
    filters.startDate !== '' ||
    filters.endDate !== '';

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
    if (level <= 2) return 'text-[#F59E0B]';
    if (level === 3) return 'text-[#06B6D4]';
    return 'text-[#10B981]';
  };

  // Semantic sliding glass pill styling for inline Edit Confidence selector
  const editConfidenceMeta =
    editConfidence <= 2
      ? {
          textClass: editConfidence === 1 ? 'text-[#FB7185]' : 'text-[#F59E0B]',
          pillBg:
            editConfidence === 1
              ? 'linear-gradient(135deg, rgba(251, 113, 133, 0.28), rgba(245, 158, 11, 0.2))'
              : 'linear-gradient(135deg, rgba(245, 158, 11, 0.28), rgba(251, 113, 133, 0.16))',
          pillBorder:
            editConfidence === 1 ? 'rgba(251, 113, 133, 0.5)' : 'rgba(245, 158, 11, 0.5)',
          starClass: editConfidence === 1 ? 'text-[#FB7185]' : 'text-[#F59E0B]',
        }
      : editConfidence === 3
        ? {
            textClass: 'text-[#06B6D4]',
            pillBg: 'linear-gradient(135deg, rgba(6, 182, 212, 0.26), rgba(14, 165, 233, 0.18))',
            pillBorder: 'rgba(6, 182, 212, 0.5)',
            starClass: 'text-[#06B6D4]',
          }
        : {
            textClass: 'text-[#10B981]',
            pillBg: 'linear-gradient(135deg, rgba(16, 185, 129, 0.26), rgba(20, 184, 166, 0.18))',
            pillBorder: 'rgba(16, 185, 129, 0.5)',
            starClass: 'text-[#10B981]',
          };

  return (
    <section
      aria-labelledby="saved-history-heading"
      className="surface-card surface-card-lift relative overflow-hidden rounded-[18px] bg-[#1C202B] p-5 sm:p-6"
    >
      {/* Zone 3 Accent Bar: 2.5px Soft Gold / Sand */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-[2.5px] bg-[#EAB308]"
      />

      {/* Header */}
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-white/[0.07] pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 id="saved-history-heading" className="text-base font-semibold text-white">
              Saved Study History
            </h2>
            <span className="text-[11px] font-medium text-[#EAB308]">Ledger</span>
          </div>
          <p className="mt-0.5 text-xs text-slate-400">
            Sorted newest first. Search, filter, edit, or delete any study record.
          </p>
        </div>
        <span className="font-mono text-xs text-slate-400 tabular-nums">
          Showing {filteredLogs.length} of {logs.length} {logs.length === 1 ? 'entry' : 'entries'}
        </span>
      </div>

      {/* F4 — Filter and Search Controls */}
      <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-12">
        {/* 1. Search Box */}
        <div className="relative sm:col-span-2 xl:col-span-4">
          <label htmlFor="history-search" className="sr-only">
            Search logs by subject or confidence
          </label>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            id="history-search"
            type="text"
            placeholder="Search subject or rating..."
            value={filters.search}
            onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value }))}
            className="input-focus-glow min-h-[40px] w-full rounded-[10px] border border-white/[0.08] bg-[#13161F] py-2 pl-9 pr-3 text-sm text-slate-100 placeholder:text-slate-500"
          />
        </div>

        {/* 2. Subject Category Dropdown */}
        <div className="xl:col-span-3">
          <label htmlFor="history-subject-filter" className="sr-only">
            Filter by subject
          </label>
          <select
            id="history-subject-filter"
            value={filters.subject}
            onChange={(e) => setFilters((prev) => ({ ...prev, subject: e.target.value }))}
            className="input-focus-glow min-h-[40px] w-full rounded-[10px] border border-white/[0.08] bg-[#13161F] px-3 py-2 text-sm text-slate-100"
          >
            <option value="ALL" className="bg-[#13161F]">
              All Subjects
            </option>
            {subjectOptions.map((subject) => (
              <option key={subject} value={subject} className="bg-[#13161F]">
                {subject}
              </option>
            ))}
          </select>
        </div>

        {/* 3. Date Range Filter (Start & End Date) */}
        <div className="grid grid-cols-2 gap-2 sm:col-span-2 xl:col-span-4">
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
              className="input-focus-glow min-h-[40px] w-full rounded-[10px] border border-white/[0.08] bg-[#13161F] px-2.5 py-2 font-mono text-xs text-slate-100 tabular-nums"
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
              className="input-focus-glow min-h-[40px] w-full rounded-[10px] border border-white/[0.08] bg-[#13161F] px-2.5 py-2 font-mono text-xs text-slate-100 tabular-nums"
            />
          </div>
        </div>

        {/* Reset Filters Button */}
        <div className="xl:col-span-1">
          <button
            type="button"
            onClick={() => setFilters(INITIAL_FILTERS)}
            disabled={!hasActiveFilters}
            title="Reset all filters"
            className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-[10px] border border-white/[0.08] bg-[#13161F] px-3 py-2 text-xs font-medium text-slate-300 transition-colors hover:border-white/20 hover:text-white disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="xl:sr-only">Reset Filters</span>
          </button>
        </div>
      </div>

      {/* Active Filter Status */}
      {hasActiveFilters && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
          <span>
            Active filters applied
            {filters.startDate ? ` · From ${formatDisplayDate(filters.startDate)}` : ''}
            {filters.endDate ? ` · To ${formatDisplayDate(filters.endDate)}` : ''}
          </span>
          <button
            type="button"
            onClick={() => setFilters(INITIAL_FILTERS)}
            className="font-medium text-[#EAB308] hover:text-amber-300 underline underline-offset-2"
          >
            Reset Filters
          </button>
        </div>
      )}

      {/* F2 & F3 — Scannable Ledger */}
      <div ref={listTopRef} className="mt-5">
        {logs.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-[14px] border border-dashed border-white/[0.08] bg-[#161923] px-6 py-11 text-center">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EAB308]/12 text-[#EAB308]">
              <BookOpen className="h-5 w-5" aria-hidden="true" />
            </div>
            <p className="mt-3 text-sm font-semibold text-slate-200">Your study ledger is empty</p>
            <p className="mt-1 max-w-sm text-xs text-slate-400">
              Log your first study session on the left to start building your timeline, or load sample records to preview the ledger.
            </p>
            {onLoadSampleData && (
              <button
                type="button"
                onClick={onLoadSampleData}
                className="mt-4 inline-flex min-h-[38px] items-center rounded-full border border-[#EAB308]/35 bg-[#EAB308]/12 px-4 py-1.5 text-xs font-medium text-amber-200 transition-colors hover:bg-[#EAB308]/20"
              >
                Load Sample Study Logs
              </button>
            )}
          </div>
        ) : filteredLogs.length === 0 ? (
          <div className="rounded-[14px] border border-dashed border-white/[0.08] bg-[#161923] px-6 py-10 text-center">
            <p className="text-sm font-semibold text-slate-200">No matching sessions found</p>
            <p className="mt-1 text-xs text-slate-400">
              Try broadening your search text, subject filter, or date range.
            </p>
            <button
              type="button"
              onClick={() => setFilters(INITIAL_FILTERS)}
              className="mt-4 inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-white/[0.1] bg-[#1C202B] px-4 py-1.5 text-xs font-medium text-slate-100 transition-colors hover:bg-white/[0.08]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="overflow-hidden sm:rounded-[12px] sm:border sm:border-white/[0.06]">
            {/* Desktop Column Header (>= 640px): exact 1.2fr 1fr 0.85fr 0.95fr 144px */}
            <div className="hidden border-b border-white/[0.07] bg-[#141720] px-4 py-2.5 text-[11px] font-medium tracking-wide text-slate-400 sm:grid sm:grid-cols-[1.2fr_1fr_0.85fr_0.95fr_144px] sm:items-center sm:gap-3">
              <div>Date</div>
              <div>Subject</div>
              <div className="text-right">Duration</div>
              <div className="text-right">Confidence</div>
              <div className="text-right">Actions</div>
            </div>

            <div className="space-y-3 sm:space-y-0 sm:divide-y sm:divide-white/[0.06]">
              {filteredLogs.map((log, rowIndex) => {
                const isEditing = editingId === log.id;
                const isConfirmingDelete = pendingDeleteId === log.id;
                const isHighlighted = highlightedLogId === log.id;
                const relativeTag = formatRelativeDayTag(log.date);
                const subjectColor = getSubjectColor(log.subject);
                const alternatingRowBg =
                  rowIndex % 2 === 0 ? 'sm:bg-[#161923]' : 'sm:bg-[#1A1E29]';

                if (isEditing) {
                  return (
                    <form
                      key={log.id}
                      onSubmit={(e) => handleSaveEdit(e, log.id)}
                      noValidate
                      className="space-y-3 rounded-[12px] border border-[#6366F1]/40 bg-[#12151E] p-4 sm:rounded-none sm:border-0"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-indigo-300">
                          Editing Study Entry
                        </span>
                        <button
                          type="button"
                          onClick={cancelEditing}
                          className="text-xs text-slate-400 hover:text-slate-200"
                        >
                          Cancel
                        </button>
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                        {/* Edit Date */}
                        <div className="group">
                          <label
                            htmlFor={`edit-date-${log.id}`}
                            className="block text-xs font-medium text-slate-300 transition-colors group-focus-within:text-indigo-300"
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
                              className={`input-focus-glow mt-1 min-h-[40px] w-full rounded-[9px] border bg-[#0D0F14] px-3 py-1.5 font-mono text-xs text-slate-100 tabular-nums ${
                                editErrors.date
                                  ? 'input-focus-glow-error border-rose-500/80'
                                  : 'border-white/[0.08]'
                              }`}
                            />
                          </div>
                          {editErrors.date && (
                            <p role="alert" className="animate-error-fade mt-1 text-xs text-rose-400">
                              {editErrors.date}
                            </p>
                          )}
                        </div>

                        {/* Edit Subject */}
                        <div className="group">
                          <label
                            htmlFor={`edit-subject-${log.id}`}
                            className="block text-xs font-medium text-slate-300 transition-colors group-focus-within:text-indigo-300"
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
                              className={`input-focus-glow mt-1 min-h-[40px] w-full rounded-[9px] border bg-[#0D0F14] px-3 py-1.5 text-xs text-slate-100 ${
                                editErrors.subject
                                  ? 'input-focus-glow-error border-rose-500/80'
                                  : 'border-white/[0.08]'
                              }`}
                            />
                          </div>
                          <datalist id={`subject-datalist-${log.id}`}>
                            {subjectOptions.map((s) => (
                              <option key={s} value={s} />
                            ))}
                          </datalist>
                          {editErrors.subject && (
                            <p role="alert" className="animate-error-fade mt-1 text-xs text-rose-400">
                              {editErrors.subject}
                            </p>
                          )}
                        </div>

                        {/* Edit Minutes */}
                        <div className="group">
                          <label
                            htmlFor={`edit-minutes-${log.id}`}
                            className="block text-xs font-medium text-slate-300 transition-colors group-focus-within:text-indigo-300"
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
                              className={`input-focus-glow mt-1 min-h-[40px] w-full rounded-[9px] border bg-[#0D0F14] px-3 py-1.5 font-mono text-xs text-slate-100 tabular-nums ${
                                editErrors.minutes
                                  ? 'input-focus-glow-error border-rose-500/80'
                                  : 'border-white/[0.08]'
                              }`}
                            />
                          </div>
                          {editErrors.minutes && (
                            <p role="alert" className="animate-error-fade mt-1 text-xs text-rose-400">
                              {editErrors.minutes}
                            </p>
                          )}
                        </div>

                        {/* Edit Confidence — Sliding Glass Pill Selector */}
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="block text-xs font-medium text-slate-300">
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
                                  'inset 0 1px 0 rgba(255, 255, 255, 0.2), 0 4px 12px -4px rgba(0, 0, 0, 0.55)',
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
                                  className={`relative z-10 flex min-h-[38px] flex-col items-center justify-center gap-0.5 rounded-[8px] transition-transform duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-300 ${
                                    isSelected
                                      ? 'text-white'
                                      : isFilled
                                        ? 'text-slate-200 hover:text-white'
                                        : 'text-slate-500 hover:text-slate-300'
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
                                        : 'text-slate-500'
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
                            <p role="alert" className="animate-error-fade mt-1 text-xs text-rose-400">
                              {editErrors.confidence}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                        <button
                          type="button"
                          onClick={cancelEditing}
                          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-white/[0.1] px-3.5 py-1.5 text-xs font-medium text-slate-300 hover:bg-white/[0.06] whitespace-nowrap"
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                          Cancel
                        </button>
                        <button
                          type="submit"
                          style={{ background: 'linear-gradient(135deg, #0284C7, #0D9488)' }}
                          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-semibold text-white shadow-[0_4px_12px_rgba(13,148,136,0.22)] transition-all hover:brightness-110 hover:shadow-[0_4px_16px_rgba(20,184,166,0.28)] active:scale-95 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-300"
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
                    className={`rounded-[12px] border border-white/[0.08] bg-[#161923] p-4 transition-colors sm:rounded-none sm:border-0 sm:px-4 sm:py-3.5 sm:hover:bg-[#222736] sm:grid sm:grid-cols-[1.2fr_1fr_0.85fr_0.95fr_144px] sm:items-center sm:gap-3 ${alternatingRowBg} ${
                      isHighlighted ? 'animate-row-landing' : ''
                    }`}
                  >
                    {/* Column 1 (1.2fr): Date */}
                    <div className="flex items-baseline justify-between gap-2 sm:block min-w-0">
                      <div className="truncate font-mono text-[13px] font-medium text-slate-200 tabular-nums">
                        {formatDisplayDate(log.date)}
                      </div>
                      {relativeTag && (
                        <div className="text-[11px] text-slate-400">{relativeTag}</div>
                      )}
                    </div>

                    {/* Column 2 (1fr): Color-coded Subject Pill matching Zone 2 Charts */}
                    <div className="mt-2.5 flex min-w-0 items-center gap-2 sm:mt-0">
                      <span
                        className="inline-flex max-w-full items-center gap-1.5 truncate rounded-full border px-2.5 py-0.5 text-xs font-medium"
                        style={{
                          backgroundColor: `${subjectColor}1A`,
                          borderColor: `${subjectColor}4D`,
                          color: '#F8FAFC',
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
                        <span className="shrink-0 text-[10px] text-slate-500">Sample</span>
                      )}
                    </div>

                    {/* Mobile inline row for Duration & Confidence; Desktop Columns 3 & 4 */}
                    <div className="mt-3 flex items-center justify-between gap-4 border-t border-white/[0.07] pt-3 sm:contents">
                      {/* Column 3 (0.9fr): Duration */}
                      <div className="min-w-0 sm:text-right">
                        <span className="font-mono text-[13px] font-medium text-slate-100 tabular-nums whitespace-nowrap">
                          {log.minutes} min
                        </span>
                        <span className="ml-1.5 font-mono text-[11px] text-slate-400 tabular-nums sm:ml-0 sm:block">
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
                        <span className="text-xs text-slate-400 sm:hidden">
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
                            onClick={() => {
                              onDeleteLog(log.id);
                              setPendingDeleteId(null);
                            }}
                            className="inline-flex min-h-[38px] w-full items-center justify-center rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white transition-all hover:bg-rose-500 active:scale-95 whitespace-nowrap sm:min-h-[32px] sm:w-auto"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setPendingDeleteId(null)}
                            className="inline-flex min-h-[38px] w-full items-center justify-center rounded-lg border border-white/[0.1] px-2.5 py-1 text-xs font-medium text-slate-300 transition-colors hover:bg-white/[0.06] whitespace-nowrap sm:min-h-[32px] sm:w-auto"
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
                            className="inline-flex min-h-[40px] w-full items-center justify-center gap-1 rounded-lg border border-white/[0.1] bg-[#1C202B] px-2.5 py-1.5 text-xs font-medium text-slate-200 transition-all hover:border-white/25 hover:bg-white/[0.08] hover:text-white active:scale-95 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 sm:min-h-[32px] sm:w-auto sm:bg-transparent sm:px-2"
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
                            className="inline-flex min-h-[40px] w-full items-center justify-center gap-1 rounded-lg border border-white/[0.1] bg-[#1C202B] px-2.5 py-1.5 text-xs font-medium text-slate-200 transition-all hover:border-rose-400/50 hover:bg-rose-500/15 hover:text-rose-200 active:scale-95 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 sm:min-h-[32px] sm:w-auto sm:bg-transparent sm:px-2"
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
