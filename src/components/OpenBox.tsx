import { useCallback, useEffect, useState } from 'react';
import { ArrowRight, KeyRound, RefreshCw } from 'lucide-react';
import { openContent, type BoxContent, type BoxLink } from '../lib/box';
import { ShelfError, fetchBox, readLabel, type BoxLabel } from '../lib/shelf';
import { BoxMark } from './BoxMark';

type State =
  | { kind: 'looking' | 'opening' | 'misfit' | 'gone' }
  | { kind: 'sealed' | 'ready'; label: BoxLabel }
  | { kind: 'trouble'; message: string };

const DAY = 24 * 60 * 60 * 1000;

function longDate(time: number): string {
  return new Intl.DateTimeFormat('en', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }).format(time);
}

function waiting(label: BoxLabel): string {
  const days = Math.ceil((label.opensAt - label.now) / DAY);
  return days <= 1 ? 'less than a day to go' : `${days} days to go`;
}

export function OpenBox({
  link,
  onOpened,
  onLeave
}: {
  link: BoxLink | 'broken';
  onOpened: (content: BoxContent) => void;
  onLeave: () => void;
}) {
  const [state, setState] = useState<State>({ kind: link === 'broken' ? 'misfit' : 'looking' });

  const fail = useCallback((caught: unknown) => {
    if (caught instanceof ShelfError && caught.code === 'gone') setState({ kind: 'gone' });
    else if (caught instanceof ShelfError) setState({ kind: 'trouble', message: caught.message });
    else setState({ kind: 'misfit' });
  }, []);

  const look = useCallback(async () => {
    if (link === 'broken') return;
    setState({ kind: 'looking' });
    try {
      const label = await readLabel(link);
      setState({ kind: label.open ? 'ready' : 'sealed', label });
    } catch (caught) {
      fail(caught);
    }
  }, [link, fail]);

  useEffect(() => {
    void look();
  }, [look]);

  async function open(label: BoxLabel) {
    if (link === 'broken') return;
    setState({ kind: 'opening' });
    try {
      onOpened(await openContent(await fetchBox(link), link, label.opensAt));
    } catch (caught) {
      fail(caught);
    }
  }

  return (
    <main className="open-box wrap" id="cabinet" data-testid="open-box" data-state={state.kind}>
      <BoxMark open={state.kind === 'opening'} />
      <div className="open-box-copy" aria-live="polite">
        {state.kind === 'looking' ? <p className="eyebrow">Looking for the box…</p> : null}

        {state.kind === 'sealed' ? (
          <>
            <p className="eyebrow">
              <span>A sealed box</span>
              <span className="dot" aria-hidden="true">·</span>
              <span>{waiting(state.label)}</span>
            </p>
            <h1>Not yet.</h1>
            <p className="open-box-lede">Someone locked a small museum for you. It opens on {longDate(state.label.opensAt)}.</p>
            <p className="fine-print">
              AWS keeps the box and checks the day, so changing this device’s clock does not help. Keep the link: it holds the key.
            </p>
          </>
        ) : null}

        {state.kind === 'ready' || state.kind === 'opening' ? (
          <>
            <p className="eyebrow">A sealed box</p>
            <h1>This is for you.</h1>
            <p className="open-box-lede">Someone locked a small museum and sent you the key. It is opened here, in your browser.</p>
            <div className="hero-actions">
              <button
                type="button"
                className="button button-primary"
                data-testid="open-box-button"
                disabled={state.kind === 'opening'}
                onClick={() => state.kind === 'ready' && void open(state.label)}
              >
                <KeyRound size={17} aria-hidden="true" />
                {state.kind === 'opening' ? 'Opening…' : 'Open the box'}
              </button>
            </div>
          </>
        ) : null}

        {state.kind === 'gone' ? (
          <>
            <p className="eyebrow">An empty place on the shelf</p>
            <h1>This box is gone.</h1>
            <p className="open-box-lede">It was destroyed by the person who sealed it, or its time ran out. Nothing is kept afterwards.</p>
          </>
        ) : null}

        {state.kind === 'misfit' ? (
          <>
            <p className="eyebrow">A key that does not fit</p>
            <h1>This link does not open the box.</h1>
            <p className="open-box-lede">A part of it may be missing. Ask the sender to copy the whole link again.</p>
          </>
        ) : null}

        {state.kind === 'trouble' ? (
          <>
            <p className="eyebrow">The shelf did not answer</p>
            <h1>Try again in a moment.</h1>
            <p className="open-box-lede">{state.message}</p>
            <div className="hero-actions">
              <button type="button" className="button button-primary" onClick={() => void look()}>
                <RefreshCw size={16} aria-hidden="true" />
                Try again
              </button>
            </div>
          </>
        ) : null}

        {state.kind !== 'looking' && state.kind !== 'opening' ? (
          <button type="button" className="text-button open-box-leave" onClick={onLeave}>
            See what The Keep is
            <ArrowRight size={14} aria-hidden="true" />
          </button>
        ) : null}
      </div>
    </main>
  );
}
