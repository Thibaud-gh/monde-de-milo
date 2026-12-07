import gsap from 'gsap';
import type { MiloAct, MouseAct } from './Figures';
import { EYES, MOUTH, type MiloPose } from './MiloRig';
import { MOUSE_EYES, type MousePose } from './MouseRig';

// The acts every game shares: how Milo and the mouse stand, greet, cheer and refuse.
// What belongs to one game (a need, a move of the garden) is written beside that game's
// pictures, on the same pattern; see Figures.tsx for what an act is.

// A small hop of joy: off the ground, down with a squash, and back.
function hop(tl: gsap.core.Timeline, s: object, at: number, height = 12) {
  tl.to(s, { y: -height, sy: 1.05, sx: 0.97, duration: 0.16, ease: 'power2.out' }, at)
    .to(s, { y: 0, sy: 0.95, sx: 1.04, duration: 0.14, ease: 'power2.in' }, at + 0.16)
    .to(s, { sy: 1, sx: 1, duration: 0.45, ease: 'elastic.out(1.1, 0.4)' }, at + 0.3);
}

// ---------- Milo ----------

const pawUp: MiloPose = { armRX: 281, armRY: 178, armRB: 16, palmR: 1 };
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
// He waves three times, rests his paw in the air, and waves again a little later.
function waving(tl: gsap.core.Timeline, s: object, at: number) {
  const wave = gsap.timeline({ repeat: -1, repeatDelay: 2.6 });
  wave
    .to(s, { armRX: 299, armRY: 172, headRot: 4, duration: 0.18, ease: 'sine.inOut' })
    .to(s, { armRX: 268, armRY: 176, headRot: 1, duration: 0.2, ease: 'sine.inOut', repeat: 3, yoyo: true })
    .to(s, { armRX: 281, armRY: 178, headRot: 0, duration: 0.25, ease: 'sine.inOut' });
  tl.add(wave, at);
}
export const miloActs = {
  // Standing, looking at us.
  idle: { pose: {} },
  // Pleased: his eyes smile and he bobs once.
  happy: {
    pose: { eyes: EYES.happy },
    play: (tl, rig) => hop(tl, rig.s, 0.05, 9),
  },
  // Hello, or goodbye.
  wave: {
    pose: pawUp,
    play: (tl, rig) => waving(tl, rig.s, 0.4),
  },
  // Bravo: a hop, smiling eyes, and a wave.
  cheer: {
    pose: { ...pawUp, eyes: EYES.happy, mouth: MOUTH.laugh },
    play: (tl, rig) => {
      hop(tl, rig.s, 0.05, 16);
      waving(tl, rig.s, 0.35);
    },
  },
  // Behind his counter, both paws held out for what he is given.
  serve: { pose: armsOut },
  // He has been given it.
  served: {
    pose: { ...armsOut, eyes: EYES.happy },
    play: (tl, rig) => hop(tl, rig.s, 0.05, 9),
  },
  // Not that one: he shakes his head, without a frown that would scold.
  no: {
    pose: { brows: 0.5, mouth: MOUTH.sad },
    play: (tl, rig) => {
      tl.to(rig.s, { headX: -9, duration: 0.12, ease: 'sine.inOut' }, 0.1)
        .to(rig.s, { headX: 9, duration: 0.2, ease: 'sine.inOut', repeat: 2, yoyo: true })
        .to(rig.s, { headX: 0, duration: 0.14, ease: 'sine.inOut' });
    },
  },
} satisfies Record<string, MiloAct>;

// ---------- The mouse ----------

// Her near arm goes out in front of her and then up, under her snout: any closer and her
// hand would be on her own nose.
const handsUp: MousePose = { armNX: -6, armNY: 30, armNB: -24, armFX: 126, armFY: 44, armFB: 14 };

export const mouseActs = {
  idle: { pose: {} },
  happy: {
    pose: { eyes: MOUSE_EYES.happy },
    play: (tl, rig) => hop(tl, rig.s, 0.05, 8),
  },
  // Hello: her near hand, out in front of her.
  hello: {
    pose: { armNX: -2, armNY: 40, armNB: -24, headRot: -4 },
    play: (tl, rig) => {
      tl.to(rig.s, { armNX: -10, duration: 0.15, ease: 'sine.inOut', repeat: 5, yoyo: true }, 0.4);
    },
  },
  // Yes! Both arms in the air and a hop.
  cheer: {
    pose: { ...handsUp, eyes: MOUSE_EYES.happy },
    play: (tl, rig) => {
      hop(tl, rig.s, 0.05, 14);
      hop(tl, rig.s, 0.85, 10);
    },
  },
  // No, thank you: arms crossed, eyes shut, her head turned away, a little shake.
  refuse: {
    pose: {
      armNX: 88,
      armNY: 103,
      armNB: 10,
      armFX: 56,
      armFY: 103,
      armFB: -10,
      eyes: MOUSE_EYES.shut,
      headRot: 9,
    },
    play: (tl, rig) => {
      tl.to(rig.s, { headRot: 4, duration: 0.14, ease: 'sine.inOut' }, 0.35)
        .to(rig.s, { headRot: 13, duration: 0.18, ease: 'sine.inOut', repeat: 3, yoyo: true })
        .to(rig.s, { headRot: 9, duration: 0.16, ease: 'sine.inOut' });
    },
  },
  // Both hands held out in front of her, to take or to hold.
  forward: { pose: { armNX: 27, armNY: 90, armNB: 4, armFX: 30, armFY: 106, armFB: -4 } },
  // One hand held up beside her, away from her face.
  show: { pose: { armFX: 124, armFY: 65, armFB: 12 } },
} satisfies Record<string, MouseAct>;
