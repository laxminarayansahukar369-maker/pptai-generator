import { useCallback, useEffect, useState } from 'react';
import { DashboardView } from './components/DashboardView.tsx';
import { DeckEditor } from './components/DeckEditor.tsx';
import { ExportModal } from './components/ExportModal.tsx';
import { LibraryView } from './components/LibraryView.tsx';
import { LoginSection } from './components/LoginSection.tsx';
import { Navbar } from './components/Navbar.tsx';
import { PresentModal } from './components/PresentModal.tsx';
import { SlideRenderer } from './components/SlideRenderer.tsx';
import { StudioHome } from './components/StudioHome.tsx';
import { TemplatesView } from './components/TemplatesView.tsx';
import { useAuth } from './context/AuthContext.tsx';
import { SEED_DECKS } from './data/seedDecks.ts';
import { GeneratedPptxArtifact } from './lib/pptxDownload.ts';
import { AppScreen, DeckData, DeckThemeId } from './types/deck.ts';

const STORAGE_KEY = 'pptai_narrative_decks_v1';
const SCREEN_STORAGE_KEY = 'pptai_active_screen_v1';

function loadInitialDecks(): DeckData[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // Fall back to curated seed decks
  }
  return SEED_DECKS;
}

function loadInitialScreen(): AppScreen {
  try {
    const hash = window.location.hash.replace('#', '');
    if (
      hash === 'studio' ||
      hash === 'editor' ||
      hash === 'library' ||
      hash === 'templates' ||
      hash === 'login' ||
      hash === 'dashboard'
    ) {
      return hash;
    }
    const saved = sessionStorage.getItem(SCREEN_STORAGE_KEY);
    if (
      saved === 'studio' ||
      saved === 'editor' ||
      saved === 'library' ||
      saved === 'templates' ||
      saved === 'login' ||
      saved === 'dashboard'
    ) {
      return saved;
    }
  } catch {
    // Default to studio
  }
  return 'studio';
}

export default function App() {
  const { user, authReady } = useAuth();
  const [decks, setDecks] = useState<DeckData[]>(loadInitialDecks);
  const [activeScreen, setActiveScreen] = useState<AppScreen>(loadInitialScreen);
  const [activeDeckId, setActiveDeckId] = useState<string>(() => loadInitialDecks()[0]?.id || '');
  const [studioTheme, setStudioTheme] = useState<DeckThemeId>('porcelain-editorial');
  const [presentingDeckId, setPresentingDeckId] = useState<string | null>(null);
  const [exportingDeckId, setExportingDeckId] = useState<string | null>(null);
  const [readyPptx, setReadyPptx] = useState<{
    deckId: string;
    artifact: GeneratedPptxArtifact;
  } | null>(null);

  const navigateTo = useCallback((screen: AppScreen) => {
    setActiveScreen(screen);
    try {
      sessionStorage.setItem(SCREEN_STORAGE_KEY, screen);
      window.history.replaceState(null, '', `#${screen}`);
    } catch {
      // Ignore history/storage errors
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // Redirect already-authenticated users away from login directly to dashboard
  useEffect(() => {
    if (authReady && user && activeScreen === 'login') {
      navigateTo('dashboard');
    }
  }, [authReady, user, activeScreen, navigateTo]);

  // Keep localStorage synced with decks
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(decks));
    } catch {
      // Ignore quota errors
    }
  }, [decks]);

  const activeDeck = decks.find((d) => d.id === activeDeckId) || decks[0];
  const presentingDeck = decks.find((d) => d.id === presentingDeckId) || null;
  const exportingDeck = decks.find((d) => d.id === exportingDeckId) || null;
  const printTargetDeck = exportingDeck || presentingDeck || activeDeck;

  const handleDeckGenerated = (newDeck: DeckData, pptxArtifact?: GeneratedPptxArtifact) => {
    setDecks((prev) => [newDeck, ...prev]);
    setActiveDeckId(newDeck.id);
    setReadyPptx(pptxArtifact ? { deckId: newDeck.id, artifact: pptxArtifact } : null);
    navigateTo('editor');
  };

  const handleUpdateDeck = (updated: DeckData) => {
    setDecks((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
  };

  const handleOpenDeck = (deckId: string) => {
    setActiveDeckId(deckId);
    if (readyPptx?.deckId !== deckId) {
      setReadyPptx(null);
    }
    navigateTo('editor');
  };

  const handleDuplicateDeck = (deckId: string) => {
    const source = decks.find((d) => d.id === deckId);
    if (!source) return;
    const copy: DeckData = {
      ...source,
      id: `deck-${Date.now()}-copy`,
      title: `${source.title} (Copy)`,
      updatedAt: new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }),
      slides: source.slides.map((s, idx) => ({
        ...s,
        id: `slide-${Date.now()}-${idx}`,
      })),
    };
    setDecks((prev) => [copy, ...prev]);
  };

  const handleDeleteDeck = (deckId: string) => {
    if (decks.length <= 1) return;
    const remaining = decks.filter((d) => d.id !== deckId);
    setDecks(remaining);
    if (activeDeckId === deckId && remaining[0]) {
      setActiveDeckId(remaining[0].id);
    }
  };

  const handleComposeWithTheme = (themeId: DeckThemeId) => {
    setStudioTheme(themeId);
    navigateTo('studio');
  };

  const handleNavSelection = (screen: AppScreen) => {
    if (screen === 'dashboard' && authReady && !user) {
      navigateTo('login');
      return;
    }
    if (screen === 'login' && authReady && user) {
      navigateTo('dashboard');
      return;
    }
    navigateTo(screen);
  };

  return (
    <div className="relative min-h-screen bg-[#f4f3fa] text-[#202124]">
      {/* Luminous Soft Lavender & Indigo Backdrop for Liquid Glass Refraction */}
      <div
        aria-hidden="true"
        className="no-print pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      >
        <div
          className="absolute -top-32 left-[12%] h-[580px] w-[760px] rounded-full opacity-55 blur-3xl"
          style={{
            background:
              'radial-gradient(circle, rgba(167,139,250,0.4) 0%, rgba(99,91,255,0.16) 50%, transparent 75%)',
          }}
        />
        <div
          className="absolute top-[28%] right-[4%] h-[520px] w-[520px] rounded-full opacity-45 blur-3xl"
          style={{
            background:
              'radial-gradient(circle, rgba(206,189,255,0.55) 0%, rgba(167,139,250,0.18) 55%, transparent 78%)',
          }}
        />
        <div
          className="absolute bottom-[-8%] left-[18%] h-[460px] w-[620px] rounded-full opacity-40 blur-3xl"
          style={{
            background:
              'radial-gradient(circle, rgba(99,91,255,0.22) 0%, rgba(232,221,255,0.35) 55%, transparent 80%)',
          }}
        />
      </div>

      {/* Liquid Glass Top Navigation */}
      <Navbar
        activeScreen={activeScreen}
        onNavigate={handleNavSelection}
        onPresentActiveDeck={() => {
          if (activeDeck) setPresentingDeckId(activeDeck.id);
        }}
        hasActiveDeck={Boolean(activeDeck)}
      />

      {/* Screen Views */}
      <div className="no-print">
        {activeScreen === 'studio' && (
          <StudioHome
            key={studioTheme}
            decks={decks}
            onDeckGenerated={handleDeckGenerated}
            onOpenDeck={handleOpenDeck}
            onPresentDeck={(id) => setPresentingDeckId(id)}
            onBrowseLibrary={() => navigateTo('library')}
            onOpenAuthOrDashboard={() => navigateTo(user ? 'dashboard' : 'login')}
            initialTheme={studioTheme}
          />
        )}

        {activeScreen === 'editor' && activeDeck && (
          <DeckEditor
            key={activeDeck.id}
            deck={activeDeck}
            onUpdateDeck={handleUpdateDeck}
            onPresent={() => setPresentingDeckId(activeDeck.id)}
            onOpenExport={() => setExportingDeckId(activeDeck.id)}
            readyPptx={readyPptx?.deckId === activeDeck.id ? readyPptx.artifact : null}
            onDismissReadyPptx={() => setReadyPptx(null)}
          />
        )}

        {activeScreen === 'library' && (
          <LibraryView
            decks={decks}
            onOpenDeck={handleOpenDeck}
            onPresentDeck={(id) => setPresentingDeckId(id)}
            onDuplicateDeck={handleDuplicateDeck}
            onDeleteDeck={handleDeleteDeck}
            onExportDeck={(id) => setExportingDeckId(id)}
            onComposeNew={() => navigateTo('studio')}
          />
        )}

        {activeScreen === 'templates' && (
          <TemplatesView onComposeWithTheme={handleComposeWithTheme} />
        )}

        {activeScreen === 'login' && (
          <LoginSection onAuthSuccess={() => navigateTo('dashboard')} />
        )}

        {activeScreen === 'dashboard' && (
          <DashboardView
            decks={decks}
            onOpenDeck={handleOpenDeck}
            onPresentDeck={(id) => setPresentingDeckId(id)}
            onComposeNew={() => navigateTo('studio')}
            onRequireAuth={() => navigateTo('login')}
            onLoggedOut={() => navigateTo('login')}
          />
        )}
      </div>

      {/* Quiet Editorial Footer */}
      <footer className="no-print border-t border-white/70 bg-white/40 py-8 backdrop-blur-lg">
        <div className="mx-auto flex max-w-[1440px] flex-col items-start justify-between gap-4 px-5 text-xs text-[#64748b] sm:flex-row sm:items-center md:px-10">
          <span className="font-display font-bold text-[#171717]">PPTAI Narrative Engine</span>
          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => navigateTo('studio')}
              className="cursor-pointer hover:text-[#171717]"
            >
              Studio
            </button>
            <button
              type="button"
              onClick={() => navigateTo('editor')}
              className="cursor-pointer hover:text-[#171717]"
            >
              Deck Editor
            </button>
            <button
              type="button"
              onClick={() => navigateTo('library')}
              className="cursor-pointer hover:text-[#171717]"
            >
              Library
            </button>
            <button
              type="button"
              onClick={() => navigateTo('templates')}
              className="cursor-pointer hover:text-[#171717]"
            >
              Themes &amp; Layouts
            </button>
            <button
              type="button"
              onClick={() => handleNavSelection(user ? 'dashboard' : 'login')}
              className="cursor-pointer hover:text-[#171717]"
            >
              {user ? 'Dashboard' : 'Login'}
            </button>
          </div>
        </div>
      </footer>

      {/* Presentation Theater Overlay */}
      {presentingDeck && (
        <PresentModal
          deck={presentingDeck}
          onClose={() => setPresentingDeckId(null)}
        />
      )}

      {/* Export Modal */}
      {exportingDeck && (
        <ExportModal
          deck={exportingDeck}
          onClose={() => setExportingDeckId(null)}
        />
      )}

      {/* Hidden Print-Ready 16:9 Deck Pages */}
      {printTargetDeck && (
        <div className="print-only-deck hidden">
          {printTargetDeck.slides.map((slide, idx) => (
            <div key={slide.id} className="print-slide-page">
              <SlideRenderer
                slide={slide}
                themeId={printTargetDeck.theme}
                slideNumber={idx + 1}
                totalSlides={printTargetDeck.slides.length}
                size="present"
                className="h-full w-full"
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
