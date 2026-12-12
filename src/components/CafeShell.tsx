import { useState, type ReactNode } from 'react';
import { isConfigured } from '../lib/cloud';
import { MiloFigure } from './rig/Figures';
import { miloActs } from './rig/acts';
import { Icon } from './Icon';
import { ParentAuth } from './ParentAuth';

// What the two live games share: the header, the sign-in screen and the wait for
// the parent's dashboard.
// `narrator`: the narrator's line, which takes the place of the game's name while she
// speaks; `notice`: the audio notice, hung under the header's right end. Neither takes room
// of its own, so that nothing on the stage moves when they come and go.
export function CafeHeader({
  title,
  onBack,
  narrator,
  notice,
  children,
}: {
  title: string;
  onBack: () => void;
  narrator?: ReactNode;
  notice?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="game-header">
      <button className="round" aria-label="Retour au chapitre" onClick={onBack}>
        <Icon name="left" />
      </button>
      <div className={narrator ? 'prompt narrating' : 'prompt'}>
        <h1>{title}</h1>
        <div className="narrator-place" aria-live="polite">
          {narrator}
        </div>
      </div>
      {notice && <div className="audio-notice-place">{notice}</div>}
      {children}
    </header>
  );
}

export function CafeSignIn({ title, onBack }: { title: string; onBack: () => void }) {
  return (
    <main className="speaking-game live-cafe child-screen">
      <CafeHeader title={title} onBack={onBack} />
      {isConfigured() ? (
        <div className="cafe-sign-in">
          <ParentAuth forCafe />
        </div>
      ) : (
        <p className="speaking-invitation">La connexion au site des parents est indisponible.</p>
      )}
    </main>
  );
}

export function CafeWaiting({
  title,
  unavailable,
  onBack,
}: {
  title: string;
  unavailable: boolean;
  onBack: () => void;
}) {
  const [helpOpen, setHelpOpen] = useState(false);
  return (
    <main className="speaking-game live-cafe child-screen">
      <CafeHeader title={title} onBack={onBack} />
      <div className="cafe-waiting">
        <MiloFigure act={miloActs.wave} />
        <div className="cafe-waiting-message">
          <h2 role="status">En attendant que ton parent se connecte…</h2>
          <button
            className="round"
            aria-label="Aide pour les parents"
            aria-expanded={helpOpen}
            aria-controls="cafe-parent-help"
            onClick={() => setHelpOpen(!helpOpen)}
          >
            <Icon name="help" />
          </button>
        </div>
        {unavailable && <p>La connexion a été interrompue. Nouvel essai en cours…</p>}
        {helpOpen && (
          <div id="cafe-parent-help" lang="en" className="speech-paper cafe-parent-help">
            <p>
              On your computer, open the parent dashboard, sign in with the same account as this iPad, then
              select <strong>Live games</strong>. The game will start here when you connect.
            </p>
            <a
              href="https://thibaud-gh.github.io/monde-de-milo/#/parent"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Open the parent dashboard"
            >
              thibaud-gh.github.io/monde-de-milo/#/parent
            </a>
          </div>
        )}
      </div>
    </main>
  );
}
