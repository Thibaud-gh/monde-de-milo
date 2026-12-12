import { useEffect, useRef, useState } from 'react';
import {
  assessService,
  isDrink,
  makeServiceTurns,
  serviceRequestClip,
  serviceRequestText,
  serviceScenes,
  serviceTitles,
  type ServiceAnswer,
  type ServiceTurn,
} from '../content/session3';
import { foods, type ActivityId, type Food } from '../content/week1';
import { narrationFor } from '../content/narration';
import { playAudio, stopAudio, useHeldAudio } from '../lib/audio';
import type { PerformedAction } from '../lib/model';
import { activityKey, listeningResetId, serviceCheckpoint } from '../lib/progression';
import { useActivitySession } from '../lib/useActivitySession';
import { useFoodDrag } from '../lib/useFoodDrag';
import { getStore, record } from '../lib/store';
import { FoodArt } from './Art';
import { MiloFigure } from './rig/Figures';
import { miloActs } from './rig/acts';
import { Icon } from './Icon';
import { LevelEndActions } from './LevelEndActions';
import type { ReviewProps } from './CafeExamples';
import { ServiceArt } from './ServiceArt';

export function ServiceListening({
  activity,
  onHome,
  onNext,
  onReview,
  reviewed = 0,
}: { activity: ActivityId; onHome: () => void; onNext?: () => void } & Partial<ReviewProps>) {
  const [{ saved, resetId }] = useState(() => {
    const { events } = getStore();
    return { saved: serviceCheckpoint(events, activity), resetId: listeningResetId(events, 2) };
  });
  const [turns] = useState(() => saved?.trials ?? makeServiceTurns(activity));
  useHeldAudio([
    ...turns.flatMap(t => [
      `s3-${t.scene}`,
      ...(t.kind === 'combined' ? [serviceRequestClip(t.request)] : []),
    ]),
    ...['encore', 'bravo', 's3-drinking', 's3-eating'],
  ]);
  const [index, setIndex] = useState(saved?.completedTurns ?? 0);
  const [player] = useState(() => new Audio());
  const [ready, setReady] = useState(false);
  const [audioError, setAudioError] = useState(false);
  const [answer, setAnswer] = useState<ServiceAnswer>({});
  const [feedback, setFeedback] = useState<ReturnType<typeof assessService>>();
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const response = useRef<ServiceAnswer>({});
  const blocked = useRef(false);
  const assisted = useRef(false);
  const miloTarget = useRef<HTMLDivElement>(null);
  const contentId = activityKey(2, activity, 'understanding');
  const complete = index >= turns.length;
  const turn = turns[Math.min(index, turns.length - 1)];
  const caption =
    serviceScenes[turn.scene].text + (turn.kind === 'combined' ? ' ' + serviceRequestText(turn.request) : '');

  function playPrompt() {
    setAudioError(false);
    setReady(false);
    const failed = () => {
      assisted.current = true;
      setAudioError(true);
      setReady(true);
    };
    const first = narrationFor(`s3-${turn.scene}`);
    const request = turn.kind === 'combined' ? narrationFor(serviceRequestClip(turn.request)) : null;
    playAudio(
      first.audio,
      first.text,
      () => {
        if (request) playAudio(request.audio, request.text, undefined, failed, () => setReady(true), player);
      },
      failed,
      request ? undefined : () => setReady(true),
      player,
    );
  }

  const sessionId = useActivitySession(contentId);

  useEffect(() => {
    response.current = {};
    blocked.current = false;
    assisted.current = getStore().events.some(
      ({ payload }) =>
        payload.kind === 'engagement' &&
        payload.contentId === contentId &&
        payload.trialId === turn.id &&
        payload.event === 'listening_response',
    );
    setAnswer({});
    setFeedback(undefined);
    if (!complete) playPrompt();
    return () => {
      stopAudio();
      clearTimeout(timer.current);
      cancel();
    };
    // The round owns its prompt and cancels audio and feedback timers on exit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);

  // Back from level 3's examples: the same line again.
  useEffect(() => {
    if (reviewed && !complete) playPrompt();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reviewed]);
  function choose(choice: ServiceAnswer) {
    if (blocked.current || !ready || complete) return;
    const next = { ...response.current, ...choice };
    response.current = next;
    setAnswer(next);
    const result = assessService(turn, next);
    if (!result) return;
    reset();
    blocked.current = true;
    setReady(false);
    setFeedback(result);
    record({
      kind: 'engagement',
      contentId,
      sessionId,
      event: 'listening_response',
      trialId: turn.id,
      listening: {
        phrase: caption,
        targetScene: turn.scene,
        answer: next,
        assisted: assisted.current,
        ...result,
      },
    });
    if (result.correct) {
      const completedTurns = index + 1;
      const event = completedTurns === turns.length ? 'activity_complete' : 'activity_checkpoint';
      if (event === 'activity_complete' || activity !== 'mission') {
        record({
          kind: 'engagement',
          contentId,
          sessionId,
          event,
          serviceTurns: turns,
          completedTurns,
          resetId,
        });
      }
    }
    let clip = 'encore';
    if (result.correct) {
      clip = 'bravo';
      if (turn.kind === 'need' && next.food) clip = isDrink(next.food) ? 's3-drinking' : 's3-eating';
    }
    const voice = narrationFor(clip);
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        if (result.correct) {
          setIndex(i => i + 1);
          return;
        }
        assisted.current = true;
        response.current = {};
        setAnswer({});
        setFeedback(undefined);
        blocked.current = false;
        playPrompt();
      }, 650);
    };
    timer.current = setTimeout(finish, 4800);
    playAudio(voice.audio, voice.text, finish, finish, undefined, player);
  }

  function foodAction(food: Food, action: PerformedAction) {
    if (action === 'incomplete' || (turn.kind === 'need' && action !== 'give')) return;
    choose({ food, action });
  }

  function inMilo(x: number, y: number) {
    const rect = miloTarget.current?.getBoundingClientRect();
    if (!rect) return false;
    const bottomPadding = turn.kind === 'combined' ? 4 : 16;
    return (
      x >= rect.left - 16 && x <= rect.right + 16 && y >= rect.top - 16 && y <= rect.bottom + bottomPadding
    );
  }
  const {
    drag,
    over: overMilo,
    begin,
    move,
    end,
    cancel,
    reset,
  } = useFoodDrag({
    canStart: () => ready && !blocked.current,
    inTarget: inMilo,
    onRelease: foodAction,
  });

  if (complete)
    return (
      <main className="completion child-screen">
        <MiloFigure act={miloActs.cheer} />
        <h1>Bravo, le service est fini !</h1>
        <p>
          {activity === 'mission'
            ? 'Tu peux refaire le dernier service quand tu veux.'
            : 'Une étoile de plus ! On continue ?'}
        </p>
        <LevelEndActions onHome={onHome} onNext={onNext} />
      </main>
    );
  const actionScene =
    feedback?.correct && turn.kind === 'need' && answer.food
      ? isDrink(answer.food)
        ? 'drinking'
        : 'eating'
      : undefined;
  let status = 'Écoute Milo.';
  if (actionScene) status = serviceScenes[actionScene].text;
  else if (feedback) status = feedback.correct ? 'Bravo !' : 'On essaie encore !';
  const instructions =
    turn.kind === 'need'
      ? 'Glisse vers Milo de quoi manger ou boire.'
      : turn.kind === 'scene'
        ? 'Écoute Milo et choisis la bonne image.'
        : 'Choisis une image dans la bulle. Touche un aliment pour le montrer, ou glisse-le vers Milo pour le donner.';

  const counter = turn.kind !== 'scene' && (
    <div className="service-counter" role="group" aria-label="Les aliments">
      {turn.foods.map(food => (
        <button
          key={food}
          className={drag?.food === food ? 'service-dragging' : undefined}
          disabled={!ready || !!feedback}
          aria-label={foods[food].label}
          aria-pressed={answer.food === food}
          data-result={
            feedback && answer.food === food
              ? feedback.foodCorrect && feedback.actionCorrect !== false
                ? 'correct'
                : 'wrong'
              : undefined
          }
          onPointerDown={e => begin(e, food)}
          onPointerMove={move}
          onPointerUp={e => end(e)}
          onPointerCancel={e => end(e, true)}
          onLostPointerCapture={e => end(e, true)}
          onKeyDown={e => {
            if (e.key === 'Enter' || e.key === ' ' || e.key.toLowerCase() === 'g') {
              e.preventDefault();
              foodAction(food, turn.kind === 'need' || e.key.toLowerCase() === 'g' ? 'give' : 'tap');
            }
          }}
          aria-keyshortcuts={turn.kind === 'need' ? 'Enter Space' : 'Enter Space G'}
        >
          <FoodArt food={food} />
        </button>
      ))}
    </div>
  );

  // The pictures to choose from. In level 2 they are on their own, as in the garden's
  // games; in level 3 they are in Milo's thought bubble, beside him and the counter.
  const sceneChoices = (choosing: Extract<ServiceTurn, { kind: 'scene' | 'combined' }>) => (
    <div
      className="service-scenes"
      role={choosing.kind === 'scene' ? 'group' : undefined}
      aria-label={choosing.kind === 'scene' ? 'Les images' : undefined}
    >
      {choosing.scenes.map(scene => (
        <button
          key={scene}
          disabled={!ready || !!feedback}
          aria-label={serviceScenes[scene].label}
          aria-pressed={answer.scene === scene}
          data-result={
            feedback && answer.scene === scene ? (feedback.sceneCorrect ? 'correct' : 'wrong') : undefined
          }
          onClick={() => choose({ scene })}
        >
          <ServiceArt scene={scene} food={scene === 'drinking' ? choosing.sip : choosing.bite} />
        </button>
      ))}
    </div>
  );

  return (
    <main className={`service-game service-game-${turn.kind} child-screen`}>
      <header className="game-header">
        <button className="round" aria-label="Retour au chapitre" onClick={onHome}>
          <Icon name="left" />
        </button>
        <div className="prompt">
          <span className="game-name">
            {serviceTitles[activity]} · {index + 1} / {turns.length}
          </span>
          <h1 aria-live="polite">{status}</h1>
        </div>
        <button
          className="round yellow"
          aria-label="Réécouter Milo"
          disabled={!!feedback}
          onClick={playPrompt}
        >
          <Icon name="sound" />
        </button>
        {onReview && (
          <button className="secondary garden-review" disabled={!!feedback} onClick={onReview}>
            <Icon name="book" /> Exemples
          </button>
        )}
      </header>
      {/* What Milo said, in writing when it could not be heard, hangs under the instructions
          rather than pushing the room down. */}
      <div className="service-instructions-place">
        <p className="service-instructions">{instructions}</p>
        {audioError && (
          <p className="service-audio-caption" role="status">
            {caption}
          </p>
        )}
      </div>
      <div className={`service-room service-room-${turn.kind}`}>
        {turn.kind !== 'scene' && (
          <div
            className={`service-customer${overMilo ? ' service-receiving' : drag && turn.kind === 'combined' ? ' service-ready-for-drop' : ''}`}
            ref={miloTarget}
            aria-label="Donner à Milo"
          >
            <ServiceArt scene={actionScene} food={answer.food} />
            {turn.kind === 'combined' && answer.action === 'give' && answer.food && (
              <FoodArt food={answer.food} className="service-served" />
            )}
          </div>
        )}
        {turn.kind === 'scene' && sceneChoices(turn)}
        {turn.kind === 'combined' && (
          <div className="service-thought" role="group" aria-label="La bulle de pensée de Milo">
            {sceneChoices(turn)}
          </div>
        )}
        {turn.kind === 'combined' && counter}
      </div>
      {turn.kind === 'need' && counter}
      {drag && (
        <div className="drag-ghost" style={{ left: drag.x, top: drag.y }}>
          <FoodArt food={drag.food} />
        </div>
      )}
    </main>
  );
}
