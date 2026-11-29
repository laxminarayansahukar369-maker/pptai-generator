import { DeckData } from '../types/deck.ts';

export interface GeneratedPptxArtifact {
  filename: string;
  sizeBytes: number;
  blob: Blob;
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = 'noopener';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 4000);
}

function parseFilenameFromHeader(disposition: string | null, fallbackTitle: string): string {
  if (disposition) {
    const match = disposition.match(/filename="?([^";\n]+)"?/i);
    if (match?.[1]) {
      return match[1].trim();
    }
  }
  const slug = fallbackTitle
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 64);
  return `${slug || 'pptai-presentation'}.pptx`;
}

export async function generateDeckPptxArtifact(deck: DeckData): Promise<GeneratedPptxArtifact> {
  const res = await fetch('/api/decks/pptx', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ deck }),
  });

  if (!res.ok) {
    let errorMessage = 'Failed to build PowerPoint (.pptx) file.';
    try {
      const text = await res.text();
      const parsed = JSON.parse(text);
      if (parsed && typeof parsed.error === 'string') {
        errorMessage = parsed.error;
      }
    } catch {
      // Keep default readable error message
    }
    throw new Error(errorMessage);
  }

  const blob = await res.blob();
  const filename = parseFilenameFromHeader(
    res.headers.get('Content-Disposition'),
    deck.title
  );

  return {
    filename,
    sizeBytes: blob.size,
    blob,
  };
}

export async function downloadDeckAsPptx(deck: DeckData): Promise<GeneratedPptxArtifact> {
  const artifact = await generateDeckPptxArtifact(deck);
  triggerBlobDownload(artifact.blob, artifact.filename);
  return artifact;
}
