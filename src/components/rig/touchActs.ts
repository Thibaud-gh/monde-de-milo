import gsap from 'gsap';
import {
  gestureById,
  liftDown,
  liftUp,
  type GestureId,
  type LiftPart,
  type TouchPart,
  type Up,
} from '../../content/touch';
import type { MiloAct, MouseAct } from './Figures';
import { EYES, MOUTH, miloWhole, type MiloPose, type MiloRig } from './MiloRig';
import { miloMoves, mouseMoves } from './moveActs';
import { MOUSE_EYES, mouseWhole, type MousePose, type MouseRig } from './MouseRig';

// Garden chapter 3's gestures, for Milo and the mouse: the four parts touched, the arms,
// the head and the hand raised and lowered, the jump, the dance and the turn; and the
// reactions of « Jacques a dit »: laughing and pointing at the one who moved, and the
// embarrassment of being caught. See Figures.tsx for what an act is.
//
// Two kinds of acts are made from the same poses and moves:
// - the cards of the listening game (`touchCardActs`) loop for as long as they are shown.
//   A touch lands, taps the part, holds, and goes back. A raise or a lower starts from
//   where it comes from, moves, and holds its end for a long time; then the figure fades
//   out and back in where it started, so that the move is never seen backwards, and an
//   arrow beside the part shows which way it went.
// - the live game's acts (`stageActs`) play once from wherever the figure is and hold
//   their end, until the game gives the next one. What each figure holds up (`Raised`) is
//   kept by the game, so that « Lève les bras ! » then « Baisse les bras ! » brings down
//   arms that are up, and a « Baisse… » of something that is not up still shows something:
//   the head bows, the arms are pressed down at the sides.
//
// The figures (TouchArt.tsx) draw, as children of the puppet, `hook` (to find the
// puppet's svg), `arrow`, and Milo's back for the turn (`back`).

export type Who = 'milo' | 'mouse';
// What a figure holds up (see `Up` in content/touch.ts).
export type Raised = readonly Up[];

type Extra = (name: string) => SVGElement | null;
const round = (value: number) => Math.round(value * 100) / 100;
// The figure's own svg, through the mark it always draws.
const svgOf = (extra: Extra) => extra('hook')?.ownerSVGElement ?? null;
// The figure moves to an act's pose in 0.35 s (Figures.tsx); moves of `play` start after.
const start = 0.36;

function partOf(id: GestureId) {
  const gesture = gestureById(id)!;
  return { verb: gesture.verb, part: 'part' in gesture ? gesture.part : undefined };
}

// ---------- Milo ----------
// His 320 × 350 box: head about (160, 116), top of the head at y 24, nose (161, 136),
// tummy (160, 250), right foot on the screen (218, 321), shoulders (97, 204) and (223, 204).

const miloStand: MiloPose = miloWhole;
const miloUp: Record<Up, MiloPose> = {
  // Both arms straight up beside his ears, the pads of the paws showing.
  arms: { armLX: 40, armLY: 22, armLB: -22, palmL: 1, armRX: 280, armRY: 22, armRB: 22, palmR: 1 },
  // Chin up, looking at the sky.
  head: { headY: -14, lookY: -1, headRot: 0 },
  // His right paw up high, as a pupil who knows the answer.
  hand: { armRX: 276, armRY: 18, armRB: 14, palmR: 1 },
  other: { armLX: 44, armLY: 18, armLB: -14, palmL: 1 },
};
const miloDown: Record<LiftPart, MiloPose> = {
  // Arms straight down at his sides, pressed flat, the pads showing.
  arms: { armLX: 80, armLY: 296, armLB: 3, palmL: 1, armRX: 240, armRY: 296, armRB: -3, palmR: 1 },
  // The head bowed: he looks at his feet.
  head: { headY: 24, lookY: 1, headRot: 0 },
  // His right paw pressed down at his side.
  hand: { armRX: 242, armRY: 298, armRB: -3, palmR: 1 },
};
// His right paw on each part. A paw that reaches his face or the top of his head is drawn
// in front of his head (`frontR`), and he looks at what he touches.
const miloTouch: Record<TouchPart, MiloPose> = {
  head: { armRX: 192, armRY: 24, armRB: 80, palmR: 1, frontR: 1, headRot: -5, lookY: -0.5 },
  nose: { armRX: 182, armRY: 138, armRB: -30, palmR: 0, frontR: 1, cross: 1, eyeOpen: 1.15, lookY: 0.2 },
  belly: { armRX: 182, armRY: 256, armRB: -12, palmR: 0, lookY: 0.6, headY: 4 },
  // Bending down: squashed, leaning over to the foot, which lifts to meet the paw.
  foot: {
    armRX: 224,
    armRY: 300,
    armRB: 18,
    palmR: 0,
    sy: 0.86,
    sx: 1.05,
    rot: 5,
    headY: 12,
    lookY: 1,
    lookX: 0.5,
    footRY: 8,
    footR: -6,
  },
};
// The pose a part's arrow sits beside, in his box: [x, y].
const miloArrow: Record<LiftPart, [number, number]> = { arms: [300, 120], head: [296, 40], hand: [306, 150] };

// What the paw does once on the part: pats on the head and the tummy, a « boop » on the
// nose (which squashes), a tap on the foot. Returns how long it takes.
function miloTaps(tl: gsap.core.Timeline, rig: MiloRig, part: TouchPart, at: number) {
  const s = rig.s;
  const touched = miloTouch[part];
  const away: Record<TouchPart, MiloPose> = {
    head: { armRY: (touched.armRY ?? 0) - 12 },
    nose: { armRX: (touched.armRX ?? 0) + 10, armRY: (touched.armRY ?? 0) + 6 },
    belly: { armRY: (touched.armRY ?? 0) - 16, armRX: (touched.armRX ?? 0) + 6 },
    foot: { armRY: (touched.armRY ?? 0) - 12 },
  };
  for (let i = 0; i < 2; i++) {
    const t = at + i * 0.3;
    tl.to(s, { ...away[part], duration: 0.14, ease: 'power2.out' }, t).to(
      s,
      { armRX: touched.armRX, armRY: touched.armRY, duration: 0.12, ease: 'power3.in' },
      t + 0.14,
    );
    if (part === 'nose')
      tl.to(s, { eyeOpen: 0.7, duration: 0.06 }, t + 0.24).to(s, { eyeOpen: 1.15, duration: 0.12 }, t + 0.3);
    if (part === 'belly')
      tl.to(s, { sy: 0.98, sx: 1.01, duration: 0.06 }, t + 0.24).to(
        s,
        { sy: 1, sx: 1, duration: 0.14 },
        t + 0.3,
      );
  }
  return 0.6;
}

// The paw goes to the part: a reach that eases in, the arm in front of the head from the
// moment the paw is past his shoulder.
function miloReach(tl: gsap.core.Timeline, rig: MiloRig, part: TouchPart, at: number, base: MiloPose) {
  const { frontR, ...pose } = miloTouch[part];
  rig.to(tl, { ...base, ...pose }, { duration: 0.5, ease: 'power2.inOut' }, at);
  tl.set(rig.s, { frontR: frontR ?? 0 }, at + 0.18);
  return 0.5;
}
function miloLetGo(tl: gsap.core.Timeline, rig: MiloRig, to: MiloPose, at: number) {
  const pose = { ...to };
  delete pose.frontR;
  rig.to(tl, pose, { duration: 0.45, ease: 'power2.inOut' }, at);
  tl.set(rig.s, { frontR: 0 }, at + 0.26);
  return 0.45;
}

// ---------- The mouse ----------
// Her 140 × 150 box, facing left: head about (67, 54), top of the head at y 24, the tip of
// her snout (14, 63), tummy (70, 111), near foot (62, 142), shoulders (54, 96) and (93, 98).

const mouseStand: MousePose = mouseWhole;
const mouseUp: Record<Up, MousePose> = {
  // Her near arm up in front of her, out under her snout; the far one up behind her head.
  arms: { armNX: -12, armNY: 18, armNB: -26, armFX: 128, armFY: 12, armFB: 14 },
  head: { headRot: 15, headY: -2 },
  // Her far hand up high behind her head.
  hand: { armFX: 126, armFY: 8, armFB: 12 },
  other: { armNX: -12, armNY: 18, armNB: -26 },
};
const mouseDown: Record<LiftPart, MousePose> = {
  arms: { armNX: 52, armNY: 132, armNB: -2, armFX: 100, armFY: 134, armFB: 2 },
  head: { headRot: -16, headY: 3 },
  hand: { armFX: 102, armFY: 136, armFB: 2 },
};
const mouseTouch: Record<TouchPart, MousePose> = {
  // Her near hand on top of her head, between her ears.
  head: { armFX: 72, armFY: 22, armFB: 22, headRot: -6 },
  // On the tip of her snout.
  nose: { armNX: 17, armNY: 63, armNB: -18, headRot: -3 },
  belly: { armNX: 63, armNY: 116, armNB: 6 },
  // Bent right over, her hand on her near foot; her body turns about her feet, so the hand
  // is placed where the foot is once she is bent (62, 142 in her box).
  foot: { rot: -20, sy: 0.95, headRot: -8, armNX: 62, armNY: 132, armNB: -6 },
};
// Her near foot (drawn again by TouchMouse, as `foot`), its toes up to meet her hand.
const footUp = { x: -3, y: -3, rotation: 16, svgOrigin: '72 143' };
const footDown = { x: 0, y: 0, rotation: 0, svgOrigin: '72 143' };
const mouseArrow: Record<LiftPart, [number, number]> = { arms: [146, 40], head: [20, 6], hand: [146, 40] };

function mouseTaps(tl: gsap.core.Timeline, rig: MouseRig, part: TouchPart, at: number) {
  const s = rig.s;
  const touched = mouseTouch[part];
  // The head is patted with her far hand, the rest with her near one.
  const away: Record<TouchPart, MousePose> = {
    head: { armFY: (touched.armFY ?? 0) - 7 },
    nose: { armNX: (touched.armNX ?? 0) + 6, armNY: (touched.armNY ?? 0) + 3 },
    belly: { armNY: (touched.armNY ?? 0) - 8, armNX: (touched.armNX ?? 0) - 4 },
    foot: { armNY: (touched.armNY ?? 0) - 7 },
  };
  const back =
    part === 'head'
      ? { armFX: touched.armFX, armFY: touched.armFY }
      : { armNX: touched.armNX, armNY: touched.armNY };
  for (let i = 0; i < 2; i++) {
    const t = at + i * 0.3;
    tl.to(s, { ...away[part], duration: 0.14, ease: 'power2.out' }, t).to(
      s,
      { ...back, duration: 0.12, ease: 'power3.in' },
      t + 0.14,
    );
    if (part === 'nose')
      tl.to(s, { eyeOpen: 0.3, duration: 0.06 }, t + 0.24).to(s, { eyeOpen: 1, duration: 0.12 }, t + 0.3);
  }
  return 0.6;
}

// ---------- Both ----------

type Kit<Pose extends object, Rig> = {
  stand: Pose;
  up: Record<Up, Pose>;
  down: Record<LiftPart, Pose>;
  touch: Record<TouchPart, Pose>;
  arrow: Record<LiftPart, [number, number]>;
  arrowSize: number;
  // The faces of the reactions.
  happy: Pose;
  surprised: Pose;
  reach: (tl: gsap.core.Timeline, rig: Rig, part: TouchPart, at: number, base: Pose, extra: Extra) => number;
  letGo: (tl: gsap.core.Timeline, rig: Rig, to: Pose, at: number, extra: Extra) => number;
  taps: (tl: gsap.core.Timeline, rig: Rig, part: TouchPart, at: number) => number;
};
type AnyRig = {
  s: object;
  to(tl: gsap.core.Timeline, pose: object, vars?: gsap.TweenVars, at?: gsap.Position): unknown;
};

const miloKit: Kit<MiloPose, MiloRig> = {
  stand: miloStand,
  up: miloUp,
  down: miloDown,
  touch: miloTouch,
  arrow: miloArrow,
  arrowSize: 1,
  happy: { eyes: EYES.happy, mouth: MOUTH.smile },
  surprised: { eyes: EYES.open, eyeOpen: 1.4, mouth: MOUTH.oh, mouthOpen: 1, brows: 0.8 },
  reach: miloReach,
  letGo: miloLetGo,
  taps: miloTaps,
};
const mouseKit: Kit<MousePose, MouseRig> = {
  stand: mouseStand,
  up: mouseUp,
  down: mouseDown,
  touch: mouseTouch,
  arrow: mouseArrow,
  arrowSize: 0.55,
  happy: { eyes: MOUSE_EYES.happy },
  surprised: { eyes: MOUSE_EYES.open, eyeOpen: 1.35 },
  reach: (tl, rig, part, at, base, extra) => {
    rig.to(tl, { ...base, ...mouseTouch[part] }, { duration: 0.5, ease: 'power2.inOut' }, at);
    // Her near foot comes up a little to meet her hand.
    const foot = extra('foot');
    if (part === 'foot' && foot) tl.to(foot, { ...footUp, duration: 0.5, ease: 'power2.inOut' }, at);
    return 0.5;
  },
  letGo: (tl, rig, to, at, extra) => {
    rig.to(tl, to, { duration: 0.45, ease: 'power2.inOut' }, at);
    const foot = extra('foot');
    if (foot) tl.to(foot, { ...footDown, duration: 0.45, ease: 'power2.inOut' }, at);
    return 0.45;
  },
  taps: mouseTaps,
};

// Standing with some parts up. Both arms up wins over one hand.
export function standing<Pose extends object>(kit: Kit<Pose, never>, raised: Raised): Pose {
  const pose = { ...kit.stand };
  for (const up of ['head', 'other', 'hand', 'arms'] as const)
    if (raised.includes(up)) Object.assign(pose, kit.up[up]);
  return pose;
}

// The arrow beside a part that goes up or down: it shows as the move starts, slides the
// way it goes and stays for the hold.
function arrowAt<Pose extends object>(kit: Kit<Pose, never>, part: LiftPart, up: boolean, shift: number) {
  const [x, y] = kit.arrow[part];
  return {
    x: round(x),
    y: round(y + shift * kit.arrowSize),
    rotation: up ? 0 : 180,
    scale: kit.arrowSize,
    svgOrigin: '0 0',
  };
}

// ---------- The cards ----------

function cardTouch<Pose extends object, Rig extends AnyRig>(kit: Kit<Pose, Rig>, part: TouchPart) {
  return {
    pose: { ...kit.stand, ...kit.touch[part] },
    play: (tl: gsap.core.Timeline, rig: Rig, extra: Extra) => {
      const foot = extra('foot');
      if (part === 'foot' && foot) gsap.set(foot, footUp);
      const loop = gsap.timeline({ repeat: -1 });
      kit.taps(loop, rig, part, 0.1);
      kit.letGo(loop, rig, kit.stand, 1.5, extra);
      kit.reach(loop, rig, part, 2.7, kit.stand, extra);
      loop.set({}, {}, 3.3);
      tl.add(loop, start);
    },
  };
}

function cardLift<Pose extends object, Rig extends AnyRig>(kit: Kit<Pose, Rig>, part: LiftPart, up: boolean) {
  const from = up ? kit.stand : { ...kit.stand, ...kit.up[part] };
  const to = up ? { ...kit.stand, ...kit.up[part] } : { ...kit.stand, ...kit.down[part] };
  return {
    pose: to,
    play: (tl: gsap.core.Timeline, rig: Rig, extra: Extra) => {
      const svg = svgOf(extra);
      const arrow = extra('arrow');
      const way = up ? -1 : 1;
      if (arrow) gsap.set(arrow, { ...arrowAt(kit, part, up, 0), opacity: 1 });
      const loop = gsap.timeline({ repeat: -1 });
      // Its end, held; then out, and back where it started.
      if (svg) loop.to(svg, { opacity: 0, duration: 0.22, ease: 'power1.in' }, 1.9);
      loop.set(rig.s, from, 2.12);
      if (arrow) loop.set(arrow, { ...arrowAt(kit, part, up, -18 * way), opacity: 0 }, 2.12);
      if (svg) loop.to(svg, { opacity: 1, duration: 0.22, ease: 'power1.out' }, 2.14);
      // The move: slow enough to follow, with a little overshoot at its end.
      rig.to(loop, to, { duration: 0.6, ease: up ? 'back.out(1.6)' : 'power2.inOut' }, 2.9);
      if (arrow)
        loop.to(arrow, { ...arrowAt(kit, part, up, 0), opacity: 1, duration: 0.5, ease: 'power2.out' }, 2.9);
      if (!up && part !== 'head')
        loop
          .to(rig.s, { sy: 0.97, duration: 0.12, ease: 'power2.out' }, 3.45)
          .to(rig.s, { sy: 1, duration: 0.3, ease: 'power2.out' }, 3.57);
      loop.set({}, {}, 3.6);
      tl.add(loop, start);
    },
  };
}

// Turning round on the spot, with a hop: Milo shows his back halfway, the mouse her other
// side. Lasts 1.1 s from `at`.
function miloSpin(tl: gsap.core.Timeline, rig: MiloRig, extra: Extra, at: number) {
  const svg = svgOf(extra);
  const front = svg?.querySelector<SVGElement>('[data-p="milo"]');
  const back = extra('back');
  const spin = { a: 0 };
  const s = rig.s;
  const draw = () => {
    const c = Math.cos(spin.a * Math.PI * 2);
    s.sx = Math.max(0.04, Math.abs(c));
    const behind = c < 0;
    front?.setAttribute('visibility', behind && back ? 'hidden' : 'visible');
    if (back) {
      back.setAttribute('visibility', behind ? 'visible' : 'hidden');
      back.setAttribute(
        'transform',
        `translate(${round(s.x)} ${round(s.y)}) translate(160 344) rotate(${round(s.rot)}) scale(${round(s.sx)} ${round(s.sy)}) translate(-160 -344)`,
      );
    }
  };
  tl.set(spin, { a: 0 }, at)
    .to(spin, { a: 1, duration: 1.1, ease: 'power1.inOut', onUpdate: draw }, at)
    .to(s, { y: -14, duration: 0.3, ease: 'power2.out' }, at + 0.25)
    .to(s, { y: 0, duration: 0.3, ease: 'power2.in' }, at + 0.55)
    .to(s, { sy: 0.92, duration: 0.07 }, at + 0.85)
    .to(s, { sy: 1, duration: 0.3, ease: 'elastic.out(1.1, 0.4)' }, at + 0.92);
}
function mouseSpin(tl: gsap.core.Timeline, rig: MouseRig, _extra: Extra, at: number) {
  const spin = { a: 0 };
  const s = rig.s;
  tl.set(spin, { a: 0 }, at)
    .to(
      spin,
      {
        a: 1,
        duration: 1.1,
        ease: 'power1.inOut',
        onUpdate: () => {
          const c = Math.cos(spin.a * Math.PI * 2);
          s.turn = Math.sign(c || 1) * Math.max(0.04, Math.abs(c));
        },
      },
      at,
    )
    .to(s, { y: -10, duration: 0.3, ease: 'power2.out' }, at + 0.25)
    .to(s, { y: 0, duration: 0.3, ease: 'power2.in' }, at + 0.55);
}
// Arms out for the turn, smiling.
const miloSpinning: MiloPose = {
  ...miloStand,
  armLX: 40,
  armLY: 206,
  armLB: -10,
  armRX: 280,
  armRY: 206,
  armRB: 10,
  eyes: EYES.happy,
};
const mouseSpinning: MousePose = {
  ...mouseStand,
  armNX: 18,
  armNY: 86,
  armNB: -10,
  armFX: 124,
  armFY: 90,
  armFB: 8,
  eyes: MOUSE_EYES.happy,
};
function turning<Pose extends object, Rig>(
  pose: Pose,
  spin: (tl: gsap.core.Timeline, rig: Rig, extra: Extra, at: number) => void,
  times = -1,
) {
  return {
    pose,
    play: (tl: gsap.core.Timeline, rig: Rig, extra: Extra) => {
      const loop = gsap.timeline({ repeat: times < 0 ? -1 : times - 1 });
      spin(loop, rig, extra, 0.2);
      loop.set({}, {}, times < 0 ? 2.2 : 1.4);
      tl.add(loop, start);
    },
  };
}

function cardActs<Pose extends object, Rig extends AnyRig>(
  kit: Kit<Pose, Rig>,
  moves: { jump: unknown; dance: unknown },
  turn: unknown,
) {
  const acts: Record<string, unknown> = { jump: moves.jump, dance: moves.dance, turn };
  for (const part of ['head', 'nose', 'belly', 'foot'] as const) acts[`touch-${part}`] = cardTouch(kit, part);
  for (const part of ['arms', 'head', 'hand'] as const) {
    acts[`raise-${part}`] = cardLift(kit, part, true);
    acts[`lower-${part}`] = cardLift(kit, part, false);
  }
  return acts;
}

// The acts of the listening game's cards, by gesture.
export const touchCardActs = {
  milo: cardActs(miloKit, miloMoves, turning(miloSpinning, miloSpin)) as Record<GestureId, MiloAct>,
  mouse: cardActs(mouseKit, mouseMoves, turning(mouseSpinning, mouseSpin)) as Record<GestureId, MouseAct>,
};

// ---------- The live game ----------

// Laughing and pointing at the one who moved, who stands on the other side: Milo at the
// mouse on his right, the mouse at Milo in front of her. The laugh shakes them, and the
// other paw holds the tummy.
const miloLaugh: MiloPose = {
  armRX: 304,
  armRY: 190,
  armRB: -8,
  palmR: 0,
  armLX: 150,
  armLY: 262,
  armLB: 14,
  palmL: 0,
  eyes: EYES.happy,
  mouth: MOUTH.laugh,
  headRot: 6,
  lookX: 0.6,
};
const mouseLaugh: MousePose = {
  armNX: -22,
  armNY: 88,
  armNB: -4,
  armFX: 70,
  armFY: 116,
  armFB: 6,
  eyes: MOUSE_EYES.happy,
  headRot: 8,
};
function laughing(tl: gsap.core.Timeline, s: { rot: number; y: number; headRot: number }, point: object) {
  const shake = gsap.timeline({ repeat: -1 });
  shake
    .to(s, { rot: 3, headRot: s.headRot + 4, y: -5, duration: 0.11, ease: 'sine.inOut' })
    .to(s, { rot: -2, headRot: s.headRot - 2, y: 0, duration: 0.11, ease: 'sine.inOut' })
    .to(s, { rot: 2.5, y: -4, duration: 0.11, ease: 'sine.inOut' })
    .to(s, { rot: 0, y: 0, duration: 0.14, ease: 'sine.inOut' })
    .set({}, {}, 0.62);
  tl.add(shake, start);
  tl.to(s, { ...point, duration: 0.12, ease: 'sine.inOut', yoyo: true, repeat: 7 }, start);
}

// Caught: both paws over the eyes, the cheeks gone red, the head down; a peek between the
// paws, and back behind them.
const miloHide: MiloPose = {
  // Each paw over an eye (his eyes sit at x 108 and 213, y 106, and his head is bowed).
  armLX: 112,
  armLY: 116,
  armLB: -34,
  palmL: 1,
  frontL: 1,
  armRX: 200,
  armRY: 112,
  armRB: 34,
  palmR: 1,
  frontR: 1,
  headY: 8,
  headRot: -4,
  lookY: 0.4,
  eyes: EYES.closed,
  mouth: MOUTH.smile,
};
const mouseHide: MousePose = {
  armNX: 46,
  armNY: 52,
  armNB: -14,
  armFX: 64,
  armFY: 44,
  armFB: -10,
  headRot: -12,
  headY: 2,
  eyes: MOUSE_EYES.shut,
  tail: 18,
};
// After « Oups ! »: a sheepish shrug, paws out, head on one side, a guilty smile.
const miloShrug: MiloPose = {
  armLX: 52,
  armLY: 220,
  armLB: -6,
  palmL: 1,
  armRX: 268,
  armRY: 220,
  armRB: 6,
  palmR: 1,
  headRot: -8,
  eyes: EYES.happy,
  mouth: MOUTH.smile,
  brows: 0.6,
};
const mouseShrug: MousePose = {
  armNX: 24,
  armNY: 92,
  armNB: -8,
  armFX: 118,
  armFY: 92,
  armFB: 8,
  headRot: -9,
  eyes: MOUSE_EYES.happy,
};
// Standing still, arms folded, proud not to have moved.
const miloFolded: MiloPose = {
  armLX: 196,
  armLY: 240,
  armLB: 18,
  armRX: 124,
  armRY: 240,
  armRB: -18,
  palmL: 0,
  palmR: 0,
  headRot: 4,
  eyes: EYES.happy,
};
const mouseFolded: MousePose = {
  armNX: 88,
  armNY: 104,
  armNB: 10,
  armFX: 58,
  armFY: 104,
  armFB: -10,
  headRot: 6,
};

// The cheeks: red when caught, back to their colour otherwise.
function cheeks(tl: gsap.core.Timeline, extra: Extra, who: Who, red: boolean, at = 0) {
  const svg = svgOf(extra);
  if (who === 'milo') {
    const cheek = svg?.querySelector('[data-p="cheeks"]');
    if (cheek) tl.to(cheek, { attr: { fill: red ? '#EB6F63' : '#D59A79' }, duration: 0.4 }, at);
  } else {
    const cheek = svg?.querySelector('ellipse[cx="61"][cy="67"]');
    if (cheek)
      tl.to(
        cheek,
        { attr: { fill: red ? '#ec6f6f' : '#e9a9a9', rx: red ? 11 : 8, ry: red ? 6.5 : 5 }, duration: 0.4 },
        at,
      );
  }
}

function tidy(tl: gsap.core.Timeline, extra: Extra) {
  const foot = extra('foot');
  if (foot) tl.to(foot, { ...footDown, duration: 0.3 }, 0);
  const back = extra('back');
  if (back) {
    tl.set(back, { attr: { visibility: 'hidden' } }, 0);
    const front = svgOf(extra)?.querySelector('[data-p="milo"]');
    if (front) tl.set(front, { attr: { visibility: 'visible' } }, 0);
  }
}

// What a live act is: one of these, for one figure. `raised` is what it holds up before.
export type StageAct =
  | { kind: 'stand'; raised: Raised }
  | { kind: 'hello'; raised: Raised }
  | { kind: 'do'; gesture: GestureId; raised: Raised }
  | { kind: 'wait'; raised: Raised }
  | { kind: 'laugh'; raised: Raised }
  | { kind: 'caught'; gesture: GestureId; raised: Raised }
  | { kind: 'hide'; raised: Raised }
  | { kind: 'shrug'; raised: Raised };

// The pose a gesture ends in, from what was up before.
function ending<Pose extends object>(kit: Kit<Pose, never>, id: GestureId, raised: Raised): Pose {
  const { verb, part } = partOf(id);
  if (verb === 'touch')
    return {
      ...standing(
        kit,
        raised.filter(up => up === 'head'),
      ),
      ...kit.touch[part as TouchPart],
    };
  if (verb === 'raise') return standing(kit, liftUp(raised, part as LiftPart));
  if (verb === 'lower')
    return { ...standing(kit, liftDown(raised, part as LiftPart)), ...kit.down[part as LiftPart] };
  return standing(kit, []);
}

function stageAct<Pose extends object, Rig extends AnyRig & { s: Pose }>(
  kit: Kit<Pose, Rig>,
  who: Who,
  act: StageAct,
  moves: Record<
    'jump' | 'dance',
    { pose: Pose; play?: (tl: gsap.core.Timeline, rig: Rig, extra: Extra) => void }
  >,
  spin: (tl: gsap.core.Timeline, rig: Rig, extra: Extra, at: number) => void,
  faces: { hide: Pose; shrug: Pose; laugh: Pose; folded: Pose; point: Pose },
) {
  const stand = standing(kit, act.raised);
  // Every act but a touch of the foot puts the marks the acts move back: the mouse's foot,
  // Milo's front after a turn; and the cheeks to their colour.
  const calm = (tl: gsap.core.Timeline, extra: Extra) => {
    cheeks(tl, extra, who, false);
    tidy(tl, extra);
  };
  switch (act.kind) {
    case 'stand':
      return { pose: stand, play: (tl: gsap.core.Timeline, _rig: Rig, extra: Extra) => calm(tl, extra) };
    case 'hello':
      return {
        pose: { ...stand, ...kit.happy },
        play: (tl: gsap.core.Timeline, rig: Rig, extra: Extra) => {
          calm(tl, extra);
          tl.to(rig.s, { y: -10, duration: 0.18, ease: 'power2.out', yoyo: true, repeat: 3 }, start);
        },
      };
    case 'wait':
      return {
        pose: { ...kit.stand, ...faces.folded },
        play: (tl: gsap.core.Timeline, _rig: Rig, extra: Extra) => calm(tl, extra),
      };
    case 'laugh':
      return {
        pose: { ...kit.stand, ...faces.laugh },
        play: (tl: gsap.core.Timeline, rig: Rig, extra: Extra) => {
          calm(tl, extra);
          laughing(tl, rig.s as never, faces.point);
        },
      };
    case 'caught':
      // Frozen in the middle of it, eyes wide.
      return {
        pose: { ...ending(kit, act.gesture, act.raised), ...kit.surprised },
        play: (tl: gsap.core.Timeline, rig: Rig, extra: Extra) => {
          tl.to(rig.s, { y: -6, duration: 0.1, ease: 'power2.out', yoyo: true, repeat: 1 }, 0);
          cheeks(tl, extra, who, true, 0.3);
        },
      };
    case 'hide':
      return {
        pose: { ...kit.stand, ...faces.hide },
        play: (tl: gsap.core.Timeline, rig: Rig, extra: Extra) => {
          cheeks(tl, extra, who, true);
          // A wriggle of shame, then a peek, and back behind the paws.
          tl.to(rig.s, { rot: 3, duration: 0.14, ease: 'sine.inOut', yoyo: true, repeat: 3 }, start);
          const peek =
            who === 'milo'
              ? { armRY: 150, armRX: 222, eyes: EYES.open }
              : { armFY: 72, eyes: MOUSE_EYES.open };
          const back =
            who === 'milo'
              ? { armRY: miloHide.armRY, armRX: miloHide.armRX, eyes: EYES.closed }
              : { armFY: 44, eyes: MOUSE_EYES.shut };
          rig.to(tl, peek, { duration: 0.25, ease: 'power2.out' }, 0.7);
          rig.to(tl, back, { duration: 0.2, ease: 'power2.in' }, 1.25);
        },
      };
    case 'shrug':
      return {
        pose: { ...stand, ...faces.shrug },
        play: (tl: gsap.core.Timeline, rig: Rig) => {
          tl.to(rig.s, { y: -5, duration: 0.2, ease: 'power2.out', yoyo: true, repeat: 1 }, 0.2);
        },
      };
    case 'do': {
      const { verb, part } = partOf(act.gesture);
      if (verb === 'jump' || verb === 'dance') {
        const move = moves[verb];
        return {
          pose: move.pose,
          play: (tl: gsap.core.Timeline, rig: Rig, extra: Extra) => {
            calm(tl, extra);
            move.play?.(tl, rig, extra);
          },
        };
      }
      if (verb === 'turn')
        return {
          pose: { ...kit.stand, ...(who === 'milo' ? miloSpinning : mouseSpinning) } as Pose,
          play: (tl: gsap.core.Timeline, rig: Rig, extra: Extra) => {
            calm(tl, extra);
            spin(tl, rig, extra, start);
          },
        };
      const to = ending(kit, act.gesture, act.raised);
      if (verb === 'touch')
        return {
          pose: to,
          play: (tl: gsap.core.Timeline, rig: Rig, extra: Extra) => {
            calm(tl, extra);
            // A slower reach than the figure's own move, so that she sees the paw go.
            kit.reach(
              tl,
              rig,
              part as TouchPart,
              0,
              standing(
                kit,
                act.raised.filter(up => up === 'head'),
              ),
              extra,
            );
            kit.taps(tl, rig, part as TouchPart, 0.55);
          },
        };
      const was =
        verb === 'lower' &&
        !act.raised.includes(part as LiftPart) &&
        !(part === 'hand' && act.raised.includes('arms'));
      return {
        pose: to,
        play: (tl: gsap.core.Timeline, rig: Rig, extra: Extra) => {
          calm(tl, extra);
          rig.to(tl, to, { duration: 0.6, ease: verb === 'raise' ? 'back.out(1.6)' : 'power2.inOut' }, 0);
          // Lowering what was not up: pressed down harder, twice.
          if (was)
            tl.to(rig.s, { sy: 0.95, duration: 0.14, ease: 'power2.out', yoyo: true, repeat: 3 }, 0.55);
        },
      };
    }
  }
}

// The live acts are made once for each figure and what it is asked, so that asking the
// same again does not restart it.
const made = new Map<string, MiloAct | MouseAct>();
export function miloStageAct(act: StageAct): MiloAct {
  const key = `milo:${JSON.stringify(act)}`;
  if (!made.has(key))
    made.set(
      key,
      stageAct(miloKit, 'milo', act, miloMoves, miloSpin, {
        hide: miloHide,
        shrug: miloShrug,
        laugh: miloLaugh,
        folded: miloFolded,
        point: { armRX: 294 },
      }) as MiloAct,
    );
  return made.get(key) as MiloAct;
}
export function mouseStageAct(act: StageAct): MouseAct {
  const key = `mouse:${JSON.stringify(act)}`;
  if (!made.has(key))
    made.set(
      key,
      stageAct(mouseKit, 'mouse', act, mouseMoves, mouseSpin, {
        hide: mouseHide,
        shrug: mouseShrug,
        laugh: mouseLaugh,
        folded: mouseFolded,
        point: { armNX: -14 },
      }) as MouseAct,
    );
  return made.get(key) as MouseAct;
}
