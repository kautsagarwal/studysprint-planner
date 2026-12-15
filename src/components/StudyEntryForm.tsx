import { useEffect, useRef, useState } from 'react';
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
 * - Surface: Warm charcoal-slate (#191C26) topped with 2.5px Warm Coral/Amber bar
 * - Recessed input fields (#11131B) with active indigo focus halo + elevated labels
 * - Subject dropdown includes "Other (Custom)" revealing inline text input
 * - Warm coral primary "Save Study Entry" button with confirmation pulse, ripple & flying pill origin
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
  const [savePulseKey, setSavePulseKey] = useState<number>(0);
  const [isButtonConfirming, setIsButtonConfirming] = useState<boolean>(false);

  const [subjectMenuOpen, setSubjectMenuOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState<number>(0);

  const submitBtnRef = useRef<HTMLButtonElement | null>(null);
  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const triggerBtnRef = useRef<HTMLButtonElement | null>(null);
  const customInputRef = useRef<HTMLInputElement | null>(null);
  const confirmTimerRef = useRef<number | null>(null);
  const savedNoteTimerRef = useRef<number | null>(null);

  const allSubjectOptions: readonly string[] = [...COMMON_SUBJECTS, CUSTOM_OPTION];

  useEffect(() => {
    return () => {
      if (confirmTimerRef.current) window.clearTimeout(confirmTimerRef.current);
      if (savedNoteTimerRef.current) window.clearTimeout(savedNoteTimerRef.current);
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

    const originRect = submitBtnRef.current?.getBoundingClientRect() ?? null;

    // 180ms button confirmation pulse + ripple
    setSavePulseKey((k) => k + 1);
    setIsButtonConfirming(true);
    if (confirmTimerRef.current) window.clearTimeout(confirmTimerRef.current);
    confirmTimerRef.current = window.setTimeout(() => {
      setIsButtonConfirming(false);
    }, 360);

    onAddLog(result.normalized, originRect);

    setErrors({});
    setJustSaved(true);
    setMinutes('45');
    setDate(getTodayDateString());
    if (subjectChoice === CUSTOM_OPTION) {
      setCustomSubject('');
      setSubjectChoice('Maths');
    }
    if (savedNoteTimerRef.current) window.clearTimeout(savedNoteTimerRef.current);
    savedNoteTimerRef.current = window.setTimeout(() => setJustSaved(false), 2600);
  };

  // Semantic confidence styling (1–2 Coral/Amber, 3 Clarity Cyan, 4–5 Emerald Mint)
  const confidenceMeta =
    confidence === null
      ? {
          textClass: 'text-slate-400',
          pillBg: 'rgba(99, 102, 241, 0.25)',
          pillBorder: 'rgba(129, 140, 248, 0.4)',
          starClass: 'text-slate-400',
        }
      : confidence <= 2
        ? {
            textClass: confidence === 1 ? 'text-[#FB7185]' : 'text-[#F59E0B]',
            pillBg:
              confidence === 1
                ? 'linear-gradient(135deg, rgba(251, 113, 133, 0.26), rgba(245, 158, 11, 0.2))'
                : 'linear-gradient(135deg, rgba(245, 158, 11, 0.26), rgba(251, 113, 133, 0.16))',
            pillBorder:
              confidence === 1 ? 'rgba(251, 113, 133, 0.5)' : 'rgba(245, 158, 11, 0.5)',
            starClass: confidence === 1 ? 'text-[#FB7185]' : 'text-[#F59E0B]',
          }
        : confidence === 3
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
      ref={formRef}
      aria-labelledby="add-entry-heading"
      className="surface-card surface-card-lift relative z-20 overflow-visible rounded-[18px] bg-[#191C26] p-5 sm:p-6"
    >
      {/* Zone 1 Accent Bar: 2.5px Warm Coral / Amber (clipped inside rounded overlay so dropdown never clips) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden rounded-[18px]"
      >
        <div
          className="absolute inset-x-0 top-0 h-[2.5px]"
          style={{ background: 'linear-gradient(90deg, #F97316, #FB7185)' }}
        />
      </div>

      <div className="border-b border-white/[0.07] pb-4">
        <div className="flex items-center justify-between gap-2">
          <h2 id="add-entry-heading" className="text-base font-semibold text-white">
            Log Study Session
          </h2>
          <span className="text-[11px] font-medium text-[#FB923C]">Action</span>
        </div>
        <p className="mt-1 text-xs text-slate-400 leading-relaxed">
          Record a session to recalculate your weekly goal, charts, and revision alerts immediately.
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
        {/* Field 1: Date */}
        <div className="group">
          <label
            htmlFor="entry-date"
            className="block text-sm font-medium text-slate-300 transition-colors duration-200 group-focus-within:text-indigo-300"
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
              className={`input-focus-glow mt-1.5 w-full min-h-[44px] rounded-[11px] border bg-[#11131B] px-3.5 py-2.5 font-mono text-sm text-slate-100 tabular-nums ${
                errors.date ? 'input-focus-glow-error border-rose-500/80' : 'border-white/[0.08]'
              }`}
            />
          </div>
          {errors.date && (
            <p
              id="entry-date-error"
              role="alert"
              className="animate-error-fade mt-1.5 text-xs font-medium text-rose-400"
            >
              {errors.date}
            </p>
          )}
        </div>

        {/* Field 2: Subject (Custom Frosted-Glass Dropdown + Other (Custom) inline input) */}
        <div className="group">
          <label
            id="entry-subject-label"
            htmlFor="entry-subject"
            className="block text-sm font-medium text-slate-300 transition-colors duration-200 group-focus-within:text-indigo-300"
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
                className={`input-focus-glow flex min-h-[44px] w-full items-center justify-between gap-2 rounded-[11px] border bg-[#11131B] px-3.5 py-2.5 text-left text-sm text-slate-100 transition-colors ${
                  errors.subject
                    ? 'input-focus-glow-error border-rose-500/80'
                    : subjectMenuOpen
                      ? 'border-[#6366F1] shadow-[0_0_0_3px_rgba(99,102,241,0.18)]'
                      : 'border-white/[0.08] hover:border-white/[0.15]'
                }`}
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <span
                    aria-hidden="true"
                    className="h-2.5 w-2.5 shrink-0 rounded-full ring-2 ring-white/10"
                    style={{ backgroundColor: selectedSubjectColor }}
                  />
                  <span
                    className={`truncate ${
                      subjectChoice === CUSTOM_OPTION ? 'text-[#22D3EE] font-medium' : 'text-slate-100'
                    }`}
                  >
                    {selectedSubjectLabel}
                  </span>
                </span>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-slate-400 transition-transform duration-200 ${
                    subjectMenuOpen ? 'rotate-180 text-indigo-300' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>

              {/* Custom Frosted-Glass Dropdown Popover */}
              <ul
                id="subject-listbox"
                role="listbox"
                aria-labelledby="entry-subject-label"
                aria-hidden={!subjectMenuOpen}
                style={{
                  background: 'rgba(19, 23, 34, 0.94)',
                  backdropFilter: 'blur(16px)',
                  WebkitBackdropFilter: 'blur(16px)',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  boxShadow:
                    '0 18px 42px -12px rgba(0, 0, 0, 0.72), inset 0 1px 0 rgba(255, 255, 255, 0.08)',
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
                            ? 'bg-white/[0.09] font-medium text-white'
                            : isHighlighted
                              ? 'bg-white/[0.06] text-slate-100'
                              : 'text-slate-300 hover:bg-white/[0.06] hover:text-white'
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
                          <Check className="h-3.5 w-3.5 shrink-0 text-[#22D3EE]" aria-hidden="true" />
                        )}
                      </button>
                    </li>
                  );
                })}

                <li aria-hidden="true" className="my-1 border-t border-white/[0.08]" />

                <li role="option" aria-selected={subjectChoice === CUSTOM_OPTION}>
                  <button
                    type="button"
                    tabIndex={-1}
                    onMouseEnter={() => setHighlightedIndex(COMMON_SUBJECTS.length)}
                    onClick={() => handleSelectSubjectOption(CUSTOM_OPTION)}
                    className={`flex w-full items-center justify-between gap-2 rounded-[8px] px-3 py-2 text-left text-sm transition-colors duration-150 ${
                      subjectChoice === CUSTOM_OPTION
                        ? 'bg-[#06B6D4]/15 font-medium text-[#22D3EE]'
                        : highlightedIndex === COMMON_SUBJECTS.length
                          ? 'bg-white/[0.06] text-[#22D3EE]'
                          : 'text-[#22D3EE]/90 hover:bg-white/[0.06] hover:text-[#22D3EE]'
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
                      <Check className="h-3.5 w-3.5 shrink-0 text-[#22D3EE]" aria-hidden="true" />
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
                  className={`input-focus-glow w-full min-h-[44px] rounded-[11px] border bg-[#11131B] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 ${
                    errors.subject
                      ? 'input-focus-glow-error border-rose-500/80'
                      : 'border-white/[0.08]'
                  }`}
                />
              </div>
            )}
          </div>

          {errors.subject && (
            <p
              id="entry-subject-error"
              role="alert"
              className="animate-error-fade mt-1.5 text-xs font-medium text-rose-400"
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
              className="block text-sm font-medium text-slate-300 transition-colors duration-200 group-focus-within:text-indigo-300"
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
                        ? 'border-[#F97316]/45 bg-[#F97316]/15 text-orange-200'
                        : 'border-white/[0.08] bg-[#11131B] text-slate-400 hover:border-[#F97316]/40 hover:text-orange-200'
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
              className={`input-focus-glow mt-1.5 w-full min-h-[44px] rounded-[11px] border bg-[#11131B] px-3.5 py-2.5 font-mono text-sm text-slate-100 tabular-nums placeholder:text-slate-500 ${
                errors.minutes
                  ? 'input-focus-glow-error border-rose-500/80'
                  : minutesPulseKey > 0
                    ? 'animate-minutes-pulse border-white/[0.08]'
                    : 'border-white/[0.08]'
              }`}
            />
          </div>
          {errors.minutes && (
            <p
              id="entry-minutes-error"
              role="alert"
              className="animate-error-fade mt-1.5 text-xs font-medium text-rose-400"
            >
              {errors.minutes}
            </p>
          )}
        </div>

        {/* Field 4: Expressive Confidence Rating Selector (1 to 5) */}
        <fieldset className="group">
          <div className="flex items-center justify-between gap-2">
            <legend className="text-sm font-medium text-slate-300 transition-colors duration-200 group-focus-within:text-indigo-300">
              Confidence
            </legend>
            <span
              key={confidence ?? 'none'}
              className={`animate-label-slide text-xs font-medium tabular-nums ${confidenceMeta.textClass}`}
            >
              {confidence ? `${confidence}/5 - ${CONFIDENCE_LABELS[confidence]}` : 'Select rating'}
            </span>
          </div>

          <div
            key={errors.confidence ? `conf-err-${shakeNonce}` : 'conf-ok'}
            className={`glass-segmented relative mt-2 grid grid-cols-5 gap-1 rounded-[12px] p-1 ${
              errors.confidence ? 'animate-validation-shake border-rose-500/60' : ''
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
                    'inset 0 1px 0 rgba(255, 255, 255, 0.2), 0 4px 12px -4px rgba(0, 0, 0, 0.55)',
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
                  className={`relative z-10 flex min-h-[44px] flex-col items-center justify-center gap-0.5 rounded-[9px] transition-transform duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 ${
                    isSelected
                      ? 'text-white'
                      : isFilled
                        ? 'text-slate-200 hover:text-white'
                        : 'text-slate-500 hover:text-slate-300'
                  }`}
                >
                  <Star
                    key={isSelected ? `star-${level}-${confidenceAnimNonce}` : `star-${level}`}
                    className={`h-3.5 w-3.5 transition-colors duration-200 ${
                      isFilled ? `fill-current ${confidenceMeta.starClass}` : 'text-slate-500'
                    } ${starAnimClass}`}
                    aria-hidden="true"
                  />
                  <span className="font-mono text-xs font-semibold tabular-nums">{level}</span>
                </button>
              );
            })}
          </div>

          <div className="mt-1.5 flex justify-between text-[11px] text-slate-500">
            <span>1 · Very Low</span>
            <span>5 · Very High</span>
          </div>
          {errors.confidence && (
            <p role="alert" className="animate-error-fade mt-1.5 text-xs font-medium text-rose-400">
              {errors.confidence}
            </p>
          )}
        </fieldset>

        {/* Unified Deep Sky-Teal Primary "Save Study Entry" Button */}
        <div className="pt-1.5">
          <button
            ref={submitBtnRef}
            type="submit"
            style={
              isButtonConfirming
                ? undefined
                : { background: 'linear-gradient(135deg, #0284C7, #0D9488)' }
            }
            className={`relative flex min-h-[46px] w-full items-center justify-center gap-2 overflow-hidden rounded-[12px] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-300 ${
              isButtonConfirming
                ? 'animate-save-pulse bg-gradient-to-r from-[#10B981] to-[#14B8A6] shadow-emerald-500/20'
                : 'shadow-[0_4px_14px_rgba(13,148,136,0.2)] hover:brightness-110 hover:shadow-[0_6px_22px_rgba(20,184,166,0.25)] active:scale-[0.98]'
            }`}
          >
            {savePulseKey > 0 && (
              <span
                key={`ripple-${savePulseKey}`}
                aria-hidden="true"
                className="animate-btn-ripple pointer-events-none absolute h-20 w-20 rounded-full bg-white/30"
              />
            )}
            <span className="relative z-10 inline-flex items-center gap-2">
              {isButtonConfirming ? (
                <>
                  <Check className="h-4 w-4" aria-hidden="true" />
                  <span>Logging Session...</span>
                </>
              ) : (
                <>
                  <PlusCircle className="h-4 w-4" aria-hidden="true" />
                  <span>Save Study Entry</span>
                </>
              )}
            </span>
          </button>

          {justSaved && (
            <p role="status" className="animate-error-fade mt-2.5 text-center text-xs font-medium text-[#10B981]">
              Session saved and dashboard updated.
            </p>
          )}
        </div>
      </form>
    </section>
  );
}
