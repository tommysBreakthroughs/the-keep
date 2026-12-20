/** The arch from the wordmark, closed and sealed, or standing open. */
export function BoxMark({ open = false, caption }: { open?: boolean; caption?: string }) {
  return (
    <div className={`box-mark ${open ? 'is-open' : ''}`} aria-hidden="true">
      <span className="box-mark-door box-mark-left" />
      <span className="box-mark-door box-mark-right" />
      <span className="box-mark-seal">
        <i />
      </span>
      {caption ? <span className="box-mark-caption">{caption}</span> : null}
    </div>
  );
}
