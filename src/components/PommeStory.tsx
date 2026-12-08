import { useId, useLayoutEffect, useRef } from 'react';
import type { StorySceneId } from '../content/week1';
import { FoodArt } from './Art';
import { EYES, MOUTH, MiloPuppet, miloRest, type MiloPose } from './rig/MiloRig';
import { PuppetStage, lerp, place, type Line, type Point, type Speech } from './rig/puppetStage';

// « Milo cherche sa pomme », played by the puppet. The café is one room for the whole
// story: the glass on the table, the banana on the shelf, the basket under its cloth. Milo
// stands behind the table and walks from one to the next; at each he looks (his eyes, then
// his head, then his body), and it is not his apple, until he lifts the cloth.

const labels: Record<StorySceneId, string> = {
  search: 'Milo cherche sa pomme dans le café.',
  table: 'Milo regarde le verre d’eau sur la table.',
  shelf: 'Milo regarde la banane sur l’étagère.',
  basket: 'Milo soulève le tissu du panier.',
  found: 'Milo retrouve sa pomme dans le panier.',
  goodbye: 'Milo dit au revoir avec sa pomme.',
};
const scenes: StorySceneId[] = ['search', 'table', 'shelf', 'basket', 'found', 'goodbye'];

// The silence before each page's voice, in milliseconds: he walks to the table, and to
// the shelf, before he names it; the cloth flies off before « Ah ! ».
export const pommeLeads: Record<StorySceneId, number> = {
  search: 0,
  table: 1000,
  shelf: 1650,
  basket: 200,
  found: 800,
  goodbye: 0,
};

// The spoken parts of each clip, measured on the recordings. A name is said or not
// (`named-…` or `…-generic`), and the parts move with it.
const speech: Record<string, Speech> = {
  'named-story-1': [
    [0.46, 1.18],
    [1.42, 2.4],
  ],
  'story-1-generic': [
    [0.22, 0.77],
    [1.28, 2.23],
  ],
  'story-2': [
    [0.29, 1.0],
    [1.73, 1.93],
    [2.18, 2.74],
  ],
  'story-3': [
    [0.29, 1.12],
    [1.73, 1.93],
    [2.18, 3.16],
  ],
  'story-4': [
    [0.5, 1.63],
    [2.12, 2.45],
  ],
  'story-5-generic': [
    [0.52, 0.72],
    [1.1, 1.66],
    [2.07, 2.58],
  ],
  'named-story-6': [
    [0.47, 1.54],
    [2.07, 2.61],
  ],
  'story-6-generic': [
    [0.29, 0.81],
    [1.27, 1.81],
  ],
};

// Milo's box (320 × 350) stands behind the table; only his top half shows above it.
const miloAt = { x: 0, y: 128 };
// Where he stands for each place, in his own units (his box's left edge in the picture).
const middle = 400;
const atTable = 270;
const atShelf = 545;

// The things in the room.
const glassAt = { x: 270, y: 378 };
const glassBase = { x: 270, y: 446 };
const bananaBase = { x: 874, y: 194 };
// The cloth over the basket turns about its right end, on the rim; he holds it by a point
// of its top edge.
const hinge = { x: 978, y: 376 };
const grip0 = { x: 777, y: 370 };
function gripAt(angle: number): Point {
  const c = Math.cos((angle * Math.PI) / 180);
  const s = Math.sin((angle * Math.PI) / 180);
  const dx = grip0.x - hinge.x;
  const dy = grip0.y - hinge.y;
  return { x: hinge.x + dx * c - dy * s, y: hinge.y + dx * s + dy * c };
}
// The apple, hidden in the basket, and where it comes up to when the cloth flies off.
const appleHidden = { x: 858, y: 372 };
const appleUp = { x: 858, y: 304 };
// How far the apple's middle is from the paw (or the middle of both paws) that holds it.
const inPawR = { x: -6, y: -40 };
const hugged = { x: 0, y: -22 };
const inPawL = { x: -10, y: -42 };

const propsRest = {
  bubble: 0,
  shineGlass: 0,
  shineBanana: 0,
  shineApple: 0,
  glassTilt: 0,
  bananaRot: 0,
  // The cloth: how far it is lifted (degrees), whether his paw holds it (0 to 1), how far
  // it has flown off (0 to 1), and the cloth lying beside the basket once it has.
  cloth: 0,
  pin: 0,
  // His paw drawn again in front of the cloth, which would otherwise hide it (0 to 1).
  front: 0,
  flown: 0,
  drape: 0,
  // The apple: shown or not, where it is when nothing holds it, how much a paw holds it
  // (0 to 1), which paw (0 the right one, 1 the left one, ½ both), and how far from it.
  apple: 0,
  appleX: appleHidden.x,
  appleY: appleHidden.y,
  hold: 0,
  holdL: 0,
  appleDX: inPawR.x,
  appleDY: inPawR.y,
};
type Props = typeof propsRest;

// Milo's poses, laid over his rest pose.
const puzzled: MiloPose = { lookX: -0.6, lookY: 0.35, headRot: -4, brows: 0.5, mouth: MOUTH.sad };
const toShelf: MiloPose = { x: atTable, lookX: 0.6, lookY: -0.4, headRot: 4 };
const toBasket: MiloPose = { x: atShelf, lookX: 0.65, lookY: 0.6, headRot: 5, headY: 3 };
const pawUp: MiloPose = { armRX: 281, armRY: 178, armRB: 16, palmR: 1 };
// The apple shown off at his side, in his left paw, clear of his face.
const appleAside: MiloPose = { armLX: 40, armLY: 230, armLB: -10, palmL: 0 };
const hug: MiloPose = {
  armLX: 124,
  armLY: 272,
  armLB: 14,
  armRX: 196,
  armRY: 272,
  armRB: -14,
  palmL: 0,
  palmR: 0,
};
const peeking: MiloPose = {
  x: atShelf,
  rot: -3,
  lookX: 0.7,
  lookY: 0.7,
  headRot: 6,
  headY: 4,
  eyeOpen: 1.2,
  mouth: MOUTH.oh,
  mouthOpen: 0.25,
};

class PommeStage extends PuppetStage<StorySceneId, Props> {
  protected at = miloAt;
  protected scale = 1;
  protected scenes = scenes;
  private audio: Partial<Record<StorySceneId, string>> = {};
  protected starts: Record<StorySceneId, { milo: MiloPose; props?: Partial<Props> }> = {
    search: { milo: { x: middle } },
    table: { milo: { x: middle, ...puzzled }, props: { bubble: 1 } },
    shelf: { milo: toShelf },
    basket: { milo: toBasket },
    found: { milo: { ...peeking, ...this.clothPaw(18, peeking) }, props: { cloth: 18, pin: 1, front: 1 } },
    goodbye: {
      milo: { x: atShelf, ...appleAside, eyes: EYES.happy },
      props: { drape: 1, flown: 1, apple: 1, hold: 1, holdL: 1, appleDX: inPawL.x, appleDY: inPawL.y },
    },
  };

  setAudio(scene: StorySceneId, audio: string) {
    this.audio[scene] = audio;
  }
  protected leadOf(scene: StorySceneId) {
    return pommeLeads[scene] / 1000;
  }
  protected linesOf() {
    return 1;
  }
  private speech(scene: StorySceneId): Speech {
    return speech[this.audio[scene] ?? ''] ?? [];
  }
  // The paw pose that holds the cloth lifted by `angle`, his body posed as `body`.
  private clothPaw(angle: number, body: MiloPose): MiloPose {
    return { ...this.reach('R', gripAt(angle), body), armRB: -10, palmR: 0 };
  }

  protected moves: Record<StorySceneId, Line[]> = {
    // « Bonjour, » and her name where it is said, he waves; « je cherche ma pomme. », he thinks of it and looks round.
    search: [
      (tl, lead) => {
        const [hello, looking] = this.speech('search');
        const w = lead + (hello?.[0] ?? 0.4);
        const q = lead + (looking?.[0] ?? 1.4);
        this.say(tl, lead, this.speech('search'));
        this.M(tl, { armRX: 258, armRY: 236 }, { duration: 0.12, ease: 'power2.in' }, Math.max(0, w - 0.4));
        this.M(
          tl,
          { ...pawUp, headRot: 3 },
          { duration: 0.35, ease: 'back.out(1.6)' },
          Math.max(0.12, w - 0.28),
        );
        tl.to(
          this.milo.s,
          { armRX: 297, duration: 0.17, ease: 'sine.inOut', repeat: 3, yoyo: true },
          w + 0.1,
        );
        this.M(
          tl,
          { armRX: miloRest.armRX, armRY: miloRest.armRY, armRB: miloRest.armRB, palmR: 0, headRot: 0 },
          { duration: 0.45 },
          q - 0.25,
        );
        this.M(tl, { brows: 0.6, mouth: MOUTH.sad }, { duration: 0.2 }, q - 0.05);
        this.P(tl, { bubble: 1 }, { duration: 0.45, ease: 'back.out(1.8)' }, q);
        this.look(tl, { lookX: -0.8, lookY: 0.1 }, { headRot: -6 }, { rot: -2 }, q + 0.15);
        this.look(tl, { lookX: 0.8, lookY: 0.1 }, { headRot: 6 }, { rot: 2 }, q + 0.85);
        tl.addLabel('still', q + 1.3);
        this.look(tl, { lookX: -0.6, lookY: 0.35 }, { headRot: -4 }, { rot: 0, brows: 0.5 }, q + 1.6);
      },
    ],
    // He walks to the table and bends over the glass. « Sur la table ? » « Non, c'est de
    // l'eau ! » He shakes his head, shows it with his paw, and looks for the next place.
    table: [
      (tl, lead) => {
        this.say(tl, lead, this.speech('table'));
        this.P(tl, { bubble: 0 }, { duration: 0.3 }, 0);
        const there = this.walk(tl, atTable, 0, 2, 0.38);
        const lean: MiloPose = { x: atTable, rot: -6 };
        this.look(
          tl,
          { lookX: -0.7, lookY: 0.8, eyeOpen: 1.15 },
          { headRot: -6, headY: 4 },
          { rot: -6 },
          there,
        );
        this.M(
          tl,
          {
            ...this.reach('L', { x: glassAt.x + 34, y: glassAt.y - 26 }, lean),
            armLB: 10,
            palmL: 0,
            brows: 0.7,
          },
          { duration: 0.42, ease: 'power2.out' },
          there + 0.2,
        );
        // He touches it: it rocks.
        this.P(tl, { glassTilt: -5 }, { duration: 0.1, ease: 'power2.out' }, there + 0.62);
        this.P(tl, { glassTilt: 0 }, { duration: 0.7, ease: 'elastic.out(1.2, 0.35)' }, there + 0.72);
        this.P(tl, { shineGlass: 1 }, { duration: 0.35, ease: 'back.out(2.5)' }, there + 0.7);
        const no = lead + 1.73;
        this.M(
          tl,
          { armLX: miloRest.armLX, armLY: miloRest.armLY, armLB: miloRest.armLB },
          { duration: 0.35 },
          no - 0.3,
        );
        this.M(tl, { mouth: MOUTH.sad, eyeOpen: 1, lookY: 0.5 }, { duration: 0.2 }, no - 0.2);
        this.no(tl, no - 0.05);
        // « c'est de l'eau ! »: he stands up and shows it, his paw open.
        const water = lead + 2.18;
        this.M(tl, { rot: -2, headRot: -3, headY: 0 }, { duration: 0.4 }, water - 0.15);
        this.M(
          tl,
          {
            ...this.reach('L', { x: glassAt.x + 66, y: glassAt.y - 40 }, { x: atTable, rot: -2 }),
            armLB: -12,
            palmL: 1,
            mouth: MOUTH.smile,
            brows: 0.3,
          },
          { duration: 0.35, ease: 'back.out(1.6)' },
          water - 0.1,
        );
        this.M(tl, { sy: 1.03, y: -3 }, { duration: 0.14, ease: 'power2.out' }, water + 0.15);
        this.M(tl, { sy: 1, y: 0 }, { duration: 0.35, ease: 'power2.inOut' }, water + 0.29);
        tl.addLabel('still', water + 0.4);
        const after = lead + 2.85;
        this.P(tl, { shineGlass: 0 }, { duration: 0.3 }, after);
        this.M(
          tl,
          { armLX: miloRest.armLX, armLY: miloRest.armLY, armLB: miloRest.armLB, palmL: 0, brows: 0 },
          { duration: 0.4 },
          after,
        );
        this.look(tl, { lookX: 0.6, lookY: -0.4, eyeOpen: 1 }, { headRot: 4 }, { rot: 0 }, after + 0.1);
      },
    ],
    // He walks to the shelf, looks up and stretches on tiptoe. « Sur l'étagère ? »
    // « Non, c'est une banane ! » He comes down, shakes his head and shrugs, amused.
    shelf: [
      (tl, lead) => {
        this.say(tl, lead, this.speech('shelf'));
        const there = this.walk(tl, atShelf, 0, 5, 0.3);
        this.look(tl, { lookX: 0.55, lookY: -0.95, eyeOpen: 1.15 }, { headRot: 6, headY: -5 }, {}, there);
        this.M(tl, { y: -12, sy: 1.03, rot: 3 }, { duration: 0.35, ease: 'power2.out' }, there + 0.15);
        this.M(
          tl,
          { armRX: 300, armRY: 130, armRB: 20, palmR: 1 },
          { duration: 0.4, ease: 'back.out(1.4)' },
          there + 0.15,
        );
        this.M(tl, { armRY: 120, armRX: 304 }, { duration: 0.2, ease: 'sine.inOut' }, there + 0.7);
        this.M(tl, { armRY: 130, armRX: 300 }, { duration: 0.25, ease: 'sine.inOut' }, there + 0.9);
        const no = lead + 1.73;
        this.M(tl, { y: 0, sy: 0.96, rot: 0 }, { duration: 0.22, ease: 'power2.in' }, no - 0.35);
        this.M(tl, { sy: 1 }, { duration: 0.45, ease: 'elastic.out(1.1, 0.45)' }, no - 0.13);
        this.M(
          tl,
          { armRX: miloRest.armRX, armRY: miloRest.armRY, armRB: miloRest.armRB, palmR: 0 },
          { duration: 0.4 },
          no - 0.35,
        );
        this.M(tl, { mouth: MOUTH.sad, eyeOpen: 1, lookY: -0.2, headY: 0 }, { duration: 0.2 }, no - 0.2);
        this.no(tl, no - 0.05);
        // « c'est une banane ! »: it is funny; he shrugs, paws open, and the banana rocks.
        const banana = lead + 2.18;
        this.M(
          tl,
          {
            armLX: 52,
            armLY: 236,
            armLB: -12,
            armRX: 268,
            armRY: 236,
            armRB: 12,
            palmL: 1,
            palmR: 1,
            eyes: EYES.happy,
            mouth: MOUTH.smile,
            headRot: -5,
            lookY: -0.4,
          },
          { duration: 0.4, ease: 'back.out(1.6)' },
          banana - 0.1,
        );
        this.P(tl, { shineBanana: 1 }, { duration: 0.35, ease: 'back.out(2.5)' }, banana + 0.1);
        tl.to(
          this.p,
          { bananaRot: 7, duration: 0.18, ease: 'sine.inOut', repeat: 3, yoyo: true },
          banana + 0.15,
        );
        this.P(tl, { bananaRot: 0 }, { duration: 0.3, ease: 'sine.out' }, banana + 0.87);
        this.M(tl, { headRot: -2, y: -4 }, { duration: 0.18, ease: 'power2.out' }, banana + 0.3);
        this.M(tl, { headRot: -5, y: 0 }, { duration: 0.3, ease: 'power2.inOut' }, banana + 0.48);
        tl.addLabel('still', banana + 0.8);
        const after = lead + 3.25;
        this.P(tl, { shineBanana: 0 }, { duration: 0.3 }, after);
        this.M(
          tl,
          {
            armLX: miloRest.armLX,
            armLY: miloRest.armLY,
            armLB: miloRest.armLB,
            armRX: miloRest.armRX,
            armRY: miloRest.armRY,
            armRB: miloRest.armRB,
            palmL: 0,
            palmR: 0,
            eyes: EYES.open,
          },
          { duration: 0.4 },
          after,
        );
        this.look(tl, { lookX: 0.65, lookY: 0.6 }, { headRot: 5, headY: 3 }, {}, after + 0.1);
      },
    ],
    // « Et dans le panier ? » He leans back, takes hold of the cloth, and « Voyons… » lifts
    // it a little, slowly, peeking under it.
    basket: [
      (tl, lead) => {
        this.say(tl, lead, this.speech('basket'));
        const body: MiloPose = { x: atShelf, rot: -3 };
        this.M(tl, { rot: -3 }, { duration: 0.5, ease: 'power2.inOut' }, 0.1);
        this.M(
          tl,
          { ...this.clothPaw(0, body), armRY: (this.clothPaw(0, body).armRY ?? 0) - 18 },
          { duration: 0.3, ease: 'power2.out' },
          0.15,
        );
        this.M(tl, this.clothPaw(0, body), { duration: 0.2, ease: 'power2.in' }, 0.45);
        tl.set(this.p, { pin: 1, front: 1 }, 0.65);
        this.M(tl, { brows: 0.5, eyeOpen: 1.15, headRot: 8 }, { duration: 0.4 }, lead + 0.7);
        const voyons = lead + 2.12;
        this.P(tl, { cloth: -1.5 }, { duration: 0.15, ease: 'power2.out' }, voyons - 0.45);
        this.P(tl, { cloth: 18 }, { duration: 1.1, ease: 'power1.inOut' }, voyons - 0.3);
        this.M(
          tl,
          { lookX: 0.7, lookY: 0.7, headRot: 6, headY: 4, eyeOpen: 1.2, brows: 0 },
          { duration: 0.6 },
          voyons - 0.2,
        );
        this.M(tl, { mouth: MOUTH.oh, mouthOpen: 0.25 }, { duration: 0.2 }, voyons + 0.45);
        // The paw stays on the cloth as it lifts; this is where it is at the end.
        this.M(tl, this.clothPaw(18, peeking), { duration: 0.01 }, voyons + 0.81);
      },
    ],
    // The cloth flies off and there is the apple. « Ah ! » « Ma pomme ! » He takes it,
    // hugs it, and « Merci ! » shows it to her in his paw.
    found: [
      (tl, lead) => {
        this.say(tl, lead, this.speech('found'));
        // A tug down, and the cloth whisked up and off.
        this.P(tl, { cloth: 14 }, { duration: 0.12, ease: 'power2.in' }, 0);
        this.P(tl, { cloth: 34 }, { duration: 0.18, ease: 'power2.out' }, 0.12);
        this.M(tl, { rot: -5 }, { duration: 0.2, ease: 'power2.out' }, 0.1);
        this.M(tl, this.clothPaw(34, { ...peeking, rot: -5 }), { duration: 0.01 }, 0.28);
        tl.set(this.p, { pin: 0 }, 0.3);
        tl.set(this.p, { front: 0 }, 0.62);
        this.P(tl, { cloth: 110 }, { duration: 0.45, ease: 'power1.in' }, 0.3);
        this.P(tl, { flown: 1 }, { duration: 0.2, ease: 'power1.in' }, 0.55);
        this.P(tl, { drape: 1 }, { duration: 0.2, ease: 'power1.out' }, 0.62);
        this.M(
          tl,
          { armRX: 262, armRY: 210, armRB: 8, palmR: 1 },
          { duration: 0.3, ease: 'power2.out' },
          0.3,
        );
        // The apple comes up into sight.
        tl.set(this.p, { apple: 1 }, 0.3);
        this.P(tl, { appleY: appleUp.y }, { duration: 0.45, ease: 'back.out(2)' }, 0.32);
        this.P(tl, { shineApple: 1 }, { duration: 0.35, ease: 'back.out(2.5)' }, 0.5);
        // He sees it, and jumps.
        this.M(
          tl,
          { lookX: 0.8, lookY: 0.5, eyeOpen: 1.4, headRot: 4, rot: 0 },
          { duration: 0.14, ease: 'power2.out' },
          0.4,
        );
        this.M(
          tl,
          { y: -9, sy: 1.05, sx: 0.97, earL: -10, earR: 10, mouth: MOUTH.oh, mouthOpen: 0.6 },
          { duration: 0.15, ease: 'power2.out' },
          0.5,
        );
        this.M(tl, { y: 0, sy: 0.96, sx: 1.03 }, { duration: 0.15, ease: 'power2.in' }, 0.65);
        this.M(tl, { sy: 1, sx: 1, earL: 0, earR: 0 }, { duration: 0.5, ease: 'elastic.out(1.1, 0.4)' }, 0.8);
        const ah = lead + 0.52;
        this.M(tl, { mouthOpen: 1 }, { duration: 0.1 }, ah - 0.08);
        // He reaches for it and takes it.
        const reach = { x: atShelf, rot: 7 };
        const pawAt = { x: appleUp.x - inPawR.x, y: appleUp.y - inPawR.y };
        this.M(tl, { rot: 7, headRot: 6 }, { duration: 0.35, ease: 'power2.inOut' }, ah + 0.1);
        this.M(
          tl,
          { ...this.reach('R', pawAt, reach), armRB: -12, palmR: 0 },
          { duration: 0.35, ease: 'power2.out' },
          ah + 0.1,
        );
        this.P(tl, { hold: 1 }, { duration: 0.08 }, ah + 0.45);
        // « Ma pomme ! »: he hugs it, his eyes smile.
        const mine = lead + 1.1;
        this.M(
          tl,
          { ...hug, rot: 0, headRot: 0, lookX: 0, lookY: 0.6, mouth: MOUTH.smile, eyeOpen: 1 },
          { duration: 0.45, ease: 'power2.inOut' },
          mine - 0.05,
        );
        this.P(
          tl,
          { holdL: 0.5, appleDX: hugged.x, appleDY: hugged.y, shineApple: 0 },
          { duration: 0.45, ease: 'power2.inOut' },
          mine - 0.05,
        );
        this.M(tl, { eyes: EYES.happy }, { duration: 0.01 }, mine + 0.15);
        this.hop(tl, mine + 0.35, 7);
        tl.addLabel('still', mine + 0.6);
        // « Merci ! »: he looks at her and holds it up at his side, his head bowed.
        const thanks = lead + 2.07;
        this.M(tl, { lookX: 0, lookY: 0, headRot: 3 }, { duration: 0.3 }, thanks - 0.3);
        this.M(
          tl,
          { ...appleAside, armRX: miloRest.armRX, armRY: miloRest.armRY, armRB: miloRest.armRB },
          { duration: 0.5, ease: 'power2.inOut' },
          thanks - 0.25,
        );
        this.P(
          tl,
          { holdL: 1, appleDX: inPawL.x, appleDY: inPawL.y },
          { duration: 0.5, ease: 'power2.inOut' },
          thanks - 0.25,
        );
        this.M(tl, { headY: 5 }, { duration: 0.18, ease: 'power2.out' }, thanks + 0.2);
        this.M(tl, { headY: 0, headRot: 0 }, { duration: 0.4, ease: 'power2.inOut' }, thanks + 0.4);
      },
    ],
    // « Au revoir, à bientôt ! », with her name where it is said: his apple at his side, he waves, and hops.
    goodbye: [
      (tl, lead) => {
        const [bye, soon] = this.speech('goodbye');
        const w = lead + (bye?.[0] ?? 0.4);
        const q = lead + (soon?.[0] ?? 1.6);
        this.say(tl, lead, this.speech('goodbye'));
        this.M(tl, { armRX: 258, armRY: 240 }, { duration: 0.12, ease: 'power2.in' }, Math.max(0, w - 0.4));
        this.M(
          tl,
          { ...pawUp, mouth: MOUTH.smile },
          { duration: 0.35, ease: 'back.out(1.6)' },
          Math.max(0.12, w - 0.28),
        );
        tl.to(
          this.milo.s,
          { armRX: 299, headRot: 4, duration: 0.18, ease: 'sine.inOut', repeat: 5, yoyo: true },
          w + 0.1,
        );
        tl.addLabel('still', w + 0.5);
        this.hop(tl, q, 9);
        this.M(tl, { armRX: pawUp.armRX, headRot: 0 }, { duration: 0.3, ease: 'sine.out' }, w + 1.2);
        this.M(tl, { armLY: 214 }, { duration: 0.2, ease: 'power2.out' }, q + 0.1);
        this.M(tl, { armLY: appleAside.armLY }, { duration: 0.4, ease: 'power2.inOut' }, q + 0.35);
      },
    ],
  };

  // While his paw holds the cloth, it is wherever the cloth's edge is.
  protected render() {
    const s = this.milo.s;
    const { pin } = this.p;
    if (pin <= 0) return super.render();
    const local = this.reach('R', gripAt(this.p.cloth), s);
    const keep = { x: s.armRX, y: s.armRY };
    s.armRX = lerp(keep.x, local.armRX!, pin);
    s.armRY = lerp(keep.y, local.armRY!, pin);
    super.render();
    s.armRX = keep.x;
    s.armRY = keep.y;
  }

  protected draw(time: number) {
    const { p } = this;
    const s = this.milo.s;
    const bubble = this.part('bubble');
    bubble.setAttribute('opacity', String(Math.min(1, p.bubble * 2).toFixed(2)));
    bubble.setAttribute(
      'transform',
      `translate(700 186) scale(${Math.max(0.001, p.bubble).toFixed(3)}) translate(-700 -186)`,
    );
    this.part('qmark').setAttribute(
      'transform',
      `rotate(${(this.still ? 0 : 6 * Math.sin(time * 3)).toFixed(1)} 840 100)`,
    );
    for (const [name, value] of [
      ['shineGlass', p.shineGlass],
      ['shineBanana', p.shineBanana],
      ['shineApple', p.shineApple],
    ] as const) {
      const el = this.part(name);
      el.setAttribute('opacity', String(Math.min(1, Math.max(0, value)).toFixed(2)));
      el.style.transform = `scale(${(0.6 + 0.4 * value).toFixed(3)})`;
    }
    this.part('glass').setAttribute(
      'transform',
      `rotate(${p.glassTilt.toFixed(2)} ${glassBase.x} ${glassBase.y})`,
    );
    this.part('banana').setAttribute(
      'transform',
      `rotate(${p.bananaRot.toFixed(2)} ${bananaBase.x} ${bananaBase.y})`,
    );
    const cloth = this.part('cloth');
    cloth.setAttribute('transform', `rotate(${p.cloth.toFixed(2)} ${hinge.x} ${hinge.y})`);
    cloth.setAttribute('opacity', String((1 - p.flown).toFixed(2)));
    cloth.setAttribute('display', p.flown >= 1 ? 'none' : 'inline');
    this.part('drape').setAttribute('opacity', String(p.drape.toFixed(2)));
    const front = this.part('frontPaw');
    front.setAttribute('display', p.front > 0 ? 'inline' : 'none');
    if (p.front > 0) {
      const paw = this.paw('R');
      const grip = gripAt(p.cloth);
      place(front, lerp(paw.x, grip.x, p.pin), lerp(paw.y, grip.y, p.pin));
    }
    const apple = this.part('apple');
    apple.setAttribute('display', p.apple > 0 ? 'inline' : 'none');
    if (p.apple > 0) {
      const right = this.paw('R');
      const left = this.paw('L');
      const heldX = lerp(right.x, left.x, p.holdL) + p.appleDX;
      const heldY = lerp(right.y, left.y, p.holdL) + p.appleDY;
      place(apple, lerp(p.appleX, heldX, p.hold), lerp(p.appleY, heldY, p.hold), s.rot * p.hold);
    }
  }
}

function Shine({ name, d, at }: { name: string; d: string; at: Point }) {
  return (
    <path
      data-s={name}
      d={d}
      opacity="0"
      stroke="#D8B443"
      strokeWidth="6"
      strokeLinecap="round"
      style={{ transformBox: 'view-box', transformOrigin: `${at.x}px ${at.y}px` }}
    />
  );
}

// One picture of the story: a page, told for the `run`-th time, with the clip it is told with.
export function PommePicture({ scene, audio, run }: { scene: StorySceneId; audio: string; run: number }) {
  const id = useId();
  const svg = useRef<SVGSVGElement>(null);
  const stage = useRef<PommeStage | null>(null);
  useLayoutEffect(() => {
    const made = new PommeStage(svg.current!, { ...propsRest });
    stage.current = made;
    return () => {
      made.destroy();
      stage.current = null;
    };
  }, []);
  useLayoutEffect(() => {
    stage.current?.setAudio(scene, audio);
    stage.current?.show(scene, 0, run);
  }, [scene, audio, run]);
  return (
    <svg ref={svg} viewBox="0 0 1100 530" role="img" aria-label={labels[scene]}>
      <defs>
        <pattern id={`${id}-wall`} width="42" height="42" patternUnits="userSpaceOnUse">
          <path d="M21 0v42" stroke="#E6E3CA" />
        </pattern>
        <pattern id={`${id}-cloth`} width="50" height="50" patternUnits="userSpaceOnUse">
          <rect width="50" height="50" fill="#F9F3D8" />
          <path d="M0 12h50M12 0v50" stroke="#A9C8D0" strokeWidth="12" opacity=".45" />
        </pattern>
      </defs>
      <rect width="1100" height="530" fill="#FFF9ED" />
      <rect width="1100" height="530" fill={`url(#${id}-wall)`} />
      <path d="M100 285V145a85 85 0 0 1 170 0v140Z" fill="#CCE5EA" stroke="#6D929D" strokeWidth="8" />
      <path d="M105 249q35-35 80-9 43-38 80-5v45H105Z" fill="#97B6A3" />
      <path d="M185 65v220M102 170h165M85 290h200" stroke="#6D929D" strokeWidth="8" strokeLinecap="round" />
      <path d="M785 194h205" stroke="#A97D59" strokeWidth="14" strokeLinecap="round" />
      <path d="m811 201 12 24m143-24-12 24" stroke="#A97D59" strokeWidth="7" strokeLinecap="round" />
      <g data-s="banana">
        <svg x="804" y="70" width="140" height="140">
          <FoodArt food="banana" />
        </svg>
      </g>
      <g data-s="milo" transform={`translate(${miloAt.x} ${miloAt.y})`}>
        <MiloPuppet outfit="apron" />
      </g>
      <g data-s="bubble" opacity="0">
        <path
          d="M670 115q-15-80 73-85h65q80 5 65 90-6 38-70 40h-51l-36 32 6-37q-45-7-52-40"
          fill="#FFF9ED"
          stroke="#A9C8D0"
          strokeWidth="3"
        />
        <svg x="720" y="38" width="100" height="100">
          <FoodArt food="apple" />
        </svg>
        <text data-s="qmark" x="824" y="116" fontSize="48" fill="#365878" fontFamily="Delius">
          ?
        </text>
      </g>
      <path d="M0 408h1100v122H0Z" fill="#BF9064" />
      <path d="M0 408h1100v13H0Z" fill="#A97D59" />
      <path d="m70 394 960 0 45 105H25Z" fill={`url(#${id}-cloth)`} />
      <path d="M25 499h1050v31H25Z" fill={`url(#${id}-cloth)`} />
      <g data-s="glass">
        <svg x="190" y="298" width="160" height="160">
          <FoodArt food="water" />
        </svg>
      </g>
      <Shine name="shineGlass" d="m182 342-30-12m26 40h-31" at={{ x: 190, y: 355 }} />
      <path d="M808 377c0-90 124-90 124 0" fill="none" stroke="#9A6B40" strokeWidth="12" />
      <ellipse cx="870" cy="382" rx="103" ry="27" fill="#8D623F" />
      <g data-s="apple" display="none">
        <svg x="-55" y="-62" width="110" height="110">
          <FoodArt food="apple" />
        </svg>
      </g>
      <path d="m765 381 23 87q80 21 163 0l23-87q-104 35-209 0Z" fill="#D6A668" />
      <path
        d="M780 407q90 29 181 0M786 430q84 28 170 0M801 397l12 78m19-72 7 75m25-72v76m29-77-5 74m29-79-9 76m29-84-12 76"
        fill="none"
        stroke="#B9874E"
        strokeWidth="3"
      />
      <path d="M765 381q105 35 209 0" stroke="#9A6B40" strokeWidth="9" fill="none" strokeLinecap="round" />
      <path
        data-s="drape"
        opacity="0"
        d="m963 389 45 18 19 79-46-6Z"
        fill="#E8F1F0"
        stroke="#8BAEB7"
        strokeWidth="3"
      />
      <path
        data-s="cloth"
        d="M760 376q106-38 218 0l-38 53-37-22-40 25-47-28-34 18Z"
        fill="#E8F1F0"
        stroke="#8BAEB7"
        strokeWidth="3"
      />
      <circle data-s="frontPaw" display="none" r="23" fill="#C18B58" stroke="#B47D4F" strokeWidth="3" />
      <Shine name="shineBanana" d="m955 100 22-17m-14 46 29-1" at={{ x: 945, y: 110 }} />
      <Shine name="shineApple" d="m789 313-23-19m37-8-5-24m126 34 23-22" at={{ x: 858, y: 310 }} />
      <path d="M0 0h1100v22H0Z" fill="#F8D767" />
    </svg>
  );
}
