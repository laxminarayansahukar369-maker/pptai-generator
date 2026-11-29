import PptxGenJS from 'pptxgenjs';

export interface SlideMetricPayload {
  label: string;
  value: string;
  delta?: string;
}

export interface SlideRoadmapPayload {
  phase: string;
  title: string;
  detail: string;
}

export interface SlidePayload {
  id: string;
  layout: string;
  kicker: string;
  title: string;
  subtitle?: string;
  bullets: string[];
  metrics?: SlideMetricPayload[];
  roadmap?: SlideRoadmapPayload[];
  quoteAuthor?: string;
  visualMotif?: string;
  speakerNotes?: string;
}

export interface DeckPayload {
  id: string;
  title: string;
  subtitle: string;
  category: string;
  tone: string;
  theme: string;
  updatedAt?: string;
  slides: SlidePayload[];
}

interface PptxThemePalette {
  name: string;
  bg: string;
  card: string;
  cardBorder: string;
  textPrimary: string;
  textSecondary: string;
  accentPrimary: string;
  accentSecondary: string;
  isDark: boolean;
}

const PPTX_THEMES: Record<string, PptxThemePalette> = {
  'porcelain-editorial': {
    name: 'Porcelain Editorial',
    bg: 'FAF9FD',
    card: 'FFFFFF',
    cardBorder: 'E5E4EE',
    textPrimary: '171717',
    textSecondary: '494552',
    accentPrimary: '635BFF',
    accentSecondary: 'A78BFA',
    isDark: false,
  },
  'obsidian-monograph': {
    name: 'Obsidian Monograph',
    bg: '141417',
    card: '1E1E24',
    cardBorder: '33333D',
    textPrimary: 'FAF9FD',
    textSecondary: 'B8B5C4',
    accentPrimary: 'A78BFA',
    accentSecondary: '635BFF',
    isDark: true,
  },
  'lavender-luminescence': {
    name: 'Lavender Luminescence',
    bg: 'F4F1FC',
    card: 'FFFFFF',
    cardBorder: 'DDD5F3',
    textPrimary: '1A1625',
    textSecondary: '524B66',
    accentPrimary: '674BB5',
    accentSecondary: '635BFF',
    isDark: false,
  },
  'indigo-executive': {
    name: 'Indigo Executive',
    bg: '181442',
    card: '231E5C',
    cardBorder: '3B3480',
    textPrimary: 'FFFFFF',
    textSecondary: 'C8C5EE',
    accentPrimary: 'A78BFA',
    accentSecondary: 'FAF9FD',
    isDark: true,
  },
};

function sanitizeFilenameSlug(title: string): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 64);
  return `${slug || 'pptai-presentation'}.pptx`;
}

function safeText(value: unknown, fallback = ''): string {
  return typeof value === 'string' && value.trim() ? value.trim() : fallback;
}

export async function generatePptxBuffer(
  deck: DeckPayload
): Promise<{ buffer: Buffer; filename: string }> {
  const PptxCtor =
    (PptxGenJS as unknown as { default?: typeof PptxGenJS }).default || PptxGenJS;
  const pptx = new PptxCtor();

  pptx.layout = 'LAYOUT_16x9';
  pptx.author = 'PPTAI Narrative Engine';
  pptx.title = safeText(deck.title, 'PPTAI Presentation');
  pptx.subject = safeText(deck.subtitle, deck.category || 'Presentation');

  const palette = PPTX_THEMES[deck.theme] || PPTX_THEMES['porcelain-editorial'];
  const slides = Array.isArray(deck.slides) ? deck.slides : [];
  const totalSlides = slides.length;

  slides.forEach((rawSlide, index) => {
    const slide = pptx.addSlide();
    slide.background = { color: palette.bg };

    const layout = safeText(rawSlide.layout, index === 0 ? 'title-hero' : 'split-editorial');
    const kicker = safeText(rawSlide.kicker, `Chapter ${String(index + 1).padStart(2, '0')}`);
    const title = safeText(rawSlide.title, 'Untitled Slide');
    const subtitle = safeText(rawSlide.subtitle, '');
    const bullets = Array.isArray(rawSlide.bullets)
      ? rawSlide.bullets.filter((b): b is string => typeof b === 'string' && b.trim().length > 0)
      : [];
    const speakerNotes = safeText(rawSlide.speakerNotes, '');

    // Subtle top accent hairline
    slide.addShape(pptx.ShapeType.rect, {
      x: 0,
      y: 0,
      w: 13.33,
      h: 0.08,
      fill: { color: palette.accentPrimary },
      line: { color: palette.accentPrimary, width: 0 },
    });

    // Top Meta Rail: Kicker & Slide Counter
    slide.addText(kicker.toUpperCase(), {
      x: 0.75,
      y: 0.42,
      w: 8.5,
      h: 0.32,
      fontFace: 'Arial',
      fontSize: 10.5,
      bold: true,
      color: palette.accentPrimary,
      charSpacing: 1.5,
    });

    slide.addText(
      `${String(index + 1).padStart(2, '0')} / ${String(totalSlides).padStart(2, '0')}`,
      {
        x: 10.6,
        y: 0.42,
        w: 1.98,
        h: 0.32,
        align: 'right',
        fontFace: 'Courier New',
        fontSize: 10.5,
        bold: true,
        color: palette.textSecondary,
      }
    );

    // Body per layout
    if (layout === 'title-hero') {
      // Sculptural geometric accent right panel
      slide.addShape(pptx.ShapeType.ellipse, {
        x: 9.2,
        y: 1.65,
        w: 3.1,
        h: 3.1,
        fill: { color: palette.accentSecondary, transparency: palette.isDark ? 78 : 82 },
        line: { color: palette.accentPrimary, width: 1.25 },
      });
      slide.addShape(pptx.ShapeType.ellipse, {
        x: 9.85,
        y: 2.3,
        w: 1.8,
        h: 1.8,
        fill: { color: palette.accentPrimary, transparency: palette.isDark ? 72 : 84 },
        line: { color: palette.accentSecondary, width: 1 },
      });

      slide.addText(title, {
        x: 0.75,
        y: 1.85,
        w: 8.1,
        h: 2.1,
        fontFace: 'Arial',
        fontSize: 40,
        bold: true,
        color: palette.textPrimary,
        valign: 'middle',
        breakLine: true,
      });

      if (subtitle) {
        slide.addText(subtitle, {
          x: 0.75,
          y: 4.15,
          w: 7.8,
          h: 1.15,
          fontFace: 'Arial',
          fontSize: 18,
          color: palette.textSecondary,
          valign: 'top',
          breakLine: true,
        });
      }

      if (bullets.length > 0) {
        slide.addText(bullets.slice(0, 3).join('   ·   '), {
          x: 0.75,
          y: 6.55,
          w: 8.8,
          h: 0.38,
          fontFace: 'Arial',
          fontSize: 11,
          color: palette.textSecondary,
        });
      }
    } else if (layout === 'metric-showcase') {
      slide.addText(title, {
        x: 0.75,
        y: 0.95,
        w: 11.8,
        h: 0.95,
        fontFace: 'Arial',
        fontSize: 28,
        bold: true,
        color: palette.textPrimary,
      });

      if (subtitle) {
        slide.addText(subtitle, {
          x: 0.75,
          y: 1.92,
          w: 11.4,
          h: 0.6,
          fontFace: 'Arial',
          fontSize: 14,
          color: palette.textSecondary,
        });
      }

      const metrics =
        Array.isArray(rawSlide.metrics) && rawSlide.metrics.length > 0
          ? rawSlide.metrics.slice(0, 3)
          : [
              { label: 'Core Metric', value: '—', delta: '' },
              { label: 'Growth', value: '—', delta: '' },
              { label: 'Retention', value: '—', delta: '' },
            ];

      const cardW = 3.72;
      const gap = 0.33;
      metrics.forEach((metric, mIdx) => {
        const x = 0.75 + mIdx * (cardW + gap);
        slide.addShape(pptx.ShapeType.roundRect, {
          x,
          y: 2.8,
          w: cardW,
          h: 3.35,
          rectRadius: 0.14,
          fill: { color: palette.card },
          line: { color: palette.cardBorder, width: 1 },
        });

        slide.addText(safeText(metric.label, `Metric ${mIdx + 1}`), {
          x: x + 0.28,
          y: 3.1,
          w: cardW - 0.56,
          h: 0.55,
          fontFace: 'Arial',
          fontSize: 13,
          color: palette.textSecondary,
        });

        slide.addText(safeText(metric.value, '—'), {
          x: x + 0.28,
          y: 3.95,
          w: cardW - 0.56,
          h: 1.15,
          fontFace: 'Arial',
          fontSize: 38,
          bold: true,
          color: palette.textPrimary,
        });

        if (metric.delta) {
          slide.addText(safeText(metric.delta), {
            x: x + 0.28,
            y: 5.25,
            w: cardW - 0.56,
            h: 0.45,
            fontFace: 'Arial',
            fontSize: 13,
            bold: true,
            color: palette.accentPrimary,
          });
        }
      });
    } else if (layout === 'bento-three-up') {
      slide.addText(title, {
        x: 0.75,
        y: 0.95,
        w: 11.8,
        h: 1.05,
        fontFace: 'Arial',
        fontSize: 28,
        bold: true,
        color: palette.textPrimary,
      });

      const items =
        bullets.length > 0
          ? bullets.slice(0, 3)
          : ['Pillar One: Core thesis', 'Pillar Two: Execution', 'Pillar Three: Advantage'];
      const cardW = 3.72;
      const gap = 0.33;

      items.forEach((item, bIdx) => {
        const colonIdx = item.indexOf(':');
        const hasHeading = colonIdx > 0 && colonIdx < 40;
        const heading = hasHeading ? item.slice(0, colonIdx).trim() : `Pillar 0${bIdx + 1}`;
        const detail = hasHeading ? item.slice(colonIdx + 1).trim() : item;
        const x = 0.75 + bIdx * (cardW + gap);

        slide.addShape(pptx.ShapeType.roundRect, {
          x,
          y: 2.35,
          w: cardW,
          h: 3.9,
          rectRadius: 0.14,
          fill: { color: palette.card },
          line: { color: palette.cardBorder, width: 1 },
        });

        slide.addText(`0${bIdx + 1}`, {
          x: x + 0.28,
          y: 2.62,
          w: 1,
          h: 0.35,
          fontFace: 'Courier New',
          fontSize: 12,
          bold: true,
          color: palette.accentPrimary,
        });

        slide.addText(heading, {
          x: x + 0.28,
          y: 3.18,
          w: cardW - 0.56,
          h: 0.85,
          fontFace: 'Arial',
          fontSize: 17,
          bold: true,
          color: palette.textPrimary,
          valign: 'top',
        });

        slide.addText(detail, {
          x: x + 0.28,
          y: 4.12,
          w: cardW - 0.56,
          h: 1.85,
          fontFace: 'Arial',
          fontSize: 13.5,
          color: palette.textSecondary,
          valign: 'top',
        });
      });
    } else if (layout === 'quote-thesis') {
      slide.addShape(pptx.ShapeType.roundRect, {
        x: 1.15,
        y: 1.55,
        w: 11.03,
        h: 4.45,
        rectRadius: 0.2,
        fill: { color: palette.card },
        line: { color: palette.cardBorder, width: 1 },
      });

      slide.addText(title, {
        x: 1.65,
        y: 2.05,
        w: 10.03,
        h: 2.65,
        align: 'center',
        valign: 'middle',
        fontFace: 'Arial',
        fontSize: 30,
        bold: true,
        color: palette.textPrimary,
      });

      if (rawSlide.quoteAuthor) {
        slide.addText(safeText(rawSlide.quoteAuthor), {
          x: 1.65,
          y: 4.95,
          w: 10.03,
          h: 0.55,
          align: 'center',
          fontFace: 'Arial',
          fontSize: 15,
          bold: true,
          color: palette.accentPrimary,
        });
      }
    } else if (layout === 'roadmap-sequence') {
      slide.addText(title, {
        x: 0.75,
        y: 0.95,
        w: 11.8,
        h: 1.0,
        fontFace: 'Arial',
        fontSize: 28,
        bold: true,
        color: palette.textPrimary,
      });

      const phases =
        Array.isArray(rawSlide.roadmap) && rawSlide.roadmap.length > 0
          ? rawSlide.roadmap.slice(0, 3)
          : [
              { phase: 'Phase 01', title: 'Foundation', detail: 'Core architecture lock' },
              { phase: 'Phase 02', title: 'Expansion', detail: 'Initial cohort deployment' },
              { phase: 'Phase 03', title: 'Scale', detail: 'Multi-region rollout' },
            ];

      const cardW = 3.72;
      const gap = 0.33;

      phases.forEach((step, rIdx) => {
        const x = 0.75 + rIdx * (cardW + gap);
        slide.addShape(pptx.ShapeType.roundRect, {
          x,
          y: 2.4,
          w: cardW,
          h: 3.85,
          rectRadius: 0.14,
          fill: { color: palette.card },
          line: { color: palette.cardBorder, width: 1 },
        });

        slide.addText(safeText(step.phase, `Phase 0${rIdx + 1}`), {
          x: x + 0.28,
          y: 2.68,
          w: cardW - 0.56,
          h: 0.38,
          fontFace: 'Arial',
          fontSize: 12,
          bold: true,
          color: palette.accentPrimary,
        });

        slide.addText(safeText(step.title, 'Milestone'), {
          x: x + 0.28,
          y: 3.18,
          w: cardW - 0.56,
          h: 0.85,
          fontFace: 'Arial',
          fontSize: 18,
          bold: true,
          color: palette.textPrimary,
          valign: 'top',
        });

        slide.addText(safeText(step.detail, ''), {
          x: x + 0.28,
          y: 4.12,
          w: cardW - 0.56,
          h: 1.85,
          fontFace: 'Arial',
          fontSize: 13.5,
          color: palette.textSecondary,
          valign: 'top',
        });
      });
    } else {
      // split-editorial (default)
      slide.addText(title, {
        x: 0.75,
        y: 1.0,
        w: 7.45,
        h: 1.35,
        fontFace: 'Arial',
        fontSize: 28,
        bold: true,
        color: palette.textPrimary,
        valign: 'top',
      });

      if (subtitle) {
        slide.addText(subtitle, {
          x: 0.75,
          y: 2.45,
          w: 7.35,
          h: 0.85,
          fontFace: 'Arial',
          fontSize: 14.5,
          color: palette.textSecondary,
          valign: 'top',
        });
      }

      if (bullets.length > 0) {
        const bulletRows = bullets.slice(0, 4).map((text) => ({
          text,
          options: {
            bullet: { code: '2022', color: palette.accentPrimary },
            paraSpaceAfter: 10,
            fontSize: 14,
            fontFace: 'Arial',
            color: palette.textPrimary,
          },
        }));

        slide.addText(bulletRows, {
          x: 0.75,
          y: subtitle ? 3.45 : 2.65,
          w: 7.35,
          h: 2.95,
          valign: 'top',
        });
      }

      // Editorial visual card on the right
      slide.addShape(pptx.ShapeType.roundRect, {
        x: 8.6,
        y: 1.1,
        w: 3.98,
        h: 5.15,
        rectRadius: 0.18,
        fill: { color: palette.card },
        line: { color: palette.cardBorder, width: 1 },
      });

      slide.addShape(pptx.ShapeType.ellipse, {
        x: 9.45,
        y: 2.25,
        w: 2.3,
        h: 2.3,
        fill: { color: palette.accentSecondary, transparency: palette.isDark ? 76 : 80 },
        line: { color: palette.accentPrimary, width: 1.2 },
      });

      slide.addShape(pptx.ShapeType.rect, {
        x: 10.1,
        y: 2.9,
        w: 1.0,
        h: 1.0,
        rotate: 45,
        fill: { color: palette.accentPrimary, transparency: palette.isDark ? 65 : 75 },
        line: { color: palette.accentPrimary, width: 1 },
      });
    }

    // Footer Theme Label
    slide.addText(palette.name, {
      x: 9.2,
      y: 6.72,
      w: 3.38,
      h: 0.3,
      align: 'right',
      fontFace: 'Arial',
      fontSize: 9.5,
      color: palette.textSecondary,
    });

    if (speakerNotes) {
      slide.addNotes(speakerNotes);
    }
  });

  const output = await pptx.write({ outputType: 'nodebuffer' });
  const buffer = Buffer.isBuffer(output)
    ? output
    : Buffer.from(output as ArrayBuffer);

  return {
    buffer,
    filename: sanitizeFilenameSlug(safeText(deck.title, 'pptai-presentation')),
  };
}
