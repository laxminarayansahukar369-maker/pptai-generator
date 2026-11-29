import dotenv from 'dotenv';
import express, { NextFunction, Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';
import { DeckPayload, generatePptxBuffer } from './server/pptxGenerator.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const PRIMARY_GEMINI_MODEL = 'gemini-4-hydrogen';
const FALLBACK_GEMINI_MODEL = 'gemini-3.1-flash-lite';

function getGenAIClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function parseGeminiError(err: unknown): { status: number; message: string; retryable: boolean } {
  const rawMessage = err instanceof Error ? err.message : String(err || 'Unexpected server error.');
  let code = 500;
  let apiStatus = '';
  let cleanMessage = rawMessage;

  try {
    const parsed = JSON.parse(rawMessage);
    const inner = parsed?.error || parsed;
    if (typeof inner?.code === 'number') code = inner.code;
    if (typeof inner?.status === 'string') apiStatus = inner.status;
    if (typeof inner?.message === 'string' && inner.message.trim()) {
      cleanMessage = inner.message.trim();
    }
  } catch {
    if (err && typeof err === 'object' && 'status' in err && typeof (err as { status?: unknown }).status === 'number') {
      code = (err as { status: number }).status;
    }
  }

  const lower = `${apiStatus} ${cleanMessage}`.toLowerCase();

  if (code === 503 || lower.includes('unavailable') || lower.includes('high demand') || lower.includes('overloaded')) {
    return {
      status: 503,
      message: 'Gemini is temporarily experiencing high demand. Please retry in a few seconds.',
      retryable: true,
    };
  }
  if (code === 429 || lower.includes('resource_exhausted') || lower.includes('quota')) {
    return {
      status: 429,
      message: 'Gemini API rate limit reached. Please wait a moment and try again.',
      retryable: true,
    };
  }
  if (code === 403 || lower.includes('permission_denied') || lower.includes('api_key_invalid')) {
    return {
      status: 403,
      message: 'Gemini API key was rejected. Please verify GEMINI_API_KEY in Settings > Secrets.',
      retryable: false,
    };
  }
  if (code === 404 || lower.includes('not_found')) {
    return {
      status: 502,
      message: 'The configured Gemini model could not be reached. Please try again.',
      retryable: false,
    };
  }
  if (lower.includes('fetch failed') || lower.includes('econnreset') || lower.includes('etimedout')) {
    return {
      status: 503,
      message: 'Network interruption while contacting Gemini. Please try again.',
      retryable: true,
    };
  }

  return {
    status: code >= 400 && code < 600 ? code : 500,
    message: cleanMessage,
    retryable: false,
  };
}

async function generateContentResilient(
  ai: GoogleGenAI,
  contents: string,
  config: Record<string, unknown>
) {
  const attempts: { model: string; delayBeforeMs: number }[] = [
    { model: PRIMARY_GEMINI_MODEL, delayBeforeMs: 0 },
    { model: PRIMARY_GEMINI_MODEL, delayBeforeMs: 700 },
    { model: FALLBACK_GEMINI_MODEL, delayBeforeMs: 0 },
    { model: FALLBACK_GEMINI_MODEL, delayBeforeMs: 1100 },
  ];

  let lastError: unknown = null;

  for (const attempt of attempts) {
    if (attempt.delayBeforeMs > 0) {
      await sleep(attempt.delayBeforeMs);
    }
    try {
      const response = await ai.models.generateContent({
        model: attempt.model,
        contents,
        config,
      });
      return { response, modelUsed: attempt.model };
    } catch (err) {
      lastError = err;
      const parsed = parseGeminiError(err);
      if (!parsed.retryable) {
        throw err;
      }
      console.warn(
        `Gemini transient error on ${attempt.model} (${parsed.status}), trying next attempt...`
      );
    }
  }

  throw lastError;
}

const SLIDE_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    layout: {
      type: Type.STRING,
      description:
        'Must be one of: title-hero, split-editorial, metric-showcase, bento-three-up, quote-thesis, roadmap-sequence',
    },
    kicker: {
      type: Type.STRING,
      description: 'Short 2-4 word editorial section label (no slashes or code prefixes).',
    },
    title: {
      type: Type.STRING,
      description: 'Crisp, persuasive headline (5-12 words).',
    },
    subtitle: {
      type: Type.STRING,
      description: 'Concise supporting deck statement (12-24 words).',
    },
    bullets: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description:
        '3 concise points for split-editorial or bento-three-up (Format bento items as "Heading: Concise detail"). Empty array for metric-showcase, quote-thesis, or roadmap-sequence.',
    },
    metrics: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          label: { type: Type.STRING },
          value: { type: Type.STRING },
          delta: { type: Type.STRING },
        },
        required: ['label', 'value'],
      },
      description: 'Provide exactly 3 quantified metrics when layout is metric-showcase.',
    },
    roadmap: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          phase: { type: Type.STRING },
          title: { type: Type.STRING },
          detail: { type: Type.STRING },
        },
        required: ['phase', 'title', 'detail'],
      },
      description: 'Provide exactly 3 chronological phases when layout is roadmap-sequence.',
    },
    quoteAuthor: {
      type: Type.STRING,
      description: 'Attribution when layout is quote-thesis (e.g. "Name · Role, Company").',
    },
    visualMotif: {
      type: Type.STRING,
      description: 'Must be one of: orbital, prism, waveform, grid, monolith, crescent',
    },
    speakerNotes: {
      type: Type.STRING,
      description: 'Natural 2-3 sentence spoken presenter script for this slide.',
    },
  },
  required: ['layout', 'kicker', 'title', 'bullets', 'visualMotif', 'speakerNotes'],
};

const DECK_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    title: {
      type: Type.STRING,
      description: 'Editorial presentation title (3-7 words).',
    },
    subtitle: {
      type: Type.STRING,
      description: 'One-sentence narrative thesis.',
    },
    category: {
      type: Type.STRING,
      description: 'One of: Investor Pitch, Product Launch, Strategy, Design Monograph.',
    },
    slides: {
      type: Type.ARRAY,
      items: SLIDE_RESPONSE_SCHEMA,
      description: 'Ordered sequence of presentation slides.',
    },
  },
  required: ['title', 'subtitle', 'category', 'slides'],
};

const VALID_LAYOUTS = new Set([
  'title-hero',
  'split-editorial',
  'metric-showcase',
  'bento-three-up',
  'quote-thesis',
  'roadmap-sequence',
]);

const VALID_MOTIFS = new Set(['orbital', 'prism', 'waveform', 'grid', 'monolith', 'crescent']);

const VALID_THEMES = new Set([
  'porcelain-editorial',
  'obsidian-monograph',
  'lavender-luminescence',
  'indigo-executive',
]);

const VALID_REFINE_ACTIONS = new Set([
  'sharpen',
  'executive-tone',
  'expand-notes',
  'generate-next',
  'custom',
]);

function normalizeSlide(raw: Record<string, unknown>, index: number) {
  const layout =
    typeof raw.layout === 'string' && VALID_LAYOUTS.has(raw.layout)
      ? raw.layout
      : index === 0
        ? 'title-hero'
        : 'split-editorial';
  const visualMotif =
    typeof raw.visualMotif === 'string' && VALID_MOTIFS.has(raw.visualMotif)
      ? raw.visualMotif
      : 'orbital';

  const sanitizedMetrics = Array.isArray(raw.metrics)
    ? raw.metrics
        .slice(0, 3)
        .filter((m): m is Record<string, unknown> => Boolean(m && typeof m === 'object'))
        .map((m, mIdx) => ({
          label: typeof m.label === 'string' && m.label.trim() ? m.label.trim() : `Metric ${mIdx + 1}`,
          value: typeof m.value === 'string' && m.value.trim() ? m.value.trim() : '—',
          delta: typeof m.delta === 'string' ? m.delta.trim() : '',
        }))
    : undefined;

  const sanitizedRoadmap = Array.isArray(raw.roadmap)
    ? raw.roadmap
        .slice(0, 3)
        .filter((r): r is Record<string, unknown> => Boolean(r && typeof r === 'object'))
        .map((r, rIdx) => ({
          phase: typeof r.phase === 'string' && r.phase.trim() ? r.phase.trim() : `Phase 0${rIdx + 1}`,
          title: typeof r.title === 'string' && r.title.trim() ? r.title.trim() : 'Milestone',
          detail: typeof r.detail === 'string' ? r.detail.trim() : '',
        }))
    : undefined;

  return {
    id: `slide-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 6)}`,
    layout,
    kicker: typeof raw.kicker === 'string' && raw.kicker.trim() ? raw.kicker.trim() : `Chapter 0${index + 1}`,
    title: typeof raw.title === 'string' && raw.title.trim() ? raw.title.trim() : 'Untitled Slide',
    subtitle: typeof raw.subtitle === 'string' ? raw.subtitle.trim() : '',
    bullets: Array.isArray(raw.bullets)
      ? raw.bullets.filter((b): b is string => typeof b === 'string' && b.trim().length > 0).slice(0, 6)
      : [],
    metrics: sanitizedMetrics && sanitizedMetrics.length > 0 ? sanitizedMetrics : undefined,
    roadmap: sanitizedRoadmap && sanitizedRoadmap.length > 0 ? sanitizedRoadmap : undefined,
    quoteAuthor: typeof raw.quoteAuthor === 'string' && raw.quoteAuthor.trim() ? raw.quoteAuthor.trim() : undefined,
    visualMotif,
    speakerNotes:
      typeof raw.speakerNotes === 'string' && raw.speakerNotes.trim()
        ? raw.speakerNotes.trim()
        : 'Deliver the core takeaway clearly before advancing to the next visual frame.',
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  // Return clean JSON for malformed JSON bodies instead of HTML error pages
  app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
    if (err instanceof SyntaxError && 'body' in err) {
      res.status(400).json({ error: 'Invalid JSON request body.' });
      return;
    }
    next(err);
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, hasKey: Boolean(process.env.GEMINI_API_KEY) });
  });

  app.post('/api/decks/generate', async (req, res) => {
    try {
      const body = req.body || {};
      const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';
      const tone = typeof body.tone === 'string' && body.tone.trim() ? body.tone.trim().slice(0, 40) : 'Editorial';
      const slideCount = Number(body.slideCount) || 6;
      const theme = typeof body.theme === 'string' && VALID_THEMES.has(body.theme) ? body.theme : 'porcelain-editorial';
      const category = typeof body.category === 'string' ? body.category.trim().slice(0, 60) : '';

      if (prompt.length < 5) {
        res.status(400).json({ error: 'Please enter a presentation brief of at least 5 characters.' });
        return;
      }
      if (prompt.length > 4000) {
        res.status(400).json({ error: 'Presentation brief must be under 4,000 characters.' });
        return;
      }

      const ai = getGenAIClient();
      if (!ai) {
        res.status(500).json({
          error:
            'GEMINI_API_KEY is not configured in Settings > Secrets. Add your key to generate decks with Gemini.',
        });
        return;
      }

      const count = Math.min(12, Math.max(4, Math.round(slideCount)));

      const contents = [
        `Compose a cohesive ${count}-slide presentation deck for the following brief:`,
        `Brief: ${prompt}`,
        `Tone: ${tone}`,
        category ? `Category hint: ${category}` : '',
        `Requirements:`,
        `- Slide 1 MUST use layout "title-hero".`,
        `- Vary layouts intentionally across the remaining slides (use split-editorial, metric-showcase, bento-three-up, quote-thesis, and roadmap-sequence).`,
        `- Never use code prefixes like "//" or snake_case in kickers or titles.`,
        `- Include concrete, realistic domain numbers for metric-showcase slides (3 metrics).`,
        `- Include 3 chronological phases for roadmap-sequence slides.`,
        `- Write crisp, high-conviction editorial prose suitable for visionary founders and creative directors.`,
      ]
        .filter(Boolean)
        .join('\n');

      const { response, modelUsed } = await generateContentResilient(ai, contents, {
        systemInstruction:
          'You are PPTAI Narrative Engine, an editorial presentation architect. You write sharp, executive-grade slide narratives with strong visual pacing, concrete numbers, and zero corporate fluff.',
        responseMimeType: 'application/json',
        responseSchema: DECK_RESPONSE_SCHEMA,
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({ error: 'Gemini returned an empty response. Please try again.' });
        return;
      }

      let parsed: Record<string, unknown>;
      try {
        parsed = JSON.parse(rawText);
      } catch {
        res.status(502).json({ error: 'Gemini returned malformed slide JSON. Please retry.' });
        return;
      }

      const rawSlides = Array.isArray(parsed.slides) ? parsed.slides : [];
      if (rawSlides.length === 0) {
        res.status(502).json({ error: 'No slides were generated. Try refining your narrative prompt.' });
        return;
      }

      const deck = {
        id: `deck-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title: typeof parsed.title === 'string' && parsed.title.trim() ? parsed.title.trim() : 'Generated Narrative',
        subtitle: typeof parsed.subtitle === 'string' ? parsed.subtitle.trim() : prompt.slice(0, 120),
        category: typeof parsed.category === 'string' && parsed.category.trim() ? parsed.category.trim() : category || 'Strategy',
        tone,
        theme,
        updatedAt: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
        slides: rawSlides.map((s: Record<string, unknown>, idx: number) => normalizeSlide(s, idx)),
      };

      res.json({ deck, modelUsed });
    } catch (err: unknown) {
      const parsed = parseGeminiError(err);
      console.error('Deck generation error:', err);
      res.status(parsed.status).json({ error: parsed.message });
    }
  });

  app.post('/api/slides/refine', async (req, res) => {
    try {
      const body = req.body || {};
      const slide = body.slide;
      const deckTitle = typeof body.deckTitle === 'string' ? body.deckTitle.trim().slice(0, 160) : 'Presentation';
      const action = typeof body.action === 'string' && VALID_REFINE_ACTIONS.has(body.action) ? body.action : 'sharpen';
      const instruction = typeof body.instruction === 'string' ? body.instruction.trim().slice(0, 600) : '';

      if (!slide || typeof slide !== 'object') {
        res.status(400).json({ error: 'Valid slide payload is required.' });
        return;
      }

      const ai = getGenAIClient();
      if (!ai) {
        res.status(500).json({
          error:
            'GEMINI_API_KEY is not configured in Settings > Secrets. Add your key to refine slides with Gemini.',
        });
        return;
      }

      const actionDirective =
        action === 'generate-next'
          ? `Create a brand-new follow-up slide that naturally follows the current slide in the deck "${deckTitle}". Pick a complementary layout.`
          : action === 'executive-tone'
            ? `Rewrite this slide with sharper boardroom precision, stronger active verbs, and quantified clarity while keeping its layout (${slide.layout}).`
            : action === 'expand-notes'
              ? `Keep the slide copy concise and expand the speakerNotes into a rich, confident 4-sentence spoken script with pacing cues.`
              : action === 'custom' && instruction
                ? `Apply this custom editorial direction to the slide: "${instruction}".`
                : `Sharpen this slide's headline, subtitle, and points so every word carries maximum editorial clarity while preserving its layout (${slide.layout}).`;

      const contents = [
        `Deck title: ${deckTitle}`,
        `Current slide JSON: ${JSON.stringify(slide)}`,
        `Task: ${actionDirective}`,
      ].join('\n\n');

      const { response } = await generateContentResilient(ai, contents, {
        systemInstruction:
          'You are PPTAI Narrative Engine. Refine or compose a single presentation slide as clean JSON adhering strictly to the schema. No filler buzzwords.',
        responseMimeType: 'application/json',
        responseSchema: SLIDE_RESPONSE_SCHEMA,
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({ error: 'Gemini returned an empty slide response.' });
        return;
      }

      let parsed: Record<string, unknown>;
      try {
        parsed = JSON.parse(rawText);
      } catch {
        res.status(502).json({ error: 'Gemini returned malformed slide JSON. Please retry.' });
        return;
      }

      const normalized = normalizeSlide(parsed, 1);
      if (action !== 'generate-next' && typeof slide.id === 'string') {
        normalized.id = slide.id;
      }

      res.json({ slide: normalized });
    } catch (err: unknown) {
      const parsed = parseGeminiError(err);
      console.error('Slide refine error:', err);
      res.status(parsed.status).json({ error: parsed.message });
    }
  });

  app.post('/api/decks/pptx', async (req, res) => {
    try {
      const deck = req.body?.deck as DeckPayload | undefined;
      if (!deck || typeof deck !== 'object' || !Array.isArray(deck.slides) || deck.slides.length === 0) {
        res.status(400).json({ error: 'A valid presentation deck with at least one slide is required.' });
        return;
      }
      if (deck.slides.length > 40) {
        res.status(400).json({ error: 'Presentation exceeds the 40-slide export limit.' });
        return;
      }

      const { buffer, filename } = await generatePptxBuffer(deck);
      res.setHeader(
        'Content-Type',
        'application/vnd.openxmlformats-officedocument.presentationml.presentation'
      );
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('Content-Length', String(buffer.length));
      res.send(buffer);
    } catch (err: unknown) {
      console.error('PPTX generation error:', err);
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Unable to generate PowerPoint file.',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`PPTAI Narrative Engine server listening on http://localhost:${PORT}`);
  });
}

startServer();
