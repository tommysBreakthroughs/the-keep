import { ArrowDown, ArrowUp, Pencil, Trash2 } from 'lucide-react';
import type { Artifact } from '../types';
import { objectDateLine, objectOrdinal, storyParagraphs } from '../lib/museum';

export function ArtifactView({
  artifact,
  index,
  isLast,
  editable,
  onEdit,
  onRemove,
  onMove
}: {
  artifact: Artifact;
  index: number;
  isLast: boolean;
  editable: boolean;
  onEdit: () => void;
  onRemove: () => void;
  onMove: (direction: -1 | 1) => void;
}) {
  const meta = objectDateLine(artifact.dateLabel, artifact.place);
  const paragraphs = storyParagraphs(artifact.story);
  return (
    <article className={`object-row ${index % 2 ? 'is-reverse' : ''}`} aria-labelledby={`object-title-${artifact.id}`}>
      <figure
        className="object-mat"
        style={{
          ['--mat-1' as string]: artifact.palette[0] || '#e7ddcc',
          ['--mat-2' as string]: artifact.palette[1] || '#c9bca7',
          ['--mat-3' as string]: artifact.palette[2] || '#9f9078'
        }}
      >
        <img src={artifact.image} alt={artifact.imageAlt || artifact.name} decoding="async" />
      </figure>
      <div className="object-label">
        <p className="eyebrow object-eyebrow">
          <span>Object {objectOrdinal(index)}</span>
          {artifact.example ? <span className="pill">Example story</span> : null}
        </p>
        <h2 id={`object-title-${artifact.id}`}>{artifact.name}</h2>
        {meta ? <p className="object-meta">{meta}</p> : null}
        <div className="object-story">
          {paragraphs.length ? (
            paragraphs.map((paragraph, pIndex) => (
              <p key={pIndex}>
                {paragraph.split('\n').map((line, lIndex) => (
                  <span key={lIndex}>
                    {line}
                    {lIndex < paragraph.split('\n').length - 1 ? <br /> : null}
                  </span>
                ))}
              </p>
            ))
          ) : (
            <p className="story-empty">This object is still waiting for its story.</p>
          )}
        </div>
        {artifact.audio?.dataUrl ? (
          <div className="voice-note">
            <span className="voice-label">Voice note</span>
            <audio controls preload="none" src={artifact.audio.dataUrl}>
              Your browser cannot play this voice note.
            </audio>
          </div>
        ) : null}
        {artifact.source ? (
          <p className="source-note">
            {[artifact.source.institution, artifact.source.title, artifact.source.credit].filter(Boolean).join(' · ')}
          </p>
        ) : null}
        {editable ? (
          <div className="object-actions" aria-label={`Actions for ${artifact.name}`}>
            <button type="button" className="text-button" onClick={onEdit}>
              <Pencil size={14} aria-hidden="true" />
              Edit
            </button>
            <button type="button" className="icon-button" onClick={() => onMove(-1)} disabled={index === 0} aria-label={`Move ${artifact.name} up`}>
              <ArrowUp size={15} aria-hidden="true" />
            </button>
            <button type="button" className="icon-button" onClick={() => onMove(1)} disabled={isLast} aria-label={`Move ${artifact.name} down`}>
              <ArrowDown size={15} aria-hidden="true" />
            </button>
            <button type="button" className="text-button text-button-danger" onClick={onRemove}>
              <Trash2 size={14} aria-hidden="true" />
              Remove
            </button>
          </div>
        ) : null}
      </div>
    </article>
  );
}
