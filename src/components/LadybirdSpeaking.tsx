import { useEffect, useRef, useState } from 'react';
import { chapters } from '../content/chapters';
import { answer, foundClip, ladybirdGameClips, lineTimes, notClip, whereClip } from '../content/ladybirdGame';
import { narrationFor } from '../content/narration';
import { playAudio, stopAudio, useHeldAudio } from '../lib/audio';
import { useCafeAccount, useCafeChannel } from '../lib/liveCafe';
import {
  advanceLadybird,
  currentPart,
  isLadybirdCommand,
  ladybirdQuestion,
  ladybirdRounds,
  ladybirdsFound,
  newLadybird,
  openLadybird,
  settleLadybird,
  type LadybirdCommand,
  type LadybirdState,
} from '../lib/liveLadybird';
import { activityKey } from '../lib/progression';
import { record } from '../lib/store';
import { CafeHeader, CafeSignIn, CafeWaiting } from './CafeShell';
import { Icon } from './Icon';
import { LadybirdScene, type LadybirdStage } from './LadybirdGameArt';

const chapter = chapters.findIndex(each => each.id === 'corps');
const contentId = activityKey(chapter, 'mission', 'speaking');
// « À toi de parler ! » is written once, at the bottom, and shows while the narrator says it.
const yourTurnClip = 'narrator-your-turn';
const title = 'Où est la coccinelle ?';
const pause = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));
// How long she sees Milo before the first ladybird comes. The others come in while the one
// before flies to the flower (`found` in LadybirdGameArt.tsx).
const firstWait = 700;
const sceneLabel = (found: number) =>
  `Milo dans le jardin, à côté d’une fleur : ${found} coccinelle${found > 1 ? 's' : ''} sur ${ladybirdRounds}`;

export function LadybirdSpeaking({ onHome }: { onHome: () => void }) {
  const owner = useCafeAccount();
  if (owner) return <ConnectedLadybird key={owner} owner={owner} onHome={onHome} />;
  return <CafeSignIn title={title} onBack={onHome} />;
}

function ConnectedLadybird({ owner, onHome }: { owner: string; onHome: () => void }) {
  const [game, setGame] = useState(() => newLadybird(crypto.randomUUID()));
  const latest = useRef(game);
  const stage = useRef<LadybirdStage | null>(null);
  // What is being said, and by whom: the narrator from off-stage, or Milo in his bubble.
  const [line, setLine] = useState<{ text: string; narrator: boolean; clip: string }>();
  const [audioError, setAudioError] = useState(false);
  const [parentPresent, setParentPresent] = useState(false);
  const [player] = useState(() => new Audio());
  useHeldAudio(ladybirdGameClips());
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
    if (event === 'command' && startedAt.current !== undefined && isLadybirdCommand(payload))
      respond(payload);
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

  function show(next: LadybirdState) {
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
  // A line of Milo's: his voice, and his mouth on the picture. The picture's moves take
  // as long as the line should (`lineTimes`), even when its clip is late or missing.
  function miloSays(clip: string, seconds: number, moves: number, heard?: () => void) {
    stage.current?.say(clip, seconds);
    return Promise.all([speak(clip, heard), pause(moves * 1000)]);
  }

  // `landed`: the round's ladybird has already come in, during the hand-over from the one
  // before (see `found`), and he only has to ask.
  async function react(state: LadybirdState, heard?: () => void, landed = false): Promise<void> {
    show(state);
    const alive = () => mounted.current && latest.current.id === state.id;
    const settle = () => {
      const next = settleLadybird(latest.current);
      if (next) show(next);
      return next;
    };
    const part = currentPart(state);
    const index = state.round - 1;
    if (state.busy === 'opening' || state.busy === 'asking') {
      const { seconds } = lineTimes.where;
      let asking = seconds + 0.2;
      if (!landed) {
        // The picture shows first; then a ladybird flies in and lands, and he asks.
        await pause(firstWait);
        if (!alive()) return;
        // His last line goes: the ladybird comes in under where his bubble was.
        setLine(undefined);
        const { ask, end } = stage.current?.arrive(index, part) ?? { ask: 0, end: seconds };
        await pause(ask * 1000);
        if (!alive()) return;
        asking = end - ask;
      }
      await miloSays(whereClip, seconds, asking, heard);
      if (!alive()) return;
      if (state.busy === 'opening') {
        await speak(yourTurnClip);
        if (!alive()) return;
      }
      settle();
    } else if (state.busy === 'right') {
      const { seconds } = lineTimes.found[part];
      if (state.round === ladybirdRounds) {
        const { end } = stage.current?.found(index, part) ?? { end: seconds };
        await miloSays(foundClip(part), seconds, end, heard);
        if (!alive()) return;
        const next = settle();
        if (next?.phase === 'finished')
          record({
            kind: 'engagement',
            contentId,
            sessionId: next.id,
            event: 'activity_complete',
            completedTurns: ladybirdRounds,
          });
        return;
      }
      // The next ladybird comes in while this one flies to the flower, and he asks about it
      // at `ask` from the start of this line.
      const coming = state.plan[state.round];
      const { ask = seconds + 1.5, clear = seconds } = stage.current?.found(index, part, coming) ?? {};
      const asking = pause(ask * 1000);
      // His line's bubble goes as the next one comes in under it.
      void pause(clear * 1000).then(() => {
        if (alive() && lastLine.current === foundClip(part)) setLine(undefined);
      });
      await miloSays(foundClip(part), seconds, 0, heard);
      if (!alive()) return;
      const next = settle();
      await asking;
      if (next && alive()) return react(next, undefined, true);
    } else if (state.busy === 'wrong' && state.said) {
      const { seconds } = lineTimes.not[state.said];
      const { end } = stage.current?.notThere(state.said, index) ?? { end: seconds };
      await miloSays(notClip(state.said), seconds, end, heard);
      if (alive()) settle();
    }
  }

  function startVisit() {
    if (startedAt.current !== undefined) return;
    startedAt.current = Date.now();
    record({ kind: 'engagement', contentId, sessionId: latest.current.id, event: 'activity_open' });
    void react(openLadybird(latest.current));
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

  function respond(command: LadybirdCommand) {
    const current = latest.current;
    const next = advanceLadybird(current, command);
    if (!next) {
      publish();
      return;
    }
    const acknowledge = (effect: 'screen' | 'sound') => {
      void send('response', { commandId: command.commandId, effect });
    };
    const heard = () => acknowledge('sound');
    if (command.action !== 'hint' && command.part) {
      const where = currentPart(current);
      record({
        kind: 'assessment',
        lesson: chapter + 1,
        term: answer(command.part),
        level:
          command.action === 'continue'
            ? 'not-yet'
            : command.action === 'helped' || current.hints > 0
              ? 'prompted'
              : 'independent',
        note: `Parent-observed · ${title}${command.part === where ? '' : ` · It was « ${answer(where)} »`}`,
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
    show(newLadybird(crypto.randomUUID()));
    if (status === 'connected' && parentPresent) startVisit();
  }
  // The notice replays the line that could not be heard.
  function replayLine() {
    if (lastLine.current) say(lastLine.current);
  }
  // The round button asks the question again, with his mouth moving on the picture.
  function askAgain() {
    const clip = ladybirdQuestion(latest.current);
    if (!clip) return;
    const { seconds } = lineTimes.where;
    void miloSays(clip, seconds, 0);
  }

  if (game.phase === 'finished')
    return (
      <main className="speaking-game live-cafe garden-speaking ladybird-speaking child-screen">
        <CafeHeader title={title} onBack={leave} />
        <div className="ladybird-finale">
          <div className="ladybird-stage">
            <LadybirdScene
              key={`${game.id}-finale`}
              start={{ found: ladybirdRounds }}
              label={sceneLabel(ladybirdRounds)}
              finale
            />
          </div>
          <div>
            <h2>Bravo ! Tu as trouvé les cinq coccinelles !</h2>
            <button className="primary" onClick={replay}>
              <Icon name="refresh" /> Encore !
            </button>
          </div>
        </div>
      </main>
    );

  if (status !== 'connected' || !parentPresent)
    return <CafeWaiting title={title} unavailable={status === 'unavailable'} onBack={leave} />;

  const { busy } = game;
  const yourTurn = line?.clip === yourTurnClip;
  const found = ladybirdsFound(game);
  return (
    <main className="speaking-game live-cafe garden-speaking ladybird-speaking child-screen">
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
          disabled={!ladybirdQuestion(game)}
        >
          <Icon name="sound" />
        </button>
      </CafeHeader>
      <div className="ladybird-stage">
        <LadybirdScene
          key={game.id}
          stage={stage}
          // Coming back to a game in the middle: the ladybirds found are on the flower, and
          // the round's own is where it landed, unless it is still on its way.
          start={{
            found,
            current: busy === 'opening' || busy === 'asking' ? undefined : currentPart(game),
          }}
          label={sceneLabel(found)}
        />
        {line && !line.narrator && (
          <div className="speech-paper ladybird-milo-says" aria-live="polite">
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
