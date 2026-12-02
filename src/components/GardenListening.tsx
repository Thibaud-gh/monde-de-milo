import { useEffect, useRef, useState } from 'react';
import {
  cheerClip,
  chosenRight,
  makeMoveTurns,
  moveTitles,
  promptClip,
  promptText,
  type Mime,
} from '../content/garden';
import { narrationFor } from '../content/narration';
import type { ActivityId } from '../content/week1';
import { playAudio, stopAudio } from '../lib/audio';
import { activityKey, listeningResetId, moveCheckpoint } from '../lib/progression';
import { getStore, record } from '../lib/store';
import { useActivitySession } from '../lib/useActivitySession';
import { Milo } from './Art';
import { MoveFigure, moveLabel } from './GardenArt';
import { Icon } from './Icon';
import { Mouse } from './MouseStory';

// Garden chapter 1's listening game, answered by touch. Stage 1: the narrator gives an
// order and she picks the move for Milo. Stage 2: the narrator says who is doing what,
// and she finds the picture among Milo and the mouse doing two moves. Stage 3 mixes both.
const chapter = 3;

export function GardenListening({ activity, onHome }: { activity: ActivityId; onHome: () => void }) {
  const [{ saved, resetId }] = useState(() => {
    const { events } = getStore();
    return { saved: moveCheckpoint(events, chapter, activity), resetId: listeningResetId(events, chapter) };
  });
  const [turns] = useState(() => saved?.trials ?? makeMoveTurns(activity));
  const [index, setIndex] = useState(saved?.completedTurns ?? 0);
  const [player] = useState(() => new Audio());
  const [ready, setReady] = useState(false);
  const [audioError, setAudioError] = useState(false);
  const [picked, setPicked] = useState<{ choice: Mime; correct: boolean }>();
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const assisted = useRef(false);
  const blocked = useRef(false);
  const contentId = activityKey(chapter, activity, 'understanding');
  const complete = index >= turns.length;
  const turn = turns[Math.min(index, turns.length - 1)];
  const sessionId = useActivitySession(contentId);

  function playPrompt() {
    setAudioError(false);
    setReady(false);
    const { audio, text } = narrationFor(promptClip(turn));
    const failed = () => {
      assisted.current = true;
      setAudioError(true);
      setReady(true);
    };
    playAudio(audio, text, undefined, failed, () => setReady(true), player);
  }

  useEffect(() => {
    blocked.current = false;
    assisted.current = getStore().events.some(
      ({ payload }) =>
        payload.kind === 'engagement' &&
        payload.contentId === contentId &&
        payload.trialId === turn.id &&
        payload.event === 'listening_response',
    );
    setPicked(undefined);
    if (!complete) playPrompt();
    return () => {
      stopAudio();
      clearTimeout(timer.current);
    };
    // The round owns its prompt and cancels audio and feedback timers on exit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  function choose(choice: Mime) {
    if (blocked.current || !ready || complete) return;
    blocked.current = true;
    const correct = chosenRight(turn, choice);
    setPicked({ choice, correct });
    record({
      kind: 'engagement',
      contentId,
      sessionId,
      event: 'listening_response',
      trialId: turn.id,
      moveResponse: {
        phrase: promptText(turn),
        target: { who: turn.who, move: turn.move },
        answer: choice,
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
    // The one who moved says what they are doing; a wrong picture gets « On essaie encore ! ».
    const voice = narrationFor(correct ? cheerClip(choice.who, choice.move) : 'encore');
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
        correct ? 1200 : 500,
      );
    };
    timer.current = setTimeout(finish, 5000);
    playAudio(voice.audio, voice.text, finish, finish, undefined, player);
  }

  if (complete)
    return (
      <main className="completion child-screen">
        <MoveFigure who="milo" move="dance" className="garden-completion-figure" />
        <h1>Bravo, tu fais bouger Milo !</h1>
        <p>
          {activity === 'mission'
            ? 'Tu peux refaire la grande danse quand tu veux.'
            : 'Une étoile de plus ! Retrouve la suite au chapitre.'}
        </p>
        <button className="primary" onClick={onHome}>
          <Icon name="book" /> Au chapitre
        </button>
      </main>
    );

  const showing = picked?.correct ? picked.choice : undefined;
  let status = turn.kind === 'command' ? 'Écoute, puis fais bouger Milo.' : 'Écoute : qui fait quoi ?';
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
        <button className="round yellow" aria-label="Réécouter" disabled={!!picked} onClick={playPrompt}>
          <Icon name="sound" />
        </button>
      </header>
      {audioError && (
        <p className="service-audio-caption" role="status">
          {promptText(turn)}
        </p>
      )}
      <div className="garden-stage">
        {showing ? (
          <MoveFigure
            key={`${showing.who}-${showing.move}`}
            who={showing.who}
            move={showing.move}
            className="garden-star"
            label={moveLabel(showing.who, showing.move)}
          />
        ) : (
          <div className="garden-waiting" aria-hidden="true">
            <Milo waving happy className="garden-waiting-milo" />
            {turn.kind === 'describe' && (
              <svg className="garden-waiting-mouse" viewBox="-6 -6 152 162">
                <Mouse arms="hello" eyes="open" />
              </svg>
            )}
          </div>
        )}
      </div>
      <div
        className={`garden-choices garden-choices-${turn.choices.length}`}
        role="group"
        aria-label="Les images"
      >
        {turn.choices.map(choice => {
          const chosen = picked?.choice.who === choice.who && picked.choice.move === choice.move;
          return (
            <button
              key={`${choice.who}-${choice.move}`}
              disabled={!ready || !!picked}
              aria-label={moveLabel(choice.who, choice.move)}
              data-result={chosen ? (picked.correct ? 'correct' : 'wrong') : undefined}
              onClick={() => choose(choice)}
            >
              <MoveFigure who={choice.who} move={choice.move} still={!chosen} />
            </button>
          );
        })}
      </div>
    </main>
  );
}
