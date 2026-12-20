import { useEffect, useRef } from 'react';
import { ShieldCheck, X } from 'lucide-react';

export function AboutDialog({ onClose }: { onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => {
      if (dialog?.open) dialog.close();
    };
  }, []);
  return (
    <dialog
      ref={dialogRef}
      className="dialog object-dialog about-dialog"
      aria-labelledby="about-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) onClose();
      }}
    >
      <div className="dialog-card about-card">
        <header className="dialog-header">
          <div>
            <p className="eyebrow">About</p>
            <h2 id="about-title">{'A museum that fits in a pocket.'}</h2>
          </div>
          <button type="button" className="round-button" onClick={onClose} aria-label="Close about dialog">
            <X size={20} aria-hidden="true" />
          </button>
        </header>
        <div className="about-body">
          <p className="about-lede">
            The Keep is a small, local-first museum for the things you would rescue from a flood: a cup, a key, a
            photograph, a receipt. It asks for a name, a picture, and the memory that makes it yours.
          </p>
          <div className="about-grid">
            <div>
              <p className="eyebrow">What stays here</p>
              <p>
                Photographs, voice notes, and stories are stored in this browser. There is no account and no analytics.
                Closing the tab does not delete anything; clearing site data does. A download or a sealed copy is your
                way back.
              </p>
            </div>
            <div>
              <p className="eyebrow">A sealed copy</p>
              <p>
                Only when you press &ldquo;Seal the box&rdquo;, a copy is encrypted here and the locked box goes to a private
                Amazon S3 bucket. The key stays in your link, after the # sign, which browsers never send to a server. AWS
                can see a random number, the size, and the dates. It deletes the box on its own.
              </p>
            </div>
            <div>
              <p className="eyebrow">The Keeper&rsquo;s Eye</p>
              <p>
                Image labels are suggestions from a 15 MB MobileNet model running on this device. They never leave the
                page and are not a judgment about what your object means. You can ignore them entirely.
              </p>
            </div>
            <div>
              <p className="eyebrow">The sample cabinet</p>
              <p>
                The sample uses open-access object photographs and metadata from the Art Institute of Chicago (CC0).
                Its first-person memories are written examples, not historical claims about the objects.
              </p>
            </div>
            <div>
              <p className="eyebrow">The build</p>
              <p>
                Built with React, Vite, AWS Amplify Gen 3 and Amazon S3, using the AWS Amplify skill in the AWS Agent
                Toolkit. The category is <strong>#personal-expression</strong>. AI coding assistance and on-device image
                labels are disclosed in the repository.
              </p>
            </div>
          </div>
          <p className="about-privacy">
            <ShieldCheck size={17} aria-hidden="true" />
            <span>
              <strong>Nothing readable leaves this browser.</strong> The app calls no model API, no analytics service, and no
              other website; the page&rsquo;s own security policy blocks them. Your photographs are looked at on this device,
              and a sealed copy is locked before it goes anywhere.
            </span>
          </p>
          <p className="about-small">
            Made for the AWS Amplify Your Ideas Competition · #AWSAmplifyCompetition. Open source under the MIT License.
          </p>
        </div>
      </div>
    </dialog>
  );
}
