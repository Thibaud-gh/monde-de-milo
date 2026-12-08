import gsap from 'gsap';
import type { MiloAct, MouseAct } from './Figures';
import { EYES, MOUTH, type MiloPose } from './MiloRig';
import { MOUSE_EYES, type MousePose } from './MouseRig';

// The garden's moves played by the puppets: jumping and dancing, for Milo and the mouse.
// See Figures.tsx for what an act is. Each pose is the moment that tells the move on a
// card that does not move: in the air for a jump, leaning with a foot up for a dance.
//
// The shadow on the grass, the lines under a jump and the notes of a dance are drawn in
// MoveFigure's 320 × 400 box, under and around the puppet, not in the puppet's own box.
// The functions below say where they are for a given pose; MoveFigure draws them so for
// a still card, and `follow` keeps them on the puppet while it moves.

export type Mover = 'milo' | 'mouse';
// What the marks follow: where the puppet is, and how much it is squashed.
type Body = { x?: number; y?: number; sx?: number; rot?: number };

// How big a unit of each puppet's box is in MoveFigure's box (see `Facing`).
export const unit: Record<Mover, number> = { milo: 1, mouse: 204 / 140 };
// Both stand on MoveFigure's ground, their feet at y = 378.
const feet = 378;
const shadowSize: Record<Mover, { rx: number; ry: number }> = {
  milo: { rx: 112, ry: 13 },
  mouse: { rx: 70, ry: 9 },
};

const clamp = (value: number, low = 0, high = 1) => Math.min(high, Math.max(low, value));
const round = (value: number) => Math.round(value * 100) / 100;

// The shadow stays on the grass: it shrinks and fades as the body goes up, follows it
// sideways, and widens a little when it squashes.
export function shadowAt(who: Mover, { x = 0, y = 0, sx = 1 }: Body) {
  const height = Math.max(0, -y) * unit[who];
  const near = 1 - 0.5 * clamp(height / 64);
  const { rx, ry } = shadowSize[who];
  return {
    cx: round(160 + x * unit[who]),
    rx: round(rx * near * (1 + (sx - 1) * 0.8)),
    ry: round(ry * (0.75 + 0.25 * near)),
    opacity: round(0.3 * (0.4 + 0.6 * near)),
  };
}

// Three short lines between the feet and the shadow while the body is well up: it is
// going up, or coming down from high.
export function liftAt(who: Mover, { y = 0 }: Body) {
  const height = Math.max(0, -y) * unit[who];
  const shown = clamp((height - 14) / 26);
  const top = feet - height + 12;
  const length = 8 + 20 * shown;
  const xs = who === 'milo' ? [116, 160, 204] : [134, 160, 186];
  return {
    d: xs.map(x => `M${x} ${round(top)}v${round(length)}`).join(''),
    opacity: round(shown),
  };
}

// The two notes of a dance, at their place in MoveFigure's box. They float slowly, tip
// with the sway and swell on each bounce.
const notePlaces: Record<Mover, [number, number, number][]> = {
  // Above his head, between his ears.
  milo: [
    [94, 14, 1.05],
    [200, 8, 0.9],
  ],
  mouse: [
    [26, 140, 1],
    [238, 134, 0.85],
  ],
};
export const noteCount = 2;
export function noteAt(who: Mover, index: number, { x = 0, y = 0 }: Body, time: number) {
  const [left, top, scale] = notePlaces[who][index];
  const side = index === 0 ? 1 : -1;
  const sway = x / (who === 'milo' ? 9 : 4);
  const float = Math.sin((time / 2.95) * Math.PI * 2 + index * Math.PI);
  const bounce = clamp(-y / 6);
  return {
    transform: `translate(${round(left + sway * 6)} ${round(top + float * 5)}) rotate(${round(sway * 12 * side)}) scale(${round(scale * (1 + bounce * 0.1))})`,
  };
}

// Keeps the marks of MoveFigure's box on the puppet, every frame, for as long as the act
// plays. The puppet's `extra` finds a mark drawn in its own box; MoveFigure's box is the
// svg around it.
function follow(
  tl: gsap.core.Timeline,
  who: Mover,
  s: Required<Body>,
  extra: (name: string) => SVGElement | null,
) {
  const box = extra('garden-box')?.closest('svg.garden-figure');
  if (!box) return;
  const shadow = box.querySelector('[data-mark="shadow"]');
  const lift = box.querySelector('[data-mark="lift"]');
  const notes = [...box.querySelectorAll('[data-mark="note"]')];
  const write = (element: Element | null, attributes: Record<string, string | number>) => {
    if (element)
      for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, String(value));
  };
  tl.to(
    {},
    {
      duration: 1,
      repeat: -1,
      onUpdate: () => {
        write(shadow, shadowAt(who, s));
        write(lift, liftAt(who, s));
        notes.forEach((note, i) => write(note, noteAt(who, i, s, tl.time())));
      },
    },
    0,
  );
}

// The figure takes 0.35 s to reach an act's pose; moves of the same numbers start after.
const start = 0.36;

// ---------- Jumping ----------

// A jump is a crouch, a push off the ground, a rise that slows, a fall that speeds up,
// a squash on landing and an elastic settle. What hangs on the body (ears, head, tail)
// arrives late: pressed down as the body shoots up, floating up at the top and as it
// falls, flopping at the landing.
type JumpParts<Pose> = {
  height: number;
  crouch: Pose;
  air: Pose;
  rest: Pose;
  // What hangs on the body: as it pushes off, floats, lands, and settles.
  push: Pose;
  float: Pose;
  land: Pose;
  settle: Pose;
  // What the eyes and mouth do: crouching, in the air, back on the ground.
  faceCrouch: Pose;
  faceAir: Pose;
  faceRest: Pose;
};

// From the top of the jump to standing: a fall, a squash and a settle. Lasts 1 s.
function landing<Pose extends object>(tl: gsap.core.Timeline, s: object, at: number, p: JumpParts<Pose>) {
  const fall = 0.3;
  tl.to(s, { y: 0, duration: fall, ease: 'power2.in' }, at)
    .to(s, { sy: 1.06, sx: 0.96, duration: 0.18, ease: 'power1.in' }, at + 0.12)
    .to(s, { ...p.float, duration: 0.24, ease: 'sine.inOut' }, at)
    // The arms come down as the feet reach for the ground.
    .to(s, { ...p.rest, duration: 0.42, ease: 'back.out(1.6)' }, at + fall - 0.06)
    // The landing: squashed flat at once, then back up with a bounce.
    .to(s, { sy: 0.84, sx: 1.1, duration: 0.08, ease: 'power2.out' }, at + fall)
    .to(s, { sy: 1, sx: 1, duration: 0.6, ease: 'elastic.out(1.1, 0.35)' }, at + fall + 0.08)
    .to(s, { ...p.land, duration: 0.08, ease: 'power2.out' }, at + fall + 0.02)
    .to(s, { ...p.settle, duration: 0.7, ease: 'elastic.out(1, 0.3)' }, at + fall + 0.1)
    .set(s, p.faceRest, at + fall + 0.35);
}

// From standing to standing: a crouch, a jump and a landing, then a breath. Lasts 1.36 s.
function jumpOnce<Pose extends object>(s: object, p: JumpParts<Pose>) {
  const once = gsap.timeline({ repeat: -1 });
  const crouch = 0.24;
  const rise = 0.34;
  once
    .set(s, p.faceCrouch, 0)
    .to(s, { ...p.crouch, duration: crouch, ease: 'power2.inOut' }, 0)
    // The arms lead: they swing up before the feet leave the ground.
    .to(s, { ...p.air, duration: 0.24, ease: 'power3.out' }, crouch - 0.06)
    .set(s, p.faceAir, crouch + 0.02)
    // Off the ground: stretched at first, round again at the top.
    .to(s, { y: -p.height, duration: rise, ease: 'power2.out' }, crouch)
    .to(s, { sy: 1.12, sx: 0.92, duration: 0.11, ease: 'power2.out' }, crouch)
    .to(s, { sy: 1.02, sx: 0.99, duration: 0.22, ease: 'sine.out' }, crouch + 0.11)
    .to(s, { ...p.push, duration: 0.12, ease: 'power2.out' }, crouch)
    .to(s, { ...p.float, duration: 0.3, ease: 'sine.inOut' }, crouch + 0.14);
  landing(once, s, crouch + rise, p);
  // Standing still a moment before the next one.
  once.set({}, {}, 1.36);
  return once;
}

function jumping<Pose extends object>(who: Mover, p: JumpParts<Pose>) {
  return (tl: gsap.core.Timeline, s: Required<Body>, extra: (name: string) => SVGElement | null) => {
    follow(tl, who, s, extra);
    // The pose is at the top of a jump: come down first, then jump again and again.
    landing(tl, s, start, p);
    tl.add(jumpOnce(s, p), start + 0.95);
  };
}

// Milo's arms thrown up and out, wide of his head so that no paw is on his face.
const miloArmsUp: MiloPose = {
  armLX: 34,
  armLY: 156,
  armLB: -16,
  armRX: 286,
  armRY: 156,
  armRB: 16,
  palmL: 1,
  palmR: 1,
};
const miloArmsDown: MiloPose = {
  armLX: 72,
  armLY: 254,
  armLB: 7,
  armRX: 248,
  armRY: 254,
  armRB: -7,
  palmL: 0,
  palmR: 0,
  footL: 0,
  footR: 0,
  footLY: 0,
  footRY: 0,
};
const miloJump: JumpParts<MiloPose> = {
  height: 50,
  // Squatting, the paws swung down and back beside him.
  crouch: {
    sy: 0.86,
    sx: 1.09,
    armLX: 78,
    armLY: 288,
    armLB: 10,
    armRX: 242,
    armRY: 288,
    armRB: -10,
    palmL: 0,
    palmR: 0,
  },
  // In the air his feet dangle, a little tucked up.
  air: { ...miloArmsUp, footLY: 8, footRY: 8, footL: 10, footR: -10 },
  rest: miloArmsDown,
  push: { headY: 9, earL: -14, earR: 14 },
  float: { headY: -6, earL: 10, earR: -10 },
  land: { headY: 10, earL: -16, earR: 16 },
  settle: { headY: 0, earL: 0, earR: 0 },
  faceCrouch: { eyes: EYES.open, mouth: MOUTH.smile },
  faceAir: { eyes: EYES.happy, mouth: MOUTH.laugh },
  faceRest: { eyes: EYES.open, mouth: MOUTH.smile },
};

// Her near arm goes out under her snout and up, the far one up behind her head.
const mouseArmsUp: MousePose = { armNX: -4, armNY: 50, armNB: -26, armFX: 122, armFY: 50, armFB: 13 };
const mouseArmsDown: MousePose = { armNX: 48, armNY: 116, armNB: -3, armFX: 98, armFY: 118, armFB: 3 };
const mouseJump: JumpParts<MousePose> = {
  // She jumps higher than Milo for her size, but stays close to her card when it frames
  // her close (MoveFigure `close`).
  height: 46,
  crouch: { sy: 0.82, sx: 1.1, armNX: 62, armNY: 126, armNB: 0, armFX: 108, armFY: 126, armFB: 0 },
  air: mouseArmsUp,
  rest: mouseArmsDown,
  // Her snout points up as she goes, her tail hangs behind; at the top her tail floats
  // up; landing, her head nods and her tail whips down, and both swing back.
  push: { headRot: 9, headY: 2, tail: 24, rot: -5 },
  float: { headRot: 3, headY: -2, tail: -26, rot: 2 },
  land: { headRot: -9, headY: 4, tail: 16, rot: -4 },
  settle: { headRot: 0, headY: 0, tail: 0, rot: 0 },
  faceCrouch: { eyes: MOUSE_EYES.open },
  faceAir: { eyes: MOUSE_EYES.happy },
  faceRest: { eyes: MOUSE_EYES.open },
};

// ---------- Dancing ----------

// A dance is a sway from one side to the other on a beat, four times, then « ta-da »:
// both arms up and a little hop, and back to the first side. On each sway the body leans
// over, the head tips the other way a moment later, the arms lead, the foot that was up
// taps down (the body dips with it) and the other one comes up.
const beat = 0.5;
type DanceParts<Pose> = {
  sides: [Pose, Pose];
  // What moves with the body (leaning), the head, the arms and the feet, as lists of
  // names, so that each starts at its own moment.
  body: string[];
  head: string[];
  arms: string[];
  feet: string[];
  tada: Pose;
  hop: number;
};

function pick<Pose extends object>(pose: Pose, names: string[]) {
  return Object.fromEntries(Object.entries(pose).filter(([name]) => names.includes(name))) as Pose;
}

function sway<Pose extends object>(
  phrase: gsap.core.Timeline,
  s: object,
  at: number,
  to: Pose,
  p: DanceParts<Pose>,
) {
  phrase
    .to(s, { ...pick(to, p.arms), duration: beat * 0.84, ease: 'power2.inOut' }, at - 0.04)
    .to(s, { ...pick(to, p.body), duration: beat, ease: 'sine.inOut' }, at)
    .to(s, { ...pick(to, p.head), duration: beat, ease: 'sine.inOut' }, at + 0.07)
    .to(s, { ...pick(to, p.feet), duration: beat, ease: 'sine.inOut' }, at)
    // Down on the beat, as the foot taps, and up again with the other foot.
    .to(s, { y: 0, sy: 0.93, sx: 1.04, duration: beat * 0.45, ease: 'power2.in' }, at)
    .to(s, { y: -4, sy: 1, sx: 1, duration: beat * 0.55, ease: 'power2.out' }, at + beat * 0.45);
}

function dancing<Pose extends object>(who: Mover, p: DanceParts<Pose>) {
  return (tl: gsap.core.Timeline, s: Required<Body>, extra: (name: string) => SVGElement | null) => {
    follow(tl, who, s, extra);
    const [first, second] = p.sides;
    const phrase = gsap.timeline({ repeat: -1 });
    [second, first, second, first].forEach((side, i) => sway(phrase, s, i * beat, side, p));
    // Ta-da: straight up, both arms in the air, a little hop, and a breath.
    const at = 4 * beat;
    phrase
      .to(s, { ...p.tada, duration: 0.24, ease: 'power2.out' }, at)
      .to(s, { y: -p.hop, sy: 1.04, sx: 0.97, duration: 0.17, ease: 'power2.out' }, at + 0.2)
      .to(s, { y: 0, sy: 0.92, sx: 1.05, duration: 0.15, ease: 'power2.in' }, at + 0.37)
      .to(s, { sy: 1, sx: 1, duration: 0.4, ease: 'elastic.out(1.1, 0.4)' }, at + 0.52);
    // Back to the first side, ready to start again.
    sway(phrase, s, at + 0.62, first, p);
    tl.add(phrase, start);
  };
}

// Milo: his hips go one way and he leans the other, his head tipped back over his hips;
// the paw on the side he leans to is up beside his head, wide of his face, the other on
// his hip, and the foot under it is up.
const miloLeft: MiloPose = {
  x: 8,
  y: -4,
  rot: -7,
  headRot: 11,
  armLX: 46,
  armLY: 148,
  armLB: -16,
  palmL: 1,
  armRX: 258,
  armRY: 262,
  armRB: -14,
  palmR: 0,
  footLY: 16,
  footL: 12,
  footRY: 0,
  footR: 0,
};
const miloRight: MiloPose = {
  x: -8,
  y: -4,
  rot: 7,
  headRot: -11,
  armLX: 62,
  armLY: 262,
  armLB: 14,
  palmL: 0,
  armRX: 274,
  armRY: 148,
  armRB: 16,
  palmR: 1,
  footLY: 0,
  footL: 0,
  footRY: 16,
  footR: -12,
};
const miloDance: DanceParts<MiloPose> = {
  sides: [miloLeft, miloRight],
  body: ['x', 'rot'],
  head: ['headRot'],
  arms: ['armLX', 'armLY', 'armLB', 'palmL', 'armRX', 'armRY', 'armRB', 'palmR'],
  feet: ['footLY', 'footL', 'footRY', 'footR'],
  tada: { ...miloArmsUp, x: 0, rot: 0, headRot: 0, footLY: 0, footL: 0, footRY: 0, footR: 0 },
  hop: 14,
};

// The mouse, seen from the side, sways forward and back. Her feet are lifted by her walk
// (`walk`, `step`): at a half step one foot is up, at the next half step the other, and
// her rig leans her forward by 4° while she walks, which `rot` makes up for. Her walk
// also swings her hands 7 units forward or back at each half step: her near hand ends
// 7 units further forward than `armNX` says when it is up.
// Forward, her near arm up in front of her (out under her snout), her head tipped back,
// her back foot up.
const mouseForward: MousePose = {
  walk: 1,
  step: 0.5,
  x: -4,
  rot: -3,
  headRot: 8,
  armNX: 1,
  armNY: 48,
  armNB: -32,
  armFX: 112,
  armFY: 120,
  armFB: 4,
};
// Back, her far arm up behind her head, her head tipped forward, her front foot up.
const mouseBack: MousePose = {
  walk: 1,
  step: 1.5,
  x: 4,
  rot: 11,
  headRot: -8,
  armNX: 34,
  armNY: 114,
  armNB: -6,
  armFX: 126,
  armFY: 44,
  armFB: 14,
};
const mouseDance: DanceParts<MousePose> = {
  sides: [mouseForward, mouseBack],
  body: ['x', 'rot'],
  head: ['headRot'],
  arms: ['armNX', 'armNY', 'armNB', 'armFX', 'armFY', 'armFB'],
  feet: ['step', 'walk'],
  tada: { ...mouseArmsUp, x: 0, rot: 0, headRot: 6, walk: 0 },
  hop: 10,
};

export const miloMoves = {
  jump: {
    pose: { ...miloJump.air, ...miloJump.float, y: -38, sy: 1.03, sx: 0.98, ...miloJump.faceAir },
    play: (tl, rig, extra) => jumping('milo', miloJump)(tl, rig.s, extra),
  },
  dance: {
    pose: { ...miloLeft, eyes: EYES.happy },
    play: (tl, rig, extra) => dancing('milo', miloDance)(tl, rig.s, extra),
  },
} satisfies Record<string, MiloAct>;

export const mouseMoves = {
  jump: {
    pose: { ...mouseJump.air, ...mouseJump.float, y: -32, sy: 1.03, sx: 0.98, ...mouseJump.faceAir },
    play: (tl, rig, extra) => jumping('mouse', mouseJump)(tl, rig.s, extra),
  },
  dance: {
    pose: { ...mouseForward, eyes: MOUSE_EYES.happy },
    play: (tl, rig, extra) => dancing('mouse', mouseDance)(tl, rig.s, extra),
  },
} satisfies Record<string, MouseAct>;
