import { Fragment, useMemo, useRef, useState } from 'react';
import {
  Bold,
  Code2,
  Italic,
  List,
  NotebookPen,
  Pencil,
  Pin,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  COMMON_SUBJECTS,
  DigitalNote,
  getSubjectColor,
  NOTE_BLOCK_META,
  NoteBlock,
  NoteBlockType,
} from '../types/study';
import { validateSubjectName } from '../utils/studyAnalytics';

interface SmartDigitalNotesProps {
  notes: DigitalNote[];
  onSaveNote: (note: DigitalNote) => void;
  onTogglePin: (noteId: string) => void;
  onDeleteNote: (noteId: string) => void;
  onLoadSampleNotes: () => void;
}

const CUSTOM_OPTION = '__CUSTOM__';
const BLOCK_TYPES: readonly NoteBlockType[] = ['concept', 'formula', 'doubt', 'cue'];

function createId(prefix: string): string {
  return typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? `${prefix}-${crypto.randomUUID()}`
    : `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Safely renders inline **bold**, *italic*, and `formula/code` tokens without raw HTML injection.
 */
function renderInlineTokens(text: string): React.ReactNode[] {
  const tokenRegex = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g;
  const parts = text.split(tokenRegex);

  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-[#1F1B16]">
          {renderInlineTokens(part.slice(2, -2))}
        </strong>
      );
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <em key={idx} className="italic text-[#574E43]">
          {part.slice(1, -1)}
        </em>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={idx}
          className="rounded-md border border-[#DFD3C0] bg-[#EFE7D8] px-1.5 py-0.5 font-mono text-[12px] text-[#4A5940]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <Fragment key={idx}>{part}</Fragment>;
  });
}

/**
 * Renders structured multi-line block content supporting bullet lists (`- item`) and rich inline emphasis.
 */
function FormattedBlockContent({ content, isFormula }: { content: string; isFormula: boolean }) {
  const lines = content.split('\n');
  const bulletLines: string[] = [];
  const renderedNodes: React.ReactNode[] = [];

  const flushBullets = (keyPrefix: number) => {
    if (bulletLines.length === 0) return;
    renderedNodes.push(
      <ul key={`ul-${keyPrefix}`} className="mt-1 space-y-1 pl-4 text-[13px] text-[#3A3229]">
        {bulletLines.map((b, bIdx) => (
          <li key={bIdx} className="list-disc marker:text-[#5E6F52]">
            {renderInlineTokens(b)}
          </li>
        ))}
      </ul>
    );
    bulletLines.length = 0;
  };

  lines.forEach((rawLine, idx) => {
    const trimmed = rawLine.trim();
    if (trimmed.startsWith('- ') || trimmed.startsWith('• ')) {
      bulletLines.push(trimmed.slice(2));
    } else {
      flushBullets(idx);
      if (trimmed) {
        renderedNodes.push(
          <p
            key={`p-${idx}`}
            className={`text-[13px] leading-relaxed ${
              isFormula ? 'font-mono text-[#4A5940]' : 'text-[#3A3229]'
            }`}
          >
            {renderInlineTokens(trimmed)}
          </p>
        );
      }
    }
  });
  flushBullets(lines.length);

  return <div className="space-y-1.5">{renderedNodes}</div>;
}

/**
 * Smart Digital Notes Studio:
 * - Structured block chips (Key Concept, Formula / Rule, Doubt / Mistake, Revision Cue)
 * - Subject tagging, pin-to-top priority cards, live search + subject filter
 * - Inline emphasis (**bold**, *italic*), `formula/code`, and bullet list tools
 */
export function SmartDigitalNotes({
  notes,
  onSaveNote,
  onTogglePin,
  onDeleteNote,
  onLoadSampleNotes,
}: SmartDigitalNotesProps) {
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [subjectFilter, setSubjectFilter] = useState<string>('ALL');

  // Composer / Editor state
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [title, setTitle] = useState<string>('');
  const [subjectChoice, setSubjectChoice] = useState<string>('Maths');
  const [customSubject, setCustomSubject] = useState<string>('');
  const [pinned, setPinned] = useState<boolean>(false);
  const [blocks, setBlocks] = useState<NoteBlock[]>([
    { id: createId('blk'), type: 'concept', content: '' },
  ]);
  const [formError, setFormError] = useState<string | null>(null);

  const blockInputRefs = useRef<Map<string, HTMLTextAreaElement>>(new Map());

  const subjectFilterOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of COMMON_SUBJECTS) map.set(s.toLowerCase(), s);
    for (const n of notes) {
      const k = n.subject.trim().toLowerCase();
      if (k && !map.has(k)) map.set(k, n.subject.trim());
    }
    return Array.from(map.values()).sort((a, b) => a.localeCompare(b));
  }, [notes]);

  const filteredAndSortedNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...notes]
      .filter((note) => {
        if (
          subjectFilter !== 'ALL' &&
          note.subject.trim().toLowerCase() !== subjectFilter.toLowerCase()
        ) {
          return false;
        }
        if (!q) return true;
        const inTitle = note.title.toLowerCase().includes(q);
        const inSubject = note.subject.toLowerCase().includes(q);
        const inBlocks = note.blocks.some(
          (b) =>
            b.content.toLowerCase().includes(q) ||
            NOTE_BLOCK_META[b.type].label.toLowerCase().includes(q)
        );
        return inTitle || inSubject || inBlocks;
      })
      .sort((a, b) => {
        if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
        return b.updatedAt - a.updatedAt;
      });
  }, [notes, searchQuery, subjectFilter]);

  const resetComposer = () => {
    setEditingNoteId(null);
    setTitle('');
    setSubjectChoice('Maths');
    setCustomSubject('');
    setPinned(false);
    setBlocks([{ id: createId('blk'), type: 'concept', content: '' }]);
    setFormError(null);
  };

  const handleLoadNoteForEdit = (note: DigitalNote) => {
    setEditingNoteId(note.id);
    setTitle(note.title);
    const isCommon = (COMMON_SUBJECTS as readonly string[]).includes(note.subject);
    if (isCommon) {
      setSubjectChoice(note.subject);
      setCustomSubject('');
    } else {
      setSubjectChoice(CUSTOM_OPTION);
      setCustomSubject(note.subject);
    }
    setPinned(note.pinned);
    setBlocks(note.blocks.map((b) => ({ ...b })));
    setFormError(null);
  };

  const handleAddBlockChip = (type: NoteBlockType) => {
    const newBlk: NoteBlock = { id: createId('blk'), type, content: '' };
    setBlocks((prev) => [...prev, newBlk]);
    window.requestAnimationFrame(() => {
      blockInputRefs.current.get(newBlk.id)?.focus();
    });
  };

  const handleUpdateBlockContent = (blockId: string, content: string) => {
    setBlocks((prev) => prev.map((b) => (b.id === blockId ? { ...b, content } : b)));
    if (formError) setFormError(null);
  };

  const handleChangeBlockType = (blockId: string, type: NoteBlockType) => {
    setBlocks((prev) => prev.map((b) => (b.id === blockId ? { ...b, type } : b)));
  };

  const handleRemoveBlock = (blockId: string) => {
    setBlocks((prev) => (prev.length <= 1 ? prev : prev.filter((b) => b.id !== blockId)));
  };

  const applyInlineFormat = (
    blockId: string,
    formatType: 'bold' | 'italic' | 'code' | 'bullet'
  ) => {
    const targetBlock = blocks.find((b) => b.id === blockId);
    if (!targetBlock) return;
    const textarea = blockInputRefs.current.get(blockId);
    const value = targetBlock.content;

    if (!textarea) {
      const fallbackAppend =
        formatType === 'bold'
          ? '**key term**'
          : formatType === 'italic'
            ? '*emphasis*'
            : formatType === 'code'
              ? '`formula`'
              : '- point';
      handleUpdateBlockContent(
        blockId,
        value ? `${value}${formatType === 'bullet' ? '\n' : ' '}${fallbackAppend}` : fallbackAppend
      );
      return;
    }

    const start = textarea.selectionStart ?? value.length;
    const end = textarea.selectionEnd ?? value.length;
    const selected = value.slice(start, end);

    let nextValue = value;
    let nextCursorPos = end;

    if (formatType === 'bullet') {
      const prefix = start > 0 && value[start - 1] !== '\n' ? '\n- ' : '- ';
      const body = selected || 'bullet point';
      nextValue = value.slice(0, start) + prefix + body + value.slice(end);
      nextCursorPos = start + prefix.length + body.length;
    } else {
      const wrapper = formatType === 'bold' ? '**' : formatType === 'italic' ? '*' : '`';
      const inner =
        selected ||
        (formatType === 'bold' ? 'important' : formatType === 'italic' ? 'note' : 'formula');
      nextValue = value.slice(0, start) + wrapper + inner + wrapper + value.slice(end);
      nextCursorPos = start + wrapper.length + inner.length + wrapper.length;
    }

    handleUpdateBlockContent(blockId, nextValue);
    window.requestAnimationFrame(() => {
      const el = blockInputRefs.current.get(blockId);
      if (el) {
        el.focus();
        el.setSelectionRange(nextCursorPos, nextCursorPos);
      }
    });
  };

  const handleSaveComposer = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    if (trimmedTitle.length < 2) {
      setFormError('Enter a note title (at least 2 characters).');
      return;
    }

    const rawSubject = subjectChoice === CUSTOM_OPTION ? customSubject : subjectChoice;
    const subjectError = validateSubjectName(rawSubject);
    if (subjectError) {
      setFormError(subjectError);
      return;
    }

    const cleanBlocks = blocks
      .map((b) => ({ ...b, content: b.content.trim() }))
      .filter((b) => b.content.length > 0);

    if (cleanBlocks.length === 0) {
      setFormError('Add content to at least one structured note block.');
      return;
    }

    const now = Date.now();
    const existing = editingNoteId ? notes.find((n) => n.id === editingNoteId) : null;

    onSaveNote({
      id: existing ? existing.id : createId('note'),
      title: trimmedTitle.slice(0, 120),
      subject: rawSubject.trim(),
      pinned,
      blocks: cleanBlocks,
      createdAt: existing ? existing.createdAt : now,
      updatedAt: now,
    });

    resetComposer();
  };

  return (
    <section
      aria-labelledby="smart-notes-heading"
      className="surface-card relative overflow-hidden rounded-[20px] !border-[#5E6F52]/28 bg-[#EDF1E8] p-5 sm:p-7"
    >
      {/* Botanical Olive / Walnut Top Hairline */}
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-[2.5px]"
        style={{ background: 'linear-gradient(90deg, #5E6F52, #8C6239)' }}
      />

      {/* Studio Header */}
      <div className="flex flex-col gap-3 border-b border-[#D7DFCE] pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <NotebookPen className="h-4.5 w-4.5 text-[#4A5940]" aria-hidden="true" />
            <h2 id="smart-notes-heading" className="text-lg font-semibold text-[#1F1B16]">
              Smart Digital Notes
            </h2>
          </div>
          <p className="mt-1 text-xs text-[#574E43]">
            Organize structured study blocks with inline emphasis, formula formatting, subject tags, and priority pins.
          </p>
        </div>

        <span className="font-mono text-xs text-[#574E43] tabular-nums">
          {notes.length} {notes.length === 1 ? 'note' : 'notes'} saved
        </span>
      </div>

      {/* Split Workspace: Structured Block Studio (Left) + Pinned & Filtered Note Cards (Right) */}
      <div className="mt-6 grid grid-cols-1 gap-7 lg:grid-cols-12 lg:gap-8">
        {/* Left: Digital-Native Block Note Composer */}
        <form
          onSubmit={handleSaveComposer}
          noValidate
          className="space-y-4 rounded-[16px] border border-[#DFD3C0] bg-[#FFFDF9] p-4 sm:p-5 lg:col-span-5"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold text-[#1F1B16]">
              {editingNoteId ? 'Edit Digital Note' : 'New Structured Note'}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPinned((p) => !p)}
                aria-pressed={pinned}
                className={`press-spring inline-flex min-h-[32px] items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                  pinned
                    ? 'border-[#D97706]/45 bg-[#FEF3C7] text-[#92400E]'
                    : 'border-[#DFD3C0] bg-[#F7F1E6] text-[#574E43] hover:border-[#8C6239]/45 hover:text-[#1F1B16]'
                }`}
              >
                <Pin className="h-3 w-3" aria-hidden="true" />
                <span>{pinned ? 'Pinned' : 'Pin'}</span>
              </button>
              {editingNoteId && (
                <button
                  type="button"
                  onClick={resetComposer}
                  className="inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-[#DFD3C0] bg-[#FFFDF9] px-2.5 py-1 text-xs text-[#574E43] hover:bg-[#F5EFE4]"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                  Cancel
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="note-title" className="block text-xs font-medium text-[#3A3229]">
                Note Title
              </label>
              <input
                id="note-title"
                type="text"
                placeholder="e.g., Newton's Laws & Free Body Diagrams"
                value={title}
                maxLength={120}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (formError) setFormError(null);
                }}
                className="input-focus-glow mt-1 min-h-[42px] w-full rounded-[10px] border border-[#DFD3C0] bg-[#F7F1E6] px-3.5 py-2 text-sm text-[#1F1B16] placeholder:text-[#8C7F70]"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="note-subject" className="block text-xs font-medium text-[#3A3229]">
                Subject Tag
              </label>
              <div className="mt-1 grid grid-cols-1 gap-2 sm:grid-cols-2">
                <select
                  id="note-subject"
                  value={subjectChoice}
                  onChange={(e) => {
                    setSubjectChoice(e.target.value);
                    if (formError) setFormError(null);
                  }}
                  className="input-focus-glow min-h-[40px] w-full rounded-[10px] border border-[#DFD3C0] bg-[#F7F1E6] px-3 py-2 text-xs text-[#1F1B16]"
                >
                  {COMMON_SUBJECTS.map((subj) => (
                    <option key={subj} value={subj} className="bg-[#FFFDF9] text-[#1F1B16]">
                      {subj}
                    </option>
                  ))}
                  <option value={CUSTOM_OPTION} className="bg-[#FFFDF9] text-[#1F1B16]">
                    Other (Custom Tag)
                  </option>
                </select>
                {subjectChoice === CUSTOM_OPTION && (
                  <input
                    type="text"
                    aria-label="Custom subject tag"
                    placeholder="e.g., Economics, Physics"
                    value={customSubject}
                    maxLength={50}
                    onChange={(e) => {
                      setCustomSubject(e.target.value);
                      if (formError) setFormError(null);
                    }}
                    className="input-focus-glow min-h-[40px] w-full rounded-[10px] border border-[#DFD3C0] bg-[#F7F1E6] px-3 py-2 text-xs text-[#1F1B16] placeholder:text-[#8C7F70]"
                  />
                )}
              </div>
            </div>
          </div>

          {/* Structured Block Chips Bar */}
          <div>
            <span className="block text-xs font-medium text-[#3A3229]">
              Add Structured Block
            </span>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {BLOCK_TYPES.map((bType) => {
                const meta = NOTE_BLOCK_META[bType];
                return (
                  <button
                    key={bType}
                    type="button"
                    onClick={() => handleAddBlockChip(bType)}
                    className="press-spring inline-flex min-h-[32px] items-center gap-1 rounded-lg border border-[#DFD3C0] bg-[#F7F1E6] px-2.5 py-1 text-[11px] font-medium text-[#3A3229] transition-colors hover:border-[#8C6239]/50 hover:bg-[#EFE6D5] hover:text-[#1F1B16]"
                  >
                    <Plus className="h-3 w-3" style={{ color: meta.color }} aria-hidden="true" />
                    <span>{meta.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Blocks Stack */}
          <div className="space-y-3">
            {blocks.map((blk) => {
              const meta = NOTE_BLOCK_META[blk.type];
              return (
                <div
                  key={blk.id}
                  className="rounded-[12px] border border-[#E6DAC7] bg-[#FAF6EE] p-3"
                >
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <select
                      aria-label="Block type"
                      value={blk.type}
                      onChange={(e) => handleChangeBlockType(blk.id, e.target.value as NoteBlockType)}
                      style={{ color: meta.color }}
                      className="rounded-md border border-[#DFD3C0] bg-[#FFFDF9] px-2 py-1 text-[11px] font-semibold focus:outline-none focus:ring-1 focus:ring-[#5E6F52]"
                    >
                      {BLOCK_TYPES.map((t) => (
                        <option key={t} value={t} className="bg-[#FFFDF9] text-[#1F1B16]">
                          {NOTE_BLOCK_META[t].label}
                        </option>
                      ))}
                    </select>

                    {/* Inline Emphasis, Formula/Code & Bullet Toolbar */}
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => applyInlineFormat(blk.id, 'bold')}
                        title="Bold (**text**)"
                        aria-label="Insert bold formatting"
                        className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[#574E43] hover:bg-[#E8DEC9] hover:text-[#1F1B16]"
                      >
                        <Bold className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => applyInlineFormat(blk.id, 'italic')}
                        title="Italic (*text*)"
                        aria-label="Insert italic formatting"
                        className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[#574E43] hover:bg-[#E8DEC9] hover:text-[#1F1B16]"
                      >
                        <Italic className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => applyInlineFormat(blk.id, 'code')}
                        title="Formula / Code (`expr`)"
                        aria-label="Insert formula or code formatting"
                        className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[#574E43] hover:bg-[#E8DEC9] hover:text-[#4A5940]"
                      >
                        <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => applyInlineFormat(blk.id, 'bullet')}
                        title="Bullet item (- item)"
                        aria-label="Insert bullet list item"
                        className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[#574E43] hover:bg-[#E8DEC9] hover:text-[#1F1B16]"
                      >
                        <List className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      {blocks.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveBlock(blk.id)}
                          aria-label="Remove block"
                          className="ml-1 inline-flex h-7 w-7 items-center justify-center rounded-md text-[#73685B] hover:bg-rose-50 hover:text-rose-700"
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>

                  <textarea
                    ref={(el) => {
                      if (el) blockInputRefs.current.set(blk.id, el);
                      else blockInputRefs.current.delete(blk.id);
                    }}
                    rows={3}
                    value={blk.content}
                    placeholder={meta.placeholder}
                    onChange={(e) => handleUpdateBlockContent(blk.id, e.target.value)}
                    className={`input-focus-glow w-full resize-y rounded-[8px] border border-[#DFD3C0] bg-[#FFFDF9] px-3 py-2 text-xs leading-relaxed text-[#1F1B16] placeholder:text-[#8C7F70] ${
                      blk.type === 'formula' ? 'font-mono' : ''
                    }`}
                  />
                </div>
              );
            })}
          </div>

          {formError && (
            <p role="alert" className="animate-error-fade text-xs font-medium text-rose-600">
              {formError}
            </p>
          )}

          <button
            type="submit"
            style={{ background: 'linear-gradient(135deg, #5E6F52, #435239)' }}
            className="press-spring flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[11px] px-4 py-2.5 text-sm font-semibold text-white shadow-[0_6px_16px_rgba(94,111,82,0.24)] transition-all hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5E6F52]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>{editingNoteId ? 'Update Digital Note' : 'Save Digital Note'}</span>
          </button>
        </form>

        {/* Right: Search, Subject Filter & Structured Note Cards */}
        <div className="space-y-4 lg:col-span-7">
          {/* Search & Subject Filter Controls */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-[1fr_200px]">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#73685B]"
                aria-hidden="true"
              />
              <input
                type="text"
                aria-label="Search digital notes"
                placeholder="Search notes, formulas, doubts..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="input-focus-glow min-h-[42px] w-full rounded-[10px] border border-[#DFD3C0] bg-[#FFFDF9] py-2 pl-9 pr-3 text-sm text-[#1F1B16] placeholder:text-[#8C7F70]"
              />
            </div>

            <select
              aria-label="Filter notes by subject"
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
              className="input-focus-glow min-h-[42px] w-full rounded-[10px] border border-[#DFD3C0] bg-[#FFFDF9] px-3 py-2 text-sm text-[#1F1B16]"
            >
              <option value="ALL" className="bg-[#FFFDF9] text-[#1F1B16]">
                All Subjects
              </option>
              {subjectFilterOptions.map((subj) => (
                <option key={subj} value={subj} className="bg-[#FFFDF9] text-[#1F1B16]">
                  {subj}
                </option>
              ))}
            </select>
          </div>

          {notes.length === 0 ? (
            <div className="animate-filter-settle flex flex-col items-center justify-center rounded-[16px] border border-dashed border-[#D6C7B2] bg-[#FFFDF9] px-6 py-14 text-center">
              <NotebookPen className="h-6 w-6 text-[#8C6239]" aria-hidden="true" />
              <p className="mt-3 text-sm font-semibold text-[#1F1B16]">No digital notes yet</p>
              <p className="mt-1 max-w-sm text-xs text-[#574E43]">
                Create structured concept, formula, or revision cue notes on the left, or load starter notes.
              </p>
              <button
                type="button"
                onClick={onLoadSampleNotes}
                className="press-spring mt-4 inline-flex min-h-[38px] items-center rounded-full border border-[#DFD3C0] bg-[#F7F1E6] px-4 py-1.5 text-xs font-semibold text-[#1F1B16] hover:bg-[#EFE6D5]"
              >
                Load Sample Notes
              </button>
            </div>
          ) : filteredAndSortedNotes.length === 0 ? (
            <div className="animate-filter-settle rounded-[16px] border border-dashed border-[#D6C7B2] bg-[#FFFDF9] px-6 py-12 text-center">
              <p className="text-sm font-semibold text-[#1F1B16]">No notes match your filter</p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSubjectFilter('ALL');
                }}
                className="mt-3 text-xs font-semibold text-[#B85D3B] underline underline-offset-2"
              >
                Reset Search &amp; Subject Filter
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {filteredAndSortedNotes.map((note) => {
                const subjColor = getSubjectColor(note.subject);
                return (
                  <article
                    key={note.id}
                    className={`animate-filter-settle relative overflow-hidden rounded-[16px] border p-4 transition-colors sm:p-5 ${
                      note.pinned
                        ? 'border-[#D97706]/35 bg-[#FBF5E8]'
                        : 'border-[#DFD3C0] bg-[#FFFDF9]'
                    }`}
                  >
                    {note.pinned && (
                      <div
                        aria-hidden="true"
                        className="absolute inset-x-0 top-0 h-[2px]"
                        style={{ background: 'linear-gradient(90deg, #D97706, #B85D3B)' }}
                      />
                    )}

                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#574E43]">
                          <span className="inline-flex items-center gap-1.5 font-semibold text-[#1F1B16]">
                            <span
                              aria-hidden="true"
                              className="h-2 w-2 rounded-full"
                              style={{ backgroundColor: subjColor }}
                            />
                            {note.subject}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            {note.blocks.length} {note.blocks.length === 1 ? 'block' : 'blocks'}
                          </span>
                          {note.pinned && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-semibold text-[#B45309]">Pinned Priority</span>
                            </>
                          )}
                        </div>
                        <h3 className="mt-1 font-display text-base font-semibold text-[#1F1B16]">
                          {note.title}
                        </h3>
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onTogglePin(note.id)}
                          aria-label={note.pinned ? `Unpin ${note.title}` : `Pin ${note.title}`}
                          className={`press-spring inline-flex h-8 w-8 items-center justify-center rounded-lg border transition-colors ${
                            note.pinned
                              ? 'border-[#D97706]/40 bg-[#FEF3C7] text-[#B45309]'
                              : 'border-[#DFD3C0] bg-[#FAF6EE] text-[#574E43] hover:border-[#8C6239]/45 hover:text-[#1F1B16]'
                          }`}
                        >
                          <Pin className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleLoadNoteForEdit(note)}
                          aria-label={`Edit ${note.title}`}
                          className="press-spring inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#DFD3C0] bg-[#FAF6EE] text-[#574E43] transition-colors hover:border-[#8C6239]/45 hover:text-[#1F1B16]"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (editingNoteId === note.id) resetComposer();
                            onDeleteNote(note.id);
                          }}
                          aria-label={`Delete ${note.title}`}
                          className="press-spring inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#DFD3C0] bg-[#FAF6EE] text-[#574E43] transition-colors hover:border-rose-400 hover:bg-rose-50 hover:text-rose-700"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    {/* Structured Note Blocks */}
                    <div className="mt-4 space-y-2.5 border-t border-[#E8DEC9] pt-3.5">
                      {note.blocks.map((blk) => {
                        const meta = NOTE_BLOCK_META[blk.type];
                        return (
                          <div
                            key={blk.id}
                            className="rounded-[10px] border border-[#E6DAC7] bg-[#FAF6EE] px-3.5 py-2.5"
                          >
                            <div
                              className="mb-1 text-[11px] font-semibold"
                              style={{ color: meta.color }}
                            >
                              {meta.label}
                            </div>
                            <FormattedBlockContent
                              content={blk.content}
                              isFormula={blk.type === 'formula'}
                            />
                          </div>
                        );
                      })}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
