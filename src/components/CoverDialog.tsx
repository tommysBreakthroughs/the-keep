import { useEffect, useRef, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { Museum } from '../types';
import { MAX_CURATOR_NOTE, MAX_INTRO, MAX_SUBTITLE, MAX_TITLE } from '../lib/museum';

export function CoverDialog({
  museum,
  onClose,
  onSave
}: {
  museum: Museum;
  onClose: () => void;
  onSave: (details: Pick<Museum, 'title' | 'subtitle' | 'intro' | 'curatorNote' | 'accent'>) => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [title, setTitle] = useState(museum.title);
  const [subtitle, setSubtitle] = useState(museum.subtitle);
  const [intro, setIntro] = useState(museum.intro);
  const [curatorNote, setCuratorNote] = useState(museum.curatorNote);
  const [accent, setAccent] = useState(museum.accent);
  const [error, setError] = useState('');

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => {
      if (dialog?.open) dialog.close();
    };
  }, []);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!title.trim()) {
      setError('A cabinet needs a name.');
      return;
    }
    onSave({ title, subtitle, intro, curatorNote, accent });
  }

  return (
    <dialog
      ref={dialogRef}
      className="dialog object-dialog"
      aria-labelledby="cover-dialog-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) onClose();
      }}
    >
      <form className="dialog-card object-form" onSubmit={submit} noValidate>
        <header className="dialog-header">
          <div>
            <p className="eyebrow">The cabinet</p>
            <h2 id="cover-dialog-title">Edit the cover</h2>
          </div>
          <button type="button" className="round-button" onClick={onClose} aria-label="Close cover dialog">
            <X size={20} aria-hidden="true" />
          </button>
        </header>
        <div className="form-scroll cover-form-scroll">
          <div className="field-group">
            <label htmlFor="cover-title">Museum name</label>
            <input
              id="cover-title"
              autoFocus
              type="text"
              maxLength={MAX_TITLE}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="The Things We Kept"
            />
          </div>
          <div className="field-group">
            <label htmlFor="cover-subtitle">Subtitle</label>
            <input
              id="cover-subtitle"
              type="text"
              maxLength={MAX_SUBTITLE}
              value={subtitle}
              onChange={(event) => setSubtitle(event.target.value)}
              placeholder="A small museum of what I keep"
            />
          </div>
          <div className="field-group">
            <div className="label-row">
              <label htmlFor="cover-intro">Introduction</label>
              <span className="char-count">{intro.length}/{MAX_INTRO}</span>
            </div>
            <textarea
              id="cover-intro"
              rows={4}
              maxLength={MAX_INTRO}
              value={intro}
              onChange={(event) => setIntro(event.target.value)}
              placeholder="What is this cabinet for? Who is it for?"
            />
          </div>
          <div className="field-group">
            <div className="label-row">
              <label htmlFor="cover-note">A note from the keeper</label>
              <span className="char-count">{curatorNote.length}/{MAX_CURATOR_NOTE}</span>
            </div>
            <textarea
              id="cover-note"
              rows={4}
              maxLength={MAX_CURATOR_NOTE}
              value={curatorNote}
              onChange={(event) => setCuratorNote(event.target.value)}
              placeholder="One sentence about why these things matter."
            />
          </div>
          <div className="field-group accent-field">
            <label htmlFor="cover-accent">One color for the whole cabinet</label>
            <div className="accent-row">
              <input id="cover-accent" type="color" value={accent} onChange={(event) => setAccent(event.target.value)} />
              <span className="mono">{accent}</span>
              <span className="accent-note">Used in small marks, never as a background.</span>
            </div>
          </div>
          {error ? <p className="form-error" role="alert">{error}</p> : null}
        </div>
        <footer className="dialog-footer">
          <p className="privacy-line">Changes are stored on this device.</p>
          <div className="dialog-actions">
            <button type="button" className="button button-quiet" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="button button-primary">
              Save cover
            </button>
          </div>
        </footer>
      </form>
    </dialog>
  );
}
