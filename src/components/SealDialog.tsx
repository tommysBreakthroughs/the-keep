import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Check, Copy, KeyRound, LockKeyhole, Trash2, X } from 'lucide-react';
import type { Museum } from '../types';
import { MAX_MESSAGE, MAX_WAIT_DAYS, boxLink, dayToTime, hashToken, randomToken, sealMuseum, timeToDay } from '../lib/box';
import { destroyBox, shelve } from '../lib/shelf';
import { formatDate, formatSize } from '../lib/format';
import { loadSealedBoxes, saveSealedBoxes, type SealedRecord } from '../lib/storage';
import { BoxMark } from './BoxMark';

const DAY = 24 * 60 * 60 * 1000;

export function SealDialog({
  museum,
  onClose,
  notify
}: {
  museum: Museum;
  onClose: () => void;
  notify: (message: string, kind?: 'ok' | 'error') => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const linkRef = useRef<HTMLInputElement>(null);
  const firstDay = useMemo(() => timeToDay(Date.now() + DAY), []);
  const lastDay = useMemo(() => timeToDay(Date.now() + (MAX_WAIT_DAYS - 1) * DAY), []);
  const hasVoice = museum.objects.some((item) => item.audio?.dataUrl);

  const [when, setWhen] = useState<'now' | 'later'>('now');
  const [day, setDay] = useState('');
  const [message, setMessage] = useState('');
  const [includeVoice, setIncludeVoice] = useState(true);
  const [stage, setStage] = useState<'form' | 'locking' | 'shelving' | 'done'>('form');
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [sealed, setSealed] = useState<(SealedRecord & { size: number }) | null>(null);
  const [records, setRecords] = useState<SealedRecord[]>([]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    void loadSealedBoxes().then(setRecords);
    return () => {
      if (dialog?.open) dialog.close();
    };
  }, []);

  useEffect(() => {
    if (stage === 'done') linkRef.current?.select();
  }, [stage]);

  const busy = stage === 'locking' || stage === 'shelving';
  const linkOf = (record: SealedRecord) => boxLink(window.location.origin, record);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setError('');
    const opensAt = when === 'now' ? 0 : dayToTime(day);
    if (Number.isNaN(opensAt) || (when === 'later' && (day < firstDay || day > lastDay))) {
      setError(`Choose a day between ${formatDate(dayToTime(firstDay))} and ${formatDate(dayToTime(lastDay))}.`);
      return;
    }
    try {
      setStage('locking');
      const box = await sealMuseum(museum, { opensAt, message, includeVoice });
      const destroyToken = randomToken(24);
      setStage('shelving');
      const shelved = await shelve(box, opensAt, await hashToken(destroyToken));
      const record: SealedRecord = {
        ref: shelved.ref,
        key: box.key,
        destroyToken,
        title: museum.title,
        sealedAt: Date.now(),
        opensAt,
        keptUntil: shelved.keptUntil
      };
      const next = [record, ...(await loadSealedBoxes())];
      await saveSealedBoxes(next);
      setRecords(next);
      setSealed({ ...record, size: shelved.size });
      setStage('done');
    } catch (caught) {
      setStage('form');
      setError(caught instanceof Error ? caught.message : 'The box could not be sealed.');
    }
  }

  async function copy(record: SealedRecord) {
    try {
      await navigator.clipboard.writeText(linkOf(record));
      setCopied(true);
      notify('Link copied.');
    } catch {
      linkRef.current?.select();
      notify('Copying is blocked here. The link is selected, so you can copy it yourself.', 'error');
    }
  }

  async function destroy(record: SealedRecord) {
    if (!window.confirm(`Destroy the sealed copy of “${record.title}”? Its link stops working. Your cabinet stays.`)) return;
    try {
      await destroyBox(record.ref, record.destroyToken);
      const next = (await loadSealedBoxes()).filter((item) => item.ref !== record.ref);
      await saveSealedBoxes(next);
      setRecords(next);
      if (sealed?.ref === record.ref) {
        setSealed(null);
        setStage('form');
      }
      notify('The box was destroyed.');
    } catch (caught) {
      notify(caught instanceof Error ? caught.message : 'The box could not be destroyed.', 'error');
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="dialog object-dialog seal-dialog"
      aria-labelledby="seal-title"
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) onClose();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current && !busy) onClose();
      }}
    >
      <form className="dialog-card object-form" onSubmit={submit} noValidate>
        <header className="dialog-header">
          <div>
            <p className="eyebrow">A copy for someone, or for later</p>
            <h2 id="seal-title">{stage === 'done' ? 'The box is sealed' : 'Seal a copy'}</h2>
          </div>
          <button type="button" className="round-button" onClick={onClose} disabled={busy} aria-label="Close seal dialog">
            <X size={20} aria-hidden="true" />
          </button>
        </header>

        {stage === 'done' && sealed ? (
          <div className="form-scroll seal-scroll seal-done" data-testid="seal-done">
            <BoxMark caption={sealed.opensAt ? `opens ${formatDate(sealed.opensAt)}` : 'ready to open'} />
            <div>
              <p className="seal-lede">This link is the only key. AWS has the box, but not a way into it, and neither do we.</p>
              <div className="field-group">
                <label htmlFor="seal-link">The link with the key</label>
                <div className="seal-link-row">
                  <input id="seal-link" data-testid="seal-link" ref={linkRef} type="text" readOnly value={linkOf(sealed)} onFocus={(event) => event.target.select()} />
                  <button type="button" className="button button-primary button-small" onClick={() => void copy(sealed)}>
                    {copied ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
                    Copy link
                  </button>
                </div>
              </div>
              <dl className="seal-facts">
                <div>
                  <dt>Opens</dt>
                  <dd>{sealed.opensAt ? formatDate(sealed.opensAt) : 'Any time'}</dd>
                </div>
                <div>
                  <dt>Deleted after</dt>
                  <dd>{formatDate(sealed.keptUntil)}</dd>
                </div>
                <div>
                  <dt>Size</dt>
                  <dd>{formatSize(sealed.size)}</dd>
                </div>
              </dl>
              <p className="field-help">Send it the way you would hand over a key. If you lose it, the box cannot be opened again.</p>
            </div>
          </div>
        ) : (
          <div className="form-scroll seal-scroll">
            <p className="seal-lede">
              Your cabinet is locked here, in this browser. AWS keeps the locked box. The key exists only in the link you get.
            </p>
            <fieldset className="seal-when" disabled={busy}>
              <legend>When may it be opened?</legend>
              <label className={when === 'now' ? 'is-picked' : ''}>
                <input type="radio" name="seal-when" checked={when === 'now'} onChange={() => setWhen('now')} />
                <span>
                  <strong>As soon as they have the link</strong>
                  <small>For family, or for your own next device.</small>
                </span>
              </label>
              <label className={when === 'later' ? 'is-picked' : ''}>
                <input type="radio" name="seal-when" checked={when === 'later'} onChange={() => setWhen('later')} />
                <span>
                  <strong>Not before a certain day</strong>
                  <small>A birthday, an anniversary, the day after the move.</small>
                </span>
              </label>
              {when === 'later' ? (
                <div className="field-group seal-day">
                  <label htmlFor="seal-day">The day it opens</label>
                  <input id="seal-day" data-testid="seal-day" type="date" min={firstDay} max={lastDay} value={day} onChange={(event) => setDay(event.target.value)} />
                  <p className="field-help">Up to {MAX_WAIT_DAYS} days ahead. AWS checks the day, so changing a device’s clock does not open the box.</p>
                </div>
              ) : null}
            </fieldset>
            <div className="field-group">
              <div className="label-row">
                <label htmlFor="seal-message">A line for the person who opens it</label>
                <span className="char-count">{message.length}/{MAX_MESSAGE}</span>
              </div>
              <textarea id="seal-message" data-testid="seal-message" rows={2} maxLength={MAX_MESSAGE} value={message} disabled={busy} onChange={(event) => setMessage(event.target.value)} placeholder="Optional. It is locked in with everything else." />
            </div>
            {hasVoice ? (
              <label className="seal-check">
                <input type="checkbox" checked={includeVoice} disabled={busy} onChange={(event) => setIncludeVoice(event.target.checked)} />
                Put the voice notes in the box
              </label>
            ) : null}
            <div className="seal-split">
              <div>
                <p className="eyebrow"><LockKeyhole size={13} aria-hidden="true" /> AWS gets</p>
                <p>One locked box, its size, and the day it may be opened.</p>
              </div>
              <div>
                <p className="eyebrow"><KeyRound size={13} aria-hidden="true" /> AWS never gets</p>
                <p>The key, the title, the pictures, the voices, or a single word.</p>
              </div>
            </div>
            {error ? <p className="form-error" role="alert">{error}</p> : null}
            {records.length ? (
              <div className="seal-records">
                <p className="eyebrow">Sealed on this device</p>
                <ul>
                  {records.map((record) => (
                    <li key={record.ref}>
                      <span>
                        <strong>{record.title}</strong>
                        <small>
                          {record.opensAt > Date.now() ? `Opens ${formatDate(record.opensAt)}` : 'Can be opened'} · deleted after {formatDate(record.keptUntil)}
                        </small>
                      </span>
                      <button type="button" className="text-button" onClick={() => void copy(record)} aria-label={`Copy the link to ${record.title}`}>
                        <Copy size={14} aria-hidden="true" /> Copy link
                      </button>
                      <button type="button" className="text-button text-button-danger" onClick={() => void destroy(record)} aria-label={`Destroy the sealed copy of ${record.title}`}>
                        <Trash2 size={14} aria-hidden="true" /> Destroy
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        )}

        <footer className="dialog-footer">
          <p className="privacy-line" role="status">
            {stage === 'locking' ? 'Locking the box on this device…' : stage === 'shelving' ? 'Handing the locked box to AWS…' : 'The box is deleted on its own, 30 days or more after it opens.'}
          </p>
          <div className="dialog-actions">
            {stage === 'done' && sealed ? (
              <>
                <button type="button" className="button button-quiet" onClick={() => void destroy(sealed)}>
                  Destroy the box
                </button>
                <button type="button" className="button button-primary" onClick={onClose}>
                  Done
                </button>
              </>
            ) : (
              <>
                <button type="button" className="button button-quiet" onClick={onClose} disabled={busy}>
                  Cancel
                </button>
                <button type="submit" className="button button-primary" data-testid="seal-submit" disabled={busy}>
                  <LockKeyhole size={16} aria-hidden="true" />
                  {busy ? 'Sealing…' : 'Seal the box'}
                </button>
              </>
            )}
          </div>
        </footer>
      </form>
    </dialog>
  );
}
