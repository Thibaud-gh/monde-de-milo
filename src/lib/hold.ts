import { useEffect, useRef, useState } from 'react';
import type { MouseEvent, PointerEvent } from 'react';

// How long a finger rests on a button before it counts as held, not tapped. The button's
// fill grows over the same time (`--hold-delay`).
export const holdDelay = 300;
// A finger that travels further than this is scrolling the page, not holding.
const holdSlop = 10;

// One press on one button, from the finger landing to the click that follows its lift.
// A press lifted early is a tap: its click goes through. A press held for `holdDelay` calls
// `onHold` at once, finger still down, and the click that follows the lift is swallowed so
// that the button does not also act as tapped. A press that moves, or that the browser
// takes for a scroll, sends nothing at all: its click is swallowed too.
export function createHold(options: { onHold: () => void; onPressing?: (pressing: boolean) => void }) {
  let phase: 'idle' | 'pressing' | 'held' | 'cancelled' = 'idle';
  let start = { x: 0, y: 0 };
  let timer: ReturnType<typeof setTimeout> | undefined;
  const set = (next: typeof phase) => {
    if ((phase === 'pressing') !== (next === 'pressing')) options.onPressing?.(next === 'pressing');
    phase = next;
  };
  const stop = () => {
    clearTimeout(timer);
    timer = undefined;
  };
  return {
    down(x: number, y: number) {
      stop();
      start = { x, y };
      set('pressing');
      timer = setTimeout(() => {
        timer = undefined;
        set('held');
        options.onHold();
      }, holdDelay);
    },
    move(x: number, y: number) {
      if (phase === 'pressing' && Math.hypot(x - start.x, y - start.y) > holdSlop) this.cancel();
    },
    // The finger left the button, or the browser took the touch for a scroll.
    cancel() {
      if (phase !== 'pressing') return;
      stop();
      set('cancelled');
    },
    // The click comes straight after the lift; if it does not (the finger was lifted off the
    // button), the next press starts afresh, and a click from the keyboard is a tap again.
    up() {
      if (phase === 'pressing') {
        stop();
        set('idle');
      } else if (phase !== 'idle') timer = setTimeout(() => set('idle'), 400);
    },
    // Whether the click that follows is a tap.
    click() {
      const tap = phase === 'idle' || phase === 'pressing';
      stop();
      set('idle');
      return tap;
    },
    dispose() {
      stop();
      set('idle');
    },
  };
}

// The pointer handlers of a button that can be held, and whether it is being pressed (to
// show the hold filling up). With `enabled` false the button is an ordinary button.
export function useHold(enabled: boolean, onHold: () => void) {
  const [pressing, setPressing] = useState(false);
  const latest = useRef(onHold);
  useEffect(() => {
    latest.current = onHold;
  });
  const [hold] = useState(() => createHold({ onHold: () => latest.current(), onPressing: setPressing }));
  useEffect(() => {
    if (!enabled) hold.dispose();
  }, [enabled, hold]);
  useEffect(() => () => hold.dispose(), [hold]);
  if (!enabled) return { pressing: false, handlers: {}, tapped: () => true };
  return {
    pressing,
    // Whether a click is a tap, to be asked first thing in the button's onClick.
    tapped: (event: MouseEvent) => {
      if (hold.click()) return true;
      event.preventDefault();
      return false;
    },
    handlers: {
      onPointerDown: (event: PointerEvent) => {
        if (event.isPrimary && event.button === 0) hold.down(event.clientX, event.clientY);
      },
      onPointerMove: (event: PointerEvent) => hold.move(event.clientX, event.clientY),
      onPointerUp: () => hold.up(),
      onPointerCancel: () => hold.cancel(),
      onPointerLeave: () => hold.cancel(),
      // No menu from a long press with a mouse or on Android.
      onContextMenu: (event: MouseEvent) => event.preventDefault(),
    },
  };
}
