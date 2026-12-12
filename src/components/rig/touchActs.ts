import gsap from 'gsap';
import {
  cardTouchParts,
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
import { MOUSE_EYES, MOUSE_MOUTH, mouseWhole, type MousePose, type MouseRig } from './MouseRig';

// Garden chapter 3's gestures, for Milo and the mouse: the nine parts touched (the cards
// of the listening game show the first four: head, nose, belly, foot), the arms,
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
// in front of his head (`frontR`, `frontL`), and he looks at what he touches.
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
  // His left arm a little out from his side, and his right paw across his chest, pads
  // on its upper arm: not folded (the « wait »), not a hug, since the left paw is out.
  arms: {
    armLX: 48,
    armLY: 288,
    armLB: 8,
    palmL: 0,
    armRX: 74,
    armRY: 240,
    armRB: -24,
    palmR: 1,
    // He looks at the arm he touches, his head turned to it.
    headRot: -9,
    headY: 4,
    lookX: -1,
    lookY: 0.9,
  },
  // His left paw held out beside his tummy, pads showing, clear of his body, and the tip
  // of his right paw across his tummy landing on its pads. He looks at it, his head
  // turned to it: someone waving looks at the one waved to.
  hand: {
    armLX: 46,
    armLY: 262,
    armLB: -6,
    palmL: 1,
    armRX: 64,
    armRY: 234,
    armRB: -26,
    palmR: 0,
    headRot: -9,
    headY: 4,
    lookX: -1,
    lookY: 0.9,
  },
  // The pads of a paw beside each eye, the toes at its corner; his eyes stay open, wide,
  // so that it is not hiding (`miloHide`, paws over the eyes).
  eyes: {
    armLX: 84,
    armLY: 122,
    armLB: -26,
    palmL: 1,
    frontL: 1,
    armRX: 237,
    armRY: 122,
    armRB: 26,
    palmR: 1,
    frontR: 1,
    eyeOpen: 1.35,
    brows: 0.8,
  },
  // The tip of his paw on his mouth, from below; his nose and eyes show.
  mouth: {
    armRX: 164,
    armRY: 196,
    armRB: -40,
    palmR: 1,
    frontR: 1,
    mouth: MOUTH.oh,
    mouthOpen: 0.45,
    lookY: 0.5,
  },
  // His tongue out, as in « Tire la langue ! », and the tip of his paw touching its tip
  // from below; he looks at it cross-eyed.
  tongue: {
    armRX: 165,
    armRY: 211,
    armRB: -36,
    palmR: 1,
    frontR: 1,
    mouth: MOUTH.tongue,
    tongue: 1,
    tongueRot: 0,
    cross: 1,
    eyeOpen: 1.15,
  },
};
// The parts on his head: when his head is up (`miloUp.head`), the paws go up with it, so
// that they still land on the part.
const onHead: readonly TouchPart[] = ['head', 'nose', 'eyes', 'mouth', 'tongue'];
// His touch of a part, from a pose (what he holds up).
function miloOn(part: TouchPart, base: MiloPose): MiloPose {
  const pose = { ...miloTouch[part] };
  const lift = onHead.includes(part) ? (base.headY ?? 0) : 0;
  if (lift && pose.armRY !== undefined) pose.armRY += lift;
  if (lift && pose.armLY !== undefined) pose.armLY += lift;
  return pose;
}
// The pose a part's arrow sits beside, in his box: [x, y].
const miloArrow: Record<LiftPart, [number, number]> = { arms: [300, 120], head: [296, 40], hand: [306, 150] };

// What the paw does once on the part: pats on the head and the tummy, a « boop » on the
// nose (which squashes), a tap on the foot, the arm and the held paw (which gives a
// little), a tap beside each eye with both paws at once (the eyes stay open), and on the
// mouth; the tongue wobbles at each touch. Returns how long it takes.
function miloTaps(tl: gsap.core.Timeline, rig: MiloRig, part: TouchPart, at: number, base: MiloPose) {
  const s = rig.s;
  const touched = miloOn(part, base);
  const x = touched.armRX ?? 0;
  const y = touched.armRY ?? 0;
  const away: Record<TouchPart, MiloPose> = {
    head: { armRY: y - 12 },
    nose: { armRX: x + 10, armRY: y + 6 },
    belly: { armRY: y - 16, armRX: x + 6 },
    foot: { armRY: y - 12 },
    arms: { armRY: y - 16, armRX: x + 4 },
    hand: { armRY: y - 14, armRX: x + 8 },
    eyes: { armLX: (touched.armLX ?? 0) - 9, armRX: x + 9 },
    mouth: { armRX: x + 8, armRY: y + 8 },
    tongue: { armRX: x + 8, armRY: y + 10 },
  };
  const back = Object.fromEntries(Object.keys(away[part]).map(key => [key, touched[key as keyof MiloPose]]));
  for (let i = 0; i < 2; i++) {
    const t = at + i * 0.3;
    tl.to(s, { ...away[part], duration: 0.14, ease: 'power2.out' }, t).to(
      s,
      { ...back, duration: 0.12, ease: 'power3.in' },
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
    if (part === 'hand')
      tl.to(s, { armLY: (touched.armLY ?? 0) + 5, duration: 0.06 }, t + 0.24).to(
        s,
        { armLY: touched.armLY, duration: 0.14 },
        t + 0.3,
      );
    if (part === 'tongue')
      tl.to(s, { tongue: 0.82, tongueRot: i ? -12 : 12, duration: 0.06 }, t + 0.24).to(
        s,
        { tongue: 1, tongueRot: 0, duration: 0.2, ease: 'back.out(3)' },
        t + 0.3,
      );
  }
  return 0.6;
}

// The paw goes to the part: a reach that eases in, the arm in front of the head from the
// moment the paw is past his shoulder. The tongue comes out first, as in « Tire la
// langue ! ».
function miloReach(tl: gsap.core.Timeline, rig: MiloRig, part: TouchPart, at: number, base: MiloPose) {
  const { frontR, frontL, mouth, mouthOpen, ...pose } = miloOn(part, base);
  const s = rig.s;
  rig.to(tl, { ...base, ...pose }, { duration: 0.5, ease: 'power2.inOut' }, at);
  tl.set(s, { frontR: frontR ?? 0, frontL: frontL ?? 0 }, at + 0.18);
  // A paw that is up (both arms raised) and goes across to his other side comes down
  // beside him first, instead of sweeping across his face.
  if ((pose.armRX ?? 0) < 160 && s.armRY < 170)
    tl.to(s, { armRX: 262, armRY: 250, duration: 0.22, ease: 'power2.in' }, at).to(
      s,
      { armRX: pose.armRX, armRY: pose.armRY, duration: 0.3, ease: 'power2.out' },
      at + 0.22,
    );
  // The mouth changes once the paw is on it, not before.
  if (mouth !== undefined && part === 'mouth')
    tl.set(s, { mouth: base.mouth ?? MOUTH.smile }, at).set(
      s,
      { mouth, mouthOpen: mouthOpen ?? 1 },
      at + 0.45,
    );
  else if (mouth !== undefined) tl.set(s, { mouth, mouthOpen: mouthOpen ?? 1 }, at);
  if (part === 'tongue')
    tl.set(s, { tongue: 0.05 }, at).to(s, { tongue: 1, duration: 0.35, ease: 'back.out(2)' }, at);
  return 0.5;
}
function miloLetGo(tl: gsap.core.Timeline, rig: MiloRig, to: MiloPose, at: number) {
  const pose = { ...to };
  delete pose.frontR;
  delete pose.frontL;
  rig.to(tl, pose, { duration: 0.45, ease: 'power2.inOut' }, at);
  tl.set(rig.s, { frontR: 0, frontL: 0 }, at + 0.26);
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
  // Her near arm held out in front of her, low, and her far hand across her chest on it.
  // She looks at it, her snout down to it.
  arms: { armNX: 8, armNY: 118, armNB: 4, armFX: 34, armFY: 102, armFB: 8, headRot: -14, headY: 1 },
  // Her near hand held up in front of her, and her far hand across her chest, on it; she
  // looks at it.
  hand: { armNX: 12, armNY: 86, armNB: -10, armFX: 19, armFY: 93, armFB: 12, headRot: -12, headY: 1 },
  // A hand just under her eye and the other behind it; the eye stays open, wide.
  eyes: {
    armNX: 43,
    armNY: 64,
    armNB: -12,
    armFX: 63,
    armFY: 50,
    armFB: 22,
    headRot: 0,
    headY: 0,
    eyeOpen: 1.4,
  },
  // Her near hand on the corner of her mouth, under her snout, where her smile is drawn.
  mouth: { armNX: 33, armNY: 76, armNB: -16, headRot: 0, headY: 0, mouth: MOUSE_MOUTH.smile },
  // Her tongue out, forward, and her near hand touching its tip.
  tongue: {
    armNX: 25,
    armNY: 99,
    armNB: -6,
    headRot: 0,
    headY: 0,
    mouth: MOUSE_MOUTH.tongue,
    tongue: 1,
    tongueRot: 24,
  },
};
// Her near foot (drawn again by TouchMouse, as `foot`), its toes up to meet her hand.
const footUp = { x: -3, y: -3, rotation: 16, svgOrigin: '72 143' };
const footDown = { x: 0, y: 0, rotation: 0, svgOrigin: '72 143' };
const mouseArrow: Record<LiftPart, [number, number]> = { arms: [146, 40], head: [20, 6], hand: [146, 40] };

function mouseTaps(tl: gsap.core.Timeline, rig: MouseRig, part: TouchPart, at: number) {
  const s = rig.s;
  const touched = mouseTouch[part];
  const n = { x: touched.armNX ?? 0, y: touched.armNY ?? 0 };
  const f = { x: touched.armFX ?? 0, y: touched.armFY ?? 0 };
  // The head, the arm and the hand are patted with her far hand, the rest with her near
  // one; both hands tap beside her eye.
  const away: Record<TouchPart, MousePose> = {
    head: { armFY: f.y - 7 },
    nose: { armNX: n.x + 6, armNY: n.y + 3 },
    belly: { armNY: n.y - 8, armNX: n.x - 4 },
    foot: { armNY: n.y - 7 },
    arms: { armFY: f.y - 8 },
    hand: { armFY: f.y - 8, armFX: f.x + 3 },
    eyes: { armNX: n.x - 4, armNY: n.y + 3, armFX: f.x + 4, armFY: f.y - 3 },
    mouth: { armNX: n.x + 3, armNY: n.y + 5 },
    tongue: { armNX: n.x + 2, armNY: n.y + 6 },
  };
  const back = Object.fromEntries(Object.keys(away[part]).map(key => [key, touched[key as keyof MousePose]]));
  for (let i = 0; i < 2; i++) {
    const t = at + i * 0.3;
    tl.to(s, { ...away[part], duration: 0.14, ease: 'power2.out' }, t).to(
      s,
      { ...back, duration: 0.12, ease: 'power3.in' },
      t + 0.14,
    );
    if (part === 'nose')
      tl.to(s, { eyeOpen: 0.3, duration: 0.06 }, t + 0.24).to(s, { eyeOpen: 1, duration: 0.12 }, t + 0.3);
    if (part === 'hand')
      tl.to(s, { armNY: n.y + 3, duration: 0.06 }, t + 0.24).to(s, { armNY: n.y, duration: 0.14 }, t + 0.3);
    if (part === 'tongue')
      tl.to(s, { tongue: 0.8, tongueRot: 24 + (i ? -10 : 10), duration: 0.06 }, t + 0.24).to(
        s,
        { tongue: 1, tongueRot: 24, duration: 0.2, ease: 'back.out(3)' },
        t + 0.3,
      );
  }
  return 0.6;
}

// ---------- The face ----------
// Opening and closing the eyes and the mouth, and sticking the tongue out: a change of
// face, from `from` to `to`, made by `move` (on the rig's numbers, from `at`). Eyes that
// open open wide, under raised brows; a mouth that opens opens wide (« Aaah ! »); a mouth
// that closes is pressed shut, a flat line; the tongue comes out and wags.
type FaceGesture = 'open-eyes' | 'close-eyes' | 'open-mouth' | 'close-mouth' | 'pull-tongue';
type FaceChange<Pose> = {
  from: Pose;
  to: Pose;
  move: (tl: gsap.core.Timeline, s: Pose, at: number) => void;
};
const isFace = (id: GestureId): id is FaceGesture =>
  ['open-eyes', 'close-eyes', 'open-mouth', 'close-mouth', 'pull-tongue'].includes(id);

function wag(tl: gsap.core.Timeline, s: object, at: number) {
  tl.to(s, { tongueRot: 14, duration: 0.16, ease: 'sine.inOut' }, at)
    .to(s, { tongueRot: -14, duration: 0.3, ease: 'sine.inOut' }, at + 0.16)
    .to(s, { tongueRot: 10, duration: 0.26, ease: 'sine.inOut' }, at + 0.46)
    .to(s, { tongueRot: 0, duration: 0.18, ease: 'sine.inOut' }, at + 0.72);
}
const miloFace: Record<FaceGesture, FaceChange<MiloPose>> = {
  'open-eyes': {
    from: { eyes: EYES.closed, brows: 0 },
    to: { eyes: EYES.open, eyeOpen: 1.6, brows: 1 },
    move: (tl, s, at) => {
      tl.set(s, { eyes: EYES.open, eyeOpen: 0.08 }, at).to(
        s,
        { eyeOpen: 1.6, brows: 1, duration: 0.35, ease: 'back.out(2.2)' },
        at,
      );
    },
  },
  'close-eyes': {
    from: { eyes: EYES.open, eyeOpen: 1, brows: 0 },
    to: { eyes: EYES.closed, brows: 0 },
    move: (tl, s, at) => {
      tl.to(s, { eyeOpen: 0.08, duration: 0.3, ease: 'power2.in' }, at).set(
        s,
        { eyes: EYES.closed, eyeOpen: 1 },
        at + 0.3,
      );
    },
  },
  'open-mouth': {
    from: { mouth: MOUTH.shut },
    to: { mouth: MOUTH.oh, mouthOpen: 2.4, eyeOpen: 1.1 },
    move: (tl, s, at) => {
      tl.set(s, { mouth: MOUTH.oh, mouthOpen: 0.1 }, at).to(
        s,
        { mouthOpen: 2.4, eyeOpen: 1.1, duration: 0.45, ease: 'back.out(1.6)' },
        at,
      );
    },
  },
  'close-mouth': {
    from: { mouth: MOUTH.oh, mouthOpen: 2.4 },
    to: { mouth: MOUTH.shut },
    move: (tl, s, at) => {
      tl.to(s, { mouthOpen: 0.1, duration: 0.3, ease: 'power2.in' }, at).set(
        s,
        { mouth: MOUTH.shut },
        at + 0.3,
      );
    },
  },
  'pull-tongue': {
    from: { mouth: MOUTH.smile },
    to: { mouth: MOUTH.tongue, tongue: 1, tongueRot: 0 },
    move: (tl, s, at) => {
      tl.set(s, { mouth: MOUTH.tongue, tongue: 0.05 }, at).to(
        s,
        { tongue: 1, duration: 0.35, ease: 'back.out(2)' },
        at,
      );
      wag(tl, s, at + 0.4);
    },
  },
};
const mouseFace: Record<FaceGesture, FaceChange<MousePose>> = {
  'open-eyes': {
    from: { eyes: MOUSE_EYES.shut },
    to: { eyes: MOUSE_EYES.open, eyeOpen: 1.7, headRot: 4 },
    move: (tl, s, at) => {
      tl.set(s, { eyes: MOUSE_EYES.open, eyeOpen: 0.1 }, at).to(
        s,
        { eyeOpen: 1.7, headRot: 4, duration: 0.35, ease: 'back.out(2.2)' },
        at,
      );
    },
  },
  'close-eyes': {
    from: { eyes: MOUSE_EYES.open, eyeOpen: 1 },
    to: { eyes: MOUSE_EYES.shut },
    move: (tl, s, at) => {
      tl.to(s, { eyeOpen: 0.1, duration: 0.3, ease: 'power2.in' }, at).set(
        s,
        { eyes: MOUSE_EYES.shut, eyeOpen: 1 },
        at + 0.3,
      );
    },
  },
  'open-mouth': {
    from: { mouth: MOUSE_MOUTH.shut },
    to: { mouth: MOUSE_MOUTH.open, mouthOpen: 1.6, headRot: 5 },
    move: (tl, s, at) => {
      tl.set(s, { mouth: MOUSE_MOUTH.open, mouthOpen: 0.1 }, at).to(
        s,
        { mouthOpen: 1.6, headRot: 5, duration: 0.45, ease: 'back.out(1.6)' },
        at,
      );
    },
  },
  'close-mouth': {
    from: { mouth: MOUSE_MOUTH.open, mouthOpen: 1.6 },
    to: { mouth: MOUSE_MOUTH.shut },
    move: (tl, s, at) => {
      tl.to(s, { mouthOpen: 0.1, duration: 0.3, ease: 'power2.in' }, at).set(
        s,
        { mouth: MOUSE_MOUTH.shut },
        at + 0.3,
      );
    },
  },
  'pull-tongue': {
    from: { mouth: MOUSE_MOUTH.smile },
    to: { mouth: MOUSE_MOUTH.tongue, tongue: 1, tongueRot: 0 },
    move: (tl, s, at) => {
      tl.set(s, { mouth: MOUSE_MOUTH.tongue, tongue: 0.05 }, at).to(
        s,
        { tongue: 1, duration: 0.35, ease: 'back.out(2)' },
        at,
      );
      wag(tl, s, at + 0.4);
    },
  },
};

// ---------- Walking, running, sleeping ----------
// On the spot, side by side as they stand: Milo, seen from the front, lifts one foot and
// then the other, his arms swinging; running, faster, his knees higher, his paws pumping
// at his chest and his whole body bouncing. The mouse, seen from the side, walks with her
// own steps (her feet go back under her as she would move on) and runs leaning forward.
// Asleep, both stand with their paws together under a cheek, head on one side, eyes shut,
// and a « Zzz » rises (`zzz`, drawn by TouchArt.tsx).

function miloStep(tl: gsap.core.Timeline, s: MiloPose, beat: number, high: number, run: boolean) {
  const arm = run ? 20 : 30;
  const lean = run ? 2 : 4;
  const sides = [
    { footLY: high, footL: -10, footRY: 0, footR: 0, rot: -lean, armDL: -arm, armDR: arm },
    { footLY: 0, footL: 0, footRY: high, footR: 10, rot: lean, armDL: arm, armDR: -arm },
  ];
  const base = run ? { l: 222, r: 222 } : { l: 254, r: 254 };
  sides.forEach(({ armDL, armDR, ...feet }, i) => {
    const at = i * beat;
    tl.to(
      s,
      {
        ...feet,
        armLY: base.l + armDL,
        armRY: base.r + armDR,
        y: run ? -16 : -4,
        duration: beat * 0.5,
        ease: 'sine.out',
      },
      at,
    ).to(s, { footLY: 0, footRY: 0, y: 0, duration: beat * 0.5, ease: 'sine.in' }, at + beat * 0.5);
  });
}
const miloWalking: MiloPose = { ...miloStand, armLX: 76, armRX: 244, eyes: EYES.open, mouth: MOUTH.smile };
// Paws in loose fists at his chest, mouth open to puff.
const miloRunning: MiloPose = {
  ...miloStand,
  armLX: 116,
  armLY: 222,
  armLB: -26,
  armRX: 204,
  armRY: 222,
  armRB: 26,
  mouth: MOUTH.oh,
  mouthOpen: 0.4,
  brows: 0.7,
};
// His paws together under his left cheek (the arms behind his head, the paws in front),
// his head laid on them.
const miloSleeping: MiloPose = {
  ...miloStand,
  armLX: 80,
  armLY: 172,
  armLB: -12,
  palmL: 0,
  armRX: 102,
  armRY: 184,
  armRB: 26,
  palmR: 0,
  headRot: -16,
  headX: -8,
  headY: 6,
  eyes: EYES.closed,
  mouth: MOUTH.smile,
};
const mouseWalking: MousePose = { ...mouseStand, walk: 1 };
const mouseRunning: MousePose = {
  ...mouseStand,
  walk: 1,
  rot: -9,
  armNX: 30,
  armNY: 96,
  armNB: -20,
  armFX: 116,
  armFY: 96,
  armFB: 18,
};
const mouseSleeping: MousePose = {
  ...mouseStand,
  armNX: 36,
  armNY: 84,
  armNB: -20,
  armFX: 46,
  armFY: 80,
  armFB: -16,
  headRot: -16,
  headY: 3,
  eyes: MOUSE_EYES.shut,
  tail: 10,
};
// The « Zzz »: three letters rising from the head in turn, growing and fading.
function snoring(tl: gsap.core.Timeline, extra: Extra) {
  const zzz = extra('zzz');
  if (!zzz) return;
  const letters = [...zzz.children];
  tl.set(zzz, { opacity: 1 }, 0);
  const loop = gsap.timeline({ repeat: -1 });
  letters.forEach((letter, i) => {
    loop.fromTo(
      letter,
      { opacity: 0, x: 0, y: 0, scale: 0.5, svgOrigin: '0 0' },
      { opacity: 1, x: 10 + i * 4, y: -22, scale: 1, duration: 0.7, ease: 'sine.out' },
      i * 0.55,
    );
    loop.to(letter, { opacity: 0, y: -36, duration: 0.5, ease: 'sine.in' }, i * 0.55 + 0.7);
  });
  loop.set({}, {}, 2.3);
  tl.add(loop, start);
}
// What a move does once its pose is reached; it goes on until the next act.
type Moving = 'walk' | 'run' | 'sleep';
function miloMoving(move: Moving) {
  return {
    pose: move === 'walk' ? miloWalking : move === 'run' ? miloRunning : miloSleeping,
    play: (tl: gsap.core.Timeline, rig: MiloRig, extra: Extra) => {
      if (move === 'sleep') {
        snoring(tl, extra);
        tl.to(
          rig.s,
          { sy: 1.025, sx: 0.99, duration: 1.1, ease: 'sine.inOut', yoyo: true, repeat: -1 },
          start,
        );
        return;
      }
      const beat = move === 'walk' ? 0.42 : 0.22;
      const loop = gsap.timeline({ repeat: -1 });
      miloStep(loop, rig.s, beat, move === 'walk' ? 24 : 36, move === 'run');
      loop.set({}, {}, beat * 2);
      tl.add(loop, start);
    },
  };
}
function mouseMoving(move: Moving) {
  return {
    pose: move === 'walk' ? mouseWalking : move === 'run' ? mouseRunning : mouseSleeping,
    play: (tl: gsap.core.Timeline, rig: MouseRig, extra: Extra) => {
      if (move === 'sleep') {
        snoring(tl, extra);
        tl.to(rig.s, { sy: 1.03, duration: 1.1, ease: 'sine.inOut', yoyo: true, repeat: -1 }, start);
        return;
      }
      const two = move === 'walk' ? 0.9 : 0.46;
      tl.fromTo(rig.s, { step: 0 }, { step: 2, duration: two, ease: 'none', repeat: -1 }, start);
      // A bob at each step, higher running.
      tl.to(
        rig.s,
        { y: move === 'run' ? -8 : -3, duration: two / 4, ease: 'sine.out', yoyo: true, repeat: -1 },
        start,
      );
    },
  };
}

// ---------- Both ----------

type Kit<Pose extends object, Rig> = {
  stand: Pose;
  up: Record<Up, Pose>;
  down: Record<LiftPart, Pose>;
  touch: Record<TouchPart, Pose>;
  // A touch of a part from a pose, which may hold the head up.
  on: (part: TouchPart, base: Pose) => Pose;
  arrow: Record<LiftPart, [number, number]>;
  arrowSize: number;
  // The faces of the reactions.
  happy: Pose;
  surprised: Pose;
  reach: (tl: gsap.core.Timeline, rig: Rig, part: TouchPart, at: number, base: Pose, extra: Extra) => number;
  letGo: (tl: gsap.core.Timeline, rig: Rig, to: Pose, at: number, extra: Extra) => number;
  taps: (tl: gsap.core.Timeline, rig: Rig, part: TouchPart, at: number, base: Pose) => number;
  face: Record<FaceGesture, FaceChange<Pose>>;
  moving: (move: Moving) => { pose: Pose; play: (tl: gsap.core.Timeline, rig: Rig, extra: Extra) => void };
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
  on: miloOn,
  arrow: miloArrow,
  arrowSize: 1,
  happy: { eyes: EYES.happy, mouth: MOUTH.smile },
  surprised: { eyes: EYES.open, eyeOpen: 1.4, mouth: MOUTH.oh, mouthOpen: 1, brows: 0.8 },
  reach: miloReach,
  letGo: miloLetGo,
  taps: miloTaps,
  face: miloFace,
  moving: miloMoving,
};
const mouseKit: Kit<MousePose, MouseRig> = {
  stand: mouseStand,
  up: mouseUp,
  down: mouseDown,
  touch: mouseTouch,
  // Her touches of the face set her head level themselves.
  on: part => mouseTouch[part],
  arrow: mouseArrow,
  arrowSize: 0.55,
  happy: { eyes: MOUSE_EYES.happy },
  surprised: { eyes: MOUSE_EYES.open, eyeOpen: 1.35 },
  reach: (tl, rig, part, at, base, extra) => {
    rig.to(tl, { ...base, ...mouseTouch[part] }, { duration: 0.5, ease: 'power2.inOut' }, at);
    // Her near foot comes up a little to meet her hand.
    const foot = extra('foot');
    if (part === 'foot' && foot) tl.to(foot, { ...footUp, duration: 0.5, ease: 'power2.inOut' }, at);
    // Her tongue comes out first, as in « Tire la langue ! ».
    if (part === 'tongue')
      tl.set(rig.s, { tongue: 0.05, tongueRot: 0 }, at).to(
        rig.s,
        { tongue: 1, tongueRot: 24, duration: 0.35, ease: 'back.out(2)' },
        at,
      );
    return 0.5;
  },
  letGo: (tl, rig, to, at, extra) => {
    rig.to(tl, to, { duration: 0.45, ease: 'power2.inOut' }, at);
    const foot = extra('foot');
    if (foot) tl.to(foot, { ...footDown, duration: 0.45, ease: 'power2.inOut' }, at);
    return 0.45;
  },
  taps: mouseTaps,
  face: mouseFace,
  moving: mouseMoving,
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
      kit.taps(loop, rig, part, 0.1, kit.stand);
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

// A change of face: its end, held; then out, and back in as it was, and the change again.
function cardFace<Pose extends object, Rig extends AnyRig>(kit: Kit<Pose, Rig>, id: FaceGesture) {
  const change = kit.face[id];
  const from = { ...kit.stand, ...change.from };
  return {
    pose: { ...kit.stand, ...change.to },
    play: (tl: gsap.core.Timeline, rig: Rig, extra: Extra) => {
      const svg = svgOf(extra);
      const loop = gsap.timeline({ repeat: -1 });
      if (svg) loop.to(svg, { opacity: 0, duration: 0.22, ease: 'power1.in' }, 1.9);
      loop.set(rig.s, from, 2.12);
      if (svg) loop.to(svg, { opacity: 1, duration: 0.22, ease: 'power1.out' }, 2.14);
      change.move(loop, rig.s as Pose, 2.8);
      loop.set({}, {}, 4);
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
  for (const part of cardTouchParts) acts[`touch-${part}`] = cardTouch(kit, part);
  for (const part of ['arms', 'head', 'hand'] as const) {
    acts[`raise-${part}`] = cardLift(kit, part, true);
    acts[`lower-${part}`] = cardLift(kit, part, false);
  }
  for (const id of ['open-eyes', 'close-eyes', 'open-mouth', 'close-mouth', 'pull-tongue'] as const)
    acts[id] = cardFace(kit, id);
  for (const move of ['walk', 'run', 'sleep'] as const) acts[move] = kit.moving(move);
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
  const zzz = extra('zzz');
  if (zzz) tl.set(zzz, { opacity: 0 }, 0);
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
  if (verb === 'touch') {
    const base = standing(
      kit,
      raised.filter(up => up === 'head'),
    );
    return { ...base, ...kit.on(part as TouchPart, base) };
  }
  if (verb === 'raise') return standing(kit, liftUp(raised, part as LiftPart));
  if (verb === 'lower')
    return { ...standing(kit, liftDown(raised, part as LiftPart)), ...kit.down[part as LiftPart] };
  if (isFace(id)) return { ...standing(kit, raised), ...kit.face[id].to };
  if (verb === 'sleep') return kit.moving('sleep').pose;
  return standing(kit, []);
}
// Caught with a face pulled: the face stays, the rest is surprise. Caught touching the
// mouth or the tongue, the mouth stays as it is (the tongue out).
function surprisedAt<Pose extends object>(kit: Kit<Pose, never>, id: GestureId): Pose {
  const surprised = { ...kit.surprised } as Record<string, unknown>;
  const { verb, part } = partOf(id);
  const kept = isFace(id)
    ? Object.keys(kit.face[id].to)
    : verb === 'touch' && 'mouth' in kit.touch[part as TouchPart]
      ? ['mouth', 'mouthOpen']
      : [];
  for (const key of kept) delete surprised[key];
  return surprised as Pose;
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
    case 'caught': {
      // Frozen in the middle of it, eyes wide.
      const pose = { ...ending(kit, act.gesture, act.raised), ...surprisedAt(kit, act.gesture) };
      const { mouth, mouthOpen } = pose as { mouth?: number; mouthOpen?: number };
      return {
        pose,
        play: (tl: gsap.core.Timeline, rig: Rig, extra: Extra) => {
          tidy(tl, extra);
          // Touching the mouth, it changes once the paw is on it.
          if (act.gesture === 'touch-mouth')
            tl.set(rig.s, { mouth: (kit.stand as { mouth?: number }).mouth }, 0).set(
              rig.s,
              { mouth, mouthOpen },
              0.3,
            );
          tl.to(rig.s, { y: -6, duration: 0.1, ease: 'power2.out', yoyo: true, repeat: 1 }, 0);
          cheeks(tl, extra, who, true, 0.3);
        },
      };
    }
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
      if (verb === 'walk' || verb === 'run' || verb === 'sleep') {
        const move = kit.moving(verb);
        return {
          pose: move.pose,
          play: (tl: gsap.core.Timeline, rig: Rig, extra: Extra) => {
            calm(tl, extra);
            move.play(tl, rig, extra);
          },
        };
      }
      if (isFace(act.gesture)) {
        const change = kit.face[act.gesture];
        return {
          pose: { ...stand, ...change.to },
          play: (tl: gsap.core.Timeline, rig: Rig, extra: Extra) => {
            calm(tl, extra);
            // As it was, then the change, once the rest of the pose is reached.
            tl.set(rig.s, change.from, 0);
            change.move(tl, rig.s, start);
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
            const base = standing(
              kit,
              act.raised.filter(up => up === 'head'),
            );
            kit.reach(tl, rig, part as TouchPart, 0, base, extra);
            kit.taps(tl, rig, part as TouchPart, 0.55, base);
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
