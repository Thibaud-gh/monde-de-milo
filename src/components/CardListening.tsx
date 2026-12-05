import { useEffect, useRef, useState, type ComponentType, type ReactNode } from 'react';
import { takeTurns, type CardTurn } from '../content/cardTurns';
import { chapters } from '../content/chapters';
import type { Mover } from '../content/garden';
import { narrationFor } from '../content/narration';
import type { ActivityId } from '../content/week1';
import { playAudio, stopAudio, useHeldAudio } from '../lib/audio';
import type { Engagement, LearningEvent } from '../lib/model';
import { activityKey, listeningResetId } from '../lib/progression';
import { getStore, record } from '../lib/store';
import { useActivitySession } from '../lib/useActivitySession';
import { Icon } from './Icon';

// The garden's listening games, answered by touch. Milo or the mouse says a line and she
// finds the card that shows it. Every card shows the one who speaks, so only what is said
// gives the answer. Each level opens with its new things as examples; level 3, played
// again and again, shows them once and keeps a button to see everything again.
//
// A chapter describes its own game with a `CardGame`: its levels, its clips, its
// pictures, and the fields its turns and answers are stored under.
export type CardFigure<Item> = ComponentType<{
  who: Mover;
  item: Item;
  className?: string;
  label?: string;
  // Frame the mouse closer, so she is as big as Milo on a card of her own.
  close?: boolean;
}>;
export type CardGame<Item extends string> = {
  // The chapter's id in content/chapters.ts.
  chapterId: string;
  titles: Record<ActivityId, string>;
  // The heading of the page that goes through everything again.
  reviewTitle: string;
  fresh: (activity: ActivityId) => Item[];
  known: (activity: ActivityId) => Item[];
  makeTurns: (activity: ActivityId) => CardTurn<Item>[];
  savedTurns: (
    events: LearningEvent[],
    chapter: number,
    activity: ActivityId,
  ) => { trials: CardTurn<Item>[]; completedTurns: number } | undefined;
  // The clips: the line she answers, the line that names an example, and the cheer.
  ask: (who: Mover, item: Item) => string;
  show: (who: Mover, item: Item) => string;
  cheer: (who: Mover, item: Item) => string;
  Figure: CardFigure<Item>;
  label: (who: Mover, item: Item) => string;
  // What the journal keeps, under this chapter's own fields.
  stored: {
    turns: (turns: CardTurn<Item>[]) => Partial<Engagement>;
    answer: (answer: {
      phrase: string;
      who: Mover;
      target: Item;
      chosen: Item;
      correct: boolean;
      assisted: boolean;
    }) => Partial<Engagement>;
    examples: (fresh: Item[]) => Partial<Engagement>;
    examplesSeen: (payload: Engagement) => Item[] | undefined;
  };
  bravo: { figure: ReactNode; title: string; replay: string };
};

export function CardListening<Item extends string>({
  game,
  activity,
  onHome,
  onNext,
}: {
  game: CardGame<Item>;
  activity: ActivityId;
  onHome: () => void;
  // Opens the next level, when there is one.
  onNext?: () => void;
}) {
  const chapter = chapters.findIndex(each => each.id === game.chapterId);
  const contentId = activityKey(chapter, activity, 'understanding');
  const fresh = game.fresh(activity);
  const [{ saved, resetId, seen }] = useState(() => {
    const { events } = getStore();
    const resetId = listeningResetId(events, chapter);
    return {
      saved: game.savedTurns(events, chapter, activity),
      resetId,
      seen: events.some(
        ({ payload }) =>
          payload.kind === 'engagement' &&
          payload.contentId === contentId &&
          payload.event === 'examples_complete' &&
          payload.resetId === resetId &&
          // Examples seen before the level's contents changed do not count.
          game.stored.examplesSeen(payload)?.join() === fresh.join(),
      ),
    };
  });
  const [turns] = useState(() => saved?.trials ?? game.makeTurns(activity));
  const askOf = (turn: CardTurn<Item>) => narrationFor(game.ask(turn.who, turn.target));
  useHeldAudio(
    [...turns.flatMap(t => [game.ask(t.who, t.target), game.cheer(t.who, t.target)]), 'encore'].map(
      id => narrationFor(id).audio,
    ),
  );
  const [index, setIndex] = useState(saved?.completedTurns ?? 0);
  // Levels 1 and 2 show their examples whenever they start; level 3 only the first time.
  const [showing, setShowing] = useState<'intro' | 'review' | undefined>(
    saved || !fresh.length || (activity === 'mission' && seen) ? undefined : 'intro',
  );
  const [player] = useState(() => new Audio());
  const [ready, setReady] = useState(false);
  const [picked, setPicked] = useState<{ item: Item; correct: boolean }>();
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const assisted = useRef(false);
  const blocked = useRef(false);
  const complete = index >= turns.length;
  const turn = turns[Math.min(index, turns.length - 1)];
  const sessionId = useActivitySession(contentId);

  function playPrompt() {
    setReady(false);
    const { audio, text } = askOf(turn);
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

  function choose(item: Item) {
    if (blocked.current || !ready || complete) return;
    blocked.current = true;
    const correct = item === turn.target;
    setPicked({ item, correct });
    record({
      kind: 'engagement',
      contentId,
      sessionId,
      event: 'listening_response',
      trialId: turn.id,
      ...game.stored.answer({
        phrase: askOf(turn).text,
        who: turn.who,
        target: turn.target,
        chosen: item,
        correct,
        assisted: assisted.current,
      }),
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
          ...game.stored.turns(turns),
          completedTurns,
          resetId,
        });
    }
    // Found: the cheer. Not this one: « On essaie encore ! », then the line again.
    const voice = narrationFor(correct ? game.cheer(turn.who, turn.target) : 'encore');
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
      <CardExamples
        game={game}
        title={review ? game.reviewTitle : game.titles[activity]}
        items={takeTurns(review ? game.known(activity) : fresh)}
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
              ...game.stored.examples(fresh),
            });
          setShowing(undefined);
        }}
      />
    );
  }

  if (complete)
    return (
      <main className="completion child-screen">
        {game.bravo.figure}
        <h1>{game.bravo.title}</h1>
        <p>{activity === 'mission' ? game.bravo.replay : 'Une étoile de plus ! On continue ?'}</p>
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
  const line = askOf(turn).text;

  return (
    <main className="garden-game child-screen">
      <header className="game-header">
        <button className="round" aria-label="Retour au chapitre" onClick={onHome}>
          <Icon name="left" />
        </button>
        <div className="prompt">
          <span className="game-name">
            {game.titles[activity]} · {index + 1} / {turns.length}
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
        aria-label={`Réécouter : ${line}`}
        disabled={!!picked}
        onClick={playPrompt}
      >
        <span className="garden-says-sound">
          <Icon name="sound" />
        </span>
        <span lang="fr">{line}</span>
      </button>
      <div
        className={`garden-choices garden-choices-${turn.choices.length}`}
        role="group"
        aria-label="Les images"
      >
        {turn.choices.map(item => {
          const chosen = picked?.item === item;
          return (
            <button
              key={item}
              disabled={!ready || !!picked}
              aria-label={game.label(turn.who, item)}
              data-result={chosen ? (picked.correct ? 'correct' : 'wrong') : undefined}
              onClick={() => choose(item)}
            >
              <game.Figure who={turn.who} item={item} close />
            </button>
          );
        })}
      </div>
    </main>
  );
}

// The new things one by one: Milo or the mouse shows it and says it. She can hear it
// again, then goes on to the next one.
function CardExamples<Item extends string>({
  game,
  title,
  items,
  doneLabel,
  onDone,
  onBack,
}: {
  game: CardGame<Item>;
  title: string;
  items: { who: Mover; item: Item }[];
  doneLabel: string;
  onDone: () => void;
  onBack: () => void;
}) {
  const [index, setIndex] = useState(0);
  const [heard, setHeard] = useState(false);
  const [player] = useState(() => new Audio());
  const { who, item } = items[index];
  const lineOf = (each: { who: Mover; item: Item }) => narrationFor(game.show(each.who, each.item));
  useHeldAudio(items.map(each => lineOf(each).audio));
  const last = index === items.length - 1;

  function play() {
    const { audio, text } = lineOf(items[index]);
    const done = () => setHeard(true);
    playAudio(audio, text, done, done, undefined, player);
  }

  useEffect(() => {
    setHeard(false);
    // Leave a moment to look at the picture before it is named.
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
        <game.Figure
          key={`${who}-${item}`}
          who={who}
          item={item}
          className="garden-star"
          label={game.label(who, item)}
          close
        />
        <p className="garden-example-says" lang="fr">
          {lineOf(items[index]).text}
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
