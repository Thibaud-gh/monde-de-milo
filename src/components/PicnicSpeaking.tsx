import { useEffect, useRef, useState } from 'react';
import { chapters } from '../content/chapters';
import type { Mover } from '../content/garden';
import { narrationFor } from '../content/narration';
import { picnicParts } from '../content/picnic';
import {
  gameClips,
  offerLine,
  onPartLine,
  picnicGameClips,
  silentSeconds,
  tellLine,
} from '../content/picnicGame';
import type { Food } from '../content/week1';
import { playAudio, stopAudio, useHeldAudio, voiceOf } from '../lib/audio';
import { useCafeAccount, useCafeChannel } from '../lib/liveCafe';
import {
  advancePicnic,
  currentFood,
  currentRound,
  guestAccepts,
  isPicnicCommand,
  newPicnic,
  openPicnic,
  picnicQuestion,
  picnicRounds,
  settlePicnic,
  type PicnicCommand,
  type PicnicState,
} from '../lib/livePicnic';
import { activityKey } from '../lib/progression';
import { record } from '../lib/store';
import { CafeHeader, CafeSignIn, CafeWaiting } from './CafeShell';
import { Icon } from './Icon';
import { PicnicScene, type PicnicStage } from './PicnicGameArt';

const chapter = chapters.findIndex(each => each.id === 'pique-nique');
const contentId = activityKey(chapter, 'mission', 'speaking');
const title = 'Le pique-nique';
const pause = (seconds: number) => new Promise<void>(resolve => setTimeout(resolve, seconds * 1000));
// How long she sees the picnic before the first guest needs something, and how long a guest
// holds their tummy (or their empty glass) before they say so.
const firstWait = 0.75;
const needPose = 0.3;
const speakerOf = (clip: string, guest: Mover) => (clip.startsWith('narrator-') ? 'narrator' : guest);

export function PicnicSpeaking({ onHome }: { onHome: () => void }) {
  const owner = useCafeAccount();
  if (owner) return <ConnectedPicnic key={owner} owner={owner} onHome={onHome} />;
  return <CafeSignIn title={title} onBack={onHome} />;
}

function ConnectedPicnic({ owner, onHome }: { owner: string; onHome: () => void }) {
  const [game, setGame] = useState(() => newPicnic(crypto.randomUUID()));
  const latest = useRef(game);
  const stage = useRef<PicnicStage | null>(null);
  // What is being said, and by whom: the narrator from off-stage, or a guest in a bubble.
  const [line, setLine] = useState<{ text: string; who: Mover | 'narrator'; clip: string }>();
  // The star of a round lights when its thing is finished, a little before the round is.
  const [finished, setFinished] = useState('');
  const [audioError, setAudioError] = useState(false);
  const [parentPresent, setParentPresent] = useState(false);
  const [player] = useState(() => new Audio());
  useHeldAudio(picnicGameClips());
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
    if (event === 'command' && startedAt.current !== undefined && isPicnicCommand(payload)) respond(payload);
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

  function show(next: PicnicState) {
    latest.current = next;
    setGame(next);
    publish();
  }

  // Say a line, the guest's mouth moving with it, and resolve when it ends, fails, or is cut
  // short by another sound.
  function speak(clip: string, onStart?: () => void) {
    const { audio, text } = narrationFor(clip);
    const who = speakerOf(clip, currentRound(latest.current).who);
    lastLine.current = clip;
    setLine({ text, who, clip });
    setAudioError(false);
    if (who !== 'narrator') stage.current?.say(who, audio, silentSeconds(text));
    // A line not recorded yet: it is shown, for as long as it would take to say it.
    if (!voiceOf(audio)) {
      stopAudio();
      onStart?.();
      return pause(silentSeconds(text));
    }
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

  async function react(state: PicnicState, heard?: () => void): Promise<void> {
    show(state);
    const alive = () => mounted.current && latest.current.id === state.id;
    const settle = () => {
      const next = settlePicnic(latest.current);
      if (next) show(next);
      return next;
    };
    const { who, need, part } = currentRound(state);
    const food = currentFood(state);
    if (state.busy === 'opening' || state.busy === 'asking') {
      if (state.busy === 'opening') {
        await pause(firstWait);
        if (!alive()) return;
      }
      setLine(undefined);
      stage.current?.needs(who, need);
      await pause(needPose);
      if (!alive()) return;
      await speak(gameClips.need(who, need));
      if (!alive()) return;
      if (state.busy === 'opening') {
        await speak(gameClips.yourTurn);
        if (!alive()) return;
      }
      settle();
    } else if (state.busy === 'refusing' && state.refused) {
      const moves = stage.current?.refuses(who, need, state.refused) ?? 0;
      await Promise.all([speak(gameClips.no(who), heard), pause(moves)]);
      if (alive()) settle();
    } else if (state.busy === 'accepting' && food) {
      // The narrator asks where it is as soon as it is there.
      const moves = stage.current?.accepts(who, food, part) ?? 0;
      await Promise.all([speak(gameClips.yes(who), heard), pause(moves)]);
      if (!alive()) return;
      await speak(gameClips.where(food));
      if (alive()) settle();
    } else if (state.busy === 'wrong' && state.said && food) {
      const moves = stage.current?.notThere(who, state.said, food, part) ?? 0;
      await Promise.all([speak(gameClips.not(who, state.said), heard), pause(moves)]);
      if (alive()) settle();
    } else if (state.busy === 'found' && food) {
      stage.current?.yesThere(food);
      await speak(gameClips.found(who, part), heard);
      if (!alive()) return;
      // They start on it while the narrator asks what they do.
      stage.current?.takes(who, food);
      await speak(gameClips.what(who));
      if (alive()) settle();
    } else if (state.busy === 'told' && food) {
      stage.current?.tells(who, food);
      await speak(gameClips.me(who, food), heard);
      if (!alive()) return;
      const { gone, end } = stage.current?.finishes(who, food) ?? { gone: 0, end: 0 };
      await pause(gone);
      if (!alive()) return;
      setFinished(`${state.id}:${state.round}`);
      await pause(end - gone);
      if (!alive()) return;
      const next = settle();
      if (next?.phase === 'finished')
        record({
          kind: 'engagement',
          contentId,
          sessionId: next.id,
          event: 'activity_complete',
          completedTurns: picnicRounds,
        });
      else if (next) return react(next);
    }
  }

  function startVisit() {
    if (startedAt.current !== undefined) return;
    startedAt.current = Date.now();
    record({ kind: 'engagement', contentId, sessionId: latest.current.id, event: 'activity_open' });
    void react(openPicnic(latest.current));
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

  // What she said, for the journal.
  function journal(current: PicnicState, command: PicnicCommand) {
    const { who, need, part } = currentRound(current);
    let term = tellLine(who, currentFood(current) ?? 'bread');
    let note = '';
    if (current.phase === 'offer') {
      const food = command.food as Food;
      term = offerLine(food);
      if (!guestAccepts(current, food)) note = ` · The guest was ${need}`;
    } else if (current.phase === 'find') {
      term = onPartLine(command.part!);
      if (command.part !== part) note = ` · It was on ${picnicParts[part]}`;
    }
    record({
      kind: 'assessment',
      lesson: chapter + 1,
      term,
      level:
        command.action === 'continue'
          ? 'not-yet'
          : command.action === 'helped' || current.hints > 0
            ? 'prompted'
            : 'independent',
      note: `Parent-observed · ${title}${note}`,
    });
  }

  function respond(command: PicnicCommand) {
    const current = latest.current;
    const next = advancePicnic(current, command);
    if (!next) {
      publish();
      return;
    }
    const acknowledge = (effect: 'screen' | 'sound') => {
      void send('response', { commandId: command.commandId, effect });
    };
    const heard = () => acknowledge('sound');
    if (command.action !== 'hint') journal(current, command);
    if (next.busy) void react(next, heard);
    else {
      show(next);
      if (next.model) void speak(next.model, heard);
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
    // The other two foods and the other drink, and the other guest first.
    show(newPicnic(crypto.randomUUID(), Math.random, latest.current));
    if (status === 'connected' && parentPresent) startVisit();
  }
  // The notice replays the line that could not be heard.
  function replayLine() {
    if (lastLine.current) void speak(lastLine.current);
  }
  // The round button asks again what she is answering.
  function askAgain() {
    const clip = picnicQuestion(latest.current);
    if (clip) void speak(clip);
  }

  const over = game.phase === 'finished';
  const { busy } = game;
  const eaten = over ? picnicRounds : game.round - (finished === `${game.id}:${game.round}` ? 0 : 1);
  const stars = (
    <div className="garden-stars" aria-label={`${eaten} sur ${picnicRounds}`}>
      {Array.from({ length: picnicRounds }, (_, i) => (
        <span key={i} className={i < eaten ? 'earned' : ''}>
          <Icon name="star" size={34} />
        </span>
      ))}
    </div>
  );

  if (over)
    return (
      <main className="speaking-game live-cafe garden-speaking picnic-live child-screen">
        <CafeHeader title={title} onBack={leave}>
          {/* The sound button's place, so that the title and the picture keep theirs. */}
          <span className="round" style={{ visibility: 'hidden' }} aria-hidden="true" />
        </CafeHeader>
        {stars}
        <div className="picnic-live-stage">
          <PicnicScene
            key={`${game.id}-finale`}
            state={game}
            label="Milo et la souris dansent : le pique-nique est fini"
            finale
          />
        </div>
        <div className="picnic-live-finale">
          <h2>Bravo ! Le pique-nique est fini !</h2>
          <button className="primary picnic-live-again" onClick={replay}>
            <Icon name="refresh" /> Encore !
          </button>
        </div>
      </main>
    );

  if (status !== 'connected' || !parentPresent)
    return <CafeWaiting title={title} unavailable={status === 'unavailable'} onBack={leave} />;

  const yourTurn = line?.clip === gameClips.yourTurn;
  return (
    <main className="speaking-game live-cafe garden-speaking picnic-live child-screen">
      <CafeHeader
        title={title}
        onBack={leave}
        narrator={line?.who === 'narrator' && !yourTurn && <p className="narrator-line">{line.text}</p>}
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
          disabled={!picnicQuestion(game)}
        >
          <Icon name="sound" />
        </button>
      </CafeHeader>
      {stars}
      <div className="picnic-live-stage">
        <PicnicScene
          key={game.id}
          stage={stage}
          state={game}
          label={`Milo et la souris pique-niquent dans le jardin : ${eaten} sur ${picnicRounds}`}
        />
        {line && line.who !== 'narrator' && (
          <div
            className={`speech-paper picnic-live-bubble picnic-live-bubble-${line.who}`}
            aria-live="polite"
          >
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
