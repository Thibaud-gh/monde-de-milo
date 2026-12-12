import { cafeFoods } from '../content/cafe';
import {
  isOddity,
  matchesNeed,
  oddities,
  servingNeed,
  type Need,
  type Oddity,
  type Serving,
} from '../content/session3';
import { foods, shuffled, type Food } from '../content/week1';
import { hintKind, isHintKind, type CafeAction, type HintKind } from './liveCafe';

// Chapter 3's speaking game, played over the same live channel as the little café.
// Part 1: the child is the waiter and offers something to three customers.
// Part 2: the roles swap. Milo asks, and the child says what she needs, answers his
// offer and says what she is doing.
export const serviceRounds = 3;
// How often Milo the waiter brings a shoe or a glass of sock juice instead.
export const oddChance = 0.15;
export type Customer = { who: 'milo' | 'mouse'; need: Need };
export const customers: Customer[] = [
  { who: 'milo', need: 'hungry' },
  { who: 'milo', need: 'thirsty' },
  // The mouse from the chapter's story: she only wants cheese.
  { who: 'mouse', need: 'hungry' },
];
export type ServiceAnswer = 'yes' | 'no';
export type ServicePhase = 'offer' | 'need' | 'answer' | 'action' | 'finished';
// While a reaction plays on the iPad, the parent's buttons wait.
export type ServiceBusy =
  // Milo hands her his apron: « À toi de servir ! »
  | 'opening'
  | 'refusing'
  | 'accepting'
  | 'swapping'
  | 'offering'
  | 'serving'
  | 'praising'
  // She tasted something odd: « Berk ! », and Milo brings something else.
  | 'rejecting';
export type ServiceState = {
  game: 'service';
  id: string;
  version: number;
  part: 1 | 2;
  round: number;
  phase: ServicePhase;
  need: Need | null;
  food: Serving | null;
  // What was refused, or tasted and thrown away, in this round.
  declined: Serving[];
  hints: number;
  // The narrator's clip last played as a model of the child's line.
  model: string | null;
  busy?: ServiceBusy;
};
export type ServiceCommand = {
  id: string;
  version: number;
  action: CafeAction;
  commandId: string;
  food?: Food;
  need?: Need;
  answer?: ServiceAnswer;
  hint?: HintKind;
};

export function newService(id: string): ServiceState {
  return {
    game: 'service',
    id,
    version: 0,
    part: 1,
    round: 1,
    phase: 'offer',
    need: customers[0].need,
    food: null,
    declined: [],
    hints: 0,
    model: null,
  };
}

// The visit begins once the parent is there: Milo hands over his apron first.
export function openService(state: ServiceState): ServiceState {
  return { ...state, version: state.version + 1, busy: 'opening' };
}

export function customerOf(state: ServiceState) {
  return customers[state.round - 1];
}
// What the round sound button plays while the game waits for her: what she is answering,
// as it was first said (the customer's « J’ai faim. », or Milo's question), rather than a
// hint or a « Non, merci. » said last.
export function serviceQuestion(state: ServiceState): string | undefined {
  if (state.busy || state.phase === 'finished') return;
  if (state.phase === 'offer') {
    const { who, need } = customerOf(state);
    return `${who === 'mouse' ? 'mouse' : 's3'}-${need}`;
  }
  if (state.phase === 'need') return 's3-ask-need';
  if (state.phase === 'answer') return state.food ? `s3-offer-${state.food}` : undefined;
  return 's3-ask-doing';
}
export function customerAccepts(customer: Customer, food: Food) {
  return customer.who === 'mouse' ? food === 'cheese' : matchesNeed(customer.need, food);
}
// Milo always brings the right kind, and something she has not just refused.
// At most once in a round, it may be the odd thing of that kind.
export function pickOffer(need: Need, declined: Serving[], random = Math.random): Serving {
  const odd = (Object.keys(oddities) as Oddity[]).find(item => oddities[item].need === need);
  if (odd && !declined.some(isOddity) && random() < oddChance) return odd;
  const right = cafeFoods.filter(food => matchesNeed(need, food));
  const fresh = right.filter(food => !declined.includes(food));
  const last = declined[declined.length - 1];
  return shuffled(fresh.length ? fresh : right.filter(food => food !== last), random)[0];
}
export function actionOf(item: Serving) {
  return servingNeed(item) === 'thirsty' ? 'drinking' : 'eating';
}

export function advanceService(
  state: ServiceState,
  command: ServiceCommand,
  random = Math.random,
): ServiceState | undefined {
  if (
    state.id !== command.id ||
    state.version !== command.version ||
    state.busy ||
    state.phase === 'finished'
  )
    return;
  const next = { ...state, version: state.version + 1 };
  const model = (clip: string, hints = 2) => ({ ...next, hints, model: clip });
  const said = { hints: 0, model: null };
  // The narrator's starter, or the whole sentence the parent picked (see HintKind).
  const hint = (starter: string, whole: string | undefined) =>
    hintKind(command, state.hints) === 'starter' ? model(starter, 1) : whole ? model(whole) : undefined;

  if (state.phase === 'offer') {
    const { food } = command;
    if (command.action === 'hint') return hint('narrator-offer-starter', food && `narrator-offer-${food}`);
    if (!food) return;
    if (customerAccepts(customerOf(state), food)) return { ...next, ...said, food, busy: 'accepting' };
    const declined = state.declined.includes(food) ? state.declined : [...state.declined, food];
    return { ...next, ...said, food, declined, busy: 'refusing' };
  }

  if (state.phase === 'need') {
    const { need } = command;
    if (command.action === 'hint') return hint('narrator-have-starter', need && `narrator-${need}`);
    if (!need) return;
    return { ...next, ...said, phase: 'answer', need, food: pickOffer(need, [], random), busy: 'offering' };
  }

  if (state.phase === 'answer') {
    const { answer } = command;
    if (!state.food || !state.need) return;
    if (command.action === 'hint') return hint('narrator-answer-starter', answer && `narrator-${answer}`);
    if (!answer) return;
    if (answer === 'yes') return { ...next, ...said, phase: 'action', busy: 'serving' };
    const declined = [...state.declined, state.food];
    return {
      ...next,
      ...said,
      declined,
      food: pickOffer(state.need, declined, random),
      busy: 'refusing',
    };
  }

  if (!state.food || !state.need) return;
  if (command.action === 'hint') return hint('narrator-action-starter', `narrator-${actionOf(state.food)}`);
  if (!isOddity(state.food)) return { ...next, ...said, busy: 'praising' };
  const declined = [...state.declined, state.food];
  return { ...next, ...said, declined, food: pickOffer(state.need, declined, random), busy: 'rejecting' };
}

// What follows once the iPad has finished playing a reaction.
export function settleService(state: ServiceState): ServiceState | undefined {
  if (!state.busy) return;
  const next = { ...state, version: state.version + 1, busy: undefined };
  const fresh = { food: null, declined: [], hints: 0, model: null };
  if (state.part === 1) {
    if (state.busy === 'opening') return next;
    if (state.busy === 'refusing') return { ...next, food: null };
    if (state.busy === 'accepting')
      return state.round < serviceRounds
        ? { ...next, ...fresh, round: state.round + 1, need: customers[state.round].need }
        : { ...next, ...fresh, part: 2, round: 1, phase: 'need', need: null, busy: 'swapping' };
    return;
  }
  if (state.busy === 'swapping' || state.busy === 'offering' || state.busy === 'serving') return next;
  if (state.busy === 'refusing') return { ...next, busy: 'offering' };
  if (state.busy === 'rejecting') return { ...next, phase: 'answer', busy: 'offering' };
  if (state.busy === 'praising')
    return state.round < serviceRounds
      ? { ...next, ...fresh, round: state.round + 1, phase: 'need', need: null }
      : { ...next, hints: 0, model: null, phase: 'finished' };
}

function isFood(value: unknown): value is Food {
  return typeof value === 'string' && Object.hasOwn(foods, value);
}
function isNeed(value: unknown): value is Need {
  return value === 'hungry' || value === 'thirsty';
}
const phases: unknown[] = ['offer', 'need', 'answer', 'action', 'finished'];
const reactions: unknown[] = [
  undefined,
  'opening',
  'refusing',
  'accepting',
  'swapping',
  'offering',
  'serving',
  'praising',
  'rejecting',
];
function isServing(value: unknown): value is Serving {
  return isFood(value) || (typeof value === 'string' && Object.hasOwn(oddities, value));
}
const actions: unknown[] = ['hint', 'approve', 'helped', 'continue'];

export function isServiceState(value: unknown): value is ServiceState {
  if (!value || typeof value !== 'object') return false;
  const state = value as ServiceState;
  return (
    state.game === 'service' &&
    typeof state.id === 'string' &&
    Number.isInteger(state.version) &&
    (state.part === 1 || state.part === 2) &&
    Number.isInteger(state.round) &&
    state.round >= 1 &&
    state.round <= serviceRounds &&
    phases.includes(state.phase) &&
    (state.phase === 'offer') === (state.part === 1) &&
    (state.need === null || isNeed(state.need)) &&
    (state.food === null || isServing(state.food)) &&
    Array.isArray(state.declined) &&
    state.declined.every(isServing) &&
    Number.isInteger(state.hints) &&
    state.hints >= 0 &&
    state.hints <= 2 &&
    (state.model === null || typeof state.model === 'string') &&
    reactions.includes(state.busy)
  );
}

export function isServiceCommand(value: unknown): value is ServiceCommand {
  if (!value || typeof value !== 'object') return false;
  const command = value as ServiceCommand;
  return (
    typeof command.id === 'string' &&
    typeof command.commandId === 'string' &&
    Number.isInteger(command.version) &&
    actions.includes(command.action) &&
    (command.food === undefined || isFood(command.food)) &&
    (command.need === undefined || isNeed(command.need)) &&
    (command.answer === undefined || command.answer === 'yes' || command.answer === 'no') &&
    isHintKind(command.hint)
  );
}
