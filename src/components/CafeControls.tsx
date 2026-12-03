import { useEffect, useRef, useState } from 'react';
import { cafeFoods } from '../content/cafe';
import { have } from '../content/session2';
import { isOddity, serviceOffer, serviceScenes, type Need } from '../content/session3';
import { foods, type Food } from '../content/week1';
import { isCafeState, useCafeChannel, type CafeAction, type CafeState } from '../lib/liveCafe';
import {
  actionOf,
  customerAccepts,
  customerOf,
  isServiceState,
  serviceRounds,
  type ServiceAnswer,
  type ServiceState,
} from '../lib/liveService';
import { describe, speakingMoves, type Move } from '../content/garden';
import { currentMove, isMovesState, moveRounds, type MovesState } from '../lib/liveMoves';
import { FoodArt } from './Art';
import { MoveFigure } from './GardenArt';
import { Icon } from './Icon';
import { ServingArt } from './OddArt';

// What the parent heard: the food, the need or the answer, depending on the turn.
type Heard = { food?: Food; need?: Need; answer?: ServiceAnswer; move?: Move };

// How a tap on what she said is counted. One tap does it: the parent changes this first
// only when she needed help, or to hear the whole phrase instead.
type Mode = 'approve' | 'helped' | 'continue' | 'hint';
const ways: [Mode, string][] = [
  ['approve', 'By herself'],
  ['helped', 'With help'],
  ['continue', 'Not yet'],
];

function TapOptions({
  mode,
  onMode,
  hints,
  starter,
  onStarter,
  disabled,
}: {
  mode: Mode;
  onMode: (mode: Mode) => void;
  hints: number;
  // The first hint is a sentence starter, which needs no choice.
  starter: boolean;
  onStarter: () => void;
  disabled: boolean;
}) {
  const startsNow = starter && hints === 0;
  return (
    <div className="cafe-parent-actions">
      <div className="cafe-parent-how" role="radiogroup" aria-label="How she said it">
        {ways.map(([way, label]) => (
          <button
            key={way}
            role="radio"
            aria-checked={mode === way}
            disabled={disabled}
            onClick={() => onMode(way)}
          >
            {label}
          </button>
        ))}
      </div>
      <button
        className="secondary"
        aria-pressed={startsNow ? undefined : mode === 'hint'}
        disabled={disabled || hints === 2}
        onClick={() => (startsNow ? onStarter() : onMode(mode === 'hint' ? 'approve' : 'hint'))}
      >
        <Icon name="sound" size={20} />
        {startsNow ? 'Give a starter' : 'Play the whole phrase'}
      </button>
    </div>
  );
}

function CafeControls({
  cafe,
  onAction,
  disabled = false,
}: {
  cafe: CafeState;
  onAction: (action: CafeAction, heard?: Heard) => void;
  disabled?: boolean;
}) {
  const [mode, setMode] = useState<Mode>('approve');
  const { food, hints } = cafe;
  if (cafe.phase === 'order')
    return (
      <>
        <p>
          {mode === 'hint'
            ? 'Tap the food whose phrase Milo should say.'
            : 'Listen to her order, then tap it: Milo serves it at once.'}
        </p>
        <div
          className={`cafe-parent-menu${mode === 'hint' ? ' modelling' : ''}`}
          role="group"
          aria-label={mode === 'hint' ? 'Choose the phrase to play' : 'Serve what she ordered'}
        >
          {cafeFoods.map(item => (
            <button
              key={item}
              disabled={disabled}
              lang="fr"
              onClick={() => {
                onAction(mode, { food: item });
                setMode('approve');
              }}
            >
              <FoodArt food={item} />
              <span>{foods[item].label}</span>
            </button>
          ))}
        </div>
        <TapOptions
          mode={mode}
          onMode={setMode}
          hints={hints}
          starter
          onStarter={() => onAction('hint')}
          disabled={disabled}
        />
      </>
    );
  return (
    <>
      {food && (
        <div className="cafe-order-ticket">
          <FoodArt food={food} />
          <div>
            <span>On her plate</span>
            <strong lang="fr">{have(food)}</strong>
          </div>
        </div>
      )}
      <div className="cafe-parent-actions">
        <button className="primary" disabled={disabled || !food} onClick={() => onAction('approve')}>
          <Icon name="check" size={20} />
          Next order
        </button>
        <button className="secondary" disabled={disabled || hints === 2} onClick={() => onAction('hint')}>
          <Icon name="sound" size={20} />
          {hints === 0 ? 'Give a starter' : 'Play the whole phrase'}
        </button>
        <button className="secondary" disabled={disabled || !food} onClick={() => onAction('helped')}>
          Next with help
        </button>
        <button className="text-button" disabled={disabled || !food} onClick={() => onAction('continue')}>
          Move on
        </button>
      </div>
    </>
  );
}

const answers: Record<ServiceAnswer, string> = { yes: 'Oui, s’il te plaît.', no: 'Non, merci.' };

// Chapter 3: she serves three customers, then orders three snacks herself.
function ServiceControls({
  cafe,
  onAction,
  disabled,
}: {
  cafe: ServiceState;
  onAction: (action: CafeAction, heard?: Heard) => void;
  disabled: boolean;
}) {
  const [mode, setMode] = useState<Mode>('approve');
  const { phase, food, hints } = cafe;
  const customer = customerOf(cafe);
  const name = customer.who === 'mouse' ? 'The mouse' : 'Milo';
  const modelling = mode === 'hint';
  // One tap on what she said: it counts, Milo reacts, and the game moves on.
  const tap = (heard: Heard) => {
    onAction(mode, heard);
    setMode('approve');
  };
  const menu = modelling ? 'cafe-parent-menu modelling' : 'cafe-parent-menu';
  const options = (starter: boolean) => (
    <TapOptions
      mode={mode}
      onMode={setMode}
      hints={hints}
      starter={starter}
      onStarter={() => onAction('hint')}
      disabled={disabled}
    />
  );
  return (
    <>
      <p>
        <strong>
          {cafe.part === 1
            ? `Part 1 · She is the waiter · customer ${cafe.round} of ${serviceRounds}`
            : `Part 2 · She is the customer · snack ${cafe.round} of ${serviceRounds}`}
        </strong>
      </p>
      {phase === 'offer' && (
        <>
          <p>
            {name} says <span lang="fr">« {serviceScenes[customer.need].text} »</span>
            {customer.who === 'mouse' && ' and only wants cheese.'}{' '}
            {modelling
              ? 'Tap the food whose offer Milo should say.'
              : `Tap what she offers. ${name} says yes to the ones with a tick, and no to the others.`}
          </p>
          <div
            className={menu}
            role="group"
            aria-label={modelling ? 'Choose the offer to play' : 'What she offered'}
          >
            {cafeFoods.map(item => (
              <button
                key={item}
                className={customerAccepts(customer, item) ? 'accepted' : undefined}
                disabled={disabled}
                lang="fr"
                onClick={() => tap({ food: item })}
              >
                <FoodArt food={item} />
                <span>{foods[item].label}</span>
                {customerAccepts(customer, item) && <Icon name="check" size={16} />}
              </button>
            ))}
          </div>
          {options(true)}
        </>
      )}
      {phase === 'need' && (
        <>
          <p>
            Milo asks <span lang="fr">« Tu as faim ou tu as soif ? »</span>{' '}
            {modelling ? 'Tap the answer Milo should say.' : 'Tap what she says.'}
          </p>
          <div
            className={menu}
            role="group"
            aria-label={modelling ? 'Choose the answer to play' : 'What she said'}
          >
            {(['hungry', 'thirsty'] as const).map(need => (
              <button key={need} disabled={disabled} lang="fr" onClick={() => tap({ need })}>
                <strong>{serviceScenes[need].text}</strong>
              </button>
            ))}
          </div>
          {options(true)}
        </>
      )}
      {(phase === 'answer' || phase === 'action') && food && (
        <div className="cafe-order-ticket">
          <ServingArt item={food} />
          <div>
            <span>
              {phase === 'action'
                ? 'On her plate. Milo asks « Que fais-tu ? » and she says'
                : isOddity(food)
                  ? 'Milo’s joke: if she says yes, she tastes it, « Berk ! », and he brings something else'
                  : 'Milo offers'}
            </span>
            <strong lang="fr">
              {phase === 'action' ? serviceScenes[actionOf(food)].text : serviceOffer(food)}
            </strong>
          </div>
        </div>
      )}
      {phase === 'answer' && (
        <>
          <p>{modelling ? 'Tap the answer Milo should say.' : 'Tap her answer.'}</p>
          <div
            className={menu}
            role="group"
            aria-label={modelling ? 'Choose the answer to play' : 'Her answer'}
          >
            {(['yes', 'no'] as const).map(answer => (
              <button key={answer} disabled={disabled} lang="fr" onClick={() => tap({ answer })}>
                <strong>{answers[answer]}</strong>
              </button>
            ))}
          </div>
          {options(false)}
        </>
      )}
      {phase === 'action' && (
        <div className="cafe-parent-actions">
          <button className="primary" disabled={disabled} onClick={() => onAction('approve')}>
            <Icon name="check" size={20} />
            She said it
          </button>
          <button className="secondary" disabled={disabled || hints === 2} onClick={() => onAction('hint')}>
            <Icon name="sound" size={20} />
            Play the whole phrase
          </button>
          <button className="secondary" disabled={disabled} onClick={() => onAction('helped')}>
            Said with help
          </button>
          <button className="text-button" disabled={disabled} onClick={() => onAction('continue')}>
            Not yet · move on
          </button>
        </div>
      )}
    </>
  );
}

// Garden chapter 1: Milo does a move and she says what he is doing.
function MovesControls({
  game,
  onAction,
  disabled,
}: {
  game: MovesState;
  onAction: (action: CafeAction, heard?: Heard) => void;
  disabled: boolean;
}) {
  const [mode, setMode] = useState<Mode>('approve');
  const doing = currentMove(game);
  const modelling = mode === 'hint';
  return (
    <>
      <p>
        <strong>
          Move {game.round} of {moveRounds} · Milo is doing{' '}
          <span lang="fr">« {describe({ who: 'milo', move: doing })} »</span>
        </strong>
      </p>
      <p>
        The narrator asks <span lang="fr">« Que fait Milo ? »</span>{' '}
        {modelling
          ? 'Tap the move whose sentence the narrator should say.'
          : 'Tap the move she says. If it is not his, Milo shows his move again and she tries once more.'}
      </p>
      {game.said && (
        <p>
          She said <span lang="fr">« {describe({ who: 'milo', move: game.said })} »</span>; Milo showed his
          move again.
        </p>
      )}
      <div
        className={`cafe-parent-menu cafe-parent-moves${modelling ? ' modelling' : ''}`}
        role="group"
        aria-label={modelling ? 'Choose the sentence to play' : 'What she said'}
      >
        {speakingMoves.map(move => (
          <button
            key={move}
            className={move === doing ? 'accepted' : undefined}
            disabled={disabled}
            lang="fr"
            onClick={() => {
              onAction(mode, { move });
              setMode('approve');
            }}
          >
            <MoveFigure who="milo" move={move} still />
            <span>{describe({ who: 'milo', move })}</span>
            {move === doing && <Icon name="check" size={16} />}
          </button>
        ))}
      </div>
      <TapOptions
        mode={mode}
        onMode={setMode}
        hints={game.hints}
        starter
        onStarter={() => onAction('hint')}
        disabled={disabled}
      />
    </>
  );
}

type ResponseTimes = { screen?: number; sound?: number };
type LiveGame = CafeState | ServiceState | MovesState;
function reacting(game: LiveGame) {
  return 'game' in game ? !!game.busy : !!(game.serving || game.praising);
}

const liveGames = [
  { title: 'Le petit café', where: 'Café chapter 2 · she orders and says what she has' },
  { title: 'À toi de servir !', where: 'Café chapter 3 · she serves, then you swap' },
  { title: 'Que fait Milo ?', where: 'Garden chapter 1 · Milo moves, she says what he does' },
];
function playing(game: LiveGame) {
  return liveGames['game' in game ? (game.game === 'moves' ? 2 : 1) : 0];
}

export function LiveCafeControls({ owner }: { owner: string }) {
  const [cafe, setCafe] = useState<LiveGame>();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [times, setTimes] = useState<ResponseTimes>({});
  const lastSeen = useRef(0);
  const activeCafe = useRef<LiveGame | undefined>(undefined);
  const lastCommand = useRef<{ id: string; started: number } | undefined>(undefined);
  const timeout = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const { status, send } = useCafeChannel(owner, (event, payload) => {
    if (event === 'cafe-open') void send('request-state', {});
    if (event === 'state' && (isCafeState(payload) || isServiceState(payload) || isMovesState(payload))) {
      const previous = activeCafe.current;
      if (previous?.id === payload.id && payload.version < previous.version) return;
      activeCafe.current = payload;
      lastSeen.current = Date.now();
      setCafe(payload);
      if (previous && (previous.id !== payload.id || payload.version > previous.version)) {
        clearTimeout(timeout.current);
        setPending(false);
        setError('');
      }
    }
    if (
      event === 'closed' &&
      payload &&
      typeof payload === 'object' &&
      'id' in payload &&
      payload.id === activeCafe.current?.id
    ) {
      activeCafe.current = undefined;
      setCafe(undefined);
      clearTimeout(timeout.current);
      setPending(false);
    }
    if (
      event !== 'response' ||
      !payload ||
      typeof payload !== 'object' ||
      !('commandId' in payload) ||
      !('effect' in payload)
    )
      return;
    const command = lastCommand.current;
    const { effect } = payload;
    if (!command || command.id !== payload.commandId || (effect !== 'screen' && effect !== 'sound')) return;
    const elapsed = Math.round(performance.now() - command.started);
    setTimes(previous => ({ ...previous, [effect]: elapsed }));
  });

  useEffect(() => {
    if (status !== 'connected') return;
    const requestState = () => {
      if (Date.now() - lastSeen.current > 8500) {
        activeCafe.current = undefined;
        setCafe(undefined);
      }
      void send('request-state', {});
    };
    requestState();
    const timer = setInterval(requestState, 3000);
    return () => clearInterval(timer);
    // The channel lives in a ref and is replaced when the status changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);
  useEffect(() => () => clearTimeout(timeout.current), []);

  function act(action: CafeAction, heard: Heard = {}) {
    if (status !== 'connected' || pending || !cafe || reacting(cafe)) return;
    const commandId = crypto.randomUUID();
    lastCommand.current = { id: commandId, started: performance.now() };
    setTimes({});
    setError('');
    setPending(true);
    const fail = () => {
      if (
        lastCommand.current?.id !== commandId ||
        activeCafe.current?.id !== cafe.id ||
        activeCafe.current.version !== cafe.version
      )
        return;
      clearTimeout(timeout.current);
      setPending(false);
      setError('Waiting for the iPad. Check that the game is still open there.');
      void send('request-state', {});
    };
    timeout.current = setTimeout(fail, 2500);
    const sent = send('command', { id: cafe.id, version: cafe.version, action, commandId, ...heard });
    if (!sent) return fail();
    void sent
      .then(result => {
        if (result !== 'ok') fail();
      })
      .catch(fail);
  }

  return (
    <section className="dashboard-section live-cafe-controls">
      <h2>Live speaking games</h2>
      <p>
        Every speaking game is run from here. Open one on the iPad, signed in with the same parent account,
        and its controls appear below. Keep this page open while you play.
      </p>
      <ul className="live-games">
        {liveGames.map(game => (
          <li key={game.title} className={cafe && playing(cafe) === game ? 'playing' : undefined}>
            <strong lang="fr">{game.title}</strong> {game.where}
          </li>
        ))}
      </ul>
      <div className="cafe-connection" role="status">
        <span className={status === 'connected' && cafe ? 'status-dot' : 'status-dot waiting'} />
        {status === 'unavailable'
          ? 'Live connection unavailable. Retrying…'
          : status === 'connecting'
            ? 'Connecting…'
            : cafe
              ? `iPad connected · ${playing(cafe).title}`
              : 'Waiting for the iPad… Open any of these games there.'}
      </div>
      {status === 'connected' &&
        cafe &&
        (cafe.phase === 'finished' ? (
          <p>The game is complete.</p>
        ) : (
          <>
            {'game' in cafe && cafe.game === 'moves' ? (
              <MovesControls
                key={`${cafe.id}:${cafe.round}:${cafe.said}`}
                game={cafe}
                onAction={act}
                disabled={pending || reacting(cafe)}
              />
            ) : 'game' in cafe ? (
              <ServiceControls
                key={`${cafe.id}:${cafe.part}:${cafe.round}:${cafe.phase}:${cafe.declined.length}`}
                cafe={cafe}
                onAction={act}
                disabled={pending || reacting(cafe)}
              />
            ) : (
              <CafeControls
                key={`${cafe.id}:${cafe.round}`}
                cafe={cafe}
                onAction={act}
                disabled={pending || reacting(cafe)}
              />
            )}
          </>
        ))}
      {error && <p role="alert">{error}</p>}
      {(times.screen !== undefined || times.sound !== undefined) && (
        <details className="cafe-response-times">
          <summary>Response timing</summary>
          <p>
            {times.screen !== undefined && <span>Tap to screen confirmation {times.screen} ms. </span>}
            {times.sound !== undefined && <span>Tap to sound confirmation {times.sound} ms.</span>}
          </p>
          <p>Includes the confirmation’s trip back from the iPad.</p>
        </details>
      )}
    </section>
  );
}
