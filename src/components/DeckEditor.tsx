import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  FileSpreadsheet,
  Loader2,
  Play,
  Plus,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { LAYOUT_OPTIONS, THEME_PRESETS, VISUAL_MOTIFS } from '../data/seedDecks.ts';
import { useDebouncedDeckSave } from '../hooks/useDebouncedDeckSave.ts';
import {
  downloadDeckAsPptx,
  GeneratedPptxArtifact,
  triggerBlobDownload,
} from '../lib/pptxDownload.ts';
import {
  DeckData,
  DeckThemeId,
  SlideData,
  SlideLayout,
  VisualMotif,
} from '../types/deck.ts';
import { SlideRenderer } from './SlideRenderer.tsx';

interface DeckEditorProps {
  deck: DeckData;
  onUpdateDeck: (updated: DeckData) => void;
  onPresent: () => void;
  onOpenExport: () => void;
  readyPptx?: GeneratedPptxArtifact | null;
  onDismissReadyPptx?: () => void;
}

function formatUpdatedDate() {
  return new Date().toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function DeckEditor({
  deck: initialDeck,
  onUpdateDeck,
  onPresent,
  onOpenExport,
  readyPptx = null,
  onDismissReadyPptx,
}: DeckEditorProps) {
  const { deck, saveStatus, modifyDeck, flushSave } = useDebouncedDeckSave({
    initialDeck,
    onSave: onUpdateDeck,
  });

  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [customAiPrompt, setCustomAiPrompt] = useState('');
  const [refiningAction, setRefiningAction] = useState<string | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [pptxDownloading, setPptxDownloading] = useState(false);
  const [pptxError, setPptxError] = useState<string | null>(null);

  const safeIndex = Math.min(activeSlideIndex, Math.max(0, deck.slides.length - 1));
  const activeSlide = deck.slides[safeIndex];

  const updateSlideAt = (idx: number, patch: Partial<SlideData>) => {
    modifyDeck((prev) => ({
      ...prev,
      updatedAt: formatUpdatedDate(),
      slides: prev.slides.map((s, i) => (i === idx ? { ...s, ...patch } : s)),
    }));
  };

  const handleLayoutChange = (layout: SlideLayout) => {
    if (!activeSlide) return;
    const patch: Partial<SlideData> = { layout };
    if (layout === 'metric-showcase' && (!activeSlide.metrics || activeSlide.metrics.length === 0)) {
      patch.metrics = [
        { label: 'Core Metric', value: '$18.4M', delta: '+42% YoY' },
        { label: 'Efficiency Gain', value: '3.4x', delta: 'Verified' },
        { label: 'Net Retention', value: '134%', delta: 'Enterprise' },
      ];
    }
    if (layout === 'roadmap-sequence' && (!activeSlide.roadmap || activeSlide.roadmap.length === 0)) {
      patch.roadmap = [
        { phase: 'Q1 2027', title: 'Architecture', detail: 'Complete core infrastructure rollout.' },
        { phase: 'Q2 2027', title: 'Pilot Cohort', detail: 'Onboard initial flagship enterprise partners.' },
        { phase: 'Q4 2027', title: 'Scale Phase', detail: 'Expand automated multi-region distribution.' },
      ];
    }
    if (
      (layout === 'split-editorial' || layout === 'bento-three-up') &&
      activeSlide.bullets.length === 0
    ) {
      patch.bullets = [
        'Primary Insight: Frame the central argument with concrete evidence.',
        'Operational Shift: Show the structural mechanism behind the outcome.',
        'Strategic Advantage: Clarify long-term defensibility.',
      ];
    }
    updateSlideAt(safeIndex, patch);
  };

  const handleAddSlide = () => {
    const newSlide: SlideData = {
      id: `slide-${Date.now()}`,
      layout: 'split-editorial',
      kicker: `Section 0${deck.slides.length + 1}`,
      title: 'New Narrative Frame',
      subtitle: 'Refine this thesis statement to carry the next beat of your presentation.',
      bullets: [
        'State the first supporting point with precision.',
        'Anchor the second point with measurable evidence.',
        'Close with a clear transition into the next slide.',
      ],
      visualMotif: 'prism',
      speakerNotes: 'Introduce this slide calmly and connect it back to the central deck thesis.',
    };
    const insertIdx = safeIndex + 1;
    modifyDeck((prev) => ({
      ...prev,
      updatedAt: formatUpdatedDate(),
      slides: [
        ...prev.slides.slice(0, insertIdx),
        newSlide,
        ...prev.slides.slice(insertIdx),
      ],
    }));
    setActiveSlideIndex(insertIdx);
  };

  const handleDuplicateSlide = (idx: number) => {
    const source = deck.slides[idx];
    if (!source) return;
    const clone: SlideData = {
      ...source,
      id: `slide-${Date.now()}-copy`,
      title: `${source.title} (Copy)`,
    };
    modifyDeck((prev) => ({
      ...prev,
      updatedAt: formatUpdatedDate(),
      slides: [
        ...prev.slides.slice(0, idx + 1),
        clone,
        ...prev.slides.slice(idx + 1),
      ],
    }));
    setActiveSlideIndex(idx + 1);
  };

  const handleDeleteSlide = (idx: number) => {
    if (deck.slides.length <= 1) return;
    const nextLength = deck.slides.length - 1;
    modifyDeck((prev) => ({
      ...prev,
      updatedAt: formatUpdatedDate(),
      slides: prev.slides.filter((_, i) => i !== idx),
    }));
    setActiveSlideIndex(Math.max(0, Math.min(idx, nextLength - 1)));
  };

  const handleMoveSlide = (idx: number, direction: -1 | 1) => {
    const target = idx + direction;
    if (target < 0 || target >= deck.slides.length) return;
    modifyDeck((prev) => {
      const nextSlides = [...prev.slides];
      const [moved] = nextSlides.splice(idx, 1);
      nextSlides.splice(target, 0, moved);
      return {
        ...prev,
        updatedAt: formatUpdatedDate(),
        slides: nextSlides,
      };
    });
    setActiveSlideIndex(target);
  };

  const handleAiRefine = async (
    action: 'sharpen' | 'executive-tone' | 'expand-notes' | 'generate-next' | 'custom'
  ) => {
    if (!activeSlide) return;
    if (action === 'custom' && !customAiPrompt.trim()) {
      setAiError('Enter an instruction for the AI slide editor first.');
      return;
    }

    setAiError(null);
    setRefiningAction(action);

    try {
      const res = await fetch('/api/slides/refine', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          slide: activeSlide,
          deckTitle: deck.title,
          action,
          instruction: customAiPrompt.trim(),
        }),
      });
      const rawText = await res.text();
      let data: { slide?: SlideData; error?: string } = {};
      try {
        data = rawText ? JSON.parse(rawText) : {};
      } catch {
        throw new Error(
          res.ok
            ? 'Received an invalid response while refining slide.'
            : `Server returned status ${res.status}. Please retry.`
        );
      }
      if (!res.ok || !data.slide) {
        throw new Error(data.error || 'Failed to refine slide.');
      }

      if (action === 'generate-next') {
        const insertIdx = safeIndex + 1;
        modifyDeck((prev) => ({
          ...prev,
          updatedAt: formatUpdatedDate(),
          slides: [
            ...prev.slides.slice(0, insertIdx),
            data.slide!,
            ...prev.slides.slice(insertIdx),
          ],
        }));
        setActiveSlideIndex(insertIdx);
      } else {
        updateSlideAt(safeIndex, data.slide);
        if (action === 'custom') setCustomAiPrompt('');
      }
    } catch (err: unknown) {
      setAiError(err instanceof Error ? err.message : 'Unable to refine slide with Gemini.');
    } finally {
      setRefiningAction(null);
    }
  };

  const handleDownloadPptx = async () => {
    if (pptxDownloading) return;
    flushSave();
    setPptxError(null);
    setPptxDownloading(true);
    try {
      await downloadDeckAsPptx(deck);
    } catch (err: unknown) {
      setPptxError(err instanceof Error ? err.message : 'Unable to download PowerPoint file.');
    } finally {
      setPptxDownloading(false);
    }
  };

  if (!activeSlide) return null;

  return (
    <main className="mx-auto max-w-[1440px] px-4 pt-6 pb-16 md:px-10">
      {/* Studio Workspace Sub-Bar */}
      <div className="glass-panel mb-6 flex flex-col gap-4 rounded-[2rem] px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <input
            type="text"
            aria-label="Deck Title"
            value={deck.title}
            onChange={(e) =>
              modifyDeck((prev) => ({
                ...prev,
                title: e.target.value,
                updatedAt: formatUpdatedDate(),
              }))
            }
            className="font-display w-full truncate bg-transparent text-xl font-bold tracking-tight text-[#171717] focus:outline-none md:text-2xl"
          />
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748b]">
            <span className="tabular-nums">{deck.slides.length} slides</span>
            <span aria-hidden="true">·</span>
            <span>{deck.category}</span>
            <span aria-hidden="true">·</span>
            <span>Updated {deck.updatedAt}</span>
            <span aria-hidden="true">·</span>
            <span
              role="status"
              aria-live="polite"
              className={`inline-flex items-center gap-1.5 font-medium transition-colors duration-200 whitespace-nowrap ${
                saveStatus === 'saving' ? 'text-[#635bff]' : 'text-[#15803d]'
              }`}
            >
              {saveStatus === 'saving' ? (
                <>
                  <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                  <span>Autosaving...</span>
                </>
              ) : (
                <>
                  <Check className="h-3 w-3" aria-hidden="true" />
                  <span>All changes saved</span>
                </>
              )}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Liquid Glass Theme Switcher Button Bar */}
          <div className="liquid-glass-bar flex items-center gap-1 rounded-full p-1">
            {Object.values(THEME_PRESETS).map((preset) => {
              const active = deck.theme === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() =>
                    modifyDeck((prev) => ({
                      ...prev,
                      theme: preset.id as DeckThemeId,
                      updatedAt: formatUpdatedDate(),
                    }))
                  }
                  className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all whitespace-nowrap ${
                    active
                      ? 'liquid-glass-pill-active'
                      : 'text-[#494552] hover:bg-white/60 hover:text-[#171717]'
                  }`}
                >
                  {preset.name.split(' ')[0]}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            disabled={pptxDownloading}
            onClick={() => void handleDownloadPptx()}
            className="liquid-glass-btn inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2.5 text-xs font-semibold text-[#171717] whitespace-nowrap shrink-0 disabled:opacity-60"
          >
            {pptxDownloading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#635bff]" aria-hidden="true" />
            ) : (
              <FileSpreadsheet className="h-3.5 w-3.5 text-[#635bff]" aria-hidden="true" />
            )}
            <span>{pptxDownloading ? 'Building PPTX...' : 'Download PPTX'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              flushSave();
              onOpenExport();
            }}
            className="liquid-glass-btn inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2.5 text-xs font-semibold text-[#171717] whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5 text-[#635bff]" aria-hidden="true" />
            <span>Export</span>
          </button>

          <button
            type="button"
            onClick={() => {
              flushSave();
              onPresent();
            }}
            className="liquid-glass-btn-active inline-flex cursor-pointer items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold whitespace-nowrap shrink-0"
          >
            <Play className="h-3.5 w-3.5 fill-[#a78bfa] text-[#a78bfa]" aria-hidden="true" />
            <span>Present</span>
          </button>
        </div>
      </div>

      {readyPptx && (
        <div
          role="status"
          className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#22c55e]/30 bg-[#dcfce7]/80 px-5 py-3 text-xs text-[#14532d] backdrop-blur-md"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#16a34a]" aria-hidden="true" />
            <span className="truncate font-medium">
              PowerPoint generated:{' '}
              <strong className="font-mono">{readyPptx.filename}</strong> (
              {Math.max(1, Math.round(readyPptx.sizeBytes / 1024))} KB)
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => triggerBlobDownload(readyPptx.blob, readyPptx.filename)}
              className="liquid-glass-btn-active inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold"
            >
              <Download className="h-3 w-3 text-[#a78bfa]" />
              <span>Download .pptx</span>
            </button>
            {onDismissReadyPptx && (
              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={onDismissReadyPptx}
                className="cursor-pointer rounded-full p-1 text-[#14532d]/70 hover:bg-black/5 hover:text-[#14532d]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      )}

      {pptxError && (
        <div
          role="alert"
          className="mb-5 flex items-start gap-2.5 rounded-2xl border border-[#ba1a1a]/25 bg-[#ffdad6]/75 px-5 py-3 text-xs text-[#93000a]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{pptxError}</span>
        </div>
      )}

      {/* 12-Column Composition Workspace */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Rail: Presentation Filmstrip */}
        <aside className="glass-panel flex flex-col justify-between rounded-[2rem] p-4 lg:col-span-3 lg:max-h-[760px]">
          <div className="mb-3 flex items-center justify-between px-1">
            <h2 className="font-display text-sm font-bold text-[#171717]">Filmstrip</h2>
            <div className="liquid-glass-bar flex items-center gap-1 rounded-full p-1">
              <button
                type="button"
                onClick={handleAddSlide}
                className="inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold text-[#171717] hover:bg-white/80"
              >
                <Plus className="h-3 w-3" />
                <span>Slide</span>
              </button>
              <button
                type="button"
                disabled={refiningAction !== null}
                onClick={() => handleAiRefine('generate-next')}
                className="liquid-glass-pill-active inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold disabled:opacity-50"
              >
                {refiningAction === 'generate-next' ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <Sparkles className="h-3 w-3" />
                )}
                <span>AI Next</span>
              </button>
            </div>
          </div>

          <div className="flex flex-1 gap-3 overflow-x-auto pb-2 lg:flex-col lg:overflow-x-hidden lg:overflow-y-auto lg:pr-1">
            {deck.slides.map((slide, idx) => {
              const isSelected = idx === safeIndex;
              return (
                <div
                  key={slide.id}
                  className={`group relative w-44 shrink-0 rounded-[1.1rem] p-2 transition-all lg:w-full ${
                    isSelected
                      ? 'bg-[#a78bfa]/14 ring-2 ring-[#635bff]'
                      : 'bg-white/60 ring-1 ring-black/[0.06] hover:ring-[#a78bfa]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setActiveSlideIndex(idx)}
                    className="w-full cursor-pointer text-left"
                  >
                    <div className="overflow-hidden rounded-[0.875rem] border border-black/[0.08]">
                      <SlideRenderer
                        slide={slide}
                        themeId={deck.theme}
                        slideNumber={idx + 1}
                        totalSlides={deck.slides.length}
                        size="thumb"
                      />
                    </div>
                    <div className="mt-2 flex items-center justify-between gap-2 px-1">
                      <span className="truncate text-xs font-semibold text-[#171717]">
                        {slide.title}
                      </span>
                      <span className="font-mono text-[11px] text-[#64748b] tabular-nums">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                    </div>
                  </button>

                  {/* Filmstrip Hover Actions */}
                  <div className="mt-1.5 flex items-center justify-end gap-1 px-1 opacity-80 transition-opacity group-hover:opacity-100">
                    <button
                      type="button"
                      aria-label="Move slide up"
                      disabled={idx === 0}
                      onClick={() => handleMoveSlide(idx, -1)}
                      className="cursor-pointer rounded-full p-1 text-[#64748b] hover:bg-black/5 hover:text-[#171717] disabled:opacity-30"
                    >
                      <ArrowUp className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      aria-label="Move slide down"
                      disabled={idx === deck.slides.length - 1}
                      onClick={() => handleMoveSlide(idx, 1)}
                      className="cursor-pointer rounded-full p-1 text-[#64748b] hover:bg-black/5 hover:text-[#171717] disabled:opacity-30"
                    >
                      <ArrowDown className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      aria-label="Duplicate slide"
                      onClick={() => handleDuplicateSlide(idx)}
                      className="cursor-pointer rounded-full p-1 text-[#64748b] hover:bg-black/5 hover:text-[#171717]"
                    >
                      <Copy className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      aria-label="Delete slide"
                      disabled={deck.slides.length <= 1}
                      onClick={() => handleDeleteSlide(idx)}
                      className="cursor-pointer rounded-full p-1 text-[#64748b] hover:bg-[#ffdad6] hover:text-[#ba1a1a] disabled:opacity-30"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </aside>

        {/* Center Stage: Nested Slide Preview Viewport & Speaker Notes */}
        <section className="flex flex-col gap-5 lg:col-span-6">
          <div className="glass-panel rounded-[2rem] p-4 md:p-6">
            <div className="overflow-hidden rounded-[1.25rem] border border-black/[0.08] shadow-[0_12px_36px_-8px_rgba(23,23,23,0.12)]">
              <SlideRenderer
                slide={activeSlide}
                themeId={deck.theme}
                slideNumber={safeIndex + 1}
                totalSlides={deck.slides.length}
                size="stage"
              />
            </div>

            {/* Stage Liquid Glass Navigation Bar */}
            <div className="liquid-glass-bar mt-4 flex items-center justify-between rounded-full p-1.5">
              <button
                type="button"
                disabled={safeIndex === 0}
                onClick={() => setActiveSlideIndex((i) => Math.max(0, i - 1))}
                className="liquid-glass-btn inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold text-[#171717] disabled:opacity-35"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                <span>Previous</span>
              </button>

              <span className="font-mono text-xs font-medium text-[#494552] tabular-nums">
                Slide {String(safeIndex + 1).padStart(2, '0')} of{' '}
                {String(deck.slides.length).padStart(2, '0')}
              </span>

              <button
                type="button"
                disabled={safeIndex === deck.slides.length - 1}
                onClick={() =>
                  setActiveSlideIndex((i) => Math.min(deck.slides.length - 1, i + 1))
                }
                className="liquid-glass-btn inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold text-[#171717] disabled:opacity-35"
              >
                <span>Next</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Speaker Notes Card */}
          <div className="glass-panel rounded-[2rem] p-5 md:p-6">
            <div className="flex items-center justify-between">
              <label
                htmlFor="speaker-notes"
                className="font-display text-sm font-bold text-[#171717]"
              >
                Presenter Notes
              </label>
              <button
                type="button"
                disabled={refiningAction !== null}
                onClick={() => handleAiRefine('expand-notes')}
                className="liquid-glass-pill-active inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all disabled:opacity-50"
              >
                {refiningAction === 'expand-notes' ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <Sparkles className="h-3 w-3" />
                )}
                <span>Expand Script</span>
              </button>
            </div>
            <textarea
              id="speaker-notes"
              rows={3}
              value={activeSlide.speakerNotes}
              onChange={(e) => updateSlideAt(safeIndex, { speakerNotes: e.target.value })}
              placeholder="Write talking points and transition cues for this slide..."
              className="mt-3 w-full resize-none rounded-2xl border border-black/[0.08] bg-white/80 p-3.5 text-sm leading-relaxed text-[#202124] focus:border-[#635bff] focus:outline-none"
            />
          </div>
        </section>

        {/* Right Rail: Narrative Inspector & AI Refinement */}
        <aside className="glass-panel flex flex-col gap-5 rounded-[2rem] p-5 lg:col-span-3 lg:max-h-[760px] lg:overflow-y-auto">
          <div>
            <h2 className="font-display text-sm font-bold text-[#171717]">
              AI Slide Refinement
            </h2>
            <div className="mt-2.5 flex flex-wrap gap-2">
              <button
                type="button"
                disabled={refiningAction !== null}
                onClick={() => handleAiRefine('sharpen')}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#171717] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#4a3ee6] disabled:opacity-55"
              >
                {refiningAction === 'sharpen' ? (
                  <Loader2 className="h-3 w-3 animate-spin text-[#a78bfa]" />
                ) : (
                  <Sparkles className="h-3 w-3 text-[#a78bfa]" />
                )}
                <span>Sharpen Copy</span>
              </button>
              <button
                type="button"
                disabled={refiningAction !== null}
                onClick={() => handleAiRefine('executive-tone')}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-black/[0.1] bg-white px-3.5 py-2 text-xs font-semibold text-[#171717] transition-colors hover:border-[#635bff] hover:text-[#635bff] disabled:opacity-55"
              >
                {refiningAction === 'executive-tone' && (
                  <Loader2 className="h-3 w-3 animate-spin" />
                )}
                <span>Executive Tone</span>
              </button>
            </div>

            <div className="mt-3 flex gap-2">
              <input
                type="text"
                value={customAiPrompt}
                onChange={(e) => setCustomAiPrompt(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAiRefine('custom');
                  }
                }}
                placeholder="Custom AI instruction..."
                className="min-w-0 flex-1 rounded-full border border-black/[0.1] bg-white/90 px-3.5 py-2 text-xs text-[#171717] placeholder:text-[#64748b] focus:border-[#635bff] focus:outline-none"
              />
              <button
                type="button"
                disabled={refiningAction !== null}
                onClick={() => handleAiRefine('custom')}
                className="cursor-pointer rounded-full bg-[#a78bfa] px-3.5 py-2 text-xs font-semibold text-[#171717] transition-colors hover:bg-[#635bff] hover:text-white disabled:opacity-50"
              >
                Apply
              </button>
            </div>

            {aiError && (
              <div
                role="alert"
                className="mt-2.5 flex items-start gap-2 rounded-xl bg-[#ffdad6]/70 p-2.5 text-xs text-[#93000a]"
              >
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{aiError}</span>
              </div>
            )}
          </div>

          <hr className="border-black/[0.07]" />

          {/* Layout & Visual Motif Selectors */}
          <div className="flex flex-col gap-3">
            <label className="text-xs font-semibold text-[#494552]">Slide Layout</label>
            <div className="grid grid-cols-2 gap-1.5">
              {LAYOUT_OPTIONS.map((opt) => {
                const active = activeSlide.layout === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => handleLayoutChange(opt.id)}
                    className={`cursor-pointer rounded-xl px-2.5 py-2 text-left text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-[#a78bfa]/20 text-[#4a3ee6] ring-1 ring-[#a78bfa]'
                        : 'bg-white/75 text-[#494552] ring-1 ring-black/[0.06] hover:text-[#171717]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <label htmlFor="motif-select" className="mt-1 text-xs font-semibold text-[#494552]">
              Editorial Motif
            </label>
            <select
              id="motif-select"
              value={activeSlide.visualMotif}
              onChange={(e) =>
                updateSlideAt(safeIndex, { visualMotif: e.target.value as VisualMotif })
              }
              className="rounded-xl border border-black/[0.1] bg-white px-3 py-2 text-xs font-medium text-[#171717] focus:border-[#635bff] focus:outline-none"
            >
              {VISUAL_MOTIFS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          <hr className="border-black/[0.07]" />

          {/* Content Fields */}
          <div className="flex flex-col gap-3">
            <div>
              <label htmlFor="slide-kicker" className="text-xs font-semibold text-[#494552]">
                Kicker
              </label>
              <input
                id="slide-kicker"
                type="text"
                value={activeSlide.kicker}
                onChange={(e) => updateSlideAt(safeIndex, { kicker: e.target.value })}
                className="mt-1 w-full rounded-xl border border-black/[0.1] bg-white px-3 py-2 text-xs text-[#171717] focus:border-[#635bff] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="slide-title" className="text-xs font-semibold text-[#494552]">
                Headline
              </label>
              <textarea
                id="slide-title"
                rows={2}
                value={activeSlide.title}
                onChange={(e) => updateSlideAt(safeIndex, { title: e.target.value })}
                className="mt-1 w-full resize-none rounded-xl border border-black/[0.1] bg-white px-3 py-2 text-xs font-medium text-[#171717] focus:border-[#635bff] focus:outline-none"
              />
            </div>

            {activeSlide.layout !== 'quote-thesis' && (
              <div>
                <label
                  htmlFor="slide-subtitle"
                  className="text-xs font-semibold text-[#494552]"
                >
                  Subtitle
                </label>
                <textarea
                  id="slide-subtitle"
                  rows={2}
                  value={activeSlide.subtitle || ''}
                  onChange={(e) => updateSlideAt(safeIndex, { subtitle: e.target.value })}
                  className="mt-1 w-full resize-none rounded-xl border border-black/[0.1] bg-white px-3 py-2 text-xs text-[#202124] focus:border-[#635bff] focus:outline-none"
                />
              </div>
            )}

            {activeSlide.layout === 'quote-thesis' && (
              <div>
                <label htmlFor="quote-author" className="text-xs font-semibold text-[#494552]">
                  Attribution
                </label>
                <input
                  id="quote-author"
                  type="text"
                  value={activeSlide.quoteAuthor || ''}
                  onChange={(e) => updateSlideAt(safeIndex, { quoteAuthor: e.target.value })}
                  className="mt-1 w-full rounded-xl border border-black/[0.1] bg-white px-3 py-2 text-xs text-[#171717] focus:border-[#635bff] focus:outline-none"
                />
              </div>
            )}

            {(activeSlide.layout === 'split-editorial' ||
              activeSlide.layout === 'bento-three-up' ||
              activeSlide.layout === 'title-hero') && (
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#494552]">
                    {activeSlide.layout === 'title-hero' ? 'Footer Highlights' : 'Key Points'}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      updateSlideAt(safeIndex, {
                        bullets: [...activeSlide.bullets, 'New point detail'],
                      })
                    }
                    className="cursor-pointer text-xs font-semibold text-[#635bff] hover:underline"
                  >
                    + Add
                  </button>
                </div>
                <div className="mt-1.5 flex flex-col gap-2">
                  {activeSlide.bullets.map((bullet, bIdx) => (
                    <div key={bIdx} className="flex items-start gap-1.5">
                      <textarea
                        rows={2}
                        value={bullet}
                        onChange={(e) => {
                          const nextBullets = activeSlide.bullets.map((b, i) =>
                            i === bIdx ? e.target.value : b
                          );
                          updateSlideAt(safeIndex, { bullets: nextBullets });
                        }}
                        className="w-full resize-none rounded-xl border border-black/[0.1] bg-white px-2.5 py-1.5 text-xs text-[#202124] focus:border-[#635bff] focus:outline-none"
                      />
                      <button
                        type="button"
                        aria-label="Remove bullet"
                        onClick={() =>
                          updateSlideAt(safeIndex, {
                            bullets: activeSlide.bullets.filter((_, i) => i !== bIdx),
                          })
                        }
                        className="mt-1 cursor-pointer rounded-full p-1 text-[#64748b] hover:text-[#ba1a1a]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeSlide.layout === 'metric-showcase' && activeSlide.metrics && (
              <div className="flex flex-col gap-2.5">
                <span className="text-xs font-semibold text-[#494552]">Metrics</span>
                {activeSlide.metrics.map((m, mIdx) => (
                  <div
                    key={mIdx}
                    className="grid grid-cols-2 gap-1.5 rounded-xl border border-black/[0.08] bg-white/75 p-2.5"
                  >
                    <input
                      type="text"
                      value={m.label}
                      placeholder="Label"
                      onChange={(e) => {
                        const next = activeSlide.metrics!.map((item, i) =>
                          i === mIdx ? { ...item, label: e.target.value } : item
                        );
                        updateSlideAt(safeIndex, { metrics: next });
                      }}
                      className="col-span-2 rounded-lg border border-black/[0.08] bg-white px-2 py-1 text-xs"
                    />
                    <input
                      type="text"
                      value={m.value}
                      placeholder="Value"
                      onChange={(e) => {
                        const next = activeSlide.metrics!.map((item, i) =>
                          i === mIdx ? { ...item, value: e.target.value } : item
                        );
                        updateSlideAt(safeIndex, { metrics: next });
                      }}
                      className="rounded-lg border border-black/[0.08] bg-white px-2 py-1 font-mono text-xs tabular-nums"
                    />
                    <input
                      type="text"
                      value={m.delta || ''}
                      placeholder="Delta"
                      onChange={(e) => {
                        const next = activeSlide.metrics!.map((item, i) =>
                          i === mIdx ? { ...item, delta: e.target.value } : item
                        );
                        updateSlideAt(safeIndex, { metrics: next });
                      }}
                      className="rounded-lg border border-black/[0.08] bg-white px-2 py-1 text-xs"
                    />
                  </div>
                ))}
              </div>
            )}

            {activeSlide.layout === 'roadmap-sequence' && activeSlide.roadmap && (
              <div className="flex flex-col gap-2.5">
                <span className="text-xs font-semibold text-[#494552]">Roadmap Phases</span>
                {activeSlide.roadmap.map((step, rIdx) => (
                  <div
                    key={rIdx}
                    className="flex flex-col gap-1.5 rounded-xl border border-black/[0.08] bg-white/75 p-2.5"
                  >
                    <input
                      type="text"
                      value={step.phase}
                      placeholder="Phase"
                      onChange={(e) => {
                        const next = activeSlide.roadmap!.map((item, i) =>
                          i === rIdx ? { ...item, phase: e.target.value } : item
                        );
                        updateSlideAt(safeIndex, { roadmap: next });
                      }}
                      className="rounded-lg border border-black/[0.08] bg-white px-2 py-1 text-xs font-semibold text-[#635bff]"
                    />
                    <input
                      type="text"
                      value={step.title}
                      placeholder="Milestone title"
                      onChange={(e) => {
                        const next = activeSlide.roadmap!.map((item, i) =>
                          i === rIdx ? { ...item, title: e.target.value } : item
                        );
                        updateSlideAt(safeIndex, { roadmap: next });
                      }}
                      className="rounded-lg border border-black/[0.08] bg-white px-2 py-1 text-xs font-semibold"
                    />
                    <textarea
                      rows={2}
                      value={step.detail}
                      placeholder="Detail"
                      onChange={(e) => {
                        const next = activeSlide.roadmap!.map((item, i) =>
                          i === rIdx ? { ...item, detail: e.target.value } : item
                        );
                        updateSlideAt(safeIndex, { roadmap: next });
                      }}
                      className="resize-none rounded-lg border border-black/[0.08] bg-white px-2 py-1 text-xs"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>
    </main>
  );
}
