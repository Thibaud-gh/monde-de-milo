import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { cafeFoods } from '../content/cafe';
import { have, requestFood } from '../content/session2';
import { isOddity, serviceOffer, serviceScenes, type Need } from '../content/session3';
import type { Food } from '../content/week1';
import {
  cafeRounds,
  isCafeState,
  useCafeChannel,
  type CafeAction,
  type CafeState,
  type HintKind,
} from '../lib/liveCafe';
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
import { allParts, type Part } from '../content/body';
import { answer } from '../content/ladybirdGame';
import type { PicnicPart } from '../content/picnic';
import {
  offerLine,
  onPartLine,
  partList,
  tellLine,
  tellStart,
  whatLine,
  whereLine,
} from '../content/picnicGame';
import { currentPart, isLadybirdState, ladybirdRounds, type LadybirdState } from '../lib/liveLadybird';
import {
  gestureById,
  gestures,
  gestureId,
  jacquesLine,
  kindOf,
  orderLine,
  type Gesture,
  type GestureId,
  type GestureKind,
} from '../content/touch';
import { holdDelay, useHold } from '../lib/hold';
import { isJacquesState, type JacquesState } from '../lib/liveJacques';
import {
  currentFood,
  currentRound,
  guestAccepts,
  isPicnicState,
  leftOnBlanket,
  picnicRounds,
  type PicnicState,
} from '../lib/livePicnic';
import { FoodArt } from './Art';
import { MoveFigure } from './GardenArt';
import { Icon } from './Icon';
import { ServingArt } from './OddArt';

// What the parent heard: the food, the need or the answer, depending on the turn; and,
// for a hint, which one.
type Heard = {
  food?: Food;
  need?: Need;
  answer?: ServiceAnswer;
  move?: Move;
  part?: Part | PicnicPart;
  gesture?: GestureId;
  jacques?: boolean;
  hint?: HintKind;
};
type OnAction = (action: CafeAction, heard?: Heard) => void;

// A sentence she may say: the parent taps it when she says it.
// `group`: a heading shown before the first line of each group (« Jacques a dit »'s orders).
// `gone`: it can no longer be said (what has been eaten): its button stays, disabled.
// `held`: what the button sends when it is held instead of tapped, and `heldLook` the class
// that colours its fill while it is held (« Jacques a dit »: the order the other way).
type Line = {
  key: string;
  heard: Heard;
  text: ReactNode;
  picture?: ReactNode;
  accepted?: boolean;
  gone?: boolean;
  group?: string;
  held?: Heard;
  heldLook?: string;
};

// One sentence's button. Held for `holdDelay`, a line that has a `held` sends it at once;
// the fill that grows on it while the finger rests there shows what it will send.
function LineButton({
  line,
  picking,
  disabled,
  onAction,
  onDone,
}: {
  line: Line;
  picking: boolean;
  disabled: boolean;
  onAction: OnAction;
  onDone: () => void;
}) {
  const { held } = line;
  const hold = useHold(!!held && !picking && !disabled, () => {
    if (held) onAction('approve', held);
  });
  const pressed = hold.pressing ? ['holding', line.heldLook] : [];
  const look = [line.accepted && 'accepted', held && 'holdable', ...pressed].filter(Boolean).join(' ');
  return (
    <button
      className={look || undefined}
      style={held ? ({ '--hold-delay': `${holdDelay}ms` } as CSSProperties) : undefined}
      disabled={disabled}
      lang="fr"
      {...hold.handlers}
      onClick={event => {
        if (!hold.tapped(event)) return;
        onAction(picking ? 'hint' : 'approve', picking ? { ...line.heard, hint: 'whole' } : line.heard);
        onDone();
      }}
    >
      {line.picture}
      <span>{line.text}</span>
      {line.accepted && <Icon name="check" size={16} />}
    </button>
  );
}

// One speaking turn, the same in every game: what she is asked, the sentences she may
// answer with, each a button the parent taps once she has said it (alone or after a
// hint: the iPad counts it as helped if a hint was played), and the narrator's two hints.
// The starter (« Je voudrais… ») can be played at any time. The whole sentence too: at
// once when only one sentence is expected, else the parent first picks which.
function SpeakingTurn({
  ask,
  scene,
  says,
  lines,
  starter,
  whole,
  note,
  onAction,
  disabled,
}: {
  ask: ReactNode;
  // What is on her plate, shown under the question.
  scene?: ReactNode;
  // Said before each of the choices, when they differ only in their end.
  says?: string;
  lines: Line[];
  starter: string;
  // The sentence the whole-sentence hint plays when there are several to tap but one
  // expected (the move Milo is doing).
  whole?: Heard;
  note?: ReactNode;
  onAction: OnAction;
  disabled: boolean;
}) {
  const [picking, setPicking] = useState(false);
  const direct = lines.length === 1 ? lines[0].heard : whole;
  return (
    <>
      <p>{ask}</p>
      {scene}
      {/* Both sentences take the same place, the one not shown kept invisible, so that the
          list does not move under the parent's finger when « Whole sentence » swaps them. */}
      <p className="cafe-parent-expected">
        <span className={picking ? undefined : 'unseen'}>Tap the sentence the narrator should say.</span>
        <span className={picking ? 'unseen' : undefined}>
          {says ? (
            <>
              She says <strong lang="fr">« {says} »</strong> and then one of these. Tap it when she has said
              it.
            </>
          ) : lines.length === 1 ? (
            'She says this. Tap it when she has said it.'
          ) : (
            'She says one of these. Tap the one she said.'
          )}
        </span>
      </p>
      <div
        className={`cafe-parent-menu cafe-parent-lines${picking ? ' modelling' : ''}${lines.length === 1 ? ' single' : ''}`}
        role="group"
        aria-label={picking ? 'Choose the sentence to play' : 'What she said'}
      >
        {lines.flatMap((line, i) => [
          ...(line.group && line.group !== lines[i - 1]?.group
            ? [
                <p key={`group-${line.group}`} className="cafe-parent-group">
                  {line.group}
                </p>,
              ]
            : []),
          <LineButton
            key={line.key}
            line={line}
            picking={picking}
            disabled={disabled || !!line.gone}
            onAction={onAction}
            onDone={() => setPicking(false)}
          />,
        ])}
      </div>
      {note && <p className="cafe-parent-note">{note}</p>}
      <div className="cafe-parent-actions" role="group" aria-label="Hints from the narrator">
        <button
          className="secondary"
          disabled={disabled}
          onClick={() => {
            setPicking(false);
            onAction('hint', { hint: 'starter' });
          }}
        >
          <Icon name="sound" size={20} />
          Starter <span lang="fr">« {starter} »</span>
        </button>
        <button
          className="secondary"
          aria-pressed={direct ? undefined : picking}
          disabled={disabled}
          onClick={() => (direct ? onAction('hint', { ...direct, hint: 'whole' }) : setPicking(!picking))}
        >
          <Icon name="sound" size={20} />
          Whole sentence
        </button>
      </div>
    </>
  );
}

// The food at the end of a sentence, which is what changes from one button to the next.
function ending(start: string, food: Food, end = '') {
  return (
    <>
      <small>{start}</small> <strong>{requestFood[food]}</strong>
      {end}
    </>
  );
}

// Chapter 2: she orders a snack, then says what is on her plate.
function CafeControls({
  cafe,
  onAction,
  disabled,
}: {
  cafe: CafeState;
  onAction: OnAction;
  disabled: boolean;
}) {
  const { food } = cafe;
  if (cafe.phase === 'order')
    return (
      <SpeakingTurn
        ask={
          <>
            <strong>
              Snack {cafe.round} of {cafeRounds}
            </strong>{' '}
            · Milo asks <span lang="fr">« Tu voudrais quoi ? »</span> She can order any of them: Milo serves
            what you tap.
          </>
        }
        says="Je voudrais…"
        lines={cafeFoods.map(item => ({
          key: item,
          heard: { food: item },
          picture: <FoodArt food={item} />,
          text: ending('Je voudrais', item, '.'),
        }))}
        starter="Je voudrais…"
        onAction={onAction}
        disabled={disabled}
      />
    );
  if (!food) return null;
  return (
    <SpeakingTurn
      ask={
        <>
          <strong>
            Snack {cafe.round} of {cafeRounds}
          </strong>{' '}
          · It is on her plate. Milo asks <span lang="fr">« Qu’est-ce que tu as ? »</span>
        </>
      }
      lines={[{ key: food, heard: {}, picture: <FoodArt food={food} />, text: have(food) }]}
      starter="J’ai…"
      onAction={onAction}
      disabled={disabled}
    />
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
  onAction: OnAction;
  disabled: boolean;
}) {
  const { phase, food } = cafe;
  const customer = customerOf(cafe);
  const name = customer.who === 'mouse' ? 'The mouse' : 'Milo';
  const where = (
    <strong>
      {cafe.part === 1
        ? `Part 1 · She is the waiter · customer ${cafe.round} of ${serviceRounds}`
        : `Part 2 · She is the customer · snack ${cafe.round} of ${serviceRounds}`}
    </strong>
  );
  const turn = { onAction, disabled };
  if (phase === 'offer')
    return (
      <SpeakingTurn
        {...turn}
        ask={
          <>
            {where} · {name} says <span lang="fr">« {serviceScenes[customer.need].text} »</span>
            {customer.who === 'mouse' && ' and only wants cheese.'}
          </>
        }
        says="Tu veux… ?"
        lines={cafeFoods.map(item => ({
          key: item,
          heard: { food: item },
          picture: <FoodArt food={item} />,
          text: ending('Tu veux', item, ' ?'),
          accepted: customerAccepts(customer, item),
        }))}
        note={`${name} says yes to the ones with a tick, and no to the others.`}
        starter="Tu veux… ?"
      />
    );
  if (phase === 'need')
    return (
      <SpeakingTurn
        {...turn}
        ask={
          <>
            {where} · Milo asks <span lang="fr">« Tu as faim ou tu as soif ? »</span>
          </>
        }
        lines={(['hungry', 'thirsty'] as const).map(need => ({
          key: need,
          heard: { need },
          text: <strong>{serviceScenes[need].text}</strong>,
        }))}
        starter="J’ai…"
      />
    );
  if (!food) return null;
  const plate = (
    <div className="cafe-order-ticket">
      <ServingArt item={food} />
      <div>
        <span>
          {phase === 'action'
            ? 'On her plate'
            : isOddity(food)
              ? 'Milo’s joke: if she says yes, she tastes it, « Berk ! », and he brings something else'
              : 'Milo offers'}
        </span>
        {phase === 'answer' && <strong lang="fr">{serviceOffer(food)}</strong>}
      </div>
    </div>
  );
  if (phase === 'answer')
    return (
      <SpeakingTurn
        {...turn}
        ask={<>{where} · She answers his offer.</>}
        scene={plate}
        lines={(['yes', 'no'] as const).map(answer => ({
          key: answer,
          heard: { answer },
          text: <strong>{answers[answer]}</strong>,
        }))}
        starter="Oui ou non ?"
      />
    );
  return (
    <SpeakingTurn
      {...turn}
      ask={
        <>
          {where} · Milo asks <span lang="fr">« Que fais-tu ? »</span>
        </>
      }
      scene={plate}
      lines={[{ key: 'action', heard: {}, text: <strong>{serviceScenes[actionOf(food)].text}</strong> }]}
      starter="Je…"
    />
  );
}

// Garden chapter 1: Milo does a move and she says what he is doing.
function MovesControls({
  game,
  onAction,
  disabled,
}: {
  game: MovesState;
  onAction: OnAction;
  disabled: boolean;
}) {
  const doing = currentMove(game);
  return (
    <SpeakingTurn
      ask={
        <>
          <strong>
            Move {game.round} of {moveRounds}
          </strong>{' '}
          · Milo is doing <span lang="fr">« {describe({ who: 'milo', move: doing })} »</span>. The narrator
          asks <span lang="fr">« Que fait Milo ? »</span>
          {game.said && (
            <>
              {' '}
              She said <span lang="fr">« {describe({ who: 'milo', move: game.said })} »</span>; Milo showed
              his move again.
            </>
          )}
        </>
      }
      says="Milo…"
      lines={speakingMoves.map(move => ({
        key: move,
        heard: { move },
        picture: <MoveFigure who="milo" move={move} still />,
        text: describe({ who: 'milo', move }),
        accepted: move === doing,
      }))}
      note="His move has a tick. If she says another, Milo shows his move again and she tries once more."
      whole={{}}
      starter="Milo…"
      onAction={onAction}
      disabled={disabled}
    />
  );
}

// Garden chapter 2: a ladybird lands on Milo and she says where it is.
function LadybirdControls({
  game,
  onAction,
  disabled,
}: {
  game: LadybirdState;
  onAction: OnAction;
  disabled: boolean;
}) {
  const where = currentPart(game);
  return (
    <SpeakingTurn
      ask={
        <>
          <strong>
            Ladybird {game.round} of {ladybirdRounds}
          </strong>{' '}
          · It landed on his <strong>{where}</strong>. Milo asks{' '}
          <span lang="fr">« Où est la coccinelle ? »</span>
          {game.said && (
            <>
              {' '}
              She said <span lang="fr">« {answer(game.said)} »</span>; Milo looked there and said no.
            </>
          )}
        </>
      }
      says="Sur…"
      lines={allParts.map(part => ({
        key: part,
        heard: { part },
        text: (
          <>
            <small>Sur</small> <strong>{answer(part).replace(/^Sur /, '')}</strong>
          </>
        ),
        accepted: part === where,
      }))}
      note="Where it is has a tick. If she names another part, Milo looks there, says no, and the ladybird beats its wings where it really is; she tries again."
      whole={{}}
      starter="Sur…"
      onAction={onAction}
      disabled={disabled}
    />
  );
}

// Garden chapter 3: she is Jacques and gives Milo and the mouse an order. The parent taps
// the order she said; a switch above says whether she said « Jacques a dit » first. It is on
// by default, and comes back on after each order.
const orderGroups: Record<GestureKind, string> = {
  touch: 'Touch',
  lift: 'Up and down',
  face: 'The face',
  move: 'Moves',
};
function JacquesControls({
  game,
  onAction,
  disabled,
}: {
  game: JacquesState;
  onAction: OnAction;
  disabled: boolean;
}) {
  const [jacques, setJacques] = useState(true);
  const last = game.order;
  const said = (gesture: Gesture, jacques: boolean) => (jacques ? jacquesLine(gesture) : orderLine(gesture));
  // The longest order there is, said the longer way: kept invisible under the last order so
  // that its line is always as tall, and the switch and the list stay where they are.
  const longest = gestures
    .map(gesture => said(gesture, true))
    .reduce((a, b) => (b.length > a.length ? b : a));
  return (
    <SpeakingTurn
      ask={
        <>
          <strong>Order {game.orders + 1}</strong> · Milo and the mouse wait for her order. Stand the iPad up
          where she can see them, and move with them.
        </>
      }
      scene={
        <>
          <p className="jacques-last">
            <span className="jacques-last-order">
              <span>
                {last ? (
                  <>
                    Last: <span lang="fr">« {said(gestureById(last.gesture)!, last.jacques)} »</span>
                  </>
                ) : (
                  'No order yet.'
                )}
              </span>
              <span className="unseen" aria-hidden="true">
                Last: <span lang="fr">« {longest} »</span>
              </span>
            </span>
            <span>
              {last
                ? last.jacques
                  ? 'Both did it.'
                  : `${last.by === 'milo' ? 'Milo' : 'The mouse'} moved and was caught.`
                : '\u00a0'}
            </span>
          </p>
          <div className="jacques-switch" role="radiogroup" aria-label="Did she say « Jacques a dit » first?">
            <button
              role="radio"
              aria-checked={jacques}
              className={jacques ? 'chosen' : undefined}
              disabled={disabled}
              onClick={() => setJacques(true)}
            >
              {jacques && <Icon name="check" size={18} />}
              <span lang="fr">« Jacques a dit »</span> said: both do it
            </button>
            <button
              role="radio"
              aria-checked={!jacques}
              className={jacques ? undefined : 'chosen forgot'}
              disabled={disabled}
              onClick={() => setJacques(false)}
            >
              {!jacques && <Icon name="check" size={18} />}
              Not said: one of them is caught
            </button>
          </div>
        </>
      }
      says={jacques ? 'Jacques a dit :' : undefined}
      lines={gestures.map(gesture => {
        const id = gestureId(gesture);
        const order = orderLine(gesture);
        return {
          key: id,
          group: orderGroups[kindOf(id)],
          heard: { gesture: id, jacques },
          held: { gesture: id, jacques: !jacques },
          heldLook: jacques ? 'hold-forgot' : 'hold-said',
          text: jacques ? (
            <>
              <small>Jacques a dit :</small> <strong>{order[0].toLowerCase() + order.slice(1)}</strong>
            </>
          ) : (
            <strong>{order}</strong>
          ),
        };
      })}
      note="Hold an order to send it the other way. Whole sentence: tap it, then the order the narrator should say (« Jacques a dit : … »)."
      starter="Jacques a dit…"
      onAction={onAction}
      disabled={disabled}
    />
  );
}

// Garden chapter 4: a guest needs something, she offers it, says where it ended up, then
// what the guest does with it. The three steps are always drawn, one over the other, with
// only the one being played shown: whichever it is, everything keeps its place under the
// parent's thumb. So it does when the game is over, and when she plays again.
const picnicSteps = [
  { phase: 'offer', name: '1 · Offer' },
  { phase: 'find', name: '2 · Where?' },
  { phase: 'tell', name: '3 · Doing what?' },
] as const;
// A sentence whose place is always as tall as the longest it can be.
function Roomy({ longest, children }: { longest: ReactNode; children: ReactNode }) {
  return (
    <span className="picnic-live-roomy">
      <span>{children}</span>
      <span className="unseen" aria-hidden="true">
        {longest}
      </span>
    </span>
  );
}
function PicnicControls({
  game,
  onAction,
  disabled,
}: {
  game: PicnicState;
  onAction: OnAction;
  disabled: boolean;
}) {
  const over = game.phase === 'finished';
  const { who, need, part } = currentRound(game);
  const guest = who === 'milo' ? 'Milo' : 'The mouse';
  const left = leftOnBlanket(game);
  // Until she has offered something, the steps to come are drawn (unseen) with one that fits.
  const food = currentFood(game) ?? left.find(item => guestAccepts(game, item)) ?? game.items[0];
  const turn = { onAction, disabled };
  const fr = (text: string) => <span lang="fr">« {text} »</span>;
  const steps: Record<(typeof picnicSteps)[number]['phase'], ReactNode> = {
    offer: (
      <SpeakingTurn
        {...turn}
        ask={
          <Roomy
            longest={
              <>
                The mouse says {fr('J’ai soif.')} and no to {fr('Tu veux du fromage ?')}
              </>
            }
          >
            {guest} says {fr(serviceScenes[need].text)}
            {game.refused && <> and no to {fr(offerLine(game.refused))}</>}
          </Roomy>
        }
        says="Tu veux… ?"
        lines={game.items.map(item => ({
          key: item,
          heard: { food: item },
          picture: <FoodArt food={item} />,
          text: ending('Tu veux', item, '\u00a0?'),
          accepted: guestAccepts(game, item),
          gone: !left.includes(item),
        }))}
        note="A tick: the guest will say yes."
        starter="Tu veux… ?"
      />
    ),
    find: (
      <SpeakingTurn
        {...turn}
        ask={
          <Roomy
            longest={
              <>
                The narrator asks {fr('Où est le fromage ?')} It is not {fr('Sur la main !')}
              </>
            }
          >
            The narrator asks {fr(whereLine(food))}
            {game.said && <> It is not {fr(onPartLine(game.said))}</>}
          </Roomy>
        }
        says="Sur…"
        lines={partList.map(each => ({
          key: each,
          heard: { part: each },
          text: (
            <>
              <small>Sur</small> <strong>{onPartLine(each).replace(/^Sur /, '')}</strong>
            </>
          ),
          accepted: each === part,
        }))}
        note="A tick: it is there."
        whole={{}}
        starter="Sur…"
      />
    ),
    tell: (
      <SpeakingTurn
        {...turn}
        ask={<>The narrator asks {fr(whatLine(who))}</>}
        lines={[{ key: 'tell', heard: {}, text: <strong>{tellLine(who, food)}</strong> }]}
        starter={tellStart(who)}
      />
    ),
  };
  return (
    <div className="picnic-live-controls">
      <div className="picnic-live-turn">
        <strong>{over ? 'The game is complete' : `Round ${game.round} of ${picnicRounds} · ${guest}`}</strong>
        <ol>
          {picnicSteps.map(({ phase, name }) => (
            <li key={phase} aria-current={phase === game.phase ? 'step' : undefined}>
              {name}
            </li>
          ))}
        </ol>
      </div>
      <div className="picnic-live-steps">
        {picnicSteps.map(({ phase }) => (
          <div
            // Fresh for each round: « Whole sentence » left waiting for a choice does not stay on.
            key={`${phase}:${game.id}:${game.round}`}
            className={phase === game.phase ? 'picnic-live-step' : 'picnic-live-step unseen'}
            aria-hidden={phase === game.phase ? undefined : true}
          >
            {steps[phase]}
          </div>
        ))}
        {over && (
          <p className="picnic-live-over">
            She can tap <span lang="fr">« Encore ! »</span> on the iPad to play again, with the other three
            things. There is nothing to do here.
          </p>
        )}
      </div>
    </div>
  );
}

type ResponseTimes = { screen?: number; sound?: number };
type LiveGame = CafeState | ServiceState | MovesState | LadybirdState | JacquesState | PicnicState;
function reacting(game: LiveGame) {
  return 'game' in game ? !!game.busy : !!(game.serving || game.praising);
}

const liveGames = [
  { title: 'Le petit café', where: 'Café chapter 2 · she orders and says what she has' },
  { title: 'À toi de servir !', where: 'Café chapter 3 · she serves, then you swap' },
  { title: 'Que fait Milo ?', where: 'Garden chapter 1 · Milo moves, she says what he does' },
  { title: 'Où est la coccinelle ?', where: 'Garden chapter 2 · a ladybird lands on Milo, she says where' },
  { title: 'Jacques a dit', where: 'Garden chapter 3 · she gives Milo and the mouse orders' },
  { title: 'Le pique-nique', where: 'Garden chapter 4 · she feeds them, says where it is and what they do' },
];
function playing(game: LiveGame) {
  if (!('game' in game)) return liveGames[0];
  return liveGames[{ service: 1, moves: 2, ladybird: 3, jacques: 4, picnic: 5 }[game.game]];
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
    if (
      event === 'state' &&
      (isCafeState(payload) ||
        isServiceState(payload) ||
        isMovesState(payload) ||
        isLadybirdState(payload) ||
        isJacquesState(payload) ||
        isPicnicState(payload))
    ) {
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
        ('game' in cafe && cafe.game === 'picnic' ? (
          <PicnicControls game={cafe} onAction={act} disabled={pending || reacting(cafe)} />
        ) : cafe.phase === 'finished' ? (
          <p>The game is complete.</p>
        ) : (
          <>
            {'game' in cafe && cafe.game === 'jacques' ? (
              <JacquesControls
                key={`${cafe.id}:${cafe.orders}`}
                game={cafe}
                onAction={act}
                disabled={pending || reacting(cafe)}
              />
            ) : 'game' in cafe && cafe.game === 'ladybird' ? (
              <LadybirdControls
                key={`${cafe.id}:${cafe.round}:${cafe.said}`}
                game={cafe}
                onAction={act}
                disabled={pending || reacting(cafe)}
              />
            ) : 'game' in cafe && cafe.game === 'moves' ? (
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
