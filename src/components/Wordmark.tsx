import { LockKeyhole } from 'lucide-react';

export function Wordmark({ onClick }: { onClick?: () => void }) {
  const content = (
    <>
      <span className="mark" aria-hidden="true">
        <LockKeyhole size={19} strokeWidth={1.5} />
      </span>
      <span className="wordmark-text">The Keep</span>
    </>
  );
  if (!onClick) return <span className="wordmark">{content}</span>;
  return (
    <button type="button" className="wordmark wordmark-button" onClick={onClick} aria-label="The Keep — home">
      {content}
    </button>
  );
}
