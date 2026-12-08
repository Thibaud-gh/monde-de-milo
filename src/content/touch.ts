import type { CardTurn } from './cardTurns';
import { movers, type Mover } from './garden';
import { shuffled, type ActivityId } from './week1';

// Garden chapter 3, « Touche ton nez ! »: moving the body. Each gesture is heard as an
// order (« Touche ton nez ! », « Lève les bras ! ») and as what the one doing it says
// (« Je touche mon nez ! », « Je lève les bras ! »). « Touche » takes « ton » and « ta »;
// « lève » and « baisse » take « le », « la », « les », as French says them. Three moves
// from chapter 1 join them as orders: « Saute ! », « Danse ! », « Tourne ! ».
export const verbs = {
  touch: { order: 'Touche', me: 'Je touche', word: 'Touche !' },
  raise: { order: 'Lève', me: 'Je lève', word: 'Lève !' },
  lower: { order: 'Baisse', me: 'Je baisse', word: 'Baisse !' },
  jump: { order: 'Saute', me: 'Je saute', word: 'Saute !' },
  dance: { order: 'Danse', me: 'Je danse', word: 'Danse !' },
  turn: { order: 'Tourne', me: 'Je tourne', word: 'Tourne !' },
} as const;
export type Verb = keyof typeof verbs;

// The parts each verb goes with, as said after it: to someone else, and of oneself.
export const touchParts = {
  head: { yours: 'ta tête', mine: 'ma tête', word: 'la tête' },
  nose: { yours: 'ton nez', mine: 'mon nez', word: 'le nez' },
  belly: { yours: 'ton ventre', mine: 'mon ventre', word: 'le ventre' },
  foot: { yours: 'ton pied', mine: 'mon pied', word: 'le pied' },
} as const;
export const liftParts = {
  arms: { yours: 'les bras', mine: 'les bras', word: 'les bras' },
  head: { yours: 'la tête', mine: 'la tête', word: 'la tête' },
  hand: { yours: 'la main', mine: 'la main', word: 'la main' },
} as const;
export type TouchPart = keyof typeof touchParts;
export type LiftPart = keyof typeof liftParts;
export type BodyWord = TouchPart | LiftPart;

export type Gesture =
  | { verb: 'touch'; part: TouchPart }
  | { verb: 'raise' | 'lower'; part: LiftPart }
  | { verb: 'jump' | 'dance' | 'turn' };

const touch = (part: TouchPart): Gesture => ({ verb: 'touch', part });
const lift = (verb: 'raise' | 'lower', part: LiftPart): Gesture => ({ verb, part });
// The thirteen gestures, in the order the parent's dashboard lists them.
export const gestures: Gesture[] = [
  ...(Object.keys(touchParts) as TouchPart[]).map(touch),
  ...(Object.keys(liftParts) as LiftPart[]).flatMap(part => [lift('raise', part), lift('lower', part)]),
  { verb: 'jump' },
  { verb: 'dance' },
  { verb: 'turn' },
];
// « touch-nose », « raise-arms », « jump »: a gesture's name in clips and commands.
export function gestureId(gesture: Gesture) {
  return 'part' in gesture ? `${gesture.verb}-${gesture.part}` : gesture.verb;
}
export type GestureId = string;
export const gestureIds = gestures.map(gestureId);
export function gestureById(id: string) {
  return gestures.find(gesture => gestureId(gesture) === id);
}
export function isGestureId(value: unknown): value is GestureId {
  return typeof value === 'string' && gestureIds.includes(value);
}
function partOf(gesture: Gesture) {
  if (!('part' in gesture)) return undefined;
  return gesture.verb === 'touch' ? touchParts[gesture.part] : liftParts[gesture.part as LiftPart];
}
// « Touche ton nez ! », « Saute ! »
export function orderLine(gesture: Gesture) {
  const part = partOf(gesture);
  return part ? `${verbs[gesture.verb].order} ${part.yours} !` : `${verbs[gesture.verb].order} !`;
}
// « Je touche mon nez ! », « Je saute ! »
export function meLine(gesture: Gesture) {
  const part = partOf(gesture);
  return part ? `${verbs[gesture.verb].me} ${part.mine} !` : `${verbs[gesture.verb].me} !`;
}
// « Jacques a dit : touche ton nez ! »
export function jacquesLine(gesture: Gesture) {
  const order = orderLine(gesture);
  return `Jacques a dit : ${order[0].toLowerCase()}${order.slice(1)}`;
}

// The clips. Milo gives orders and says what he does; the mouse says what she does; both
// can be caught moving when Jacques did not say. The narrator models the child's line
// (« Jacques a dit… », then the whole order) and names the verbs and parts on her reminder.
export const touchClips = {
  miloOrder: (gesture: Gesture) => `touch-order-${gestureId(gesture)}`,
  miloMe: (gesture: Gesture) => `touch-me-${gestureId(gesture)}`,
  mouseMe: (gesture: Gesture) => `mouse-touch-me-${gestureId(gesture)}`,
  miloCaught: 'touch-caught',
  miloOops: 'touch-oops',
  mouseCaught: 'mouse-touch-caught',
  mouseOops: 'mouse-touch-oops',
  jacquesStarter: 'narrator-jacques-starter',
  jacques: (gesture: Gesture) => `narrator-jacques-${gestureId(gesture)}`,
  verb: (verb: Verb) => `narrator-verb-${verb}`,
  part: (part: BodyWord) => `narrator-part-${part}`,
};
export const caughtLine = 'Jacques n’a pas dit !';
export const oopsLine = 'Oups !';
export const jacquesStarterLine = 'Jacques a dit…';
export const bodyWords: Record<BodyWord, string> = {
  head: 'la tête',
  nose: 'le nez',
  belly: 'le ventre',
  foot: 'le pied',
  arms: 'les bras',
  hand: 'la main',
};

// ---------- What is up ----------
// In « Jacques a dit » Milo and the mouse keep what they have raised until they are told to
// lower it: both arms, the head, the hand (Milo's right paw on the screen, the mouse's far
// hand), or the other hand, which stays up when the hand comes down from both arms up.
export type Up = LiftPart | 'other';
export function liftUp(raised: readonly Up[], part: LiftPart): Up[] {
  const rest = raised.filter(up => up !== part);
  if (part === 'arms') return [...rest.filter(up => up !== 'hand' && up !== 'other'), 'arms'];
  if (part === 'hand' && raised.includes('arms')) return [...raised];
  if (part === 'hand' && raised.includes('other')) return [...rest.filter(up => up !== 'other'), 'arms'];
  return [...rest, part];
}
export function liftDown(raised: readonly Up[], part: LiftPart): Up[] {
  const rest = raised.filter(up => up !== part);
  if (part === 'arms') return rest.filter(up => up !== 'hand' && up !== 'other');
  if (part === 'hand' && raised.includes('arms')) return [...rest.filter(up => up !== 'arms'), 'other'];
  return rest;
}
// What is up once a gesture is done: a touch brings the arms down (the head may stay up);
// a jump, a dance or a turn, everything.
export function afterGesture(raised: readonly Up[], id: GestureId): Up[] {
  const gesture = gestureById(id);
  if (!gesture) return [...raised];
  if (gesture.verb === 'raise') return liftUp(raised, gesture.part);
  if (gesture.verb === 'lower') return liftDown(raised, gesture.part);
  if (gesture.verb === 'touch') return raised.filter(up => up === 'head');
  return [];
}
export function isUp(value: unknown): value is Up {
  return value === 'other' || (typeof value === 'string' && Object.hasOwn(liftParts, value));
}

// ---------- The listening game, « Écoute bien ! » ----------
// The same card game as the garden's first two chapters (CardListening). Milo or the mouse
// says what they are doing (« Je touche mon nez ! ») and she touches the card where it is
// done; every card shows the same figure doing another gesture. In stage 3, about half the
// turns are Milo giving the mouse an order (« Touche ton nez ! »), and the cards show her.
// With `order`, Milo says the order and the cards show the one he gives it to (`who`, the
// mouse).
export type TouchTurn = CardTurn<GestureId>;

const touches = gestureIds.filter(id => id.startsWith('touch-'));
const lifts = gestureIds.filter(id => id.startsWith('raise-') || id.startsWith('lower-'));
export const touchLevels: Record<ActivityId, { fresh: GestureId[]; cards: number; turns: number }> = {
  // The four parts to touch, on two cards.
  find: { fresh: touches, cards: 2, turns: 6 },
  // Up and down, for the arms, the head and the hand, on four cards; each turn's card
  // that does the opposite is always there, so only the verb tells them apart.
  give: { fresh: lifts, cards: 4, turns: 6 },
  // All thirteen, the moves of chapter 1 among them; nothing new, so no examples first.
  mission: { fresh: [], cards: 4, turns: 8 },
};
export function knownGestures(activity: ActivityId): GestureId[] {
  if (activity === 'find') return touches;
  if (activity === 'give') return [...touches, ...lifts];
  return gestureIds;
}
export const touchTitles: Record<ActivityId, string> = {
  find: 'Touche ton nez !',
  give: 'Lève les bras !',
  mission: 'Tout le monde bouge !',
};

// « Lève les bras ! » and « Baisse les bras ! » are each other's opposite.
export function oppositeOf(id: GestureId): GestureId | undefined {
  const gesture = gestureById(id);
  if (!gesture || !('part' in gesture) || gesture.verb === 'touch') return undefined;
  return gestureId({ verb: gesture.verb === 'raise' ? 'lower' : 'raise', part: gesture.part });
}

// The things a level asks for, one per turn: each new gesture once, the extra turns going
// to new ones too, and never the same twice in a row. Stage 3 asks eight different ones.
function touchTargets(activity: ActivityId, random: () => number) {
  const { fresh, turns } = touchLevels[activity];
  if (activity === 'mission') return shuffled(knownGestures(activity), random).slice(0, turns);
  const list = [...fresh];
  while (list.length < turns) list.push(...shuffled(fresh, random).slice(0, turns - list.length));
  let order = shuffled(list, random);
  for (let tries = 0; tries < 30 && order.some((id, i) => id === order[i - 1]); tries++)
    order = shuffled(list, random);
  return order;
}

export function makeTouchTurns(activity: ActivityId, random = Math.random): TouchTurn[] {
  const { cards, turns } = touchLevels[activity];
  const known = knownGestures(activity);
  // Who speaks: Milo and the mouse equally; in stage 3, half the turns are Milo's orders
  // to the mouse.
  const kinds = shuffled(
    Array.from({ length: turns }, (_, i): 'milo' | 'mouse' | 'order' =>
      activity === 'mission' && i < turns / 2 ? 'order' : i % 2 === 0 ? 'milo' : 'mouse',
    ),
    random,
  );
  return touchTargets(activity, random).map((target, i) => {
    const opposite = oppositeOf(target);
    const others = shuffled(
      known.filter(id => id !== target && id !== opposite),
      random,
    );
    const pick = [target, ...(opposite && known.includes(opposite) ? [opposite] : []), ...others].slice(
      0,
      cards,
    );
    const kind = kinds[i];
    const turn: TouchTurn = {
      id: crypto.randomUUID(),
      who: kind === 'milo' ? 'milo' : 'mouse',
      target,
      choices: shuffled(pick, random),
    };
    return kind === 'order' ? { ...turn, order: true } : turn;
  });
}

// The clips of a turn: the line she answers (also the example's line), and once she has
// found it, « Bravo ! » from Milo or « Youpi ! » from the mouse, or, after Milo's order, the
// mouse saying what she does.
type Said = { who: Mover; target: GestureId; order?: boolean };
export function touchAskClip({ who, target, order }: Said) {
  const gesture = gestureById(target)!;
  if (order) return touchClips.miloOrder(gesture);
  return who === 'milo' ? touchClips.miloMe(gesture) : touchClips.mouseMe(gesture);
}
export function touchCheerClip({ who, target, order }: Said) {
  if (order) return touchClips.mouseMe(gestureById(target)!);
  return who === 'milo' ? 'bravo' : 'mouse-youpi';
}
export function touchLabel(who: Mover, target: GestureId) {
  return `${movers[who]} : ${meLine(gestureById(target)!)}`;
}

// Turns saved by an earlier version of the game are not resumed.
export function isTouchTurn(value: unknown): value is TouchTurn {
  if (!value || typeof value !== 'object') return false;
  const turn = value as TouchTurn;
  return (
    typeof turn.id === 'string' &&
    (turn.who === 'milo' || turn.who === 'mouse') &&
    (turn.order === undefined || (turn.order === true && turn.who === 'mouse')) &&
    isGestureId(turn.target) &&
    Array.isArray(turn.choices) &&
    turn.choices.every(isGestureId) &&
    turn.choices.includes(turn.target)
  );
}
