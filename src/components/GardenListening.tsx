import { useEffect, useRef, useState } from 'react';
import {
  cheerClip,
  examples,
  knownMoves,
  makeMoveTurns,
  moveLevels,
  moveTitles,
  sayClip,
  sayText,
  type Mime,
  type Move,
} from '../content/garden';
import { narrationFor } from '../content/narration';
import type { ActivityId } from '../content/week1';
import { playAudio, stopAudio, useHeldAudio } from '../lib/audio';
import { activityKey, listeningResetId, moveCheckpoint } from '../lib/progression';
import { getStore, record } from '../lib/store';
import { useActivitySession } from '../lib/useActivitySession';
import { MoveFigure, moveLabel } from './GardenArt';
import { Icon } from './Icon';

// Garden chapter 1's listening game, answered by touch. Milo or the mouse says what they
// are doing (« Je saute ! ») and she finds the card where they do it. Every card shows the
// same one moving, so only the move gives the answer. Each level opens with its new moves
// as examples; level 3, played again and again, shows them once and keeps a button to
// see every move again.
const chapter = 3;

export function GardenListening({
  activity,
  onHome,
  onNext,
}: {
  activity: ActivityId;
  onHome: () => void;
  // Opens the next level, when there is one.
  onNext?: () => void;
}) {
  const contentId = activityKey(chapter, activity, 'understanding');
  const [{ saved, resetId, seen }] = useState(() => {
    const { events } = getStore();
    const resetId = listeningResetId(events, chapter);
    return {
      saved: moveCheckpoint(events, chapter, activity),
      resetId,
      seen: events.some(
        ({ payload }) =>
          payload.kind === 'engagement' &&
          payload.contentId === contentId &&
          payload.event === 'examples_complete' &&
          payload.resetId === resetId &&
          // Examples seen before the moves changed level do not count.
          payload.moves?.join() === moveLevels[activity].fresh.join(),
      ),
    };
  });
  const [turns] = useState(() => saved?.trials ?? makeMoveTurns(activity));
  useHeldAudio(
    [...turns.flatMap(t => [sayClip(t), cheerClip(t)]), 'encore'].map(id => narrationFor(id).audio),
  );
  const [index, setIndex] = useState(saved?.completedTurns ?? 0);
  // Levels 1 and 2 show their examples whenever they start; level 3 only the first time.
  const [showing, setShowing] = useState<'intro' | 'review' | undefined>(
    saved || (activity === 'mission' && seen) ? undefined : 'intro',
  );
  const [player] = useState(() => new Audio());
  const [ready, setReady] = useState(false);
  const [picked, setPicked] = useState<{ move: Move; correct: boolean }>();
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const assisted = useRef(false);
  const blocked = useRef(false);
  const complete = index >= turns.length;
  const turn = turns[Math.min(index, turns.length - 1)];
  const sessionId = useActivitySession(contentId);

  function playPrompt() {
    setReady(false);
    const { audio, text } = narrationFor(sayClip(turn));
    const failed = () => {
      assisted.current = true;
      setReady(true);
    };
    playAudio(audio, text, undefined, failed, () => setReady(true), player);
  }

  useEffect(() => {
    if (showing || complete) return;
    blocked.current = false;
    assisted.current = getStore().events.some(
      ({ payload }) =>
        payload.kind === 'engagement' &&
        payload.contentId === contentId &&
        payload.trialId === turn.id &&
        payload.event === 'listening_response',
    );
    setPicked(undefined);
    playPrompt();
    return () => {
      stopAudio();
      clearTimeout(timer.current);
    };
    // The round owns its prompt and cancels audio and feedback timers on exit; coming
    // back from the examples plays it again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, showing]);

  function choose(move: Move) {
    if (blocked.current || !ready || complete) return;
    blocked.current = true;
    const correct = move === turn.move;
    setPicked({ move, correct });
    record({
      kind: 'engagement',
      contentId,
      sessionId,
      event: 'listening_response',
      trialId: turn.id,
      moveResponse: {
        phrase: sayText(turn),
        target: { who: turn.who, move: turn.move },
        answer: { who: turn.who, move },
        correct,
        assisted: assisted.current,
      },
    });
    if (correct) {
      const completedTurns = index + 1;
      const event = completedTurns === turns.length ? 'activity_complete' : 'activity_checkpoint';
      if (event === 'activity_complete' || activity !== 'mission')
        record({
          kind: 'engagement',
          contentId,
          sessionId,
          event,
          moveTurns: turns,
          completedTurns,
          resetId,
        });
    }
    // Found: « Oui ! Je saute ! ». Not this one: « On essaie encore ! », then the line again.
    const voice = narrationFor(correct ? cheerClip(turn) : 'encore');
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      clearTimeout(timer.current);
      timer.current = setTimeout(
        () => {
          if (correct) {
            setIndex(i => i + 1);
            return;
          }
          assisted.current = true;
          setPicked(undefined);
          blocked.current = false;
          playPrompt();
        },
        correct ? 1000 : 500,
      );
    };
    timer.current = setTimeout(finish, 5000);
    playAudio(voice.audio, voice.text, finish, finish, undefined, player);
  }

  if (showing) {
    const review = showing === 'review';
    return (
      <MoveExamples
        title={review ? 'Tous les gestes' : moveTitles[activity]}
        items={examples(review ? knownMoves(activity) : moveLevels[activity].fresh)}
        doneLabel={review ? 'On reprend !' : 'On joue !'}
        // Leaving the review goes back to the game, not to the chapter.
        onBack={review ? () => setShowing(undefined) : onHome}
        onDone={() => {
          if (!review)
            record({
              kind: 'engagement',
              contentId,
              sessionId,
              event: 'examples_complete',
              resetId,
              moves: moveLevels[activity].fresh,
            });
          setShowing(undefined);
        }}
      />
    );
  }

  if (complete)
    return (
      <main className="completion child-screen">
        <MoveFigure who="milo" move="dance" className="garden-completion-figure" />
        <h1>Bravo, tu fais bouger Milo !</h1>
        <p>
          {activity === 'mission'
            ? 'Tu peux refaire la grande danse quand tu veux.'
            : 'Une étoile de plus ! On continue ?'}
        </p>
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
      </main>
    );

  let status = turn.who === 'milo' ? 'Écoute Milo !' : 'Écoute la souris !';
  if (picked) status = picked.correct ? 'Bravo !' : 'On essaie encore !';

  return (
    <main className="garden-game child-screen">
      <header className="game-header">
        <button className="round" aria-label="Retour au chapitre" onClick={onHome}>
          <Icon name="left" />
        </button>
        <div className="prompt">
          <span className="game-name">
            {moveTitles[activity]} · {index + 1} / {turns.length}
          </span>
          <h1 aria-live="polite">{status}</h1>
        </div>
        {activity === 'mission' ? (
          <button
            className="secondary garden-review"
            disabled={!!picked}
            onClick={() => setShowing('review')}
          >
            <Icon name="book" /> Exemples
          </button>
        ) : (
          <span className="round garden-header-spacer" aria-hidden="true" />
        )}
      </header>
      {/* What they say, in writing; touching it makes them say it again. */}
      <button
        className="garden-says"
        aria-label={`Réécouter : ${sayText(turn)}`}
        disabled={!!picked}
        onClick={playPrompt}
      >
        <span className="garden-says-sound">
          <Icon name="sound" />
        </span>
        <span lang="fr">{sayText(turn)}</span>
      </button>
      <div
        className={`garden-choices garden-choices-${turn.choices.length}`}
        role="group"
        aria-label="Les images"
      >
        {turn.choices.map(move => {
          const chosen = picked?.move === move;
          return (
            <button
              key={move}
              disabled={!ready || !!picked}
              aria-label={moveLabel(turn.who, move)}
              data-result={chosen ? (picked.correct ? 'correct' : 'wrong') : undefined}
              onClick={() => choose(move)}
            >
              <MoveFigure who={turn.who} move={move} close />
            </button>
          );
        })}
      </div>
    </main>
  );
}

// The new moves one by one: Milo or the mouse does it and says it. She can hear it again,
// then goes on to the next one.
function MoveExamples({
  title,
  items,
  doneLabel,
  onDone,
  onBack,
}: {
  title: string;
  items: Mime[];
  doneLabel: string;
  onDone: () => void;
  onBack: () => void;
}) {
  const [index, setIndex] = useState(0);
  const [heard, setHeard] = useState(false);
  const [player] = useState(() => new Audio());
  const item = items[index];
  useHeldAudio(items.map(each => narrationFor(sayClip(each)).audio));
  const last = index === items.length - 1;

  function play() {
    const { audio, text } = narrationFor(sayClip(item));
    const done = () => setHeard(true);
    playAudio(audio, text, done, done, undefined, player);
  }

  useEffect(() => {
    setHeard(false);
    // Leave a moment to see the move before it is named.
    const wait = setTimeout(play, 500);
    return () => {
      clearTimeout(wait);
      stopAudio();
    };
    // Each example plays its own line once it appears.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  return (
    <main className="garden-game garden-examples child-screen">
      <header className="game-header">
        <button className="round" aria-label="Retour" onClick={onBack}>
          <Icon name="left" />
        </button>
        <div className="prompt">
          <span className="game-name">
            {title} · {index + 1} / {items.length}
          </span>
          <h1>Regarde et écoute !</h1>
        </div>
        <span className="round garden-header-spacer" aria-hidden="true" />
      </header>
      <div className="garden-example">
        <MoveFigure
          key={`${item.who}-${item.move}`}
          who={item.who}
          move={item.move}
          className="garden-star"
          label={moveLabel(item.who, item.move)}
          close
        />
        <p className="garden-example-says" lang="fr">
          {sayText(item)}
        </p>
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
