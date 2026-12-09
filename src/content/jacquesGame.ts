import {
  gestureById,
  gestures,
  kindOf,
  touchClips,
  verbs,
  type BodyWord,
  type GestureId,
  type Verb,
} from './touch';
import type { Mover } from './garden';

// Garden chapter 3's speaking game, « Jacques a dit ». She is Jacques: she gives Milo and
// the mouse an order, « Jacques a dit : touche ton nez ! », and they both do it, one of
// them saying what they do (« Je touche mon nez ! »). An order without « Jacques a dit »
// catches one of them out: that one does it, the other laughs (« Jacques n’a pas dit ! »)
// and the one who moved hides, « Oups ! ». The narrator gives the hints, never Milo or the
// mouse. As many orders as she likes: no goal, no end.

export const other = (who: Mover): Mover => (who === 'milo' ? 'mouse' : 'milo');

// The lines, as touch.ts names them.
export const meClip = (who: Mover, id: GestureId) =>
  (who === 'milo' ? touchClips.miloMe : touchClips.mouseMe)(gestureById(id)!);
export const caughtClip = (who: Mover) => (who === 'milo' ? touchClips.miloCaught : touchClips.mouseCaught);
export const oopsClip = (who: Mover) => (who === 'milo' ? touchClips.miloOops : touchClips.mouseOops);

// The kinds of gesture, which take different times.
export type Pace = 'touch' | 'lift' | 'face' | 'jump' | 'dance' | 'turn' | 'run' | 'sleep' | 'walk';
export function paceOf(id: GestureId): Pace {
  const kind = kindOf(id);
  return kind === 'move' ? (gestureById(id)!.verb as Pace) : kind;
}

// The game's times, in seconds. `line` is the shortest time each line is given, near its
// recorded clips' lengths (Milo's and the mouse's « Je… » 0.9–1.8 s, « Jacques n’a pas
// dit ! » 1.3–1.4 s, « Oups ! » 0.6–0.8 s); the picture also waits for the clip to end.
export const jacquesTimes = {
  line: {
    // « Je touche mon nez ! », « Je lève les bras ! », « Je saute ! »…
    me: 1.2,
    // « Jacques n’a pas dit ! »
    caught: 1.3,
    // « Oups ! »
    oops: 0.6,
  },
  // From the start of a gesture to the « Je… » line: once the paw is on the part, the arm
  // up, or the jump or the dance under way.
  lead: {
    touch: 0.6,
    lift: 0.55,
    face: 0.5,
    jump: 0.5,
    dance: 0.5,
    turn: 0.3,
    run: 0.5,
    sleep: 0.7,
    walk: 0.5,
  } satisfies Record<Pace, number>,
  // How long a gesture plays, from its start, before they stand again: the jump is three
  // hops, the dance one phrase.
  gesture: {
    touch: 2.4,
    lift: 1.9,
    face: 2.2,
    jump: 4.0,
    dance: 3.5,
    turn: 1.8,
    run: 3.0,
    sleep: 3.4,
    walk: 3.2,
  } satisfies Record<Pace, number>,
  // Without « Jacques a dit »: how long the one who moves goes on before being caught.
  slip: {
    touch: 1.5,
    lift: 1.3,
    face: 1.4,
    jump: 2.7,
    dance: 2.4,
    turn: 1.6,
    run: 2.0,
    sleep: 2.2,
    walk: 2.0,
  } satisfies Record<Pace, number>,
  // Before the first order: they wave, then the narrator says « À toi de parler ! ».
  hello: 1.4,
  // Between « Jacques n’a pas dit ! » and « Oups ! », hiding; and the shrug after it.
  hide: 0.9,
  shrug: 1.3,
};

// Every clip the game plays.
export function jacquesGameClips() {
  return [
    ...gestures.flatMap(gesture => [
      touchClips.miloMe(gesture),
      touchClips.mouseMe(gesture),
      touchClips.jacques(gesture),
    ]),
    touchClips.miloCaught,
    touchClips.mouseCaught,
    touchClips.miloOops,
    touchClips.mouseOops,
    touchClips.jacquesStarter,
    ...reminderWords.verbs.map(touchClips.verb),
    ...reminderWords.parts.map(touchClips.part),
    'narrator-your-turn',
  ];
}

// The words of the reminder on her screen, in the order they are shown.
export const reminderWords: { verbs: Verb[]; parts: BodyWord[] } = {
  verbs: Object.keys(verbs) as Verb[],
  parts: ['head', 'nose', 'belly', 'foot', 'arms', 'hand', 'eyes', 'mouth', 'tongue'],
};
