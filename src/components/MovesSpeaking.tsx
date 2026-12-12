import { useEffect, useRef, useState } from 'react';
import { describe, speakingMoves } from '../content/garden';
import { narrationFor } from '../content/narration';
import { playAudio, stopAudio, useHeldAudio } from '../lib/audio';
import { useCafeAccount, useCafeChannel } from '../lib/liveCafe';
import {
  advanceMoves,
  currentMove,
  isMovesCommand,
  moveRounds,
  movesQuestion,
  newMoves,
  openMoves,
  settleMoves,
  type MovesCommand,
  type MovesState,
} from '../lib/liveMoves';
import { activityKey } from '../lib/progression';
import { record } from '../lib/store';
import { CafeHeader, CafeSignIn, CafeWaiting } from './CafeShell';
import { MoveFigure, moveLabel } from './GardenArt';
import { Icon } from './Icon';

const chapter = 3;
const contentId = activityKey(chapter, 'mission', 'speaking');
// « À toi de parler ! » is written once, at the bottom, and shows while the narrator says it.
const yourTurnClip = 'narrator-your-turn';
const title = 'Que fait Milo ?';
const pause = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));

export function MovesSpeaking({ onHome }: { onHome: () => void }) {
  const owner = useCafeAccount();
  if (owner) return <ConnectedMoves key={owner} owner={owner} onHome={onHome} />;
  return <CafeSignIn title={title} onBack={onHome} />;
}

function ConnectedMoves({ owner, onHome }: { owner: string; onHome: () => void }) {
  const [game, setGame] = useState(() => newMoves(crypto.randomUUID()));
  const latest = useRef(game);
  // What is being said, and by whom: the narrator from off-stage, or Milo in his bubble.
  const [line, setLine] = useState<{ text: string; narrator: boolean; clip: string }>();
  const [audioError, setAudioError] = useState(false);
  const [parentPresent, setParentPresent] = useState(false);
  const [player] = useState(() => new Audio());
  useHeldAudio([
    ...speakingMoves.flatMap(move => [`garden-yes-${move}`, `garden-look-${move}`, `narrator-milo-${move}`]),
    ...['narrator-what', 'narrator-your-turn', 'narrator-milo-starter'],
  ]);
  const parentTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const startedAt = useRef<number | undefined>(undefined);
  const lastLine = useRef<string | undefined>(undefined);
  const mounted = useRef(true);

  const { status, send } = useCafeChannel(owner, (event, payload) => {
    if (event === 'request-state') {
      clearTimeout(parentTimer.current);
      startVisit();
      setParentPresent(true);
      parentTimer.current = setTimeout(() => setParentPresent(false), 8500);
      publish();
    }
    if (event === 'command' && startedAt.current !== undefined && isMovesCommand(payload)) respond(payload);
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

  function show(next: MovesState) {
    latest.current = next;
    setGame(next);
    publish();
  }

  // Say a line and resolve when it ends, fails, or is cut short by another sound.
  function speak(clip: string, onStart?: () => void) {
    const { audio, text } = narrationFor(clip);
    lastLine.current = clip;
    setLine({ text, narrator: clip.startsWith('narrator-'), clip });
    setAudioError(false);
    return new Promise<void>(resolve => {
      const timer = setTimeout(resolve, 6000);
      const finish = () => {
        clearTimeout(timer);
        resolve();
      };
      playAudio(
        audio,
        text,
        finish,
        () => {
          setAudioError(true);
          finish();
        },
        onStart,
        player,
      );
    });
  }
  function say(clip: string, onStart?: () => void) {
    void speak(clip, onStart);
  }

  async function react(state: MovesState, heard?: () => void): Promise<void> {
    show(state);
    const alive = () => mounted.current && latest.current.id === state.id;
    const settle = () => {
      const next = settleMoves(latest.current);
      if (next) show(next);
      return next;
    };
    const move = currentMove(state);
    if (state.busy === 'opening') {
      // Let her watch Milo for a moment before the first question.
      await pause(1400);
      if (!alive()) return;
      await speak('narrator-what', heard);
      if (!alive()) return;
      await speak(yourTurnClip);
      if (alive()) settle();
    } else if (state.busy === 'asking') {
      await pause(1600);
      if (!alive()) return;
      await speak('narrator-what', heard);
      if (alive()) settle();
    } else if (state.busy === 'right') {
      await Promise.all([speak(`garden-yes-${move}`, heard), pause(1800)]);
      if (!alive()) return;
      // His words about this move go before he starts the next one.
      setLine(undefined);
      await pause(400);
      if (!alive()) return;
      const next = settle();
      if (next?.phase === 'finished')
        record({
          kind: 'engagement',
          contentId,
          sessionId: next.id,
          event: 'activity_complete',
          completedTurns: moveRounds,
        });
      else if (next) return react(next);
    } else if (state.busy === 'wrong') {
      await Promise.all([speak(`garden-look-${move}`, heard), pause(1500)]);
      if (alive()) settle();
    }
  }

  function startVisit() {
    if (startedAt.current !== undefined) return;
    startedAt.current = Date.now();
    record({ kind: 'engagement', contentId, sessionId: latest.current.id, event: 'activity_open' });
    void react(openMoves(latest.current));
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
    mounted.current = true;
    return () => {
      mounted.current = false;
      stopAudio();
      clearTimeout(parentTimer.current);
      closeVisit();
    };
  }, []);

  function respond(command: MovesCommand) {
    const current = latest.current;
    const next = advanceMoves(current, command);
    if (!next) {
      publish();
      return;
    }
    const acknowledge = (effect: 'screen' | 'sound') => {
      void send('response', { commandId: command.commandId, effect });
    };
    const heard = () => acknowledge('sound');
    if (command.action !== 'hint' && command.move) {
      const right = command.move === currentMove(current);
      record({
        kind: 'assessment',
        lesson: 4,
        term: describe({ who: 'milo', move: command.move }),
        level:
          command.action === 'continue'
            ? 'not-yet'
            : command.action === 'helped' || current.hints > 0
              ? 'prompted'
              : 'independent',
        note: `Parent-observed · ${title}${right ? '' : ` · Milo was doing « ${describe({ who: 'milo', move: currentMove(current) })} »`}`,
      });
    }
    if (next.busy) void react(next, heard);
    else {
      show(next);
      if (next.model) say(next.model, heard);
    }
    requestAnimationFrame(() => requestAnimationFrame(() => acknowledge('screen')));
  }

  function leave() {
    void send('closed', { id: latest.current.id });
    onHome();
  }
  function replay() {
    closeVisit();
    setLine(undefined);
    show(newMoves(crypto.randomUUID()));
    if (status === 'connected' && parentPresent) startVisit();
  }
  // The notice replays the line that could not be heard; the round button, the question.
  function replayLine() {
    if (lastLine.current) say(lastLine.current);
  }
  function askAgain() {
    const clip = movesQuestion(latest.current);
    if (clip) say(clip);
  }

  const { busy } = game;
  const yourTurn = line?.clip === yourTurnClip;
  const stars = (
    <div className="garden-stars" aria-label={`${game.round - (busy === 'right' ? 0 : 1)} sur ${moveRounds}`}>
      {Array.from({ length: moveRounds }, (_, i) => {
        const earned =
          i < game.round - 1 || (i === game.round - 1 && (busy === 'right' || game.phase === 'finished'));
        return (
          <span key={i} className={earned ? 'earned' : ''}>
            <Icon name="star" size={34} />
          </span>
        );
      })}
    </div>
  );

  if (game.phase === 'finished')
    return (
      <main className="speaking-game live-cafe garden-speaking child-screen">
        <CafeHeader title={title} onBack={leave} />
        <div className="garden-speaking-finale">
          <MoveFigure who="milo" move="dance" />
          <div>
            {stars}
            <h2>Bravo ! Tu dis tout ce que fait Milo !</h2>
            <button className="primary" onClick={replay}>
              <Icon name="refresh" /> Encore !
            </button>
          </div>
        </div>
      </main>
    );

  if (status !== 'connected' || !parentPresent)
    return <CafeWaiting title={title} unavailable={status === 'unavailable'} onBack={leave} />;

  const move = currentMove(game);
  return (
    <main className="speaking-game live-cafe garden-speaking child-screen">
      <CafeHeader
        title={title}
        onBack={leave}
        narrator={line?.narrator && !yourTurn && <p className="narrator-line">{line.text}</p>}
        notice={
          audioError && (
            <button className="audio-notice" onClick={replayLine} disabled={!!busy}>
              Touche ici pour réécouter.
            </button>
          )
        }
      >
        <button
          className="round yellow"
          aria-label="Réécouter"
          onClick={askAgain}
          disabled={!movesQuestion(game)}
        >
          <Icon name="sound" />
        </button>
      </CafeHeader>
      {stars}
      <div className="garden-speaking-stage">
        <MoveFigure
          key={`${game.round}-${move}`}
          who="milo"
          move={move}
          className={busy === 'right' ? 'garden-proud' : undefined}
          label={moveLabel('milo', move)}
        />
        {line && !line.narrator && (
          <div className="speech-paper garden-milo-says" aria-live="polite">
            <p>{line.text}</p>
          </div>
        )}
      </div>
      <p className="cafe-speaking-turn" style={busy && !yourTurn ? { visibility: 'hidden' } : undefined}>
        <Icon name="speak" size={52} /> À toi de parler !
      </p>
    </main>
  );
}
