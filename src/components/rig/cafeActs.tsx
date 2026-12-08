import gsap from 'gsap';
import type { Food } from '../../content/week1';
import { FoodArt } from '../Art';
import type { MiloAct } from './Figures';
import { EYES, MOUTH, type MiloPose } from './MiloRig';

// Milo the waiter on the café's game screens: how he watches a food come to him, takes
// it, thanks her, and serves. The shared acts (idle, wave, cheer…) are in acts.ts; see
// Figures.tsx for what an act is.
//
// Every move here is `overwrite: 'auto'`: it takes the numbers it moves from the figure's
// own move to the pose (0.35 s), which would otherwise write them again once this move
// has ended and make them jump back.

// A small hop of joy: he sinks first, leaves the ground, squashes as he lands and settles.
function hop(tl: gsap.core.Timeline, s: object, at: number, height = 10) {
  tl.to(s, { overwrite: 'auto', y: 3, sy: 0.96, sx: 1.03, duration: 0.1, ease: 'power2.out' }, at)
    .to(
      s,
      { overwrite: 'auto', y: -height, sy: 1.05, sx: 0.97, duration: 0.17, ease: 'power2.out' },
      at + 0.1,
    )
    .to(s, { overwrite: 'auto', y: 0, sy: 0.95, sx: 1.04, duration: 0.14, ease: 'power2.in' }, at + 0.27)
    .to(s, { overwrite: 'auto', sy: 1, sx: 1, duration: 0.5, ease: 'elastic.out(1.1, 0.4)' }, at + 0.41);
}

// Both paws held out in front of his tummy, pads up, to be given something.
const cupped: MiloPose = {
  armLX: 122,
  armLY: 252,
  armLB: 12,
  armRX: 198,
  armRY: 252,
  armRB: -12,
  palmL: 1,
  palmR: 1,
};
// The thing he was given, held against his tummy: his right paw in front of it, his
// left one behind it.
const cradle: MiloPose = {
  armLX: 114,
  armLY: 270,
  armLB: 16,
  armRX: 206,
  armRY: 272,
  armRB: -16,
  palmL: 0,
  palmR: 0,
};
// Both paws out at his sides, pads up, as he holds out what she asked for (or, in the
// game where he has something, where that thing is drawn: see `.cafe-possession`).
const armsOut: MiloPose = {
  armLX: 34,
  armLY: 214,
  armLB: -12,
  armRX: 286,
  armRY: 214,
  armRB: 12,
  palmL: 1,
  palmR: 1,
};

// What he was given, in his paws: drawn about his right paw so that it moves with him
// (`heldR` of MiloFigure), its middle in front of his tummy, below his chin.
export function HeldFood({ food }: { food: Food }) {
  const size = 140;
  const x = 160 - (cradle.armRX as number);
  const y = 268 - (cradle.armRY as number);
  return (
    <svg
      x={x - size / 2}
      y={y - size / 2}
      width={size}
      height={size}
      viewBox="0 0 180 180"
      overflow="visible"
    >
      <FoodArt food={food} />
    </svg>
  );
}

// Watching a food come towards him from the table below: his eyes go first, his head
// follows, and his paws come up a little, ready. `side` is where the food is, −1 (on our
// left) to 1.
function watching(side: number, base: MiloPose = {}): MiloAct {
  return {
    pose: {
      ...(base.armLX ? base : { armLX: 88, armLY: 246, armRX: 232, armRY: 246 }),
      lookX: side * 0.55,
      lookY: 0.5,
      headRot: side * 4,
      rot: side * 1.2,
      eyeOpen: 1.12,
      earL: -5,
      earR: 5,
    },
    play: (tl, rig) => {
      tl.to(
        rig.s,
        { overwrite: 'auto', lookX: side * 0.55, lookY: 0.5, duration: 0.14, ease: 'power2.out' },
        0,
      )
        .to(rig.s, { overwrite: 'auto', headRot: side * 4, duration: 0.4, ease: 'power2.out' }, 0.06)
        .to(rig.s, { overwrite: 'auto', rot: side * 1.2, duration: 0.5, ease: 'power2.out' }, 0.1);
      if (!base.armLX)
        tl.to(
          rig.s,
          {
            overwrite: 'auto',
            armLX: 88,
            armLY: 246,
            armRX: 232,
            armRY: 246,
            duration: 0.4,
            ease: 'power2.out',
          },
          0.08,
        );
    },
  };
}
const watch = new Map([-1, 0, 1].map(side => [side, watching(side)]));
const watchHolding = new Map([-1, 0, 1].map(side => [side, watching(side, armsOut)]));
// The act for a food being dragged at `side` of him (−1, 0 or 1), or held over him.
export function watchFood(side: number, holding = false) {
  return (holding ? watchHolding : watch).get(Math.sign(side))!;
}

// Not that one. The game never scolds: his head tilts, one slow shake, and a smile.
function gently(base: MiloPose = {}): MiloAct {
  return {
    pose: { ...base, headRot: -6, brows: 0.35, lookY: 0.15 },
    play: (tl, rig) => {
      tl.to(rig.s, { overwrite: 'auto', headRot: -6, duration: 0.4, ease: 'power2.out' }, 0.05)
        .to(rig.s, { overwrite: 'auto', headX: -5, duration: 0.2, ease: 'sine.inOut' }, 0.2)
        .to(rig.s, { overwrite: 'auto', headX: 5, duration: 0.34, ease: 'sine.inOut' })
        .to(rig.s, { overwrite: 'auto', headX: 0, duration: 0.26, ease: 'sine.inOut' });
    },
  };
}

export const cafeActs = {
  // A food is held over him: both paws out in front, pads up, his eyes on it. A small
  // pull back before he reaches, then his paws bob now and then, eager.
  reach: {
    pose: { ...cupped, lookX: 0, lookY: 0.6, headRot: 0, rot: 0, eyeOpen: 1.12, headY: 3 },
    play: (tl, rig) => {
      tl.to(rig.s, { overwrite: 'auto', lookY: 0.6, lookX: 0, duration: 0.12, ease: 'power2.out' }, 0)
        .to(
          rig.s,
          {
            overwrite: 'auto',
            armLX: 112,
            armRX: 208,
            armLY: 240,
            armRY: 240,
            duration: 0.12,
            ease: 'power2.in',
          },
          0,
        )
        .to(
          rig.s,
          {
            overwrite: 'auto',
            armLX: 122,
            armRX: 198,
            armLY: 256,
            armRY: 256,
            duration: 0.3,
            ease: 'power2.out',
          },
          0.12,
        )
        .to(rig.s, { overwrite: 'auto', armLY: 252, armRY: 252, duration: 0.3, ease: 'sine.inOut' }, 0.42)
        .to(
          rig.s,
          { overwrite: 'auto', headY: 3, rot: 0, headRot: 0, duration: 0.4, ease: 'power2.out' },
          0.05,
        );
      const eager = gsap.timeline({ repeat: -1, repeatDelay: 0.9 });
      eager.to(rig.s, {
        overwrite: 'auto',
        armLY: 246,
        armRY: 246,
        duration: 0.22,
        ease: 'sine.inOut',
        yoyo: true,
        repeat: 1,
      });
      tl.add(eager, 1.1);
    },
  },
  // He has been given it: he takes it to his tummy, his eyes smile, he hops, and then he
  // sways a little, content, now and then.
  thanks: {
    pose: { ...cradle, heldR: 1, holdR: 0, eyes: EYES.happy, lookY: 0.2, headRot: 0, rot: 0, headY: 0 },
    play: (tl, rig) => {
      // He catches it where she let it go, in front of him, and draws it in.
      // It comes to him as big as she held it, and settles to the size he holds it at.
      tl.to(rig.s, { overwrite: 'auto', heldR: 1, duration: 0.04 }, 0)
        .fromTo(rig.s, { sizeR: 1.8 }, { sizeR: 1, duration: 0.45, ease: 'power2.inOut' }, 0)
        .to(
          rig.s,
          {
            overwrite: 'auto',
            armLX: 116,
            armRX: 204,
            armLY: 222,
            armRY: 224,
            duration: 0.08,
            ease: 'power2.out',
          },
          0,
        )
        .to(
          rig.s,
          {
            overwrite: 'auto',
            armLX: 114,
            armRX: 206,
            armLY: 270,
            armRY: 272,
            duration: 0.42,
            ease: 'power2.inOut',
          },
          0.1,
        )
        .to(
          rig.s,
          { overwrite: 'auto', headRot: 0, lookY: 0.2, headY: 0, duration: 0.4, ease: 'power2.out' },
          0.05,
        );
      hop(tl, rig.s, 0.5, 9);
      const sway = gsap.timeline({ repeat: -1, repeatDelay: 1.4 });
      sway
        .to(rig.s, { overwrite: 'auto', rot: 2, duration: 0.45, ease: 'sine.inOut' })
        .to(rig.s, { overwrite: 'auto', headRot: 4, duration: 0.45, ease: 'sine.inOut' }, 0.06)
        .to(rig.s, { overwrite: 'auto', rot: -2, duration: 0.7, ease: 'sine.inOut' }, 0.45)
        .to(rig.s, { overwrite: 'auto', headRot: -4, duration: 0.7, ease: 'sine.inOut' }, 0.51)
        .to(rig.s, { overwrite: 'auto', rot: 0, duration: 0.45, ease: 'sine.inOut' }, 1.15)
        .to(rig.s, { overwrite: 'auto', headRot: 0, duration: 0.45, ease: 'sine.inOut' }, 1.21);
      tl.add(sway, 1.4);
    },
  },
  // Bravo, that's the one: he claps twice in front of his chest and hops.
  bravo: {
    pose: {
      armLX: 139,
      armLY: 258,
      armLB: 14,
      armRX: 181,
      armRY: 258,
      armRB: -14,
      eyes: EYES.happy,
      lookY: 0.25,
      headRot: 3,
    },
    play: (tl, rig) => {
      const s = rig.s;
      tl.to(
        s,
        {
          overwrite: 'auto',
          armLX: 108,
          armRX: 212,
          armLY: 250,
          armRY: 250,
          duration: 0.16,
          ease: 'power2.out',
        },
        0,
      )
        .to(
          s,
          {
            overwrite: 'auto',
            armLX: 139,
            armRX: 181,
            armLY: 258,
            armRY: 258,
            duration: 0.1,
            ease: 'power2.in',
          },
          0.16,
        )
        .to(
          s,
          {
            overwrite: 'auto',
            armLX: 114,
            armRX: 206,
            armLY: 252,
            armRY: 252,
            duration: 0.14,
            ease: 'power2.out',
          },
          0.26,
        )
        .to(
          s,
          {
            overwrite: 'auto',
            armLX: 139,
            armRX: 181,
            armLY: 258,
            armRY: 258,
            duration: 0.1,
            ease: 'power2.in',
          },
          0.4,
        )
        .to(s, { overwrite: 'auto', headRot: 3, lookY: 0.25, duration: 0.4, ease: 'power2.out' }, 0.08);
      hop(tl, s, 0.42, 9);
    },
  },
  // On the screens where it is shown in his paw, he stays holding what he has.
  holding: { pose: armsOut },
  // And, still holding it out, he is pleased: his eyes smile and his head bobs.
  pleasedHolding: {
    pose: { ...armsOut, eyes: EYES.happy, headRot: 3 },
    play: (tl, rig) => {
      tl.to(
        rig.s,
        { overwrite: 'auto', headY: -7, headRot: 5, earL: -8, earR: 8, duration: 0.16, ease: 'power2.out' },
        0.05,
      )
        .to(
          rig.s,
          {
            overwrite: 'auto',
            headY: 0,
            headRot: 3,
            earL: 0,
            earR: 0,
            duration: 0.6,
            ease: 'elastic.out(1, 0.4)',
          },
          0.21,
        )
        .to(rig.s, { overwrite: 'auto', headY: -4, duration: 0.14, ease: 'power2.out' }, 0.75)
        .to(rig.s, { overwrite: 'auto', headY: 0, duration: 0.5, ease: 'elastic.out(1, 0.4)' }, 0.89);
    },
  },
  again: gently(),
  againHolding: gently(armsOut),
  // « Voilà ! »: he draws his paws in, then opens them out to her, pads up, and looks
  // at the plate he has just served.
  voila: {
    pose: {
      armLX: 52,
      armLY: 238,
      armLB: -10,
      armRX: 268,
      armRY: 238,
      armRB: 10,
      palmL: 1,
      palmR: 1,
      eyes: EYES.happy,
      lookY: 0.35,
      headRot: 2,
    },
    play: (tl, rig) => {
      const s = rig.s;
      tl.to(
        s,
        {
          overwrite: 'auto',
          armLX: 112,
          armRX: 208,
          armLY: 256,
          armRY: 256,
          duration: 0.16,
          ease: 'power2.in',
        },
        0,
      )
        .to(
          s,
          {
            overwrite: 'auto',
            armLX: 52,
            armRX: 268,
            armLY: 238,
            armRY: 238,
            duration: 0.42,
            ease: 'back.out(1.6)',
          },
          0.16,
        )
        .to(s, { overwrite: 'auto', lookY: 0.35, duration: 0.2, ease: 'power2.out' }, 0.12)
        .to(s, { overwrite: 'auto', headRot: 2, headY: 2, duration: 0.45, ease: 'power2.out' }, 0.2)
        .to(s, { overwrite: 'auto', headY: 0, duration: 0.5, ease: 'power2.inOut' }, 0.8);
    },
  },
  // « Qu'est-ce que tu as ? »: one paw out to her plate, pads up, his head on one side.
  ask: {
    pose: { armRX: 274, armRY: 236, armRB: 10, palmR: 1, headRot: 6, lookX: 0.25, lookY: 0.3, brows: 0.25 },
    play: (tl, rig) => {
      const s = rig.s;
      tl.to(s, { overwrite: 'auto', armRX: 240, armRY: 262, duration: 0.12, ease: 'power2.in' }, 0)
        .to(s, { overwrite: 'auto', armRX: 274, armRY: 236, duration: 0.4, ease: 'power2.out' }, 0.12)
        .to(s, { overwrite: 'auto', lookX: 0.25, lookY: 0.3, duration: 0.14, ease: 'power2.out' }, 0.1)
        .to(s, { overwrite: 'auto', headRot: 6, duration: 0.5, ease: 'power2.out' }, 0.18);
      // Now and then his head tips the other way, as he waits for her answer.
      const wait = gsap.timeline({ repeat: -1, repeatDelay: 2.4 });
      wait
        .to(s, { overwrite: 'auto', headRot: 2, duration: 0.5, ease: 'sine.inOut' })
        .to(s, { overwrite: 'auto', headRot: 6, duration: 0.6, ease: 'sine.inOut' }, 0.9);
      tl.add(wait, 2.5);
    },
  },
  // The last snack of the visit: two hops, and he waves with his paw up high.
  finale: {
    pose: { armRX: 281, armRY: 178, armRB: 16, palmR: 1, eyes: EYES.happy, mouth: MOUTH.laugh },
    play: (tl, rig) => {
      const s = rig.s;
      hop(tl, s, 0.05, 16);
      hop(tl, s, 0.85, 12);
      const wave = gsap.timeline({ repeat: -1, repeatDelay: 2.4 });
      wave
        .to(s, { overwrite: 'auto', armRX: 299, armRY: 172, headRot: 4, duration: 0.18, ease: 'sine.inOut' })
        .to(s, {
          overwrite: 'auto',
          armRX: 268,
          armRY: 176,
          headRot: 1,
          duration: 0.2,
          ease: 'sine.inOut',
          repeat: 3,
          yoyo: true,
        })
        .to(s, { overwrite: 'auto', armRX: 281, armRY: 178, headRot: 0, duration: 0.25, ease: 'sine.inOut' });
      tl.add(wave, 0.35);
    },
  },
} satisfies Record<string, MiloAct>;

// Where a point of the screen at `x` is from Milo's box: −1 on our left of him, 1 on
// our right, 0 in front of him.
export function sideOf(x: number, box: Element | null) {
  const rect = box?.getBoundingClientRect();
  if (!rect) return 0;
  const middle = rect.left + rect.width / 2;
  return Math.abs(x - middle) < rect.width * 0.3 ? 0 : Math.sign(x - middle);
}
