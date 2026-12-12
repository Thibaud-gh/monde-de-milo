import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { foods, type Food } from '../content/week1';
import { session, supabase } from './cloud';

export const cafeRounds = 3;
export type CafeAction = 'hint' | 'approve' | 'helped' | 'continue';
// Which hint the parent asked for: the narrator's sentence starter (« Je voudrais… »), or
// the whole sentence. Either can be played at any time, and again. A command without it
// comes from an older dashboard: its first hint is the starter, the next the sentence.
export type HintKind = 'starter' | 'whole';
export function hintKind(command: { hint?: HintKind }, hints: number): HintKind {
  return command.hint ?? (hints === 0 ? 'starter' : 'whole');
}
export function isHintKind(value: unknown): value is HintKind | undefined {
  return value === undefined || value === 'starter' || value === 'whole';
}
export type CafeState = {
  id: string;
  version: number;
  round: number;
  phase: 'order' | 'have' | 'finished';
  food: Food | null;
  hints: number;
  hintFood: Food | null;
  serving?: boolean;
  praising?: boolean;
};
export type CafeCommand = {
  id: string;
  version: number;
  action: CafeAction;
  commandId: string;
  food?: Food;
  hint?: HintKind;
};

// What the round sound button plays: Milo's question, rather than the narrator's hint that
// may have been said since.
export function cafeQuestion(state: CafeState) {
  if (state.phase === 'finished') return;
  return state.phase === 'have' ? 'cafe-have-question' : 's2-question';
}
export function advanceCafe(state: CafeState, command: CafeCommand): CafeState | undefined {
  if (
    state.id !== command.id ||
    state.version !== command.version ||
    state.serving ||
    state.praising ||
    state.phase === 'finished'
  )
    return;
  const food = state.phase === 'order' ? command.food : state.food;
  const version = state.version + 1;
  if (command.action === 'hint') {
    if (hintKind(command, state.hints) === 'starter') return { ...state, version, hints: 1, hintFood: null };
    if (!food) return;
    return { ...state, version, hints: 2, hintFood: food };
  }
  if (!food) return;
  if (state.phase === 'order')
    return { ...state, version, phase: 'have', food, hints: 0, hintFood: null, serving: true };
  if (state.round === cafeRounds) return { ...state, version, phase: 'finished', hints: 0, hintFood: null };
  return { ...state, version, phase: 'order', round: state.round + 1, food: null, hints: 0, hintFood: null };
}

function isFood(value: unknown): value is Food {
  return typeof value === 'string' && Object.hasOwn(foods, value);
}

export function isCafeState(value: unknown): value is CafeState {
  if (!value || typeof value !== 'object') return false;
  const state = value as CafeState;
  return (
    typeof state.id === 'string' &&
    Number.isInteger(state.version) &&
    Number.isInteger(state.round) &&
    state.round >= 1 &&
    state.round <= cafeRounds &&
    ['order', 'have', 'finished'].includes(state.phase) &&
    (state.food === null || isFood(state.food)) &&
    (state.hintFood === null || isFood(state.hintFood)) &&
    Number.isInteger(state.hints) &&
    state.hints >= 0 &&
    state.hints <= 2 &&
    (state.serving === undefined || typeof state.serving === 'boolean') &&
    (state.praising === undefined || typeof state.praising === 'boolean')
  );
}

export function isCafeCommand(value: unknown): value is CafeCommand {
  if (!value || typeof value !== 'object') return false;
  const command = value as CafeCommand;
  return (
    typeof command.id === 'string' &&
    typeof command.commandId === 'string' &&
    Number.isInteger(command.version) &&
    ['hint', 'approve', 'helped', 'continue'].includes(command.action) &&
    (command.food === undefined || isFood(command.food)) &&
    isHintKind(command.hint)
  );
}

function subscribeToCloud(update: () => void) {
  window.addEventListener('milo-cloud', update);
  return () => window.removeEventListener('milo-cloud', update);
}
// In development without the cloud, tabs on this machine play together over a
// BroadcastChannel, so the live games can be tried without an account.
const localOwner = import.meta.env.DEV && !supabase ? 'local' : null;
export function cafeOwner() {
  return session()?.user.id ?? localOwner;
}
export function useCafeAccount() {
  return useSyncExternalStore(subscribeToCloud, cafeOwner);
}

export function useCafeChannel(owner: string | null, receive: (event: string, payload: unknown) => void) {
  const listener = useRef(receive);
  listener.current = receive;
  const channel = useRef<ReturnType<NonNullable<typeof supabase>['channel']> | null>(null);
  const local = useRef<BroadcastChannel | null>(null);
  const [status, setStatus] = useState<'connecting' | 'connected' | 'unavailable'>(
    owner && owner === localOwner ? 'connected' : 'connecting',
  );

  useEffect(() => {
    if (!owner) return;
    if (!supabase) {
      if (owner !== localOwner) return;
      const tabs = new BroadcastChannel('milo-cafe:' + owner);
      tabs.onmessage = ({ data }) => listener.current(data.event, data.payload);
      local.current = tabs;
      return () => {
        local.current = null;
        tabs.close();
      };
    }
    const client = supabase;
    let closed = false;
    let room: ReturnType<typeof client.channel> | undefined;
    let reconnect: ReturnType<typeof setTimeout> | undefined;
    function connect() {
      if (closed) return;
      // Retry with a fresh channel after authorization or network failures.
      const next = client.channel('milo-cafe:' + owner, {
        config: { private: true, broadcast: { ack: true } },
      });
      room = next;
      channel.current = next;
      next
        .on('broadcast', { event: '*' }, ({ event, payload }) => {
          if (channel.current === next) listener.current(event, payload);
        })
        .subscribe(status => {
          if (closed || channel.current !== next) return;
          if (status === 'SUBSCRIBED') setStatus('connected');
          if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
            setStatus('unavailable');
            channel.current = null;
            void client.removeChannel(next).finally(() => {
              if (!closed) reconnect = setTimeout(connect, 4000);
            });
          }
        });
    }
    connect();
    return () => {
      closed = true;
      clearTimeout(reconnect);
      if (room && channel.current === room) {
        channel.current = null;
        void client.removeChannel(room);
      }
    };
  }, [owner]);

  function send(event: string, payload: object) {
    if (local.current) {
      local.current.postMessage({ event, payload });
      return Promise.resolve('ok' as const);
    }
    const room = channel.current;
    if (room?.state === 'joined') return room.send({ type: 'broadcast', event, payload });
  }

  return { status: owner ? status : 'unavailable', send } as const;
}
