import { other } from '../content/jacquesGame';
import type { Mover } from '../content/garden';
import {
  afterGesture,
  gestureById,
  isGestureId,
  isUp,
  jacquesLine,
  orderLine,
  touchClips,
  type GestureId,
  type Up,
} from '../content/touch';
import { hintKind, isHintKind, type CafeAction, type HintKind } from './liveCafe';

// Garden chapter 3's speaking game, « Jacques a dit », played over the same live channel as
// the other speaking games. She gives Milo and the mouse an order; the parent taps the
// order she said, and whether she said « Jacques a dit » first. With it, both do it and one
// of them says what they do; without it, only one does it, and is caught. It goes on for
// as long as she likes: there is no last round.
export type JacquesBusy =
  // They wave; then the narrator: « À toi de parler ! »
  | 'opening'
  // « Jacques a dit »: both do it, and `order.by` says « Je touche mon nez ! ».
  | 'both'
  // No « Jacques a dit »: `order.by` does it all the same, and is caught.
  | 'slip';
export type JacquesOrder = { gesture: GestureId; jacques: boolean; by: Mover };
export type JacquesState = {
  game: 'jacques';
  id: string;
  version: number;
  // Always 'watch': the game has no end (the dashboard knows other games' 'finished').
  phase: 'watch';
  // How many orders she has given.
  orders: number;
  // Who says « Je… » the next time both move, and who moves the next time she forgets
  // « Jacques a dit »: each goes to the other one every time.
  speaker: Mover;
  slip: Mover;
  // What each of them holds up, so that a « Baisse… » brings down what is up.
  raised: Record<Mover, Up[]>;
  // The order being played, then the last one played.
  order: JacquesOrder | null;
  hints: number;
  // The narrator's clip last played as a model of her line.
  model: string | null;
  busy?: JacquesBusy;
};
export type JacquesCommand = {
  id: string;
  version: number;
  action: CafeAction;
  commandId: string;
  gesture?: GestureId;
  // Whether she said « Jacques a dit » first; an order without it says so with `false`.
  jacques?: boolean;
  hint?: HintKind;
};

export function newJacques(id: string, random = Math.random): JacquesState {
  const first: Mover = random() < 0.5 ? 'milo' : 'mouse';
  return {
    game: 'jacques',
    id,
    version: 0,
    phase: 'watch',
    orders: 0,
    speaker: first,
    // The first one caught is the one who did not speak first.
    slip: other(first),
    raised: { milo: [], mouse: [] },
    order: null,
    hints: 0,
    model: null,
  };
}
export function openJacques(state: JacquesState): JacquesState {
  return { ...state, version: state.version + 1, busy: 'opening' };
}

// What she said, as the parent's buttons and the speaking notes write it.
export function saidLine(gesture: GestureId, jacques: boolean) {
  const order = gestureById(gesture)!;
  return jacques ? jacquesLine(order) : orderLine(order);
}

export function advanceJacques(state: JacquesState, command: JacquesCommand): JacquesState | undefined {
  if (state.id !== command.id || state.version !== command.version || state.busy) return;
  const next = { ...state, version: state.version + 1 };
  const { gesture } = command;
  if (command.action === 'hint') {
    // « Jacques a dit… », or the whole order the parent picks.
    if (hintKind(command, state.hints) === 'starter')
      return { ...next, hints: 1, model: touchClips.jacquesStarter };
    if (!gesture) return;
    return { ...next, hints: 2, model: touchClips.jacques(gestureById(gesture)!) };
  }
  if (!gesture) return;
  const jacques = command.jacques !== false;
  const by = jacques ? state.speaker : state.slip;
  return { ...next, model: null, order: { gesture, jacques, by }, busy: jacques ? 'both' : 'slip' };
}

// What follows once the iPad has finished playing a reaction.
export function settleJacques(state: JacquesState): JacquesState | undefined {
  if (!state.busy) return;
  const next = { ...state, version: state.version + 1, busy: undefined };
  if (state.busy === 'opening' || !state.order) return next;
  const { gesture } = state.order;
  const done = { ...next, orders: state.orders + 1, hints: 0, model: null };
  if (state.busy === 'both')
    return {
      ...done,
      speaker: other(state.speaker),
      raised: {
        milo: afterGesture(state.raised.milo, gesture),
        mouse: afterGesture(state.raised.mouse, gesture),
      },
    };
  // The one caught goes back to how they stood: nothing they raised changes.
  return { ...done, slip: other(state.slip) };
}

const reactions: unknown[] = [undefined, 'opening', 'both', 'slip'];
const actions: unknown[] = ['hint', 'approve', 'helped', 'continue'];
const isMover = (value: unknown): value is Mover => value === 'milo' || value === 'mouse';

export function isJacquesState(value: unknown): value is JacquesState {
  if (!value || typeof value !== 'object') return false;
  const state = value as JacquesState;
  const order = state.order;
  return (
    state.game === 'jacques' &&
    typeof state.id === 'string' &&
    Number.isInteger(state.version) &&
    state.phase === 'watch' &&
    Number.isInteger(state.orders) &&
    state.orders >= 0 &&
    isMover(state.speaker) &&
    isMover(state.slip) &&
    !!state.raised &&
    Array.isArray(state.raised.milo) &&
    state.raised.milo.every(isUp) &&
    Array.isArray(state.raised.mouse) &&
    state.raised.mouse.every(isUp) &&
    (order === null ||
      (!!order &&
        typeof order === 'object' &&
        isGestureId(order.gesture) &&
        typeof order.jacques === 'boolean' &&
        isMover(order.by))) &&
    Number.isInteger(state.hints) &&
    state.hints >= 0 &&
    state.hints <= 2 &&
    (state.model === null || typeof state.model === 'string') &&
    reactions.includes(state.busy) &&
    (state.busy !== 'both' && state.busy !== 'slip' ? true : order !== null)
  );
}

export function isJacquesCommand(value: unknown): value is JacquesCommand {
  if (!value || typeof value !== 'object') return false;
  const command = value as JacquesCommand;
  return (
    typeof command.id === 'string' &&
    typeof command.commandId === 'string' &&
    Number.isInteger(command.version) &&
    actions.includes(command.action) &&
    (command.gesture === undefined || isGestureId(command.gesture)) &&
    (command.jacques === undefined || typeof command.jacques === 'boolean') &&
    isHintKind(command.hint)
  );
}
