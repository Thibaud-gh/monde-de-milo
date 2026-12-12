import { allParts, isPart, type Part } from '../content/body';
import { answerClip, starterClip, whereClip } from '../content/ladybirdGame';
import { shuffled } from '../content/week1';
import { hintKind, isHintKind, type CafeAction, type HintKind } from './liveCafe';

// Garden chapter 2's speaking game, « Où est la coccinelle ? », played over the same live
// channel as the other speaking games. A ladybird lands on Milo, he asks where it is, and
// she says « Sur le pied ! ». The parent taps the part she said. Found, it flies to the
// flower beside him; five ladybirds on the flower end the game.
export const ladybirdRounds = 5;
export type LadybirdBusy =
  // The first ladybird lands and Milo asks; then the narrator: « À toi de parler ! »
  | 'opening'
  // She said where it is: « Oh ! Sur mon pied ! », and it flies to the flower.
  | 'right'
  // She named another part: « Ma main ? Non. », and it flutters where it really is.
  | 'wrong'
  // The next ladybird lands and Milo asks again.
  | 'asking';
export type LadybirdState = {
  game: 'ladybird';
  id: string;
  version: number;
  round: number;
  phase: 'watch' | 'finished';
  // Where each ladybird of this game lands, one per round: every part once.
  plan: Part[];
  // What she said last, when it was not where the ladybird is.
  said: Part | null;
  hints: number;
  // The narrator's clip last played as a model of her line.
  model: string | null;
  busy?: LadybirdBusy;
};
export type LadybirdCommand = {
  id: string;
  version: number;
  action: CafeAction;
  commandId: string;
  part?: Part;
  hint?: HintKind;
};

export function newLadybird(id: string, random = Math.random): LadybirdState {
  return {
    game: 'ladybird',
    id,
    version: 0,
    round: 1,
    phase: 'watch',
    // All five parts, once each, in an order of its own.
    plan: shuffled(allParts, random),
    said: null,
    hints: 0,
    model: null,
  };
}
export function currentPart(state: LadybirdState) {
  return state.plan[state.round - 1];
}
// How many ladybirds are on the flower.
export function ladybirdsFound(state: LadybirdState) {
  if (state.phase === 'finished') return ladybirdRounds;
  return state.round - 1;
}
// What the round sound button plays while the game waits for her answer: Milo's question,
// whatever was said last (« À toi de parler ! », a hint, « Mon pied ? Non. »).
export function ladybirdQuestion(state: LadybirdState) {
  return state.phase === 'watch' && !state.busy ? whereClip : undefined;
}
export function openLadybird(state: LadybirdState): LadybirdState {
  return { ...state, version: state.version + 1, busy: 'opening' };
}

export function advanceLadybird(state: LadybirdState, command: LadybirdCommand): LadybirdState | undefined {
  if (
    state.id !== command.id ||
    state.version !== command.version ||
    state.busy ||
    state.phase === 'finished'
  )
    return;
  const next = { ...state, version: state.version + 1 };
  const { part } = command;
  if (command.action === 'hint') {
    // « Sur… », or the whole answer: where the ladybird is, unless the parent picks another.
    if (hintKind(command, state.hints) === 'starter') return { ...next, hints: 1, model: starterClip };
    return { ...next, hints: 2, model: answerClip(part ?? currentPart(state)) };
  }
  if (!part) return;
  if (part === currentPart(state)) return { ...next, said: null, model: null, busy: 'right' };
  return { ...next, said: part, model: null, busy: 'wrong' };
}

// What follows once the iPad has finished playing a reaction.
export function settleLadybird(state: LadybirdState): LadybirdState | undefined {
  if (!state.busy) return;
  const next = { ...state, version: state.version + 1, busy: undefined };
  if (state.busy === 'right') {
    if (state.round === ladybirdRounds) return { ...next, phase: 'finished', hints: 0, model: null };
    return { ...next, round: state.round + 1, said: null, hints: 0, model: null, busy: 'asking' };
  }
  return next;
}

const reactions: unknown[] = [undefined, 'opening', 'right', 'wrong', 'asking'];
const actions: unknown[] = ['hint', 'approve', 'helped', 'continue'];

export function isLadybirdState(value: unknown): value is LadybirdState {
  if (!value || typeof value !== 'object') return false;
  const state = value as LadybirdState;
  return (
    state.game === 'ladybird' &&
    typeof state.id === 'string' &&
    Number.isInteger(state.version) &&
    Number.isInteger(state.round) &&
    state.round >= 1 &&
    state.round <= ladybirdRounds &&
    (state.phase === 'watch' || state.phase === 'finished') &&
    Array.isArray(state.plan) &&
    state.plan.length === ladybirdRounds &&
    state.plan.every(isPart) &&
    new Set(state.plan).size === ladybirdRounds &&
    (state.said === null || isPart(state.said)) &&
    Number.isInteger(state.hints) &&
    state.hints >= 0 &&
    state.hints <= 2 &&
    (state.model === null || typeof state.model === 'string') &&
    reactions.includes(state.busy)
  );
}

export function isLadybirdCommand(value: unknown): value is LadybirdCommand {
  if (!value || typeof value !== 'object') return false;
  const command = value as LadybirdCommand;
  return (
    typeof command.id === 'string' &&
    typeof command.commandId === 'string' &&
    Number.isInteger(command.version) &&
    actions.includes(command.action) &&
    (command.part === undefined || isPart(command.part)) &&
    isHintKind(command.hint)
  );
}
