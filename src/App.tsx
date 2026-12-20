import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Download, ImagePlus, Info, KeyRound, LockKeyhole, Pencil, Printer, Share2, Sparkles } from 'lucide-react';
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
import { formatDate, slugify } from './lib/format';
import { parseBoxHash, type BoxContent, type BoxLink } from './lib/box';
import { Hero } from './components/Hero';
import { ArtifactView } from './components/ArtifactView';
import { ObjectDialog } from './components/ObjectDialog';
import { CoverDialog } from './components/CoverDialog';
import { AboutDialog } from './components/AboutDialog';
import { OpenBox } from './components/OpenBox';
import { SealDialog } from './components/SealDialog';
import { Wordmark } from './components/Wordmark';

type Toast = { message: string; kind?: 'ok' | 'error' };

export default function App() {
  const [ownMuseum, setOwnMuseum] = useState<Museum | null>(null);
  const [displayed, setDisplayed] = useState<Museum>(sampleMuseum);
  const [view, setView] = useState<'sample' | 'own' | 'box'>('sample');
  const [incoming, setIncoming] = useState<BoxLink | 'broken' | null>(() => parseBoxHash(window.location.hash));
  const [opened, setOpened] = useState<BoxContent | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [editingArtifact, setEditingArtifact] = useState<Artifact | null>(null);
  const [coverOpen, setCoverOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [sealOpen, setSealOpen] = useState(false);
  const [busy, setBusy] = useState<'download' | 'share' | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const toastTimer = useRef<number | null>(null);
  const saveSequence = useRef(0);
  const viewingSample = view === 'sample';
  const viewingOwn = view === 'own';

  useEffect(() => {
    let live = true;
    loadMuseum().then((stored) => {
      if (!live) return;
      if (stored) {
        setOwnMuseum(stored);
        setDisplayed(stored);
        setView('own');
        setSaveState('saved');
      }
      setLoaded(true);
    });
    return () => {
      live = false;
    };
  }, []);

  useEffect(() => {
    document.title = incoming && !opened ? 'A sealed box — The Keep' : `${displayed.title} — The Keep`;
  }, [displayed.title, incoming, opened]);

  // A box link can also be pasted into a tab that already shows The Keep.
  useEffect(() => {
    const onHashChange = () => {
      const next = parseBoxHash(window.location.hash);
      if (!next) return;
      setAddOpen(false);
      setEditingArtifact(null);
      setCoverOpen(false);
      setAboutOpen(false);
      setSealOpen(false);
      setOpened(null);
      setIncoming(next);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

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
    setView('own');
    const sequence = saveSequence.current + 1;
    saveSequence.current = sequence;
    setSaveState('saving');
    void saveMuseum(normalized).then((saved) => {
      if (sequence === saveSequence.current) setSaveState(saved ? 'saved' : 'error');
    });
    return normalized;
  }

  function handleOpened(content: BoxContent) {
    setOpened(content);
    setDisplayed(content.museum);
    setView('box');
    window.scrollTo(0, 0);
  }

  /** Leaves the box and takes the key out of the address bar. */
  function leaveBox() {
    window.history.replaceState(null, '', window.location.pathname);
    setIncoming(null);
    setOpened(null);
  }

  function leaveToStart() {
    leaveBox();
    setDisplayed(ownMuseum ?? sampleMuseum);
    setView(ownMuseum ? 'own' : 'sample');
  }

  function keepOpened() {
    if (!opened) return;
    if (ownMuseum?.objects.length && !window.confirm(`This replaces “${ownMuseum.title}” in this browser. Download it first if you want to keep it. Replace it?`)) return;
    record({ ...opened.museum, updatedAt: Date.now() });
    leaveBox();
    notify('The cabinet now lives in this browser.');
  }

  function startOwnCabinet() {
    leaveBox();
    if (ownMuseum) {
      setDisplayed(ownMuseum);
      setView('own');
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
    leaveBox();
    setDisplayed(ownMuseum);
    setView('own');
  }

  function openSample() {
    leaveBox();
    setDisplayed(sampleMuseum);
    setView('sample');
  }

  function openAdd() {
    if (!viewingOwn) {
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
  const waitingForBox = incoming !== null && opened === null;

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
        <Wordmark onClick={incoming ? leaveToStart : viewingSample && ownMuseum ? openOwnCabinet : undefined} />
        <nav className="top-nav" aria-label="Cabinet navigation">
          {ownMuseum ? (
            <button type="button" className="nav-link" onClick={viewingOwn ? openSample : openOwnCabinet}>
              {viewingOwn ? 'Sample' : 'My museum'}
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
          {!viewingOwn || incoming ? (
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

      {waitingForBox ? <OpenBox key={incoming === 'broken' ? 'broken' : incoming.ref + incoming.key} link={incoming} onOpened={handleOpened} onLeave={leaveToStart} /> : (<>
      {opened ? (
        <aside className="sample-bar" aria-label="Opened box notice">
          <div className="wrap sample-bar-inner">
            <p>
              <KeyRound size={15} aria-hidden="true" />
              <strong>An opened box.</strong> Sealed on {formatDate(opened.sealedAt)}, unlocked in this browser. It is shown here, not saved.
            </p>
            <button type="button" className="text-button" onClick={keepOpened}>
              Keep it in this browser
              <ArrowRight size={14} aria-hidden="true" />
            </button>
          </div>
        </aside>
      ) : null}
      {viewingSample ? (
        <aside className="sample-bar" aria-label="Sample cabinet notice">
          <div className="wrap sample-bar-inner">
            <p>
              <Sparkles size={15} aria-hidden="true" />
              <strong>Sample cabinet.</strong> Images and records from the Art Institute of Chicago (CC0). The memories are
              written examples.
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
            view={view}
            hasOwnMuseum={!!ownMuseum}
            onStartOwn={startOwnCabinet}
            onOpenOwn={openOwnCabinet}
            onAdd={openAdd}
            onPrint={() => window.print()}
            onSeal={() => setSealOpen(true)}
          />
        </div>

        {opened?.message ? (
          <section className="curator-note" aria-label="A line from the person who sealed this box">
            <div className="wrap curator-note-grid">
              <p className="eyebrow">From the person who sealed it</p>
              <p data-testid="box-message">{opened.message}</p>
            </div>
          </section>
        ) : null}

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
              {viewingOwn ? (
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
                    isLast={index === displayed.objects.length - 1}
                    editable={viewingOwn}
                    onEdit={() => setEditingArtifact(artifact)}
                    onRemove={() => handleRemove(artifact)}
                    onMove={(direction) => handleMove(artifact, direction)}
                  />
                ))}
                {viewingOwn && !atLimit ? (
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

            {viewingOwn && hasObjects ? (
              <div className="sample-footer-cta seal-cta">
                <div>
                  <p className="eyebrow">A copy for someone, or for later</p>
                  <h3>Seal a copy</h3>
                  <p>Lock this cabinet in a box that only your link can open, on a day you choose. It is also your way onto a new device.</p>
                </div>
                <button type="button" className="button button-primary" onClick={() => setSealOpen(true)}>
                  <LockKeyhole size={16} aria-hidden="true" />
                  Seal a copy
                </button>
              </div>
            ) : null}
            {!viewingOwn ? (
              <div className="sample-footer-cta">
                <div>
                  <p className="eyebrow">Your turn</p>
                  <h3>What would you keep?</h3>
                  <p>Start your own cabinet. It stays in this browser unless you seal a copy for someone.</p>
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
      </>)}

      <footer className="site-footer">
        <div className="wrap footer-grid">
          <div>
            <Wordmark />
            <p className="footer-tagline">A private museum of small things.</p>
            <p className="footer-privacy">
              <span className="status-dot" aria-hidden="true" />
              No accounts. No tracking. Nothing leaves this browser unless you seal a copy.
            </p>
          </div>
          <div className="footer-links">
            <button type="button" className="footer-link" onClick={() => setAboutOpen(true)}>
              About &amp; privacy
            </button>
            {viewingOwn && hasObjects ? (
              <button type="button" className="footer-link" onClick={() => setCoverOpen(true)}>
                Edit the cover
              </button>
            ) : null}
            <button type="button" className="footer-link" onClick={() => window.print()}>
              Print catalogue
            </button>
            <button type="button" className="footer-link" onClick={() => void handleDownload()} disabled={busy !== null || !hasObjects || waitingForBox}>
              <Download size={14} aria-hidden="true" />
              {busy === 'download' ? 'Preparing…' : 'Download HTML'}
            </button>
            <button type="button" className="footer-link" onClick={() => void handleShare()} disabled={busy !== null || !hasObjects || waitingForBox}>
              <Share2 size={14} aria-hidden="true" />
              {busy === 'share' ? 'Preparing…' : 'Share catalogue'}
            </button>
            <button type="button" className="footer-link" onClick={() => setSealOpen(true)} disabled={!hasObjects || waitingForBox}>
              <LockKeyhole size={14} aria-hidden="true" />
              Seal a copy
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
      {sealOpen ? <SealDialog museum={displayed} onClose={() => setSealOpen(false)} notify={notify} /> : null}

      <div className={`toast ${toast ? 'is-visible' : ''} ${toast?.kind === 'error' ? 'is-error' : ''}`} role="status" aria-live="polite">
        {toast?.message}
      </div>
    </div>
  );
}
