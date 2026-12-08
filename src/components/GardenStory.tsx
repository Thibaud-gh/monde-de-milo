import gsap from 'gsap';
import { useId, useLayoutEffect, useRef, type ReactNode } from 'react';
import catalog from '../../public/audio/catalog.json';
import { appleStory, type AppleScene } from '../content/gardenStory';
import { FoodArt } from './Art';
import { EYES, MOUTH, MiloPuppet, MiloRig, miloRest, miloWhole, type MiloPose } from './rig/MiloRig';
import { MOUSE_EYES, MousePuppet, MouseRig, mouseStride, mouseWhole, type MousePose } from './rig/MouseRig';
import { StoryPlayer, type StoryPage } from './StoryPlayer';

// « La pomme est trop haute ! », played by puppets, on the pattern of « Sur mon nez ! »
// (LadybirdStory.tsx). Milo and the mouse are each drawn once, cut into parts
// (components/rig), and stay on the picture for the whole story. A `Stage` poses them:
// every line of every page adds its moves to a timeline, each move starts from wherever
// the puppet is, and each page starts where the page before it ended.
//
// What the rigs do not do is done here, around them: the mouse is placed, turned round
// (`face`) and tipped over (`tip`) by the group she is drawn in, and she can stand on a
// mark of Milo's (his paw, his head) and go where it goes; her eye looks about (`gx`,
// `gy`); Milo walks (`walk`, `step`: his feet are moved after his rig has drawn them, so
// that a foot on the grass stays where it is put down); the apple and its halves are
// drawn where whoever holds them has them this frame.

const sceneLabels: Record<AppleScene, string> = {
  tree: 'Dans le jardin, la souris regarde une pomme tout en haut de l’arbre',
  'mouse-jump': 'La souris saute très haut sous la pomme, qui est encore trop haute',
  dash: 'La souris court vers l’arbre, bondit vers la pomme et tombe à plat ventre',
  milo: 'Milo arrive en marchant et parle à la souris',
  'milo-jump': 'Milo saute sous la pomme, qui est encore trop haute',
  climb: 'La souris monte sur la main puis sur la tête de Milo et attrape la pomme',
  share:
    'La souris descend de la tête de Milo, le remercie, coupe la pomme en deux et en donne une moitié à Milo',
  eat: 'Milo et la souris mangent chacun leur moitié de pomme, jusqu’au bout',
  party:
    'La pomme est mangée : Milo et la souris lèvent les bras de joie, puis Milo danse et la souris tourne',
};

// A silence before a line (`lead`), after it (`gap`), or after a page (`pause`), in
// milliseconds, where a move needs longer than the voice. The lines and clips are those
// of content/gardenStory.ts.
const timing: Partial<Record<AppleScene, { lines?: { lead?: number; gap?: number }[]; pause?: number }>> = {
  // She walks under the apple, then jumps as she says it.
  'mouse-jump': { lines: [{ lead: 1300, gap: 800 }] },
  // She turns and runs back for a run-up, turns again, and only then runs at the tree
  // saying « Je cours ! »; the narrator's « Oh ! » sets her off.
  dash: { lines: [{ lead: 2100, gap: 500 }], pause: 2000 },
  // Milo walks in during the narrator's line and his own, and stops before the third.
  milo: { lines: [{}, { gap: 900 }] },
  'milo-jump': { lines: [{ lead: 600, gap: 500 }] },
  // She has the idea, says it, and hops onto his head and takes the apple
  // before the narrator says she has it.
  climb: { lines: [{ lead: 700, gap: 1900 }] },
  // She comes down from his head before she thanks him, and breaks the apple before the
  // narrator says she shares it.
  share: { lines: [{ lead: 1800, gap: 400 }, { gap: 1000 }] },
  // He takes a bite after his « Merci ! »; they finish their halves before the cheer.
  eat: { lines: [{ gap: 1200 }], pause: 1300 },
  // They cheer and come down again before he dances; he dances before she turns.
  party: { lines: [{ gap: 700 }, { gap: 1100 }] },
};
const pages = appleStory.pages.map(page => {
  const own = timing[page.scene];
  return {
    ...page,
    pause: own?.pause ?? page.pause,
    lines: page.lines.map((line, index) => ({ ...line, ...own?.lines?.[index] })),
  };
}) satisfies (StoryPage & { scene: AppleScene })[];
const scenes = pages.map(page => page.scene);

// How long each line's voice lasts, from the catalog: the mouth moves for that long.
const clips = catalog.clips as Record<string, { durationSeconds?: number }>;
const voice = (scene: AppleScene, line: number) =>
  (clips[pages[scenes.indexOf(scene)].lines[line].clip]?.durationSeconds ?? 1) * 0.92;

// ---------- The picture ----------

// The garden is drawn from 0 to 640 across and widened to the story frame's 800. Milo
// stands not quite twice as tall as the mouse, 183 to her 105.
const grass = 372;
// Other garden stories size their tree to this Milo (see Garden's « tree »).
export const miloScale = 0.57;
const miloFeet = 346;
const mouseScale = 0.723;
const mouseFeet = 148;
// Where they stand, by the middle of their feet.
const miloAway = 800;
const miloHome = 330;
const mouseStart = 420;
const mouseUnder = 328;
const mouseRunUp = 562;
const mouseTakeOff = 398;
const mouseDown = 170;
const mouseNear = 196;
// The apple hangs low on a long stalk, where the mouse on Milo's head can just reach it.
const appleTree = { x: 264, y: 106 };

type Pt = { x: number; y: number };

// The garden with its apple tree on the left; Milo and the mouse come from the right.
// LadybirdStory.tsx draws its story in it too, without the apple.
function Apple({ x, y, size = 44 }: { x: number; y: number; size?: number }) {
  return (
    <svg x={x} y={y} width={size} height={size}>
      <FoodArt food="apple" />
    </svg>
  );
}
// « tree » scales the tree about the foot of its trunk: a story that draws Milo bigger
// draws the tree bigger by as much, so the two keep the same size beside each other.
export function Garden({
  apple,
  tree = 1,
  children,
}: {
  apple: boolean;
  tree?: number;
  children: ReactNode;
}) {
  return (
    <>
      <rect x="-80" width="800" height="400" fill="#cce5ea" />
      <circle cx="620" cy="70" r="36" fill="#f8d767" />
      <path d="M440 96q22-26 48-6 26-18 44 8Z" fill="#fffdf6" />
      <path d="M-80 300c120-40 260-40 380-6 150-40 290-40 420 6v100H-80Z" fill="#a9c69a" />
      <path d="M-80 336c200-26 400-26 800 0v64H-80Z" fill="#b8cda8" />
      <g transform={tree === 1 ? undefined : `translate(124 372) scale(${tree}) translate(-124 -372)`}>
        <path d="M96 372q16-130-2-260h58q-14 130 6 260Z" fill="#8a6a4f" />
        <g fill="#5f9160">
          <circle cx="-20" cy="50" r="80" />
          <circle cx="60" cy="20" r="90" />
          <circle cx="160" cy="30" r="86" />
          <circle cx="236" cy="6" r="56" />
          {/* Seen bigger, most of the crown is above the picture: it hangs a little lower. */}
          {tree > 1 && (
            <>
              <circle cx="10" cy="118" r="62" />
              <circle cx="112" cy="104" r="56" />
              <circle cx="196" cy="86" r="48" />
            </>
          )}
        </g>
      </g>
      {apple && (
        <>
          <path d="M270 50v16" stroke="#724B39" strokeWidth="4" strokeLinecap="round" />
          <Apple x={248} y={52} />
        </>
      )}
      {children}
    </>
  );
}

// The whole apple, drawn about its middle.
function WholeApple() {
  return (
    <svg x="-22" y="-26" width="44" height="44" overflow="visible">
      <FoodArt food="apple" />
    </svg>
  );
}
// Half of the apple, seen from its cut side, drawn about its middle; the bite is shown
// by the stage once it is taken.
const applePath =
  'M88 57C62 39 32 46 25 78c-8 33 9 74 38 83 12 4 17-1 26-1 10 0 16 5 27 1 29-10 48-53 39-84-8-29-35-38-60-23Z';
function HalfApple({ name }: { name: string }) {
  const mask = `half-apple-${useId().replace(/:/g, '')}`;
  return (
    <svg x="-20" y="-24" width="40" height="40" viewBox="0 0 180 180" fill="none" overflow="visible">
      <mask id={mask}>
        <rect width="180" height="180" fill="#fff" />
        <path data-s={`${name}-bite`} d="M180 40a34 34 0 1 0-28 62 30 30 0 0 0 28 20Z" fill="#000" />
      </mask>
      <path d="M90 60q-4-26 13-40" stroke="#724B39" strokeWidth="8" strokeLinecap="round" />
      <g mask={`url(#${mask})`}>
        <path d={applePath} fill="#DF5851" />
        <path d={applePath} transform="translate(90 108) scale(.82) translate(-90 -108)" fill="#FBF0D2" />
        <path d="M90 82c-15 12-15 36 0 48 15-12 15-36 0-48Z" stroke="#E6D3A3" strokeWidth="4" />
        <ellipse cx="83" cy="106" rx="4" ry="8" transform="rotate(-10 83 106)" fill="#724B39" />
        <ellipse cx="97" cy="106" rx="4" ry="8" transform="rotate(10 97 106)" fill="#724B39" />
      </g>
    </svg>
  );
}

// ---------- Poses ----------

const armsRest: MiloPose = {
  armLX: miloRest.armLX,
  armLY: miloRest.armLY,
  armLB: miloRest.armLB,
  armRX: miloRest.armRX,
  armRY: miloRest.armRY,
  armRB: miloRest.armRB,
  palmL: 0,
  palmR: 0,
};
const miloSad: MiloPose = { mouth: MOUTH.sad, brows: 1, sy: 0.97, headY: 6, lookX: -0.3, lookY: 0.45 };
// Leaning over to her, his left paw held low beside him, palm up, to take what she holds
// out.
const pawDown: MiloPose = {
  armLX: 50,
  armLY: 292,
  armLB: 14,
  palmL: 1,
  rot: -6,
  sy: 0.93,
  sx: 1.04,
  headY: 4,
};
// Bending down low, his head bowed and his paws on his knees, for her to hop on his head
// or off it.
const miloBows: MiloPose = {
  sy: 0.84,
  sx: 1.08,
  headY: 10,
  armLX: 96,
  armLY: 296,
  armLB: 10,
  armRX: 224,
  armRY: 296,
  armRB: -10,
  palmL: 0,
  palmR: 0,
};
// His half held in front of his tummy, below his chin.
const miloHolds: MiloPose = { armLX: 100, armLY: 256, armLB: 6, palmL: 0 };

// The jump and the dance of the garden's game (rig/moveActs.ts), with the same poses.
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
const miloJump = {
  crouch: { sy: 0.86, sx: 1.09, armLX: 78, armLY: 288, armLB: 10, armRX: 242, armRY: 288, armRB: -10 },
  air: { ...miloArmsUp, footLY: 8, footRY: 8, footL: 10, footR: -10 },
  rest: { ...armsRest, footL: 0, footR: 0, footLY: 0, footRY: 0 },
  push: { headY: 9, earL: -14, earR: 14 },
  float: { headY: -6, earL: 10, earR: -10 },
  land: { headY: 10, earL: -16, earR: 16 },
  settle: { headY: 0, earL: 0, earR: 0 },
};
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

const mouseArms: MousePose = { armNX: 48, armNY: 116, armNB: -3, armFX: 98, armFY: 118, armFB: 3 };
// Her near arm goes out in front of her and up, under her snout, the far one up behind
// her head: any closer and a hand would be on her face.
const mouseArmsUp: MousePose = { armNX: -6, armNY: 40, armNB: -32, armFX: 122, armFY: 46, armFB: 13 };
// The apple, or her half, held in front of her, under her chin.
const mouseHolds: MousePose = { armNX: 24, armNY: 108, armNB: 2 };
const mouseJump = {
  crouch: { sy: 0.82, sx: 1.1, armNX: 62, armNY: 126, armNB: 0, armFX: 108, armFY: 126, armFB: 0 },
  push: { headRot: 9, headY: 2, tail: 24, rot: -5 },
  float: { headRot: 3, headY: -2, tail: -26, rot: 2 },
  land: { headRot: -9, headY: 4, tail: 16, rot: -4 },
  settle: { headRot: 0, headY: 0, tail: 0, rot: 0 },
};

// What is moved besides the rigs' own numbers.
// Milo's walk: where he is across the picture, how much of a walk his feet show, the
// steps taken, and how long each is in his own units.
const walkRest = { x: miloAway, walk: 0, step: 0.5, stride: 0 };
// The mouse: where she stands on the grass, how high above it, which way she faces (1:
// left, −1: right), how far she is tipped over about her toes, where her eye looks, and
// a hop in progress (`along`, `hop`) or the bounce of her run (`bound`).
const mouseExtraRest = {
  x: mouseStart,
  lift: 0,
  face: 1,
  tip: 0,
  gx: 0,
  gy: 0,
  along: 1,
  hop: 0,
  lag: 1,
  bound: 0,
};
type MouseExtra = typeof mouseExtraRest;
const propsRest = { sparkle: 0, stars: 0, stalk: 1, stalkRot: 0 };
type Props = typeof propsRest;

type ItemName = 'apple' | 'halfA' | 'halfB';
type Holder = 'tree' | 'mouseNear' | 'mouseFar' | 'miloPaw';
type Perch = 'miloHead';
type Start = {
  milo: MiloPose;
  miloX: number;
  mouse: MousePose;
  extra: Partial<MouseExtra>;
  on?: Perch;
  items: Partial<Record<ItemName, Holder>>;
  bitten?: boolean;
  props?: Partial<Props>;
};
// How each page begins: where the page before it ends.
const starts: Record<AppleScene, Start> = {
  tree: { milo: {}, miloX: miloAway, mouse: {}, extra: {}, items: { apple: 'tree' } },
  'mouse-jump': { milo: {}, miloX: miloAway, mouse: {}, extra: {}, items: { apple: 'tree' } },
  dash: { milo: {}, miloX: miloAway, mouse: {}, extra: { x: mouseUnder }, items: { apple: 'tree' } },
  milo: { milo: {}, miloX: miloAway, mouse: {}, extra: { x: mouseDown }, items: { apple: 'tree' } },
  'milo-jump': {
    milo: { lookX: -0.85, lookY: 0.35, headRot: -5 },
    miloX: miloHome,
    mouse: {},
    extra: { x: mouseDown, face: -1, gx: -0.6, gy: -0.5 },
    items: { apple: 'tree' },
  },
  climb: {
    milo: miloSad,
    miloX: miloHome,
    mouse: { headRot: -4 },
    extra: { x: mouseDown, face: -1, gx: -0.6, gy: -0.6 },
    items: { apple: 'tree' },
  },
  share: {
    milo: { lookX: -0.3, lookY: -1 },
    miloX: miloHome,
    mouse: { ...mouseHolds, eyes: MOUSE_EYES.happy },
    extra: { face: 1 },
    on: 'miloHead',
    items: { apple: 'mouseNear' },
    props: { stalk: 0 },
  },
  eat: {
    milo: { ...miloHolds, eyes: EYES.happy, lookX: -0.85, lookY: 0.35 },
    miloX: miloHome,
    mouse: { ...mouseHolds, eyes: MOUSE_EYES.happy },
    extra: { x: mouseNear, face: -1, gx: -0.6, gy: -0.6 },
    items: { halfA: 'mouseNear', halfB: 'miloPaw' },
    props: { stalk: 0 },
  },
  // The apple is eaten: their paws are free.
  party: {
    milo: { eyes: EYES.happy, lookX: -0.85, lookY: 0.35 },
    miloX: miloHome,
    mouse: { eyes: MOUSE_EYES.happy },
    extra: { x: mouseNear, face: -1, gx: -0.6, gy: -0.6 },
    items: {},
    props: { stalk: 0 },
  },
};

const pop = { duration: 0.35, ease: 'back.out(2.5)' };
const spring = (seconds = 0.45) => ({ duration: seconds, ease: 'elastic.out(1.1, 0.4)' });
const round = (value: number) => Math.round(value * 100) / 100;
const about = (x: number, y: number, rot: number, sx = 1, sy = 1) =>
  `translate(${round(x)} ${round(y)}) rotate(${round(rot)}) scale(${round(sx)} ${round(sy)}) translate(${round(-x)} ${round(-y)})`;

type Item = {
  el: SVGElement;
  bite?: SVGElement;
  on: Holder | null;
  from: Pt;
  at: Pt;
  s: { along: number; hop: number; show: number; bitten: number };
};

class Stage {
  private svg: SVGSVGElement;
  private milo: MiloRig;
  private mouse: MouseRig;
  private w = { ...walkRest };
  private m: MouseExtra = { ...mouseExtraRest };
  private p: Props = { ...propsRest };
  private perch: Perch | null = null;
  private perchFrom: Pt = { x: 0, y: 0 };
  private mouseAt: Pt = { x: mouseStart, y: grass };
  private items: Record<ItemName, Item>;
  private parts = new Map<string, SVGElement>();
  private scene?: AppleScene;
  private line = -1;
  private run = 0;
  private timeline?: gsap.core.Timeline;
  // A line whose moves carry on into the next one (Milo's walk across two lines).
  private carry?: gsap.core.Timeline;
  private idle: (gsap.core.Tween | gsap.core.Timeline)[] = [];
  private inverse!: DOMMatrix;
  // Without animation each line shows where it ends, or the moment that tells it best.
  private still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  constructor(svg: SVGSVGElement) {
    this.svg = svg;
    svg.querySelectorAll<SVGElement>('[data-s]').forEach(el => this.parts.set(el.dataset.s!, el));
    this.milo = new MiloRig(this.part('milo'));
    this.mouse = new MouseRig(this.part('mouse'));
    const item = (name: ItemName): Item => ({
      el: this.part(name),
      bite: this.parts.get(`${name}-bite`),
      on: null,
      from: { x: 0, y: 0 },
      at: { x: 0, y: 0 },
      s: { along: 1, hop: 0, show: 0, bitten: 0 },
    });
    this.items = { apple: item('apple'), halfA: item('halfA'), halfB: item('halfB') };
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
    gsap.killTweensOf([this.milo.s, this.mouse.s, this.w, this.m, this.p]);
    Object.values(this.items).forEach(item => gsap.killTweensOf(item.s));
  }

  // Show a line of a page. Going on to the next line, the picture carries on from where
  // it is; anything else (another page, the page told again: another `run`) starts the
  // page afresh.
  show(scene: AppleScene, line: number, run: number) {
    if (scene === this.scene && line === this.line && run === this.run) return;
    const onward = scene === this.scene && run === this.run && line > this.line;
    if (!onward) this.enter(scene);
    const keep = onward && line === this.line + 1 && carries(scene, this.line) && !this.still;
    this.carry?.progress(1).kill();
    this.carry = undefined;
    if (keep) this.carry = this.timeline;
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
  private enter(scene: AppleScene) {
    this.timeline?.kill();
    this.timeline = undefined;
    this.carry?.kill();
    this.carry = undefined;
    const start = starts[scene];
    this.milo.set({ ...miloWhole, talk: 0, ...start.milo });
    gsap.killTweensOf(this.w);
    Object.assign(this.w, walkRest, { x: start.miloX });
    this.mouse.set({ ...mouseWhole, talk: 0, ...start.mouse });
    gsap.killTweensOf(this.m);
    Object.assign(this.m, mouseExtraRest, start.extra);
    this.perch = start.on ?? null;
    gsap.killTweensOf(this.p);
    Object.assign(this.p, propsRest, start.props);
    for (const [name, item] of Object.entries(this.items) as [ItemName, Item][]) {
      gsap.killTweensOf(item.s);
      const holder = start.items[name];
      item.on = holder ?? null;
      Object.assign(item.s, { along: 1, hop: 0, show: holder ? 1 : 0, bitten: start.bitten ? 1 : 0 });
    }
  }
  private play(scene: AppleScene, line: number) {
    const timeline = gsap.timeline();
    const page = scenes.indexOf(scene);
    const lead = (pages[page].lines[line].lead ?? 0) / 1000;
    this.moves[scene][line]?.(timeline, lead);
    // The page's last line ends exactly where the next page begins.
    const next = scenes[page + 1];
    if (next && line === pages[page].lines.length - 1) {
      const start = starts[next];
      const end = timeline.duration();
      const ease = { duration: 0.4, ease: 'power2.inOut' };
      this.milo.to(timeline, { ...miloWhole, ...start.milo }, ease, end);
      this.mouse.to(timeline, { ...mouseWhole, ...start.mouse }, ease, end);
      timeline.to(this.w, { x: start.miloX, ...ease }, end);
      timeline.to(this.m, { ...mouseExtraRest, ...start.extra, along: 1, hop: 0, ...ease }, end);
      timeline.to(this.p, { ...propsRest, ...start.props, ...ease }, end);
    }
    return timeline;
  }

  // The moves of each line, in seconds from the moment the line is shown; `lead` is when
  // its voice starts.
  private moves: Record<AppleScene, ((tl: gsap.core.Timeline, lead: number) => void)[]> = {
    tree: [
      // « Dans le jardin, il y a une pomme. »: the apple shines; at « une pomme » she
      // looks up at it, her eye first, then her head, then her body.
      tl => {
        this.P(tl, { sparkle: 1 }, pop, 0.9);
        this.X(tl, { gx: -0.6, gy: -1 }, { duration: 0.2 }, 1.1);
        this.O(tl, { headRot: 10, headY: -1 }, { duration: 0.4 }, 1.25);
        this.O(tl, { rot: 4 }, { duration: 0.5, ease: 'sine.inOut' }, 1.35);
      },
      // « J’ai faim. »: she looks at us and rubs her tummy.
      tl => {
        this.P(tl, { sparkle: 0 }, { duration: 0.3 }, 0);
        this.X(tl, { gx: 0, gy: 0.2 }, { duration: 0.15 }, 0);
        this.O(tl, { headRot: 0, headY: 2, rot: 0, sy: 0.97 }, { duration: 0.35 }, 0.1);
        this.O(tl, { armNX: 62, armNY: 114, armNB: 6 }, { duration: 0.3 }, 0.12);
        tl.add(this.mouse.talk(voice('tree', 1)), 0.05);
        [0.45, 0.69].forEach(at => {
          this.O(tl, { armNY: 107 }, { duration: 0.1, ease: 'sine.inOut' }, at);
          this.O(tl, { armNY: 114 }, { duration: 0.12, ease: 'sine.inOut' }, at + 0.1);
        });
      },
      // « Je voudrais la pomme. »: she looks up at it again and points at it, on tiptoe.
      tl => {
        this.X(tl, { gx: -0.6, gy: -1 }, { duration: 0.15 }, 0);
        this.O(tl, { headRot: 10, headY: 0 }, { duration: 0.3 }, 0.1);
        this.O(
          tl,
          { armNX: -6, armNY: 40, armNB: -34, sy: 1.04, y: -4 },
          { duration: 0.35, ease: 'back.out(1.6)' },
          0.2,
        );
        tl.add(this.mouse.talk(voice('tree', 2)), 0.05);
        this.O(tl, { armNX: -10, armNY: 35 }, { duration: 0.12, ease: 'sine.inOut' }, 0.62);
        this.O(tl, { armNX: -6, armNY: 40 }, { duration: 0.16, ease: 'sine.inOut' }, 0.74);
      },
    ],
    'mouse-jump': [
      // She walks under the apple, crouches, and leaps far above her own height with her
      // arms up, saying « Je saute ! »: still far too low.
      (tl, lead) => {
        this.X(tl, { gx: -0.5, gy: -1 }, { duration: 0.15 }, 0);
        this.O(tl, { headRot: 8 }, { duration: 0.3 }, 0.1);
        const stop = this.mouseWalk(tl, mouseStart, mouseUnder, 0.15, { step: 0.15 });
        const top = this.mouseJump(tl, stop, 166);
        tl.addLabel('still', top);
        tl.add(this.mouse.talk(voice('mouse-jump', 0)), lead + 0.02);
      },
      // « La pomme est trop haute. »: she stretches up for it on tiptoe, then gives up.
      tl => {
        this.X(tl, { gx: -0.4, gy: -1 }, { duration: 0.15 }, 0);
        this.O(
          tl,
          { armNX: -8, armNY: 34, armNB: -34, y: -6, sy: 1.05, headRot: 12 },
          { duration: 0.35, ease: 'power2.out' },
          0.1,
        );
        tl.to(this.mouse.s, { armNX: -11, duration: 0.07, ease: 'sine.inOut', repeat: 5, yoyo: true }, 0.5);
        this.X(tl, { gx: 0, gy: 0.6 }, { duration: 0.2 }, 0.9);
        this.O(
          tl,
          { ...mouseArms, y: 0, sy: 0.96, headRot: -8, headY: 3 },
          { duration: 0.5, ease: 'power2.inOut' },
          0.95,
        );
        this.O(tl, { eyes: MOUSE_EYES.shut }, {}, 1.1);
        this.O(tl, { eyes: MOUSE_EYES.open }, {}, 1.45);
      },
    ],
    dash: [
      // She turns and runs back for a run-up, turns again, gets ready, and runs at the
      // tree saying « Je cours ! »; she plants her feet to leap.
      (tl, lead) => {
        this.X(tl, { gx: 0.8, gy: 0 }, { duration: 0.15 }, 0);
        this.O(tl, { headRot: -4 }, { duration: 0.25 }, 0.08);
        this.turn(tl, -1, 0.15);
        this.X(tl, { gx: -0.6, gy: 0 }, { duration: 0.15 }, 0.45);
        const back = this.mouseWalk(tl, mouseUnder, mouseRunUp, 0.45, { step: 0.13, gait: 1.8 });
        // She skids to a stop, leaning back, and turns to face the tree.
        this.O(tl, { rot: 8, headRot: 0 }, { duration: 0.12, ease: 'power2.out' }, back);
        this.turn(tl, 1, back + 0.1);
        // Ready: down low, leaning forward, her arms back, her eye on the apple.
        this.O(
          tl,
          { sy: 0.9, rot: -8, armNX: 70, armNY: 122, armNB: 0, armFX: 112, armFY: 124 },
          { duration: 0.18, ease: 'power2.out' },
          back + 0.37,
        );
        this.X(tl, { gx: -1, gy: -0.3 }, { duration: 0.15 }, back + 0.37);
        const sprint = back + 0.55;
        this.O(tl, { sy: 1, rot: 0, ...mouseArms }, { duration: 0.15 }, sprint);
        const planted = this.mouseWalk(tl, mouseRunUp, mouseTakeOff, sprint, {
          step: 0.13,
          gait: 1.8,
          settle: false,
        });
        tl.addLabel('still', sprint + 0.45);
        tl.add(this.mouse.talk(voice('dash', 0)), lead + 0.05);
        // She gathers herself to leap: down low, arms back, looking up at the apple.
        this.O(
          tl,
          { sy: 0.82, sx: 1.08, rot: -10, armNX: 66, armNY: 128, armFX: 110, armFY: 128 },
          { duration: 0.2, ease: 'power2.out' },
          planted,
        );
        this.X(tl, { gx: -0.6, gy: -1 }, { duration: 0.15 }, planted);
      },
      // « Oh ! » sets her off: she flies at the apple with her arms up, passes under it,
      // tips over and lands flat on her nose and her toes. « La souris tombe. »
      tl => {
        const off = 0.05;
        const flight = 0.85;
        const down = off + flight;
        this.O(
          tl,
          { ...mouseArmsUp, sy: 1.12, sx: 0.92, rot: 0, headRot: 10, eyeOpen: 1.25 },
          { duration: 0.2, ease: 'power3.out' },
          off - 0.02,
        );
        this.O(tl, { sy: 1, sx: 1 }, { duration: 0.3 }, off + 0.2);
        this.leap(tl, { x: mouseDown }, off, flight, 130);
        this.X(tl, { tip: -14 }, { duration: 0.42, ease: 'sine.out' }, off);
        this.X(tl, { tip: -64 }, { duration: flight - 0.42, ease: 'power2.in' }, off + 0.42);
        // Her near arm reaches on ahead of her; the far one comes down by her side, so
        // that lying down it is along her body and not up across her head.
        this.O(tl, { headRot: 2, tail: -20, armFX: 110, armFY: 126, armFB: 0 }, { duration: 0.3 }, off + 0.4);
        // Down: a bounce, a smaller one, and still (as the game's fall).
        this.X(tl, { tip: -56 }, { duration: 0.11, ease: 'power2.out' }, down);
        this.X(tl, { tip: -64 }, { duration: 0.13, ease: 'power2.in' }, down + 0.11);
        this.X(tl, { tip: -61.5 }, { duration: 0.07, ease: 'power2.out' }, down + 0.24);
        this.X(tl, { tip: -64 }, { duration: 0.08, ease: 'power2.in' }, down + 0.31);
        this.O(tl, { eyes: MOUSE_EYES.shut, sy: 0.9, sx: 1.08, tail: 18 }, { duration: 0.06 }, down);
        this.O(tl, { sy: 1, sx: 1, tail: 0 }, spring(0.5), down + 0.06);
        this.P(tl, { stars: 1 }, { duration: 0.3 }, down + 0.1);
        tl.addLabel('still', down + 0.5);
      },
      // « Je tombe ! », from the grass; then she gets up and shakes her head.
      tl => {
        this.O(tl, { eyes: MOUSE_EYES.open, eyeOpen: 0.8, headRot: 8 }, { duration: 0.2 }, 0);
        tl.add(this.mouse.talk(voice('dash', 2)), 0.05);
        // Without animation: still lying on the grass, seeing stars.
        tl.addLabel('still', 0.5);
        const up = 1.15;
        this.P(tl, { stars: 0 }, { duration: 0.3 }, up - 0.1);
        this.X(tl, { tip: 5 }, { duration: 0.5, ease: 'power2.out' }, up);
        this.X(tl, { tip: 0 }, { duration: 0.55, ease: 'elastic.out(1, 0.4)' }, up + 0.5);
        this.O(tl, { ...mouseArms, headRot: 0, eyeOpen: 1 }, { duration: 0.45 }, up);
        this.X(tl, { gx: 0, gy: 0 }, { duration: 0.2 }, up);
        this.O(tl, { headRot: -7 }, { duration: 0.1, ease: 'sine.inOut' }, up + 0.85);
        this.O(tl, { headRot: 7 }, { duration: 0.14, ease: 'sine.inOut' }, up + 0.95);
        this.O(tl, { headRot: -5 }, { duration: 0.12, ease: 'sine.inOut' }, up + 1.09);
        this.O(tl, { headRot: 0 }, { duration: 0.12, ease: 'sine.inOut' }, up + 1.21);
      },
    ],
    milo: [
      // « Milo arrive. »: he walks in from the right during this line and the next; she
      // hears him, turns round, and watches him come.
      tl => {
        this.M(tl, { lookX: -0.6, headRot: -3 }, { duration: 0.01 }, 0);
        const stop = this.miloWalk(tl, miloAway, miloHome, 0.1, 0.28);
        this.M(tl, { lookX: -0.85, lookY: 0.35 }, { duration: 0.25, ease: 'power2.out' }, stop - 0.1);
        this.M(tl, { headRot: -5 }, { duration: 0.35 }, stop + 0.05);
        tl.addLabel('still', 0.1 + (stop - 0.1) * 0.4);
        this.X(tl, { gx: 0.7 }, { duration: 0.15 }, 0.5);
        this.O(tl, { headRot: -5 }, { duration: 0.25 }, 0.62);
        this.turn(tl, -1, 0.8);
        this.O(tl, { headRot: 0 }, { duration: 0.3 }, 1.0);
        this.X(tl, { gx: -0.6, gy: -0.1 }, { duration: 0.2 }, 1.1);
        this.X(tl, { gy: -0.5 }, { duration: 0.3 }, stop - 0.2);
      },
      // « Je marche ! », as he walks.
      tl => {
        tl.add(this.milo.talk(voice('milo', 1)), 0.05);
        // Without animation (no walk carried on from the line before): walking, almost there.
        if (this.still) {
          tl.set(this.w, { x: miloHome + 60, walk: 1, step: 9.5, stride: 70 }, 0);
          tl.set(this.milo.s, { lookX: -0.6, headRot: -3 }, 0);
          tl.addLabel('still', 0.001);
          tl.set(this.w, { x: miloHome, walk: 0 }, 0.002);
          tl.set(this.milo.s, { lookX: -0.85, lookY: 0.35, headRot: -5 }, 0.002);
        }
      },
      // « Tu veux la pomme ? »: he looks up at it and shows it with his open paw, then
      // looks at her and tilts his head.
      tl => {
        this.M(tl, { lookX: -0.5, lookY: -0.9 }, { duration: 0.2, ease: 'power2.out' }, 0);
        this.M(tl, { headRot: -6, headY: -2 }, { duration: 0.3 }, 0.1);
        this.M(
          tl,
          { armLX: 30, armLY: 176, armLB: -14, palmL: 1 },
          { duration: 0.35, ease: 'back.out(1.4)' },
          0.2,
        );
        this.X(tl, { gy: -1 }, { duration: 0.2 }, 0.3);
        this.O(tl, { headRot: 8 }, { duration: 0.3 }, 0.4);
        this.M(tl, { lookX: -0.85, lookY: 0.35 }, { duration: 0.2 }, 0.75);
        this.M(tl, { headRot: 8, headY: 0, brows: 0.4 }, { duration: 0.3 }, 0.85);
        this.X(tl, { gx: -0.6, gy: -0.5 }, { duration: 0.2 }, 0.8);
        this.O(tl, { headRot: 0 }, { duration: 0.3 }, 0.9);
        tl.add(this.milo.talk(voice('milo', 2)), 0.05);
        this.M(tl, { ...armsRest }, { duration: 0.4 }, 1.15);
      },
      // « Oui, s’il te plaît. »: she clasps her hands, hops and nods; he smiles.
      tl => {
        this.O(
          tl,
          { armNX: 40, armNY: 100, armNB: -6, armFX: 52, armFY: 104, armFB: 6 },
          { duration: 0.25, ease: 'power2.out' },
          0,
        );
        this.O(tl, { eyes: MOUSE_EYES.happy }, {}, 0.1);
        this.hop(tl, 0.1);
        this.O(tl, { headRot: -8 }, { duration: 0.15, ease: 'sine.inOut' }, 0.45);
        this.O(tl, { headRot: 0 }, { duration: 0.2, ease: 'sine.inOut' }, 0.6);
        tl.add(this.mouse.talk(voice('milo', 3)), 0.05);
        this.M(tl, { eyes: EYES.happy, headRot: -2, brows: 0 }, { duration: 0.25 }, 0.6);
        this.M(tl, { headY: 3 }, { duration: 0.15, ease: 'sine.inOut' }, 0.7);
        this.M(tl, { headY: 0 }, { duration: 0.2, ease: 'sine.inOut' }, 0.85);
      },
    ],
    'milo-jump': [
      // He looks up at the apple, crouches, and jumps with his arms up: « Je saute ! »
      (tl, lead) => {
        this.M(tl, { lookX: -0.4, lookY: -1, eyes: EYES.open }, { duration: 0.2, ease: 'power2.out' }, 0);
        this.M(tl, { headRot: -4, headY: -3 }, { duration: 0.3 }, 0.1);
        this.X(tl, { gx: -0.2, gy: -1 }, { duration: 0.2 }, 0.4);
        const top = this.miloJump(tl, 0.35, 100);
        tl.addLabel('still', top);
        tl.add(this.milo.talk(voice('milo-jump', 0)), lead + 0.02);
      },
      // « La pomme est trop haute. »: he stretches up for it on tiptoe, then gives up.
      tl => {
        this.M(tl, { lookX: -0.4, lookY: -1 }, { duration: 0.15 }, 0);
        this.M(
          tl,
          { armLX: 34, armLY: 116, armLB: -16, palmL: 1, y: -8, sy: 1.04, headY: -4, headRot: -4 },
          { duration: 0.4, ease: 'power2.out' },
          0.1,
        );
        tl.to(this.milo.s, { armLX: 30, duration: 0.07, ease: 'sine.inOut', repeat: 5, yoyo: true }, 0.5);
        this.M(
          tl,
          { ...miloSad, ...armsRest, y: 0, headRot: 0 },
          { duration: 0.5, ease: 'power2.inOut' },
          0.95,
        );
        this.X(tl, { gx: -0.6, gy: -0.6 }, { duration: 0.2 }, 1.0);
        this.O(tl, { headRot: -4 }, { duration: 0.4 }, 1.1);
      },
    ],
    climb: [
      // She has an idea and points at his head; he understands and bends down for her.
      // « Je monte sur Milo ! »: she hops onto his head, he stands up with her, she turns
      // to the apple, reaches up and takes it.
      (tl, lead) => {
        this.O(tl, { eyeOpen: 1.3 }, { duration: 0.12 }, 0);
        this.X(tl, { gx: -0.6, gy: -1 }, { duration: 0.15 }, 0.05);
        this.hop(tl, 0.08, 14);
        this.O(
          tl,
          { armNX: -6, armNY: 40, armNB: -34, headRot: 6 },
          { duration: 0.25, ease: 'back.out(2)' },
          0.2,
        );
        this.M(tl, { lookX: -0.85, lookY: 0.4 }, { duration: 0.2, ease: 'power2.out' }, 0.3);
        this.M(tl, { mouth: MOUTH.smile, brows: 0, headY: 0, sy: 1, headRot: -6 }, { duration: 0.3 }, 0.45);
        this.M(tl, { ...miloBows, headRot: -4 }, { duration: 0.5, ease: 'power2.inOut' }, 0.6);
        tl.add(this.mouse.talk(voice('climb', 0)), lead + 0.02);
        this.O(tl, { ...mouseArms, eyeOpen: 1, headRot: 0 }, { duration: 0.2 }, 0.75);
        // Onto his head, in one big hop that goes up first and comes over the top of it,
        // clear of his face.
        this.O(tl, { sy: 0.84, sx: 1.08 }, { duration: 0.16, ease: 'power2.out' }, 0.98);
        const off = 1.14;
        this.O(tl, { ...mouseArmsUp, sy: 1.1, sx: 0.94 }, { duration: 0.14, ease: 'power2.out' }, off);
        this.O(tl, { sy: 1, sx: 1, ...mouseArms }, { duration: 0.3 }, off + 0.3);
        this.leap(tl, 'miloHead', off, 0.55, 45, 1.6);
        this.land(tl, off + 0.55);
        this.M(tl, { lookX: -0.4, lookY: -0.6 }, { duration: 0.25 }, off + 0.1);
        this.M(tl, { headY: 15 }, { duration: 0.07 }, off + 0.55);
        this.M(tl, { headY: 10 }, spring(), off + 0.62);
        // He stands up slowly, carrying her; she keeps her balance.
        this.M(
          tl,
          { ...armsRest, sy: 1, sx: 1, headY: 0, headRot: 0, lookX: -0.1, lookY: -1 },
          { duration: 0.8, ease: 'power2.inOut' },
          1.85,
        );
        this.O(tl, { armNX: 30, armNY: 102, armFX: 118, armFY: 100 }, { duration: 0.25 }, 1.85);
        this.O(tl, { rot: 4 }, { duration: 0.25, ease: 'sine.inOut' }, 2.0);
        this.O(tl, { rot: -3 }, { duration: 0.3, ease: 'sine.inOut' }, 2.25);
        this.O(tl, { rot: 0, ...mouseArms }, { duration: 0.3, ease: 'sine.inOut' }, 2.55);
        // She turns to the apple, reaches up on tiptoe and takes it.
        const reach = 2.75;
        this.turn(tl, 1, reach, 6);
        this.X(tl, { gx: -0.5, gy: -1 }, { duration: 0.15 }, reach + 0.25);
        this.O(
          tl,
          { ...mouseArmsUp, armNB: -34, armFX: 116, armFY: 70, y: -5, sy: 1.06, headRot: 10 },
          { duration: 0.3, ease: 'power2.out' },
          reach + 0.3,
        );
        tl.addLabel('still', reach + 0.55);
        const grab = reach + 0.6;
        this.give(tl, 'apple', 'mouseNear', grab, 0.1);
        this.P(tl, { stalk: 0, stalkRot: 18 }, { duration: 0.05 }, grab + 0.05);
        this.P(tl, { stalkRot: 0 }, { duration: 0.9, ease: 'elastic.out(1.3, 0.25)' }, grab + 0.1);
        this.O(tl, { armNY: 48 }, { duration: 0.08, ease: 'power2.out' }, grab + 0.05);
        this.O(
          tl,
          { armNY: 40, eyes: MOUSE_EYES.happy },
          { duration: 0.2, ease: 'back.out(2)' },
          grab + 0.13,
        );
        this.O(tl, { y: 0, sy: 1, armFX: 98, armFY: 118, armFB: 3 }, { duration: 0.3 }, grab + 0.15);
        this.M(tl, { eyes: EYES.happy }, {}, grab + 0.15);
      },
      // « La souris a la pomme ! »: she holds it up and hops; he laughs.
      tl => {
        this.O(
          tl,
          { armNX: -12, armNY: 42, armNB: -38, headRot: 6 },
          { duration: 0.3, ease: 'back.out(2)' },
          0.05,
        );
        this.hop(tl, 0.1, 10);
        this.M(tl, { mouth: MOUTH.laugh, lookY: -1 }, { duration: 0.2 }, 0.15);
        this.M(tl, { y: -6, sy: 1.03 }, { duration: 0.14, ease: 'power2.out' }, 0.3);
        this.M(tl, { y: 0, sy: 0.97 }, { duration: 0.14, ease: 'power2.in' }, 0.44);
        this.M(tl, { sy: 1 }, spring(0.4), 0.58);
        this.O(tl, { ...mouseHolds, headRot: 0 }, { duration: 0.45 }, 1.1);
        this.M(tl, { mouth: MOUTH.smile }, { duration: 0.2 }, 1.2);
      },
    ],
    share: [
      // He bends down, she hops off his head, he stands up again, and she turns to him
      // and bows: « Merci, Milo ! »
      (tl, lead) => {
        this.M(tl, { lookX: -0.3, lookY: -1 }, { duration: 0.2 }, 0);
        this.M(tl, { ...miloBows, lookX: -0.3, lookY: -0.7 }, { duration: 0.6, ease: 'power2.inOut' }, 0.15);
        this.X(tl, { gx: -0.5, gy: 1 }, { duration: 0.2 }, 0.3);
        // Down she hops, off to the side of his head first.
        this.O(tl, { sy: 0.86, sx: 1.06 }, { duration: 0.12, ease: 'power2.out' }, 0.8);
        this.O(tl, { sy: 1.05, sx: 0.97 }, { duration: 0.12 }, 0.92);
        this.leap(tl, { x: mouseDown }, 0.92, 0.5, 40, 0.6);
        this.land(tl, 1.42);
        this.M(tl, { lookX: -0.7, lookY: 0.4 }, { duration: 0.25 }, 1.0);
        this.turn(tl, -1, 1.5);
        this.M(
          tl,
          { ...armsRest, sy: 1, sx: 1, headY: 0, headRot: 0 },
          { duration: 0.6, ease: 'power2.inOut' },
          1.45,
        );
        this.M(tl, { lookX: -0.85, lookY: 0.35 }, { duration: 0.25 }, 1.9);
        this.X(tl, { gx: -0.6, gy: -0.6 }, { duration: 0.2 }, 1.7);
        tl.add(this.mouse.talk(voice('share', 0)), lead + 0.02);
        this.O(tl, { rot: -10, headRot: -6 }, { duration: 0.25, ease: 'power2.out' }, lead + 0.15);
        this.O(tl, { rot: 0, headRot: 0 }, { duration: 0.35, ease: 'back.out(1.6)' }, lead + 0.5);
        this.M(tl, { eyes: EYES.happy }, {}, lead + 0.7);
      },
      // « Je partage. »: she takes the apple in both hands and breaks it in two.
      tl => {
        this.O(
          tl,
          { armNX: 30, armNY: 104, armNB: 2, armFX: 34, armFY: 110, armFB: -4 },
          { duration: 0.3 },
          0,
        );
        this.X(tl, { gx: -0.3, gy: 0.8 }, { duration: 0.15 }, 0);
        this.O(tl, { headRot: -6, eyes: MOUSE_EYES.open }, { duration: 0.3 }, 0.1);
        this.O(tl, { sy: 0.97 }, { duration: 0.15 }, 0.3);
        tl.add(this.mouse.talk(voice('share', 1)), 0.05);
        const crack = 0.5;
        tl.set(this.items.apple.s, { show: 0 }, crack);
        this.put(tl, 'halfB', 'mouseNear', crack);
        this.put(tl, 'halfA', 'mouseFar', crack);
        this.O(
          tl,
          { armNX: 8, armNY: 100, armFX: 58, armFY: 110, sy: 1 },
          { duration: 0.18, ease: 'back.out(2)' },
          crack,
        );
        this.O(tl, { eyes: MOUSE_EYES.happy, headRot: 0 }, { duration: 0.2 }, crack + 0.2);
        this.X(tl, { gx: -0.6, gy: -0.6 }, { duration: 0.2 }, crack + 0.25);
        this.M(tl, { eyeOpen: 1.2 }, { duration: 0.15 }, crack + 0.05);
        this.M(tl, { eyes: EYES.happy, eyeOpen: 1 }, {}, crack + 0.4);
        tl.addLabel('still', crack + 0.4);
      },
      // « La souris partage la pomme. »: she steps up to Milo and holds out a half; he
      // takes it. She moves her own half into her near hand.
      tl => {
        this.mouseWalk(tl, mouseDown, mouseNear, 0, { step: 0.16 });
        this.O(tl, { armNX: -8, armNY: 94, armNB: -4 }, { duration: 0.3, ease: 'power2.out' }, 0.4);
        this.M(tl, { eyes: EYES.open, lookX: -0.7, lookY: 0.6 }, { duration: 0.2 }, 0.3);
        this.M(tl, { ...pawDown, headY: 2 }, { duration: 0.5, ease: 'power2.inOut' }, 0.35);
        this.give(tl, 'halfB', 'miloPaw', 0.9, 0.18, 6);
        this.M(tl, { ...miloHolds, rot: 0, sy: 1, sx: 1, headY: 0 }, { duration: 0.45 }, 1.1);
        this.M(tl, { eyes: EYES.happy, lookX: -0.85, lookY: 0.35 }, { duration: 0.2 }, 1.3);
        this.O(tl, { armNX: 26, armNY: 106, armNB: 2, armFX: 30, armFY: 108 }, { duration: 0.3 }, 1.15);
        this.give(tl, 'halfA', 'mouseNear', 1.5, 0.12);
        this.O(tl, { ...mouseHolds, armFX: 98, armFY: 118, armFB: 3 }, { duration: 0.3 }, 1.65);
      },
    ],
    eat: [
      // « Merci ! »; then he takes a bite of his half and chews, his mouth shut.
      tl => {
        this.M(tl, { armLX: 86, armLY: 230 }, { duration: 0.3 }, 0);
        tl.add(this.milo.talk(voice('eat', 0)), 0.08);
        this.M(tl, { headY: 4 }, { duration: 0.15, ease: 'sine.inOut' }, 0.55);
        this.M(tl, { headY: 0 }, { duration: 0.3, ease: 'sine.inOut' }, 0.7);
        const bite = 1.3;
        this.M(
          tl,
          { eyes: EYES.open, mouth: MOUTH.oh, mouthOpen: 0.2, lookX: -0.5, lookY: 0.5 },
          { duration: 0.01 },
          bite - 0.1,
        );
        this.M(tl, { mouthOpen: 1 }, { duration: 0.2, ease: 'power2.out' }, bite - 0.1);
        this.M(tl, { armLX: 112, armLY: 202, armLB: -10 }, { duration: 0.25, ease: 'power2.out' }, bite);
        this.M(tl, { mouth: MOUTH.smile, eyes: EYES.happy }, {}, bite + 0.3);
        tl.set(this.items.halfB.s, { bitten: 1 }, bite + 0.3);
        this.M(tl, { headY: 3 }, { duration: 0.06 }, bite + 0.3);
        this.M(tl, { headY: 0, ...miloHolds }, { duration: 0.35 }, bite + 0.38);
        tl.to(
          this.milo.s,
          { headY: 2, duration: 0.12, ease: 'sine.inOut', repeat: 3, yoyo: true },
          bite + 0.45,
        );
        tl.addLabel('still', bite + 0.35);
      },
      // « Je mange la pomme. Miam, miam ! »: she bites hers; he puts the rest of his in
      // his mouth, and she the rest of hers; she pats her tummy, and their paws are free.
      tl => {
        this.O(tl, { armNX: 12, armNY: 86, armNB: -6, eyes: MOUSE_EYES.open }, { duration: 0.25 }, 0);
        tl.add(this.mouse.talk(voice('eat', 1)), 0.05);
        this.O(tl, { headRot: -8 }, { duration: 0.1 }, 0.3);
        tl.set(this.items.halfA.s, { bitten: 1 }, 0.38);
        this.O(tl, { headRot: 0 }, { duration: 0.2 }, 0.45);
        this.O(tl, { ...mouseHolds, eyes: MOUSE_EYES.happy }, { duration: 0.3 }, 0.55);
        // He chews, then the rest of his half goes in.
        tl.to(this.milo.s, { headY: 2, duration: 0.12, ease: 'sine.inOut', repeat: 3, yoyo: true }, 0.25);
        const his = 0.8;
        this.M(tl, { eyes: EYES.open, mouth: MOUTH.oh, mouthOpen: 0.2 }, { duration: 0.01 }, his);
        this.M(tl, { mouthOpen: 1 }, { duration: 0.2, ease: 'power2.out' }, his);
        this.M(tl, { armLX: 112, armLY: 202, armLB: -10 }, { duration: 0.25, ease: 'power2.out' }, his);
        this.eatUp(tl, 'halfB', his + 0.25);
        this.M(tl, { mouth: MOUTH.smile, eyes: EYES.happy }, {}, his + 0.32);
        this.M(tl, { headY: 3 }, { duration: 0.06 }, his + 0.32);
        this.M(tl, { headY: 0, ...armsRest }, { duration: 0.4 }, his + 0.4);
        tl.to(
          this.milo.s,
          { headY: 2, duration: 0.14, ease: 'sine.inOut', repeat: 5, yoyo: true },
          his + 0.5,
        );
        // The rest of hers goes in too.
        const hers = 1.0;
        this.O(tl, { armNX: 12, armNY: 86, armNB: -6 }, { duration: 0.2 }, hers);
        this.O(tl, { headRot: -8 }, { duration: 0.1 }, hers + 0.15);
        this.eatUp(tl, 'halfA', hers + 0.2);
        this.O(tl, { headRot: 0 }, { duration: 0.2 }, hers + 0.28);
        // « Miam, miam ! »: both paws on her tummy, patting it.
        this.O(
          tl,
          { armNX: 62, armNY: 114, armNB: 6, armFX: 72, armFY: 118, armFB: 2 },
          { duration: 0.25 },
          hers + 0.35,
        );
        [1.65, 1.85, 2.05, 2.25].forEach(at => {
          this.O(tl, { armNY: 107, armFY: 111 }, { duration: 0.09, ease: 'sine.inOut' }, at);
          this.O(tl, { armNY: 114, armFY: 118 }, { duration: 0.1, ease: 'sine.inOut' }, at + 0.09);
        });
        this.hop(tl, 1.6, 6);
        tl.addLabel('still', 1.9);
        this.O(tl, { ...mouseArms }, { duration: 0.35 }, 2.45);
      },
    ],
    party: [
      // « Youpi ! »: the apple is eaten. Both throw their arms up and jump for joy, and
      // come down again.
      tl => {
        tl.add(this.mouse.talk(voice('party', 0)), 0.05);
        this.O(tl, { ...mouseArmsUp, eyes: MOUSE_EYES.happy }, { duration: 0.2, ease: 'back.out(2)' }, 0);
        this.O(tl, { sy: 0.86, sx: 1.06 }, { duration: 0.1, ease: 'power2.out' }, 0.05);
        this.O(tl, { y: -30, sy: 1.08, sx: 0.95 }, { duration: 0.22, ease: 'power2.out' }, 0.15);
        this.O(tl, { y: 0, sy: 1, sx: 1 }, { duration: 0.2, ease: 'power2.in' }, 0.37);
        this.land(tl, 0.57);
        this.M(
          tl,
          { ...miloArmsUp, eyes: EYES.happy, mouth: MOUTH.laugh },
          { duration: 0.24, ease: 'power2.out' },
          0.05,
        );
        tl.to(this.milo.s, { y: -14, sy: 1.04, sx: 0.97, duration: 0.17, ease: 'power2.out' }, 0.25);
        tl.to(this.milo.s, { y: 0, sy: 0.92, sx: 1.05, duration: 0.15, ease: 'power2.in' }, 0.42);
        tl.to(this.milo.s, { sy: 1, sx: 1, duration: 0.4, ease: 'elastic.out(1.1, 0.4)' }, 0.57);
        tl.addLabel('still', 0.3);
        this.O(tl, { ...mouseArms }, { duration: 0.4 }, 0.95);
        this.M(tl, { ...armsRest, mouth: MOUTH.smile }, { duration: 0.4 }, 1.0);
      },
      // « Je danse ! »: he sways one way and the other, and ta-da, a hop with his arms up.
      tl => {
        tl.add(this.milo.talk(voice('party', 1)), 0.05);
        this.sway(tl, miloRight, 0);
        this.sway(tl, miloLeft, 0.5);
        const tada = 1.0;
        this.M(
          tl,
          { ...miloArmsUp, x: 0, rot: 0, headRot: 0, footLY: 0, footL: 0, footRY: 0, footR: 0 },
          { duration: 0.24, ease: 'power2.out' },
          tada,
        );
        tl.to(this.milo.s, { y: -14, sy: 1.04, sx: 0.97, duration: 0.17, ease: 'power2.out' }, tada + 0.2);
        tl.to(this.milo.s, { y: 0, sy: 0.92, sx: 1.05, duration: 0.15, ease: 'power2.in' }, tada + 0.37);
        tl.to(this.milo.s, { sy: 1, sx: 1, duration: 0.4, ease: 'elastic.out(1.1, 0.4)' }, tada + 0.52);
        this.M(tl, { ...armsRest }, { duration: 0.4 }, tada + 0.62);
        [0.25, 0.75].forEach(at => {
          this.O(tl, { sy: 0.95 }, { duration: 0.12, ease: 'sine.inOut' }, at);
          this.O(tl, { sy: 1 }, { duration: 0.15, ease: 'sine.inOut' }, at + 0.12);
        });
      },
      // « Je tourne ! »: her arms up, she turns right round with a hop, and they stand
      // there happy: the story ends.
      tl => {
        this.O(
          tl,
          { armNX: -8, armNY: 38, armNB: -34, armFX: 124, armFY: 46, armFB: 13 },
          { duration: 0.2, ease: 'power2.out' },
          0,
        );
        tl.add(this.mouse.talk(voice('party', 2)), 0.05);
        this.O(tl, { y: -14, sy: 1.05 }, { duration: 0.2, ease: 'power2.out' }, 0.1);
        this.X(tl, { face: 1 }, { duration: 0.28, ease: 'power1.inOut' }, 0.15);
        this.X(tl, { face: -1 }, { duration: 0.28, ease: 'power1.inOut' }, 0.43);
        this.O(tl, { y: 0, sy: 0.94 }, { duration: 0.2, ease: 'power2.in' }, 0.55);
        this.O(tl, { sy: 1 }, spring(0.35), 0.75);
        this.O(tl, { ...mouseArms }, { duration: 0.35 }, 0.8);
        this.M(tl, { headRot: 6 }, { duration: 0.3, ease: 'sine.inOut' }, 0.15);
        this.M(tl, { headRot: -3 }, { duration: 0.35, ease: 'sine.inOut' }, 0.45);
        this.M(tl, { headRot: 0 }, { duration: 0.3, ease: 'sine.inOut' }, 0.8);
      },
    ],
  };

  // Shorthands: a move of Milo's, of the mouse's, of what is moved around her, of the
  // props.
  private M(tl: gsap.core.Timeline, pose: MiloPose, vars: gsap.TweenVars, at: number) {
    this.milo.to(tl, pose, vars, at);
  }
  private O(tl: gsap.core.Timeline, pose: MousePose, vars: gsap.TweenVars, at: number) {
    this.mouse.to(tl, pose, vars, at);
  }
  private X(tl: gsap.core.Timeline, extra: Partial<MouseExtra>, vars: gsap.TweenVars, at: number) {
    tl.to(this.m, { duration: 0.3, ease: 'power2.inOut', ...extra, ...vars }, at);
  }
  private P(tl: gsap.core.Timeline, props: Partial<Props>, vars: gsap.TweenVars, at: number) {
    tl.to(this.p, { ...props, ...vars }, at);
  }
  // A small hop of the mouse's where she is.
  private hop(tl: gsap.core.Timeline, at: number, height = 12) {
    this.O(tl, { y: -height, sy: 1.06 }, { duration: 0.14, ease: 'power2.out' }, at);
    this.O(tl, { y: 0, sy: 0.94 }, { duration: 0.14, ease: 'power2.in' }, at + 0.14);
    this.O(tl, { sy: 1 }, spring(0.3), at + 0.28);
  }
  // She turns round to face the other way (1: left, −1: right), with a little hop.
  private turn(tl: gsap.core.Timeline, face: 1 | -1, at: number, height = 8) {
    this.X(tl, { face }, { duration: 0.26, ease: 'power2.inOut' }, at);
    this.O(tl, { y: -height }, { duration: 0.13, ease: 'power2.out' }, at);
    this.O(tl, { y: 0 }, { duration: 0.13, ease: 'power2.in' }, at + 0.13);
  }
  // She lands from a leap: a squash and a spring back.
  private land(tl: gsap.core.Timeline, at: number) {
    this.O(tl, { sy: 0.86, sx: 1.08 }, { duration: 0.06, ease: 'power2.out' }, at);
    this.O(tl, { sy: 1, sx: 1 }, spring(0.45), at + 0.06);
  }
  // She walks or runs (`gait` above 1: longer strides, a bounce off the ground) from one
  // place to another, facing the way she goes. Her steps start and end at the middle of a
  // stride, both feet under her, so that no foot slides; she moves on by one stride a
  // step. Returns when she stops.
  private mouseWalk(
    tl: gsap.core.Timeline,
    from: number,
    to: number,
    at: number,
    { step = 0.16, gait = 1, settle = true } = {},
  ) {
    const distance = Math.abs(to - from);
    const steps = Math.max(1, Math.round(distance / (mouseStride * gait * mouseScale)));
    const walk = distance / (steps * mouseStride * mouseScale);
    const seconds = steps * step;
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
      tl.to(this.m, { bound: 5, duration: 0.1 }, at);
      tl.to(this.m, { bound: 0, duration: 0.1 }, end - 0.05);
    }
    tl.to(this.mouse.s, { walk: 0, duration: 0.18, ease: 'power2.out' }, end);
    if (settle) {
      this.O(tl, { rot: -5 }, { duration: 0.14, ease: 'power2.out' }, end);
      this.O(tl, { rot: 0 }, { duration: 0.5, ease: 'elastic.out(1.1, 0.45)' }, end + 0.14);
    }
    return end;
  }
  // She leaps to a place on the grass, or onto one of Milo's marks, on an arc `hop` high;
  // she lands where the mark is at that moment.
  // With `lag` above 1 she goes up first and across later; below 1, across first.
  private leap(
    tl: gsap.core.Timeline,
    to: { x: number } | Perch,
    at: number,
    seconds: number,
    hop: number,
    lag = 1,
  ) {
    tl.call(
      () => {
        this.perchFrom = { ...this.mouseAt };
        if (typeof to === 'string') this.perch = to;
        else {
          this.perch = null;
          this.m.x = to.x;
        }
        this.m.hop = hop;
        this.m.lag = lag;
      },
      [],
      at,
    );
    tl.fromTo(
      this.m,
      { along: 0 },
      { along: 1, duration: seconds, ease: 'none', immediateRender: false },
      at,
    );
  }
  // Her jump, as in the garden's game, `height` in her own units: she crouches, pushes
  // off with her arms up, floats at the top, lands in a squash and settles. Returns the
  // moment she is at the top.
  private mouseJump(tl: gsap.core.Timeline, at: number, height: number) {
    const s = this.mouse.s;
    const crouch = 0.24;
    const rise = 0.45;
    const fall = 0.38;
    const off = at + crouch;
    const top = off + rise;
    tl.to(s, { ...mouseJump.crouch, duration: crouch, ease: 'power2.inOut' }, at)
      .to(s, { ...mouseArmsUp, duration: 0.24, ease: 'power3.out' }, off - 0.06)
      .set(s, { eyes: MOUSE_EYES.happy }, off + 0.02)
      .to(s, { y: -height, duration: rise, ease: 'power2.out' }, off)
      .to(s, { sy: 1.12, sx: 0.92, duration: 0.11, ease: 'power2.out' }, off)
      .to(s, { sy: 1.02, sx: 0.99, duration: 0.3, ease: 'sine.out' }, off + 0.11)
      .to(s, { ...mouseJump.push, duration: 0.12, ease: 'power2.out' }, off)
      .to(s, { ...mouseJump.float, duration: 0.3, ease: 'sine.inOut' }, off + 0.14)
      .to(s, { y: 0, duration: fall, ease: 'power2.in' }, top)
      .to(s, { sy: 1.06, sx: 0.96, duration: 0.18, ease: 'power1.in' }, top + 0.15)
      .to(s, { ...mouseArms, duration: 0.42, ease: 'back.out(1.6)' }, top + fall - 0.06)
      .to(s, { sy: 0.84, sx: 1.1, duration: 0.08, ease: 'power2.out' }, top + fall)
      .to(s, { sy: 1, sx: 1, duration: 0.6, ease: 'elastic.out(1.1, 0.35)' }, top + fall + 0.08)
      .to(s, { ...mouseJump.land, duration: 0.08, ease: 'power2.out' }, top + fall + 0.02)
      .to(s, { ...mouseJump.settle, duration: 0.7, ease: 'elastic.out(1, 0.3)' }, top + fall + 0.1)
      .set(s, { eyes: MOUSE_EYES.open }, top + fall + 0.35);
    return top;
  }
  // Milo's jump, as in the garden's game. Returns the moment he is at the top.
  private miloJump(tl: gsap.core.Timeline, at: number, height: number) {
    const s = this.milo.s;
    const crouch = 0.26;
    const rise = 0.4;
    const fall = 0.34;
    const off = at + crouch;
    const top = off + rise;
    this.M(tl, { eyes: EYES.open, mouth: MOUTH.smile }, {}, at);
    tl.to(s, { ...miloJump.crouch, duration: crouch, ease: 'power2.inOut' }, at)
      .to(s, { ...miloJump.air, duration: 0.24, ease: 'power3.out' }, off - 0.06)
      .set(s, { eyes: EYES.happy, mouth: MOUTH.laugh }, off + 0.02)
      .to(s, { y: -height, duration: rise, ease: 'power2.out' }, off)
      .to(s, { sy: 1.12, sx: 0.92, duration: 0.11, ease: 'power2.out' }, off)
      .to(s, { sy: 1.02, sx: 0.99, duration: 0.26, ease: 'sine.out' }, off + 0.11)
      .to(s, { ...miloJump.push, duration: 0.12, ease: 'power2.out' }, off)
      .to(s, { ...miloJump.float, duration: 0.3, ease: 'sine.inOut' }, off + 0.14)
      .to(s, { y: 0, duration: fall, ease: 'power2.in' }, top)
      .to(s, { sy: 1.06, sx: 0.96, duration: 0.18, ease: 'power1.in' }, top + 0.12)
      .to(s, { ...miloJump.rest, duration: 0.42, ease: 'back.out(1.6)' }, top + fall - 0.06)
      .to(s, { sy: 0.84, sx: 1.1, duration: 0.08, ease: 'power2.out' }, top + fall)
      .to(s, { sy: 1, sx: 1, duration: 0.6, ease: 'elastic.out(1.1, 0.35)' }, top + fall + 0.08)
      .to(s, { ...miloJump.land, duration: 0.08, ease: 'power2.out' }, top + fall + 0.02)
      .to(s, { ...miloJump.settle, duration: 0.7, ease: 'elastic.out(1, 0.3)' }, top + fall + 0.1)
      .set(s, { eyes: EYES.open, mouth: MOUTH.smile }, top + fall + 0.35);
    return top;
  }
  // One sway of the garden's dance, on a beat of half a second: the arms lead, the body
  // leans, the head tips a moment later, a foot taps down and the other comes up.
  private sway(tl: gsap.core.Timeline, to: MiloPose, at: number) {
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
      at - 0.04,
    )
      .to(s, { ...pick(['x', 'rot']), duration: beat, ease: 'sine.inOut' }, at)
      .to(s, { ...pick(['headRot']), duration: beat, ease: 'sine.inOut' }, at + 0.07)
      .to(s, { ...pick(['footLY', 'footL', 'footRY', 'footR']), duration: beat, ease: 'sine.inOut' }, at)
      .to(s, { y: 0, sy: 0.93, sx: 1.04, duration: beat * 0.45, ease: 'power2.in' }, at)
      .to(s, { y: -4, sy: 1, sx: 1, duration: beat * 0.55, ease: 'power2.out' }, at + beat * 0.45);
  }
  // Milo walks to the left from one place to another, a step every `step` seconds: his
  // feet start and end under him, mid-stride, so that none slides. Returns when he stops.
  private miloWalk(tl: gsap.core.Timeline, from: number, to: number, at: number, step: number) {
    const distance = from - to;
    const steps = Math.max(1, Math.round(distance / (75 * miloScale)));
    const stride = distance / miloScale / steps;
    const end = at + steps * step;
    tl.set(this.w, { stride, step: 0.5, x: from }, at);
    tl.to(this.w, { walk: 1, duration: 0.08 }, at);
    tl.to(this.w, { step: steps + 0.5, x: to, duration: steps * step, ease: 'none' }, at);
    tl.to(this.w, { walk: 0, duration: 0.22, ease: 'power2.out' }, end);
    this.M(tl, { sy: 0.95, sx: 1.03 }, { duration: 0.1, ease: 'power2.out' }, end + 0.05);
    this.M(tl, { sy: 1, sx: 1 }, spring(0.45), end + 0.15);
    return end;
  }
  // What is held: put in a hand at once, or handed from one to another.
  private put(tl: gsap.core.Timeline, name: ItemName, to: Holder, at: number) {
    const item = this.items[name];
    tl.call(
      () => {
        item.on = to;
        item.s.along = 1;
      },
      [],
      at,
    );
    tl.set(item.s, { show: 1 }, at);
  }
  // Eaten up: what is held goes into the mouth, shrinking as it goes.
  private eatUp(tl: gsap.core.Timeline, name: ItemName, at: number) {
    tl.to(this.items[name].s, { show: 0, duration: 0.12, ease: 'power2.in' }, at);
  }
  private give(tl: gsap.core.Timeline, name: ItemName, to: Holder, at: number, seconds: number, hop = 0) {
    const item = this.items[name];
    tl.call(
      () => {
        item.from = { ...item.at };
        item.on = to;
        item.s.hop = hop;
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

  private part(name: string) {
    return this.parts.get(name)!;
  }
  // Where a point of an element is now, in the picture's own coordinates.
  private local(el: Element, x: number, y: number): Pt {
    const matrix = this.inverse.multiply((el as SVGGraphicsElement).getScreenCTM()!);
    const point = new DOMPoint(x, y).matrixTransform(matrix);
    return { x: point.x, y: point.y };
  }
  private inMouse(name: string) {
    return this.part('mouse').querySelector(`[data-p="${name}"]`)!;
  }
  private inMilo(name: string) {
    return this.part('milo').querySelector(`[data-${name === 'head' ? 'anchor' : 'p'}="${name}"]`)!;
  }
  // Where a thing held is, for each holder; and where the mouse stands on Milo.
  private holder(on: Holder): Pt {
    if (on === 'tree') return appleTree;
    if (on === 'mouseNear') return this.local(this.inMouse('handN'), -10, 0);
    if (on === 'miloPaw') return this.local(this.inMilo('pawL'), 0, -20);
    // Her far hand, where her rig draws it (her walk swings it).
    const s = this.mouse.s;
    const swing = Math.sin(Math.PI * s.step) * s.walk;
    return this.local(this.inMouse('body'), s.armFX + swing * 7 + 10, s.armFY);
  }
  private perchAt(): Pt {
    return this.local(this.inMilo('head'), 0, 1);
  }

  // Once a frame: the puppets take their pose, then whatever stands on them or is held
  // is put where they are.
  private tick = () => {
    const screen = this.svg.getScreenCTM();
    if (!screen) return;
    this.inverse = screen.inverse();
    const time = this.still ? 0 : gsap.ticker.time;
    this.drawMilo();
    this.drawMouse(time);
    for (const item of Object.values(this.items)) {
      const { s } = item;
      item.el.setAttribute('display', s.show > 0.001 && item.on ? 'inline' : 'none');
      if (!item.on || s.show <= 0.001) continue;
      const target = this.holder(item.on);
      const at =
        s.along >= 1
          ? target
          : {
              x: item.from.x + (target.x - item.from.x) * s.along,
              y: item.from.y + (target.y - item.from.y) * s.along - s.hop * Math.sin(Math.PI * s.along),
            };
      item.at = at;
      const size = 0.4 + 0.6 * Math.min(1, s.show);
      item.el.setAttribute('transform', `translate(${round(at.x)} ${round(at.y)}) scale(${round(size)})`);
      item.el.setAttribute('opacity', String(round(Math.min(1, s.show))));
      item.bite?.setAttribute('display', s.bitten > 0.5 ? 'inline' : 'none');
    }
    const { p } = this;
    const stalk = this.part('stalk');
    const length = 14 + 22 * p.stalk;
    stalk.setAttribute(
      'd',
      `M${appleTree.x + 3} 50l${round(Math.sin((p.stalkRot * Math.PI) / 180) * length)} ${round(length)}`,
    );
    const sparkle = this.part('sparkle');
    sparkle.setAttribute('opacity', String(round(Math.min(1, p.sparkle))));
    const twinkle = this.still ? 1 : 1 + 0.12 * Math.sin(time * 6);
    sparkle.setAttribute(
      'transform',
      `translate(${appleTree.x} ${appleTree.y}) scale(${round((0.6 + 0.4 * p.sparkle) * twinkle)})`,
    );
    const stars = this.part('stars');
    stars.setAttribute('opacity', String(round(p.stars)));
    if (p.stars > 0.001) {
      const head = this.local(this.inMouse('head'), 67, 54);
      [0, 1, 2].forEach(index => {
        const turn = (this.still ? 0.6 : time * 2.4) + (index * Math.PI * 2) / 3;
        const depth = 0.55 + 0.15 * Math.sin(turn);
        this.part(`star-${index}`).setAttribute(
          'transform',
          `translate(${round(head.x + 30 * Math.cos(turn))} ${round(head.y - 40 + 7 * Math.sin(turn))}) scale(${round(depth)})`,
        );
      });
    }
  };
  private drawMilo() {
    const { w } = this;
    const s = this.milo.s;
    // His walk: he rises over the foot on the grass and leans onto it, his head stays
    // upright and his paws swing; all this is laid over his pose for this frame only.
    const bounce = Math.abs(Math.sin(Math.PI * w.step)) * w.walk;
    const swing = Math.sin(Math.PI * w.step) * w.walk;
    const add: MiloPose = {
      y: -bounce * 6,
      rot: -swing * 3,
      headRot: swing * 2.5,
      armLX: -swing * 7,
      armRX: -swing * 7,
      armLY: -swing * 7,
      armRY: swing * 7,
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
        const lift = planted ? 0 : Math.sin(Math.PI * along) * 16 * w.walk;
        // A foot on the grass stays on it while his body rises and leans.
        const y = bounce * 6 - lift - ((restX as number) - 160) * Math.sin(lean);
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
    const high = Math.max(0, -s.y) * miloScale;
    const near = 1 - 0.5 * Math.min(1, high / 60);
    const shadow = this.part('miloShadow');
    shadow.setAttribute('cx', String(round(w.x + s.x * miloScale)));
    shadow.setAttribute('rx', String(round(62 * near * s.sx)));
    shadow.setAttribute('opacity', String(round(0.35 * (0.4 + 0.6 * near))));
  }
  private drawMouse(time: number) {
    const { m } = this;
    const s = this.mouse.s;
    const target = this.perch ? this.perchAt() : { x: m.x, y: grass };
    const at =
      m.along >= 1
        ? target
        : {
            x: this.perchFrom.x + (target.x - this.perchFrom.x) * m.along ** m.lag,
            y:
              this.perchFrom.y +
              (target.y - this.perchFrom.y) * m.along -
              m.hop * Math.sin(Math.PI * m.along),
          };
    this.mouseAt = at;
    // Running, she is off the ground between one foot and the next.
    const bound = (1 - Math.abs(Math.sin(Math.PI * s.step))) * m.bound;
    const face = Math.abs(m.face) < 0.04 ? 0.04 * Math.sign(m.face || 1) : m.face;
    this.part('mouseAt').setAttribute(
      'transform',
      `translate(${round(at.x)} ${round(at.y - m.lift - bound)}) scale(${round(face * mouseScale)} ${mouseScale}) translate(-76 -${mouseFeet}) rotate(${round(m.tip)} 50 147)`,
    );
    this.mouse.render(time);
    // Her eye looks about, inside her head.
    const gaze = `translate(${round(m.gx * 3)} ${round(m.gy * 3)})`;
    const eye = this.inMouse('eyeOpen');
    if (s.eyes === MOUSE_EYES.open)
      eye.setAttribute('transform', `${gaze} ${about(50, 50, 0, 1, Math.max(0.08, s.eyeOpen))}`);
    this.inMouse('eyeHappy').setAttribute('transform', gaze);
    this.inMouse('eyeShut').setAttribute('transform', gaze);
    // Her shadow stays on the grass: small when she is high, long when she lies down; on
    // Milo she has none.
    const shadow = this.part('mouseShadow');
    const height = grass - at.y + m.lift + bound + Math.max(0, -s.y) * mouseScale;
    const near = 1 - 0.5 * Math.min(1, height / 80);
    const lying = Math.min(1, Math.abs(m.tip) / 64);
    const riding = this.perch && m.along >= 1;
    shadow.setAttribute('cx', String(round(at.x - lying * 30 * Math.sign(face))));
    shadow.setAttribute('rx', String(round((26 + lying * 22) * near)));
    shadow.setAttribute('opacity', String(riding ? 0 : round(0.4 * (0.4 + 0.6 * near))));
  }
}

// Which lines' moves carry on into the next line.
const carries = (scene: AppleScene, line: number) => scene === 'milo' && line === 0;

// One picture of the story: a page, and the line being said on it.
function ApplePicture({ scene, line, run }: { scene: AppleScene; line: number; run: number }) {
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
        <Garden apple={false}>
          <path data-s="stalk" fill="none" stroke="#724B39" strokeWidth="4" strokeLinecap="round" />
          <g data-s="sparkle" opacity="0">
            <path
              d="m-38-30-12-8m14 30-16 2m76-24 12-8m-14 30 16 2"
              stroke="#e8bb43"
              strokeWidth="4"
              strokeLinecap="round"
            />
          </g>
          <ellipse data-s="miloShadow" cy={grass + 1} ry="8" fill="#65885C" opacity=".35" />
          <ellipse data-s="mouseShadow" cy={grass + 1} rx="26" ry="5" fill="#65885C" opacity=".4" />
          <g data-s="miloAt">
            <g data-s="milo">
              <MiloPuppet outfit="apron" />
            </g>
          </g>
          <g data-s="mouseAt">
            <g data-s="mouse">
              <MousePuppet />
            </g>
          </g>
          <g data-s="apple" display="none">
            <WholeApple />
          </g>
          <g data-s="halfA" display="none">
            <HalfApple name="halfA" />
          </g>
          <g data-s="halfB" display="none">
            <HalfApple name="halfB" />
          </g>
          <g
            data-s="stars"
            fill="#F2B640"
            stroke="#C98A1C"
            strokeWidth="2"
            strokeLinejoin="round"
            opacity="0"
          >
            {[0, 1, 2].map(index => (
              <path key={index} data-s={`star-${index}`} d="M0-13 4-4 13 0 4 4 0 13-4 4-13 0-4-4Z" />
            ))}
          </g>
        </Garden>
      </svg>
    </div>
  );
}

export function GardenStory({ onHome }: { onHome: () => void }) {
  return (
    <StoryPlayer
      title={appleStory.title}
      contentId={appleStory.id}
      pages={pages}
      scene={(page, line, run) => <ApplePicture scene={pages[page].scene} line={line} run={run} />}
      onHome={onHome}
    />
  );
}
