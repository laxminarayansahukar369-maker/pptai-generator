import { AlertCircle, ArrowUpRight, Loader2, LogIn, Play, Sparkles, UserCheck } from 'lucide-react';
import { useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext.tsx';
import { ARCHETYPE_PROMPTS, THEME_PRESETS } from '../data/seedDecks.ts';
import {
  GeneratedPptxArtifact,
  generateDeckPptxArtifact,
  triggerBlobDownload,
} from '../lib/pptxDownload.ts';
import { DeckData, DeckThemeId } from '../types/deck.ts';
import { SlideRenderer } from './SlideRenderer.tsx';

interface StudioHomeProps {
  decks: DeckData[];
  onDeckGenerated: (deck: DeckData, pptxArtifact?: GeneratedPptxArtifact) => void;
  onOpenDeck: (deckId: string) => void;
  onPresentDeck: (deckId: string) => void;
  onBrowseLibrary: () => void;
  onOpenAuthOrDashboard: () => void;
  initialTheme?: DeckThemeId;
}

const TONE_OPTIONS = ['Editorial', 'Executive', 'Visionary', 'Analytical'] as const;
const SLIDE_COUNTS = [6, 8, 10, 12] as const;

export function StudioHome({
  decks,
  onDeckGenerated,
  onOpenDeck,
  onPresentDeck,
  onBrowseLibrary,
  onOpenAuthOrDashboard,
  initialTheme = 'porcelain-editorial',
}: StudioHomeProps) {
  const { user, profile } = useAuth();
  const [prompt, setPrompt] = useState('');
  const [selectedArchetype, setSelectedArchetype] = useState<string | null>(null);
  const [tone, setTone] = useState<string>('Editorial');
  const [slideCount, setSlideCount] = useState<number>(8);
  const [theme, setTheme] = useState<DeckThemeId>(initialTheme);
  const [generationPhase, setGenerationPhase] = useState<'idle' | 'ai' | 'pptx'>('idle');
  const [error, setError] = useState<string | null>(null);

  const submittingRef = useRef(false);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const isGenerating = generationPhase !== 'idle';

  const handleSelectArchetype = (arch: (typeof ARCHETYPE_PROMPTS)[number]) => {
    setSelectedArchetype(arch.id);
    setPrompt(arch.prompt);
    setTone(arch.tone);
    setError(null);
  };

  const handleGenerate = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    // Prevent accidental duplicate requests while a generation is already running
    if (submittingRef.current) return;

    const trimmed = prompt.trim();
    if (!trimmed) {
      setError('Please enter a presentation topic or prompt before clicking Generate PPT.');
      textareaRef.current?.focus();
      return;
    }
    if (trimmed.length < 5) {
      setError('Describe your presentation topic in at least 5 characters.');
      textareaRef.current?.focus();
      return;
    }

    submittingRef.current = true;
    setError(null);
    setGenerationPhase('ai');

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 90000);

    try {
      const matchedArch = ARCHETYPE_PROMPTS.find((a) => a.id === selectedArchetype);
      const res = await fetch('/api/decks/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          prompt: trimmed,
          tone,
          slideCount,
          theme,
          category: matchedArch?.category,
        }),
      });

      const rawText = await res.text();
      let data: { deck?: DeckData; error?: string } = {};
      try {
        data = rawText ? JSON.parse(rawText) : {};
      } catch {
        throw new Error(
          res.ok
            ? 'Received an unreadable response from the presentation server.'
            : `Server returned status ${res.status}. Please try again.`
        );
      }

      if (!res.ok || !data.deck) {
        throw new Error(data.error || 'Failed to generate presentation deck.');
      }

      // Build real PowerPoint (.pptx) binary from generated Gemini slide content
      setGenerationPhase('pptx');
      let pptxArtifact: GeneratedPptxArtifact | undefined;
      try {
        pptxArtifact = await generateDeckPptxArtifact(data.deck);
        triggerBlobDownload(pptxArtifact.blob, pptxArtifact.filename);
      } catch (pptxErr) {
        console.error('PPTX build warning:', pptxErr);
      }

      onDeckGenerated(data.deck, pptxArtifact);
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setError('Generation timed out while waiting for Gemini. Please try again.');
      } else {
        setError(err instanceof Error ? err.message : 'Unable to generate presentation.');
      }
    } finally {
      clearTimeout(timeoutId);
      submittingRef.current = false;
      setGenerationPhase('idle');
    }
  };

  const featuredDecks = decks.slice(0, 4);

  return (
    <main className="mx-auto max-w-[1440px] px-5 pt-10 pb-20 md:px-10 md:pt-14">
      {/* Editorial Hero & Conversational Prompt Engine */}
      <section className="mx-auto max-w-5xl text-center">
        <p className="text-[11px] font-bold tracking-[0.06em] text-[#674bb5] uppercase">
          Narrative Composition Studio
        </p>
        <h1 className="font-display mx-auto mt-3 max-w-4xl text-4xl font-extrabold tracking-[-0.03em] text-[#171717] text-balance sm:text-5xl lg:text-[56px] lg:leading-[1.12]">
          Compose sculptural slide monographs at the speed of thought.
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-[#494552] md:text-lg">
          Frame an executive thesis, select an editorial tone, and generate a complete 16:9
          PowerPoint deck with structured metrics, roadmaps, and presenter scripts.
        </p>

        {/* Liquid Glass Archetype Quick-Start Button Bar */}
        <div
          className="liquid-glass-bar mt-7 inline-flex max-w-full flex-wrap items-center justify-center gap-1.5 rounded-full p-1.5"
          role="group"
          aria-label="Starter Narrative Archetypes"
        >
          {ARCHETYPE_PROMPTS.map((arch) => {
            const active = selectedArchetype === arch.id;
            return (
              <button
                key={arch.id}
                type="button"
                onClick={() => handleSelectArchetype(arch)}
                className={`cursor-pointer rounded-full px-4 py-2 text-[13px] font-semibold transition-all duration-200 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#635bff] ${
                  active
                    ? 'liquid-glass-pill-active'
                    : 'text-[#494552] hover:bg-white/60 hover:text-[#171717]'
                }`}
              >
                {arch.label}
              </button>
            );
          })}
        </div>

        {/* Conversational Prompt Capsule */}
        <form onSubmit={(e) => void handleGenerate(e)} noValidate className="ethereal-halo mt-6 text-left">
          <div className="glass-panel rounded-[2.25rem] p-5 transition-all duration-200 focus-within:border-[#635bff] focus-within:ring-4 focus-within:ring-[#a78bfa]/20 md:p-7">
            <label htmlFor="narrative-prompt" className="sr-only">
              Presentation Narrative Prompt
            </label>
            <textarea
              ref={textareaRef}
              id="narrative-prompt"
              rows={3}
              value={prompt}
              disabled={isGenerating}
              onChange={(e) => {
                setPrompt(e.target.value);
                if (error) setError(null);
              }}
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                  e.preventDefault();
                  void handleGenerate();
                }
              }}
              placeholder="Describe your presentation topic, audience, key metrics, or thesis statement..."
              className="w-full resize-none bg-transparent text-base leading-relaxed text-[#171717] placeholder:text-[#64748b] focus:outline-none disabled:opacity-65 md:text-lg"
            />

            {/* Liquid Glass Controls Rail inside Prompt Engine */}
            <div className="mt-5 flex flex-col gap-3.5 border-t border-black/[0.06] pt-5 xl:flex-row xl:items-center xl:justify-between">
              <div className="flex flex-wrap items-center gap-3">
                {/* Tone Liquid Glass Bar */}
                <div
                  className="liquid-glass-bar inline-flex items-center gap-1 rounded-full p-1"
                  role="group"
                  aria-label="Narrative Tone"
                >
                  <span className="px-2.5 text-[11px] font-semibold text-[#64748b]">Tone</span>
                  {TONE_OPTIONS.map((t) => (
                    <button
                      key={t}
                      type="button"
                      disabled={isGenerating}
                      onClick={() => setTone(t)}
                      className={`cursor-pointer rounded-full px-3 py-1.5 text-xs font-semibold transition-all whitespace-nowrap shrink-0 disabled:opacity-60 ${
                        tone === t
                          ? 'liquid-glass-pill-active'
                          : 'text-[#494552] hover:bg-white/60 hover:text-[#171717]'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>

                {/* Slide Count Liquid Glass Bar */}
                <div
                  className="liquid-glass-bar inline-flex items-center gap-1 rounded-full p-1"
                  role="group"
                  aria-label="Slide Count"
                >
                  <span className="px-2.5 text-[11px] font-semibold text-[#64748b]">Slides</span>
                  {SLIDE_COUNTS.map((count) => (
                    <button
                      key={count}
                      type="button"
                      disabled={isGenerating}
                      onClick={() => setSlideCount(count)}
                      className={`cursor-pointer rounded-full px-2.5 py-1.5 font-mono text-xs font-medium tabular-nums transition-all disabled:opacity-60 ${
                        slideCount === count
                          ? 'liquid-glass-btn-active'
                          : 'text-[#494552] hover:bg-white/60 hover:text-[#171717]'
                      }`}
                    >
                      {count}
                    </button>
                  ))}
                </div>

                {/* Theme Swatches Liquid Glass Bar */}
                <div
                  className="liquid-glass-bar inline-flex items-center gap-1.5 rounded-full px-3 py-1.5"
                  role="group"
                  aria-label="Theme Palette"
                >
                  <span className="mr-1 text-[11px] font-semibold text-[#64748b]">Theme</span>
                  {Object.values(THEME_PRESETS).map((preset) => {
                    const active = theme === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        disabled={isGenerating}
                        title={preset.name}
                        aria-label={`Select ${preset.name} theme`}
                        onClick={() => setTheme(preset.id)}
                        className={`flex h-6 w-6 cursor-pointer items-center justify-center rounded-full border transition-transform disabled:opacity-60 ${
                          active
                            ? 'scale-115 border-[#635bff] ring-2 ring-[#a78bfa]/40'
                            : 'border-black/15 hover:scale-105'
                        }`}
                        style={{ backgroundColor: preset.slideBg }}
                      >
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: preset.accentPrimary }}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="submit"
                disabled={isGenerating}
                className="liquid-glass-btn-active inline-flex cursor-pointer items-center justify-center gap-2.5 rounded-full px-6 py-3 text-sm font-semibold transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-65 whitespace-nowrap shrink-0"
              >
                {generationPhase === 'ai' ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin text-[#a78bfa]" aria-hidden="true" />
                    <span>Generating {slideCount} Slides...</span>
                  </>
                ) : generationPhase === 'pptx' ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin text-[#a78bfa]" aria-hidden="true" />
                    <span>Building PPTX...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4 text-[#a78bfa]" aria-hidden="true" />
                    <span>Generate PPT</span>
                  </>
                )}
              </button>
            </div>

            {error && (
              <div
                role="alert"
                className="mt-4 flex items-start gap-3 rounded-2xl border border-[#ba1a1a]/25 bg-[#ffdad6]/75 px-4 py-3 text-left text-sm text-[#93000a]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}
          </div>
        </form>

        {/* Clean Liquid Glass Account Strip */}
        <div className="mt-5 flex justify-center">
          <button
            type="button"
            onClick={onOpenAuthOrDashboard}
            className="liquid-glass-btn inline-flex cursor-pointer items-center gap-2.5 rounded-full px-4 py-2 text-xs font-semibold text-[#171717]"
          >
            {user ? (
              <UserCheck className="h-3.5 w-3.5 text-[#16a34a]" aria-hidden="true" />
            ) : (
              <LogIn className="h-3.5 w-3.5 text-[#635bff]" aria-hidden="true" />
            )}
            <span>
              {user
                ? `Signed in as ${profile?.fullName || user.displayName || user.email || user.phoneNumber} · Open Dashboard`
                : 'Sign in with Google or Mobile OTP (+91)'}
            </span>
          </button>
        </div>
      </section>

      {/* Editorial Bento Gallery */}
      <section className="mt-16 md:mt-20">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold tracking-[0.06em] text-[#674bb5] uppercase">
              Curated Monographs
            </p>
            <h2 className="font-display mt-1 text-2xl font-bold tracking-tight text-[#171717] md:text-3xl">
              Recent & Featured Decks
            </h2>
          </div>
          <button
            type="button"
            onClick={onBrowseLibrary}
            className="liquid-glass-btn inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-[13px] font-semibold text-[#171717] whitespace-nowrap shrink-0"
          >
            <span>View Full Library ({decks.length})</span>
            <ArrowUpRight className="h-3.5 w-3.5 text-[#635bff]" aria-hidden="true" />
          </button>
        </div>

        {/* 12-Column Asymmetrical Bento Grid */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
          {featuredDecks.map((deck, idx) => {
            const spanClass = idx === 0 || idx === 3 ? 'md:col-span-7' : 'md:col-span-5';
            const themePreset =
              THEME_PRESETS[deck.theme] || THEME_PRESETS['porcelain-editorial'];
            return (
              <article
                key={deck.id}
                className={`glass-panel group flex flex-col justify-between rounded-[2rem] p-6 transition-all duration-200 hover:border-[#a78bfa]/65 ${spanClass}`}
              >
                {/* Nested 16:9 Slide Cover Viewport */}
                <div
                  onClick={() => onOpenDeck(deck.id)}
                  className="cursor-pointer overflow-hidden rounded-[1.25rem] border border-black/[0.08] transition-transform duration-200 group-hover:scale-[1.01]"
                >
                  {deck.slides[0] && (
                    <SlideRenderer
                      slide={deck.slides[0]}
                      themeId={deck.theme}
                      slideNumber={1}
                      totalSlides={deck.slides.length}
                      size="card"
                    />
                  )}
                </div>

                <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                  <div className="min-w-0">
                    <h3 className="font-display truncate text-xl font-semibold tracking-tight text-[#171717]">
                      {deck.title}
                    </h3>
                    <p className="mt-1 truncate text-sm text-[#494552]">{deck.subtitle}</p>
                    <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-[#64748b]">
                      <span className="tabular-nums">{deck.slides.length} slides</span>
                      <span aria-hidden="true">·</span>
                      <span>{deck.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{themePreset.name}</span>
                      <span aria-hidden="true">·</span>
                      <span>{deck.updatedAt}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onOpenDeck(deck.id)}
                      className="liquid-glass-btn cursor-pointer rounded-full px-4 py-2 text-xs font-semibold text-[#171717] whitespace-nowrap"
                    >
                      Edit Deck
                    </button>
                    <button
                      type="button"
                      onClick={() => onPresentDeck(deck.id)}
                      aria-label={`Present ${deck.title}`}
                      className="liquid-glass-btn-active inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </main>
  );
}
