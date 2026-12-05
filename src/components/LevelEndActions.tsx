import { Icon } from './Icon';

// The buttons at the end of a listening level: back to the chapter, and, when there is a
// next level, straight on to it, so that she need not go through the chapter.
export function LevelEndActions({ onHome, onNext }: { onHome: () => void; onNext?: () => void }) {
  return (
    <div className="garden-completion-actions">
      <button className={onNext ? 'secondary' : 'primary'} onClick={onHome}>
        <Icon name="book" /> Au chapitre
      </button>
      {onNext && (
        <button className="primary" onClick={onNext}>
          Étape suivante <Icon name="right" />
        </button>
      )}
    </div>
  );
}
