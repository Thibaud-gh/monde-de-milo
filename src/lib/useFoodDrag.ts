import { useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import type { Food } from '../content/week1';
import type { PerformedAction } from './model';

// A finger that travels less than this has tapped, not dragged.
const dragDistance = 14;

type Gesture = { food: Food; pointerId: number; x: number; y: number; moved: boolean };

function travelled(start: { x: number; y: number }, x: number, y: number) {
  return Math.hypot(x - start.x, y - start.y) >= dragDistance;
}
// What a finger lifted at (x, y) did. Some touch environments coalesce move events, so
// the release position still tells a quick drag from a tap when no move was reported.
export function releasedAs(
  gesture: { x: number; y: number; moved: boolean },
  x: number,
  y: number,
  onTarget: boolean,
  sticky = false,
): PerformedAction {
  const dragged = (sticky && gesture.moved) || travelled(gesture, x, y);
  return dragged ? (onTarget ? 'give' : 'incomplete') : 'tap';
}

// One finger on one food: a tap shows it, a drag onto the target gives it, and a drag
// released anywhere else is reported as incomplete so the game can ignore it.
export function useFoodDrag(options: {
  canStart: () => boolean;
  inTarget: (x: number, y: number) => boolean;
  onRelease: (food: Food, performed: PerformedAction) => void;
  // Once a food has left its place it stays a drag, even if the finger comes back.
  sticky?: boolean;
  onStart?: (food: Food) => void;
  onMoved?: () => void;
  onEnd?: () => void;
}) {
  const gesture = useRef<Gesture | null>(null);
  const [drag, setDrag] = useState<{ food: Food; x: number; y: number } | null>(null);
  const [over, setOver] = useState(false);

  function begin(event: PointerEvent<HTMLButtonElement>, food: Food) {
    if (!options.canStart() || gesture.current || (event.pointerType === 'mouse' && event.button !== 0))
      return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    gesture.current = { food, pointerId: event.pointerId, x: event.clientX, y: event.clientY, moved: false };
    options.onStart?.(food);
  }
  function move(event: PointerEvent<HTMLButtonElement>) {
    const g = gesture.current;
    if (!g || event.pointerId !== g.pointerId) return;
    const far = travelled(g, event.clientX, event.clientY);
    if (far) {
      g.moved = true;
      options.onMoved?.();
    }
    if (options.sticky ? g.moved : far) {
      setDrag({ food: g.food, x: event.clientX, y: event.clientY });
      setOver(options.inTarget(event.clientX, event.clientY));
    }
  }
  function end(event: PointerEvent<HTMLButtonElement>, cancelled = false) {
    const g = gesture.current;
    if (!g || event.pointerId !== g.pointerId) return;
    reset();
    options.onEnd?.();
    if (cancelled) return;
    options.onRelease(
      g.food,
      releasedAs(
        g,
        event.clientX,
        event.clientY,
        options.inTarget(event.clientX, event.clientY),
        options.sticky,
      ),
    );
  }
  // Forget the finger without touching what is drawn, for effect clean-up.
  function cancel() {
    gesture.current = null;
  }
  function reset() {
    gesture.current = null;
    setDrag(null);
    setOver(false);
  }
  return { drag, over, begin, move, end, cancel, reset };
}
