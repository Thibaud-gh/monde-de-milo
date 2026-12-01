import { useEffect, useRef, useState } from 'react';
import { cafeFoods } from '../content/cafe';
import { have, request } from '../content/session2';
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
import { FoodArt } from './Art';
import { Icon } from './Icon';
import { ServingArt } from './OddArt';

// What the parent heard: the food, the need or the answer, depending on the turn.
type Heard = { food?: Food; need?: Need; answer?: ServiceAnswer };

function CafeControls({
  cafe,
  onAction,
  disabled = false,
}: {
  cafe: CafeState;
  onAction: (action: CafeAction, heard?: Heard) => void;
  disabled?: boolean;
}) {
  const [selected, setSelected] = useState<Food | null>(cafe.hintFood);
  const ordering = cafe.phase === 'order';
  const food = ordering ? selected : cafe.food;
  const act = (action: CafeAction) => onAction(action, { food: ordering ? (food ?? undefined) : undefined });
  return (
    <>
      {ordering && (
        <>
          <p>Listen to her order, then choose what to serve.</p>
          <div className="cafe-parent-menu" role="group" aria-label="Choose what to serve">
            {cafeFoods.map(item => (
              <button
                key={item}
                disabled={disabled}
                lang="fr"
                aria-pressed={selected === item}
                onClick={() => setSelected(item)}
              >
                <FoodArt food={item} />
                <span>{foods[item].label}</span>
              </button>
            ))}
          </div>
        </>
      )}
      {food && (
        <div className="cafe-order-ticket">
          <FoodArt food={food} />
          <div>
            <span>{ordering ? 'Ready to serve' : 'On her plate'}</span>
            <strong lang="fr">{ordering ? request(food) : have(food)}</strong>
          </div>
        </div>
      )}
      <div className="cafe-parent-actions">
        <button className="primary" disabled={disabled || !food} onClick={() => act('approve')}>
          <Icon name="check" size={20} />
          {ordering ? 'Serve' : 'Next order'}
        </button>
        <button
          className="secondary"
          disabled={disabled || cafe.hints === 2 || (cafe.hints === 1 && !food)}
          onClick={() => act('hint')}
        >
          <Icon name="sound" size={20} />
          {cafe.hints === 0 ? 'Give a starter' : 'Play the whole phrase'}
        </button>
        <button className="secondary" disabled={disabled || !food} onClick={() => act('helped')}>
          {ordering ? 'Serve with help' : 'Next with help'}
        </button>
        <button className="text-button" disabled={disabled || !food} onClick={() => act('continue')}>
          {ordering ? 'Serve anyway' : 'Move on'}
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
  const [heard, setHeard] = useState<Heard>({});
  const { phase, food, hints } = cafe;
  const customer = customerOf(cafe);
  const name = customer.who === 'mouse' ? 'The mouse' : 'Milo';
  const chosen =
    phase === 'offer' ? heard.food : phase === 'need' ? heard.need : phase === 'answer' ? heard.answer : true;
  const starter = phase === 'offer' || phase === 'need';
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
            {customer.who === 'mouse' && ' and only wants cheese.'} Listen to her offer, then choose what she
            offered.
          </p>
          <div className="cafe-parent-menu" role="group" aria-label="Choose what she offered">
            {cafeFoods.map(item => (
              <button
                key={item}
                disabled={disabled}
                lang="fr"
                aria-pressed={heard.food === item}
                onClick={() => setHeard({ food: item })}
              >
                <FoodArt food={item} />
                <span>{foods[item].label}</span>
              </button>
            ))}
          </div>
          {heard.food && (
            <div className="cafe-order-ticket">
              <FoodArt food={heard.food} />
              <div>
                <span>
                  {customerAccepts(customer, heard.food)
                    ? `${name} will say yes and ${customer.need === 'thirsty' ? 'drink' : 'eat'} it`
                    : `${name} will say no, and she can offer something else`}
                </span>
                <strong lang="fr">{serviceOffer(heard.food)}</strong>
              </div>
            </div>
          )}
        </>
      )}
      {phase === 'need' && (
        <>
          <p>
            Milo asks <span lang="fr">« Tu as faim ou tu as soif ? »</span> Choose what she says.
          </p>
          <div className="cafe-parent-menu" role="group" aria-label="Choose what she says">
            {(['hungry', 'thirsty'] as const).map(need => (
              <button
                key={need}
                disabled={disabled}
                lang="fr"
                aria-pressed={heard.need === need}
                onClick={() => setHeard({ need })}
              >
                <strong>{serviceScenes[need].text}</strong>
              </button>
            ))}
          </div>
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
        <div className="cafe-parent-menu" role="group" aria-label="Choose her answer">
          {(['yes', 'no'] as const).map(answer => (
            <button
              key={answer}
              disabled={disabled}
              lang="fr"
              aria-pressed={heard.answer === answer}
              onClick={() => setHeard({ answer })}
            >
              <strong>{answers[answer]}</strong>
            </button>
          ))}
        </div>
      )}
      <div className="cafe-parent-actions">
        <button className="primary" disabled={disabled || !chosen} onClick={() => onAction('approve', heard)}>
          <Icon name="check" size={20} />
          She said it
        </button>
        <button
          className="secondary"
          disabled={disabled || (starter ? hints === 2 || (hints === 1 && !chosen) : !chosen || hints === 2)}
          onClick={() => onAction('hint', heard)}
        >
          <Icon name="sound" size={20} />
          {starter && hints === 0 ? 'Give a starter' : 'Play the whole phrase'}
        </button>
        <button
          className="secondary"
          disabled={disabled || !chosen}
          onClick={() => onAction('helped', heard)}
        >
          Said with help
        </button>
        <button
          className="text-button"
          disabled={disabled || !chosen}
          onClick={() => onAction('continue', heard)}
        >
          Not yet · move on
        </button>
      </div>
    </>
  );
}

type ResponseTimes = { screen?: number; sound?: number };
type LiveGame = CafeState | ServiceState;
function reacting(game: LiveGame) {
  return 'game' in game ? !!game.busy : !!(game.serving || game.praising);
}

const liveGames = [
  { title: 'Le petit café', where: 'Chapter 2 · she orders and says what she has' },
  { title: 'À toi de servir !', where: 'Chapter 3 · she serves, then you swap' },
];
function playing(game: LiveGame) {
  return liveGames['game' in game ? 1 : 0];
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
    if (event === 'state' && (isCafeState(payload) || isServiceState(payload))) {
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
        Both speaking games are run from here. Open one on the iPad, signed in with the same parent account,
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
              : 'Waiting for the iPad… Open either game there.'}
      </div>
      {status === 'connected' &&
        cafe &&
        (cafe.phase === 'finished' ? (
          <p>The game is complete.</p>
        ) : (
          <>
            {'game' in cafe ? (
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
