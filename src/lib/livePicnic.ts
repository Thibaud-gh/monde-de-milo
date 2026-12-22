import { cafeFoods } from '../content/cafe';
import type { Mover } from '../content/garden';
import { drinkParts, gameClips, partList } from '../content/picnicGame';
import type { PicnicPart } from '../content/picnic';
import { isDrink, matchesNeed, type Need } from '../content/session3';
import { shuffled, type Food } from '../content/week1';
import { hintKind, isHintKind, type CafeAction, type HintKind } from './liveCafe';

// Garden chapter 4's speaking game, « Le pique-nique », played over the same live channel as
// the other speaking games. Three things, two to eat and one to drink, lie on the blanket
// between Milo and the mouse, one round for each. In a round the guest says « J’ai faim. » or « J’ai soif. »;
// she offers something that fits (`offer`); it ends up on the guest's head, nose, hand or
// foot, and she says where (`find`); they eat or drink it, and she says what they do
// (`tell`). The parent taps what she said each time.
export const picnicRounds = 3;
export type PicnicBusy =
  // They settle, the first guest says what they need; then the narrator: « À toi de parler ! »
  | 'opening'
  // The next guest says what they need.
  | 'asking'
  // What she offered does not fit: « Non, merci. », and it stays on the blanket.
  | 'refusing'
  // « Oui, s’il te plaît. »: it goes to the guest, and the narrator asks where it is.
  | 'accepting'
  // She named another part: « Ma tête ? Non. », and it wiggles where it really is.
  | 'wrong'
  // « Oui ! Sur la tête ! »: the guest starts on it, and the narrator asks what they do.
  | 'found'
  // « Je mange le pain ! », and it is finished.
  | 'told';
export type PicnicPhase = 'offer' | 'find' | 'tell' | 'finished';
// Whose turn a round is, what they need, and where what they are given ends up.
export type PicnicRound = { who: Mover; need: Need; part: PicnicPart };
export type PicnicState = {
  game: 'picnic';
  id: string;
  version: number;
  round: number;
  phase: PicnicPhase;
  // The three things of this game, by their place on the blanket.
  items: Food[];
  plan: PicnicRound[];
  // What the guests have taken, one a round, this round's included.
  taken: Food[];
  // What she offered last, when it was refused, and the part she named last, when it was
  // not there.
  refused: Food | null;
  said: PicnicPart | null;
  hints: number;
  // The narrator's clip last played as a model of her line.
  model: string | null;
  busy?: PicnicBusy;
};
export type PicnicCommand = {
  id: string;
  version: number;
  action: CafeAction;
  commandId: string;
  food?: Food;
  part?: PicnicPart;
  hint?: HintKind;
};

const isFoodToEat = (food: Food) => !isDrink(food);

// Every way to put the three things on three different parts, given what each round needs: a
// drink stands on a head or a hand only.
function placings(needs: Need[]) {
  let ways: PicnicPart[][] = [[]];
  for (const need of needs) {
    const parts = need === 'thirsty' ? drinkParts : partList;
    ways = ways.flatMap(way => parts.filter(part => !way.includes(part)).map(part => [...way, part]));
  }
  return ways;
}

// A new game: two foods and a drink, in any order. `last` is the game played just before, when
// she plays again: the new one has the other two foods and the other drink, and the other
// guest starts, so that two games in a row show all six.
export function newPicnic(id: string, random = Math.random, last?: PicnicState): PicnicState {
  const fresh = shuffled(
    cafeFoods.filter(food => !last?.items.includes(food)),
    random,
  );
  const items = shuffled(
    [...fresh.filter(isFoodToEat).slice(0, picnicRounds - 1), ...fresh.filter(isDrink).slice(0, 1)],
    random,
  );
  // One need for each thing on the blanket, so whatever she has given before, something that
  // fits is always left; both needs come up in every game, and the first guest can always be
  // offered something that does not fit.
  const needs = shuffled(
    items.map((item): Need => (isDrink(item) ? 'thirsty' : 'hungry')),
    random,
  );
  const parts = shuffled(placings(needs), random)[0];
  const other = (who: Mover): Mover => (who === 'milo' ? 'mouse' : 'milo');
  const first = last ? other(last.plan[0].who) : random() < 0.5 ? 'milo' : 'mouse';
  return {
    game: 'picnic',
    id,
    version: 0,
    round: 1,
    phase: 'offer',
    items,
    plan: needs.map((need, i) => ({ who: i % 2 ? other(first) : first, need, part: parts[i] })),
    taken: [],
    refused: null,
    said: null,
    hints: 0,
    model: null,
  };
}

export function currentRound(state: PicnicState) {
  return state.plan[state.round - 1];
}
// What the guest of the round has been given.
export function currentFood(state: PicnicState): Food | undefined {
  return state.taken[state.round - 1];
}
// What is still on the blanket.
export function leftOnBlanket(state: PicnicState) {
  return state.items.filter(item => !state.taken.includes(item));
}
// Whether the guest of the round says yes to it.
export function guestAccepts(state: PicnicState, food: Food) {
  return !state.taken.includes(food) && matchesNeed(currentRound(state).need, food);
}
// What the round sound button plays while the game waits for her answer: what she is
// answering, whatever was said since (« À toi de parler ! », a hint, « Non, merci. »).
export function picnicQuestion(state: PicnicState): string | undefined {
  if (state.busy || state.phase === 'finished') return;
  const { who, need } = currentRound(state);
  if (state.phase === 'offer') return gameClips.need(who, need);
  if (state.phase === 'find') return gameClips.where(currentFood(state)!);
  return gameClips.what(who);
}
export function openPicnic(state: PicnicState): PicnicState {
  return { ...state, version: state.version + 1, busy: 'opening' };
}

export function advancePicnic(state: PicnicState, command: PicnicCommand): PicnicState | undefined {
  if (
    state.id !== command.id ||
    state.version !== command.version ||
    state.busy ||
    state.phase === 'finished'
  )
    return;
  const next = { ...state, version: state.version + 1 };
  const { who, part } = currentRound(state);
  // The narrator's starter, or the whole sentence (see HintKind).
  const hint = (starter: string, whole: string) =>
    hintKind(command, state.hints) === 'starter'
      ? { ...next, hints: 1, model: starter }
      : { ...next, hints: 2, model: whole };
  const said = { hints: 0, model: null };

  if (state.phase === 'offer') {
    const { food } = command;
    // What has been eaten cannot be offered again.
    if (food && !leftOnBlanket(state).includes(food)) return;
    if (command.action === 'hint') {
      // The one the parent picks, or else one the guest would take.
      const offered = food ?? leftOnBlanket(state).find(item => guestAccepts(state, item))!;
      return hint(gameClips.offerStarter, gameClips.offer(offered));
    }
    if (!food) return;
    // A hint given before a refusal still counts for the offer that follows it.
    if (!guestAccepts(state, food)) return { ...next, refused: food, model: null, busy: 'refusing' };
    return {
      ...next,
      ...said,
      phase: 'find',
      taken: [...state.taken, food],
      refused: null,
      said: null,
      busy: 'accepting',
    };
  }
  if (state.phase === 'find') {
    if (command.action === 'hint') return hint(gameClips.onStarter, gameClips.on(command.part ?? part));
    if (!command.part) return;
    if (command.part !== part) return { ...next, said: command.part, model: null, busy: 'wrong' };
    return { ...next, ...said, phase: 'tell', said: null, busy: 'found' };
  }
  if (command.action === 'hint')
    return hint(gameClips.tellStarter(who), gameClips.tell(who, currentFood(state)!));
  return { ...next, model: null, busy: 'told' };
}

// What follows once the iPad has finished playing a reaction.
export function settlePicnic(state: PicnicState): PicnicState | undefined {
  if (!state.busy) return;
  const next = { ...state, version: state.version + 1, busy: undefined };
  if (state.busy !== 'told') return next;
  const fresh = { hints: 0, model: null, refused: null, said: null };
  if (state.round === picnicRounds) return { ...next, ...fresh, phase: 'finished' };
  return { ...next, ...fresh, round: state.round + 1, phase: 'offer', busy: 'asking' };
}

const isFood = (value: unknown): value is Food => cafeFoods.includes(value as Food);
const isPart = (value: unknown): value is PicnicPart => partList.includes(value as PicnicPart);
const phases: unknown[] = ['offer', 'find', 'tell', 'finished'];
// Which reactions belong to each step.
const reactions: Record<PicnicPhase, unknown[]> = {
  offer: [undefined, 'opening', 'asking', 'refusing'],
  find: [undefined, 'accepting', 'wrong'],
  tell: [undefined, 'found', 'told'],
  finished: [undefined],
};
const actions: unknown[] = ['hint', 'approve', 'helped', 'continue'];

function isPlan(plan: unknown, items: Food[]): plan is PicnicRound[] {
  if (!Array.isArray(plan) || plan.length !== picnicRounds) return false;
  const rounds = plan as PicnicRound[];
  return (
    rounds.every(
      (round, i) =>
        !!round &&
        typeof round === 'object' &&
        (round.who === 'milo' || round.who === 'mouse') &&
        round.who !== rounds[i - 1]?.who &&
        (round.need === 'hungry' || round.need === 'thirsty') &&
        (round.need === 'thirsty' ? drinkParts : partList).includes(round.part),
    ) &&
    new Set(rounds.map(round => round.part)).size === picnicRounds &&
    rounds.filter(round => round.need === 'thirsty').length === items.filter(isDrink).length
  );
}

export function isPicnicState(value: unknown): value is PicnicState {
  if (!value || typeof value !== 'object') return false;
  const state = value as PicnicState;
  if (
    state.game !== 'picnic' ||
    typeof state.id !== 'string' ||
    !Number.isInteger(state.version) ||
    !Number.isInteger(state.round) ||
    state.round < 1 ||
    state.round > picnicRounds ||
    !phases.includes(state.phase) ||
    !Array.isArray(state.items) ||
    state.items.length !== picnicRounds ||
    !state.items.every(isFood) ||
    new Set(state.items).size !== picnicRounds ||
    state.items.filter(isDrink).length !== 1 ||
    !isPlan(state.plan, state.items) ||
    !Array.isArray(state.taken)
  )
    return false;
  return (
    // One thing a round, each what its guest needed.
    state.taken.length === state.round - (state.phase === 'offer' ? 1 : 0) &&
    new Set(state.taken).size === state.taken.length &&
    state.taken.every((food, i) => state.items.includes(food) && matchesNeed(state.plan[i].need, food)) &&
    (state.phase !== 'finished' || state.round === picnicRounds) &&
    (state.refused === null || isFood(state.refused)) &&
    (state.said === null || isPart(state.said)) &&
    Number.isInteger(state.hints) &&
    state.hints >= 0 &&
    state.hints <= 2 &&
    (state.model === null || typeof state.model === 'string') &&
    reactions[state.phase].includes(state.busy)
  );
}

export function isPicnicCommand(value: unknown): value is PicnicCommand {
  if (!value || typeof value !== 'object') return false;
  const command = value as PicnicCommand;
  return (
    typeof command.id === 'string' &&
    typeof command.commandId === 'string' &&
    Number.isInteger(command.version) &&
    actions.includes(command.action) &&
    (command.food === undefined || isFood(command.food)) &&
    (command.part === undefined || isPart(command.part)) &&
    isHintKind(command.hint)
  );
}
