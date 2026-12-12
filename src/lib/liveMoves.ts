import { isMove, speakingMoves, type Move } from '../content/garden';
import { shuffled } from '../content/week1';
import { hintKind, isHintKind, type CafeAction, type HintKind } from './liveCafe';

// Garden chapter 1's speaking game, « Que fait Milo ? », played over the same live
// channel as the café games. Milo does a move on the iPad, the narrator asks what he is
// doing, and she says « Milo saute. ». The parent taps the move she said. Each of the five
// moves once ends the game.
export const moveRounds = 5;
export type MovesBusy =
  // The narrator asks the first question: « Que fait Milo ? À toi de parler ! »
  | 'opening'
  // She said what he is doing: « Oui ! Je saute ! »
  | 'right'
  // She said another move: Milo shows his again, « Regarde ! Je saute ! »
  | 'wrong'
  // The next move begins: « Que fait Milo ? »
  | 'asking';
export type MovesState = {
  game: 'moves';
  id: string;
  version: number;
  round: number;
  phase: 'watch' | 'finished';
  // The moves of this game, one per round: each of the five once.
  plan: Move[];
  // What she said last, when it was not his move.
  said: Move | null;
  hints: number;
  // The narrator's clip last played as a model of her line.
  model: string | null;
  busy?: MovesBusy;
};
export type MovesCommand = {
  id: string;
  version: number;
  action: CafeAction;
  commandId: string;
  move?: Move;
  hint?: HintKind;
};

export function newMoves(id: string, random = Math.random): MovesState {
  return {
    game: 'moves',
    id,
    version: 0,
    round: 1,
    phase: 'watch',
    plan: shuffled(speakingMoves, random),
    said: null,
    hints: 0,
    model: null,
  };
}
export function currentMove(state: MovesState) {
  return state.plan[state.round - 1];
}
// What the round sound button plays while the game waits for her answer: the narrator's
// question, rather than « À toi de parler ! » or a hint said last.
export function movesQuestion(state: MovesState) {
  return state.phase === 'watch' && !state.busy ? 'narrator-what' : undefined;
}
export function openMoves(state: MovesState): MovesState {
  return { ...state, version: state.version + 1, busy: 'opening' };
}

export function advanceMoves(state: MovesState, command: MovesCommand): MovesState | undefined {
  if (
    state.id !== command.id ||
    state.version !== command.version ||
    state.busy ||
    state.phase === 'finished'
  )
    return;
  const next = { ...state, version: state.version + 1 };
  const { move } = command;
  if (command.action === 'hint') {
    // « Milo… », or the whole sentence: his move's, unless the parent picks another.
    if (hintKind(command, state.hints) === 'starter')
      return { ...next, hints: 1, model: 'narrator-milo-starter' };
    return { ...next, hints: 2, model: `narrator-milo-${move ?? currentMove(state)}` };
  }
  if (!move) return;
  if (move === currentMove(state)) return { ...next, said: null, model: null, busy: 'right' };
  return { ...next, said: move, model: null, busy: 'wrong' };
}

// What follows once the iPad has finished playing a reaction.
export function settleMoves(state: MovesState): MovesState | undefined {
  if (!state.busy) return;
  const next = { ...state, version: state.version + 1, busy: undefined };
  if (state.busy === 'right') {
    if (state.round === moveRounds) return { ...next, phase: 'finished', hints: 0, model: null };
    return { ...next, round: state.round + 1, said: null, hints: 0, model: null, busy: 'asking' };
  }
  return next;
}

const reactions: unknown[] = [undefined, 'opening', 'right', 'wrong', 'asking'];
const actions: unknown[] = ['hint', 'approve', 'helped', 'continue'];

export function isMovesState(value: unknown): value is MovesState {
  if (!value || typeof value !== 'object') return false;
  const state = value as MovesState;
  return (
    state.game === 'moves' &&
    typeof state.id === 'string' &&
    Number.isInteger(state.version) &&
    Number.isInteger(state.round) &&
    state.round >= 1 &&
    state.round <= moveRounds &&
    (state.phase === 'watch' || state.phase === 'finished') &&
    Array.isArray(state.plan) &&
    state.plan.length === moveRounds &&
    state.plan.every(isMove) &&
    new Set(state.plan).size === moveRounds &&
    (state.said === null || isMove(state.said)) &&
    Number.isInteger(state.hints) &&
    state.hints >= 0 &&
    state.hints <= 2 &&
    (state.model === null || typeof state.model === 'string') &&
    reactions.includes(state.busy)
  );
}

export function isMovesCommand(value: unknown): value is MovesCommand {
  if (!value || typeof value !== 'object') return false;
  const command = value as MovesCommand;
  return (
    typeof command.id === 'string' &&
    typeof command.commandId === 'string' &&
    Number.isInteger(command.version) &&
    actions.includes(command.action) &&
    (command.move === undefined || isMove(command.move)) &&
    isHintKind(command.hint)
  );
}
