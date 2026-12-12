import { useEffect, useRef, useState } from 'react';
import { cafeFoods, cheers, snackSounds } from '../content/cafe';
import { narrationFor } from '../content/narration';
import {
  isOddity,
  oddities,
  serviceOffer,
  serviceScenes,
  servingNeed,
  type Need,
  type Serving,
} from '../content/session3';
import { foods, type Food } from '../content/week1';
import { playAudio, stopAudio, useHeldAudio } from '../lib/audio';
import { useCafeAccount, useCafeChannel } from '../lib/liveCafe';
import {
  actionOf,
  advanceService,
  customerOf,
  isServiceCommand,
  newService,
  openService,
  serviceQuestion,
  serviceRounds,
  settleService,
  type Customer,
  type ServiceCommand,
  type ServiceState,
} from '../lib/liveService';
import { activityKey } from '../lib/progression';
import { record } from '../lib/store';
import { FoodArt, MiloApron } from './Art';
import { CafeHeader, CafeSignIn, CafeWaiting } from './CafeShell';
import { CafeSnackPlate } from './CafeSnackPlate';
import { Icon } from './Icon';
import { ServingArt } from './OddArt';
import { MiloFigure, MouseFigure } from './rig/Figures';
import { miloActs, mouseActs } from './rig/acts';
import { BittenFood, mouseFood, mouseNeedActs, waiterActs } from './rig/needActs';
import { ServiceArt } from './ServiceArt';

const contentId = activityKey(2, 'mission', 'speaking');
const titles = { 1: 'À toi de servir !', 2: 'À toi de commander !' };

function textOf(clip: string) {
  return narrationFor(clip).text;
}
function voice(who: Customer['who'], line: 'hungry' | 'thirsty' | 'yes' | 'no' | 'eating' | 'drinking') {
  return `${who === 'mouse' ? 'mouse' : 's3'}-${line}`;
}
function labelOf(item: Serving) {
  return isOddity(item) ? oddities[item].label : foods[item].label;
}
function soundOf(item: Serving) {
  if (!isOddity(item)) return snackSounds[item];
  return servingNeed(item) === 'thirsty' ? 'cafe-snack-sip' : 'cafe-snack-crunch';
}
const pause = (ms: number) => new Promise<void>(resolve => setTimeout(resolve, ms));

export function ServiceSpeaking({ onHome }: { onHome: () => void }) {
  const owner = useCafeAccount();
  if (owner) return <ConnectedService key={owner} owner={owner} onHome={onHome} />;
  return <CafeSignIn title={titles[1]} onBack={onHome} />;
}

// The customer in part one, Milo the waiter in part two. Each is one puppet that goes
// from one act to the next as the visit moves on.
function Figure({ cafe, eating }: { cafe: ServiceState; eating: boolean }) {
  const { busy } = cafe;
  const frame = (figure: React.ReactNode, className = '') => (
    <svg className={`service-figure ${className}`} viewBox="38 0 246 203" aria-hidden="true">
      {figure}
    </svg>
  );
  if (cafe.part === 2) {
    const act =
      busy === 'praising'
        ? miloActs.cheer
        : busy === 'rejecting'
          ? waiterActs.yuck
          : busy === 'refusing'
            ? waiterActs.sorry
            : cafe.phase === 'answer'
              ? waiterActs.ask
              : cafe.phase === 'action'
                ? miloActs.happy
                : cafe.phase === 'need'
                  ? miloActs.wave
                  : miloActs.idle;
    return frame(<MiloFigure act={act} x={48} y={0} width={184} height={201} />);
  }
  const customer = customerOf(cafe);
  const refusing = busy === 'refusing';
  if (customer.who === 'mouse')
    return (
      <svg className="service-figure service-mouse" viewBox="-14 -6 168 160" aria-hidden="true">
        <MouseFigure
          act={
            refusing
              ? mouseActs.refuse
              : eating
                ? mouseNeedActs.eat
                : busy === 'accepting'
                  ? mouseActs.cheer
                  : mouseActs.idle
          }
          held={<BittenFood food="cheese" {...mouseFood} />}
          x={0}
          y={0}
          width={140}
          height={150}
        />
      </svg>
    );
  // Milo the customer: hungry or thirsty, he says no thank you, yes please, and eats or
  // drinks what he is given.
  const served = eating && cafe.food && !isOddity(cafe.food) ? cafe.food : undefined;
  return frame(
    <ServiceArt
      bare
      customer
      speaks
      scene={served ? actionOf(served) : customer.need}
      food={served}
      answer={served ? undefined : refusing ? 'no' : busy === 'accepting' ? 'yes' : undefined}
      x={0}
      y={0}
      width={300}
      height={252}
    />,
  );
}

// Whoever wears the apron serves. Milo hands it to her at the start and takes it back
// when the roles swap.
function Handover({ title, giving }: { title: string; giving: boolean }) {
  return (
    <div className="service-swap" role="status">
      <h2>
        {!giving && <Icon name="refresh" size={44} />} {title}
      </h2>
      <svg viewBox="0 0 320 350" aria-hidden="true">
        <MiloFigure act={miloActs.cheer} outfit="none" />
        <g className={giving ? 'service-apron-given' : 'service-apron-back'}>
          <MiloApron />
        </g>
      </svg>
    </div>
  );
}

function ConnectedService({ owner, onHome }: { owner: string; onHome: () => void }) {
  const [cafe, setCafe] = useState(() => newService(crypto.randomUUID()));
  const latest = useRef(cafe);
  const [leftovers, setLeftovers] = useState<Food[]>([]);
  const [speech, setSpeech] = useState('');
  // A hint from the narrator, who speaks from off-stage rather than in a bubble.
  const [narration, setNarration] = useState('');
  // A bite or a sip is being taken: the plate and the customer show it.
  const [eating, setEating] = useState(false);
  const [audioError, setAudioError] = useState(false);
  const [parentPresent, setParentPresent] = useState(false);
  const [player] = useState(() => new Audio());
  useHeldAudio([
    ...['hungry', 'thirsty', 'yes', 'no', 'eating', 'drinking'].flatMap(line => [
      `s3-${line}`,
      `mouse-${line}`,
      `narrator-${line}`,
    ]),
    ...[...Object.keys(foods), ...Object.keys(oddities)].flatMap(item => [
      `s3-offer-${item}`,
      `narrator-offer-${item}`,
      `cafe-menu-${item}`,
    ]),
    ...[
      'narrator-offer-starter',
      'narrator-have-starter',
      'narrator-answer-starter',
      'narrator-action-starter',
    ],
    ...['s3-ask-need', 's3-serve-turn', 's3-swap'],
    ...['s2-voila', 's3-ask-doing', 's3-berk', 'mouse-request-cheese', 'cafe-snack-sip', 'cafe-snack-crunch'],
    ...cheers,
    ...Object.values(snackSounds),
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
    if (event === 'command' && startedAt.current !== undefined && isServiceCommand(payload)) respond(payload);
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

  function show(next: ServiceState) {
    latest.current = next;
    setCafe(next);
    publish();
  }

  // Say a line and resolve when it ends, fails, or is cut short by another sound.
  function speak(clip: string, onStart?: () => void) {
    const text = textOf(clip);
    lastLine.current = clip;
    if (clip.startsWith('narrator-')) setNarration(text);
    else {
      setSpeech(text);
      setNarration('');
    }
    setAudioError(false);
    return new Promise<void>(resolve => {
      const timer = setTimeout(resolve, 6000);
      const finish = () => {
        clearTimeout(timer);
        resolve();
      };
      playAudio(
        clip,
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
  // A word she can tap to hear: it leaves Milo's line in place.
  function hear(clip: string) {
    setAudioError(false);
    playAudio(clip, textOf(clip), undefined, () => setAudioError(true), undefined, player);
  }
  // The bite or sip is heard on its own before anyone speaks.
  async function taste(item: Serving, then: string, onStart?: () => void) {
    setEating(true);
    playAudio(soundOf(item), '', undefined, undefined, onStart, player);
    await pause(750);
    if (mounted.current) await Promise.all([speak(then, onStart), pause(700)]);
  }

  // Play the reaction to what the parent heard, then move the visit on.
  async function react(state: ServiceState, heard?: () => void): Promise<void> {
    show(state);
    const alive = () => mounted.current && latest.current.id === state.id;
    const settle = () => {
      const next = settleService(latest.current);
      if (next) show(next);
      return next;
    };
    const askNeed = () => say('s3-ask-need');

    if (state.part === 1) {
      const { who } = customerOf(state);
      if (state.busy === 'opening') {
        await Promise.all([speak('s3-serve-turn', heard), pause(2600)]);
        if (!alive()) return;
        const next = settle();
        if (next) say(voice(customerOf(next).who, next.need!));
        return;
      }
      if (state.busy === 'refusing') {
        await Promise.all([speak(voice(who, 'no'), heard), pause(1100)]);
        if (!alive()) return;
        const next = settle();
        // After every second refusal the customer says again what they would like.
        if (next && next.declined.length % 2 === 0)
          say(who === 'mouse' ? 'mouse-request-cheese' : voice(who, next.need!));
        return;
      }
      const food = state.food as Food;
      await speak(voice(who, 'yes'), heard);
      if (!alive()) return;
      await taste(food, voice(who, actionOf(food)));
      if (!alive()) return;
      setLeftovers(items => [...items, food]);
      setEating(false);
      const next = settle();
      if (next?.busy === 'swapping') return react(next);
      if (next) say(voice(customerOf(next).who, next.need!));
      return;
    }

    if (state.busy === 'swapping') {
      await Promise.all([speak('s3-swap', heard), pause(2400)]);
      if (!alive()) return;
      setLeftovers([]);
      settle();
      askNeed();
    } else if (state.busy === 'refusing') {
      await pause(900);
      if (!alive()) return;
      const next = settle();
      if (next) return react(next, heard);
    } else if (state.busy === 'offering') {
      await speak(`s3-offer-${state.food}`, heard);
      if (alive()) settle();
    } else if (state.busy === 'serving') {
      await speak('s2-voila', heard);
      if (!alive()) return;
      await speak('s3-ask-doing');
      if (alive()) settle();
    } else if (state.busy === 'praising') {
      const food = state.food as Food;
      await taste(food, cheers[state.round - 1], heard);
      if (!alive()) return;
      setLeftovers(items => [...items, food]);
      setEating(false);
      const next = settle();
      if (next?.phase === 'finished')
        record({
          kind: 'engagement',
          contentId,
          sessionId: next.id,
          event: 'activity_complete',
          completedTurns: serviceRounds * 2,
        });
      else askNeed();
    } else if (state.busy === 'rejecting') {
      await taste(state.declined[state.declined.length - 1], 's3-berk', heard);
      if (!alive()) return;
      setEating(false);
      const next = settle();
      if (next) return react(next);
    }
  }

  function startVisit() {
    if (startedAt.current !== undefined) return;
    startedAt.current = Date.now();
    record({ kind: 'engagement', contentId, sessionId: latest.current.id, event: 'activity_open' });
    void react(openService(latest.current));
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

  function respond(command: ServiceCommand) {
    const current = latest.current;
    const next = advanceService(current, command);
    if (!next) {
      publish();
      return;
    }
    const acknowledge = (effect: 'screen' | 'sound') => {
      void send('response', { commandId: command.commandId, effect });
    };
    const heard = () => acknowledge('sound');
    if (command.action !== 'hint')
      record({
        kind: 'assessment',
        lesson: 3,
        term:
          current.phase === 'offer'
            ? serviceOffer(command.food!)
            : current.phase === 'need'
              ? serviceScenes[command.need!].text
              : current.phase === 'answer'
                ? textOf(`s3-${command.answer}`)
                : serviceScenes[actionOf(current.food!)].text,
        level:
          command.action === 'continue'
            ? 'not-yet'
            : command.action === 'helped' || current.hints > 0
              ? 'prompted'
              : 'independent',
        note: `Parent-observed · ${titles[current.part]}`,
      });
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

  function replayVisit() {
    closeVisit();
    setLeftovers([]);
    setEating(false);
    setSpeech('');
    show(newService(crypto.randomUUID()));
    if (status === 'connected' && parentPresent) startVisit();
  }
  // The notice replays the line that could not be heard; the round button, what she is
  // answering.
  function replayLine() {
    if (lastLine.current) say(lastLine.current);
  }
  function askAgain() {
    const clip = serviceQuestion(latest.current);
    if (clip) say(clip);
  }

  const { busy } = cafe;
  const partOne = cafe.part === 1;
  const title = titles[cafe.part];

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

  if (busy === 'opening' || busy === 'swapping')
    return (
      <main className="speaking-game live-cafe child-screen">
        <CafeHeader title={title} onBack={leave} />
        <Handover title={busy === 'opening' ? titles[1] : 'On échange !'} giving={busy === 'opening'} />
      </main>
    );

  const last = cafe.declined[cafe.declined.length - 1];
  const onPlate: Serving | null = partOne
    ? busy
      ? cafe.food
      : null
    : busy === 'rejecting'
      ? last
      : cafe.phase === 'action'
        ? cafe.food
        : null;
  const exit = partOne
    ? busy === 'refusing'
      ? 'refused'
      : eating
        ? 'taken'
        : undefined
    : busy === 'rejecting' && eating
      ? 'spat'
      : undefined;
  // What Milo the waiter is holding out; a refused offer is whisked away.
  const offered: Serving | null =
    !partOne && cafe.phase === 'answer' ? (busy === 'refusing' ? last : cafe.food) : null;
  const plateOwner = partOne
    ? customerOf(cafe).who === 'mouse'
      ? 'L’assiette de la souris'
      : 'L’assiette de Milo'
    : 'Mon assiette';

  const header = (
    <CafeHeader
      title={title}
      onBack={leave}
      narrator={narration && !busy && <p className="narrator-line">{narration}</p>}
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
        disabled={!serviceQuestion(cafe)}
      >
        <Icon name="sound" />
      </button>
    </CafeHeader>
  );
  const bubble = speech && (
    <div className="speech-paper" aria-live="polite">
      <p>{speech}</p>
    </div>
  );
  const plate = (
    <CafeSnackPlate
      food={onPlate}
      served={leftovers}
      collecting={eating && (busy === 'accepting' || busy === 'praising')}
      exit={exit}
    />
  );
  const turn = (
    <p className="cafe-speaking-turn" style={busy ? { visibility: 'hidden' } : undefined}>
      <Icon name="speak" size={52} /> À toi de parler !
    </p>
  );

  // Part one: the customer sits at the table behind his plate, and her tray of
  // things to offer is in front of her, next to the apron Milo gave her.
  if (partOne)
    return (
      <main className="speaking-game live-cafe live-service service-serving child-screen">
        {header}
        <div className="service-guest">
          <Figure cafe={cafe} eating={eating} />
          {bubble}
        </div>
        <div className="cafe-speaking-place">
          {plate}
          <div className="cafe-speaking-caption">
            <span aria-live="polite">{onPlate ? labelOf(onPlate) : plateOwner}</span>
          </div>
        </div>
        <div className="service-station">
          <svg className="service-apron" viewBox="92 176 136 150" role="img" aria-label="Ton tablier">
            <MiloApron />
          </svg>
          <div
            className="speaking-foods six-foods cafe-vocabulary"
            role="group"
            aria-label="Ton plateau : touche un aliment pour entendre son nom"
          >
            {cafeFoods.map(food => (
              <button
                key={food}
                className={cafe.declined.includes(food) ? 'service-declined' : undefined}
                aria-label={`Écouter : ${foods[food].label}`}
                disabled={!!busy}
                onClick={() => hear(`cafe-menu-${food}`)}
              >
                <FoodArt food={food} />
                <Icon name="sound" size={18} />
              </button>
            ))}
          </div>
          {turn}
        </div>
      </main>
    );

  return (
    <main className="speaking-game live-cafe live-service child-screen">
      {header}
      <div className="cafe-speaking-table">
        <Figure cafe={cafe} eating={eating} />
        <div className="cafe-speaking-menu">
          {bubble}
          {cafe.phase === 'need' && (
            <div className="service-needs" role="group" aria-label="Écouter : j’ai faim, j’ai soif">
              {(['hungry', 'thirsty'] as Need[]).map(need => (
                <button
                  key={need}
                  aria-label={`Écouter : ${serviceScenes[need].text}`}
                  disabled={!!busy}
                  onClick={() => hear(`s3-${need}`)}
                >
                  <ServiceArt scene={need} />
                  <Icon name="sound" size={18} />
                </button>
              ))}
            </div>
          )}
          {offered && (
            <div
              key={offered}
              className={`service-offer${busy === 'refusing' ? ' leaving' : ''}`}
              role="img"
              aria-label={labelOf(offered)}
            >
              <ServingArt item={offered} />
            </div>
          )}
        </div>
      </div>
      <div className="cafe-speaking-place">
        {plate}
        <div className="cafe-speaking-caption">
          {/* Hidden rather than taken away, so that the plate above stays where it is. */}
          <p className="cafe-speaking-turn" style={busy ? { visibility: 'hidden' } : undefined}>
            <Icon name="speak" size={52} /> À toi de parler !
          </p>
          <span aria-live="polite">{onPlate ? labelOf(onPlate) : plateOwner}</span>
        </div>
      </div>
    </main>
  );
}
