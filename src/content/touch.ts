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
