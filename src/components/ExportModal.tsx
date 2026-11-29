import {
  AlertCircle,
  Check,
  Copy,
  FileCode,
  FileSpreadsheet,
  FileText,
  Loader2,
  Printer,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { downloadDeckAsPptx } from '../lib/pptxDownload.ts';
import { DeckData } from '../types/deck.ts';

interface ExportModalProps {
  deck: DeckData;
  onClose: () => void;
}

function buildMarkdownOutline(deck: DeckData): string {
  const lines: string[] = [
    `# ${deck.title}`,
    `_${deck.subtitle}_`,
    '',
    `Category: ${deck.category} · Tone: ${deck.tone}`,
    '',
    '---',
    '',
  ];

  deck.slides.forEach((slide, idx) => {
    lines.push(`## ${String(idx + 1).padStart(2, '0')}. ${slide.title}`);
    lines.push(`**${slide.kicker}** (${slide.layout})`);
    if (slide.subtitle) lines.push('', slide.subtitle);
    if (slide.bullets.length > 0) {
      lines.push('');
      slide.bullets.forEach((b) => lines.push(`- ${b}`));
    }
    if (slide.metrics && slide.metrics.length > 0) {
      lines.push('');
      slide.metrics.forEach((m) =>
        lines.push(`- **${m.label}**: ${m.value}${m.delta ? ` (${m.delta})` : ''}`)
      );
    }
    if (slide.roadmap && slide.roadmap.length > 0) {
      lines.push('');
      slide.roadmap.forEach((r) => lines.push(`- **${r.phase} — ${r.title}**: ${r.detail}`));
    }
    if (slide.quoteAuthor) {
      lines.push('', `— ${slide.quoteAuthor}`);
    }
    if (slide.speakerNotes) {
      lines.push('', `> **Speaker Notes:** ${slide.speakerNotes}`);
    }
    lines.push('', '---', '');
  });

  return lines.join('\n');
}

export function ExportModal({ deck, onClose }: ExportModalProps) {
  const [copied, setCopied] = useState(false);
  const [pptxBusy, setPptxBusy] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const downloadFile = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  };

  const slug = deck.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

  const handleDownloadPptx = async () => {
    if (pptxBusy) return;
    setExportError(null);
    setPptxBusy(true);
    try {
      await downloadDeckAsPptx(deck);
    } catch (err: unknown) {
      setExportError(err instanceof Error ? err.message : 'Unable to generate PowerPoint file.');
    } finally {
      setPptxBusy(false);
    }
  };

  const handleCopyMarkdown = async () => {
    const text = buildMarkdownOutline(deck);
    setExportError(null);
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        throw new Error('Clipboard API unavailable');
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } catch {
        setExportError('Clipboard access is blocked in this browser. Download the Markdown file instead.');
      }
    }
  };

  const handlePrintPdf = () => {
    onClose();
    setTimeout(() => {
      window.print();
    }, 150);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Export Presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 backdrop-blur-sm"
    >
      <div className="glass-panel w-full max-w-lg rounded-[2rem] bg-white/95 p-7 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold tracking-[0.06em] text-[#674bb5] uppercase">
              Export Monograph
            </p>
            <h2 className="font-display mt-1 text-2xl font-bold text-[#171717]">
              {deck.title}
            </h2>
            <p className="mt-1 text-xs text-[#64748b]">
              {deck.slides.length} slides ready for PowerPoint, PDF print, or script distribution.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close export modal"
            className="cursor-pointer rounded-full p-2 text-[#64748b] hover:bg-black/5 hover:text-[#171717]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {exportError && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2.5 rounded-2xl border border-[#ba1a1a]/25 bg-[#ffdad6]/75 px-4 py-3 text-xs text-[#93000a]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{exportError}</span>
          </div>
        )}

        <div className="mt-6 flex flex-col gap-3">
          <button
            type="button"
            disabled={pptxBusy}
            onClick={() => void handleDownloadPptx()}
            className="flex cursor-pointer items-center justify-between rounded-2xl border border-black/[0.08] bg-[#171717] p-4 text-left text-white transition-colors hover:bg-[#4a3ee6] disabled:cursor-not-allowed disabled:opacity-65"
          >
            <div className="flex items-center gap-3.5">
              {pptxBusy ? (
                <Loader2 className="h-5 w-5 animate-spin text-[#a78bfa]" />
              ) : (
                <FileSpreadsheet className="h-5 w-5 text-[#a78bfa]" />
              )}
              <div>
                <div className="text-sm font-semibold">
                  {pptxBusy ? 'Generating PowerPoint (.pptx)...' : 'Download PowerPoint (.pptx)'}
                </div>
                <div className="text-xs text-white/70">
                  Editable 16:9 presentation with layouts, theme palette, and speaker notes
                </div>
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={handlePrintPdf}
            className="flex cursor-pointer items-center justify-between rounded-2xl border border-black/[0.08] bg-white p-4 text-left transition-colors hover:border-[#635bff]"
          >
            <div className="flex items-center gap-3.5">
              <Printer className="h-5 w-5 text-[#635bff]" />
              <div>
                <div className="text-sm font-semibold text-[#171717]">
                  Print / Save as 16:9 PDF
                </div>
                <div className="text-xs text-[#64748b]">
                  Full-bleed landscape slides formatted one per page
                </div>
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() =>
              downloadFile(buildMarkdownOutline(deck), `${slug || 'deck'}.md`, 'text/markdown')
            }
            className="flex cursor-pointer items-center justify-between rounded-2xl border border-black/[0.08] bg-white p-4 text-left transition-colors hover:border-[#635bff]"
          >
            <div className="flex items-center gap-3.5">
              <FileText className="h-5 w-5 text-[#635bff]" />
              <div>
                <div className="text-sm font-semibold text-[#171717]">
                  Download Markdown Script (.md)
                </div>
                <div className="text-xs text-[#64748b]">
                  Complete outline with metrics, roadmap, and speaker notes
                </div>
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() =>
              downloadFile(
                JSON.stringify(deck, null, 2),
                `${slug || 'deck'}.json`,
                'application/json'
              )
            }
            className="flex cursor-pointer items-center justify-between rounded-2xl border border-black/[0.08] bg-white p-4 text-left transition-colors hover:border-[#635bff]"
          >
            <div className="flex items-center gap-3.5">
              <FileCode className="h-5 w-5 text-[#674bb5]" />
              <div>
                <div className="text-sm font-semibold text-[#171717]">
                  Download Structured JSON (.json)
                </div>
                <div className="text-xs text-[#64748b]">
                  Portable deck schema for backup or programmatic workflows
                </div>
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => void handleCopyMarkdown()}
            className="flex cursor-pointer items-center justify-between rounded-2xl border border-black/[0.08] bg-[#f4f3f7] p-4 text-left transition-colors hover:border-[#635bff]"
          >
            <div className="flex items-center gap-3.5">
              {copied ? (
                <Check className="h-5 w-5 text-[#22c55e]" />
              ) : (
                <Copy className="h-5 w-5 text-[#494552]" />
              )}
              <div>
                <div className="text-sm font-semibold text-[#171717]">
                  {copied ? 'Copied Presenter Outline' : 'Copy Presenter Outline to Clipboard'}
                </div>
                <div className="text-xs text-[#64748b]">
                  Paste directly into Notion, Google Docs, or Linear
                </div>
              </div>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}
