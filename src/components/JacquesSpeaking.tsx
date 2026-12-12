import { useEffect, useRef, useState, type ReactNode } from 'react';
import { chapters } from '../content/chapters';
import type { Mover } from '../content/garden';
import {
  caughtClip,
  jacquesGameClips,
  jacquesTimes,
  meClip,
  oopsClip,
  other,
  paceOf,
  reminderWords,
} from '../content/jacquesGame';
import { narrationFor } from '../content/narration';
import { bodyWords, touchClips, verbs, type Up } from '../content/touch';
import { playAudio, stopAudio, useHeldAudio } from '../lib/audio';
import { useCafeAccount, useCafeChannel } from '../lib/liveCafe';
import {
  advanceJacques,
  isJacquesCommand,
  newJacques,
  openJacques,
  saidLine,
  settleJacques,
  type JacquesCommand,
  type JacquesState,
} from '../lib/liveJacques';
import { activityKey } from '../lib/progression';
import { record } from '../lib/store';
import { CafeHeader, CafeSignIn, CafeWaiting } from './CafeShell';
import { Icon } from './Icon';
import { miloStageAct, mouseStageAct, type StageAct } from './rig/touchActs';
import { partPictures, TouchMilo, TouchMouse, verbPictures } from './TouchArt';

const chapter = chapters.findIndex(each => each.id === 'jacques');
const contentId = activityKey(chapter, 'mission', 'speaking');
const title = 'Jacques a dit';
const pause = (seconds: number) => new Promise<void>(resolve => setTimeout(resolve, seconds * 1000));
// After this many orders the game counts as played once (the chapter card then offers to
// play it again); she can go on for as long as she likes.
const playedAfter = 3;
const yourTurnClip = 'narrator-your-turn';

type Acts = Record<Mover, StageAct>;
const standingActs = (raised: Record<Mover, Up[]>): Acts => ({
  milo: { kind: 'stand', raised: raised.milo },
  mouse: { kind: 'stand', raised: raised.mouse },
});
// The same act for one and another for the other.
const actsOf = (who: Mover, mine: StageAct, theirs: StageAct) =>
  (who === 'milo' ? { milo: mine, mouse: theirs } : { milo: theirs, mouse: mine }) as Acts;

export function JacquesSpeaking({ onHome }: { onHome: () => void }) {
  const owner = useCafeAccount();
  if (owner) return <ConnectedJacques key={owner} owner={owner} onHome={onHome} />;
  return <CafeSignIn title={title} onBack={onHome} />;
}

function ConnectedJacques({ owner, onHome }: { owner: string; onHome: () => void }) {
  const [game, setGame] = useState(() => newJacques(crypto.randomUUID()));
  const latest = useRef(game);
  const [acts, setActs] = useState<Acts>(() => standingActs(game.raised));
  // What is being said, and by whom: the narrator from off-stage, or Milo or the mouse in
  // a bubble above them.
  const [line, setLine] = useState<{ text: string; who: Mover | 'narrator'; clip: string }>();
  const [audioError, setAudioError] = useState(false);
  const [parentPresent, setParentPresent] = useState(false);
  const [player] = useState(() => new Audio());
  useHeldAudio(jacquesGameClips());
  const parentTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const startedAt = useRef<number | undefined>(undefined);
  const lastLine = useRef<{ clip: string; who: Mover | 'narrator' } | undefined>(undefined);
  const mounted = useRef(true);
  const played = useRef(false);

  const { status, send } = useCafeChannel(owner, (event, payload) => {
    if (event === 'request-state') {
      clearTimeout(parentTimer.current);
      startVisit();
      setParentPresent(true);
      parentTimer.current = setTimeout(() => setParentPresent(false), 8500);
      publish();
    }
    if (event === 'command' && startedAt.current !== undefined && isJacquesCommand(payload)) respond(payload);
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

  function show(next: JacquesState) {
    latest.current = next;
    setGame(next);
    publish();
  }

  // Say a line and resolve when it ends, fails, or is cut short by another sound.
  function speak(clip: string, who: Mover | 'narrator', onStart?: () => void) {
    const { audio, text } = narrationFor(clip);
    lastLine.current = { clip, who };
    setLine({ text, who, clip });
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
  // A line of Milo's or the mouse's: the picture takes at least `seconds` over it, even
  // when its clip is late or not recorded yet.
  function says(who: Mover, clip: string, seconds: number, heard?: () => void) {
    return Promise.all([speak(clip, who, heard), pause(seconds)]);
  }

  async function react(state: JacquesState, heard?: () => void): Promise<void> {
    show(state);
    const alive = () => mounted.current && latest.current.id === state.id;
    const settle = () => {
      const next = settleJacques(latest.current);
      if (next) {
        show(next);
        setActs(standingActs(next.raised));
        setLine(undefined);
      }
      return next;
    };
    const { raised } = state;
    if (state.busy === 'opening') {
      setActs({
        milo: { kind: 'hello', raised: raised.milo },
        mouse: { kind: 'hello', raised: raised.mouse },
      });
      await pause(jacquesTimes.hello);
      if (!alive()) return;
      setActs(standingActs(raised));
      await speak(yourTurnClip, 'narrator', heard);
      if (alive()) settle();
      return;
    }
    if (!state.order) return;
    const { gesture, by } = state.order;
    const pace = paceOf(gesture);
    const times = jacquesTimes;
    if (state.busy === 'both') {
      // Both do it; once the paw is on the part, one says what they do.
      setActs({
        milo: { kind: 'do', gesture, raised: raised.milo },
        mouse: { kind: 'do', gesture, raised: raised.mouse },
      });
      await pause(times.lead[pace]);
      if (!alive()) return;
      await Promise.all([
        says(by, meClip(by, gesture), times.line.me, heard),
        pause(times.gesture[pace] - times.lead[pace]),
      ]);
      if (!alive()) return;
    } else {
      // Only one does it, while the other stands still, arms folded…
      const watcher = other(by);
      setActs(
        actsOf(by, { kind: 'do', gesture, raised: raised[by] }, { kind: 'wait', raised: raised[watcher] }),
      );
      await pause(times.slip[pace]);
      if (!alive()) return;
      // …who points and laughs: « Jacques n’a pas dit ! ». The one who moved freezes.
      setActs(
        actsOf(
          by,
          { kind: 'caught', gesture, raised: raised[by] },
          { kind: 'laugh', raised: raised[watcher] },
        ),
      );
      await says(watcher, caughtClip(watcher), times.line.caught, heard);
      if (!alive()) return;
      // Caught: paws over the eyes, red cheeks, « Oups ! », and a guilty shrug.
      setActs(actsOf(by, { kind: 'hide', raised: raised[by] }, { kind: 'laugh', raised: raised[watcher] }));
      setLine(undefined);
      await pause(times.hide);
      if (!alive()) return;
      await says(by, oopsClip(by), times.line.oops);
      if (!alive()) return;
      setActs(actsOf(by, { kind: 'shrug', raised: raised[by] }, { kind: 'stand', raised: raised[watcher] }));
      await pause(times.shrug);
      if (!alive()) return;
    }
    const next = settle();
    if (next && next.orders >= playedAfter && !played.current) {
      played.current = true;
      record({
        kind: 'engagement',
        contentId,
        sessionId: next.id,
        event: 'activity_complete',
        completedTurns: next.orders,
      });
    }
  }

  function startVisit() {
    if (startedAt.current !== undefined) return;
    startedAt.current = Date.now();
    record({ kind: 'engagement', contentId, sessionId: latest.current.id, event: 'activity_open' });
    void react(openJacques(latest.current));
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
      completedTurns: latest.current.orders,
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
    // The visit closes when the game does.
  }, []);

  function respond(command: JacquesCommand) {
    const current = latest.current;
    const next = advanceJacques(current, command);
    if (!next) {
      publish();
      return;
    }
    const acknowledge = (effect: 'screen' | 'sound') => {
      void send('response', { commandId: command.commandId, effect });
    };
    const heard = () => acknowledge('sound');
    if (command.action !== 'hint' && command.gesture) {
      const jacques = command.jacques !== false;
      record({
        kind: 'assessment',
        lesson: chapter + 1,
        term: saidLine(command.gesture, jacques),
        level:
          command.action === 'continue'
            ? 'not-yet'
            : command.action === 'helped' || current.hints > 0
              ? 'prompted'
              : 'independent',
        note: `Parent-observed · ${title}${jacques ? '' : ' · without « Jacques a dit »'}`,
      });
    }
    if (next.busy) void react(next, heard);
    else {
      show(next);
      if (next.model) void speak(next.model, 'narrator', heard);
    }
    requestAnimationFrame(() => requestAnimationFrame(() => acknowledge('screen')));
  }

  function leave() {
    void send('closed', { id: latest.current.id });
    onHome();
  }
  function replayLine() {
    if (lastLine.current) void speak(lastLine.current.clip, lastLine.current.who);
  }

  if (status !== 'connected' || !parentPresent)
    return <CafeWaiting title={title} unavailable={status === 'unavailable'} onBack={leave} />;

  const { busy } = game;
  const bubble = line && line.who !== 'narrator' ? line : undefined;
  // « À toi de parler ! » is written once, at the bottom, and shows while the narrator says it.
  const yourTurn = line?.clip === yourTurnClip;
  return (
    <main className="speaking-game live-cafe garden-speaking jacques-speaking child-screen">
      <CafeHeader
        title={title}
        onBack={leave}
        narrator={
          line?.who === 'narrator' && !yourTurn ? (
            <p className="narrator-line">{line.text}</p>
          ) : (
            !bubble &&
            game.orders === 0 && (
              // Before her first order, for the grown-up: the iPad stands up so that she can play.
              <p className="jacques-setup">Mets la tablette debout. C’est toi, Jacques !</p>
            )
          )
        }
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
          onClick={replayLine}
          disabled={!!busy || !lastLine.current}
        >
          <Icon name="sound" />
        </button>
      </CafeHeader>
      {/* The verbs on her left and the words of the body on her right, out of the way of
          Milo and the mouse; a row of each kind (touch, up and down, the face, the moves). */}
      <div className="jacques-play">
        <Reminder
          words={reminderWords.verbs.map(verb => ({
            key: verb,
            label: verbs[verb].word,
            picture: verbPictures[verb],
            clip: touchClips.verb(verb),
          }))}
          disabled={!!busy}
          onSay={clip => void speak(clip, 'narrator')}
          label="Les gestes"
        />
        <div className="jacques-stage">
          <svg
            className="jacques-scene"
            viewBox="0 -110 720 530"
            role="img"
            aria-label="Milo et la souris, côte à côte, attendent ce que dit Jacques"
          >
            <ellipse cx="200" cy="388" rx="132" ry="15" fill="#65885C" opacity=".25" />
            <ellipse cx="533" cy="388" rx="80" ry="10" fill="#65885C" opacity=".25" />
            <TouchMilo act={miloStageAct(acts.milo)} x={40} y={40} width={320} height={350} />
            <TouchMouse act={mouseStageAct(acts.mouse)} x={430} y={168} width={204} height={218} />
          </svg>
          {bubble && (
            <div className={`speech-paper jacques-says jacques-says-${bubble.who}`} aria-live="polite">
              <p>{bubble.text}</p>
            </div>
          )}
        </div>
        <Reminder
          words={reminderWords.parts.map(part => ({
            key: part,
            label: bodyWords[part],
            picture: partPictures[part],
            clip: touchClips.part(part),
          }))}
          disabled={!!busy}
          onSay={clip => void speak(clip, 'narrator')}
          label="Le corps"
        />
      </div>
      <div className="jacques-bottom">
        <p className="cafe-speaking-turn" style={busy && !yourTurn ? { visibility: 'hidden' } : undefined}>
          <Icon name="speak" size={52} /> À toi de parler !
        </p>
      </div>
    </main>
  );
}

// Little pictures she can touch to hear the narrator say the word, three to a row.
function Reminder({
  words,
  disabled,
  onSay,
  label,
}: {
  words: { key: string; label: string; picture: ReactNode; clip: string }[];
  disabled: boolean;
  onSay: (clip: string) => void;
  label: string;
}) {
  return (
    <div className="jacques-reminder" role="group" aria-label={label}>
      {words.map(word => (
        <button key={word.key} aria-label={word.label} disabled={disabled} onClick={() => onSay(word.clip)}>
          <svg viewBox="0 0 64 64" aria-hidden="true">
            {word.picture}
          </svg>
        </button>
      ))}
    </div>
  );
}
