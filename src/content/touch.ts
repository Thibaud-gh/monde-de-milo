import type { CardTurn } from './cardTurns';
import { movers, type Mover } from './garden';
import { addWritten } from './narration';
import { shuffled, type ActivityId } from './week1';

// Garden chapter 3, « Touche ton nez ! »: moving the body. Each gesture is heard as an
// order (« Touche ton nez ! », « Lève les bras ! ») and as what the one doing it says
// (« Je touche mon nez ! », « Je lève les bras ! »). « Touche » takes « ton », « ta » and « tes »;
// « lève » and « baisse » take « le », « la », « les », as French says them; so do « ouvre »
// and « ferme » (les yeux, la bouche) and « tire » (la langue). The six moves of chapter 1
// join them as orders, without a part: « Saute ! », « Cours ! »…
export const verbs = {
  touch: { order: 'Touche', me: 'Je touche', word: 'Touche !' },
  raise: { order: 'Lève', me: 'Je lève', word: 'Lève !' },
  lower: { order: 'Baisse', me: 'Je baisse', word: 'Baisse !' },
  open: { order: 'Ouvre', me: 'J’ouvre', word: 'Ouvre !' },
  close: { order: 'Ferme', me: 'Je ferme', word: 'Ferme !' },
  pull: { order: 'Tire', me: 'Je tire', word: 'Tire !' },
  jump: { order: 'Saute', me: 'Je saute', word: 'Saute !' },
  dance: { order: 'Danse', me: 'Je danse', word: 'Danse !' },
  turn: { order: 'Tourne', me: 'Je tourne', word: 'Tourne !' },
  run: { order: 'Cours', me: 'Je cours', word: 'Cours !' },
  sleep: { order: 'Dors', me: 'Je dors', word: 'Dors !' },
  walk: { order: 'Marche', me: 'Je marche', word: 'Marche !' },
} as const;
export type Verb = keyof typeof verbs;

// The parts each verb goes with, as said after it: to someone else, and of oneself. Every
// body word can be touched in « Jacques a dit »; the listening game touches only the first
// four (`cardTouchParts`).
export const touchParts = {
  head: { yours: 'ta tête', mine: 'ma tête', word: 'la tête' },
  nose: { yours: 'ton nez', mine: 'mon nez', word: 'le nez' },
  belly: { yours: 'ton ventre', mine: 'mon ventre', word: 'le ventre' },
  foot: { yours: 'ton pied', mine: 'mon pied', word: 'le pied' },
  arms: { yours: 'tes bras', mine: 'mes bras', word: 'les bras' },
  hand: { yours: 'ta main', mine: 'ma main', word: 'la main' },
  eyes: { yours: 'tes yeux', mine: 'mes yeux', word: 'les yeux' },
  mouth: { yours: 'ta bouche', mine: 'ma bouche', word: 'la bouche' },
  tongue: { yours: 'ta langue', mine: 'ma langue', word: 'la langue' },
} as const;
export const cardTouchParts = ['head', 'nose', 'belly', 'foot'] as const;
export const jacquesTouchParts = ['arms', 'hand', 'eyes', 'mouth', 'tongue'] as const;
export const liftParts = {
  arms: { yours: 'les bras', mine: 'les bras', word: 'les bras' },
  head: { yours: 'la tête', mine: 'la tête', word: 'la tête' },
  hand: { yours: 'la main', mine: 'la main', word: 'la main' },
} as const;
export const faceParts = {
  eyes: { yours: 'les yeux', mine: 'les yeux', word: 'les yeux' },
  mouth: { yours: 'la bouche', mine: 'la bouche', word: 'la bouche' },
  tongue: { yours: 'la langue', mine: 'la langue', word: 'la langue' },
} as const;
export type TouchPart = keyof typeof touchParts;
export type LiftPart = keyof typeof liftParts;
export type FacePart = keyof typeof faceParts;
export type BodyWord = TouchPart | LiftPart | FacePart;
export type Move = 'jump' | 'dance' | 'turn' | 'run' | 'sleep' | 'walk';

export type Gesture =
  | { verb: 'touch'; part: TouchPart }
  | { verb: 'raise' | 'lower'; part: LiftPart }
  | { verb: 'open' | 'close'; part: 'eyes' | 'mouth' }
  | { verb: 'pull'; part: 'tongue' }
  | { verb: Move };

const touch = (part: TouchPart): Gesture => ({ verb: 'touch', part });
const lift = (verb: 'raise' | 'lower', part: LiftPart): Gesture => ({ verb, part });
const cardTouches = cardTouchParts.map(touch);
const liftsAndFaces: Gesture[] = [
  ...(Object.keys(liftParts) as LiftPart[]).flatMap(part => [lift('raise', part), lift('lower', part)]),
  { verb: 'open', part: 'eyes' },
  { verb: 'close', part: 'eyes' },
  { verb: 'open', part: 'mouth' },
  { verb: 'close', part: 'mouth' },
  { verb: 'pull', part: 'tongue' },
];
// The fifteen gestures of the body that the listening game shows on its cards: something
// done with a part of it.
export const bodyGestures: Gesture[] = [...cardTouches, ...liftsAndFaces];
// The other five parts to touch, and the moves of chapter 1, which « Jacques a dit » adds
// to them.
export const jacquesTouches: Gesture[] = jacquesTouchParts.map(touch);
export const moveGestures: Gesture[] = (['jump', 'dance', 'turn', 'run', 'sleep', 'walk'] as const).map(
  verb => ({
    verb,
  }),
);
// The twenty-six gestures, in the order the parent's dashboard lists them: the nine parts
// to touch together, then up and down, the face and the moves.
export const gestures: Gesture[] = [...cardTouches, ...jacquesTouches, ...liftsAndFaces, ...moveGestures];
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
  if (gesture.verb === 'touch') return touchParts[gesture.part];
  if (gesture.verb === 'raise' || gesture.verb === 'lower') return liftParts[gesture.part];
  return faceParts[gesture.part as FacePart];
}
// How a gesture is grouped on the dashboard, and how long it takes.
export type GestureKind = 'touch' | 'lift' | 'face' | 'move';
export function kindOf(id: GestureId): GestureKind {
  const gesture = gestureById(id);
  if (!gesture || !('part' in gesture)) return 'move';
  if (gesture.verb === 'touch') return 'touch';
  return gesture.verb === 'raise' || gesture.verb === 'lower' ? 'lift' : 'face';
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

// The clips. Milo and the mouse give each other orders and say what they do; both can be
// caught moving when Jacques did not say. The narrator models the child's line
// (« Jacques a dit… », then the whole order) and names the verbs and parts on her reminder.
export const touchClips = {
  miloOrder: (gesture: Gesture) => `touch-order-${gestureId(gesture)}`,
  miloMe: (gesture: Gesture) => `touch-me-${gestureId(gesture)}`,
  mouseOrder: (gesture: Gesture) => `mouse-touch-order-${gestureId(gesture)}`,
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
  eyes: 'les yeux',
  mouth: 'la bouche',
  tongue: 'la langue',
};

// What each clip says, as written here. The clips are recorded from the corpora in
// scripts/; until a line is in them (and recorded), it is shown with this text, without
// sound. The corpora's texts must be these.
export function touchTexts(): Record<string, string> {
  const texts: Record<string, string> = {};
  for (const gesture of gestures) {
    texts[touchClips.miloMe(gesture)] = meLine(gesture);
    texts[touchClips.mouseMe(gesture)] = meLine(gesture);
    texts[touchClips.jacques(gesture)] = jacquesLine(gesture);
  }
  for (const gesture of bodyGestures) {
    texts[touchClips.miloOrder(gesture)] = orderLine(gesture);
    texts[touchClips.mouseOrder(gesture)] = orderLine(gesture);
  }
  texts[touchClips.miloCaught] = caughtLine;
  texts[touchClips.mouseCaught] = caughtLine;
  texts[touchClips.miloOops] = oopsLine;
  texts[touchClips.mouseOops] = oopsLine;
  texts[touchClips.jacquesStarter] = jacquesStarterLine;
  for (const verb of Object.keys(verbs) as Verb[]) texts[touchClips.verb(verb)] = verbs[verb].word;
  for (const part of Object.keys(bodyWords) as BodyWord[]) texts[touchClips.part(part)] = bodyWords[part];
  return texts;
}
addWritten(touchTexts());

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
// the face changes nothing; a move (jump, dance, turn, run, sleep, walk) brings all down.
export function afterGesture(raised: readonly Up[], id: GestureId): Up[] {
  const gesture = gestureById(id);
  if (!gesture) return [...raised];
  if (gesture.verb === 'raise') return liftUp(raised, gesture.part);
  if (gesture.verb === 'lower') return liftDown(raised, gesture.part);
  if (gesture.verb === 'touch') return raised.filter(up => up === 'head');
  if (kindOf(id) === 'face') return [...raised];
  return [];
}
export function isUp(value: unknown): value is Up {
  return value === 'other' || (typeof value === 'string' && Object.hasOwn(liftParts, value));
}

// ---------- The listening game, « Écoute bien ! » ----------
// The garden's card game (CardListening), with orders. Milo and the mouse take turns to
// give each other an order (« Touche ton nez ! »); the four cards show the one who is told
// doing four gestures, and she touches the one that was asked. Then that one really does
// it and says so: « Je touche mon nez ! ». Every turn is an order (`order`), and `who` is
// the one who obeys; the other gives it. Only gestures of the body: the moves of chapter 1
// are left to « Jacques a dit ».
export type TouchTurn = CardTurn<GestureId>;

const bodyIds = bodyGestures.map(gestureId);
const touches = bodyIds.filter(id => kindOf(id) === 'touch');
const lifts = bodyIds.filter(id => kindOf(id) === 'lift');
const faces = bodyIds.filter(id => kindOf(id) === 'face');
export const touchLevels: Record<ActivityId, { fresh: GestureId[]; cards: number; turns: number }> = {
  // The four parts to touch, and up and down for the arms, the head and the hand. When the
  // order is up or down, the card doing the opposite is always there, so only the verb
  // tells them apart.
  find: { fresh: [...touches, ...lifts], cards: 4, turns: 10 },
  // The face: open and close the eyes and the mouth, stick the tongue out; stage 1's
  // gestures come back among the cards.
  give: { fresh: faces, cards: 4, turns: 8 },
  // All fifteen mixed, nothing new.
  mission: { fresh: [], cards: 4, turns: 10 },
};
export function knownGestures(activity: ActivityId): GestureId[] {
  if (activity === 'find') return [...touches, ...lifts];
  return bodyIds;
}
export const touchTitles: Record<ActivityId, string> = {
  find: 'Touche ton nez !',
  give: 'Tire la langue !',
  mission: 'Tout le monde bouge !',
};

// « Lève les bras ! » and « Baisse les bras ! » are each other's opposite, as are « Ouvre
// les yeux ! » and « Ferme les yeux ! ».
const opposites: Partial<Record<Verb, Verb>> = {
  raise: 'lower',
  lower: 'raise',
  open: 'close',
  close: 'open',
};
export function oppositeOf(id: GestureId): GestureId | undefined {
  const gesture = gestureById(id);
  const verb = gesture && opposites[gesture.verb];
  if (!gesture || !('part' in gesture) || !verb) return undefined;
  return `${verb}-${gesture.part}`;
}

// The things a level asks for, one per turn: each new gesture once, the extra turns going
// to new ones too, and never the same twice in a row. Stage 3 asks ten different ones.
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
  const { cards } = touchLevels[activity];
  const known = knownGestures(activity);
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
    // Milo tells the mouse first, then the mouse tells Milo, and so on.
    return {
      id: crypto.randomUUID(),
      who: i % 2 === 0 ? 'mouse' : 'milo',
      target,
      choices: shuffled(pick, random),
      order: true,
    };
  });
}

// The clips of a turn: the order she answers, said by the other one (also the example's
// first line); and once she has found it, the one who was told saying what they do (also
// the example's second line). A turn saved without `order` is one of the first version,
// where the one shown said what they did.
type Said = { who: Mover; target: GestureId; order?: boolean };
export function touchAskClip({ who, target, order }: Said) {
  const gesture = gestureById(target)!;
  if (order) return who === 'mouse' ? touchClips.miloOrder(gesture) : touchClips.mouseOrder(gesture);
  return who === 'milo' ? touchClips.miloMe(gesture) : touchClips.mouseMe(gesture);
}
export function touchCheerClip({ who, target }: Said) {
  const gesture = gestureById(target)!;
  return who === 'milo' ? touchClips.miloMe(gesture) : touchClips.mouseMe(gesture);
}
export function touchLabel(who: Mover, target: GestureId) {
  return `${movers[who]} : ${meLine(gestureById(target)!)}`;
}

// Turns saved by an earlier version of the game (without orders) are not resumed.
export function isTouchTurn(value: unknown): value is TouchTurn {
  if (!value || typeof value !== 'object') return false;
  const turn = value as TouchTurn;
  return (
    typeof turn.id === 'string' &&
    (turn.who === 'milo' || turn.who === 'mouse') &&
    turn.order === true &&
    isGestureId(turn.target) &&
    Array.isArray(turn.choices) &&
    turn.choices.every(isGestureId) &&
    turn.choices.includes(turn.target)
  );
}
