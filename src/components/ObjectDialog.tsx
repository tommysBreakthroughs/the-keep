import { useEffect, useRef, useState, type DragEvent, type FormEvent } from 'react';
import { Camera, ImagePlus, LoaderCircle, Mic, Sparkles, Square, Trash2, X } from 'lucide-react';
import type { Artifact, AudioNote, ObjectDraft, VisionLabel } from '../types';
import { useAudioRecorder } from '../hooks/useAudioRecorder';
import { CURATOR_PROMPTS, MAX_DATE, MAX_NAME, MAX_PLACE, MAX_STORY } from '../lib/museum';
import { prepareImage, type PreparedImage } from '../lib/image';
import { identifyImage } from '../lib/vision';
import { formatDuration } from '../lib/format';

type VisionStatus = 'idle' | 'loading' | 'done' | 'error';

function capitalize(value: string): string {
  return value ? value.charAt(0).toUpperCase() + value.slice(1) : value;
}

export function ObjectDialog({
  editing,
  promptIndex,
  onClose,
  onSave
}: {
  editing: Artifact | null;
  promptIndex: number;
  onClose: () => void;
  onSave: (draft: ObjectDraft, editingId: string | null) => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const mountedRef = useRef(true);
  const [image, setImage] = useState<string>(editing?.image || '');
  const [palette, setPalette] = useState<string[]>(editing?.palette || []);
  const [labels, setLabels] = useState<VisionLabel[]>(editing?.labels || []);
  const [visionStatus, setVisionStatus] = useState<VisionStatus>(editing?.labels?.length ? 'done' : 'idle');
  const [name, setName] = useState(editing?.name || '');
  const [dateLabel, setDateLabel] = useState(editing?.dateLabel || '');
  const [place, setPlace] = useState(editing?.place || '');
  const [story, setStory] = useState(editing?.story || '');
  const [imageAlt, setImageAlt] = useState(editing?.imageAlt || '');
  const [preparing, setPreparing] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState('');
  const [imageError, setImageError] = useState('');
  const recorder = useAudioRecorder(editing?.audio || null);
  const prompt = CURATOR_PROMPTS[promptIndex % CURATOR_PROMPTS.length];

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (dialog?.open) dialog.close();
    };
  }, []);

  async function handleFile(file: File) {
    setImageError('');
    setError('');
    setPreparing(true);
    setVisionStatus('loading');
    setLabels([]);
    let prepared: PreparedImage;
    try {
      prepared = await prepareImage(file);
    } catch (caught) {
      if (mountedRef.current) {
        setPreparing(false);
        setVisionStatus('idle');
        setImageError(caught instanceof Error ? caught.message : 'That image could not be opened.');
      }
      return;
    }
    if (!mountedRef.current) return;
    setImage(prepared.dataUrl);
    setPalette(prepared.palette);
    setImageAlt('');
    setPreparing(false);
    try {
      const found = await identifyImage(prepared.image);
      if (!mountedRef.current) return;
      setLabels(found);
      setVisionStatus('done');
    } catch {
      if (!mountedRef.current) return;
      setLabels([]);
      setVisionStatus('error');
    }
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) void handleFile(file);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    if (!image) {
      setError('Add a photograph or scan of the object first.');
      return;
    }
    if (!name.trim()) {
      setError('Give this object a name so it can be found later.');
      return;
    }
    const draft: ObjectDraft = {
      name: name.slice(0, MAX_NAME),
      dateLabel: dateLabel.slice(0, MAX_DATE),
      place: place.slice(0, MAX_PLACE),
      story: story.slice(0, MAX_STORY),
      image,
      imageAlt: imageAlt || name,
      palette,
      labels,
      audio: recorder.note || undefined
    };
    onSave(draft, editing?.id || null);
  }

  function removeVoiceNote() {
    recorder.clear();
  }

  const audioNote: AudioNote | null = recorder.note;

  return (
    <dialog
      ref={dialogRef}
      className="dialog object-dialog"
      aria-labelledby="object-dialog-title"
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
            <h2 id="object-dialog-title">{editing ? 'Edit this object' : 'Add an object'}</h2>
          </div>
          <button type="button" className="round-button" onClick={onClose} aria-label="Close add object dialog">
            <X size={20} aria-hidden="true" />
          </button>
        </header>

        <div className="form-scroll">
          <section className="form-section" aria-labelledby="photo-heading">
            <div className="section-heading">
              <span className="step-number">01</span>
              <div>
                <h3 id="photo-heading">A photograph</h3>
                <p>One clear picture is enough. It is kept and looked at in this browser.</p>
              </div>
            </div>
            <div
              className={`photo-drop ${dragging ? 'is-dragging' : ''} ${image ? 'has-image' : ''}`}
              onDragOver={(event) => {
                event.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={onDrop}
            >
              {image ? (
                <>
                  <img src={image} alt={imageAlt || name || 'Selected object photograph'} className="photo-preview" />
                  <div className="photo-controls">
                    <label htmlFor="object-photo" className="button button-small button-quiet">
                      <Camera size={15} aria-hidden="true" />
                      Replace photograph
                    </label>
                    {palette.length ? (
                      <span className="palette" aria-label="Colors found in the photograph">
                        {palette.map((color) => (
                          <span key={color} className="palette-dot" style={{ background: color }} title={color} />
                        ))}
                      </span>
                    ) : null}
                  </div>
                </>
              ) : (
                <>
                  <div className="drop-icon" aria-hidden="true">
                    <ImagePlus size={28} strokeWidth={1.4} />
                  </div>
                  <p className="drop-title">Drop a photograph here</p>
                  <p className="drop-subtitle">or choose a file from your device</p>
                  <label htmlFor="object-photo" className="button button-small button-secondary">
                    Choose a photograph
                  </label>
                </>
              )}
              <input
                ref={photoInputRef}
                id="object-photo"
                data-testid="object-photo-input"
                className="visually-hidden"
                type="file"
                accept="image/*"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) void handleFile(file);
                  event.target.value = '';
                }}
              />
            </div>
            {preparing ? (
              <p className="inline-status" role="status">
                <LoaderCircle size={15} className="spin" aria-hidden="true" />
                Preparing the photograph…
              </p>
            ) : null}
            {imageError ? <p className="form-error" role="alert">{imageError}</p> : null}
            {visionStatus === 'loading' ? (
              <p className="inline-status" role="status">
                <Sparkles size={15} aria-hidden="true" />
                The Keeper&rsquo;s Eye is looking closely, on-device…
              </p>
            ) : null}
            {visionStatus === 'done' && labels.length > 0 ? (
              <div className="vision-suggestions" data-testid="vision-suggestions">
                <p className="vision-title">
                  <Sparkles size={14} aria-hidden="true" />
                  The Keeper&rsquo;s Eye sees
                </p>
                <div className="chip-row">
                  {labels.map((label) => (
                    <button key={label.label} type="button" className="chip" onClick={() => setName(capitalize(label.label))}>
                      {label.label}
                    </button>
                  ))}
                </div>
                <p className="vision-hint">A suggestion, not a verdict. Click one to use it as the name, then make it yours.</p>
              </div>
            ) : null}
            {visionStatus === 'done' && labels.length === 0 ? (
              <p className="inline-status vision-miss">
                <Sparkles size={15} aria-hidden="true" />
                No confident label this time. Your own word is better anyway.
              </p>
            ) : null}
            {visionStatus === 'error' ? (
              <p className="inline-status vision-miss">
                <Sparkles size={15} aria-hidden="true" />
                The on-device look is unavailable. Your own words still work.
              </p>
            ) : null}
          </section>

          <section className="form-section" aria-labelledby="story-heading">
            <div className="section-heading">
              <span className="step-number">02</span>
              <div>
                <h3 id="story-heading">A name and a memory</h3>
                <p>Small details are the ones that bring an object back.</p>
              </div>
            </div>
            <div className="field-group">
              <label htmlFor="object-name">What do you call it?</label>
              <input
                id="object-name"
                data-testid="object-name"
                autoFocus
                type="text"
                maxLength={MAX_NAME}
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Grandma&rsquo;s tea cup"
                autoComplete="off"
              />
            </div>
            <div className="field-row">
              <div className="field-group">
                <label htmlFor="object-date">When is it from?</label>
                <input
                  id="object-date"
                  data-testid="object-date"
                  type="text"
                  maxLength={MAX_DATE}
                  value={dateLabel}
                  onChange={(event) => setDateLabel(event.target.value)}
                  placeholder="c. 1960 · or a year you remember"
                  autoComplete="off"
                />
              </div>
              <div className="field-group">
                <label htmlFor="object-place">Where does it live?</label>
                <input
                  id="object-place"
                  data-testid="object-place"
                  type="text"
                  maxLength={MAX_PLACE}
                  value={place}
                  onChange={(event) => setPlace(event.target.value)}
                  placeholder="Prague, in the blue cupboard"
                  autoComplete="off"
                />
              </div>
            </div>
            <div className="field-group">
              <div className="label-row">
                <label htmlFor="object-story">Its story</label>
                <span className="char-count">{story.length}/{MAX_STORY}</span>
              </div>
              <textarea
                id="object-story"
                data-testid="object-story"
                rows={5}
                maxLength={MAX_STORY}
                value={story}
                onChange={(event) => setStory(event.target.value)}
                placeholder={`${prompt} A sentence is enough.`}
              />
              <p className="field-help">A memory is not a description. Write the thing you would tell someone who asked why you keep it.</p>
            </div>
          </section>

          <section className="form-section" aria-labelledby="voice-heading">
            <div className="section-heading">
              <span className="step-number">03</span>
              <div>
                <h3 id="voice-heading">A voice note <span className="optional">optional</span></h3>
                <p>Some stories sound different in the person&rsquo;s own voice. Up to 30 seconds.</p>
              </div>
            </div>
            {!recorder.supported ? (
              <p className="field-help">Voice notes are not available in this browser. Your written story is never second-best.</p>
            ) : audioNote ? (
              <div className="audio-saved">
                <div className="audio-saved-top">
                  <span className="voice-label">Voice note · {formatDuration(audioNote.durationSeconds)}</span>
                  <button type="button" className="text-button text-button-danger" onClick={removeVoiceNote}>
                    <Trash2 size={14} aria-hidden="true" />
                    Remove
                  </button>
                </div>
                <audio controls src={audioNote.dataUrl}>
                  Your browser cannot play this voice note.
                </audio>
              </div>
            ) : recorder.status === 'recording' ? (
              <div className="recorder-live">
                <span className="live-dot" aria-hidden="true" />
                <span>Listening · {formatDuration(recorder.seconds)}</span>
                <button type="button" className="button button-small button-secondary" data-testid="stop-audio" onClick={recorder.stop}>
                  <Square size={13} aria-hidden="true" />
                  Stop recording
                </button>
              </div>
            ) : (
              <button
                type="button"
                className="button button-small button-secondary"
                data-testid="record-audio"
                onClick={() => void recorder.start()}
                disabled={recorder.status === 'requesting' || recorder.status === 'processing'}
              >
                <Mic size={15} aria-hidden="true" />
                {recorder.status === 'requesting'
                  ? 'Waiting for the microphone…'
                  : recorder.status === 'processing'
                    ? 'Saving the voice note…'
                    : 'Record a voice note'}
              </button>
            )}
            {recorder.error ? <p className="form-error" role="alert">{recorder.error}</p> : null}
            <p className="field-help">The recording stays on this device, beside the photograph. It is never uploaded.</p>
          </section>

          {error ? <p className="form-error form-error-bottom" role="alert">{error}</p> : null}
        </div>

        <footer className="dialog-footer">
          <p className="privacy-line">
            <span className="status-dot" aria-hidden="true" />
            Stored on this device
          </p>
          <div className="dialog-actions">
            <button type="button" className="button button-quiet" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="button button-primary" data-testid="save-object">
              {editing ? 'Save changes' : 'Place it in the cabinet'}
            </button>
          </div>
        </footer>
      </form>
    </dialog>
  );
}
