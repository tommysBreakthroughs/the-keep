import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Download, ImagePlus, Info, Pencil, Printer, Share2, Sparkles } from 'lucide-react';
import { sampleMuseum } from './data/sampleMuseum';
import type { Artifact, Museum, ObjectDraft } from './types';
import {
  MAX_OBJECTS,
  addArtifact,
  blankMuseum,
  createArtifact,
  normalizeMuseum,
  removeArtifact,
  moveArtifact,
  suggestedIntro,
  updateArtifact,
  updateMuseumDetails
} from './lib/museum';
import { loadMuseum, saveMuseum } from './lib/storage';
import { prepareMuseumHtml } from './lib/exportHtml';
import { slugify } from './lib/format';
import { Hero } from './components/Hero';
import { ArtifactView } from './components/ArtifactView';
import { ObjectDialog } from './components/ObjectDialog';
import { CoverDialog } from './components/CoverDialog';
import { AboutDialog } from './components/AboutDialog';
import { Wordmark } from './components/Wordmark';

type Toast = { message: string; kind?: 'ok' | 'error' };

export default function App() {
  const [ownMuseum, setOwnMuseum] = useState<Museum | null>(null);
  const [displayed, setDisplayed] = useState<Museum>(sampleMuseum);
  const [viewingSample, setViewingSample] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [editingArtifact, setEditingArtifact] = useState<Artifact | null>(null);
  const [coverOpen, setCoverOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [busy, setBusy] = useState<'download' | 'share' | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const toastTimer = useRef<number | null>(null);
  const saveSequence = useRef(0);

  useEffect(() => {
    let live = true;
    loadMuseum().then((stored) => {
      if (!live) return;
      if (stored) {
        setOwnMuseum(stored);
        setDisplayed(stored);
        setViewingSample(false);
        setSaveState('saved');
      }
      setLoaded(true);
    });
    return () => {
      live = false;
    };
  }, []);

  useEffect(() => {
    document.title = `${displayed.title} — The Keep`;
  }, [displayed.title]);

  useEffect(() => {
    return () => {
      if (toastTimer.current !== null) window.clearTimeout(toastTimer.current);
    };
  }, []);

  function notify(message: string, kind: Toast['kind'] = 'ok') {
    setToast({ message, kind });
    if (toastTimer.current !== null) window.clearTimeout(toastTimer.current);
    toastTimer.current = window.setTimeout(() => setToast(null), 5200);
  }

  function record(next: Museum) {
    const normalized = normalizeMuseum(next);
    setOwnMuseum(normalized);
    setDisplayed(normalized);
    setViewingSample(false);
    const sequence = saveSequence.current + 1;
    saveSequence.current = sequence;
    setSaveState('saving');
    void saveMuseum(normalized).then((saved) => {
      if (sequence === saveSequence.current) setSaveState(saved ? 'saved' : 'error');
    });
    return normalized;
  }

  function startOwnCabinet() {
    if (ownMuseum) {
      setDisplayed(ownMuseum);
      setViewingSample(false);
      return;
    }
    const blank = blankMuseum();
    record(blank);
    setAddOpen(true);
  }

  function openOwnCabinet() {
    if (!ownMuseum) {
      startOwnCabinet();
      return;
    }
    setDisplayed(ownMuseum);
    setViewingSample(false);
  }

  function openSample() {
    setDisplayed(sampleMuseum);
    setViewingSample(true);
  }

  function openAdd() {
    if (viewingSample) {
      if (ownMuseum) openOwnCabinet();
      else startOwnCabinet();
      return;
    }
    if ((ownMuseum?.objects.length || 0) >= MAX_OBJECTS) {
      notify(`A cabinet holds ${MAX_OBJECTS} objects. Remove one to make room.`, 'error');
      return;
    }
    setEditingArtifact(null);
    setAddOpen(true);
  }

  function closeObjectDialog() {
    setAddOpen(false);
    setEditingArtifact(null);
  }

  function handleObjectSave(draft: ObjectDraft, editingId: string | null) {
    const current = ownMuseum;
    if (!current) return;
    try {
      const base = createArtifact(draft);
      if (editingId) {
        const existing = current.objects.find((item) => item.id === editingId);
        if (!existing) throw new Error('That object is no longer in the cabinet.');
        const artifact: Artifact = {
          ...base,
          id: existing.id,
          createdAt: existing.createdAt,
          updatedAt: base.updatedAt,
          source: existing.source,
          example: existing.example
        };
        record(updateArtifact(current, artifact));
        closeObjectDialog();
        notify('Object updated.');
      } else {
        let next = addArtifact(current, base);
        if (!next.intro) next = updateMuseumDetails(next, { intro: suggestedIntro(next.objects.length) });
        record(next);
        closeObjectDialog();
        notify('Placed in the cabinet.');
      }
    } catch (caught) {
      notify(caught instanceof Error ? caught.message : 'That object could not be saved.', 'error');
    }
  }

  function handleRemove(artifact: Artifact) {
    if (!ownMuseum) return;
    if (!window.confirm(`Remove “${artifact.name}” from the cabinet? This cannot be undone.`)) return;
    record(removeArtifact(ownMuseum, artifact.id));
    notify('Object removed.');
  }

  function handleMove(artifact: Artifact, direction: -1 | 1) {
    if (!ownMuseum) return;
    record(moveArtifact(ownMuseum, artifact.id, direction));
  }

  function handleSaveCover(details: Pick<Museum, 'title' | 'subtitle' | 'intro' | 'curatorNote' | 'accent'>) {
    if (!ownMuseum) return;
    record(updateMuseumDetails(ownMuseum, details));
    setCoverOpen(false);
    notify('Cover saved.');
  }

  function downloadHtml(html: string) {
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${slugify(displayed.title)}.html`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  async function handleDownload() {
    setBusy('download');
    try {
      const html = await prepareMuseumHtml(displayed);
      downloadHtml(html);
      notify('A self-contained catalogue was downloaded.');
    } catch (caught) {
      notify(caught instanceof Error ? caught.message : 'The catalogue could not be prepared.', 'error');
    } finally {
      setBusy(null);
    }
  }

  async function handleShare() {
    setBusy('share');
    try {
      const html = await prepareMuseumHtml(displayed);
      const file = new File([html], `${slugify(displayed.title)}.html`, { type: 'text/html' });
      const shareData: ShareData = {
        title: `${displayed.title} — The Keep`,
        text: `${displayed.objects.length} small things, kept in The Keep.`,
        files: [file]
      };
      if (navigator.share && navigator.canShare?.(shareData)) {
        await navigator.share(shareData);
        notify('Catalogue shared.');
      } else {
        downloadHtml(html);
        notify('Sharing files is not available here, so the catalogue was downloaded instead.');
      }
    } catch (caught) {
      if (caught instanceof DOMException && caught.name === 'AbortError') return;
      notify(caught instanceof Error ? caught.message : 'The catalogue could not be shared.', 'error');
    } finally {
      setBusy(null);
    }
  }

  const hasObjects = displayed.objects.length > 0;
  const atLimit = (ownMuseum?.objects.length || 0) >= MAX_OBJECTS;

  if (!loaded) {
    return (
      <div className="loading-screen" role="status" aria-live="polite">
        <Wordmark />
        <p>Opening the cabinet…</p>
      </div>
    );
  }

  return (
    <div className="app-shell" data-save-state={saveState} style={{ ['--accent' as string]: displayed.accent }}>
      <a className="skip-link" href="#cabinet">Skip to the cabinet</a>
      <header className="site-header wrap">
        <Wordmark onClick={viewingSample && ownMuseum ? openOwnCabinet : undefined} />
        <nav className="top-nav" aria-label="Cabinet navigation">
          {ownMuseum ? (
            <button type="button" className="nav-link" onClick={viewingSample ? openOwnCabinet : openSample}>
              {viewingSample ? 'My museum' : 'Sample'}
            </button>
          ) : null}
          <button type="button" className="nav-link" onClick={() => setAboutOpen(true)}>
            <Info size={15} aria-hidden="true" />
            <span>About</span>
          </button>
          <button type="button" className="nav-link" onClick={() => window.print()}>
            <Printer size={15} aria-hidden="true" />
            <span>Print</span>
          </button>
          {viewingSample ? (
            <button type="button" className="button button-small button-primary" onClick={ownMuseum ? openOwnCabinet : startOwnCabinet}>
              {ownMuseum ? 'Open my museum' : 'Start a cabinet'}
              <ArrowRight size={15} aria-hidden="true" />
            </button>
          ) : (
            <button type="button" className="button button-small button-primary" onClick={openAdd} disabled={atLimit}>
              <ImagePlus size={15} aria-hidden="true" />
              Add object
            </button>
          )}
        </nav>
      </header>

      {viewingSample ? (
        <aside className="sample-bar" aria-label="Sample cabinet notice">
          <div className="wrap sample-bar-inner">
            <p>
              <Sparkles size={15} aria-hidden="true" />
              <strong>Sample cabinet.</strong> Images and records from the Art Institute of Chicago (CC0). The memories are
              written examples. Nothing here is uploaded.
            </p>
            <button type="button" className="text-button" onClick={ownMuseum ? openOwnCabinet : startOwnCabinet}>
              {ownMuseum ? 'Return to my museum' : 'Start mine'}
              <ArrowRight size={14} aria-hidden="true" />
            </button>
          </div>
        </aside>
      ) : null}

      <main id="cabinet">
        <div className="wrap">
          <Hero
            museum={displayed}
            viewingSample={viewingSample}
            hasOwnMuseum={!!ownMuseum}
            onStartOwn={startOwnCabinet}
            onOpenOwn={openOwnCabinet}
            onAdd={openAdd}
            onPrint={() => window.print()}
          />
        </div>

        {displayed.curatorNote ? (
          <section className="curator-note" aria-label="A note from the keeper">
            <div className="wrap curator-note-grid">
              <p className="eyebrow">A note from the keeper</p>
              <p>{displayed.curatorNote}</p>
            </div>
          </section>
        ) : null}

        <section className="cabinet-section" aria-labelledby="objects-title">
          <div className="wrap">
            <div className="section-header">
              <div>
                <p className="eyebrow">The exhibition</p>
                <h2 id="objects-title">
                  {hasObjects ? 'What stayed' : 'An empty cabinet is an invitation'}
                  <span className="count-badge">{String(displayed.objects.length).padStart(2, '0')}</span>
                </h2>
              </div>
              {!viewingSample ? (
                <button type="button" className="button button-quiet button-small" onClick={() => setCoverOpen(true)}>
                  <Pencil size={14} aria-hidden="true" />
                  Edit cover
                </button>
              ) : null}
            </div>

            {hasObjects ? (
              <div className="objects-list">
                {displayed.objects.map((artifact, index) => (
                  <ArtifactView
                    key={artifact.id}
                    artifact={artifact}
                    index={index}
                    editable={!viewingSample}
                    onEdit={() => setEditingArtifact(artifact)}
                    onRemove={() => handleRemove(artifact)}
                    onMove={(direction) => handleMove(artifact, direction)}
                  />
                ))}
                {!viewingSample && !atLimit ? (
                  <div className="add-row">
                    <button type="button" className="add-card" onClick={openAdd}>
                      <span className="add-card-icon" aria-hidden="true">
                        <ImagePlus size={26} strokeWidth={1.3} />
                      </span>
                      <span>
                        <strong>One more thing</strong>
                        <small>A cabinet holds up to seven. Keep it small enough to remember.</small>
                      </span>
                    </button>
                  </div>
                ) : null}
              </div>
            ) : (
              <div className="empty-state">
                <div className="empty-arch" aria-hidden="true">
                  <span>00</span>
                </div>
                <div className="empty-copy">
                  <h3>Start with the thing you would reach for first.</h3>
                  <p>
                    It does not have to be valuable. A ticket, a cup, a note in a familiar hand. Add one object and give it
                    the name you use for it.
                  </p>
                  <button type="button" className="button button-primary" onClick={openAdd}>
                    <ImagePlus size={17} aria-hidden="true" />
                    Add the first object
                  </button>
                </div>
              </div>
            )}

            {viewingSample ? (
              <div className="sample-footer-cta">
                <div>
                  <p className="eyebrow">Your turn</p>
                  <h3>What would you keep?</h3>
                  <p>Start your own cabinet. It will stay in this browser, not on a server.</p>
                </div>
                <button type="button" className="button button-primary" onClick={ownMuseum ? openOwnCabinet : startOwnCabinet}>
                  {ownMuseum ? 'Open my museum' : 'Start my own cabinet'}
                  <ArrowRight size={17} aria-hidden="true" />
                </button>
              </div>
            ) : null}
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="wrap footer-grid">
          <div>
            <Wordmark />
            <p className="footer-tagline">A private museum of small things.</p>
            <p className="footer-privacy">
              <span className="status-dot" aria-hidden="true" />
              No accounts. No uploads. No tracking.
            </p>
          </div>
          <div className="footer-links">
            <button type="button" className="footer-link" onClick={() => setAboutOpen(true)}>
              About &amp; privacy
            </button>
            {!viewingSample && hasObjects ? (
              <button type="button" className="footer-link" onClick={() => setCoverOpen(true)}>
                Edit the cover
              </button>
            ) : null}
            <button type="button" className="footer-link" onClick={() => window.print()}>
              Print catalogue
            </button>
            <button type="button" className="footer-link" onClick={() => void handleDownload()} disabled={busy !== null || !hasObjects}>
              <Download size={14} aria-hidden="true" />
              {busy === 'download' ? 'Preparing…' : 'Download HTML'}
            </button>
            <button type="button" className="footer-link" onClick={() => void handleShare()} disabled={busy !== null || !hasObjects}>
              <Share2 size={14} aria-hidden="true" />
              {busy === 'share' ? 'Preparing…' : 'Share catalogue'}
            </button>
          </div>
        </div>
        <div className="wrap footer-small">
          <span>Made for the AWS Amplify Your Ideas Competition · #personal-expression</span>
          <span>MIT License · built with AI assistance</span>
        </div>
      </footer>

      {addOpen || editingArtifact ? (
        <ObjectDialog
          key={editingArtifact?.id || 'new-object'}
          editing={editingArtifact}
          promptIndex={(ownMuseum?.objects.length || 0) + (editingArtifact ? 0 : 1)}
          onClose={closeObjectDialog}
          onSave={handleObjectSave}
        />
      ) : null}
      {coverOpen && ownMuseum ? (
        <CoverDialog museum={ownMuseum} onClose={() => setCoverOpen(false)} onSave={handleSaveCover} />
      ) : null}
      {aboutOpen ? <AboutDialog onClose={() => setAboutOpen(false)} /> : null}

      <div className={`toast ${toast ? 'is-visible' : ''} ${toast?.kind === 'error' ? 'is-error' : ''}`} role="status" aria-live="polite">
        {toast?.message}
      </div>
    </div>
  );
}
