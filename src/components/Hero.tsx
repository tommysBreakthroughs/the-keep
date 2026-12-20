import { ArrowRight, ImagePlus, Printer } from 'lucide-react';
import type { Museum } from '../types';
import { formatDate } from '../lib/format';

export function Hero({
  museum,
  viewingSample,
  hasOwnMuseum,
  onStartOwn,
  onOpenOwn,
  onAdd,
  onPrint
}: {
  museum: Museum;
  viewingSample: boolean;
  hasOwnMuseum: boolean;
  onStartOwn: () => void;
  onOpenOwn: () => void;
  onAdd: () => void;
  onPrint: () => void;
}) {
  const collage = museum.objects.slice(0, 3);
  const count = museum.objects.length;
  return (
    <section className="hero" aria-labelledby="museum-title">
      <div className="hero-copy">
        <p className="eyebrow">
          <span>{viewingSample ? 'Sample cabinet' : 'Private cabinet'}</span>
          <span className="dot" aria-hidden="true">·</span>
          <span>{count === 0 ? 'Nothing yet' : `${count} ${count === 1 ? 'object' : 'objects'}`}</span>
          <span className="dot" aria-hidden="true">·</span>
          <span>{formatDate(museum.updatedAt || museum.createdAt || Date.now())}</span>
        </p>
        <h1 id="museum-title">{museum.title}</h1>
        {museum.subtitle ? <p className="hero-subtitle">{museum.subtitle}</p> : null}
        {museum.intro ? <p className="hero-intro">{museum.intro}</p> : null}
        <div className="hero-actions">
          {viewingSample ? (
            <button type="button" className="button button-primary" onClick={hasOwnMuseum ? onOpenOwn : onStartOwn}>
              {hasOwnMuseum ? 'Open my museum' : 'Start my own cabinet'}
              <ArrowRight size={17} aria-hidden="true" />
            </button>
          ) : (
            <button type="button" className="button button-primary" onClick={onAdd}>
              <ImagePlus size={17} aria-hidden="true" />
              Add an object
            </button>
          )}
          <button type="button" className="button button-quiet" onClick={onPrint}>
            <Printer size={16} aria-hidden="true" />
            Print catalogue
          </button>
        </div>
        {viewingSample && !hasOwnMuseum ? (
          <p className="fine-print">
            No account. No upload. Your cabinet will live only in this browser.
          </p>
        ) : null}
      </div>

      {collage.length > 0 ? (
        <div className="specimen-stack" aria-hidden="true">
          <div className="stack-caption">
            <span>Cabinet</span>
            <span>No. 001</span>
          </div>
          {collage.map((artifact, index) => (
            <figure key={artifact.id} className={`specimen specimen-${index + 1}`} style={{ ['--specimen-bg' as string]: artifact.palette[0] || '#e6dac8' }}>
              <img src={artifact.image} alt="" />
            </figure>
          ))}
          <div className="stack-mark" aria-hidden="true">
            <span>kept</span>
            <span>carefully</span>
          </div>
        </div>
      ) : (
        <div className="empty-frame" aria-hidden="true">
          <div className="empty-frame-inner">
            <span className="empty-frame-number">00</span>
            <span>objects</span>
          </div>
        </div>
      )}
    </section>
  );
}
