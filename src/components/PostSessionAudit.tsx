import { useEffect, useState } from 'react';
import { CheckCircle2, ClipboardCheck, Trash2 } from 'lucide-react';
import {
  COMMON_SUBJECTS,
  ConfidenceLevel,
  getSubjectColor,
  SelfAuditRecord,
  StudyLog,
  ValidationErrors,
} from '../types/study';
import { formatDisplayDate, getTodayDateString } from '../utils/dateUtils';
import { validateStudyEntry } from '../utils/studyAnalytics';
import { MasterySignalSelector } from './MasterySignalSelector';

interface PostSessionAuditProps {
  existingLogs: StudyLog[];
  audits: SelfAuditRecord[];
  syncedMinutesSignal: { minutes: number; nonce: number } | null;
  syncedSubjectSignal?: { subject: string; nonce: number } | null;
  onSaveAuditAndLogSession: (
    audit: Omit<SelfAuditRecord, 'id' | 'createdAt'>,
    logEntry: Omit<StudyLog, 'id' | 'createdAt'>
  ) => void;
  onDeleteAudit: (id: string) => void;
  onJumpToPlanner: () => void;
}

const CUSTOM_OPTION = '__CUSTOM__';

/**
 * Post-Session Self-Audit Module:
 * - Clean 3-part reflection: Concept Understood, Problems Solved, Doubts Noted
 * - Interactive 5-bar bouncy-ball Mastery Signal selector (exclusive to Focus & Notes)
 * - Full F1 validation (Date, Subject, Minutes, 1–5 Mastery/Confidence, daily cap)
 * - One-click "Log Session to Planner" persisting both the audit and F1–F2 study log
 */
export function PostSessionAudit({
  existingLogs,
  audits,
  syncedMinutesSignal,
  syncedSubjectSignal,
  onSaveAuditAndLogSession,
  onDeleteAudit,
  onJumpToPlanner,
}: PostSessionAuditProps) {
  const [date, setDate] = useState<string>(getTodayDateString());
  const [subjectChoice, setSubjectChoice] = useState<string>('Maths');
  const [customSubject, setCustomSubject] = useState<string>('');
  const [minutes, setMinutes] = useState<string>('25');
  const [confidence, setConfidence] = useState<ConfidenceLevel>(4);

  const [conceptUnderstood, setConceptUnderstood] = useState<string>('');
  const [problemsSolved, setProblemsSolved] = useState<string>('');
  const [doubtsNoted, setDoubtsNoted] = useState<string>('');

  const [errors, setErrors] = useState<ValidationErrors & { reflection?: string }>({});
  const [shakeNonce, setShakeNonce] = useState<number>(0);
  const [savedNotice, setSavedNotice] = useState<boolean>(false);

  useEffect(() => {
    if (!syncedMinutesSignal) return;
    setMinutes(String(syncedMinutesSignal.minutes));
    setErrors((prev) => ({ ...prev, minutes: undefined }));
  }, [syncedMinutesSignal]);

  useEffect(() => {
    if (!syncedSubjectSignal?.subject) return;
    const subj = syncedSubjectSignal.subject.trim();
    if (!subj) return;
    const isCommon = (COMMON_SUBJECTS as readonly string[]).includes(subj);
    if (isCommon) {
      setSubjectChoice(subj);
      setCustomSubject('');
    } else {
      setSubjectChoice(CUSTOM_OPTION);
      setCustomSubject(subj);
    }
    setErrors((prev) => ({ ...prev, subject: undefined }));
  }, [syncedSubjectSignal]);

  const resolvedSubject = subjectChoice === CUSTOM_OPTION ? customSubject : subjectChoice;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateStudyEntry(
      {
        date,
        subject: resolvedSubject,
        minutes,
        confidence,
      },
      { existingLogs }
    );

    const hasReflection =
      conceptUnderstood.trim().length > 0 ||
      problemsSolved.trim().length > 0 ||
      doubtsNoted.trim().length > 0;

    if (!validation.valid || !validation.normalized || !hasReflection) {
      setErrors({
        ...validation.errors,
        ...(hasReflection
          ? {}
          : { reflection: 'Fill in at least one reflection field before logging.' }),
      });
      setSavedNotice(false);
      setShakeNonce((n) => n + 1);
      return;
    }

    onSaveAuditAndLogSession(
      {
        date: validation.normalized.date,
        subject: validation.normalized.subject,
        minutes: validation.normalized.minutes,
        confidence: validation.normalized.confidence,
        conceptUnderstood: conceptUnderstood.trim(),
        problemsSolved: problemsSolved.trim(),
        doubtsNoted: doubtsNoted.trim(),
        loggedToPlanner: true,
      },
      validation.normalized
    );

    setErrors({});
    setSavedNotice(true);
    setConceptUnderstood('');
    setProblemsSolved('');
    setDoubtsNoted('');
  };

  return (
    <section
      aria-labelledby="self-audit-heading"
      className="surface-card surface-card-lift relative overflow-hidden rounded-[20px] !border-[#DFD3C0] bg-[#FFFDF9] p-5 sm:p-7"
    >
      {/* Natural Walnut & Terracotta Top Accent Hairline */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-[2.5px]"
        style={{ background: 'linear-gradient(90deg, #8C6239, #B85D3B)' }}
      />

      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E8DEC9] pb-4">
        <div className="flex items-center gap-2">
          <ClipboardCheck className="h-4 w-4 text-[#8C6239]" aria-hidden="true" />
          <h2 id="self-audit-heading" className="text-base font-semibold text-[#1F1B16]">
            Post-Session Self-Audit
          </h2>
        </div>
        <span className="text-xs text-[#574E43]">Syncs directly to Planner F1–F6</span>
      </div>

      <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
        {/* Compact Session Metadata Row */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label htmlFor="audit-date" className="block text-xs font-medium text-[#3A3229]">
              Date
            </label>
            <input
              id="audit-date"
              type="date"
              value={date}
              max={getTodayDateString()}
              onChange={(e) => {
                setDate(e.target.value);
                if (errors.date || errors.minutes) {
                  setErrors((prev) => ({ ...prev, date: undefined, minutes: undefined }));
                }
              }}
              className={`input-focus-glow mt-1 min-h-[42px] w-full rounded-[10px] border bg-[#F7F1E6] px-3 py-2 font-mono text-xs text-[#1F1B16] tabular-nums ${
                errors.date ? 'input-focus-glow-error border-rose-500' : 'border-[#DFD3C0]'
              }`}
            />
            {errors.date && (
              <p role="alert" className="animate-error-fade mt-1 text-xs text-rose-600">
                {errors.date}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="audit-subject" className="block text-xs font-medium text-[#3A3229]">
              Subject
            </label>
            <select
              id="audit-subject"
              value={subjectChoice}
              onChange={(e) => {
                setSubjectChoice(e.target.value);
                if (errors.subject) setErrors((prev) => ({ ...prev, subject: undefined }));
              }}
              className={`input-focus-glow mt-1 min-h-[42px] w-full rounded-[10px] border bg-[#F7F1E6] px-3 py-2 text-xs text-[#1F1B16] ${
                errors.subject ? 'input-focus-glow-error border-rose-500' : 'border-[#DFD3C0]'
              }`}
            >
              {COMMON_SUBJECTS.map((subj) => (
                <option key={subj} value={subj} className="bg-[#FFFDF9] text-[#1F1B16]">
                  {subj}
                </option>
              ))}
              <option value={CUSTOM_OPTION} className="bg-[#FFFDF9] text-[#1F1B16]">
                Other (Custom)
              </option>
            </select>
            {subjectChoice === CUSTOM_OPTION && (
              <input
                type="text"
                aria-label="Custom subject name"
                placeholder="e.g., Economics, Biology"
                value={customSubject}
                maxLength={50}
                onChange={(e) => {
                  setCustomSubject(e.target.value);
                  if (errors.subject) setErrors((prev) => ({ ...prev, subject: undefined }));
                }}
                className="input-focus-glow mt-2 min-h-[40px] w-full rounded-[10px] border border-[#DFD3C0] bg-[#F7F1E6] px-3 py-1.5 text-xs text-[#1F1B16] placeholder:text-[#8C7F70]"
              />
            )}
            {errors.subject && (
              <p role="alert" className="animate-error-fade mt-1 text-xs text-rose-600">
                {errors.subject}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="audit-minutes" className="block text-xs font-medium text-[#3A3229]">
              Minutes studied
            </label>
            <input
              id="audit-minutes"
              type="number"
              inputMode="numeric"
              min="1"
              max="720"
              value={minutes}
              onChange={(e) => {
                setMinutes(e.target.value);
                if (errors.minutes) setErrors((prev) => ({ ...prev, minutes: undefined }));
              }}
              className={`input-focus-glow mt-1 min-h-[42px] w-full rounded-[10px] border bg-[#F7F1E6] px-3 py-2 font-mono text-xs text-[#1F1B16] tabular-nums ${
                errors.minutes ? 'input-focus-glow-error border-rose-500' : 'border-[#DFD3C0]'
              }`}
            />
            {errors.minutes && (
              <p role="alert" className="animate-error-fade mt-1 text-xs text-rose-600">
                {errors.minutes}
              </p>
            )}
          </div>
        </div>

        {/* 5-Bar Bouncy-Ball Mastery Signal Selector (Exclusively in Focus & Notes) */}
        <MasterySignalSelector value={confidence} onChange={setConfidence} />

        {/* 3-Part Reflection Module */}
        <div
          key={errors.reflection ? `refl-err-${shakeNonce}` : 'refl-ok'}
          className={`space-y-3 pt-1 ${errors.reflection ? 'animate-validation-shake' : ''}`}
        >
          <div>
            <label htmlFor="audit-concept" className="block text-xs font-medium text-[#3A3229]">
              1. Concept Understood
            </label>
            <input
              id="audit-concept"
              type="text"
              placeholder="e.g., Derived quadratic formula and discriminant conditions"
              value={conceptUnderstood}
              onChange={(e) => {
                setConceptUnderstood(e.target.value);
                if (errors.reflection) setErrors((prev) => ({ ...prev, reflection: undefined }));
              }}
              className="input-focus-glow mt-1 min-h-[42px] w-full rounded-[10px] border border-[#DFD3C0] bg-[#F7F1E6] px-3.5 py-2 text-sm text-[#1F1B16] placeholder:text-[#8C7F70]"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="audit-problems" className="block text-xs font-medium text-[#3A3229]">
                2. Problems Solved
              </label>
              <input
                id="audit-problems"
                type="text"
                placeholder="e.g., 14 numericals (Ex 4.3, 2 timed sets)"
                value={problemsSolved}
                onChange={(e) => {
                  setProblemsSolved(e.target.value);
                  if (errors.reflection) setErrors((prev) => ({ ...prev, reflection: undefined }));
                }}
                className="input-focus-glow mt-1 min-h-[42px] w-full rounded-[10px] border border-[#DFD3C0] bg-[#F7F1E6] px-3.5 py-2 text-sm text-[#1F1B16] placeholder:text-[#8C7F70]"
              />
            </div>

            <div>
              <label htmlFor="audit-doubts" className="block text-xs font-medium text-[#3A3229]">
                3. Doubts Noted
              </label>
              <input
                id="audit-doubts"
                type="text"
                placeholder="e.g., Verify sign flip in inequality cases"
                value={doubtsNoted}
                onChange={(e) => {
                  setDoubtsNoted(e.target.value);
                  if (errors.reflection) setErrors((prev) => ({ ...prev, reflection: undefined }));
                }}
                className="input-focus-glow mt-1 min-h-[42px] w-full rounded-[10px] border border-[#DFD3C0] bg-[#F7F1E6] px-3.5 py-2 text-sm text-[#1F1B16] placeholder:text-[#8C7F70]"
              />
            </div>
          </div>

          {errors.reflection && (
            <p role="alert" className="animate-error-fade text-xs font-medium text-rose-600">
              {errors.reflection}
            </p>
          )}
        </div>

        {/* One-Click Log Session to Planner */}
        <div className="flex flex-col gap-2.5 pt-1 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="submit"
            style={{ background: 'linear-gradient(135deg, #8C6239, #6E4A28)' }}
            className="press-spring inline-flex min-h-[44px] items-center justify-center gap-2 rounded-[12px] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_6px_16px_rgba(140,98,57,0.22)] transition-all hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C6239]"
          >
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            <span>Log Session to Planner</span>
          </button>

          {savedNotice && (
            <div className="animate-error-fade flex flex-wrap items-center gap-2 text-xs font-medium text-[#047857]">
              <span>Session saved — momentum intact across Planner &amp; Self-Audit.</span>
              <button
                type="button"
                onClick={onJumpToPlanner}
                className="font-semibold text-[#B85D3B] underline underline-offset-2 hover:text-[#9A4829]"
              >
                Open Planner
              </button>
            </div>
          )}
        </div>
      </form>

      {/* Persisted Recent Self-Audit Reflections */}
      {audits.length > 0 && (
        <div className="mt-6 border-t border-[#E8DEC9] pt-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-xs font-semibold text-[#3A3229]">
              Recent Self-Audits ({audits.length})
            </h3>
            <span className="text-[11px] text-[#73685B]">Persisted locally</span>
          </div>
          <div className="space-y-2.5 max-h-[240px] overflow-y-auto pr-1">
            {audits.slice(0, 5).map((item) => (
              <div
                key={item.id}
                className="flex items-start justify-between gap-3 rounded-[12px] border border-[#E6DAC7] bg-[#FAF6EE] px-3.5 py-3"
              >
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#574E43]">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[#1F1B16]">
                      <span
                        aria-hidden="true"
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: getSubjectColor(item.subject) }}
                      />
                      {item.subject}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{formatDisplayDate(item.date)}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{item.minutes}m</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono font-semibold text-[#4A5940] tabular-nums">
                      {item.confidence}/5
                    </span>
                  </div>
                  {item.conceptUnderstood && (
                    <p className="text-xs text-[#1F1B16]">
                      <span className="font-medium text-[#574E43]">Concept:</span> {item.conceptUnderstood}
                    </p>
                  )}
                  {(item.problemsSolved || item.doubtsNoted) && (
                    <p className="text-xs text-[#574E43]">
                      {item.problemsSolved ? `Solved: ${item.problemsSolved}` : ''}
                      {item.problemsSolved && item.doubtsNoted ? ' · ' : ''}
                      {item.doubtsNoted ? `Doubt: ${item.doubtsNoted}` : ''}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteAudit(item.id)}
                  aria-label={`Delete ${item.subject} self-audit`}
                  className="press-spring inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#73685B] transition-colors hover:bg-rose-50 hover:text-rose-700"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
