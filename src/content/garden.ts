import { shuffled, type ActivityId } from './week1';

// Garden chapter 1: five moves. She hears them as orders (« Saute ! »), then as what
// someone is doing (« Milo saute. »), and in the speaking game she says it herself.
export const moves = {
  jump: { command: 'Saute !', third: 'saute', first: 'Je saute !', label: 'sauter' },
  dance: { command: 'Danse !', third: 'danse', first: 'Je danse !', label: 'danser' },
  turn: { command: 'Tourne !', third: 'tourne', first: 'Je tourne !', label: 'tourner' },
  run: { command: 'Cours !', third: 'court', first: 'Je cours !', label: 'courir' },
  sleep: { command: 'Dors !', third: 'dort', first: 'Je dors !', label: 'dormir' },
} as const;
export type Move = keyof typeof moves;
export const allMoves = Object.keys(moves) as Move[];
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
// The narrator says every prompt; the one who moved answers in their own voice.
export function promptClip(turn: MoveTurn) {
  return turn.kind === 'command' ? `narrator-cmd-${turn.move}` : `narrator-${turn.who}-${turn.move}`;
}
export function promptText(turn: MoveTurn) {
  return turn.kind === 'command' ? moves[turn.move].command : describe(turn);
}
export function cheerClip(who: Mover, move: Move) {
  return who === 'mouse' ? `mouse-move-${move}` : `garden-yes-${move}`;
}

export type MoveTurn =
  | { id: string; kind: 'command'; who: 'milo'; move: Move; choices: Mime[] }
  | { id: string; kind: 'describe'; who: Mover; move: Move; choices: Mime[] };

export const moveTitles: Record<ActivityId, string> = {
  find: 'Fais bouger Milo',
  give: 'Qui fait quoi ?',
  mission: 'La grande danse',
};

function others(move: Move, count: number, random: () => number) {
  return shuffled(
    allMoves.filter(each => each !== move),
    random,
  ).slice(0, count);
}
function command(move: Move, options: number, random: () => number): MoveTurn {
  const choices = shuffled([move, ...others(move, options - 1, random)], random).map(each => ({
    who: 'milo' as const,
    move: each,
  }));
  return { id: crypto.randomUUID(), kind: 'command', who: 'milo', move, choices };
}
// Milo and the mouse each do one of the same two moves, in both pairings: only the
// whole sentence, who and what, picks the right picture.
function description(who: Mover, move: Move, random: () => number): MoveTurn {
  const [other] = others(move, 1, random);
  const choices = shuffled<Mime>(
    [
      { who: 'milo', move },
      { who: 'milo', move: other },
      { who: 'mouse', move },
      { who: 'mouse', move: other },
    ],
    random,
  );
  return { id: crypto.randomUUID(), kind: 'describe', who, move, choices };
}
// Every move comes up in a round of five or more; extra turns are drawn at random.
function targets(count: number, random: () => number) {
  const list = shuffled(allMoves, random);
  while (list.length < count) list.push(shuffled(allMoves, random)[0]);
  return list.slice(0, count);
}

export function makeMoveTurns(activity: ActivityId, random = Math.random): MoveTurn[] {
  if (activity === 'find') return targets(6, random).map(move => command(move, 2, random));
  const who = (i: number): Mover => (i % 2 === 0 ? 'milo' : 'mouse');
  if (activity === 'give') {
    const people = shuffled([0, 1, 2, 3, 4, 5].map(who), random);
    return targets(6, random).map((move, i) => description(people[i], move, random));
  }
  const [orders, sentences] = [targets(4, random), targets(4, random)];
  const people = shuffled([0, 1, 2, 3].map(who), random);
  return shuffled(
    [
      ...orders.map(move => command(move, 3, random)),
      ...sentences.map((move, i) => description(people[i], move, random)),
    ],
    random,
  );
}

export function chosenRight(turn: MoveTurn, choice: Mime) {
  return choice.move === turn.move && choice.who === turn.who;
}
