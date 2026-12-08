import { learner } from '../content/learner';
import { narrationFor } from '../content/narration';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { activities, foodLayout, foods, makeTrials } from '../content/week1';
import type { ActivityId, Food } from '../content/week1';
import { attemptPayload, assess } from '../lib/model';
import type { PerformedAction } from '../lib/model';
import { activityKey, checkpoint, listeningResetId, stageNumber } from '../lib/progression';
import { useActivitySession } from '../lib/useActivitySession';
import { useFoodDrag } from '../lib/useFoodDrag';
import { record, useProgress } from '../lib/store';
import { playAudio, stopAudio, useHeldAudio } from '../lib/audio';
import { FoodArt } from './Art';
import { MiloFigure } from './rig/Figures';
import { miloActs } from './rig/acts';
import { HeldFood, cafeActs, sideOf, watchFood } from './rig/cafeActs';
import type { ReviewProps } from './CafeExamples';
import { Icon } from './Icon';
import { LevelEndActions } from './LevelEndActions';
// Chapter 1's listening game. Its records keep the identifiers first stored on devices.
const chapter = 0;
export function Game({
  activity,
  onHome,
  onNext,
  onReview,
  reviewed = 0,
}: { activity: ActivityId; onHome: () => void; onNext?: () => void } & Partial<ReviewProps>) {
  const contentId = activityKey(chapter, activity, 'understanding');
  const profile = useProgress();
  const [name] = useState(() => profile.learnerName || learner.firstName);
  const [{ saved, resetId }] = useState(() => ({
    saved: checkpoint(profile.events, chapter, activity, 'understanding'),
    resetId: listeningResetId(profile.events, chapter),
  }));
  const [trials] = useState(() => saved?.trials ?? makeTrials(activity));
  useHeldAudio(
    [
      ...trials.map(t => `${t.action}-${t.food}`),
      ...['showHint', 'giveHint', 'merci', 'bravo', 'encore', 'fini'],
    ].map(id => narrationFor(id, name).audio),
  );
  const [layout] = useState(() => foodLayout());
  const [index, setIndex] = useState(saved?.completedTurns ?? 0);
  const [hint, setHint] = useState(trials[0].guided);
  const [demoVisible, setDemoVisible] = useState(true);
  const [demoRun, setDemoRun] = useState(0);
  const [feedback, setFeedback] = useState('');
  const [busy, setBusy] = useState(false);
  const [holding, setHolding] = useState<Food | null>(null);
  const [received, setReceived] = useState<Food | null>(null);
  // What Milo holds: the last food given to him, kept while it leaves his paws.
  const [inPaw, setInPaw] = useState<Food | null>(null);
  const [audioError, setAudioError] = useState(false);
  const [audioReady, setAudioReady] = useState(false);
  const dropTarget = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<HTMLDivElement>(null);
  const foodRefs = useRef<Partial<Record<Food, HTMLButtonElement | null>>>({});
  const [demo, setDemo] = useState({ x: 0, y: 0, dx: 0, dy: 0 });
  const attempt = useRef(0);
  const assisted = useRef(trials[0].guided);
  const blocked = useRef(false);
  const trialRef = useRef(trials[0]);
  const indexRef = useRef(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const isComplete = index >= trials.length;
  const trial = trials[Math.min(index, trials.length - 1)];
  useLayoutEffect(() => {
    if (isComplete) return;
    const measure = () => {
      const food = foodRefs.current[trial.food]?.getBoundingClientRect();
      const milo = dropTarget.current?.getBoundingClientRect();
      const scene = sceneRef.current?.getBoundingClientRect();
      if (!food || !milo || !scene) return;
      const x = food.left + food.width / 2;
      const y = food.top + food.height / 2;
      setDemo({
        x: x - scene.left,
        y: y - scene.top,
        dx: milo.left + milo.width / 2 - x,
        dy: milo.top + milo.height * 0.65 - y,
      });
    };
    measure();
    const observer = new ResizeObserver(measure);
    if (sceneRef.current) observer.observe(sceneRef.current);
    return () => observer.disconnect();
  }, [index, trial.food, isComplete]);
  function say(id: string, onEnd?: () => void, onError?: () => void, onStart?: () => void) {
    const clip = narrationFor(id, name);
    playAudio(clip.audio, clip.text, onEnd, onError, onStart);
  }
  function sayThen(id: string, minimumDelay: number, next: () => void) {
    const started = Date.now();
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      timers.current.push(setTimeout(next, Math.max(0, minimumDelay - (Date.now() - started))));
    };
    say(id, finish, finish);
  }
  function speak() {
    setAudioError(false);
    setAudioReady(false);
    say(
      `${trial.action}-${trial.food}`,
      undefined,
      () => {
        setAudioError(true);
        setAudioReady(false);
      },
      () => setAudioReady(true),
    );
  }
  const sessionId = useActivitySession(contentId, sessionId => {
    if (activity !== 'mission')
      record({
        kind: 'engagement',
        contentId,
        sessionId,
        event: 'activity_checkpoint',
        trials,
        completedTurns: index,
        resetId,
      });
  });
  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach(clearTimeout);
  }, []);
  useEffect(() => {
    if (isComplete) {
      say('fini');
      return stopAudio;
    }
    trialRef.current = trial;
    indexRef.current = index;
    attempt.current = 0;
    assisted.current = trial.guided;
    setHint(trial.guided);
    setDemoVisible(trial.guided);
    setFeedback('');
    setAudioReady(false);
    blocked.current = false;
    setBusy(false);
    speak();
    // Each new prompt owns audio and gesture state.
    return () => {
      stopAudio();
      cancel();
    };
    // trial is stable within this activity; speak is intentionally scoped to it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index]);
  useEffect(() => {
    if (!demoVisible || !audioReady) return;
    const timeout = setTimeout(() => setDemoVisible(false), trial.action === 'show' ? 2500 : 3000);
    return () => clearTimeout(timeout);
  }, [demoVisible, audioReady, demoRun, trial.action]);
  // Back from level 3's examples: the same line again.
  useEffect(() => {
    if (reviewed && !isComplete) speak();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reviewed]);
  function revealHint() {
    setHint(true);
    setDemoVisible(true);
    setDemoRun(run => run + 1);
  }
  function showHint() {
    assisted.current = true;
    revealHint();
    setAudioError(false);
    setAudioReady(false);
    say(trial.action === 'show' ? 'showHint' : 'giveHint', speak, () => {
      setAudioError(true);
    });
  }
  function handleAttempt(food: Food, performed: PerformedAction) {
    if (blocked.current || !audioReady) return;
    const current = trialRef.current;
    const result = assess(current, food, performed);
    // An unfinished gesture is not an answer. Keep the prompt and support level
    // unchanged so the child can move the food around and try again freely.
    if (result.outcome === 'motor') return;
    attempt.current++;
    record(attemptPayload(activity, sessionId, current, food, performed, assisted.current, attempt.current));
    if (result.combinedCorrect) {
      blocked.current = true;
      setBusy(true);
      setFeedback(current.action === 'give' ? 'Merci !' : 'Oui, bravo !');
      setHolding(current.action === 'show' ? food : null);
      if (current.action === 'give') {
        setReceived(food);
        setInPaw(food);
      }
      // Save the accepted turn before the feedback finishes, including the final completion.
      record({
        kind: 'engagement',
        contentId,
        sessionId,
        event: indexRef.current + 1 === trials.length ? 'activity_complete' : 'activity_checkpoint',
        trials,
        completedTurns: indexRef.current + 1,
        resetId,
      });
      sayThen(current.action === 'give' ? 'merci' : 'bravo', 1300, () => {
        setHolding(null);
        setReceived(null);
        setIndex(i => i + 1);
      });
    } else {
      // Freeze input during feedback, so repeated pointer events cannot race the prompt.
      blocked.current = true;
      setBusy(true);
      setFeedback('On essaie encore !');
      sayThen('encore', 1100, () => {
        assisted.current = true;
        revealHint();
        blocked.current = false;
        setBusy(false);
        setFeedback('');
        speak();
      });
    }
  }
  function inDrop(x: number, y: number) {
    const rect = dropTarget.current?.getBoundingClientRect();
    return (
      !!rect && x >= rect.left - 24 && x <= rect.right + 24 && y >= rect.top - 24 && y <= rect.bottom + 24
    );
  }
  const {
    drag,
    over: overMilo,
    begin,
    move,
    end,
    cancel,
  } = useFoodDrag({
    canStart: () => !blocked.current && audioReady,
    inTarget: inDrop,
    onRelease: handleAttempt,
    sticky: true,
    onStart: food => {
      setHolding(food);
      setDemoVisible(false);
    },
    onMoved: () => setHolding(null),
    onEnd: () => setHolding(null),
  });
  if (isComplete)
    return (
      <main className="completion child-screen">
        <button className="round home-corner" aria-label="Retour au chapitre" onClick={onHome}>
          <Icon name="left" />
        </button>
        <MiloFigure act={miloActs.cheer} />
        <h1>Merci pour ton aide !</h1>
        <p>{activity === 'mission' ? 'Tu peux revenir jouer quand tu veux.' : 'On continue ?'}</p>
        <LevelEndActions onHome={onHome} onNext={onNext} />
      </main>
    );
  return (
    <main className="game child-screen">
      <header className="game-header">
        <button className="round" aria-label="Retour au chapitre" onClick={onHome}>
          <Icon name="left" />
        </button>
        <div className="prompt">
          <span className="game-name">
            {activities.find(a => a.id === activity)?.title} · Étape {stageNumber(activity)}
          </span>
          <h1>{feedback || narrationFor(`${trial.action}-${trial.food}`, name).text}</h1>
        </div>
        <button
          className="round yellow"
          aria-label="Réécouter"
          onClick={() => {
            if (!busy) speak();
          }}
          disabled={busy}
        >
          <Icon name="sound" />
        </button>
        <button className="round" aria-label="Un petit coup de main" onClick={showHint} disabled={busy}>
          <Icon name="help" />
        </button>
        {onReview && (
          <button className="secondary garden-review" disabled={busy} onClick={onReview}>
            <Icon name="book" /> Exemples
          </button>
        )}
      </header>
      {audioError && (
        <button className="audio-notice" onClick={speak}>
          <Icon name="sound" /> Touche ici pour écouter.
        </button>
      )}
      <div className="game-scene" ref={sceneRef}>
        <div className="game-window">
          <span />
          <span />
        </div>
        <div className="game-shelf">
          <span>bonjour</span>
          <i />
        </div>
        <div
          ref={dropTarget}
          className={`milo-target ${overMilo ? 'receiving' : ''} ${feedback.startsWith('Merci') ? 'received' : ''}`}
          data-testid="milo-target"
        >
          <MiloFigure
            act={
              feedback === 'Merci !'
                ? cafeActs.thanks
                : feedback === 'Oui, bravo !'
                  ? cafeActs.bravo
                  : feedback
                    ? cafeActs.again
                    : overMilo
                      ? cafeActs.reach
                      : drag
                        ? watchFood(sideOf(drag.x, dropTarget.current))
                        : miloActs.idle
            }
            heldR={inPaw && <HeldFood food={inPaw} />}
          />
          <span className="target-shadow" />
        </div>
        {hint && audioReady && demoVisible && (
          <div
            key={`${index}-${demoRun}`}
            className={`gesture-demo ${trial.action}`}
            onAnimationEnd={() => setDemoVisible(false)}
            style={
              {
                left: demo.x,
                top: demo.y,
                '--give-x': `${demo.dx}px`,
                '--give-y': `${demo.dy}px`,
              } as CSSProperties
            }
            aria-hidden="true"
          >
            <Icon name="hand" size={43} />
          </div>
        )}
        <div className="food-table">
          <div className="foods">
            {layout.map(food => (
              <button
                key={food}
                ref={element => {
                  foodRefs.current[food] = element;
                }}
                data-testid={`food-${food}`}
                className={`food ${holding === food ? 'holding' : ''} ${drag?.food === food ? 'drag-source' : ''} ${received === food ? 'given' : ''} ${hint && trial.food === food ? 'hinted' : ''}`}
                aria-label={foods[food].label}
                disabled={busy || !audioReady}
                onPointerDown={e => begin(e, food)}
                onPointerMove={move}
                onPointerUp={e => end(e)}
                onPointerCancel={e => end(e, true)}
                onLostPointerCapture={e => end(e, true)}
                onContextMenu={e => e.preventDefault()}
                onKeyDown={e => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleAttempt(food, 'tap');
                  } else if (e.key.toLowerCase() === 'g') {
                    e.preventDefault();
                    handleAttempt(food, 'give');
                  }
                }}
              >
                <FoodArt food={food} />
                <span className="food-shadow" />
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="game-footer">
        <span className="small-flower" aria-hidden="true">
          <Icon name="flower" size={26} />
        </span>
        <p>
          {hint
            ? trial.action === 'show'
              ? 'Touche l’image.'
              : 'Garde le doigt sur l’image et glisse jusqu’à Milo.'
            : 'Écoute Milo.'}
        </p>
        <button className="text-button" onClick={onHome}>
          À bientôt !
        </button>
      </div>
      {drag && (
        <div className="drag-ghost" style={{ left: drag.x, top: drag.y }}>
          <FoodArt food={drag.food} />
        </div>
      )}
    </main>
  );
}
