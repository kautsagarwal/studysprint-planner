import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, PlusCircle, Star } from 'lucide-react';
import {
  COMMON_SUBJECTS,
  CONFIDENCE_LABELS,
  ConfidenceLevel,
  CUSTOM_SUBJECT_COLOR,
  getSubjectColor,
  StudyLog,
  ValidationErrors,
} from '../types/study';
import { getTodayDateString } from '../utils/dateUtils';
import { validateStudyEntry } from '../utils/studyAnalytics';

interface StudyEntryFormProps {
  existingLogs: StudyLog[];
  onAddLog: (entry: Omit<StudyLog, 'id' | 'createdAt'>, originRect?: DOMRect | null) => void;
  prefillSubject?: string | null;
  onPrefillConsumed?: () => void;
  formRef?: React.RefObject<HTMLDivElement | null>;
}

const CUSTOM_OPTION = '__CUSTOM__';

/**
 * F1 — Zone 1: Log Study Session Card (Action Zone)
 * - Surface: Soft terracotta-sand paper wash (#F8EAE3) topped with 2.5px Terracotta hairline
 * - Recessed warm ivory input fields (#FFFDF9) with crisp terracotta focus halo
 * - Subject dropdown includes "Other (Custom)" revealing inline text input
 * - Primary "Save Study Entry" button triggers floating papyrus page glide into Saved Study History
 */
export function StudyEntryForm({
  existingLogs,
  onAddLog,
  prefillSubject,
  onPrefillConsumed,
  formRef,
}: StudyEntryFormProps) {
  const [date, setDate] = useState<string>(getTodayDateString());
  const [subjectChoice, setSubjectChoice] = useState<string>('Maths');
  const [customSubject, setCustomSubject] = useState<string>('');
  const [minutes, setMinutes] = useState<string>('45');
  const [confidence, setConfidence] = useState<ConfidenceLevel | null>(4);
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [justSaved, setJustSaved] = useState(false);

  // Micro-interaction triggers
  const [bouncingPreset, setBouncingPreset] = useState<number | null>(null);
  const [minutesPulseKey, setMinutesPulseKey] = useState<number>(0);
  const [confidenceAnimNonce, setConfidenceAnimNonce] = useState<number>(0);
  const [shakeNonce, setShakeNonce] = useState<number>(0);
  const [isCondensing, setIsCondensing] = useState<boolean>(false);

  const [subjectMenuOpen, setSubjectMenuOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState<number>(0);

  const localFormCardRef = useRef<HTMLElement | null>(null);
  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const triggerBtnRef = useRef<HTMLButtonElement | null>(null);
  const customInputRef = useRef<HTMLInputElement | null>(null);
  const savedNoteTimerRef = useRef<number | null>(null);
  const savedShowTimerRef = useRef<number | null>(null);
  const condenseTimerRef = useRef<number | null>(null);

  const allSubjectOptions: readonly string[] = [...COMMON_SUBJECTS, CUSTOM_OPTION];

  useEffect(() => {
    return () => {
      if (savedNoteTimerRef.current) window.clearTimeout(savedNoteTimerRef.current);
      if (savedShowTimerRef.current) window.clearTimeout(savedShowTimerRef.current);
      if (condenseTimerRef.current) window.clearTimeout(condenseTimerRef.current);
    };
  }, []);

  // Close custom subject dropdown on outside click
  useEffect(() => {
    if (!subjectMenuOpen) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setSubjectMenuOpen(false);
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [subjectMenuOpen]);

  // Sync subject prefill when user clicks "Revise [Subject]" from F6 Smart Alerts
  useEffect(() => {
    if (!prefillSubject) return;
    const isCommon = (COMMON_SUBJECTS as readonly string[]).includes(prefillSubject);
    if (isCommon) {
      setSubjectChoice(prefillSubject);
      setCustomSubject('');
    } else {
      setSubjectChoice(CUSTOM_OPTION);
      setCustomSubject(prefillSubject);
    }
    setDate(getTodayDateString());
    setErrors({});
    onPrefillConsumed?.();
  }, [prefillSubject, onPrefillConsumed]);

  const resolvedSubject = subjectChoice === CUSTOM_OPTION ? customSubject : subjectChoice;

  const recentSubjects = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    for (const log of existingLogs) {
      const trimmed = log.subject.trim();
      if (!trimmed) continue;
      const key = trimmed.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        list.push(trimmed);
        if (list.length >= 4) break;
      }
    }
    return list;
  }, [existingLogs]);

  const handlePickRecentSubject = (subj: string) => {
    const isCommon = (COMMON_SUBJECTS as readonly string[]).includes(subj);
    if (isCommon) {
      setSubjectChoice(subj);
      setCustomSubject('');
    } else {
      setSubjectChoice(CUSTOM_OPTION);
      setCustomSubject(subj);
    }
    setSubjectMenuOpen(false);
    if (errors.subject) setErrors((prev) => ({ ...prev, subject: undefined }));
  };

  const selectedSubjectColor =
    subjectChoice === CUSTOM_OPTION ? CUSTOM_SUBJECT_COLOR : getSubjectColor(subjectChoice);

  const selectedSubjectLabel =
    subjectChoice === CUSTOM_OPTION ? 'Other (Custom)' : subjectChoice;

  const handleSelectSubjectOption = (optionValue: string) => {
    setSubjectChoice(optionValue);
    setSubjectMenuOpen(false);
    if (errors.subject) setErrors((prev) => ({ ...prev, subject: undefined }));
    if (optionValue === CUSTOM_OPTION) {
      window.requestAnimationFrame(() => {
        customInputRef.current?.focus();
      });
    } else {
      triggerBtnRef.current?.focus();
    }
  };

  const handleDropdownKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'Escape') {
      if (subjectMenuOpen) {
        e.preventDefault();
        setSubjectMenuOpen(false);
        triggerBtnRef.current?.focus();
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!subjectMenuOpen) {
        const currentIdx = Math.max(0, allSubjectOptions.indexOf(subjectChoice));
        setHighlightedIndex(currentIdx);
        setSubjectMenuOpen(true);
      } else {
        setHighlightedIndex((prev) => (prev + 1) % allSubjectOptions.length);
      }
      return;
    }

    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!subjectMenuOpen) {
        const currentIdx = Math.max(0, allSubjectOptions.indexOf(subjectChoice));
        setHighlightedIndex(currentIdx);
        setSubjectMenuOpen(true);
      } else {
        setHighlightedIndex(
          (prev) => (prev - 1 + allSubjectOptions.length) % allSubjectOptions.length
        );
      }
      return;
    }

    if (e.key === 'Enter' || e.key === ' ') {
      if (subjectMenuOpen) {
        e.preventDefault();
        const option = allSubjectOptions[highlightedIndex];
        if (option) handleSelectSubjectOption(option);
      } else if (e.key === ' ') {
        e.preventDefault();
        const currentIdx = Math.max(0, allSubjectOptions.indexOf(subjectChoice));
        setHighlightedIndex(currentIdx);
        setSubjectMenuOpen(true);
      }
    }
  };

  const handlePresetMinutes = (preset: number) => {
    setMinutes(String(preset));
    if (errors.minutes) setErrors((prev) => ({ ...prev, minutes: undefined }));
    setBouncingPreset(null);
    window.requestAnimationFrame(() => {
      setBouncingPreset(preset);
      setMinutesPulseKey((k) => k + 1);
    });
    window.setTimeout(() => {
      setBouncingPreset((curr) => (curr === preset ? null : curr));
    }, 260);
  };

  const handleSelectConfidence = (level: ConfidenceLevel) => {
    setConfidence(level);
    setConfidenceAnimNonce((n) => n + 1);
    if (errors.confidence) setErrors((prev) => ({ ...prev, confidence: undefined }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const result = validateStudyEntry(
      {
        date,
        subject: resolvedSubject,
        minutes,
        confidence,
      },
      { existingLogs }
    );

    if (!result.valid || !result.normalized) {
      setErrors(result.errors);
      setJustSaved(false);
      setShakeNonce((n) => n + 1);
      return;
    }

    const formRect =
      (formRef?.current ?? localFormCardRef.current)?.getBoundingClientRect() ?? null;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!prefersReducedMotion) {
      if (condenseTimerRef.current) window.clearTimeout(condenseTimerRef.current);
      setIsCondensing(false);
      window.requestAnimationFrame(() => {
        setIsCondensing(true);
      });
      condenseTimerRef.current = window.setTimeout(() => {
        setIsCondensing(false);
      }, 370);
    }

    onAddLog(result.normalized, formRect);

    setErrors({});
    setJustSaved(false);
    setMinutes('45');
    setDate(getTodayDateString());
    if (subjectChoice === CUSTOM_OPTION) {
      setCustomSubject('');
      setSubjectChoice('Maths');
    }

    if (savedShowTimerRef.current) window.clearTimeout(savedShowTimerRef.current);
    if (savedNoteTimerRef.current) window.clearTimeout(savedNoteTimerRef.current);

    if (prefersReducedMotion) {
      setJustSaved(true);
      savedNoteTimerRef.current = window.setTimeout(() => setJustSaved(false), 2600);
    } else {
      savedShowTimerRef.current = window.setTimeout(() => {
        setJustSaved(true);
        savedNoteTimerRef.current = window.setTimeout(() => setJustSaved(false), 2600);
      }, 690);
    }
  };

  // Semantic confidence styling tuned for warm papyrus (1–2 Amber/Rose, 3 Botanical Olive, 4–5 Forest Emerald)
  const confidenceMeta =
    confidence === null
      ? {
          textClass: 'text-[#73685B]',
          pillBg: 'rgba(184, 93, 59, 0.14)',
          pillBorder: 'rgba(184, 93, 59, 0.35)',
          starClass: 'text-[#73685B]',
        }
      : confidence <= 2
        ? {
            textClass: confidence === 1 ? 'text-rose-700' : 'text-amber-700',
            pillBg:
              confidence === 1
                ? 'linear-gradient(135deg, rgba(244, 63, 94, 0.18), rgba(245, 158, 11, 0.14))'
                : 'linear-gradient(135deg, rgba(245, 158, 11, 0.22), rgba(217, 119, 6, 0.14))',
            pillBorder:
              confidence === 1 ? 'rgba(225, 29, 72, 0.42)' : 'rgba(217, 119, 6, 0.48)',
            starClass: confidence === 1 ? 'text-rose-600' : 'text-amber-600',
          }
        : confidence === 3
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

  return (
    <section
      ref={(node) => {
        localFormCardRef.current = node;
        if (formRef && 'current' in formRef) {
          (formRef as React.MutableRefObject<HTMLDivElement | null>).current =
            node as HTMLDivElement | null;
        }
      }}
      aria-labelledby="add-entry-heading"
      className={`surface-card relative z-20 overflow-visible rounded-[18px] !border-[#B85D3B]/28 bg-[#F8EAE3] p-5 sm:p-7 ${
        isCondensing ? 'animate-form-condense' : 'surface-card-lift'
      }`}
    >
      {/* Zone 1 Accent Bar: 2.5px Terracotta / Burnt Sienna signaling active input */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden rounded-[18px]"
      >
        <div
          className="absolute inset-x-0 top-0 h-[2.5px]"
          style={{ background: 'linear-gradient(90deg, #B85D3B, #9A4829)' }}
        />
      </div>

      <div className="border-b border-[#EBD6CA] pb-4 sm:pb-5">
        <h2 id="add-entry-heading" className="text-base font-semibold text-[#1F1B16]">
          Log Study Session
        </h2>
        <p className="mt-1.5 text-xs text-[#574E43] leading-relaxed">
          Record a session to recalculate your weekly goal, charts, and revision alerts immediately.
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4 sm:mt-6 sm:space-y-5">
        {/* Field 1: Date */}
        <div className="group">
          <label
            htmlFor="entry-date"
            className="block text-sm font-medium text-[#3A3229] transition-colors duration-200 group-focus-within:text-[#9A4829]"
          >
            Date
          </label>
          <div
            key={errors.date ? `date-err-${shakeNonce}` : 'date-ok'}
            className={errors.date ? 'animate-validation-shake' : ''}
          >
            <input
              id="entry-date"
              type="date"
              value={date}
              max={getTodayDateString()}
              onChange={(e) => {
                setDate(e.target.value);
                if (errors.date || errors.minutes) {
                  setErrors((prev) => ({ ...prev, date: undefined, minutes: undefined }));
                }
              }}
              aria-invalid={Boolean(errors.date)}
              aria-describedby={errors.date ? 'entry-date-error' : undefined}
              className={`input-focus-glow mt-1.5 w-full min-h-[44px] rounded-[11px] border bg-[#FFFDF9] px-3.5 py-2.5 font-mono text-sm text-[#1F1B16] tabular-nums ${
                errors.date ? 'input-focus-glow-error border-rose-500' : 'border-[#D8CEBE]'
              }`}
            />
          </div>
          {errors.date && (
            <p
              id="entry-date-error"
              role="alert"
              className="animate-error-fade mt-1.5 text-xs font-medium text-rose-600"
            >
              {errors.date}
            </p>
          )}
        </div>

        {/* Field 2: Subject (Custom Frosted-Ivory Dropdown + Other (Custom) inline input) */}
        <div className="group">
          <label
            id="entry-subject-label"
            htmlFor="entry-subject"
            className="block text-sm font-medium text-[#3A3229] transition-colors duration-200 group-focus-within:text-[#9A4829]"
          >
            Subject
          </label>
          <div
            key={errors.subject ? `subject-err-${shakeNonce}` : 'subject-ok'}
            className={errors.subject ? 'animate-validation-shake' : ''}
          >
            <div ref={dropdownRef} className="relative mt-1.5">
              <button
                ref={triggerBtnRef}
                id="entry-subject"
                type="button"
                role="combobox"
                aria-labelledby="entry-subject-label"
                aria-haspopup="listbox"
                aria-expanded={subjectMenuOpen}
                aria-controls="subject-listbox"
                aria-invalid={Boolean(errors.subject)}
                aria-describedby={errors.subject ? 'entry-subject-error' : undefined}
                onClick={() => {
                  const currentIdx = Math.max(0, allSubjectOptions.indexOf(subjectChoice));
                  setHighlightedIndex(currentIdx);
                  setSubjectMenuOpen((open) => !open);
                }}
                onKeyDown={handleDropdownKeyDown}
                className={`input-focus-glow flex min-h-[44px] w-full items-center justify-between gap-2 rounded-[11px] border bg-[#FFFDF9] px-3.5 py-2.5 text-left text-sm text-[#1F1B16] transition-colors ${
                  errors.subject
                    ? 'input-focus-glow-error border-rose-500'
                    : subjectMenuOpen
                      ? 'border-[#B85D3B] shadow-[0_0_0_3px_rgba(184,93,59,0.16)]'
                      : 'border-[#D8CEBE] hover:border-[#B8AA96]'
                }`}
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <span
                    aria-hidden="true"
                    className="h-2.5 w-2.5 shrink-0 rounded-full ring-2 ring-[#1F1B16]/10"
                    style={{ backgroundColor: selectedSubjectColor }}
                  />
                  <span
                    className={`truncate ${
                      subjectChoice === CUSTOM_OPTION ? 'font-semibold text-[#4A5940]' : 'text-[#1F1B16]'
                    }`}
                  >
                    {selectedSubjectLabel}
                  </span>
                </span>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-[#73685B] transition-transform duration-200 ${
                    subjectMenuOpen ? 'rotate-180 text-[#B85D3B]' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>

              {/* Custom Frosted-Ivory Dropdown Popover */}
              <ul
                id="subject-listbox"
                role="listbox"
                aria-labelledby="entry-subject-label"
                aria-hidden={!subjectMenuOpen}
                style={{
                  background: 'rgba(255, 253, 249, 0.96)',
                  backdropFilter: 'blur(16px)',
                  WebkitBackdropFilter: 'blur(16px)',
                  border: '1px solid #DFD3C0',
                  boxShadow:
                    '0 18px 36px -12px rgba(72, 54, 34, 0.22), inset 0 1px 0 rgba(255, 255, 255, 0.9)',
                }}
                className={`absolute left-0 right-0 top-[calc(100%+6px)] z-50 origin-top rounded-[12px] p-1.5 transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                  subjectMenuOpen
                    ? 'pointer-events-auto translate-y-0 scale-100 opacity-100'
                    : 'pointer-events-none -translate-y-1.5 scale-[0.98] opacity-0'
                }`}
              >
                {COMMON_SUBJECTS.map((subj, idx) => {
                  const isSelected = subjectChoice === subj;
                  const isHighlighted = highlightedIndex === idx;
                  const dotColor = getSubjectColor(subj);

                  return (
                    <li key={subj} role="option" aria-selected={isSelected}>
                      <button
                        type="button"
                        tabIndex={-1}
                        onMouseEnter={() => setHighlightedIndex(idx)}
                        onClick={() => handleSelectSubjectOption(subj)}
                        className={`flex w-full items-center justify-between gap-2 rounded-[8px] px-3 py-2 text-left text-sm transition-colors duration-150 ${
                          isSelected
                            ? 'bg-[#F5E6DE] font-semibold text-[#1F1B16]'
                            : isHighlighted
                              ? 'bg-[#F4EFE6] text-[#1F1B16]'
                              : 'text-[#3A3229] hover:bg-[#F4EFE6] hover:text-[#1F1B16]'
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-2.5">
                          <span
                            aria-hidden="true"
                            className="h-2 w-2 shrink-0 rounded-full"
                            style={{ backgroundColor: dotColor }}
                          />
                          <span className="truncate">{subj}</span>
                        </span>
                        {isSelected && (
                          <Check className="h-3.5 w-3.5 shrink-0 text-[#9A4829]" aria-hidden="true" />
                        )}
                      </button>
                    </li>
                  );
                })}

                <li aria-hidden="true" className="my-1 border-t border-[#E8DEC9]" />

                <li role="option" aria-selected={subjectChoice === CUSTOM_OPTION}>
                  <button
                    type="button"
                    tabIndex={-1}
                    onMouseEnter={() => setHighlightedIndex(COMMON_SUBJECTS.length)}
                    onClick={() => handleSelectSubjectOption(CUSTOM_OPTION)}
                    className={`flex w-full items-center justify-between gap-2 rounded-[8px] px-3 py-2 text-left text-sm transition-colors duration-150 ${
                      subjectChoice === CUSTOM_OPTION
                        ? 'bg-[#EDF1E8] font-semibold text-[#4A5940]'
                        : highlightedIndex === COMMON_SUBJECTS.length
                          ? 'bg-[#F4EFE6] text-[#4A5940]'
                          : 'text-[#4A5940] hover:bg-[#F4EFE6]'
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <span
                        aria-hidden="true"
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: CUSTOM_SUBJECT_COLOR }}
                      />
                      <span className="truncate">Other (Custom)</span>
                    </span>
                    {subjectChoice === CUSTOM_OPTION && (
                      <Check className="h-3.5 w-3.5 shrink-0 text-[#4A5940]" aria-hidden="true" />
                    )}
                  </button>
                </li>
              </ul>
            </div>

            {subjectChoice === CUSTOM_OPTION && (
              <div className="mt-2.5 animate-error-fade">
                <label htmlFor="entry-custom-subject" className="sr-only">
                  Custom subject name
                </label>
                <input
                  ref={customInputRef}
                  id="entry-custom-subject"
                  type="text"
                  placeholder="e.g., Economics, Biology"
                  value={customSubject}
                  onChange={(e) => {
                    setCustomSubject(e.target.value);
                    if (errors.subject) setErrors((prev) => ({ ...prev, subject: undefined }));
                  }}
                  maxLength={50}
                  className={`input-focus-glow w-full min-h-[44px] rounded-[11px] border bg-[#FFFDF9] px-3.5 py-2.5 text-sm text-[#1F1B16] placeholder:text-[#8C7F70] ${
                    errors.subject
                      ? 'input-focus-glow-error border-rose-500'
                      : 'border-[#D8CEBE]'
                  }`}
                />
              </div>
            )}

            {recentSubjects.length > 0 && (
              <div className="mt-2 flex flex-wrap items-center gap-1.5" aria-label="Recent subjects">
                <span className="mr-0.5 text-[11px] font-medium text-[#73685B]">Recent:</span>
                {recentSubjects.map((subj) => {
                  const isCurrent = resolvedSubject.trim().toLowerCase() === subj.toLowerCase();
                  const dotColor = getSubjectColor(subj);
                  return (
                    <button
                      key={subj}
                      type="button"
                      onClick={() => handlePickRecentSubject(subj)}
                      className={`press-spring inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B85D3B] ${
                        isCurrent
                          ? 'border-[#B85D3B]/55 bg-[#B85D3B]/14 font-semibold text-[#9A4829]'
                          : 'border-[#D8CEBE] bg-[#FFFDF9] text-[#574E43] hover:border-[#B85D3B]/45 hover:text-[#1F1B16]'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className="h-1.5 w-1.5 shrink-0 rounded-full"
                        style={{ backgroundColor: dotColor }}
                      />
                      <span className="max-w-[110px] truncate">{subj}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {errors.subject && (
            <p
              id="entry-subject-error"
              role="alert"
              className="animate-error-fade mt-1.5 text-xs font-medium text-rose-600"
            >
              {errors.subject}
            </p>
          )}
        </div>

        {/* Field 3: Minutes Studied + Quick-Duration Pills (25m, 45m, 60m) */}
        <div className="group">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="entry-minutes"
              className="block text-sm font-medium text-[#3A3229] transition-colors duration-200 group-focus-within:text-[#9A4829]"
            >
              Minutes studied
            </label>
            <div className="flex items-center gap-1.5">
              {[25, 45, 60].map((preset) => {
                const isActivePreset = minutes.trim() === String(preset);
                const isBouncing = bouncingPreset === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => handlePresetMinutes(preset)}
                    className={`rounded-md border px-2 py-0.5 font-mono text-xs transition-colors duration-150 ${
                      isBouncing ? 'animate-preset-bounce' : ''
                    } ${
                      isActivePreset
                        ? 'border-[#B85D3B]/55 bg-[#B85D3B]/14 font-semibold text-[#9A4829]'
                        : 'border-[#D8CEBE] bg-[#FFFDF9] text-[#574E43] hover:border-[#B85D3B]/45 hover:text-[#9A4829]'
                    }`}
                  >
                    {preset}m
                  </button>
                );
              })}
            </div>
          </div>

          <div
            key={errors.minutes ? `min-err-${shakeNonce}` : `min-pulse-${minutesPulseKey}`}
            className={errors.minutes ? 'animate-validation-shake' : ''}
          >
            <input
              id="entry-minutes"
              type="number"
              inputMode="numeric"
              min="1"
              max="720"
              placeholder="e.g., 45"
              value={minutes}
              onChange={(e) => {
                setMinutes(e.target.value);
                if (errors.minutes) setErrors((prev) => ({ ...prev, minutes: undefined }));
              }}
              aria-invalid={Boolean(errors.minutes)}
              aria-describedby={errors.minutes ? 'entry-minutes-error' : undefined}
              className={`input-focus-glow mt-1.5 w-full min-h-[44px] rounded-[11px] border bg-[#FFFDF9] px-3.5 py-2.5 font-mono text-sm text-[#1F1B16] tabular-nums placeholder:text-[#8C7F70] ${
                errors.minutes
                  ? 'input-focus-glow-error border-rose-500'
                  : minutesPulseKey > 0
                    ? 'animate-minutes-pulse border-[#D8CEBE]'
                    : 'border-[#D8CEBE]'
              }`}
            />
          </div>
          {errors.minutes && (
            <p
              id="entry-minutes-error"
              role="alert"
              className="animate-error-fade mt-1.5 text-xs font-medium text-rose-600"
            >
              {errors.minutes}
            </p>
          )}
        </div>

        {/* Field 4: Expressive Confidence Rating Selector (1 to 5) */}
        <fieldset className="group">
          <div className="flex items-center justify-between gap-2">
            <legend className="text-sm font-medium text-[#3A3229] transition-colors duration-200 group-focus-within:text-[#9A4829]">
              Confidence
            </legend>
            <span
              key={confidence ?? 'none'}
              className={`animate-label-slide text-xs font-semibold tabular-nums ${confidenceMeta.textClass}`}
            >
              {confidence ? `${confidence}/5 - ${CONFIDENCE_LABELS[confidence]}` : 'Select rating'}
            </span>
          </div>

          <div
            key={errors.confidence ? `conf-err-${shakeNonce}` : 'conf-ok'}
            className={`glass-segmented relative mt-2 grid grid-cols-5 gap-1 rounded-[12px] p-1 ${
              errors.confidence ? 'animate-validation-shake border-rose-500/70' : ''
            }`}
          >
            {/* Smooth Sliding Highlight Pill behind selected rating */}
            {confidence !== null && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-1 bottom-1 left-1 rounded-[9px] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                style={{
                  width: 'calc((100% - 8px) / 5)',
                  transform: `translateX(${(confidence - 1) * 100}%)`,
                  background: confidenceMeta.pillBg,
                  border: `1px solid ${confidenceMeta.pillBorder}`,
                  boxShadow:
                    'inset 0 1px 0 rgba(255, 255, 255, 0.75), 0 3px 10px -4px rgba(72, 54, 34, 0.25)',
                }}
              />
            )}

            {([1, 2, 3, 4, 5] as ConfidenceLevel[]).map((level) => {
              const isSelected = confidence === level;
              const isFilled = confidence !== null && level <= confidence;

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
                  onClick={() => handleSelectConfidence(level)}
                  aria-pressed={isSelected}
                  aria-label={`Confidence ${level} out of 5: ${CONFIDENCE_LABELS[level]}`}
                  className={`relative z-10 flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-[9px] transition-transform duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B85D3B] ${
                    isSelected
                      ? 'text-[#1F1B16]'
                      : isFilled
                        ? 'text-[#3A3229] hover:text-[#1F1B16]'
                        : 'text-[#73685B] hover:text-[#3A3229]'
                  }`}
                >
                  <Star
                    key={isSelected ? `star-${level}-${confidenceAnimNonce}` : `star-${level}`}
                    className={`h-3.5 w-3.5 transition-colors duration-200 ${
                      isFilled ? `fill-current ${confidenceMeta.starClass}` : 'text-[#8C7F70]'
                    } ${starAnimClass}`}
                    aria-hidden="true"
                  />
                  <span className="font-mono text-xs font-semibold tabular-nums">{level}</span>
                </button>
              );
            })}
          </div>

          <div className="mt-1.5 flex justify-between text-[11px] text-[#73685B]">
            <span>1 · Very Low</span>
            <span>5 · Very High</span>
          </div>
          {errors.confidence && (
            <p role="alert" className="animate-error-fade mt-1.5 text-xs font-medium text-rose-600">
              {errors.confidence}
            </p>
          )}
        </fieldset>

        {/* Terracotta / Burnt Sienna Primary "Save Study Entry" Button */}
        <div className="pt-1.5">
          <button
            type="submit"
            style={{ background: 'linear-gradient(135deg, #B85D3B, #8C3F23)' }}
            className="press-spring relative flex min-h-[46px] w-full items-center justify-center gap-2 overflow-hidden rounded-[12px] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_6px_16px_rgba(184,93,59,0.24)] transition-all duration-200 hover:brightness-110 hover:shadow-[0_8px_22px_rgba(184,93,59,0.32)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B85D3B]"
          >
            <PlusCircle className="h-4 w-4" aria-hidden="true" />
            <span>Save Study Entry</span>
          </button>

          {justSaved && (
            <p role="status" className="animate-error-fade mt-2.5 text-center text-xs font-semibold text-[#047857]">
              Session saved — momentum intact.
            </p>
          )}
        </div>
      </form>
    </section>
  );
}
