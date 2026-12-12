import { useEffect, useRef, useState } from 'react';
import { cafeFoods, cheers, snackSounds } from '../content/cafe';
import { narrationFor } from '../content/narration';
import { have, request } from '../content/session2';
import { foods, type Food } from '../content/week1';
import { playAudio, stopAudio, useHeldAudio } from '../lib/audio';
import {
  advanceCafe,
  cafeQuestion,
  cafeRounds,
  isCafeCommand,
  useCafeAccount,
  useCafeChannel,
  type CafeCommand,
  type CafeState,
} from '../lib/liveCafe';
import { activityKey } from '../lib/progression';
import { record } from '../lib/store';
import { FoodArt } from './Art';
import { MiloFigure } from './rig/Figures';
import { miloActs } from './rig/acts';
import { cafeActs } from './rig/cafeActs';
import { CafeHeader, CafeSignIn, CafeWaiting } from './CafeShell';
import { CafeSnackPlate } from './CafeSnackPlate';
import { Icon } from './Icon';

const contentId = activityKey(1, 'mission', 'speaking');
const title = 'Le petit café';

function newVisit(): CafeState {
  return {
    id: crypto.randomUUID(),
    version: 0,
    round: 1,
    phase: 'order',
    food: null,
    hints: 0,
    hintFood: null,
  };
}

export function SpeakingCafe({ onHome }: { onHome: () => void }) {
  const owner = useCafeAccount();
  if (owner) return <ConnectedCafe key={owner} owner={owner} onHome={onHome} />;
  return <CafeSignIn title={title} onBack={onHome} />;
}

function ConnectedCafe({ owner, onHome }: { owner: string; onHome: () => void }) {
  const [cafe, setCafe] = useState(newVisit);
  const [leftovers, setLeftovers] = useState<Food[]>([]);
  const latest = useRef(cafe);
  const [player] = useState(() => new Audio());
  useHeldAudio([
    ...(Object.keys(foods) as Food[]).flatMap(food => [
      `narrator-have-${food}`,
      `narrator-want-${food}`,
      `cafe-menu-${food}`,
    ]),
    ...['narrator-have-starter', 'narrator-want-starter', 'cafe-have-question', 's2-question', 's2-voila'],
    ...cheers,
    ...Object.values(snackSounds),
  ]);
  const [audioError, setAudioError] = useState(false);
  const [parentPresent, setParentPresent] = useState(false);
  const parentTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const startedAt = useRef<number | undefined>(undefined);
  const playbackTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const orderQuestion = 'Tu voudrais quoi ?';
  const haveQuestion = 'Qu’est-ce que tu as ?';

  const { status, send } = useCafeChannel(owner, (event, payload) => {
    if (event === 'request-state') {
      clearTimeout(parentTimer.current);
      startVisit();
      setParentPresent(true);
      parentTimer.current = setTimeout(() => setParentPresent(false), 8500);
      publish();
    }
    if (event === 'command' && startedAt.current !== undefined && isCafeCommand(payload)) respond(payload);
  });

  function publish() {
    void send('state', latest.current);
  }
  useEffect(() => {
    if (status === 'connected') void send('cafe-open', {});
    else setParentPresent(false);
    // Ask an open dashboard to connect as soon as the channel joins.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  function show(next: CafeState) {
    latest.current = next;
    setCafe(next);
    publish();
  }

  function say(id: string, onEnd?: () => void, onStart?: () => void) {
    setAudioError(false);
    const clip = narrationFor(id);
    playAudio(
      clip.audio,
      clip.text,
      onEnd,
      () => {
        setAudioError(true);
        onEnd?.();
      },
      onStart,
      player,
    );
  }

  function prompt(onStart?: () => void) {
    const turn = latest.current;
    if (turn.phase === 'finished') return;
    const having = turn.phase === 'have';
    // Milo asks; a hint is the narrator's, who models what she could say.
    const id = turn.hintFood
      ? (having ? 'narrator-have-' : 'narrator-want-') + turn.hintFood
      : turn.hints === 1
        ? having
          ? 'narrator-have-starter'
          : 'narrator-want-starter'
        : having
          ? 'cafe-have-question'
          : 's2-question';
    say(id, undefined, onStart);
  }

  function playCue(state: CafeState, clip: string, after: () => void, onStart: () => void, effect?: string) {
    show(state);
    const animationEnd = performance.now() + (effect ? 1200 : 0);
    let soundStarted = false;
    const reportSound = () => {
      if (soundStarted) return;
      soundStarted = true;
      onStart();
    };
    let finished = false;
    const finish = () => {
      if (finished || latest.current.id !== state.id || latest.current.version !== state.version) return;
      clearTimeout(playbackTimer.current);
      const remaining = animationEnd - performance.now();
      if (remaining > 0) {
        playbackTimer.current = setTimeout(finish, remaining);
        return;
      }
      finished = true;
      after();
    };
    const startVoice = () => {
      playbackTimer.current = setTimeout(finish, effect ? 4800 : 2000);
      say(clip, finish, reportSound);
    };
    if (effect) {
      playAudio(effect, '', undefined, undefined, reportSound, player);
      // Leave the first bite or sip clear before Milo speaks.
      playbackTimer.current = setTimeout(startVoice, 750);
    } else startVoice();
  }

  function startVisit() {
    if (startedAt.current !== undefined) return;
    startedAt.current = Date.now();
    record({ kind: 'engagement', contentId, sessionId: latest.current.id, event: 'activity_open' });
    prompt();
  }

  function closeVisit() {
    const start = startedAt.current;
    if (start === undefined) return;
    startedAt.current = undefined;
    record({
      kind: 'engagement',
      contentId,
      sessionId: latest.current.id,
      event: 'activity_close',
      durationSeconds: Math.round((Date.now() - start) / 1000),
    });
  }

  useEffect(() => {
    return () => {
      stopAudio();
      clearTimeout(parentTimer.current);
      clearTimeout(playbackTimer.current);
      closeVisit();
    };
  }, []);

  function respond(command: CafeCommand) {
    const current = latest.current;
    const next = advanceCafe(current, command);
    if (!next) {
      publish();
      return;
    }

    const acknowledge = (effect: 'screen' | 'sound') => {
      void send('response', { commandId: command.commandId, effect });
    };
    if (command.action === 'hint') {
      show(next);
      prompt(() => acknowledge('sound'));
    } else {
      const food = current.phase === 'order' ? next.food : current.food;
      if (!food) return;
      const soundStarted = () => acknowledge('sound');
      if (next.phase === 'have') {
        playCue(
          next,
          's2-voila',
          () => {
            show({ ...next, version: next.version + 1, serving: false });
            say('cafe-have-question');
          },
          soundStarted,
        );
      } else {
        playCue(
          { ...current, version: next.version, praising: true },
          cheers[current.round - 1],
          () => {
            setLeftovers(items => [...items, food]);
            show({ ...next, version: next.version + 1 });
            if (next.phase === 'finished') {
              record({
                kind: 'engagement',
                contentId,
                sessionId: next.id,
                event: 'activity_complete',
                completedTurns: cafeRounds * 2,
              });
            } else prompt();
          },
          soundStarted,
          snackSounds[food],
        );
      }

      record({
        kind: 'assessment',
        lesson: 2,
        term: current.phase === 'order' ? request(food) : have(food),
        level:
          command.action === 'continue'
            ? 'not-yet'
            : command.action === 'helped' || current.hints > 0
              ? 'prompted'
              : 'independent',
        note: 'Parent-observed · Le petit café',
      });
    }
    requestAnimationFrame(() => requestAnimationFrame(() => acknowledge('screen')));
  }

  function leave() {
    void send('closed', { id: latest.current.id });
    onHome();
  }

  function replayVisit() {
    closeVisit();
    setLeftovers([]);
    show(newVisit());
    if (status === 'connected' && parentPresent) startVisit();
  }

  const having = cafe.phase === 'have';
  const hint = cafe.hintFood
    ? having
      ? have(cafe.hintFood)
      : request(cafe.hintFood)
    : cafe.hints === 1
      ? having
        ? 'J’ai…'
        : 'Je voudrais…'
      : null;

  if (cafe.phase === 'finished')
    return (
      <main className="speaking-game live-cafe child-screen">
        <CafeHeader title={title} onBack={leave} />
        <div className="cafe-snack-finale">
          <MiloFigure act={miloActs.cheer} />
          <div>
            <h2>Quel bon goûter !</h2>
            <button className="primary" onClick={replayVisit}>
              <Icon name="refresh" /> Encore !
            </button>
          </div>
        </div>
        <div className="cafe-speaking-place">
          <CafeSnackPlate food={null} served={leftovers} collecting={false} />
        </div>
      </main>
    );

  if (status !== 'connected' || !parentPresent)
    return <CafeWaiting title={title} unavailable={status === 'unavailable'} onBack={leave} />;

  return (
    <main className="speaking-game live-cafe child-screen">
      <CafeHeader
        title={title}
        onBack={leave}
        narrator={hint && !cafe.serving && !cafe.praising && <p className="narrator-line">{hint}</p>}
        notice={
          audioError && (
            <button className="audio-notice" onClick={() => prompt()}>
              Touche ici pour réécouter Milo.
            </button>
          )
        }
      >
        <button
          className="round yellow"
          aria-label="Réécouter Milo"
          onClick={() => {
            const clip = cafeQuestion(latest.current);
            if (clip) say(clip);
          }}
          disabled={cafe.serving || cafe.praising}
        >
          <Icon name="sound" />
        </button>
      </CafeHeader>
      <div className="cafe-speaking-table">
        <MiloFigure
          act={
            cafe.praising
              ? cafe.round === cafeRounds
                ? cafeActs.finale
                : miloActs.cheer
              : having
                ? cafe.serving
                  ? cafeActs.voila
                  : cafeActs.ask
                : miloActs.idle
          }
        />
        <div className="cafe-speaking-menu">
          <div className="speech-paper" aria-live="polite">
            <p>
              {cafe.praising
                ? narrationFor(cheers[cafe.round - 1]).text
                : cafe.serving
                  ? 'Voilà !'
                  : having
                    ? haveQuestion
                    : orderQuestion}
            </p>
          </div>
          {!having && (
            <>
              <p className="speaking-invitation">Touche un aliment pour entendre son nom.</p>
              <div
                className="speaking-foods six-foods cafe-vocabulary"
                role="group"
                aria-label="Écouter les mots du menu"
              >
                {cafeFoods.map(food => (
                  <button
                    key={food}
                    aria-label={`Écouter : ${foods[food].label}`}
                    onClick={() => say(`cafe-menu-${food}`)}
                  >
                    <FoodArt food={food} />
                    <Icon name="sound" size={18} />
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
      <div className="cafe-speaking-place">
        <CafeSnackPlate food={having ? cafe.food : null} served={leftovers} collecting={!!cafe.praising} />
        <div className="cafe-speaking-caption">
          {/* Hidden rather than taken away, so that the plate above stays where it is. */}
          <p
            className="cafe-speaking-turn"
            style={cafe.serving || cafe.praising ? { visibility: 'hidden' } : undefined}
          >
            <Icon name="speak" size={52} /> À toi de parler !
          </p>
          <span aria-live="polite">{having && cafe.food ? foods[cafe.food].label : 'Mon assiette'}</span>
        </div>
      </div>
    </main>
  );
}
