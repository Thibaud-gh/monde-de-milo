import { shuffled, type ActivityId } from './week1';

// Garden chapter 1's moves. In the listening game Milo or the mouse says « Je saute ! » and
// she finds the picture; in the speaking game she says « Milo saute. » herself.
export const moves = {
  jump: { third: 'saute', first: 'Je saute !', label: 'sauter' },
  dance: { third: 'danse', first: 'Je danse !', label: 'danser' },
  turn: { third: 'tourne', first: 'Je tourne !', label: 'tourner' },
  run: { third: 'court', first: 'Je cours !', label: 'courir' },
  sleep: { third: 'dort', first: 'Je dors !', label: 'dormir' },
  walk: { third: 'marche', first: 'Je marche !', label: 'marcher' },
  fall: { third: 'tombe', first: 'Je tombe !', label: 'tomber' },
} as const;
export type Move = keyof typeof moves;
export const allMoves = Object.keys(moves) as Move[];
// « Que fait Milo ? » keeps to the first five moves, which have the narrator's hints.
export const speakingMoves: Move[] = ['jump', 'dance', 'turn', 'run', 'sleep'];
export function isMove(value: unknown): value is Move {
  return typeof value === 'string' && Object.hasOwn(moves, value);
}

// Who is moving: Milo, or the mouse from the café, who has come to play in the garden.
export type Mover = 'milo' | 'mouse';
export const movers: Record<Mover, string> = { milo: 'Milo', mouse: 'La souris' };
export type Mime = { who: Mover; move: Move };

export function describe({ who, move }: Mime) {
  return `${movers[who]} ${moves[move].third}.`;
}

// One mover per turn: Milo or the mouse says what they are doing, and every picture shows
// that same one, so only the move tells them apart.
export type MoveTurn = { id: string; who: Mover; move: Move; choices: Move[] };

// Each level brings new moves, shown first as examples, then mixed with the ones she knows.
const order: ActivityId[] = ['find', 'give', 'mission'];
export const moveLevels: Record<ActivityId, { fresh: Move[]; cards: number; turns: number }> = {
  find: { fresh: ['jump', 'dance', 'sleep'], cards: 2, turns: 6 },
  give: { fresh: ['turn', 'run'], cards: 4, turns: 6 },
  mission: { fresh: ['walk', 'fall'], cards: 4, turns: 8 },
};
export function knownMoves(activity: ActivityId) {
  return order.slice(0, order.indexOf(activity) + 1).flatMap(level => moveLevels[level].fresh);
}
export const moveTitles: Record<ActivityId, string> = {
  find: 'Je saute, je danse…',
  give: 'Je tourne, je cours…',
  mission: 'La grande danse',
};

// The line the mover says, in their own voice.
export function sayClip({ who, move }: Mime) {
  return who === 'milo' ? `garden-say-${move}` : `mouse-move-${move}`;
}
export function sayText({ move }: Mime) {
  return moves[move].first;
}
// « Oui ! Je saute ! » once she has found it.
export function cheerClip({ who, move }: Mime) {
  return who === 'milo' ? `garden-yes-${move}` : `mouse-oui-${move}`;
}
// The examples alternate between Milo and the mouse.
export function examples(list: Move[]): Mime[] {
  return list.map((move, i) => ({ who: i % 2 === 0 ? 'milo' : 'mouse', move }));
}

// Every move she knows comes up; extra turns go to the new ones, and the same move
// never comes twice in a row.
function targets(activity: ActivityId, random: () => number) {
  const { fresh, turns } = moveLevels[activity];
  const known = knownMoves(activity);
  const pool = [...known];
  while (pool.length < turns) pool.push(...shuffled(fresh, random));
  let list = shuffled(pool.slice(0, Math.max(turns, known.length)), random).slice(0, turns);
  for (let tries = 0; tries < 20 && list.some((move, i) => move === list[i - 1]); tries++)
    list = shuffled(list, random);
  return list;
}

export function makeMoveTurns(activity: ActivityId, random = Math.random): MoveTurn[] {
  const { cards, turns } = moveLevels[activity];
  const known = knownMoves(activity);
  const who = shuffled(
    Array.from({ length: turns }, (_, i): Mover => (i % 2 === 0 ? 'milo' : 'mouse')),
    random,
  );
  return targets(activity, random).map((move, i) => {
    const others = shuffled(
      known.filter(each => each !== move),
      random,
    ).slice(0, cards - 1);
    return { id: crypto.randomUUID(), who: who[i], move, choices: shuffled([move, ...others], random) };
  });
}

// Turns saved by an earlier version of the game are not resumed.
export function isMoveTurn(value: unknown): value is MoveTurn {
  if (!value || typeof value !== 'object') return false;
  const turn = value as MoveTurn;
  return (
    typeof turn.id === 'string' &&
    (turn.who === 'milo' || turn.who === 'mouse') &&
    isMove(turn.move) &&
    Array.isArray(turn.choices) &&
    turn.choices.every(isMove) &&
    turn.choices.includes(turn.move)
  );
}
