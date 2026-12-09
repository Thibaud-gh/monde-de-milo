import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react';
import { narrationFor } from '../content/narration';
import { playAudio, stopAudio, useHeldAudio } from '../lib/audio';
import { Icon } from './Icon';

// A level's new things, one card at a time, before she plays it: the picture appears,
// the line is said, she can hear it again, then goes on to the next card. The garden's
// and the café's listening games both open their levels with it.
// `reply`, when there is one, is said after `clip` (an order, then the one told saying what
// they do).
export type ExampleCard = { key: string; clip: string; reply?: string; picture: ReactNode };

export function ExampleCards({
  title,
  cards,
  doneLabel,
  onDone,
  onBack,
  className = 'garden-game garden-examples',
}: {
  title: string;
  cards: ExampleCard[];
  doneLabel: string;
  onDone: () => void;
  onBack: () => void;
  className?: string;
}) {
  const [index, setIndex] = useState(0);
  const [heard, setHeard] = useState(false);
  const [player] = useState(() => new Audio());
  const card = cards[index];
  useHeldAudio(
    cards.flatMap(each => [each.clip, ...(each.reply ? [each.reply] : [])]).map(id => narrationFor(id).audio),
  );
  const last = index === cards.length - 1;

  const pause = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  function play() {
    const { clip, reply } = cards[index];
    const { audio, text } = narrationFor(clip);
    const done = () => setHeard(true);
    let answered = false;
    const answer = () => {
      if (answered) return;
      answered = true;
      clearTimeout(pause.current);
      pause.current = setTimeout(() => {
        const said = narrationFor(reply!);
        playAudio(said.audio, said.text, done, done, undefined, player);
      }, 400);
    };
    if (reply) playAudio(audio, text, answer, answer, undefined, player);
    else playAudio(audio, text, done, done, undefined, player);
  }

  useEffect(() => {
    setHeard(false);
    // Leave a moment to look at the picture before it is named.
    const wait = setTimeout(play, 500);
    return () => {
      clearTimeout(wait);
      clearTimeout(pause.current);
      stopAudio();
    };
    // Each card plays its own line once it appears.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  return (
    <main className={`${className} child-screen`}>
      <header className="game-header">
        <button className="round" aria-label="Retour" onClick={onBack}>
          <Icon name="left" />
        </button>
        <div className="prompt">
          <span className="game-name">
            {title} · {index + 1} / {cards.length}
          </span>
          <h1>Regarde et écoute !</h1>
        </div>
        <span className="round garden-header-spacer" aria-hidden="true" />
      </header>
      <div className="garden-example">
        {/* A new card starts its picture again from the beginning. */}
        <Fragment key={card.key}>{card.picture}</Fragment>
        <p className="garden-example-says" lang="fr">
          {narrationFor(card.clip).text}
        </p>
        {card.reply && (
          <p className="garden-example-says garden-example-reply" lang="fr">
            {narrationFor(card.reply).text}
          </p>
        )}
      </div>
      <div className="garden-example-actions">
        <button className="secondary" onClick={play}>
          <Icon name="sound" /> Encore
        </button>
        <button
          className="primary"
          disabled={!heard}
          onClick={() => (last ? onDone() : setIndex(i => i + 1))}
        >
          {last ? doneLabel : 'Suivant'} <Icon name="right" />
        </button>
      </div>
    </main>
  );
}
