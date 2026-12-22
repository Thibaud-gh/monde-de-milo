import gsap from 'gsap';
import { useLayoutEffect, useRef } from 'react';
import {
  picnicStory,
  picnicStoryTalk,
  picnicStoryVoice,
  type PicnicStoryPage,
  type PicnicStoryScene,
} from '../content/picnicStory';
import { armsRest, Flower } from './ladybirdParts';
import {
  Blanket,
  BreadPartArt,
  breadMiddle,
  bugRest,
  CheeseArt,
  ChunkArt,
  flowerAway,
  foodHigh,
  Ground,
  Hills,
  hillsPace,
  Plate,
  Clouds,
  Sky,
  skyPace,
  StoryBug,
  StoryBugRig,
  WholeFood,
  type BugState,
} from './rig/picnicStoryArt';
import { EYES, MOUTH, MiloPuppet, MiloRig, miloRest, miloWhole, type MiloPose } from './rig/MiloRig';
import {
  MOUSE_EYES,
  MOUSE_MOUTH,
  MousePuppet,
  MouseRig,
  mouseRest,
  mouseStride,
  mouseWhole,
  type MousePose,
} from './rig/MouseRig';
import { miloLocal } from './rig/puppetStage';
import { StoryPlayer } from './StoryPlayer';

// « Où est le fromage ? », played by puppets on the pattern of « Hic ! » (HiccupStory.tsx):
// a `Stage` adds each line's moves to a timeline, every move starts from wherever the
// puppet is, and each page ends in the pose the next one starts from.
//
// Everything stands somewhere along one garden, twice as wide as the picture: the picnic at
// one end, the big flower at the other. The picture goes along it once, in the chase
// (`cam`). Milo and the mouse stay on the left of the picnic and the thieves come and go on
// its right, so that whoever looks at the mouse has his back to the cheese.
//
// A food is drawn once, by the scene, and is always held by something (`on`): a place on
// the blanket, a paw, Milo's head, the mouse's hand, a ladybird. The paw that holds it is
// drawn again over it. What the ladybirds carry moves with them, step for step (`haul`).

const sceneLabels: Record<PicnicStoryScene, string> = {
  picnic: 'Dans le jardin, Milo pose du pain, du fromage et une pomme sur une nappe ; la souris applaudit',
  dance:
    'Milo et la souris dansent, le dos au pique-nique ; derrière eux, trois coccinelles emportent le fromage',
  gone: 'Milo revient et a faim, mais l’assiette du fromage est vide ; il cherche partout, même sous l’assiette',
  mouth: 'Milo regarde dans la bouche ouverte de la souris : pas de fromage',
  arms: 'La souris lève les bras et tourne : pas de fromage ; derrière Milo, deux coccinelles se glissent sous la pomme',
  apple: 'La pomme s’en va dans l’herbe sur de petites pattes ; la souris la montre à Milo',
  chase:
    'Milo court après la pomme, le pain dans les bras, puis la souris court aussi, jusqu’à une grande fleur',
  flower:
    'Sous la grande fleur, une grosse coccinelle mange le fromage, à côté de la pomme et de deux petites',
  share: 'Milo partage son pain, les coccinelles partagent le fromage, et tout le monde mange ensemble',
};

// ---------- Where things are ----------

// Milo and the mouse stand on the far edge of the blankets; what is on a blanket, and the
// ladybirds, are nearer to us, on `near`.
const grass = 352;
const near = 382;
const miloScale = 0.66;
const miloFeet = 346;
const mouseScale = 0.817;
const mouseFeet = 148;
// Milo: at the picnic, dancing, in front of the mouse, at the flower and sharing.
const miloHome = 415;
const miloDancing = 236;
const miloAsking = 370;
const miloArrived = flowerAway + 200;
const miloSharing = flowerAway + 292;
const mouseHome = 215;
const mouseDancing = 76;
const mouseArrived = flowerAway + 48;
const mouseSharing = flowerAway + 146;

type Pt = { x: number; y: number };
// The middle of a food that stands on a blanket at `x`.
const standing = (food: 'bread' | 'cheese' | 'apple', x: number): Pt => ({ x, y: near - foodHigh(food) / 2 });
const plates = { bread: 305, apple: 400, cheese: 498 };
// The ladybirds' own picnic, under the flower.
const theirs = { left: flowerAway + 372, right: flowerAway + 682, piece: flowerAway + 412 };
const theirApple = flowerAway + 492;
const theirCheese = flowerAway + 588;
// The big ladybird stands on the sloping top of the cheese.
const onCheese = foodHigh('cheese') / 2 + 13;
// How far the picture has gone along the garden when the apple is at `x`: they run after
// it, so it is always in the picture, ahead of them; and the mouse, who starts last, is
// still in it when she is named.
const following = (x: number) => flowerAway * Math.min(1, Math.max(0, (x - 640) / (theirApple - 640))) ** 1.4;
const pieceAt: Pt = { x: theirs.piece, y: near - 19 };

// The three ladybirds: the big one, and two small ones.
const bugSizes = [1.95, 1.35, 1.35];
// How high a food rides on their backs.
const appleRide = 21;
const cheeseRide = 26;
const outside = 790;

// ---------- Poses ----------

const miloLooksAtMouse: MiloPose = { lookX: -0.85, lookY: 0.3, headRot: -4 };
// The bread and the cheese held up on either side of him, the apple on his head.
const miloShows: MiloPose = {
  armLX: 50,
  armLY: 206,
  armLB: -6,
  armRX: 270,
  armRY: 206,
  armRB: 6,
  lookY: -0.2,
};
const miloTummy: MiloPose = {
  armLX: 124,
  armLY: 256,
  armLB: -10,
  armRX: 196,
  armRY: 256,
  armRB: 10,
  palmL: 0,
  palmR: 0,
};
const miloSad: MiloPose = { mouth: MOUTH.sad, brows: 1, sy: 0.97, headY: 6 };
// Suspicious: his eyes half shut, on her.
const miloSuspects: MiloPose = {
  lookX: -0.95,
  lookY: 0.35,
  headRot: -7,
  eyeOpen: 0.5,
  brows: 1,
  mouth: MOUTH.shut,
};
// Bent down to her, his paws on his knees: his whole face (`look` beyond 1) goes over
// and down to what he inspects, his head hardly tilted.
const miloPeers: MiloPose = {
  rot: -9,
  sy: 0.8,
  sx: 1.05,
  mouth: MOUTH.shut,
  headRot: 4,
  headX: -14,
  headY: 26,
  lookX: -3,
  lookY: 2,
  eyeOpen: 1.3,
  brows: 0.5,
  armLX: 96,
  armLY: 298,
  armLB: 10,
  armRX: 226,
  armRY: 296,
  armRB: -10,
  palmL: 0,
  palmR: 0,
};
// Puzzled: a paw on his head, the other held out, empty.
const miloPuzzled: MiloPose = {
  ...armsRest,
  armRX: 250,
  armRY: 52,
  armRB: 26,
  frontR: 1,
  armLX: 48,
  armLY: 226,
  armLB: -4,
  palmL: 1,
  lookX: -0.4,
  lookY: -0.5,
  headRot: -7,
  brows: 1,
  mouth: MOUTH.sad,
};
const miloStares: MiloPose = {
  ...armsRest,
  // A start away from her arm, which points past him.
  x: 26,
  frontR: 0,
  armRX: 280,
  armRY: 232,
  armRB: 6,
  palmR: 1,
  lookX: 2.1,
  lookY: 1.8,
  headRot: 9,
  headX: 8,
  headY: 8,
  eyeOpen: 1.4,
  brows: 0.9,
  mouth: MOUTH.oh,
  mouthOpen: 0.8,
};
// Running, the bread against his chest and the other paw pumping.
const miloHugsBread: MiloPose = { armLX: 112, armLY: 238, armLB: -22, palmL: 0 };
const miloRuns: MiloPose = {
  ...miloHugsBread,
  armRX: 226,
  armRY: 222,
  armRB: 30,
  palmR: 0,
  rot: 7,
  headRot: 3,
  headY: 0,
  lookX: 0.95,
  lookY: 0.25,
  eyeOpen: 1.1,
  brows: 0.8,
  mouth: MOUTH.oh,
  mouthOpen: 0.45,
};
const miloSurprised: MiloPose = {
  ...miloHugsBread,
  armRX: 284,
  armRY: 214,
  armRB: 8,
  palmR: 1,
  lookX: 0.95,
  lookY: 0.55,
  headRot: 5,
  eyeOpen: 1.35,
  brows: 0.8,
  mouth: MOUTH.oh,
  mouthOpen: 0.9,
};
// Both paws on the bread, in front of his chest.
const miloTakesBread: MiloPose = {
  armLX: 102,
  armLY: 244,
  armLB: -18,
  armRX: 218,
  armRY: 244,
  armRB: 18,
  palmL: 0,
  palmR: 0,
};
// His own piece: held in front of him, and at his mouth.
const miloHoldsPiece: MiloPose = { armRX: 246, armRY: 224, armRB: 14, palmR: 0 };
const miloEats: MiloPose = { armRX: 232, armRY: 190, armRB: 24, palmR: 0, headRot: 2 };
const miloWarm: MiloPose = { eyes: EYES.happy, mouth: MOUTH.smile, brows: 0, lookX: 0.35, lookY: 0.4 };

const miloLeft: MiloPose = {
  x: 8,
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

// The mouse's poses are in her own drawing, which faces left; at the picnic she is turned
// round to face Milo (`face` -1).
const mouseArms: MousePose = {
  armNX: mouseRest.armNX,
  armNY: mouseRest.armNY,
  armNB: mouseRest.armNB,
  armFX: mouseRest.armFX,
  armFY: mouseRest.armFY,
  armFB: mouseRest.armFB,
};
const mouseClasps: MousePose = { armNX: 36, armNY: 101, armNB: -6, armFX: 48, armFY: 104, armFB: 6 };
const mouseHandsOpen: MousePose = { armNX: 18, armNY: 92, armNB: -10, armFX: 74, armFY: 82, armFB: 10 };
const mouseGasps: MousePose = {
  armNX: 6,
  armNY: 56,
  armNB: -20,
  armFX: 122,
  armFY: 54,
  armFB: 14,
  eyes: MOUSE_EYES.open,
  eyeOpen: 1.35,
};
const mouseArmsUp: MousePose = { armNX: 4, armNY: 12, armNB: -22, armFX: 128, armFY: 12, armFB: 14 };
const mouseShrugs: MousePose = {
  armNX: 14,
  armNY: 90,
  armNB: 10,
  armFX: 126,
  armFY: 92,
  armFB: -10,
  headRot: 6,
};
// Her arm straight out and up, to point past Milo.
const mousePoints: MousePose = { armNX: -16, armNY: 50, armNB: -2, headRot: 2 };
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
const mouseRuns: MousePose = {
  rot: -8,
  armNX: 28,
  armNY: 92,
  armNB: -20,
  armFX: 116,
  armFY: 94,
  armFB: 18,
  eyeOpen: 1.15,
};
// Her half held in front of her, and at her mouth.
const mouseHolds: MousePose = { armNX: 18, armNY: 108, armNB: -4, armFX: 52, armFY: 114, armFB: 8 };
const mouseEats: MousePose = { armNX: 25, armNY: 96, armNB: -8, armFX: 46, armFY: 100, armFB: 10 };

// ---------- What is moved besides the rigs ----------

// Milo's place along the garden and his steps: how much of a walk his feet show, how long a
// step is (its sign is the way he goes), and how much of a run it is.
const walkRest = { x: miloHome, walk: 0, step: 0.5, stride: 0, run: 0 };
// The mouse: her place, which way she faces, where her eye looks, the bounce of her run.
const mouseExtraRest = { x: mouseHome, face: -1, gx: 0, gy: 0, bound: 0 };
type MouseExtra = typeof mouseExtraRest;
const propsRest = {
  // How far along the garden the picture is; in the chase it follows the apple.
  cam: 0,
  notes: 0,
  // The « ? » over both of them.
  ask: 0,
  // Drops of effort over the cheese as it is lifted.
  effort: 0,
  // Crumbs on the plates of what has gone.
  cheeseCrumbs: 0,
  // The cheese's plate, tipped up to look under it.
  plate: 0,
  // Lines around the big ladybird and the cheese.
  shine: 0,
  // The bread breaking, 0 to 1 as its crumbs fly and fall.
  burst: 0,
  // Her ears: up (positive) or down.
  ears: 0,
  flower: 0,
};
type Props = typeof propsRest;

const itemNames = ['bread', 'cheese', 'apple', 'halfA', 'halfB', 'piece', 'chunkA', 'chunkB'] as const;
type ItemName = (typeof itemNames)[number];
type Holder = 'place' | 'pawL' | 'pawR' | 'head' | 'mouse' | 'bug1' | 'bug2' | 'halfA' | 'halfB';
// An item stands at (x, y), its middle, raised by `lift`; or is (ox, oy) away from what
// holds it. `along`: on its way from where it was to its new holder.
const itemRest = {
  show: 0,
  x: 0,
  y: 0,
  lift: 0,
  rot: 0,
  ox: 0,
  oy: 0,
  along: 1,
  // How many bites it has lost.
  bites: 0,
  size: 1,
};
type ItemState = typeof itemRest;
type Item = { el: SVGElement; on: Holder; from: Pt; at: Pt; s: ItemState; bites: SVGElement[] };
const biteSize: Partial<Record<ItemName, number>> = { cheese: 9, halfA: 7.5, halfB: 6 };

// ---------- How each page begins: where the page before it ends ----------

type ItemStart = { on?: Holder } & Partial<ItemState>;
type Start = {
  milo: MiloPose;
  miloX: number;
  mouse: MousePose;
  extra: Partial<MouseExtra>;
  items: Partial<Record<ItemName, ItemStart>>;
  bugs?: (Partial<BugState> | undefined)[];
  props?: Partial<Props>;
};
const onPlate = {
  bread: { show: 1, ...standing('bread', plates.bread) },
  cheese: { show: 1, ...standing('cheese', plates.cheese) },
  apple: { show: 1, ...standing('apple', plates.apple) },
};
// Where the paws hold the foods he shows, and the bread as he runs.
const breadInPaw = { ox: -14, oy: -9 };
const cheeseInPaw = { ox: 17, oy: -10 };
const appleInPaw = { ox: -27, oy: -3 };
const breadHugged = { ox: 14, oy: -8, rot: -14 };
const underApple = (x: number, face = -1): (Partial<BugState> | undefined)[] => [
  undefined,
  { x: x + 21, face },
  { x: x - 21, face },
];
const eatingCheese: Partial<BugState> = { x: theirCheese + 3, y: onCheese, face: 1, rot: -8 };
const atFlower: Pick<Start, 'items' | 'bugs' | 'props'> = {
  items: {
    bread: { show: 1, on: 'pawL', ...breadHugged },
    cheese: { show: 1, ...standing('cheese', theirCheese), bites: 1 },
    apple: { show: 1, ...standing('apple', theirApple) },
  },
  bugs: [eatingCheese, { x: theirApple - 44, face: 1 }, { x: theirApple - 92, face: 1 }],
  props: { cam: flowerAway, cheeseCrumbs: 1 },
};
const starts: Record<PicnicStoryScene, Start> = {
  picnic: {
    milo: miloShows,
    miloX: miloHome,
    mouse: {},
    extra: { gy: -0.6 },
    items: {
      bread: { show: 1, on: 'pawL', ...breadInPaw },
      cheese: { show: 1, on: 'pawR', ...cheeseInPaw },
      apple: { show: 1, on: 'head', oy: -26 },
    },
  },
  dance: {
    milo: { ...miloLooksAtMouse, eyes: EYES.happy },
    miloX: miloHome,
    mouse: { eyes: MOUSE_EYES.happy },
    extra: {},
    items: onPlate,
  },
  gone: {
    milo: { ...miloLooksAtMouse, eyes: EYES.happy },
    miloX: miloDancing,
    mouse: { eyes: MOUSE_EYES.happy },
    extra: { x: mouseDancing, face: 1 },
    items: { bread: onPlate.bread, apple: onPlate.apple },
    props: { cheeseCrumbs: 1 },
  },
  mouth: {
    milo: { ...miloSad, lookX: 0.5, lookY: 0.7 },
    miloX: miloHome,
    mouse: { eyeOpen: 1.1 },
    extra: {},
    items: { bread: onPlate.bread, apple: onPlate.apple },
    props: { cheeseCrumbs: 1 },
  },
  arms: {
    milo: { ...miloLooksAtMouse, brows: 1, mouth: MOUTH.sad },
    miloX: miloAsking,
    mouse: {},
    extra: {},
    items: { bread: onPlate.bread, apple: onPlate.apple },
    props: { cheeseCrumbs: 1 },
  },
  apple: {
    milo: miloPuzzled,
    miloX: miloAsking,
    mouse: mouseShrugs,
    extra: {},
    items: { bread: onPlate.bread, apple: { ...onPlate.apple, lift: appleRide } },
    bugs: underApple(plates.apple),
    props: { cheeseCrumbs: 1, ask: 1 },
  },
  chase: {
    milo: miloStares,
    miloX: miloAsking,
    mouse: { ...mousePoints, eyeOpen: 1.2 },
    extra: {},
    items: {
      bread: onPlate.bread,
      apple: { show: 1, ...standing('apple', 604), lift: appleRide },
      // The big one is already at the flower with the cheese.
      cheese: atFlower.items.cheese,
    },
    bugs: [eatingCheese, ...underApple(604).slice(1)],
    props: { cheeseCrumbs: 1, ears: 1 },
  },
  flower: {
    milo: { ...miloRuns, rot: 0, headRot: 5, lookY: 0.5, mouthOpen: 0.4 },
    miloX: miloArrived,
    mouse: { ...mouseArms },
    extra: { x: mouseArrived },
    ...atFlower,
  },
  share: {
    milo: { ...miloHugsBread, mouth: MOUTH.smile, lookX: 0.7, lookY: 0.7, headRot: 4, eyeOpen: 1.1 },
    miloX: miloArrived,
    mouse: { ...mouseClasps },
    extra: { x: mouseArrived },
    ...atFlower,
  },
};
const scenes = picnicStory.pages.map(page => page.scene);

const spring = (seconds = 0.45) => ({ duration: seconds, ease: 'elastic.out(1.1, 0.4)' });
const round = (value: number) => Math.round(value * 100) / 100;
const about = (x: number, y: number, rot: number, sx = 1, sy = 1) =>
  `translate(${round(x)} ${round(y)}) rotate(${round(rot)}) scale(${round(sx)} ${round(sy)}) translate(${round(-x)} ${round(-y)})`;
type Voice = { at: number; length: number; then: number; foods: readonly [number, number, number] };
const voiceOf = (clip: string): Voice => ({
  then: 0,
  foods: [0, 0, 0],
  ...picnicStoryVoice[clip],
  length: picnicStoryTalk(clip),
});
// Which lines' moves go on under the next line: Milo runs on while the mouse is named.
const carries = (scene: PicnicStoryScene, line: number) => scene === 'chase' && line === 0;

class Stage {
  private milo: MiloRig;
  private mouse: MouseRig;
  private bugs: StoryBugRig[];
  private w = { ...walkRest };
  private m: MouseExtra = { ...mouseExtraRest };
  private p: Props = { ...propsRest };
  private items: Record<ItemName, Item>;
  private parts = new Map<string, SVGElement>();
  private ears: { left: SVGElement[]; right: SVGElement[] };
  private scene?: PicnicStoryScene;
  private line = -1;
  private run = 0;
  private timeline?: gsap.core.Timeline;
  private carry?: gsap.core.Timeline;
  private idle: (gsap.core.Tween | gsap.core.Timeline)[] = [];
  private inverse!: DOMMatrix;
  // Without animation each line shows the moment that tells it best, and nothing moves.
  private still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  constructor(svg: SVGSVGElement) {
    svg.querySelectorAll<SVGElement>('[data-s]').forEach(el => this.parts.set(el.dataset.s!, el));
    const mouse = this.part('mouse');
    this.milo = new MiloRig(this.part('milo'));
    this.mouse = new MouseRig(mouse);
    this.ears = {
      left: [...mouse.querySelectorAll<SVGElement>('circle[cx="43"]')],
      right: [...mouse.querySelectorAll<SVGElement>('circle[cx="91"]')],
    };
    this.bugs = bugSizes.map((size, index) => new StoryBugRig(this.part(`bug${index}`), size));
    this.items = Object.fromEntries(
      itemNames.map(name => [
        name,
        {
          el: this.part(name),
          on: 'place',
          from: { x: 0, y: 0 },
          at: { x: 0, y: 0 },
          s: { ...itemRest },
          bites: [1, 2, 3].flatMap(i => this.parts.get(`${name}-bite${i}`) ?? []),
        },
      ]),
    ) as unknown as Record<ItemName, Item>;
    if (!this.still) {
      this.idle.push(
        gsap.to(this.milo.s, { breath: 1, duration: 1.9, ease: 'sine.inOut', yoyo: true, repeat: -1 }),
        gsap.to(this.mouse.s, { breath: 1, duration: 1.3, ease: 'sine.inOut', yoyo: true, repeat: -1 }),
      );
      const blinking = (blink: () => void) => {
        const again = (): gsap.core.Tween =>
          gsap.delayedCall(2.4 + Math.random() * 2.6, () => {
            blink();
            this.idle.push(again());
          });
        this.idle.push(again());
      };
      blinking(() => this.milo.blink());
      blinking(() => this.mouse.blink());
    }
    gsap.ticker.add(this.tick);
  }
  destroy() {
    gsap.ticker.remove(this.tick);
    this.timeline?.kill();
    this.carry?.kill();
    this.idle.forEach(each => each.kill());
    gsap.killTweensOf(this.everything());
  }
  // Everything the timelines move, but the two puppets' breathing.
  private everything(): object[] {
    return [
      this.milo.s,
      this.mouse.s,
      this.w,
      this.m,
      this.p,
      ...this.bugs.map(bug => bug.s),
      ...itemNames.map(name => this.items[name].s),
    ];
  }

  // Show a line of a page. Going on to the next line, the picture carries on from where it
  // is; anything else (another page, the page told again: another `run`) starts the page
  // afresh.
  show(scene: PicnicStoryScene, line: number, run: number) {
    if (scene === this.scene && line === this.line && run === this.run) return;
    const onward = scene === this.scene && run === this.run && line > this.line;
    if (!onward) this.enter(scene);
    if (onward && carries(scene, this.line) && !this.still) this.carry = this.timeline;
    else this.timeline?.progress(1).kill();
    for (let earlier = onward ? this.line + 1 : 0; earlier < line; earlier++)
      this.play(scene, earlier).progress(1).kill();
    this.scene = scene;
    this.line = line;
    this.run = run;
    this.timeline = this.play(scene, line);
    if (this.still) this.timeline.pause().seek(this.timeline.labels.still ?? this.timeline.duration(), false);
    this.tick();
  }
  private enter(scene: PicnicStoryScene) {
    this.timeline?.kill();
    this.carry?.kill();
    this.timeline = this.carry = undefined;
    const start = starts[scene];
    this.milo.set({ ...miloWhole, talk: 0, ...start.milo });
    this.mouse.set({ ...mouseWhole, talk: 0, ...start.mouse });
    gsap.killTweensOf(this.everything().slice(2));
    Object.assign(this.w, walkRest, { x: start.miloX });
    Object.assign(this.m, mouseExtraRest, start.extra);
    Object.assign(this.p, propsRest, start.props);
    this.bugs.forEach((bug, index) => {
      const at = start.bugs?.[index];
      Object.assign(bug.s, bugRest, at ?? { show: 0, x: outside });
    });
    for (const name of itemNames) {
      const item = this.items[name];
      const { on = 'place', ...at } = start.items[name] ?? {};
      item.on = on;
      Object.assign(item.s, itemRest, at);
    }
  }
  private play(scene: PicnicStoryScene, line: number) {
    const timeline = gsap.timeline();
    const page = scenes.indexOf(scene);
    const { lines } = picnicStory.pages[page];
    const lead = (lines[line].lead ?? 0) / 1000;
    this.moves[scene][line]?.(timeline, lead, voiceOf(lines[line].clip));
    // The page's last line ends exactly where the next page begins.
    const next = scenes[page + 1];
    if (next && line === lines.length - 1) {
      const start = starts[next];
      const end = timeline.duration();
      this.milo.to(timeline, { ...miloWhole, ...start.milo }, { duration: 0.3 }, end);
      this.mouse.to(timeline, { ...mouseWhole, ...start.mouse }, { duration: 0.3 }, end);
      timeline.to(this.p, { ...propsRest, ...start.props, duration: 0.3 }, end);
      timeline.to(this.m, { ...mouseExtraRest, ...start.extra, duration: 0.3 }, end);
    }
    return timeline;
  }

  // ---------- The moves of each line ----------

  // In seconds from the moment the line is shown: `lead` is the silence before its voice,
  // `v` the times of its voice (content/picnicStory.ts).
  private moves: Record<PicnicStoryScene, ((tl: gsap.core.Timeline, lead: number, v: Voice) => void)[]> = {
    picnic: [
      // Milo shows what he has brought, the apple on his head; she cannot wait.
      (tl, _lead, v) => {
        this.M(tl, { rot: -2.5, headRot: 2 }, { duration: 0.6, ease: 'sine.inOut' }, 0.1);
        this.M(tl, { rot: 2.5, headRot: -2 }, { duration: 0.7, ease: 'sine.inOut' }, 0.7);
        this.M(tl, { rot: 0, headRot: 0 }, { duration: 0.5, ease: 'sine.inOut' }, 1.4);
        const word = v.at + v.length - 0.75;
        this.M(tl, { armLY: 190, armRY: 190, sy: 1.03, eyes: EYES.happy }, { duration: 0.2 }, word);
        this.M(tl, { armLY: 206, armRY: 206, sy: 1 }, spring(0.6), word + 0.22);
        this.O(tl, { ...mouseClasps, headRot: 8 }, { duration: 0.35 }, 0.3);
        this.hop(tl, word - 0.05, 12);
        this.hop(tl, word + 0.4, 9);
        tl.addLabel('still', 1);
      },
      // « J’ai du pain, du fromage et une pomme ! »: each thing goes down on its name.
      (tl, _lead, v) => {
        const [bread, cheese, apple] = v.foods;
        this.say(tl, 'milo', v.at, v.length);
        this.M(tl, { eyes: EYES.open, lookX: -0.45, lookY: 0.8 }, { duration: 0.25 }, 0.05);
        this.X(tl, { gx: -0.5, gy: 0.4 }, { duration: 0.2 }, bread - 0.1);
        this.O(tl, { headRot: -3 }, { duration: 0.3 }, bread - 0.1);
        this.setDown(tl, 'bread', 'L', plates.bread, bread - 0.2, breadInPaw, {
          rot: -5,
          sy: 0.88,
          sx: 1.03,
        });
        this.M(tl, { lookX: 0.5, lookY: 0.8 }, { duration: 0.2 }, cheese - 0.35);
        this.setDown(tl, 'cheese', 'R', plates.cheese, cheese - 0.2, cheeseInPaw, {
          rot: 5,
          sy: 0.88,
          sx: 1.03,
        });
        // The apple: he feels for it on his head, takes it, and it goes down in front of him.
        const take = Math.max(cheese + 0.45, apple - 0.6);
        const top = this.reach('R', { x: miloHome + 27, y: 116 }, miloHome);
        this.M(
          tl,
          { ...top, armRB: 88, frontR: 1, rot: 0, sy: 1, sx: 1, lookX: 0.15, lookY: -1 },
          { duration: 0.28, ease: 'power2.out' },
          take - 0.28,
        );
        this.hold(tl, 'apple', 'pawR', take, 0.08, appleInPaw);
        this.M(
          tl,
          { armRX: 312, armRY: 124, armRB: 22, lookX: 0.6, lookY: -0.2 },
          { duration: 0.24 },
          take + 0.06,
        );
        tl.set(this.milo.s, { frontR: 0 }, take + 0.24);
        this.setDown(tl, 'apple', 'R', plates.apple, take + 0.3, appleInPaw, { sy: 0.86, sx: 1.04 });
        this.M(tl, { lookX: 0.1, lookY: 0.9 }, { duration: 0.25 }, take + 0.35);
        const done = take + 0.95;
        this.M(
          tl,
          { ...armsRest, ...miloLooksAtMouse, eyes: EYES.happy, mouth: MOUTH.smile },
          { duration: 0.35 },
          Math.max(done, v.at + v.length),
        );
        // She claps.
        this.X(tl, { gx: 0, gy: -0.2 }, { duration: 0.2 }, done - 0.1);
        this.O(tl, { eyes: MOUSE_EYES.happy, headRot: 6 }, { duration: 0.2 }, done);
        for (let i = 0; i < 5; i++) {
          const t = done + i * 0.24;
          this.O(tl, mouseHandsOpen, { duration: 0.11, ease: 'power2.out' }, t);
          this.O(tl, mouseClasps, { duration: 0.1, ease: 'power3.in' }, t + 0.12);
        }
        this.hop(tl, done + 0.1, 10);
        this.hop(tl, done + 0.6, 10);
        tl.addLabel('still', done + 0.36);
      },
    ],
    dance: [
      // They walk away from the blanket, she first; « Je danse ! »: she starts.
      (tl, lead, v) => {
        this.M(tl, { eyes: EYES.open, mouth: MOUTH.smile }, {}, 0);
        this.turn(tl, 1, 0);
        this.O(tl, { ...mouseArms, eyes: MOUSE_EYES.open }, { duration: 0.2 }, 0);
        this.mouseWalk(tl, mouseHome, mouseDancing, 0.22, 0.88);
        this.miloWalk(tl, miloHome, miloDancing, 0.12, 4, 0.28);
        this.say(tl, 'mouse', lead + v.at, v.length);
        this.O(tl, { eyes: MOUSE_EYES.happy }, {}, lead);
        this.mouseSway(tl, mouseForward, lead - 0.05);
        this.mouseSway(tl, mouseBack, lead + 0.45);
        this.P(tl, { notes: 1 }, { duration: 0.4 }, lead + 0.1);
        this.M(tl, { ...miloLooksAtMouse, eyes: EYES.happy }, { duration: 0.3 }, lead);
        this.miloSway(tl, miloLeft, lead + 0.45);
        tl.addLabel('still', lead + 0.4);
      },
      // « Je danse ! »: so does he, and they dance on. Behind them the cheese goes: three
      // ladybirds walk in, the big one lifts one end, the small ones get under it; it
      // falls back once, then off it goes.
      (tl, _lead, v) => {
        this.say(tl, 'milo', v.at, v.length);
        this.M(tl, { lookX: -0.85, lookY: 0.2 }, { duration: 0.3 }, 0);
        const beats = 16;
        for (let i = 0; i < beats; i++) {
          this.mouseSway(tl, i % 2 ? mouseBack : mouseForward, i * 0.5);
          this.miloSway(tl, i % 2 ? miloLeft : miloRight, i * 0.5);
        }
        const x = plates.cheese;
        const [big, first, second] = this.bugs.map(bug => bug.s);
        const go = 0.1;
        [big, first, second].forEach((bug, i) => {
          tl.set(bug, { show: 1, face: 1, x: outside - 30 + [0, 66, 118][i] }, go);
          this.crawl(tl, i, x + [80, 142, 188][i], go, 1.35);
        });
        // They stand there, all three in the open, and look over at the dancers: nobody is
        // looking.
        const crew = [big, first, second];
        tl.to(crew, { rot: 7, lookX: -1, lookY: -0.6, duration: 0.15, stagger: 0.08 }, go + 1.4);
        tl.to(crew, { rot: 0, lookY: 0.3, duration: 0.15 }, go + 2.15);
        // The big one gets its back under the end of the cheese and lifts.
        const under = go + 2.3;
        this.crawl(tl, 0, x + 57, under, 0.3);
        tl.to(big, { squint: 1, sy: 0.82, duration: 0.12 }, under + 0.25);
        tl.to(big, { sy: 1.08, duration: 0.18, ease: 'back.out(2)' }, under + 0.38);
        this.I(tl, 'cheese', { rot: -13, lift: 11 }, { duration: 0.2, ease: 'back.out(2)' }, under + 0.36);
        this.crawl(tl, 1, x - 29, under + 0.3, 0.72);
        this.crawl(tl, 2, x + 9, under + 0.3, 0.8);
        // One, two… and it falls back on them.
        const heave = under + 1.2;
        tl.to(crew, { squint: 1, sy: 0.8, duration: 0.14, ease: 'power2.out' }, heave);
        tl.to(crew, { sy: 1.1, duration: 0.18, ease: 'power2.out' }, heave + 0.16);
        this.P(tl, { effort: 1 }, { duration: 0.15 }, heave + 0.16);
        this.I(
          tl,
          'cheese',
          { rot: -5, lift: cheeseRide + 5 },
          { duration: 0.18, ease: 'power2.out' },
          heave + 0.16,
        );
        this.I(tl, 'cheese', { rot: -9, lift: 9 }, { duration: 0.16, ease: 'power2.in' }, heave + 0.42);
        tl.to(crew, { sy: 0.66, duration: 0.12, ease: 'power2.in' }, heave + 0.46);
        this.P(tl, { effort: 0 }, { duration: 0.2 }, heave + 0.5);
        // … and up.
        const up = heave + 0.85;
        tl.to(crew, { sy: 1, duration: 0.3, ease: 'back.out(2.4)' }, up);
        this.I(tl, 'cheese', { rot: -6, lift: cheeseRide }, { duration: 0.3, ease: 'back.out(2.4)' }, up);
        this.P(tl, { effort: 1 }, { duration: 0.15 }, up);
        this.P(tl, { cheeseCrumbs: 1 }, { duration: 0.2 }, up);
        tl.to(crew, { face: -1, duration: 0.2, ease: 'power1.inOut' }, up + 0.28);
        const off = up + 0.52;
        const seconds = 2.8;
        this.haul(tl, 'cheese', [0, 1, 2], x, outside + 40, off, seconds);
        tl.to(crew, { squint: 0, duration: 0.01 }, off + 0.9);
        this.P(tl, { effort: 0 }, { duration: 0.3 }, off + 0.8);
        // It rocks on their backs.
        tl.to(
          this.items.cheese.s,
          { rot: 3, duration: seconds / 8, ease: 'sine.inOut', repeat: 7, yoyo: true },
          off,
        );
        tl.set(crew, { show: 0 }, off + seconds);
        this.I(tl, 'cheese', { show: 0 }, { duration: 0.01 }, off + seconds);
        this.P(tl, { notes: 0 }, { duration: 0.3 }, beats * 0.5);
        this.M(
          tl,
          { ...armsRest, x: 0, y: 0, rot: 0, footLY: 0, footL: 0, footRY: 0, footR: 0 },
          {},
          beats * 0.5,
        );
        tl.addLabel('still', off + 0.75);
      },
    ],
    gone: [
      (tl, lead, v) => {
        // Back to the blanket. « J’ai faim ! »: his eyes shut, his paws on his tummy.
        this.turn(tl, -1, 0);
        this.O(tl, { eyes: MOUSE_EYES.open }, {}, 0.1);
        this.mouseWalk(tl, mouseDancing, mouseHome, 0.24, 0.95);
        this.miloWalk(tl, miloDancing, miloHome, 0.08, 4, 0.28);
        this.M(tl, { lookX: -0.2, lookY: 0.2, headRot: 0 }, { duration: 0.3 }, 0.1);
        const hungry = lead + v.at;
        this.say(tl, 'milo', hungry, v.then - v.at - 0.25);
        this.M(tl, { ...miloTummy, eyes: EYES.happy, headRot: 4 }, { duration: 0.3 }, hungry - 0.1);
        tl.to(
          this.milo.s,
          { armLX: 134, armRX: 206, duration: 0.17, ease: 'sine.inOut', repeat: 3, yoyo: true },
          hungry + 0.22,
        );
        // He opens his eyes: the plate is empty.
        const see = lead + v.then - 0.3;
        this.M(
          tl,
          { eyes: EYES.open, eyeOpen: 1.45, lookX: 0.7, lookY: 0.95, headRot: 7, brows: 0.8 },
          { duration: 0.14, ease: 'power2.out' },
          see,
        );
        this.M(tl, { y: -13, sy: 1.05 }, { duration: 0.12, ease: 'power2.out' }, see + 0.05);
        this.M(tl, { y: 0, sy: 1 }, spring(0.5), see + 0.18);
        this.M(
          tl,
          { armRX: 290, armRY: 252, armRB: 6, palmR: 1, armLX: 48, armLY: 226, armLB: -6, palmL: 1 },
          { duration: 0.28, ease: 'back.out(1.6)' },
          see + 0.12,
        );
        this.say(tl, 'milo', lead + v.then, v.at + v.length - v.then);
        this.O(tl, { ...mouseGasps, headRot: -4 }, { duration: 0.22, ease: 'back.out(2)' }, see + 0.35);
        this.P(tl, { ears: 1 }, { duration: 0.2, ease: 'back.out(3)' }, see + 0.35);
        tl.addLabel('still', lead + v.then + 0.5);
        // He looks to the left, to the right, then under the plate.
        const end = lead + v.at + v.length;
        this.M(tl, { mouth: MOUTH.sad, brows: 1, eyeOpen: 1.2 }, { duration: 0.2 }, end);
        this.M(tl, { lookX: -0.9, lookY: 0.4, headRot: -8, rot: -2 }, { duration: 0.25 }, end + 0.05);
        this.M(tl, { lookX: 0.95, lookY: 0.2, headRot: 8, rot: 2 }, { duration: 0.35 }, end + 0.55);
        this.O(tl, { ...mouseArms, headRot: -8, eyeOpen: 1.15 }, { duration: 0.35 }, end + 0.2);
        this.X(tl, { gy: 0.7 }, { duration: 0.2 }, end + 0.2);
        this.P(tl, { ears: 0 }, { duration: 0.4 }, end + 0.2);
        const lift = end + 1.1;
        const bend = { rot: 9, sy: 0.84, sx: 1.05 };
        const low = this.reach('R', { x: plates.cheese - 45, y: 382 }, miloHome, bend);
        const high = this.reach('R', { x: plates.cheese - 36, y: 346 }, miloHome, bend);
        this.M(
          tl,
          {
            ...bend,
            ...low,
            armRB: 10,
            palmR: 0,
            ...pickArm('L', armsRest),
            palmL: 0,
            headY: 10,
            lookX: 0.9,
            lookY: 1,
          },
          { duration: 0.32 },
          lift - 0.32,
        );
        this.M(tl, high, { duration: 0.26, ease: 'power2.out' }, lift);
        this.P(tl, { plate: 1 }, { duration: 0.26, ease: 'power2.out' }, lift);
        this.M(tl, { headRot: 16, headY: 16, eyeOpen: 1.35 }, { duration: 0.3 }, lift + 0.05);
        this.M(tl, low, { duration: 0.22, ease: 'power2.in' }, lift + 1);
        this.P(tl, { plate: 0 }, { duration: 0.22, ease: 'power2.in' }, lift + 1);
        // Nothing: he straightens up, sad.
        this.M(
          tl,
          { ...armsRest, ...miloSad, rot: 0, sx: 1, headRot: 0, lookX: 0.5, lookY: 0.7, eyeOpen: 1 },
          { duration: 0.4 },
          lift + 1.3,
        );
        this.M(tl, { headX: -7 }, { duration: 0.12, ease: 'sine.inOut' }, lift + 1.45);
        this.M(tl, { headX: 7 }, { duration: 0.16, ease: 'sine.inOut' }, lift + 1.57);
        this.M(tl, { headX: 0 }, { duration: 0.14, ease: 'sine.inOut' }, lift + 1.73);
      },
    ],
    mouth: [
      // He has a suspicion: he turns to her and goes up to her. « Ouvre la bouche ! »
      (tl, lead, v) => {
        this.M(tl, { ...miloSuspects, headY: 0, sy: 1 }, { duration: 0.3 }, 0.05);
        this.miloWalk(tl, miloHome, miloAsking, 0.42, 2, 0.28);
        this.O(tl, { headRot: 5, eyeOpen: 1.3 }, { duration: 0.2 }, 0.55);
        this.X(tl, { gx: -0.4, gy: -0.7 }, { duration: 0.2 }, 0.55);
        const at = lead + v.at;
        this.say(tl, 'milo', at, v.length);
        this.M(
          tl,
          { armLX: 38, armLY: 198, armLB: -8, palmL: 1, rot: -4, eyeOpen: 0.6 },
          { duration: 0.28, ease: 'back.out(1.6)' },
          at - 0.15,
        );
        this.M(tl, { armLY: 184 }, { duration: 0.12, ease: 'power2.out' }, at + 0.4);
        this.M(tl, { armLY: 198 }, { duration: 0.2 }, at + 0.54);
        // Me? A paw on her chest.
        this.O(tl, { armNX: 52, armNY: 100, armNB: -10 }, { duration: 0.25 }, at + 0.35);
        tl.addLabel('still', at + 0.5);
      },
      // « J’ouvre la bouche ! »: wide open. He bends down and looks in: nothing.
      (tl, _lead, v) => {
        this.say(tl, 'mouse', v.at, v.length);
        this.O(tl, { ...mouseArms, headRot: 13, headY: -1 }, { duration: 0.3 }, v.at);
        this.O(tl, { mouth: MOUSE_MOUTH.open, mouthOpen: 0.8 }, {}, v.at + 0.25);
        this.O(tl, { mouthOpen: 2.1 }, { duration: 0.3, ease: 'back.out(2)' }, v.at + 0.3);
        this.O(tl, { eyes: MOUSE_EYES.shut }, {}, v.at + 0.7);
        const look = v.at + v.length - 0.35;
        this.M(tl, miloPeers, { duration: 0.5 }, look);
        this.M(tl, { headY: 14, lookY: 1.2 }, { duration: 0.35, ease: 'sine.inOut' }, look + 0.85);
        this.M(tl, { headY: 28, lookY: 2.2 }, { duration: 0.35, ease: 'sine.inOut' }, look + 1.3);
        tl.addLabel('still', look + 0.6);
        const nothing = look + 1.8;
        this.M(
          tl,
          {
            ...armsRest,
            ...miloLooksAtMouse,
            rot: 0,
            sy: 1,
            sx: 1,
            headX: 0,
            headY: 0,
            mouth: MOUTH.sad,
            eyeOpen: 1,
          },
          { duration: 0.4 },
          nothing,
        );
        this.O(
          tl,
          { mouth: MOUSE_MOUTH.smile, eyes: MOUSE_EYES.happy, headRot: 0, headY: 0, mouthOpen: 1 },
          { duration: 0.25 },
          nothing + 0.1,
        );
        this.O(tl, { eyes: MOUSE_EYES.open }, {}, nothing + 0.75);
      },
    ],
    arms: [
      // « Lève les bras ! », with a flick of his paw up.
      (tl, lead, v) => {
        const at = lead + v.at;
        this.M(tl, { eyeOpen: 0.6, brows: 1, mouth: MOUTH.shut }, { duration: 0.25 }, 0.05);
        this.say(tl, 'milo', at, v.length);
        this.M(
          tl,
          { armLX: 40, armLY: 204, armLB: -8, palmL: 1, rot: -3 },
          { duration: 0.26, ease: 'back.out(1.6)' },
          at - 0.2,
        );
        this.M(tl, { armLY: 138, armLX: 44 }, { duration: 0.16, ease: 'power2.out' }, at + 0.3);
        this.M(tl, { armLX: 58, armLY: 232, palmL: 0 }, { duration: 0.3 }, at + 0.75);
        this.O(tl, { headRot: 5, eyeOpen: 1.1 }, { duration: 0.25 }, at + 0.2);
        tl.addLabel('still', at + 0.5);
      },
      // « Je lève les bras ! »: nothing under them, nothing behind her. Behind him, two
      // ladybirds are back for the apple.
      (tl, _lead, v) => {
        this.say(tl, 'mouse', v.at, v.length);
        this.O(tl, { ...mouseArmsUp, headRot: 0 }, { duration: 0.4, ease: 'back.out(1.6)' }, v.at + 0.2);
        this.O(tl, { eyes: MOUSE_EYES.happy }, {}, v.at + 0.6);
        const look = v.at + 0.55;
        this.M(tl, { ...miloPeers, sy: 0.84, headX: -2, headY: 14, lookY: 1.2 }, { duration: 0.45 }, look);
        this.M(tl, { headY: 28, lookY: 2.2 }, { duration: 0.35 }, look + 0.55);
        const round = look + 0.95;
        this.turn(tl, 1, round, 6);
        this.turn(tl, -1, round + 0.5, 6);
        this.M(tl, { headY: 18, lookY: 1.4 }, { duration: 0.4 }, round);
        const puzzled = round + 1.0;
        this.M(
          tl,
          { ...miloPuzzled, rot: 0, sy: 1, sx: 1, headX: 0, headY: 0, eyeOpen: 1 },
          { duration: 0.4 },
          puzzled,
        );
        this.O(tl, { ...mouseShrugs, eyes: MOUSE_EYES.open }, { duration: 0.35 }, puzzled + 0.05);
        this.P(tl, { ask: 1 }, { duration: 0.35, ease: 'back.out(2.5)' }, puzzled + 0.25);
        // The small ladybirds.
        const x = plates.apple;
        const from = [outside - 60, outside - 6];
        [1, 2].forEach((index, i) => {
          tl.set(this.bugs[index].s, { show: 1, face: 1, x: from[i] }, 0.5);
          this.crawl(tl, index, x + (i ? -21 : 21), i ? 0.5 : 0.75, i ? 2.4 : 2.15);
        });
        const crew = [this.bugs[1].s, this.bugs[2].s];
        const up = 3.05;
        tl.to(crew, { face: -1, duration: 0.18 }, up);
        tl.to(crew, { sy: 0.78, squint: 1, duration: 0.12 }, up + 0.2);
        tl.to(crew, { sy: 1, duration: 0.3, ease: 'back.out(2.5)' }, up + 0.34);
        this.I(tl, 'apple', { lift: appleRide }, { duration: 0.3, ease: 'back.out(2.5)' }, up + 0.34);
        this.I(tl, 'apple', { rot: 9 }, { duration: 0.14, ease: 'sine.inOut' }, up + 0.36);
        this.I(tl, 'apple', { rot: -8 }, { duration: 0.22, ease: 'sine.inOut' }, up + 0.5);
        this.I(tl, 'apple', { rot: 0 }, { duration: 0.2, ease: 'sine.inOut' }, up + 0.72);
        tl.to(crew, { squint: 0, duration: 0.01 }, up + 0.8);
        tl.addLabel('still', up + 0.75);
        tl.set({}, {}, up + 1);
      },
    ],
    apple: [
      // Off it goes. She sees it first, and points; he turns to look.
      (tl, lead, v) => {
        const x = plates.apple;
        this.haul(tl, 'apple', [1, 2], x, 604, 0.1, 4.2);
        tl.to(this.items.apple.s, { rot: 6, duration: 0.3, ease: 'sine.inOut', repeat: 13, yoyo: true }, 0.1);
        this.P(tl, { ask: 0 }, { duration: 0.2 }, 0.45);
        this.X(tl, { gx: -0.6, gy: 0.7 }, { duration: 0.15 }, 0.35);
        this.O(tl, { ...mouseGasps, headRot: -6 }, { duration: 0.2, ease: 'back.out(2)' }, 0.5);
        this.P(tl, { ears: 1 }, { duration: 0.2, ease: 'back.out(3)' }, 0.5);
        const at = lead + v.at;
        this.hop(tl, at, 16);
        this.say(tl, 'mouse', at, v.length);
        this.O(tl, { ...mousePoints, eyeOpen: 1.25 }, { duration: 0.25, ease: 'back.out(1.8)' }, at + 0.25);
        const marche = lead + v.then;
        [0.25, 0.65].forEach(beat => {
          this.O(tl, { armNX: -24, armNY: 45 }, { duration: 0.1 }, marche + beat);
          this.O(tl, { armNX: -16, armNY: 50 }, { duration: 0.15 }, marche + beat + 0.12);
        });
        // He follows her paw: he looks at her, at the apple, and cannot believe it.
        this.M(tl, { ...armsRest, frontR: 0, ...miloLooksAtMouse, brows: 0.5 }, { duration: 0.25 }, at);
        this.M(
          tl,
          { lookX: 2, lookY: 1.6, headRot: 8, headX: 6, eyeOpen: 1.1 },
          { duration: 0.28 },
          marche + 0.1,
        );
        this.M(tl, { ...miloStares, y: -12 }, { duration: 0.16, ease: 'power2.out' }, marche + 0.5);
        this.M(tl, { y: 0 }, { duration: 0.3, ease: 'bounce.out' }, marche + 0.66);
        tl.addLabel('still', marche + 1);
        tl.set({}, {}, 4.2);
      },
    ],
    chase: [
      // Not the bread too: he snatches it up. « Milo court. »: he runs after the apple,
      // which scurries along on its legs.
      (tl, lead, v) => {
        const bend = { x: 0, rot: -6, sy: 0.82, sx: 1.05 };
        const hold = { ox: 6, oy: -10 };
        const bread = standing('bread', plates.bread);
        const paw = this.reach('L', { x: bread.x - hold.ox, y: bread.y - hold.oy }, miloAsking, bend);
        this.M(
          tl,
          { ...bend, ...paw, armLB: 0, palmL: 0, headY: 10, lookX: -0.4, lookY: 1, headRot: -3, brows: 0.8 },
          { duration: 0.28 },
          0.05,
        );
        this.hold(tl, 'bread', 'pawL', 0.34, 0.04, hold);
        const off = Math.max(0.62, lead + v.at - 0.15);
        this.M(tl, { ...miloRuns, sy: 1, sx: 1 }, { duration: 0.28, ease: 'power2.out' }, 0.38);
        this.I(tl, 'bread', { ...breadHugged }, { duration: 0.26 }, 0.38);
        this.O(tl, { ...mouseArms, headRot: 0 }, { duration: 0.3 }, 0.3);
        this.X(tl, { gx: -0.4, gy: 0 }, { duration: 0.2 }, 0.3);
        const from = miloAsking;
        this.miloRun(tl, from, miloArrived, off, 160);
        const scurry = 5.1;
        this.haul(tl, 'apple', [1, 2], 604, theirApple, 0.2, scurry);
        tl.to(
          this.items.apple.s,
          { rot: 7, duration: 0.16, ease: 'sine.inOut', repeat: 31, yoyo: true },
          0.2,
        );
        // Under the flower: they put it down beside the cheese and come out from under it.
        this.feast(tl, 0);
        const down = 0.2 + scurry + 0.02;
        const crew = [this.bugs[1].s, this.bugs[2].s];
        tl.to(crew, { sy: 0.7, duration: 0.14, ease: 'power2.in' }, down);
        this.I(tl, 'apple', { lift: 0, rot: 0 }, { duration: 0.16, ease: 'power2.in' }, down);
        tl.to(crew, { sy: 1, face: 1, duration: 0.2 }, down + 0.16);
        this.crawl(tl, 1, theirApple - 44, down + 0.2, 0.32);
        this.crawl(tl, 2, theirApple - 92, down + 0.2, 0.42);
        tl.addLabel('still', off + 0.95);
      },
      // « La souris court. »: she runs after him, all the way to the big flower.
      (tl, _lead, v) => {
        if (this.still) {
          // Without animation: both of them running, the apple ahead.
          Object.assign(this.w, { x: 560, walk: 1, run: 1, step: 2, stride: -90 });
          this.milo.set(miloRuns);
          this.mouse.set({ ...mouseRuns, walk: 1, step: 2 });
          Object.assign(this.m, { x: 380, bound: 6 });
          Object.assign(this.items.apple.s, { ...standing('apple', 800), lift: appleRide, rot: 6 });
          underApple(800).forEach((at, i) => at && Object.assign(this.bugs[i].s, at));
          tl.addLabel('still', 0);
          tl.set(this.w, { x: miloArrived, walk: 0, run: 0 }, 0.01);
          return;
        }
        const off = Math.max(0.05, v.at - 0.1);
        const seconds = 2.3;
        this.O(tl, mouseRuns, { duration: 0.2 }, off - 0.05);
        this.mouseWalk(tl, mouseHome, mouseArrived, off, seconds, 3);
        const stop = off + seconds;
        this.O(tl, { ...mouseArms, eyeOpen: 1.1 }, { duration: 0.3 }, stop + 0.05);
        this.X(tl, { gx: -0.6, gy: 0 }, { duration: 0.2 }, stop);
        tl.set({}, {}, 3.1);
      },
    ],
    flower: [
      // « Oh ! »: there is the cheese. « La coccinelle a le fromage ! »: she looks up with
      // her mouth full. They are surprised, then they smile.
      (tl, lead, v) => {
        this.feast(tl, 0, 1);
        const oh = lead + v.at;
        this.M(tl, { ...miloSurprised, y: -12, sy: 1.04 }, { duration: 0.16, ease: 'power2.out' }, oh);
        this.M(tl, { y: 0, sy: 1 }, spring(0.5), oh + 0.17);
        this.O(tl, { ...mouseGasps, y: -16 }, { duration: 0.16, ease: 'power2.out' }, oh + 0.1);
        this.O(tl, { y: 0 }, { duration: 0.2, ease: 'power2.in' }, oh + 0.28);
        this.P(tl, { ears: 1 }, { duration: 0.2, ease: 'back.out(3)' }, oh + 0.1);
        const named = lead + v.then;
        const big = this.bugs[0].s;
        tl.to(big, { sy: 1, rot: 4, lookX: -0.8, lookY: -0.5, duration: 0.2, ease: 'back.out(2)' }, named);
        this.P(tl, { shine: 1 }, { duration: 0.3, ease: 'back.out(2.5)' }, named + 0.1);
        tl.to(
          big,
          { y: onCheese + 9, duration: 0.14, ease: 'power2.out', repeat: 1, yoyo: true },
          named + 0.1,
        );
        this.I(tl, 'cheese', { rot: 3 }, { duration: 0.12, ease: 'sine.inOut' }, named + 0.36);
        this.I(tl, 'cheese', { rot: 0 }, { duration: 0.3, ease: 'sine.inOut' }, named + 0.48);
        tl.to([this.bugs[1].s, this.bugs[2].s], { lookX: -0.8, lookY: -0.8, duration: 0.2 }, named);
        this.O(tl, mousePoints, { duration: 0.25, ease: 'back.out(1.8)' }, named + 0.35);
        tl.addLabel('still', named + 0.7);
        const end = lead + v.at + v.length;
        this.P(tl, { shine: 0, ears: 0 }, { duration: 0.3 }, end + 0.1);
        // Not angry: he looks at her, she at him, and he looks at his bread.
        this.M(
          tl,
          { ...miloHugsBread, armRX: 248, armRY: 254, armRB: -7, palmR: 0, mouth: MOUTH.smile, brows: 0.3 },
          { duration: 0.4 },
          end + 0.05,
        );
        this.M(tl, { lookX: -0.9, lookY: 0.3, headRot: -5, eyeOpen: 1.05 }, { duration: 0.25 }, end + 0.15);
        this.O(tl, { ...mouseClasps, eyes: MOUSE_EYES.happy, headRot: 6 }, { duration: 0.3 }, end + 0.2);
        this.X(tl, { gy: -0.5 }, { duration: 0.2 }, end + 0.2);
        this.M(tl, { lookX: -0.2, lookY: 1, headRot: 0, headY: 4 }, { duration: 0.25 }, end + 0.8);
        tl.to(big, { rot: -8, duration: 0.3 }, end + 0.4);
      },
    ],
    share: [
      // He comes nearer and takes the bread in both paws. « Je partage. »: it breaks. Then
      // some for her, some for the ladybirds; and they bring some cheese to both of them.
      (tl, lead, v) => {
        this.feast(tl, 0, 1);
        this.miloWalk(tl, miloArrived, miloSharing, 0.05, 2, 0.3);
        this.mouseWalk(tl, mouseArrived, mouseSharing, 0.12, 0.7);
        this.M(tl, { ...miloTakesBread, headRot: 0, lookX: 0.1, lookY: 0.9 }, { duration: 0.35 }, 0.7);
        this.I(tl, 'bread', { ox: 38, oy: -6, rot: 0 }, { duration: 0.35 }, 0.7);
        const at = lead + v.at;
        this.say(tl, 'milo', at, v.length);
        this.M(tl, { sy: 0.97, brows: 0.6 }, { duration: 0.15 }, at - 0.05);
        const snap = at + v.length * 0.45;
        tl.set(this.items.bread.s, { show: 0 }, snap);
        this.putIn(tl, 'halfA', 'pawL', snap, { ox: 38 + breadMiddle.halfA, oy: -6 });
        this.putIn(tl, 'halfB', 'pawR', snap, { ox: -38 + breadMiddle.halfB, oy: -6 });
        this.putIn(tl, 'piece', 'pawR', snap, { ox: -38 + breadMiddle.piece, oy: -6 });
        tl.fromTo(
          this.p,
          { burst: 0 },
          { burst: 1, duration: 0.7, ease: 'none', immediateRender: false },
          snap,
        );
        this.M(
          tl,
          { armLX: 66, armLY: 226, armRX: 254, armRY: 226, sy: 1.02, brows: 0, eyes: EYES.happy },
          { duration: 0.22, ease: 'back.out(2)' },
          snap,
        );
        this.hop(tl, snap + 0.05, 9);
        this.O(tl, { eyes: MOUSE_EYES.happy }, {}, snap);
        tl.addLabel('still', snap + 0.35);
        // Her half: he holds it out, she takes it.
        const give = Math.max(at + v.length + 0.15, snap + 0.6);
        const half = { x: mouseSharing + 62, y: 300 };
        const out = this.reach('L', { x: half.x + 14, y: half.y + 6 }, miloSharing, { rot: -6 });
        this.M(
          tl,
          { ...out, armLB: 0, rot: -6, sy: 1, eyes: EYES.open, lookX: -0.9, lookY: 0.7, headRot: -6 },
          { duration: 0.35 },
          give,
        );
        this.O(tl, { armNX: 2, armNY: 88, armNB: -8, rot: -4 }, { duration: 0.3 }, give + 0.08);
        this.hold(tl, 'halfA', 'mouse', give + 0.42, 0.14, { ox: 5, oy: -9 });
        this.O(tl, { ...mouseHolds, rot: 0 }, { duration: 0.35 }, give + 0.6);
        this.hop(tl, give + 0.62, 9);
        this.M(tl, { ...pickArm('L', armsRest), rot: 0 }, { duration: 0.35 }, give + 0.6);
        // The ladybirds' piece: he bends down and puts it on their blanket.
        const down = give + 1.25;
        const bend = { rot: 9, sy: 0.84, sx: 1.05 };
        const low = this.reach('R', { x: pieceAt.x + 1, y: pieceAt.y + 6 }, miloSharing, bend);
        this.M(
          tl,
          { ...bend, ...low, armRB: 0, headY: 8, headRot: 6, lookX: 0.8, lookY: 1 },
          { duration: 0.42 },
          down - 0.45,
        );
        tl.set(this.items.piece.s, { x: pieceAt.x, y: pieceAt.y }, 0);
        this.hold(tl, 'piece', 'place', down, 0.05);
        this.M(tl, { ...miloHoldsPiece, rot: 0, sy: 1, sx: 1, headY: 0 }, { duration: 0.42 }, down + 0.1);
        this.I(tl, 'halfB', { ox: -12, oy: -13 }, { duration: 0.4 }, down + 0.1);
        this.M(tl, { eyes: EYES.happy, mouth: MOUTH.smile }, {}, down + 0.4);
        // The two small ones go for some cheese, and fly it over.
        const [, first, second] = this.bugs.map(bug => bug.s);
        const fetch = give + 0.25;
        tl.to([first, second], { face: -1, duration: 0.15 }, fetch);
        this.crawl(tl, 1, theirCheese - 26, fetch + 0.1, 0.85);
        this.crawl(tl, 2, theirCheese - 58, fetch + 0.1, 0.85);
        const fly = fetch + 1.3;
        this.putIn(tl, 'chunkB', 'bug1', fly - 0.2, { oy: -36, size: 0.2 });
        this.putIn(tl, 'chunkA', 'bug2', fly - 0.2, { oy: -36, size: 0.2 });
        for (const chunk of ['chunkA', 'chunkB'] as const)
          this.I(tl, chunk, { size: 1 }, { duration: 0.18, ease: 'back.out(2)' }, fly - 0.2);
        this.I(tl, 'cheese', { bites: 3 }, { duration: 0.1 }, fly - 0.2);
        tl.to([first, second], { face: 1, duration: 0.12 }, fly - 0.08);
        const milo = { x: miloSharing + 48, y: near - 262 };
        const mouse = { x: mouseSharing + 46, y: near - 300 };
        this.fly(tl, 1, { x: milo.x + 18, y: near - 236 }, fly, 0.85, 12);
        // Over Milo's head, not across his face.
        const late = fly + 1.35;
        this.fly(tl, 2, { x: mouse.x + 12, y: near - 268 }, fly, 1.35, 200);
        this.M(
          tl,
          { eyes: EYES.open, lookX: 0.85, lookY: 0, headRot: 3, eyeOpen: 1.2 },
          { duration: 0.25 },
          fly + 0.1,
        );
        this.X(tl, { gx: -0.5, gy: -0.5 }, { duration: 0.2 }, fly + 0.2);
        this.O(tl, { eyes: MOUSE_EYES.open, headRot: 6, eyeOpen: 1.25 }, { duration: 0.2 }, fly + 0.1);
        this.hold(tl, 'chunkB', 'halfB', fly + 0.85, 0.12, { ox: 1, oy: -19 });
        this.hold(tl, 'chunkA', 'halfA', late, 0.12, { ox: 3, oy: -21 });
        this.M(tl, { eyes: EYES.happy, eyeOpen: 1, lookX: 0.4, lookY: 0.5 }, { duration: 0.2 }, fly + 1);
        this.O(tl, { eyes: MOUSE_EYES.happy }, {}, late + 0.12);
        this.hop(tl, late + 0.12, 11);
        // Back to their bread.
        this.fly(tl, 1, { x: theirs.piece + 46, y: 0 }, fly + 1.12, 0.65, 30);
        this.fly(tl, 2, { x: theirs.piece - 44, y: 0 }, late + 0.2, 0.65, 40);
        tl.to(first, { face: 1, duration: 0.12 }, fly + 1.8);
        tl.to(second, { face: -1, duration: 0.12 }, late + 0.88);
      },
      // « Miam, miam ! »: everyone eats, and there they stay, together under the flower.
      (tl, _lead, v) => {
        this.feast(tl, 0, 5);
        this.say(tl, 'mouse', v.at, v.length);
        this.O(tl, { headRot: 6, eyes: MOUSE_EYES.happy }, { duration: 0.2 }, 0);
        tl.to([this.bugs[1].s, this.bugs[2].s], { rot: 0, lookY: 0.4, duration: 0.1 }, 0);
        // The small ones nibble from both sides.
        [1, 2].forEach(index =>
          tl.to(
            this.bugs[index].s,
            { sy: 0.88, duration: 0.17, ease: 'sine.inOut', repeat: 25, yoyo: true },
            0.1 + index * 0.08,
          ),
        );
        // Milo takes two bites, she takes two, and they chew.
        const bites = [0.25, 2.15];
        bites.forEach((at, i) => {
          this.M(tl, { ...miloEats, eyes: EYES.happy }, { duration: 0.32 }, at);
          this.I(tl, 'halfB', { ox: -25, oy: -12 }, { duration: 0.32 }, at);
          this.M(tl, { mouth: MOUTH.oh, mouthOpen: 0.9 }, { duration: 0.12 }, at + 0.2);
          tl.set(this.items.halfB.s, { bites: i + 1 }, at + 0.42);
          this.M(tl, { mouth: MOUTH.smile }, {}, at + 0.44);
          this.M(tl, miloHoldsPiece, { duration: 0.35 }, at + 0.55);
          this.I(tl, 'halfB', { ox: -12, oy: -13 }, { duration: 0.35 }, at + 0.55);
          tl.to(
            this.milo.s,
            { headY: 3, talk: 0.45, duration: 0.14, ease: 'sine.inOut', repeat: 7, yoyo: true },
            at + 0.7,
          );
          tl.to(this.milo.s, { talk: 0, headY: 0, duration: 0.1 }, at + 1.85);
        });
        const hers = [v.at + v.length + 0.1, v.at + v.length + 1.9];
        hers.forEach((at, i) => {
          this.O(tl, { ...mouseEats, headRot: 0 }, { duration: 0.28 }, at);
          tl.set(this.items.halfA.s, { bites: i + 1 }, at + 0.34);
          this.O(tl, mouseHolds, { duration: 0.3 }, at + 0.5);
          tl.to(
            this.mouse.s,
            { headY: 2.5, talk: 0.45, duration: 0.12, ease: 'sine.inOut', repeat: 7, yoyo: true },
            at + 0.6,
          );
          tl.to(this.mouse.s, { talk: 0, headY: 0, duration: 0.1 }, at + 1.6);
        });
        // The end: they look at each other, happy.
        const end = Math.max(4.3, hers[1] + 1.8);
        this.M(tl, { ...miloWarm, headRot: -3, lookX: -0.4 }, { duration: 0.5 }, end);
        this.O(tl, { headRot: 7 }, { duration: 0.4 }, end);
        tl.to(this.p, { flower: 4, duration: 0.5, ease: 'sine.inOut', repeat: 5, yoyo: true }, end);
        tl.addLabel('still', end + 0.5);
      },
    ],
  };

  // ---------- Moves used on several pages ----------

  // The big ladybird eats the cheese it stands on, for `rounds` rounds of 1.4 s.
  private feast(tl: gsap.core.Timeline, at: number, rounds = 4) {
    const big = this.bugs[0].s;
    for (let i = 0; i < rounds; i++) {
      const t = at + i * 1.4;
      tl.to(big, { rot: -17, lookY: 0.6, duration: 0.2, ease: 'power2.in' }, t);
      tl.to(big, { rot: -8, duration: 0.2, ease: 'power2.out' }, t + 0.24);
      tl.to(big, { sy: 0.92, duration: 0.11, ease: 'sine.inOut', repeat: 5, yoyo: true }, t + 0.5);
    }
  }
  // Someone speaks: the mouth moves for as long as the voice.
  private say(tl: gsap.core.Timeline, who: 'milo' | 'mouse', at: number, seconds: number) {
    tl.add(this[who].talk(Math.max(0.2, seconds)), at);
  }
  // A food goes to a new holder over `seconds`, from wherever it is.
  private hold(
    tl: gsap.core.Timeline,
    name: ItemName,
    on: Holder,
    at: number,
    seconds: number,
    to: Partial<ItemState> = {},
  ) {
    const item = this.items[name];
    tl.call(
      () => {
        item.from = { ...item.at };
        item.on = on;
        Object.assign(item.s, { along: 0 }, to);
      },
      [],
      at,
    );
    tl.fromTo(
      item.s,
      { along: 0 },
      { along: 1, duration: seconds, ease: 'power1.inOut', immediateRender: false },
      at,
    );
  }
  // A food appears in its holder's hand, at once.
  private putIn(tl: gsap.core.Timeline, name: ItemName, on: Holder, at: number, to: Partial<ItemState>) {
    const item = this.items[name];
    tl.call(() => void (item.on = on), [], at);
    tl.set(item.s, { show: 1, along: 1, ...to }, at);
  }
  // Milo puts down on its plate what a paw holds: he bends, his paw goes to the plate, lets
  // go, and comes back.
  private setDown(
    tl: gsap.core.Timeline,
    name: 'bread' | 'cheese' | 'apple',
    side: 'L' | 'R',
    x: number,
    at: number,
    held: { ox: number; oy: number },
    bend: MiloPose,
  ) {
    const place = standing(name, x);
    const paw = this.reach(side, { x: place.x - held.ox, y: place.y - held.oy }, miloHome, bend);
    this.M(tl, { ...bend, ...paw, headY: 5 }, { duration: 0.34, ease: 'power2.inOut' }, at);
    tl.set(this.items[name].s, { x: place.x, y: place.y }, 0);
    this.hold(tl, name, 'place', at + 0.34, 0.04);
    this.M(
      tl,
      { rot: 0, sy: 1, sx: 1, headY: 0, ...pickArm(side, armsRest) },
      { duration: 0.32, ease: 'power2.inOut' },
      at + 0.42,
    );
  }
  // Which numbers put a paw at `world`, when he stands at `x` and is bent as `body`.
  private reach(side: 'L' | 'R', world: Pt, x: number, body: MiloPose = {}): MiloPose {
    const at = { x: x - 160 * miloScale, y: grass - miloFeet * miloScale };
    const local = miloLocal({ ...miloRest, ...body }, world, at, miloScale);
    return { [`arm${side}X`]: Math.round(local.x), [`arm${side}Y`]: Math.round(local.y) };
  }
  // A ladybird walks along the ground.
  private crawl(tl: gsap.core.Timeline, index: number, to: number, at: number, seconds: number) {
    const bug = this.bugs[index].s;
    tl.set(bug, { walk: 1 }, at);
    tl.to(bug, { x: to, duration: seconds, ease: 'sine.inOut' }, at);
    tl.to(bug, { step: `+=${Math.max(2, Math.round(seconds * 9))}`, duration: seconds, ease: 'none' }, at);
    tl.set(bug, { walk: 0 }, at + seconds);
  }
  // Ladybirds carry a food from one place to another: all of them and the food go at the
  // same pace, so that it stays on their backs.
  private haul(
    tl: gsap.core.Timeline,
    name: ItemName,
    crew: number[],
    from: number,
    to: number,
    at: number,
    seconds: number,
  ) {
    const distance = to - from;
    const item = this.items[name].s;
    tl.to(item, { x: to, duration: seconds, ease: 'sine.inOut' }, at);
    // The food jogs up and down with their steps.
    tl.to(
      item,
      {
        lift: '+=2.5',
        duration: 0.12,
        ease: 'sine.inOut',
        repeat: 2 * Math.round(seconds / 0.24) - 1,
        yoyo: true,
      },
      at,
    );
    for (const index of crew) {
      const bug = this.bugs[index].s;
      tl.set(bug, { walk: 1 }, at);
      tl.to(bug, { x: `+=${distance}`, duration: seconds, ease: 'sine.inOut' }, at);
      tl.to(bug, { step: `+=${Math.round(seconds * 8)}`, duration: seconds, ease: 'none' }, at);
      tl.set(bug, { walk: 0 }, at + seconds);
    }
  }
  // A ladybird flies to a place, `y` above the ground.
  private fly(tl: gsap.core.Timeline, index: number, to: Pt, at: number, seconds: number, hop: number) {
    const bug = this.bugs[index].s;
    tl.to(bug, { open: 1, duration: 0.12, ease: 'power1.out' }, at);
    tl.to(bug, { x: to.x, duration: seconds, ease: 'sine.inOut' }, at);
    tl.to(bug, { y: Math.max(to.y, 0) + hop, duration: seconds * 0.55, ease: 'sine.out' }, at);
    tl.to(bug, { y: to.y, duration: seconds * 0.45, ease: 'sine.in' }, at + seconds * 0.55);
    if (to.y === 0) {
      tl.to(bug, { open: 0, duration: 0.14 }, at + seconds);
      tl.to(bug, { sy: 0.75, duration: 0.06 }, at + seconds);
      tl.to(bug, { sy: 1, ...spring(0.35) }, at + seconds + 0.06);
    }
  }

  // Shorthands: a move of Milo's, of the mouse's, of what is moved around her, of a food,
  // of the props.
  private M(tl: gsap.core.Timeline, pose: MiloPose, vars: gsap.TweenVars, at: number) {
    this.milo.to(tl, pose, vars, at);
  }
  private O(tl: gsap.core.Timeline, pose: MousePose, vars: gsap.TweenVars, at: number) {
    this.mouse.to(tl, pose, vars, at);
  }
  private X(tl: gsap.core.Timeline, extra: Partial<MouseExtra>, vars: gsap.TweenVars, at: number) {
    tl.to(this.m, { duration: 0.3, ease: 'power2.inOut', ...extra, ...vars }, at);
  }
  private I(
    tl: gsap.core.Timeline,
    name: ItemName,
    state: Partial<ItemState>,
    vars: gsap.TweenVars,
    at: number,
  ) {
    tl.to(this.items[name].s, { ...state, ...vars }, at);
  }
  private P(tl: gsap.core.Timeline, props: Partial<Props>, vars: gsap.TweenVars, at: number) {
    tl.to(this.p, { ...props, ...vars }, at);
  }
  private hop(tl: gsap.core.Timeline, at: number, height = 12) {
    this.O(tl, { y: -height, sy: 1.06 }, { duration: 0.14, ease: 'power2.out' }, at);
    this.O(tl, { y: 0, sy: 0.94 }, { duration: 0.14, ease: 'power2.in' }, at + 0.14);
    this.O(tl, { sy: 1 }, spring(0.3), at + 0.28);
  }
  // She turns round to face the other way (1: left, −1: right), with a little hop.
  private turn(tl: gsap.core.Timeline, face: 1 | -1, at: number, height = 8) {
    this.X(tl, { face }, { duration: 0.24, ease: 'power2.inOut' }, at);
    this.O(tl, { y: -height }, { duration: 0.12, ease: 'power2.out' }, at);
    this.O(tl, { y: 0 }, { duration: 0.12, ease: 'power2.in' }, at + 0.12);
  }
  // She walks or runs (`gait` above 1: longer strides, a bounce off the ground) from one
  // place to another. She moves on by one stride a step, so that no foot slides.
  private mouseWalk(tl: gsap.core.Timeline, from: number, to: number, at: number, seconds: number, gait = 1) {
    const distance = Math.abs(to - from);
    const steps = Math.max(1, Math.round(distance / (mouseStride * gait * mouseScale)));
    const walk = distance / (steps * mouseStride * mouseScale);
    const end = at + seconds;
    tl.set(this.mouse.s, { step: 0.5 }, at);
    tl.to(this.mouse.s, { walk, duration: 0.06, ease: 'power1.out' }, at);
    tl.fromTo(
      this.mouse.s,
      { step: 0.5 },
      { step: steps + 0.5, duration: seconds, ease: 'none', immediateRender: false },
      at,
    );
    tl.fromTo(this.m, { x: from }, { x: to, duration: seconds, ease: 'none', immediateRender: false }, at);
    if (gait > 1) {
      tl.to(this.m, { bound: 9, duration: 0.1 }, at);
      tl.to(this.m, { bound: 0, duration: 0.1 }, end - 0.05);
    }
    tl.to(this.mouse.s, { walk: 0, duration: 0.18, ease: 'power2.out' }, end);
    // Into the stop, and back.
    this.O(tl, { rot: -5 }, { duration: 0.14, ease: 'power2.out' }, end);
    this.O(tl, { rot: 0 }, { duration: 0.5, ease: 'elastic.out(1.1, 0.45)' }, end + 0.14);
  }
  // Milo walks from one place to another in `steps` steps: his feet start and end under
  // him, mid-stride, so that none slides.
  private miloWalk(
    tl: gsap.core.Timeline,
    from: number,
    to: number,
    at: number,
    steps: number,
    step: number,
  ) {
    const stride = (from - to) / miloScale / steps;
    const end = at + steps * step;
    tl.set(this.w, { stride, step: 0.5, x: from }, at);
    tl.to(this.w, { walk: 1, duration: 0.08 }, at);
    tl.to(this.w, { step: steps + 0.5, x: to, duration: steps * step, ease: 'none' }, at);
    tl.to(this.w, { walk: 0, duration: 0.2, ease: 'power2.out' }, end);
    this.M(tl, { sy: 0.95, sx: 1.03 }, { duration: 0.1, ease: 'power2.out' }, end + 0.05);
    this.M(tl, { sy: 1, sx: 1 }, spring(0.45), end + 0.15);
  }
  // And runs: longer steps, both feet off the ground between them, and a skid to a stop.
  private miloRun(tl: gsap.core.Timeline, from: number, to: number, at: number, speed: number) {
    const distance = Math.abs(to - from);
    const steps = Math.round(distance / 45);
    const stride = (from - to) / miloScale / steps;
    const seconds = distance / speed;
    const end = at + seconds;
    tl.set(this.w, { stride, step: 0.5 }, at);
    tl.to(this.w, { walk: 1, run: 1, duration: 0.12 }, at);
    tl.fromTo(
      this.w,
      { step: 0.5, x: from },
      { step: steps + 0.5, x: to, duration: seconds, ease: 'none', immediateRender: false },
      at,
    );
    tl.to(this.w, { walk: 0, run: 0, duration: 0.2, ease: 'power2.out' }, end);
    this.M(tl, { rot: -7, sy: 0.93, sx: 1.04 }, { duration: 0.16, ease: 'power2.out' }, end);
    this.M(tl, { rot: 0, sy: 1, sx: 1, lookY: 0.5 }, spring(0.6), end + 0.18);
  }
  // One sway of the garden's dance, on a beat of half a second: the arms lead, the body
  // leans, the head tips a moment later, a foot taps down and the other comes up.
  private miloSway(tl: gsap.core.Timeline, to: MiloPose, at: number) {
    const s = this.milo.s;
    const beat = 0.5;
    const pick = (names: (keyof MiloPose)[]) => Object.fromEntries(names.map(name => [name, to[name]]));
    tl.to(
      s,
      {
        ...pick(['armLX', 'armLY', 'armLB', 'palmL', 'armRX', 'armRY', 'armRB', 'palmR']),
        duration: beat * 0.84,
        ease: 'power2.inOut',
      },
      at,
    )
      .to(s, { ...pick(['x', 'rot']), duration: beat, ease: 'sine.inOut' }, at)
      .to(s, { ...pick(['headRot']), duration: beat - 0.05, ease: 'sine.inOut' }, at + 0.05)
      .to(s, { ...pick(['footLY', 'footL', 'footRY', 'footR']), duration: beat, ease: 'sine.inOut' }, at)
      .to(s, { y: 0, sy: 0.93, sx: 1.04, duration: beat * 0.45, ease: 'power2.in' }, at)
      .to(s, { y: -4, sy: 1, sx: 1, duration: beat * 0.55, ease: 'power2.out' }, at + beat * 0.45);
  }
  private mouseSway(tl: gsap.core.Timeline, to: MousePose, at: number) {
    const s = this.mouse.s;
    const beat = 0.5;
    const { headRot, armNX, armNY, armNB, armFX, armFY, armFB, ...body } = to;
    tl.to(s, { armNX, armNY, armNB, armFX, armFY, armFB, duration: beat * 0.84, ease: 'power2.inOut' }, at)
      .to(s, { ...body, duration: beat, ease: 'sine.inOut' }, at)
      .to(s, { headRot, duration: beat - 0.05, ease: 'sine.inOut' }, at + 0.05)
      .to(s, { y: 0, sy: 0.93, sx: 1.04, duration: beat * 0.45, ease: 'power2.in' }, at)
      .to(s, { y: -5, sy: 1, sx: 1, duration: beat * 0.55, ease: 'power2.out' }, at + beat * 0.45);
  }

  // ---------- Every frame ----------

  private part(name: string) {
    return this.parts.get(name)!;
  }
  // Where a point of an element is now, along the garden.
  private local(el: Element, x: number, y: number): Pt & { rot: number } {
    const matrix = this.inverse.multiply((el as SVGGraphicsElement).getScreenCTM()!);
    const point = new DOMPoint(x, y).matrixTransform(matrix);
    return { x: point.x, y: point.y, rot: (Math.atan2(matrix.b, matrix.a) * 180) / Math.PI };
  }
  private inMouse(name: string) {
    return this.part('mouse').querySelector(`[data-p="${name}"]`)!;
  }
  private inMilo(name: string) {
    return this.part('milo').querySelector(`[data-p="${name}"]`)!;
  }
  // Where a food is, by what holds it.
  private held(item: Item): Pt & { rot: number } {
    const { s, on } = item;
    if (on === 'place') return { x: s.x, y: s.y - s.lift, rot: 0 };
    if (on === 'pawL' || on === 'pawR') {
      const paw = this.local(this.inMilo(on), 0, 0);
      return { x: paw.x + s.ox, y: paw.y + s.oy, rot: 0 };
    }
    if (on === 'head') {
      const top = this.local(this.milo.anchor('head'), 0, 0);
      const lean = (top.rot * Math.PI) / 180;
      return { x: top.x - Math.sin(lean) * s.oy, y: top.y + Math.cos(lean) * s.oy, rot: top.rot };
    }
    if (on === 'mouse') {
      const hand = this.local(this.inMouse('handN'), 0, 0);
      return { x: hand.x + s.ox, y: hand.y + s.oy, rot: 0 };
    }
    if (on === 'bug1' || on === 'bug2') {
      const bug = this.bugs[on === 'bug1' ? 1 : 2].s;
      return { x: bug.x, y: near - bug.y + s.oy, rot: 0 };
    }
    const under = this.items[on].at;
    return { x: under.x + s.ox, y: under.y + s.oy, rot: 0 };
  }
  // The puppets take their pose, then whatever they hold is put where they are.
  private tick = () => {
    const world = this.part('world') as SVGGraphicsElement;
    const { p } = this;
    if (this.scene === 'chase') p.cam = following(this.items.apple.s.x);
    world.setAttribute('transform', `translate(${round(-p.cam)} 0)`);
    const screen = world.getScreenCTM();
    if (!screen) return;
    this.inverse = screen.inverse();
    const time = this.still ? 0 : gsap.ticker.time;
    this.part('clouds').setAttribute('transform', `translate(${round(-p.cam * skyPace)} 0)`);
    this.part('hills').setAttribute('transform', `translate(${round(-p.cam * hillsPace)} 0)`);
    this.drawMilo();
    this.drawMouse(time);
    this.bugs.forEach((bug, index) => {
      bug.render(near, time);
      const shadow = this.part(`bug${index}-shadow`);
      const { x, y, show, face } = bug.s;
      const high = index === 0 && y > 20 && x > flowerAway ? 0 : 1 - Math.min(0.7, y / 120);
      shadow.setAttribute('cx', String(round(x + 2 * face)));
      shadow.setAttribute('rx', String(round(16 * bugSizes[index] * Math.max(0.3, high))));
      shadow.setAttribute('opacity', String(show > 0 ? round(0.28 * high) : 0));
    });
    for (const name of itemNames) this.drawItem(name);
    // The paws that hold a food, over it.
    for (const side of ['L', 'R'] as const) {
      const holds =
        itemNames.some(name => this.items[name].s.show > 0.5 && this.items[name].on === `paw${side}`) ||
        (side === 'R' && p.plate > 0.02);
      const paw = this.part(`grip${side}`);
      paw.setAttribute('display', holds ? 'inline' : 'none');
      if (holds) {
        const at = this.local(this.inMilo(`paw${side}`), 0, 0);
        paw.setAttribute('transform', `translate(${round(at.x)} ${round(at.y)}) scale(${miloScale})`);
      }
    }
    for (const [name, arm] of [
      ['handNear', 'armN'],
      ['handFar', 'armF'],
    ]) {
      // An arm is drawn « M shoulder Q bend hand ».
      const [x, y] = this.inMouse(arm).getAttribute('d')!.split(/[MQ ]/).slice(-2).map(Number);
      const at = this.local(this.inMouse('body'), x, y);
      this.part(name).setAttribute(
        'transform',
        `translate(${round(at.x)} ${round(at.y)}) scale(${mouseScale})`,
      );
    }
    this.drawMarks(time);
  };
  private drawItem(name: ItemName) {
    const item = this.items[name];
    const { s } = item;
    const target = this.held(item);
    const k = s.along;
    const at =
      k >= 1
        ? target
        : {
            x: item.from.x + (target.x - item.from.x) * k,
            y: item.from.y + (target.y - item.from.y) * k,
          };
    item.at = { x: at.x, y: at.y };
    item.el.setAttribute('display', s.show > 0.5 ? 'inline' : 'none');
    if (s.show <= 0.5) return;
    item.el.setAttribute(
      'transform',
      `translate(${round(at.x)} ${round(at.y)}) rotate(${round(s.rot + target.rot * k)}) scale(${round(s.size)})`,
    );
    item.bites.forEach((bite, index) =>
      bite.setAttribute(
        'r',
        String(round((biteSize[name] ?? 0) * Math.max(0, Math.min(1, s.bites - index)))),
      ),
    );
  }
  private drawMilo() {
    const { w } = this;
    const s = this.milo.s;
    // His walk: he rises over the foot on the grass and leans onto it, his head stays
    // upright and his paws swing; running, he bounces off the ground, his free paw
    // pumping. All this is laid over his pose for this frame only.
    const up = Math.abs(Math.sin(Math.PI * w.step)) * w.walk;
    const off = (1 - Math.abs(Math.sin(Math.PI * w.step))) * w.run;
    const swing = Math.sin(Math.PI * w.step) * w.walk;
    const bounce = up * 6 * (1 - w.run) + off * 20;
    const add: MiloPose = {
      y: -bounce,
      rot: -swing * 3,
      headRot: swing * 2.5,
      armLX: -swing * 7 * (1 - w.run),
      armRX: -swing * 7 - swing * 9 * w.run,
      armLY: -swing * 7 * (1 - w.run),
      armRY: swing * 7 + swing * 18 * w.run,
    };
    const keys = Object.keys(add) as (keyof MiloPose)[];
    keys.forEach(key => ((s[key] as number) += add[key]!));
    this.milo.render();
    keys.forEach(key => ((s[key] as number) -= add[key]!));
    if (w.walk > 0.001) {
      const lean = (-swing * 3 * Math.PI) / 180;
      [
        ['footL', 105, 0],
        ['footR', 218, 1],
      ].forEach(([name, restX, phase]) => {
        const cycle = (((w.step + (phase as number)) % 2) + 2) % 2;
        const planted = cycle < 1;
        const along = planted ? cycle : cycle - 1;
        const x = (planted ? -0.5 + along : 0.5 - along) * w.stride * w.walk;
        const lift = planted ? 0 : Math.sin(Math.PI * along) * (16 + 16 * w.run) * w.walk;
        // A foot on the grass stays on it while his body rises and leans.
        const y = up * 6 * (1 - w.run) - lift - ((restX as number) - 160) * Math.sin(lean);
        const foot = this.inMilo(name as string);
        foot.setAttribute(
          'transform',
          `translate(${round(x)} ${round(y)}) ${foot.getAttribute('transform')}`,
        );
      });
    }
    this.part('miloAt').setAttribute(
      'transform',
      `translate(${round(w.x - 160 * miloScale)} ${round(grass - miloFeet * miloScale)}) scale(${miloScale})`,
    );
    const high = (Math.max(0, -s.y) + off * 20) * miloScale;
    const close = 1 - 0.5 * Math.min(1, high / 50);
    const shadow = this.part('miloShadow');
    shadow.setAttribute('cx', String(round(w.x + s.x * miloScale)));
    shadow.setAttribute('rx', String(round(72 * close * s.sx)));
    shadow.setAttribute('opacity', String(round(0.35 * (0.4 + 0.6 * close))));
  }
  private drawMouse(time: number) {
    const { m, p } = this;
    const s = this.mouse.s;
    const bound = (1 - Math.abs(Math.sin(Math.PI * s.step))) * m.bound;
    const face = Math.abs(m.face) < 0.04 ? 0.04 * Math.sign(m.face || 1) : m.face;
    this.part('mouseAt').setAttribute(
      'transform',
      `translate(${round(m.x)} ${round(grass - bound)}) scale(${round(face * mouseScale)} ${mouseScale}) translate(-76 -${mouseFeet})`,
    );
    this.mouse.render(time);
    // Her eye looks about, inside her head.
    const gaze = `translate(${round(m.gx * 3)} ${round(m.gy * 3)})`;
    const eye = this.inMouse('eyeOpen');
    if (s.eyes === MOUSE_EYES.open)
      eye.setAttribute('transform', `${gaze} ${about(50, 50, 0, 1, Math.max(0.08, s.eyeOpen))}`);
    // Her ears: up when she is surprised.
    const turn = p.ears * 12;
    const ear = (circles: SVGElement[], angle: number, x: number) =>
      circles.forEach(circle =>
        circle.setAttribute(
          'transform',
          `translate(0 ${round(-p.ears * 5)}) rotate(${round(angle)} ${x} 37)`,
        ),
      );
    ear(this.ears.left, turn, 54);
    ear(this.ears.right, -turn, 80);
    const height = bound + Math.max(0, -s.y) * mouseScale;
    const close = 1 - 0.5 * Math.min(1, height / 50);
    const shadow = this.part('mouseShadow');
    shadow.setAttribute('cx', String(round(m.x + s.x * mouseScale * face)));
    shadow.setAttribute('rx', String(round(31 * close)));
    shadow.setAttribute('opacity', String(round(0.4 * (0.4 + 0.6 * close))));
  }
  // The marks that are nobody's: music, « ? », drops of effort, crumbs, lines of surprise.
  private drawMarks(time: number) {
    const { p, w, m, items } = this;
    [0, 1, 2, 3].forEach(index => {
      const rise = (this.still ? 0.45 : time * 0.45 + index / 4) % 1;
      const who = index % 2 ? w.x + 62 : m.x - 44;
      const top = index % 2 ? 150 : 236;
      const x = who + (index > 1 ? 34 : 0) + Math.sin(rise * 6 + index) * 6;
      const note = this.part(`note${index}`);
      note.setAttribute('transform', `translate(${round(x)} ${round(top - rise * 52)}) scale(.95)`);
      note.setAttribute('opacity', String(round(p.notes * Math.min(1, Math.sin(Math.PI * rise) * 1.7))));
    });
    const ask = Math.max(0, p.ask);
    const milo = this.local(this.milo.anchor('head'), 0, 0);
    this.part('askMilo').setAttribute(
      'transform',
      `translate(${round(milo.x - 70)} ${round(milo.y + 6)}) scale(${round(ask)})`,
    );
    this.part('askMouse').setAttribute(
      'transform',
      `translate(${round(m.x - 8)} ${round(grass - 134)}) scale(${round(ask * 0.85)})`,
    );
    const cheese = items.cheese.at;
    const effort = this.part('effort');
    effort.setAttribute('opacity', String(round(Math.min(1, p.effort))));
    effort.setAttribute(
      'transform',
      `translate(${round(cheese.x)} ${round(cheese.y - 40)}) scale(${round(0.7 + 0.3 * p.effort)})`,
    );
    const shine = this.part('shine');
    shine.setAttribute('opacity', String(round(Math.min(1, p.shine))));
    const beat = this.still ? 1 : 1 + 0.05 * Math.sin(time * 7);
    shine.setAttribute(
      'transform',
      `translate(${round(cheese.x)} ${round(cheese.y - 30)}) scale(${round((0.7 + 0.3 * p.shine) * beat)})`,
    );
    this.part('cheese-crumbs').setAttribute('opacity', String(round(p.cheeseCrumbs)));
    this.part('plate').setAttribute(
      'transform',
      `translate(${plates.cheese} ${near - 2}) translate(48 0) rotate(${round(p.plate * 24)}) translate(-48 0)`,
    );
    const crumbs = this.part('snap');
    const flying = p.burst > 0 && p.burst < 1;
    crumbs.setAttribute('opacity', flying ? String(round(1 - p.burst ** 3)) : '0');
    if (flying)
      [...crumbs.children].forEach((crumb, index) => {
        const way = index - 2.5;
        const x = w.x + way * 14 * p.burst;
        const y = grass - 72 - 40 * p.burst * (1 + (index % 2) * 0.5) + 110 * p.burst ** 2;
        crumb.setAttribute('transform', `translate(${round(x)} ${round(y)})`);
      });
    this.part('flowerHead').setAttribute(
      'transform',
      `rotate(${round(p.flower + (this.still ? 0 : 1.4 * Math.sin(time * 1.1)))})`,
    );
  }
}
// The numbers of one arm of a pose.
function pickArm(side: 'L' | 'R', pose: MiloPose): MiloPose {
  const names = [`arm${side}X`, `arm${side}Y`, `arm${side}B`, `palm${side}`] as (keyof MiloPose)[];
  return Object.fromEntries(names.map(name => [name, pose[name]]));
}

function Note() {
  return (
    <>
      <path d="M0 0v-24l16-4v22" fill="none" stroke="#365878" strokeWidth="3.4" strokeLinejoin="round" />
      <ellipse cx="-5" cy="1" rx="6.5" ry="5" fill="#365878" transform="rotate(-18 -5 1)" />
      <ellipse cx="11" cy="-4" rx="6.5" ry="5" fill="#365878" transform="rotate(-18 11 -4)" />
    </>
  );
}
function Ask({ name }: { name: string }) {
  return (
    <text
      data-s={name}
      textAnchor="middle"
      fontSize="52"
      fontFamily="Delius, cursive"
      fontWeight="700"
      fill="#365878"
      stroke="#fffdf6"
      strokeWidth="7"
      strokeLinejoin="round"
      paintOrder="stroke"
      transform="scale(0)"
    >
      ?
    </text>
  );
}

// One picture of the story: a page, and the line being said on it.
export function PicnicStoryPicture({
  scene,
  line,
  run = 0,
}: {
  scene: PicnicStoryScene;
  line: number;
  run?: number;
}) {
  const svg = useRef<SVGSVGElement>(null);
  const stage = useRef<Stage | null>(null);
  useLayoutEffect(() => {
    const made = new Stage(svg.current!);
    stage.current = made;
    return () => {
      made.destroy();
      stage.current = null;
    };
  }, []);
  useLayoutEffect(() => stage.current?.show(scene, line, run), [scene, line, run]);
  return (
    <div className="story-scene-frame">
      <svg ref={svg} viewBox="-80 0 800 400" role="img" aria-label={sceneLabels[scene]}>
        <Sky />
        <g data-s="clouds">
          <Clouds />
        </g>
        <g data-s="hills">
          <Hills />
        </g>
        <g data-s="world">
          <Ground />
          <g transform={`translate(${flowerAway + 546} 360) scale(3.5)`}>
            <Flower />
          </g>
          <Blanket left={228} right={590} top={350} bottom={398} />
          <Blanket {...theirs} top={354} bottom={398} columns={5} inset={20} />
          <ellipse data-s="miloShadow" cy={grass + 1} ry="7" fill="#4d6b48" opacity=".35" />
          <ellipse data-s="mouseShadow" cy={grass + 1} ry="4.5" fill="#4d6b48" opacity=".4" />
          <g data-s="miloAt">
            <g data-s="milo">
              <MiloPuppet />
            </g>
          </g>
          <g data-s="mouseAt">
            <g data-s="mouse">
              <MousePuppet />
            </g>
          </g>
          {(['bread', 'apple'] as const).map(food => (
            <g key={food} transform={`translate(${plates[food]} ${near - 2})`}>
              <Plate name={food} />
            </g>
          ))}
          <g data-s="plate">
            <Plate name="cheese" />
          </g>
          {bugSizes.map((_, index) => (
            <ellipse
              key={index}
              data-s={`bug${index}-shadow`}
              cy={near + 1}
              ry="3.4"
              fill="#4d4a42"
              opacity="0"
            />
          ))}
          {/* The small ladybirds go under what they carry; the big one is in front of it. */}
          {[1, 2].map(index => (
            <g key={index} data-s={`bug${index}`} display="none">
              <StoryBug />
            </g>
          ))}
          <g data-s="cheese" display="none">
            <CheeseArt />
          </g>
          <g data-s="apple" display="none">
            <WholeFood food="apple" />
          </g>
          <g data-s="bug0" display="none">
            <StoryBug />
          </g>
          <g data-s="bread" display="none">
            <WholeFood food="bread" />
          </g>
          <g data-s="halfA" display="none">
            <BreadPartArt part="halfA" />
          </g>
          <g data-s="piece" display="none">
            <BreadPartArt part="piece" />
          </g>
          <g data-s="halfB" display="none">
            <BreadPartArt part="halfB" />
          </g>
          {(['chunkA', 'chunkB'] as const).map(name => (
            <g key={name} data-s={name} display="none">
              <ChunkArt />
            </g>
          ))}
          {(['gripL', 'gripR'] as const).map(name => (
            <circle
              key={name}
              data-s={name}
              r="23"
              fill="#C18B58"
              stroke="#B47D4F"
              strokeWidth="2.5"
              display="none"
            />
          ))}
          <g fill="#f2c1c1" stroke="#a49db7" strokeWidth="1.6">
            <circle data-s="handFar" r="5" />
            <circle data-s="handNear" r="5.5" />
          </g>
          <g data-s="effort" fill="#79B8CB" stroke="#fffdf6" strokeWidth="1.6" opacity="0">
            <path d="M-40 2c-12-1-17-9-17-19 10 1 18 8 17 19Z" />
            <path d="M44 4c12-1 17-9 17-19-10 1-18 8-17 19Z" />
            <path d="M4-12c-9-8-8-17 0-25 8 8 9 17 0 25Z" />
          </g>
          <g data-s="shine" fill="none" stroke="#F2B640" strokeWidth="5" strokeLinecap="round" opacity="0">
            <path d="M-62-12l-17-6M-50-42l-14-13M-16-58l-4-18M22-56l6-17M54-38l14-12M64-8l17-5" />
          </g>
          <g data-s="snap" fill="#E4A654" stroke="#AB6739" strokeWidth="1" opacity="0">
            {[3.4, 2.4, 3, 2.6, 3.4, 2.4].map((r, index) => (
              <circle key={index} r={r} />
            ))}
          </g>
          {[0, 1, 2, 3].map(index => (
            <g key={index} data-s={`note${index}`} opacity="0">
              <Note />
            </g>
          ))}
          <Ask name="askMilo" />
          <Ask name="askMouse" />
        </g>
      </svg>
    </div>
  );
}

const pages: readonly PicnicStoryPage[] = picnicStory.pages;
export function PicnicStory({ onHome }: { onHome: () => void }) {
  return (
    <StoryPlayer
      title={picnicStory.title}
      contentId={picnicStory.id}
      pages={pages}
      scene={(page, line, run) => <PicnicStoryPicture scene={pages[page].scene} line={line} run={run} />}
      onHome={onHome}
    />
  );
}
