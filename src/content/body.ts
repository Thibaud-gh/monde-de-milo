import { makeCardTurns, type CardTurn } from './cardTurns';
import { movers, type Mover } from './garden';
import type { ActivityId } from './week1';

// Garden chapter 2's body parts. Milo and the mouse talk about their own body, so each
// part is heard with « mon » or « ma »: « Où est mon nez ? », « C’est mon nez ! ».
export const parts = {
  head: { name: 'la tête', mine: 'ma tête' },
  hand: { name: 'la main', mine: 'ma main' },
  foot: { name: 'le pied', mine: 'mon pied' },
  nose: { name: 'le nez', mine: 'mon nez' },
  belly: { name: 'le ventre', mine: 'mon ventre' },
} as const;
export type Part = keyof typeof parts;
export const allParts = Object.keys(parts) as Part[];
export function isPart(value: unknown): value is Part {
  return typeof value === 'string' && Object.hasOwn(parts, value);
}
export type Shown = { who: Mover; part: Part };
export type PartTurn = CardTurn<Part>;

// The first level takes three parts that are far from each other on the body; the second
// adds the two in the middle; the third, played again and again, mixes all five.
const order: ActivityId[] = ['find', 'give', 'mission'];
export const partLevels: Record<ActivityId, { fresh: Part[]; cards: number; turns: number }> = {
  find: { fresh: ['head', 'hand', 'foot'], cards: 2, turns: 6 },
  give: { fresh: ['nose', 'belly'], cards: 4, turns: 6 },
  mission: { fresh: [], cards: 4, turns: 8 },
};
export function knownParts(activity: ActivityId) {
  return order.slice(0, order.indexOf(activity) + 1).flatMap(level => partLevels[level].fresh);
}
export const partTitles: Record<ActivityId, string> = {
  find: 'Ma tête, ma main, mon pied',
  give: 'Mon nez, mon ventre',
  mission: 'Des pieds à la tête',
};

// The clips, in the voice of the one who speaks: the question she answers by touch, the
// part named as an example, and « Oui ! C’est mon nez ! » once she has found it.
const voice = (who: Mover) => (who === 'milo' ? 'body' : 'mouse-body');
export function askClip({ who, part }: Shown) {
  return `${voice(who)}-ask-${part}`;
}
export function showClip({ who, part }: Shown) {
  return `${voice(who)}-show-${part}`;
}
export function foundClip({ who, part }: Shown) {
  return `${voice(who)}-yes-${part}`;
}
export const partLines = {
  ask: (part: Part) => `Où est ${parts[part].mine} ?`,
  show: (part: Part) => `C’est ${parts[part].mine} !`,
  yes: (part: Part) => `Oui ! C’est ${parts[part].mine} !`,
};
export function partLabel(who: Mover, part: Part) {
  return `${movers[who]} : ${parts[part].name}`;
}

export function makePartTurns(activity: ActivityId, random = Math.random): PartTurn[] {
  return makeCardTurns({ ...partLevels[activity], known: knownParts(activity) }, random);
}

export function isPartTurn(value: unknown): value is PartTurn {
  if (!value || typeof value !== 'object') return false;
  const turn = value as PartTurn;
  return (
    typeof turn.id === 'string' &&
    (turn.who === 'milo' || turn.who === 'mouse') &&
    isPart(turn.target) &&
    Array.isArray(turn.choices) &&
    turn.choices.every(isPart) &&
    turn.choices.includes(turn.target)
  );
}
