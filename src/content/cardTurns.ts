import type { Mover } from './garden';
import { shuffled } from './week1';

// The garden's listening games share one shape: Milo or the mouse says a line, and she
// touches the card that shows it. Every card of a turn shows the one who is speaking, so
// only the thing said tells the cards apart.
export type CardTurn<Item> = {
  id: string;
  who: Mover;
  target: Item;
  choices: Item[];
  // The line is the other one's order to the one the cards show (garden chapter 3: Milo
  // tells the mouse « Touche ton nez ! », or she tells him), rather than what the one shown
  // says of themselves.
  order?: boolean;
};
export type CardLevel<Item> = {
  // Everything she has met so far, this level's new things included.
  known: Item[];
  fresh: Item[];
  cards: number;
  turns: number;
};

// Every known thing comes up; the extra turns go to the new ones (or, at a level without
// anything new, to any of them), and the same thing never comes twice in a row.
function targets<Item>({ known, fresh, turns }: CardLevel<Item>, random: () => number) {
  const extra = fresh.length ? fresh : known;
  const pool = [...known];
  while (pool.length < turns) pool.push(...shuffled(extra, random));
  let list = shuffled(pool.slice(0, Math.max(turns, known.length)), random).slice(0, turns);
  for (let tries = 0; tries < 20 && list.some((item, i) => item === list[i - 1]); tries++)
    list = shuffled(list, random);
  return list;
}

export function makeCardTurns<Item>(level: CardLevel<Item>, random = Math.random): CardTurn<Item>[] {
  const { known, cards, turns } = level;
  // Milo and the mouse speak equally often.
  const who = shuffled(
    Array.from({ length: turns }, (_, i): Mover => (i % 2 === 0 ? 'milo' : 'mouse')),
    random,
  );
  return targets(level, random).map((target, i) => {
    const others = shuffled(
      known.filter(each => each !== target),
      random,
    ).slice(0, cards - 1);
    return { id: crypto.randomUUID(), who: who[i], target, choices: shuffled([target, ...others], random) };
  });
}

// Milo and the mouse take turns to show a list of things, as a level's examples.
export function takeTurns<Item>(list: Item[], first: Mover = 'milo'): { who: Mover; item: Item }[] {
  const second: Mover = first === 'milo' ? 'mouse' : 'milo';
  return list.map((item, i) => ({ who: i % 2 === 0 ? first : second, item }));
}
