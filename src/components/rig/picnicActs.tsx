import gsap from 'gsap';
import {
  picnicById,
  type Picnic,
  type PicnicFood,
  type PicnicId,
  type PicnicPart,
} from '../../content/picnic';
import type { MiloAct, MouseAct } from './Figures';
import { EYES, MOUTH, miloWhole, type MiloPose, type MiloRig } from './MiloRig';
import { MOUSE_EYES, MOUSE_MOUTH, mouseWhole, type MousePose, type MouseRig } from './MouseRig';
import { miloFood, mouseFood, needActs } from './needActs';

// Garden chapter 4's pictures, « Le pique-nique », for Milo and the mouse: a food resting
// on the head, the nose, a hand or a foot, and a food touched, raised, lowered, eaten, or
// a glass drunk. See Figures.tsx for what an act is; PicnicArt.tsx draws the figures and
// what the acts move:
// - `hook`, to find the puppet's svg;
// - `wobble`, the food resting on a part: the figure keeps it on the part every frame,
//   and the acts rock it about the point it rests on;
// - `arrow`, beside a food that goes up or down;
// - `bite1`…`bite3` and `crumb1`…`crumb3` of a food eaten, `drink` in a glass.
// What Milo holds is his right paw's (`heldR`), what the mouse eats or drinks her near
// hand's (`held`); a food she raises or lowers is in her far hand, drawn by the figure.
//
// Like chapter 3's (touchActs.ts), the cards loop for as long as they are shown, and a
// food that goes up or down is never seen going backwards: its end is held, the figure
// fades out and comes back where it started. The payoffs (`picnicPayoffActs`) start
// standing, do it once and hold the end.

type Timeline = gsap.core.Timeline;
type Extra = (name: string) => SVGElement | null;
type State = Record<string, number>;
type Point = { x: number; y: number };
// The figure moves to an act's pose in 0.35 s (Figures.tsx); moves of `play` start after.
const start = 0.36;
const svgOf = (extra: Extra) => extra('hook')?.ownerSVGElement ?? null;

// ---------- The foods ----------

// How each food is drawn by FoodArt (Art.tsx), in its 180 × 180 box: the turn that lays it
// flat (the banana and the bread are drawn slanting), and the edges of what shows, once
// turned. A food rests on its bottom edge.
export const foodShapes: Record<
  PicnicFood,
  { turn: number; left: number; right: number; top: number; bottom: number }
> = {
  apple: { turn: 0, left: 23, right: 157, top: 18, bottom: 163 },
  banana: { turn: 39, left: 14, right: 171, top: 61, bottom: 137 },
  bread: { turn: 24, left: 12, right: 169, top: 54, bottom: 131 },
  cheese: { turn: 0, left: 21, right: 157, top: 42, bottom: 143 },
};
// The long, flat foods are drawn a little wider, so that all four look about as big.
const wider: Record<PicnicFood, number> = { apple: 1, banana: 1.3, bread: 1.3, cheese: 1.15 };
export function foodWidth(food: PicnicFood, size: number) {
  return size * wider[food];
}
export function foodHeight(food: PicnicFood, width: number) {
  const shape = foodShapes[food];
  return (width * (shape.bottom - shape.top)) / (shape.right - shape.left);
}
// How big a food is drawn, by where it is, in each figure's own units (Milo's 320 × 350
// box, the mouse's 140 × 150): the width of an apple.
export type Place = PicnicPart | 'grass' | 'held';
export const foodSizes: Record<'milo' | 'mouse', Record<Place, number>> = {
  milo: { head: 82, nose: 60, hand: 64, foot: 66, grass: 74, held: 70 },
  mouse: { head: 36, nose: 28, hand: 32, foot: 32, grass: 38, held: 32 },
};

// Where a food touched lies on the grass, the middle of its bottom edge, in each figure's
// box: beside Milo, on our right; in front of the mouse, who faces left.
export const grassSpots: Record<'milo' | 'mouse', Point> = {
  milo: { x: 290, y: 347 },
  mouse: { x: 4, y: 148 },
};

// The arrow beside a food raised or lowered, at the end of the move: [x, y, scale].
export const arrowEnds: Record<'milo' | 'mouse', Record<'raise' | 'lower', [number, number, number]>> = {
  milo: { raise: [304, 62, 1], lower: [304, 236, 1] },
  mouse: { raise: [150, 34, 0.55], lower: [150, 104, 0.55] },
};

// A point of the figure's box, as the paw must be placed to reach it once the whole body is
// leaned (`rot`), squashed (`sx`, `sy`) about `ground` and moved (`x`).
function reachFor(world: Point, ground: Point, pose: { x?: number; rot?: number; sx?: number; sy?: number }) {
  const dx = world.x - (pose.x ?? 0) - ground.x;
  const dy = world.y - ground.y;
  const r = (-(pose.rot ?? 0) * Math.PI) / 180;
  const x = dx * Math.cos(r) - dy * Math.sin(r);
  const y = dx * Math.sin(r) + dy * Math.cos(r);
  return {
    x: Math.round((ground.x + x / (pose.sx ?? 1)) * 10) / 10,
    y: Math.round((ground.y + y / (pose.sy ?? 1)) * 10) / 10,
  };
}

// ---------- A glass ----------
// The drink stays level in a glass that turns (as in needActs.tsx, whose Glass this is):
// where its top is, from the middle of the glass, for a glass turned `turn` and `full`.
const glassMiddle = -18;
function drinkTop(turn: number, full: number) {
  const tipped = Math.min(1, Math.abs(turn) / 100);
  const fullTop = -32 + 20 * tipped;
  const emptyTop = 44 - 2 * tipped;
  return emptyTop + (fullTop - emptyTop) * full;
}
export const drinkTransform = (turn: number, full: number) =>
  `translate(0 ${glassMiddle}) rotate(${Math.round(-turn * 10) / 10}) translate(0 ${Math.round(drinkTop(turn, full) * 10) / 10})`;

// ---------- Small moves ----------

// A food resting on a part rocks a little about where it rests, and the one who holds it
// sways against it to keep it there: `sway` is what moves with it, at its widest. Goes on
// for ever from `at`, from the pose and back to it.
function balancing(tl: Timeline, rig: { s: object }, extra: Extra, sway: State, at: number, size = 5) {
  const food = extra('wobble');
  const s = rig.s as State;
  const base: State = {};
  for (const key of Object.keys(sway)) base[key] = s[key] ?? 0;
  if (food) gsap.set(food, { rotation: 0, transformOrigin: '50% 100%' });
  const phase = { p: 0 };
  const loop = gsap.timeline({ repeat: -1 });
  loop.fromTo(
    phase,
    { p: 0 },
    {
      p: 1,
      duration: 2.2,
      ease: 'none',
      onUpdate: () => {
        const a = Math.sin(phase.p * Math.PI * 2);
        // The body answers a little after the food (and starts from the pose).
        const b = Math.sin((phase.p - 0.08) * Math.PI * 2) + Math.sin(0.08 * Math.PI * 2);
        if (food) gsap.set(food, { rotation: size * a });
        for (const key of Object.keys(sway)) s[key] = base[key] - sway[key] * b;
      },
    },
    0,
  );
  tl.add(loop, at);
}
// A small hop of joy: down, up, a squash on landing, settled.
export function hop(tl: Timeline, s: object, at: number, height = 12) {
  tl.to(s, { y: 3, sy: 0.96, sx: 1.03, duration: 0.1, ease: 'power2.out' }, at)
    .to(s, { y: -height, sy: 1.05, sx: 0.97, duration: 0.17, ease: 'power2.out' }, at + 0.1)
    .to(s, { y: 0, sy: 0.95, sx: 1.04, duration: 0.14, ease: 'power2.in' }, at + 0.27)
    .to(s, { sy: 1, sx: 1, duration: 0.5, ease: 'elastic.out(1.1, 0.4)' }, at + 0.41);
}
// The food rocks after a hop, less and less, and is still.
function settle(tl: Timeline, extra: Extra, at: number) {
  const food = extra('wobble');
  if (!food) return;
  tl.set(food, { transformOrigin: '50% 100%' }, 0);
  tl.to(food, { rotation: 8, duration: 0.16, ease: 'sine.out' }, at)
    .to(food, { rotation: -6, duration: 0.3, ease: 'sine.inOut' }, at + 0.16)
    .to(food, { rotation: 3, duration: 0.3, ease: 'sine.inOut' }, at + 0.46)
    .to(food, { rotation: 0, duration: 0.3, ease: 'sine.inOut' }, at + 0.76);
}
// The arrow: shown at the start of the move, slid the way it goes, held.
function arrowAt(end: [number, number, number], up: boolean, shift: number) {
  const [x, y, scale] = end;
  return { x, y: y + shift * scale, rotation: up ? 0 : 180, scale, svgOrigin: '0 0' };
}
// Crumbs spring from Milo's mouth after a bite and fall (Crumbs of needActs.tsx).
const crumbPlaces = [
  { x: 146, y: 196 },
  { x: 176, y: 204 },
  { x: 158, y: 214 },
];
export function crumbsFall(tl: Timeline, extra: Extra, at: number, from = { x: 161, y: 168 }) {
  crumbPlaces.forEach((crumb, index) => {
    const el = extra(`crumb${index + 1}`);
    if (!el) return;
    const dx = from.x - crumb.x;
    const dy = from.y - crumb.y;
    tl.set(el, { x: dx, y: dy, opacity: 1 }, at);
    tl.to(el, { x: dx * 0.4 + (index - 1) * 6, duration: 0.5, ease: 'power1.out' }, at);
    tl.to(el, { y: 6 + index * 3, duration: 0.5, ease: 'power2.in' }, at);
    tl.to(el, { opacity: 0, duration: 0.3, ease: 'power1.in' }, at + 0.9);
  });
}
// Chewing: the mouth opens a little and shuts, the head bobs.
export function chew(tl: Timeline, s: object, at: number, count: number) {
  const beat = 0.19;
  for (let i = 0; i < count; i++) {
    const t = at + i * beat * 2;
    tl.set(s, { mouth: MOUTH.oh, mouthOpen: 0.12 }, t);
    tl.to(s, { headY: 2, headRot: i % 2 ? -1.5 : 1.5, duration: beat, ease: 'sine.inOut' }, t);
    tl.set(s, { mouth: MOUTH.smile }, t + beat);
    tl.to(s, { headY: -0.5, duration: beat, ease: 'sine.inOut' }, t + beat);
  }
  tl.to(s, { headY: 0, headRot: 0, duration: 0.25, ease: 'sine.inOut' }, at + count * beat * 2);
}

// ---------- Milo ----------
// His 320 × 350 box: top of the head at (160, 24), nose (161, 136), shoulders (97, 204) and
// (223, 204), his feet on the ground at y 344.

const miloGround = { x: 160, y: 344 };
const miloStand: MiloPose = miloWhole;

// A food on each part, and how he holds himself to keep it there: arms out to balance,
// his eyes on it (crossed, for the nose).
const miloOn: Record<PicnicPart, MiloPose> = {
  head: {
    lookY: -1,
    eyeOpen: 1.12,
    armLX: 44,
    armLY: 230,
    armLB: -8,
    palmL: 1,
    armRX: 276,
    armRY: 230,
    armRB: 8,
    palmR: 1,
  },
  nose: {
    cross: 0.5,
    eyeOpen: 1.12,
    lookY: -0.4,
    headY: -6,
    armLX: 40,
    armLY: 220,
    armLB: -8,
    palmL: 1,
    armRX: 280,
    armRY: 220,
    armRB: 8,
    palmR: 1,
  },
  // His right paw held out flat to the side, the food on it.
  hand: {
    armRX: 290,
    armRY: 204,
    armRB: 10,
    palmR: 0,
    armLX: 78,
    armLY: 258,
    lookX: 0.6,
    lookY: -0.1,
    headRot: 4,
  },
  // Standing on his other foot, the left one stuck out (PicnicArt draws it), arms out.
  foot: {
    rot: 3,
    armLX: 38,
    armLY: 128,
    armLB: -18,
    palmL: 1,
    armRX: 288,
    armRY: 214,
    armRB: 8,
    palmR: 1,
    lookX: -0.55,
    lookY: 0.9,
    headRot: -5,
    headY: 4,
  },
};
// How each sways to keep the food on.
const miloSway: Record<PicnicPart, State> = {
  head: { headRot: 2.5, rot: 0.8, armLY: -6, armRY: 6 },
  nose: { headRot: 2.5, headX: 2, armLY: -6, armRY: 6 },
  hand: { armRY: 4, armRX: 2 },
  foot: { rot: 1, armLY: 8, armRY: -6 },
};

// Touching the food on the grass: leaning over to it, his paw on its top.
const miloBend = { x: -16, rot: 7, sx: 1.04, sy: 0.9 };
const miloBeside: MiloPose = { ...miloStand, x: -16, lookX: 0.6, lookY: 0.7, headRot: 4 };
function miloTouching(food: PicnicFood): MiloPose {
  const width = foodWidth(food, foodSizes.milo.grass);
  const height = foodHeight(food, width);
  const top = grassSpots.milo.y - height;
  // The paw on its top, over a quarter of it at most.
  const paw = reachFor({ x: grassSpots.milo.x, y: top + height * 0.25 - 18 }, miloGround, miloBend);
  return {
    ...miloStand,
    ...miloBend,
    armRX: paw.x,
    armRY: paw.y,
    armRB: 14,
    palmR: 0,
    armLX: 62,
    armLY: 236,
    armLB: 4,
    headY: 8,
    headRot: 7,
    lookX: 0.75,
    lookY: 0.9,
  };
}

// Raising and lowering: the food in his right paw, held by its edge, low in front of him
// or high above his head.
const miloLow: MiloPose = {
  ...miloStand,
  armRX: 250,
  armRY: 300,
  armRB: -4,
  palmR: 0,
  heldR: 1,
  lookX: 0.25,
  lookY: 0.8,
  headY: 4,
};
const miloHigh: MiloPose = {
  ...miloStand,
  armRX: 256,
  armRY: -22,
  armRB: 12,
  palmR: 0,
  heldR: 1,
  lookX: 0.35,
  lookY: -1,
  headRot: 3,
};

// Eating and drinking, as in needActs.tsx.
export const miloFoodAtMouth: MiloPose = { armRX: 246, armRY: 184, armRB: -12, holdR: -4 };
export const miloFoodHeld: MiloPose = { armRX: 276, armRY: 222, armRB: -18, holdR: 8 };
const miloGlassAtMouth: MiloPose = { armRX: 234, armRY: 137, armRB: -22, holdR: -100, heldR: 1, palmR: 0 };
export const miloGlassDown: MiloPose = { armRX: 262, armRY: 222, armRB: -16, holdR: -8, heldR: 1, palmR: 0 };
export const miloBite = miloFood.size * 0.15;
// How full the glass is: on a card (needActs' drinking pose), and before a payoff.
export const glassStates = {
  milo: { card: { turn: -100, full: 0.85 }, payoff: { turn: -8, full: 0.85 } },
  mouse: { card: { turn: 50, full: 0.85 }, payoff: { turn: -6, full: 0.85 } },
};

// ---------- The mouse ----------
// Her 140 × 150 box, facing left: top of the head at (67, 24) between her ears, the tip of
// her snout (14, 63), her eye (50, 50), shoulders (54, 96) and (93, 98), feet at y 142.

const mouseGround = { x: 76, y: 147 };
const mouseStand: MousePose = mouseWhole;
const mouseOn: Record<PicnicPart, MousePose> = {
  head: { armNX: 14, armNY: 94, armNB: -8, armFX: 124, armFY: 92, armFB: 8, eyeOpen: 1.15 },
  // Her snout up, the food on its tip.
  // Her arms down at her sides: only the hand cards have an arm held out.
  nose: { headRot: 9, armNX: 50, armNY: 120, armNB: -3, armFX: 98, armFY: 122, armFB: 3, eyeOpen: 1.15 },
  // Her near hand held out in front of her, flat, the food on it.
  hand: { armNX: -10, armNY: 104, armNB: -10, headRot: -4 },
  // Leaning back, her near foot stuck out in front (PicnicArt moves it), arms out.
  foot: { rot: 5, headRot: -10, armNX: 18, armNY: 90, armNB: -8, armFX: 124, armFY: 88, armFB: 8 },
};
const mouseSway: Record<PicnicPart, State> = {
  head: { headRot: 3, armNY: -4, armFY: 4 },
  nose: { headRot: 3, armNX: 1.5, armFX: -1.5 },
  hand: { armNY: 3, armNX: 1.5 },
  foot: { rot: 1.5, armNY: 4, armFY: -4 },
};

const mouseBend = { rot: -14, sy: 0.96 };
const mouseBeside: MousePose = { ...mouseStand, headRot: -8 };
function mouseTouching(food: PicnicFood): MousePose {
  const width = foodWidth(food, foodSizes.mouse.grass);
  const height = foodHeight(food, width);
  const top = grassSpots.mouse.y - height;
  const hand = reachFor({ x: grassSpots.mouse.x, y: top + height * 0.4 - 3 }, mouseGround, mouseBend);
  return { ...mouseStand, ...mouseBend, armNX: hand.x, armNY: hand.y, armNB: -8, headRot: -12 };
}
// Raising and lowering with her far hand, behind her, so that her face stays clear.
const mouseLow: MousePose = { ...mouseStand, armFX: 104, armFY: 136, armFB: 2, headRot: -6 };
const mouseHigh: MousePose = { ...mouseStand, armFX: 118, armFY: 4, armFB: 12, headRot: 8 };

// The food at her snout, nibbled (needActs' mouseNeedActs.eat), and a glass.
export const mouseNibble: MousePose = {
  ...mouseStand,
  armNX: 26,
  armNY: 96,
  armNB: -8,
  armFX: 44,
  armFY: 98,
  armFB: 10,
  held: 1,
  eyes: MOUSE_EYES.happy,
};
export const mouseFoodLow: MousePose = {
  ...mouseStand,
  armNX: 32,
  armNY: 116,
  armNB: -8,
  armFX: 50,
  armFY: 116,
  armFB: 8,
  held: 1,
};
// What she eats, a little bigger than at the café so that it is known at once: above her
// near hand, in front of her snout, its bitten side towards her (PicnicArt turns it round).
export const mouseMeal = { ...mouseFood, size: 52, x: -30, y: -44 };
export const mouseBite = mouseMeal.size * 0.15;
// The glass in her near hand, small; tipped into her mouth, or held up in front of her.
const glassSize = 0.42;
// At her mouth: her head a little back, the glass under the tip of her snout, its rim at
// her mouth, tipped 50° with its bottom up and away from her; her far hand under it.
const mouseGlassAtMouth: MousePose = {
  armNX: 17,
  armNY: 94,
  armNB: -8,
  armFX: 6,
  armFY: 100,
  armFB: 10,
  held: 1,
  hold: 50,
  size: glassSize,
  headRot: 10,
};
export const mouseGlassDown: MousePose = {
  armNX: 28,
  armNY: 112,
  armNB: -8,
  armFX: 46,
  armFY: 112,
  armFB: 8,
  held: 1,
  hold: -6,
  size: glassSize,
  headRot: 0,
};

// ---------- Both ----------

type Kit<Pose extends object> = {
  stand: Pose;
  on: Record<PicnicPart, Pose>;
  sway: Record<PicnicPart, State>;
  happy: Pose;
  touching: (food: PicnicFood) => Pose;
  beside: Pose;
  low: Pose;
  high: Pose;
  arrow: Record<'raise' | 'lower', [number, number, number]>;
  // A tap on the food: how far the paw lifts, and which numbers it moves.
  tap: (pose: Pose) => Pose;
  // The hand that raises and lowers, and how far out to the side it swings on the way, so
  // that the food goes round the head, not across the face.
  swing: { x: string; y: string; out: number; dodge?: State };
};
type AnyRig = {
  s: object;
  to(tl: Timeline, pose: object, vars?: gsap.TweenVars, at?: gsap.Position): unknown;
};

const miloKit: Kit<MiloPose> = {
  stand: miloStand,
  on: miloOn,
  sway: miloSway,
  happy: { eyes: EYES.happy, mouth: MOUTH.smile, cross: 0 },
  touching: miloTouching,
  beside: miloBeside,
  low: miloLow,
  high: miloHigh,
  arrow: arrowEnds.milo,
  tap: pose => ({ armRY: (pose.armRY ?? 0) - 14 }),
  // Inside the card (his box ends at x 320, the paw is 23 wide), and his head leans away
  // from the food as it passes.
  swing: { x: 'armRX', y: 'armRY', out: 304, dodge: { headX: -14, headRot: -7, lookX: 0.6 } },
};
const mouseKit: Kit<MousePose> = {
  stand: mouseStand,
  on: mouseOn,
  sway: mouseSway,
  happy: { eyes: MOUSE_EYES.happy },
  touching: mouseTouching,
  beside: mouseBeside,
  low: mouseLow,
  high: mouseHigh,
  arrow: arrowEnds.mouse,
  tap: pose => ({ armNY: (pose.armNY ?? 0) - 6 }),
  swing: { x: 'armFX', y: 'armFY', out: 140 },
};

// A food on a part: it rocks, they sway to keep it there.
function cardOn<Pose extends object, Rig extends AnyRig>(kit: Kit<Pose>, part: PicnicPart) {
  return {
    pose: { ...kit.stand, ...kit.on[part] },
    play: (tl: Timeline, rig: Rig, extra: Extra) => balancing(tl, rig, extra, kit.sway[part], start),
  };
}

// The paw comes down on the food, taps it twice, holds, goes back up; and again.
function cardTouch<Pose extends object, Rig extends AnyRig>(kit: Kit<Pose>, food: PicnicFood) {
  const touching = kit.touching(food);
  const taps = (tl: Timeline, rig: Rig, at: number) => {
    for (let i = 0; i < 2; i++) {
      const t = at + i * 0.3;
      tl.to(rig.s, { ...kit.tap(touching), duration: 0.14, ease: 'power2.out' }, t);
      tl.to(rig.s, { ...touching, duration: 0.12, ease: 'power3.in' }, t + 0.14);
    }
  };
  return {
    pose: touching,
    play: (tl: Timeline, rig: Rig) => {
      const loop = gsap.timeline({ repeat: -1 });
      taps(loop, rig, 0.1);
      rig.to(loop, kit.beside, { duration: 0.45, ease: 'power2.inOut' }, 1.5);
      rig.to(loop, touching, { duration: 0.5, ease: 'power2.inOut' }, 2.7);
      loop.set({}, {}, 3.3);
      tl.add(loop, start);
    },
    taps,
  };
}

// The food goes up or down in an arc out to the side: the hand goes out and back in while
// it rises or falls; the rest of the pose follows. Lasts 0.8 s from `at`.
function lift<Pose extends object, Rig extends AnyRig>(
  tl: Timeline,
  rig: Rig,
  kit: Kit<Pose>,
  to: Pose,
  at: number,
) {
  const { x, y, out, dodge = {} } = kit.swing;
  const end = to as State;
  const rest = { ...end };
  delete rest[x];
  delete rest[y];
  const back: State = {};
  for (const key of Object.keys(dodge)) {
    back[key] = end[key] ?? 0;
    delete rest[key];
  }
  rig.to(tl, rest, { duration: 0.8, ease: 'power2.inOut' }, at);
  if (Object.keys(dodge).length) {
    tl.to(rig.s, { ...dodge, duration: 0.4, ease: 'sine.out' }, at);
    tl.to(rig.s, { ...back, duration: 0.4, ease: 'sine.in' }, at + 0.4);
  }
  tl.to(rig.s, { [y]: end[y], duration: 0.8, ease: 'sine.inOut' }, at);
  tl.to(rig.s, { [x]: out, duration: 0.4, ease: 'sine.out' }, at);
  tl.to(rig.s, { [x]: end[x], duration: 0.4, ease: 'sine.in' }, at + 0.4);
}

// Raised or lowered: the end held, then out, back where it started, and the move again.
function cardLift<Pose extends object, Rig extends AnyRig>(kit: Kit<Pose>, up: boolean) {
  const from = up ? kit.low : kit.high;
  const to = up ? kit.high : kit.low;
  const end = kit.arrow[up ? 'raise' : 'lower'];
  return {
    pose: to,
    play: (tl: Timeline, rig: Rig, extra: Extra) => {
      const svg = svgOf(extra);
      const arrow = extra('arrow');
      const way = up ? -1 : 1;
      if (arrow) gsap.set(arrow, { ...arrowAt(end, up, 0), opacity: 1 });
      const loop = gsap.timeline({ repeat: -1 });
      if (svg) loop.to(svg, { opacity: 0, duration: 0.22, ease: 'power1.in' }, 1.9);
      loop.set(rig.s, from, 2.12);
      if (arrow) loop.set(arrow, { ...arrowAt(end, up, -18 * way), opacity: 0 }, 2.12);
      if (svg) loop.to(svg, { opacity: 1, duration: 0.22, ease: 'power1.out' }, 2.14);
      lift(loop, rig, kit, to, 2.9);
      if (arrow)
        loop.to(arrow, { ...arrowAt(end, up, 0), opacity: 1, duration: 0.55, ease: 'power2.out' }, 2.9);
      loop.set({}, {}, 3.7);
      tl.add(loop, start);
    },
  };
}

// ---------- Eating and drinking ----------

// The mouse nibbles: her head dips to the food three times, a bite shows each time.
export function nibble(tl: Timeline, s: object, extra: Extra, n: number, at: number) {
  tl.to(s, { headRot: -7, headY: 2, duration: 0.09, ease: 'sine.inOut', repeat: 5, yoyo: true }, at);
  const mark = extra(`bite${n}`);
  if (mark)
    tl.fromTo(
      mark,
      { attr: { r: 0 } },
      { attr: { r: mouseBite }, duration: 0.2, ease: 'power1.out' },
      at + 0.1,
    );
  tl.to(s, { headRot: 0, headY: 0, duration: 0.15, ease: 'sine.out' }, at + 0.55);
}
const mouseEating: MouseAct = {
  pose: mouseNibble,
  play: (tl, rig, extra) => {
    const s = rig.s;
    const bites = [1, 2, 3].map(n => extra(`bite${n}`));
    const loop = gsap.timeline({ repeat: -1, repeatDelay: 0.5 });
    bites.forEach(
      (mark, index) => mark && loop.set(mark, { attr: { r: index === 0 ? mouseBite : 0 } }, 0.001),
    );
    nibble(loop, s, extra, 2, 0.3);
    nibble(loop, s, extra, 3, 1.45);
    // That one is finished: another, whole.
    loop.to(s, { held: 0, duration: 0.25 }, 2.6);
    bites.forEach(mark => mark && loop.set(mark, { attr: { r: 0 } }, 2.9));
    loop.to(s, { held: 1, duration: 0.25 }, 3.0);
    nibble(loop, s, extra, 1, 3.4);
    tl.add(loop, start);
  },
};

// A sip: the glass tipped at the mouth, the drink going down from `from` to `to`, gulps;
// then down, « ah ! », a look at it, and back up. Returns when it is back at the mouth.
export type Sipper = {
  atMouth: State;
  down: State;
  ah: State;
  smile: State;
  eyesShut: State;
  look: State;
  gulp: State;
  turn: (s: State) => number;
};
export const miloSipper: Sipper = {
  atMouth: miloGlassAtMouth as State,
  down: miloGlassDown as State,
  ah: { mouth: MOUTH.laugh, eyes: EYES.happy },
  smile: { mouth: MOUTH.smile },
  eyesShut: { mouth: MOUTH.smile, eyes: EYES.closed },
  look: { eyes: EYES.open },
  gulp: { headY: -3 },
  turn: s => s.holdR,
};
export const mouseSipper: Sipper = {
  atMouth: mouseGlassAtMouth as State,
  down: mouseGlassDown as State,
  ah: { mouth: MOUSE_MOUTH.open, mouthOpen: 0.6, eyes: MOUSE_EYES.happy },
  smile: { mouth: MOUSE_MOUTH.smile },
  eyesShut: { mouth: MOUSE_MOUTH.smile, eyes: MOUSE_EYES.shut },
  look: { eyes: MOUSE_EYES.open },
  gulp: { headY: 1.5 },
  turn: s => s.hold,
};
function levelFollows(
  tl: Timeline,
  rig: { s: object },
  extra: Extra,
  sipper: Sipper,
  level: { full: number },
) {
  const drink = extra('drink');
  const s = rig.s as State;
  if (drink)
    tl.eventCallback('onUpdate', () =>
      drink.setAttribute('transform', drinkTransform(sipper.turn(s), level.full)),
    );
}
function sip(
  c: Timeline,
  s: State,
  sipper: Sipper,
  level: { full: number },
  at: number,
  from: number,
  to: number,
) {
  c.fromTo(level, { full: from }, { full: to, duration: 1.3, ease: 'sine.inOut' }, at);
  c.to(s, { ...sipper.gulp, duration: 0.2, ease: 'sine.inOut', repeat: 3, yoyo: true }, at + 0.25);
  c.to(s, { ...sipper.down, headY: 0, duration: 0.42, ease: 'power2.inOut' }, at + 1.35);
  c.set(s, sipper.ah, at + 1.6);
  c.set(s, sipper.smile, at + 2.3);
  c.set(s, sipper.look, at + 2.5);
  c.to(s, { ...sipper.atMouth, duration: 0.45, ease: 'power2.inOut' }, at + 2.85);
  c.set(s, sipper.eyesShut, at + 3.3);
  return at + 3.35;
}
function drinking(sipper: Sipper, pose: object, full: number) {
  return {
    pose,
    play: (tl: Timeline, rig: { s: object }, extra: Extra) => {
      const s = rig.s as State;
      const level = { full };
      levelFollows(tl, rig, extra, sipper, level);
      const loop = gsap.timeline({ repeat: -1 });
      // Not too far down: the drink must show, white or blue, all the time.
      const next = sip(loop, s, sipper, level, 0.05, full, full * 0.75);
      sip(loop, s, sipper, level, next, full * 0.75, full * 0.5);
      // Filled up again while it is down.
      loop.to(level, { full, duration: 0.8, ease: 'power1.inOut' }, next + 1.7);
      tl.add(loop, start);
    },
  };
}
const miloDrinking = drinking(
  miloSipper,
  { ...miloStand, ...miloGlassAtMouth, heldR: 1, palmR: 0, eyes: EYES.closed, headY: -3, lookY: -0.15 },
  glassStates.milo.card.full,
) as MiloAct;
const mouseDrinking = drinking(
  mouseSipper,
  { ...mouseStand, ...mouseGlassAtMouth, eyes: MOUSE_EYES.shut },
  glassStates.mouse.card.full,
) as MouseAct;

// ---------- The cards ----------

function cardAct<Pose extends object, Rig extends AnyRig>(
  kit: Kit<Pose>,
  picnic: Picnic,
  eat: unknown,
  drink: unknown,
) {
  if (picnic.kind === 'on') return cardOn<Pose, Rig>(kit, picnic.part);
  if (picnic.verb === 'touch') return cardTouch<Pose, Rig>(kit, picnic.food);
  if (picnic.verb === 'raise' || picnic.verb === 'lower')
    return cardLift<Pose, Rig>(kit, picnic.verb === 'raise');
  return picnic.verb === 'eat' ? eat : drink;
}

const cards = new Map<string, MiloAct | MouseAct>();
// The act of a card of the listening game, for one figure and one picture.
export function miloPicnicCard(id: PicnicId): MiloAct {
  const key = `milo:${id}`;
  if (!cards.has(key))
    cards.set(
      key,
      cardAct<MiloPose, MiloRig>(miloKit, picnicById(id)!, needActs.eating, miloDrinking) as MiloAct,
    );
  return cards.get(key) as MiloAct;
}
export function mousePicnicCard(id: PicnicId): MouseAct {
  const key = `mouse:${id}`;
  if (!cards.has(key))
    cards.set(
      key,
      cardAct<MousePose, MouseRig>(mouseKit, picnicById(id)!, mouseEating, mouseDrinking) as MouseAct,
    );
  return cards.get(key) as MouseAct;
}

// ---------- The payoffs ----------
// `stand` is shown first, then `doing`, which does it once and holds its end.

function payoffOn<Pose extends object, Rig extends AnyRig>(kit: Kit<Pose>, part: PicnicPart) {
  const pose = { ...kit.stand, ...kit.on[part] };
  return {
    stand: { pose },
    // Pleased with it: a hop, the food rocks and stays.
    doing: {
      pose: { ...pose, ...kit.happy },
      play: (tl: Timeline, rig: Rig, extra: Extra) => {
        hop(tl, rig.s, 0.05);
        settle(tl, extra, 0.42);
      },
    },
  };
}
function payoffTouch<Pose extends object, Rig extends AnyRig>(kit: Kit<Pose>, food: PicnicFood) {
  const card = cardTouch<Pose, Rig>(kit, food);
  return {
    stand: { pose: kit.beside },
    doing: {
      pose: card.pose,
      play: (tl: Timeline, rig: Rig) => {
        rig.to(tl, card.pose, { duration: 0.6, ease: 'power2.inOut' }, 0);
        card.taps(tl, rig, 0.7);
      },
    },
  };
}
function payoffLift<Pose extends object, Rig extends AnyRig>(kit: Kit<Pose>, up: boolean) {
  const to = up ? kit.high : kit.low;
  return {
    stand: { pose: up ? kit.low : kit.high },
    doing: {
      pose: to,
      play: (tl: Timeline, rig: Rig) => {
        lift(tl, rig, kit, to, 0);
      },
    },
  };
}

// Milo takes one bite, chews it and smiles; or drinks, lowers the glass, « ah ! ».
const miloEatPayoff = {
  stand: {
    pose: { ...miloStand, ...miloFoodHeld, heldR: 1, palmR: 0, lookX: 0.55, lookY: 0.35 },
    // No crumbs before the bite.
    play: (tl: Timeline, _rig: MiloRig, extra: Extra) =>
      crumbPlaces.forEach((_, index) => {
        const crumb = extra(`crumb${index + 1}`);
        if (crumb) tl.set(crumb, { opacity: 0 }, 0);
      }),
  },
  doing: {
    pose: { ...miloStand, ...miloFoodHeld, heldR: 1, palmR: 0, eyes: EYES.happy, lookX: 0.15 },
    play: (tl: Timeline, rig: MiloRig, extra: Extra) => {
      const s = rig.s;
      tl.set(s, { eyes: EYES.open }, 0);
      tl.to(s, { lookX: 0.55, lookY: 0.35, duration: 0.2, ease: 'power2.out' }, 0);
      tl.to(s, { ...miloFoodAtMouth, duration: 0.45, ease: 'power2.inOut' }, 0.1);
      tl.set(s, { mouth: MOUTH.oh, mouthOpen: 0.3 }, 0.3);
      tl.to(s, { mouthOpen: 1, duration: 0.2, ease: 'power2.out' }, 0.3);
      tl.to(s, { headX: 6, headY: 5, headRot: 5, duration: 0.3, ease: 'power2.out' }, 0.32);
      tl.set(s, { mouth: MOUTH.smile, eyes: EYES.closed }, 0.62);
      const mark = extra('bite1');
      if (mark)
        tl.fromTo(mark, { attr: { r: 0 } }, { attr: { r: miloBite }, duration: 0.06, ease: 'none' }, 0.62);
      crumbsFall(tl, extra, 0.66);
      tl.to(s, { headX: 0, headY: -3, headRot: -3, duration: 0.24, ease: 'power2.out' }, 0.66);
      tl.to(s, { ...miloFoodHeld, duration: 0.4, ease: 'power2.out' }, 0.68);
      tl.to(s, { lookX: 0.15, lookY: 0, duration: 0.3, ease: 'sine.inOut' }, 0.75);
      tl.set(s, { eyes: EYES.happy }, 0.9);
      chew(tl, s, 0.92, 4);
    },
  },
};
const mouseEatPayoff = {
  stand: { pose: mouseFoodLow },
  doing: {
    pose: mouseNibble,
    play: (tl: Timeline, rig: MouseRig, extra: Extra) => {
      const s = rig.s;
      tl.set(s, { eyes: MOUSE_EYES.open }, 0);
      rig.to(tl, { ...mouseNibble, eyes: MOUSE_EYES.open }, { duration: 0.45, ease: 'power2.inOut' }, 0);
      tl.set(s, { eyes: MOUSE_EYES.happy }, 0.5);
      nibble(tl, s, extra, 1, 0.6);
      nibble(tl, s, extra, 2, 1.5);
    },
  },
};
function drinkPayoff<Pose extends object>(sipper: Sipper, stand: Pose, full: number) {
  return {
    stand: { pose: { ...stand, ...sipper.down, ...sipper.look } },
    doing: {
      pose: { ...stand, ...sipper.down, ...sipper.ah },
      play: (tl: Timeline, rig: { s: object }, extra: Extra) => {
        const s = rig.s as State;
        const level = { full };
        levelFollows(tl, rig, extra, sipper, level);
        tl.set(s, { ...sipper.look, ...sipper.smile }, 0);
        tl.to(s, { ...sipper.atMouth, duration: 0.5, ease: 'power2.inOut' }, 0.05);
        tl.set(s, sipper.eyesShut, 0.45);
        tl.fromTo(level, { full }, { full: full * 0.55, duration: 1.4, ease: 'sine.inOut' }, 0.55);
        tl.to(s, { ...sipper.gulp, duration: 0.2, ease: 'sine.inOut', repeat: 3, yoyo: true }, 0.8);
        tl.to(s, { ...sipper.down, headY: 0, duration: 0.42, ease: 'power2.inOut' }, 2.0);
        tl.set(s, sipper.ah, 2.3);
      },
    },
  };
}
const miloDrinkPayoff = drinkPayoff(miloSipper, miloStand, glassStates.milo.payoff.full);
const mouseDrinkPayoff = drinkPayoff(mouseSipper, mouseStand, glassStates.mouse.payoff.full);

function payoffAct<Pose extends object, Rig extends AnyRig>(
  kit: Kit<Pose>,
  picnic: Picnic,
  eat: unknown,
  drink: unknown,
) {
  if (picnic.kind === 'on') return payoffOn<Pose, Rig>(kit, picnic.part);
  if (picnic.verb === 'touch') return payoffTouch<Pose, Rig>(kit, picnic.food);
  if (picnic.verb === 'raise' || picnic.verb === 'lower')
    return payoffLift<Pose, Rig>(kit, picnic.verb === 'raise');
  return picnic.verb === 'eat' ? eat : drink;
}
type Payoff<A> = { stand: A; doing: A };
const payoffs = new Map<string, Payoff<MiloAct | MouseAct>>();
// The payoff of a picture, for one figure: standing, then doing it.
export function miloPicnicPayoff(id: PicnicId): Payoff<MiloAct> {
  const key = `milo:${id}`;
  if (!payoffs.has(key))
    payoffs.set(
      key,
      payoffAct<MiloPose, MiloRig>(
        miloKit,
        picnicById(id)!,
        miloEatPayoff,
        miloDrinkPayoff,
      ) as Payoff<MiloAct>,
    );
  return payoffs.get(key) as Payoff<MiloAct>;
}
export function mousePicnicPayoff(id: PicnicId): Payoff<MouseAct> {
  const key = `mouse:${id}`;
  if (!payoffs.has(key))
    payoffs.set(
      key,
      payoffAct<MousePose, MouseRig>(
        mouseKit,
        picnicById(id)!,
        mouseEatPayoff,
        mouseDrinkPayoff,
      ) as Payoff<MouseAct>,
    );
  return payoffs.get(key) as Payoff<MouseAct>;
}
