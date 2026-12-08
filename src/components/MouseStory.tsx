import gsap from 'gsap';
import { useId, useLayoutEffect, useRef } from 'react';
import { cheeseStory, type CheeseScene } from '../content/mouseStory';
import type { Food } from '../content/week1';
import { FoodArt } from './Art';
import { EYES, MOUTH, MiloPuppet, MiloRig, miloRest, miloWhole, type MiloPose } from './rig/MiloRig';
import {
  MOUSE_EYES,
  MousePuppet,
  MouseRig,
  mouseRest,
  mouseStride,
  mouseWhole,
  type MousePose,
} from './rig/MouseRig';
import { Crumbs, Glass, Rumble } from './rig/needActs';
import { StoryPlayer, type StoryPage } from './StoryPlayer';

const sceneLabels: Record<CheeseScene, string> = {
  plate: 'Milo est à table devant un beau morceau de fromage',
  arrival: 'Une petite souris arrive sur la table et regarde le fromage',
  mine: 'Milo serre le fromage contre lui',
  bread: 'Milo cache le fromage sous son bras et tend du pain à la souris',
  pile: 'Milo tend d’autres aliments à la souris, qui croise les bras',
  hidden: 'Milo a posé le fromage sur sa tête et regarde ailleurs ; la souris renifle',
  milk: 'La souris tend un grand verre de lait à Milo, le fromage toujours sur sa tête',
  slide: 'Milo boit en penchant la tête ; le fromage glisse et la souris l’attrape',
  gone: 'La souris tient le fromage ; Milo, une moustache de lait, cherche le sien',
  share: 'La souris coupe le fromage en deux et en tend un morceau à Milo',
  feast: 'Milo et la souris mangent le fromage ensemble',
};

export type MouseArms = 'down' | 'hello' | 'up' | 'cheer' | 'crossed' | 'forward' | 'show';
export type MouseEyes = 'open' | 'shut' | 'happy';

// The mouse's head, facing left, in the 140 × 150 box she is drawn in.
export function MouseHead({ eyes, sniffing }: { eyes: MouseEyes; sniffing?: boolean }) {
  return (
    <g transform={sniffing ? 'rotate(16 68 60)' : undefined}>
      <circle cx="43" cy="24" r="18" fill="#b7b1c6" />
      <circle cx="43" cy="24" r="10.5" fill="#f2c1c1" />
      <circle cx="91" cy="22" r="20" fill="#b7b1c6" />
      <circle cx="91" cy="22" r="12" fill="#f2c1c1" />
      <path d="M45 37Q20 50 12 64q18 15 40 12Z" fill="#b7b1c6" />
      <circle cx="67" cy="54" r="30" fill="#b7b1c6" />
      <ellipse cx="61" cy="67" rx="8" ry="5" fill="#e9a9a9" opacity=".65" />
      <circle cx="14" cy="63" r="5.5" fill="#e58a8a" />
      <path d="M27 66l-13 9m15-5-8 13" fill="none" stroke="#8d86a0" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M31 73q7 5 14 0" fill="none" stroke="#47362f" strokeWidth="2.5" strokeLinecap="round" />
      {eyes === 'open' ? (
        <>
          <ellipse cx="50" cy="50" rx="4.5" ry="5.5" fill="#47362f" />
          <circle cx="48.5" cy="48" r="1.5" fill="#fff9ed" />
        </>
      ) : (
        <path
          d={eyes === 'happy' ? 'M44 52q6-7 12 0' : 'M44 49l12 3'}
          fill="none"
          stroke="#47362f"
          strokeWidth="3"
          strokeLinecap="round"
        />
      )}
      {sniffing && (
        <path
          d="M3 50q-5-6 0-12m-8 20q-8-12-1-26"
          fill="none"
          stroke="#8d86a0"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      )}
    </g>
  );
}

// A small mouse facing left, drawn in a 140 × 150 box.
export function Mouse({
  arms,
  eyes,
  sniffing,
  dancing,
}: {
  arms: MouseArms;
  eyes: MouseEyes;
  sniffing?: boolean;
  // In the garden her head, arms and feet each move on their own when she dances.
  dancing?: boolean;
}) {
  const armPaths: Record<MouseArms, string> = {
    down: 'M54 96q-8 10-6 20M93 98q8 10 5 20',
    hello: 'M54 94q-16-4-21-24M93 98q8 10 5 20',
    up: 'M56 92q-24-30-17-80M94 92q24-30 17-80',
    // Raised to the sides, clear of her face, as she jumps.
    cheer: 'M54 95q-22-5-29-32M95 97q22-5 29-32',
    crossed: 'M51 99q17 14 39 3M93 99q-17 14-39 3',
    forward: 'M55 95q-14 3-28-5M58 105q-14 5-28 1',
    // One hand held up beside her, away from her face, to show it.
    show: 'M54 96q-8 10-6 20M95 97q22-5 29-32',
  };
  return (
    <>
      <path
        d="M102 130q34 6 30-24-3-15-15-9"
        fill="none"
        stroke="#e9a9a9"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <ellipse
        className={dancing ? 'dance-foot-a' : undefined}
        cx="62"
        cy="142"
        rx="12"
        ry="5.5"
        fill="#e9a9a9"
      />
      <ellipse
        className={dancing ? 'dance-foot-b' : undefined}
        cx="91"
        cy="142"
        rx="12"
        ry="5.5"
        fill="#e9a9a9"
      />
      <ellipse cx="76" cy="105" rx="33" ry="37" fill="#b7b1c6" />
      <ellipse cx="70" cy="111" rx="20" ry="25" fill="#efeaf3" />
      <path d="M53 82h31l-15 22Z" fill="#f8d767" stroke="#e8bb43" strokeWidth="2" strokeLinejoin="round" />
      <g
        className={dancing ? 'dance-head' : undefined}
        style={dancing ? { transformOrigin: '70px 82px' } : undefined}
      >
        <MouseHead eyes={eyes} sniffing={sniffing} />
      </g>
      {dancing ? (
        // Both arms in the air, each swinging from its shoulder.
        <g fill="none" stroke="#a49db7" strokeWidth="9" strokeLinecap="round">
          <path className="dance-arm" style={{ transformOrigin: '54px 95px' }} d="M54 95q-20-4-27-27" />
          <path className="dance-arm" style={{ transformOrigin: '95px 97px' }} d="M95 97q20-4 27-27" />
        </g>
      ) : (
        <path d={armPaths[arms]} fill="none" stroke="#a49db7" strokeWidth="9" strokeLinecap="round" />
      )}
    </>
  );
}

// ---------- « Pas mon fromage ! », played by puppets ----------
//
// Milo stands behind his café table, which hides him from the tummy down, so that his
// paws can reach what is on it; the mouse stands on the table. Both puppets stay on the
// picture for the whole story and a `Stage` poses them, as in LadybirdStory.tsx: each line
// of each page adds its moves to a timeline, each move starts from wherever the puppet
// is, and the last line of a page ends where the next page starts.
//
// The things of the story (the cheese and its two halves, the bread, the apple, the
// banana, the glass of milk) are each in one place at a time: in a paw (drawn in that
// paw, behind it, so that the paw grips it), on the table, on the plate, on Milo's head,
// or on the way from one place to another. A thing on its way starts from where it is
// drawn and ends where its new place is at that moment, so that it lands in a paw that
// is still moving.

// Milo, drawn at the size of the mouse's games (he is about 1.75 times as tall as her).
const tableTop = 318;
const miloScale = 0.84375;
const miloAt = { x: 170, y: 70 };
const mouseScale = 8 / 7;
const mouseFeet = 350;
const mouseAt = { x: 460, y: mouseFeet - 147 * mouseScale };
const plateAt = { x: 305, y: 331 };
// Before she comes, she is off the picture, a whole walk away.
const mouseSteps = 16;
const mouseAway = mouseSteps * mouseStride;
// To hand him the glass she comes two steps nearer; for the cheese, one.
const near = 2 * mouseStride;

type Item = 'cheese' | 'halfL' | 'halfR' | 'bread' | 'apple' | 'banana' | 'glass';
type Slot = 'miloR' | 'miloL' | 'mouse';
type Mount = 'plate' | 'tableGlass' | 'tableLeft' | 'cut' | 'cutL' | 'cutR' | 'head';
type Place = Slot | Mount | 'none';
type Point = { x: number; y: number };
type Spot = Point & { rot?: number };
const items: Item[] = ['cheese', 'halfL', 'halfR', 'bread', 'apple', 'banana', 'glass'];
const isSlot = (place: Place): place is Slot => place === 'miloR' || place === 'miloL' || place === 'mouse';

// The middle of each thing in its own drawing (a food's 180 × 180 box, the glass's
// coordinates), and how big it is drawn on the picture.
const middles: Record<Item, Point> = {
  cheese: { x: 89, y: 92 },
  halfL: { x: 52, y: 95 },
  halfR: { x: 120, y: 92 },
  bread: { x: 90, y: 92 },
  apple: { x: 90, y: 100 },
  banana: { x: 84, y: 84 },
  glass: { x: -18, y: -18 },
};
const cheeseSize = 0.7;
const sizes: Record<Item, number> = {
  cheese: cheeseSize,
  halfL: cheeseSize,
  halfR: cheeseSize,
  bread: 0.5,
  apple: 0.5,
  banana: 0.5,
  glass: miloScale,
};
// Where the middle of a thing is from the paw that holds it, in the holder's own units.
const grips: Record<Slot, Partial<Record<Item, Point>>> = {
  miloR: {
    // Hugged against him, his paw on its right.
    cheese: { x: -14, y: -6 },
    // Held up from below, to offer.
    bread: { x: 8, y: -30 },
    apple: { x: 8, y: -30 },
    banana: { x: 14, y: -44 },
    // His paw grips its right side, as in the café game.
    glass: { x: -18, y: -18 },
    // Held up from below: he bites its top, and his paw stays well below his face.
    halfL: { x: 0, y: -42 },
  },
  miloL: { cheese: { x: -8, y: -12 }, glass: { x: -18, y: -18 } },
  mouse: {
    cheese: { x: -20, y: -20 },
    // Her hand under its bottom right corner.
    glass: { x: -20.7, y: -35.4 },
    // By its cut end, held out in front of her.
    halfL: { x: -21, y: -2 },
    // By its bottom right corner: lifted, its thick end comes to her mouth.
    halfR: { x: -16, y: -32 },
  },
};
const holderScale: Record<Slot, number> = { miloR: miloScale, miloL: miloScale, mouse: mouseScale };
// Where each thing sits when it is put down, by its middle, on the picture.
const glassMiddleY = tableTop + 2 - (30 + 18) * miloScale;
const cutAt = { x: 425, y: 338 - 51 * cheeseSize };
const mounts: Record<Exclude<Mount, 'head'>, Partial<Record<Item, Spot>>> = {
  plate: { cheese: { x: plateAt.x, y: plateAt.y - 51 * cheeseSize } },
  tableGlass: { glass: { x: 432, y: glassMiddleY + 42 } },
  tableLeft: { glass: { x: 206, y: glassMiddleY } },
  cut: {
    cheese: cutAt,
    halfL: { x: cutAt.x + (52 - 89) * cheeseSize, y: cutAt.y + 3 * cheeseSize },
    halfR: { x: cutAt.x + (120 - 89) * cheeseSize, y: cutAt.y },
  },
  cutL: { halfL: { x: cutAt.x + (52 - 89) * cheeseSize - 8, y: cutAt.y + 3 * cheeseSize } },
  cutR: { halfR: { x: cutAt.x + (120 - 89) * cheeseSize + 8, y: cutAt.y } },
};
// On his head the cheese sits on the top of it, a little sunk into the fur.
const onHead = { x: 0, y: -51 * (cheeseSize / miloScale) + 6 };

// Turns a point about another, by `deg` degrees (clockwise on the screen).
function turn(p: Point, about: Point, deg: number): Point {
  const a = (deg * Math.PI) / 180;
  const dx = p.x - about.x;
  const dy = p.y - about.y;
  return {
    x: about.x + dx * Math.cos(a) - dy * Math.sin(a),
    y: about.y + dx * Math.sin(a) + dy * Math.cos(a),
  };
}
// A point of the picture in Milo's own units, for a Milo leaning by `rot`.
function inMilo(p: Point, rot = 0): Point {
  return turn({ x: (p.x - miloAt.x) / miloScale, y: (p.y - miloAt.y) / miloScale }, { x: 160, y: 344 }, -rot);
}
// A point of the picture in the mouse's body, for a mouse at `x` leaning by `rot`.
function inMouse(p: Point, pose: { x?: number; rot?: number } = {}): Point {
  return turn(
    { x: (p.x - mouseAt.x) / mouseScale - (pose.x ?? 0), y: (p.y - mouseAt.y) / mouseScale },
    { x: 76, y: 147 },
    -(pose.rot ?? 0),
  );
}
// Where Milo's paw must be for `item`, held in it, to have its middle at `middle`.
function miloReach(item: Item, side: 'L' | 'R', middle: Point, rot = 0): MiloPose {
  const grip = grips[side === 'L' ? 'miloL' : 'miloR'][item]!;
  const at = inMilo(middle, rot);
  return side === 'L'
    ? { armLX: at.x - grip.x, armLY: at.y - grip.y }
    : { armRX: at.x - grip.x, armRY: at.y - grip.y };
}
function mouseReach(item: Item, middle: Point, pose: { x?: number; rot?: number } = {}): MousePose {
  const grip = grips.mouse[item]!;
  const at = inMouse(middle, pose);
  return { armNX: at.x - grip.x, armNY: at.y - grip.y };
}

type Decomposed = { x: number; y: number; rot: number; scale: number };
function decompose(m: DOMMatrix, middle: Point): Decomposed {
  const p = m.transformPoint(new DOMPoint(middle.x, middle.y));
  return { x: p.x, y: p.y, rot: (Math.atan2(m.b, m.a) * 180) / Math.PI, scale: Math.hypot(m.a, m.b) };
}
function compose({ x, y, rot, scale }: Decomposed, middle: Point) {
  return new DOMMatrix().translate(x, y).rotate(rot).scale(scale).translate(-middle.x, -middle.y);
}
const matrixText = (m: DOMMatrix) =>
  `matrix(${[m.a, m.b, m.c, m.d, m.e, m.f].map(n => Math.round(n * 1000) / 1000).join(' ')})`;

// The drink stays level however the glass turns, as in the café game: where its top is,
// from the middle of the glass straight down, for a glass turned by `deg` and `full`.
function drinkTop(deg: number, full: number) {
  const tipped = Math.min(1, Math.abs(deg) / 100);
  const fullTop = -32 + 20 * tipped;
  const emptyTop = 44 - 2 * tipped;
  return emptyTop + (fullTop - emptyTop) * full;
}

// Bites into a half of the cheese, in its 180 × 180 box: Milo bites the top of his, by
// its cut end; the mouse nibbles the thick end of hers.
const cutX = 84;
const biteR = 20;
function bitePlaces(side: 'L' | 'R') {
  const spot = side === 'L' ? { x: 76, y: 62 } : { x: 152, y: 100 };
  // Both bites go into the food from its right.
  const into = -1;
  const r = biteR;
  return [
    { cx: spot.x - into * r * 0.3, cy: spot.y - r * 0.35 },
    { cx: spot.x + into * r * 0.35, cy: spot.y + r * 0.75 },
    { cx: spot.x + into * r * 0.75, cy: spot.y - r * 0.6 },
  ];
}
function CheeseHalf({ side }: { side: 'L' | 'R' }) {
  const id = useId();
  return (
    <g>
      <clipPath id={`${id}c`}>
        <rect x={side === 'L' ? 0 : cutX} y="0" width={side === 'L' ? cutX : 180 - cutX} height="180" />
      </clipPath>
      <mask id={`${id}m`} maskUnits="userSpaceOnUse" x="-20" y="-20" width="220" height="220">
        <rect x="-20" y="-20" width="220" height="220" fill="#fff" />
        {bitePlaces(side).map((place, index) => (
          <circle key={index} data-bite={index} {...place} r="0" fill="#000" />
        ))}
      </mask>
      <g clipPath={`url(#${id}c)`}>
        <g mask={`url(#${id}m)`}>
          <svg width="180" height="180">
            <FoodArt food="cheese" />
          </svg>
          {/* The cut face, paler. */}
          <path
            d={side === 'L' ? `M${cutX - 5} 58 ${cutX} 56v83l-5 -1Z` : `M${cutX} 56l5 1v82l-5-1Z`}
            fill="#FFE291"
          />
        </g>
      </g>
    </g>
  );
}
function Content({ item }: { item: Item }) {
  if (item === 'glass') return <Glass drink="milk" turn={0} full={0.85} />;
  if (item === 'halfL') return <CheeseHalf side="L" />;
  if (item === 'halfR') return <CheeseHalf side="R" />;
  return (
    <svg width="180" height="180">
      <FoodArt food={item as Food} />
    </svg>
  );
}
// A thing as drawn in a paw: its middle where the grip puts it, at its size on the picture.
function Held({ slot }: { slot: Slot }) {
  return (
    <>
      {(Object.keys(grips[slot]) as Item[]).map(item => {
        const grip = grips[slot][item]!;
        const middle = middles[item];
        const scale = sizes[item] / holderScale[slot];
        return (
          <g
            key={item}
            data-copy={`${item}@${slot}`}
            visibility="hidden"
            transform={`translate(${grip.x} ${grip.y}) scale(${scale.toFixed(4)}) translate(${-middle.x} ${-middle.y})`}
          >
            <Content item={item} />
          </g>
        );
      })}
    </>
  );
}

type ThingState = { along: number; bites: number; full: number };
type Flight = { seconds: number; hop?: number; spin?: number; ease?: string };
class Thing {
  s: ThingState = { along: 1, bites: 0, full: 0.85 };
  at: Place = 'none';
  flying = false;
  from: Decomposed = { x: 0, y: 0, rot: 0, scale: 1 };
  hop = 0;
  spin = 0;
  shown?: DOMMatrix;
  copies = new Map<string, SVGGraphicsElement>();
  scene!: SVGGraphicsElement;
  constructor(readonly item: Item) {}
}

// Milo's poses, laid over his rest pose.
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
const restR: MiloPose = { armRX: miloRest.armRX, armRY: miloRest.armRY, armRB: miloRest.armRB, palmR: 0 };
const restL: MiloPose = { armLX: miloRest.armLX, armLY: miloRest.armLY, armLB: miloRest.armLB, palmL: 0 };
const pawsTummy: MiloPose = { armLX: 100, armLY: 232, armLB: 10, armRX: 220, armRY: 232, armRB: -10 };
const rubbing: MiloPose = { armLX: 148, armLY: 216, armLB: 12, armRX: 172, armRY: 216, armRB: -12 };
// Behind the table, under it: what he keeps there.
const underTable: MiloPose = { armRX: 246, armRY: 385, armRB: -4 };
const hug: MiloPose = { armRX: 180, armRY: 250, armRB: -10, armLX: 130, armLY: 252, armLB: 10 };
const cheeseAside: MiloPose = { armLX: 52, armLY: 244, armLB: 6 };
// His left paw goes up beside his head, and over it, and never across his face.
const sideUp: MiloPose = { armLX: 16, armLY: 150, armLB: 10 };
const overHead: MiloPose = { armLX: 52, armLY: 18, armLB: 14 };
const shrug: MiloPose = {
  armLX: 40,
  armLY: 218,
  armLB: -12,
  armRX: 280,
  armRY: 218,
  armRB: 12,
  palmL: 1,
  palmR: 1,
};
// The glass at his mouth, tipped (the café game's drinking pose), and lowered.
const glassAtMouth: MiloPose = { armRX: 234, armRY: 137, armRB: -22, holdR: -100 };
const glassDown: MiloPose = { armRX: 262, armRY: 222, armRB: -16, holdR: -8 };
// He takes the glass from the mouse here, and his half of the cheese.
const takeGlassAt = { x: miloAt.x + 294 * miloScale, y: miloAt.y + 219 * miloScale };
const takeHalfAt = { x: miloAt.x + 280 * miloScale, y: miloAt.y + 280 * miloScale };

// The mouse's poses.
const refusing: MousePose = {
  armNX: 88,
  armNY: 103,
  armNB: 10,
  armFX: 56,
  armFY: 103,
  armFB: -10,
  headRot: 9,
};
const armsDown: MousePose = {
  armNX: mouseRest.armNX,
  armNY: mouseRest.armNY,
  armNB: mouseRest.armNB,
  armFX: mouseRest.armFX,
  armFY: mouseRest.armFY,
  armFB: mouseRest.armFB,
};
const mouseTummy: MousePose = { armNX: 60, armNY: 122, armNB: -6, armFX: 90, armFY: 122, armFB: 6 };
const hugging: MousePose = { armNX: 44, armNY: 130, armNB: -6 };
const catching: MousePose = { armNX: -4, armNY: 44, armNB: -24, armFX: 118, armFY: 52, armFB: 12 };

// Each page begins where the page before it ends.
type Start = {
  milo: MiloPose;
  mouse?: MousePose;
  things: Partial<Record<Item, Place>>;
  bites?: Partial<Record<Item, number>>;
  full?: number;
  props?: Partial<Props>;
};
const propsRest = { moustache: 0, huh: 0 };
type Props = typeof propsRest;

const miloBase: MiloPose = { ...miloWhole, heldL: 1, heldR: 1 };
const mouseBase: MousePose = { ...mouseWhole, held: 1 };
const atTable = { cheese: 'plate', glass: 'tableGlass' } as const;
const presenting: MiloPose = { ...rubbing, eyes: EYES.happy, mouth: MOUTH.smile, lookY: 0.1 };
const alarmed: MiloPose = {
  lookX: 0.85,
  eyeOpen: 1.3,
  brows: 0.7,
  mouth: MOUTH.oh,
  mouthOpen: 0.5,
  headRot: 4,
  rot: -2,
};
const guarding: MiloPose = {
  ...hug,
  rot: -6,
  headRot: -6,
  lookX: 0.7,
  lookY: 0.1,
  mouth: MOUTH.sad,
  brows: 1,
};
const asideSad: MiloPose = { ...cheeseAside, mouth: MOUTH.sad, brows: 0.7, headRot: 2, lookX: 0.7 };
const innocent: MiloPose = { eyes: EYES.happy, lookX: -0.4, lookY: -0.3, mouth: MOUTH.smile };
const holdingGlass: MiloPose = { ...glassDown, eyes: EYES.happy, lookX: 0.3 };
const starts: Record<CheeseScene, Start> = {
  plate: { milo: {}, mouse: { x: mouseAway }, things: atTable },
  arrival: { milo: presenting, mouse: { x: mouseAway }, things: atTable },
  mine: { milo: alarmed, mouse: { headRot: 4 }, things: atTable },
  bread: {
    milo: guarding,
    mouse: { ...mouseTummy, armFX: mouseRest.armFX, armFY: mouseRest.armFY, headRot: -6, headY: 3 },
    things: { cheese: 'miloR', glass: 'tableGlass' },
  },
  pile: {
    milo: asideSad,
    mouse: { ...refusing, eyes: MOUSE_EYES.shut },
    things: { cheese: 'miloL', glass: 'tableGlass' },
  },
  hidden: {
    milo: { ...asideSad, brows: 1, sy: 0.97, headY: 5, lookX: 0.8, lookY: 0.2 },
    mouse: { ...refusing, headRot: -10 },
    things: { cheese: 'miloL', glass: 'tableGlass' },
  },
  milk: { milo: innocent, mouse: {}, things: { cheese: 'head', glass: 'tableGlass' } },
  slide: {
    milo: holdingGlass,
    mouse: { eyes: MOUSE_EYES.happy },
    things: { cheese: 'head', glass: 'miloR' },
  },
  gone: {
    milo: holdingGlass,
    mouse: { ...hugging, eyes: MOUSE_EYES.happy },
    things: { cheese: 'mouse', glass: 'miloR' },
    full: 0.2,
    props: { moustache: 1 },
  },
  share: {
    milo: {
      ...glassDown,
      lookX: 0.85,
      lookY: 0.3,
      eyeOpen: 1.2,
      mouth: MOUTH.oh,
      mouthOpen: 0.4,
      brows: 0.6,
    },
    mouse: hugging,
    things: { cheese: 'mouse', glass: 'miloR' },
    full: 0.2,
    props: { moustache: 1 },
  },
  feast: {
    milo: { armRX: 240, armRY: 244, armRB: -8, eyes: EYES.happy, lookX: 0.5 },
    mouse: { eyes: MOUSE_EYES.happy, headRot: 4 },
    things: { halfL: 'miloR', halfR: 'cutR', glass: 'tableLeft' },
    full: 0.2,
    props: { moustache: 1 },
  },
};

// The silences added to the recorded lines: before a line, for what must happen in the
// picture before it is said, and after it, for a move to finish.
const leads: Record<CheeseScene, (number | undefined)[]> = {
  plate: [600, 550],
  arrival: [2300, 350],
  mine: [350],
  bread: [1150, 0],
  pile: [1000, 0, 1000, 0],
  hidden: [1500],
  milk: [1250, 0],
  slide: [0],
  gone: [100, 950],
  share: [1450, 950, 0],
  feast: [1300, 0],
};
const pauses: Partial<Record<CheeseScene, number>> = { slide: 3700 };
const pages: (StoryPage & { scene: CheeseScene })[] = cheeseStory.pages.map(page => ({
  scene: page.scene,
  pause: pauses[page.scene] ?? page.pause,
  lines: page.lines.map((spoken, index) => ({ ...spoken, lead: leads[page.scene][index] || undefined })),
}));
const scenes = pages.map(page => page.scene);

const spring = (seconds = 0.45) => ({ duration: seconds, ease: 'elastic.out(1.1, 0.4)' });
const pop = { duration: 0.3, ease: 'back.out(2.5)' };

class Stage {
  private svg: SVGSVGElement;
  private milo: MiloRig;
  private mouse: MouseRig;
  private things = new Map<Item, Thing>();
  private p: Props = { ...propsRest };
  private parts = new Map<string, SVGElement>();
  private headAnchor: SVGGraphicsElement;
  private noseAnchor: SVGGraphicsElement;
  private rumble: SVGElement[];
  private crumbs: SVGElement[];
  private scene?: CheeseScene;
  private line = -1;
  private run = 0;
  private timeline?: gsap.core.Timeline;
  private idle: (gsap.core.Tween | gsap.core.Timeline)[] = [];
  private inverse = new DOMMatrix();
  // Without animation each line shows one picture, and nothing moves on its own.
  private still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  constructor(svg: SVGSVGElement) {
    this.svg = svg;
    svg.querySelectorAll<SVGElement>('[data-s]').forEach(el => this.parts.set(el.dataset.s!, el));
    this.milo = new MiloRig(this.part('milo'));
    this.mouse = new MouseRig(this.part('mouse'));
    this.headAnchor = this.milo.anchor('head');
    this.noseAnchor = this.milo.anchor('ring-nose');
    for (const item of items) {
      const thing = new Thing(item);
      thing.scene = svg.querySelector<SVGGraphicsElement>(`[data-item="${item}"]`)!;
      svg
        .querySelectorAll<SVGGraphicsElement>(`[data-copy^="${item}@"]`)
        .forEach(el => thing.copies.set(el.dataset.copy!.split('@')[1], el));
      this.things.set(item, thing);
    }
    this.rumble = ['rumbleL', 'rumbleR'].map(name => svg.querySelector<SVGElement>(`[data-x="${name}"]`)!);
    this.crumbs = [1, 2, 3].map(n => svg.querySelector<SVGElement>(`[data-x="crumb${n}"]`)!);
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
    this.idle.forEach(each => each.kill());
    gsap.killTweensOf([this.milo.s, this.mouse.s, this.p, ...this.rumble, ...this.crumbs]);
    this.things.forEach(thing => gsap.killTweensOf(thing.s));
  }

  // Show a line of a page. Going on to the next line, the picture carries on from where
  // it is; anything else (another page, the page told again: another `run`) starts the
  // page afresh.
  show(scene: CheeseScene, line: number, run: number) {
    if (scene === this.scene && line === this.line && run === this.run) return;
    const onward = scene === this.scene && run === this.run && line > this.line;
    if (!onward) this.enter(scene);
    this.timeline?.progress(1).kill();
    for (let earlier = onward ? this.line + 1 : 0; earlier < line; earlier++)
      this.play(scene, earlier).progress(1).kill();
    this.scene = scene;
    this.line = line;
    this.run = run;
    this.timeline = this.play(scene, line);
    // Without animation a line shows the moment that tells it best, or its end.
    if (this.still) this.timeline.pause().seek(this.timeline.labels.still ?? this.timeline.duration(), false);
    this.tick();
  }
  private enter(scene: CheeseScene) {
    this.timeline?.kill();
    this.timeline = undefined;
    const start = starts[scene];
    this.milo.set({ ...miloBase, talk: 0, ...start.milo });
    this.mouse.set({ ...mouseBase, talk: 0, ...start.mouse });
    gsap.killTweensOf(this.p);
    Object.assign(this.p, propsRest, start.props);
    gsap.killTweensOf([...this.rumble, ...this.crumbs]);
    gsap.set([...this.rumble, ...this.crumbs], { opacity: 0 });
    for (const thing of this.things.values()) {
      gsap.killTweensOf(thing.s);
      thing.at = start.things[thing.item] ?? 'none';
      thing.flying = false;
      thing.s.along = 1;
      thing.s.bites = start.bites?.[thing.item] ?? 0;
      thing.s.full = start.full ?? 0.85;
    }
  }
  private play(scene: CheeseScene, line: number) {
    const timeline = gsap.timeline();
    const page = scenes.indexOf(scene);
    const lead = (pages[page].lines[line].lead ?? 0) / 1000;
    this.moves[scene][line]?.(timeline, lead);
    // The page's last line ends exactly where the next page begins.
    const next = scenes[page + 1];
    if (next && line === pages[page].lines.length - 1) {
      const start = starts[next];
      const end = timeline.duration();
      this.milo.to(timeline, { ...miloBase, ...start.milo }, { duration: 0.25 }, end);
      this.mouse.to(timeline, { ...mouseBase, ...start.mouse }, { duration: 0.25 }, end);
      timeline.to(this.p, { ...propsRest, ...start.props, duration: 0.25 }, end);
      timeline.call(
        () => {
          for (const thing of this.things.values()) {
            const place = start.things[thing.item] ?? 'none';
            if (thing.at !== place || thing.flying) Object.assign(thing, { at: place, flying: false });
          }
        },
        [],
        end + 0.25,
      );
    }
    return timeline;
  }

  // The moves of each line, in seconds from the moment the line is shown; `lead` is when
  // its voice starts.
  private moves: Record<CheeseScene, ((tl: gsap.core.Timeline, lead: number) => void)[]> = {
    plate: [
      // He looks down at his tummy and puts his paws on it; it rumbles. « J'ai faim. »
      (tl, lead) => {
        this.M(tl, { lookY: 0.7, lookX: 0 }, { duration: 0.25, ease: 'power2.out' }, 0.05);
        this.M(tl, { headY: 5, headRot: 3 }, { duration: 0.35 }, 0.15);
        this.M(tl, pawsTummy, { duration: 0.4 }, 0.22);
        // It rumbles: the marks spring out, his tummy shakes, his eyes go wide.
        const rumble = 0.5;
        tl.fromTo(
          this.rumble,
          { opacity: 0, scale: 0.6, transformOrigin: '50% 50%' },
          { opacity: 1, scale: 1.15, duration: 0.18, ease: 'back.out(3)', immediateRender: false },
          rumble,
        );
        tl.to(this.rumble, { scale: 1, duration: 0.3, ease: 'sine.inOut' }, rumble + 0.18);
        tl.to(this.milo.s, { x: 1.6, duration: 0.05, ease: 'sine.inOut', repeat: 7, yoyo: true }, rumble);
        this.M(tl, { x: 0 }, { duration: 0.05 }, rumble + 0.4);
        this.M(tl, { mouth: MOUTH.oh, mouthOpen: 0.45 }, {}, rumble + 0.02);
        this.M(
          tl,
          { eyeOpen: 1.25, lookY: 0.8, headY: 6 },
          { duration: 0.18, ease: 'power2.out' },
          rumble + 0.02,
        );
        // Then he looks up at us.
        this.M(tl, { mouth: MOUTH.sad }, {}, lead + 0.02);
        this.M(
          tl,
          { eyeOpen: 1, lookY: 0, headY: 2, brows: 1, headRot: 4 },
          { duration: 0.3, ease: 'power2.inOut' },
          lead,
        );
        tl.addLabel('still', lead + 0.35);
        this.sayMilo(tl, lead + 0.03, 0.7);
        // He rubs it, round and round.
        tl.to(
          this.milo.s,
          {
            armLX: 106,
            armLY: 224,
            armRX: 214,
            armRY: 224,
            duration: 0.18,
            ease: 'sine.inOut',
            repeat: 3,
            yoyo: true,
          },
          lead + 0.1,
        );
        tl.to(this.rumble, { opacity: 0, scale: 0.7, duration: 0.25, ease: 'power1.in' }, lead + 0.7);
      },
      // His eyes go to his cheese and light up; his paws show it. « J'ai du fromage. »
      (tl, lead) => {
        this.M(tl, { lookX: 0, lookY: 0.9, eyeOpen: 1.1 }, { duration: 0.22, ease: 'power2.out' }, 0);
        this.M(tl, { headY: 6, headRot: 0 }, { duration: 0.35 }, 0.1);
        this.M(tl, { mouth: MOUTH.oh, mouthOpen: 0.5, brows: 0 }, { duration: 0.15 }, 0.15);
        this.M(
          tl,
          { armLX: 92, armLY: 236, armLB: 8, armRX: 228, armRY: 236, armRB: -8, palmL: 1, palmR: 1 },
          { duration: 0.35, ease: 'back.out(1.6)' },
          0.2,
        );
        this.M(tl, { eyes: EYES.happy, mouth: MOUTH.laugh }, {}, 0.36);
        this.hopMilo(tl, 0.38, 6);
        this.M(tl, { lookY: 0.1, headY: 0, mouth: MOUTH.smile }, { duration: 0.3 }, lead);
        tl.addLabel('still', lead + 0.3);
        this.sayMilo(tl, lead + 0.03, 1.15);
        // He rubs his paws together.
        this.M(tl, { ...rubbing, palmL: 0, palmR: 0 }, { duration: 0.3 }, lead + 0.5);
        tl.to(
          this.milo.s,
          { armLY: 240, armRY: 252, duration: 0.12, ease: 'sine.inOut', repeat: 3, yoyo: true },
          lead + 0.82,
        );
      },
    ],
    arrival: [
      // She scurries in along the table and stops; his eyes, then his head, go to her.
      // « J'ai faim. »
      (tl, lead) => {
        this.mouse.walkIn(tl, mouseSteps, 1.9, 0.05);
        this.M(
          tl,
          { eyes: EYES.open, lookX: 1, lookY: 0, eyeOpen: 1.1 },
          { duration: 0.22, ease: 'power2.out' },
          0.35,
        );
        this.M(tl, { headRot: 5 }, { duration: 0.4 }, 0.48);
        this.M(tl, { ...armsRest, mouth: MOUTH.oh, mouthOpen: 0.35 }, { duration: 0.45 }, 0.55);
        this.M(tl, { lookX: 0.85 }, { duration: 1.2, ease: 'sine.inOut' }, 0.8);
        this.M(tl, { eyeOpen: 1.15, brows: 0.3, mouth: MOUTH.smile }, { duration: 0.2 }, 2);
        // Her paws on her tummy, her head down.
        this.O(tl, { ...mouseTummy, headRot: -6, headY: 3 }, { duration: 0.32 }, lead - 0.1);
        tl.addLabel('still', lead + 0.4);
        this.sayMouse(tl, lead + 0.03, 0.62);
        tl.to(
          this.mouse.s,
          { armNX: 66, armFX: 84, duration: 0.15, ease: 'sine.inOut', repeat: 3, yoyo: true },
          lead + 0.3,
        );
      },
      // She looks at the cheese and points at it, then back at him. « Je voudrais du
      // fromage. » He looks at it too, and back at her, alarmed.
      (tl, lead) => {
        this.O(tl, { headRot: -12, headY: 3 }, { duration: 0.3, ease: 'power2.out' }, 0);
        this.O(tl, { rot: -6 }, { duration: 0.4 }, 0.1);
        this.O(
          tl,
          { armNX: -14, armNY: 96, armNB: -10, armFX: mouseRest.armFX, armFY: mouseRest.armFY },
          { duration: 0.35, ease: 'back.out(1.7)' },
          0.15,
        );
        this.M(tl, { lookX: 0.1, lookY: 0.85 }, { duration: 0.25, ease: 'power2.out' }, 0.2);
        this.M(tl, { headY: 4, headRot: 0 }, { duration: 0.3 }, 0.3);
        this.sayMouse(tl, lead + 0.02, 1.2);
        this.O(tl, { headRot: 5, headY: 0, rot: -3 }, { duration: 0.35 }, lead + 0.35);
        this.M(tl, alarmed, { duration: 0.2, ease: 'power2.out' }, lead + 0.45);
        this.M(tl, { headY: 0 }, { duration: 0.3 }, lead + 0.55);
        tl.addLabel('still', lead + 0.9);
        this.O(tl, { ...armsDown, rot: 0, headRot: 4 }, { duration: 0.4 }, lead + 1.25);
      },
    ],
    mine: [
      // He snatches the cheese from his plate and hugs it, turned away from her. « Ah
      // non ! C'est mon fromage ! »
      (tl, lead) => {
        const grab = miloReach('cheese', 'R', mounts.plate.cheese!);
        this.M(tl, { lookX: 0, lookY: 0.9 }, { duration: 0.15, ease: 'power2.out' }, 0);
        this.M(tl, { headY: 6, headRot: 0, rot: 0 }, { duration: 0.25 }, 0.05);
        this.M(tl, { armLY: 244, armRY: 244 }, { duration: 0.08, ease: 'power1.out' }, 0);
        this.M(
          tl,
          { ...grab, armRB: -10, armLX: 118, armLY: 246, armLB: 10 },
          { duration: 0.22, ease: 'power2.in' },
          0.08,
        );
        this.carry(tl, 'cheese', 'miloR', 0.3, { seconds: 0.06 });
        this.M(tl, { ...hug, rot: -6, headRot: -6, headY: 0 }, { duration: 0.35, ease: 'power2.out' }, 0.34);
        this.M(tl, { sy: 0.97 }, { duration: 0.15 }, 0.36);
        this.M(tl, { sy: 1 }, spring(), 0.51);
        this.M(tl, { mouth: MOUTH.sad, brows: 1 }, { duration: 0.15 }, 0.36);
        this.M(tl, { lookX: -0.5, lookY: 0.1 }, { duration: 0.2 }, 0.4);
        this.sayMilo(tl, lead + 0.03, 2.25);
        // « Ah non ! »: he shakes his head.
        this.M(tl, { headX: -8 }, { duration: 0.12, ease: 'sine.inOut' }, lead + 0.1);
        this.M(tl, { headX: 8 }, { duration: 0.18, ease: 'sine.inOut' }, lead + 0.22);
        this.M(tl, { headX: -6 }, { duration: 0.16, ease: 'sine.inOut' }, lead + 0.4);
        this.M(tl, { headX: 0 }, { duration: 0.14, ease: 'sine.inOut' }, lead + 0.56);
        // « C'est mon fromage ! »: a look at her, sideways.
        this.M(tl, { lookX: 0.7 }, { duration: 0.2, ease: 'power2.out' }, lead + 0.95);
        tl.addLabel('still', lead + 1.3);
        // She starts back, then droops.
        this.O(
          tl,
          { rot: 6, sy: 1.04, eyeOpen: 1.3, armNX: 52, armNY: 104, armNB: -6 },
          { duration: 0.18, ease: 'power2.out' },
          0.34,
        );
        this.O(tl, { sy: 1 }, spring(0.4), 0.52);
        this.O(
          tl,
          {
            ...mouseTummy,
            armFX: mouseRest.armFX,
            armFY: mouseRest.armFY,
            rot: 0,
            headRot: -6,
            headY: 3,
            eyeOpen: 1,
          },
          { duration: 0.5 },
          lead + 1.2,
        );
      },
    ],
    bread: [
      // He moves the cheese to his other paw, down by his side, reaches under the table
      // and holds up some bread. « Tu veux du pain ? »
      (tl, lead) => {
        this.M(tl, { lookX: -0.4, lookY: 0.5 }, { duration: 0.2, ease: 'power2.out' }, 0);
        this.M(tl, { armLX: 150, armLY: 254 }, { duration: 0.22 }, 0.05);
        this.carry(tl, 'cheese', 'miloL', 0.22, { seconds: 0.14 });
        this.M(tl, { ...cheeseAside, rot: -3, headRot: -2 }, { duration: 0.35 }, 0.36);
        this.offer(tl, 'bread', 0.42, { armRX: 292, armRY: 206 });
        this.sayMilo(tl, lead + 0.03, 1.05);
        tl.addLabel('still', lead + 0.5);
        this.M(tl, { headRot: 9 }, { duration: 0.3 }, lead + 0.65);
      },
      // « Non, merci. »: she crosses her arms and turns her head away. He puts the bread
      // back.
      tl => {
        this.refuse(tl, 0);
        tl.addLabel('still', 0.5);
        this.M(tl, { mouth: MOUTH.sad, brows: 0.6, headRot: 2 }, { duration: 0.3 }, 0.35);
        this.putBack(tl, 'bread', 0.85);
      },
    ],
    pile: [
      // An apple, then « Non, merci. », then a banana, then « Non, merci. » again.
      (tl, lead) => {
        this.offer(tl, 'apple', 0, { armRX: 296, armRY: 202 }, 4);
        this.O(tl, { ...armsDown, headRot: -4, headY: 1, eyes: MOUSE_EYES.open }, { duration: 0.35 }, 0.5);
        this.sayMilo(tl, lead + 0.03, 1.2);
        tl.addLabel('still', lead + 0.5);
        tl.to(
          this.milo.s,
          { armRY: 196, duration: 0.12, ease: 'sine.inOut', repeat: 3, yoyo: true },
          lead + 0.4,
        );
      },
      tl => {
        this.hopMouse(tl, 0.02, 7);
        this.refuse(tl, 0);
        tl.addLabel('still', 0.5);
        this.M(tl, { mouth: MOUTH.sad, brows: 0.7 }, { duration: 0.3 }, 0.35);
        this.putBack(tl, 'apple', 0.65, true);
      },
      (tl, lead) => {
        this.offer(tl, 'banana', 0, { armRX: 298, armRY: 198 }, 5);
        this.M(tl, { brows: 0.5 }, { duration: 0.3 }, 0.5);
        this.O(tl, { ...armsDown, headRot: -4, headY: 1, eyes: MOUSE_EYES.open }, { duration: 0.35 }, 0.5);
        this.sayMilo(tl, lead + 0.03, 1.5);
        tl.addLabel('still', lead + 0.6);
        tl.to(
          this.milo.s,
          { armRY: 192, duration: 0.12, ease: 'sine.inOut', repeat: 3, yoyo: true },
          lead + 0.5,
        );
      },
      // Then she peeks at the cheese by his side, and he sighs.
      tl => {
        this.refuse(tl, 0, 13);
        tl.addLabel('still', 0.5);
        this.M(tl, { mouth: MOUTH.sad, brows: 1 }, { duration: 0.3 }, 0.3);
        this.putBack(tl, 'banana', 0.75);
        this.O(tl, { headRot: -10, eyes: MOUSE_EYES.open }, { duration: 0.35, ease: 'power2.out' }, 1.1);
        this.M(tl, { sy: 0.97, headY: 5, lookX: 0.8, lookY: 0.2 }, { duration: 0.4 }, 1.15);
      },
    ],
    hidden: [
      // He glances away, lifts the cheese up by the side of his head and leaves it on
      // top. « Du fromage ? Quel fromage ? », eyes shut, and a shrug. She sniffs, and
      // has an idea.
      (tl, lead) => {
        this.M(
          tl,
          { lookX: -0.8, lookY: -0.2, brows: 0.4, mouth: MOUTH.smile },
          { duration: 0.2, ease: 'power2.out' },
          0,
        );
        this.M(tl, { headRot: -5, headY: 0 }, { duration: 0.35 }, 0.12);
        this.M(tl, { sy: 0.96 }, { duration: 0.15 }, 0.15);
        this.M(tl, sideUp, { duration: 0.35, ease: 'power2.in' }, 0.2);
        this.M(tl, overHead, { duration: 0.25, ease: 'none' }, 0.55);
        this.M(tl, { armLX: 168, armLY: -8, armLB: 10 }, { duration: 0.3, ease: 'power2.out' }, 0.8);
        this.M(tl, { sy: 1.03, headY: -3 }, { duration: 0.25 }, 0.8);
        this.carry(tl, 'cheese', 'head', 1.1, { seconds: 0.15 });
        this.M(tl, { sy: 1, headY: 0 }, spring(), 1.2);
        this.M(tl, overHead, { duration: 0.2, ease: 'power1.in' }, 1.2);
        this.M(tl, sideUp, { duration: 0.25, ease: 'none' }, 1.4);
        this.M(tl, restL, { duration: 0.3, ease: 'power2.out' }, 1.65);
        this.O(tl, { ...armsDown, headRot: 4 }, { duration: 0.35 }, 0.3);
        this.O(tl, { headRot: 12, eyeOpen: 1.2 }, { duration: 0.4 }, 0.8);
        this.M(tl, innocent, { duration: 0.3 }, lead);
        this.sayMilo(tl, lead + 0.03, 2.25);
        tl.to(
          this.milo.s,
          { headRot: 3, duration: 0.5, ease: 'sine.inOut', repeat: 1, yoyo: true },
          lead + 0.1,
        );
        this.M(tl, { ...shrug, headRot: 8 }, { duration: 0.3, ease: 'back.out(1.6)' }, lead + 1.2);
        tl.addLabel('still', lead + 1.6);
        this.M(tl, { ...armsRest, headRot: 0 }, { duration: 0.4 }, lead + 2.2);
        // Sniff, sniff.
        this.O(tl, { eyeOpen: 1 }, { duration: 0.2 }, lead + 0.4);
        tl.to(
          this.mouse.s,
          { headRot: 15, headY: -1, duration: 0.08, ease: 'sine.inOut', repeat: 7, yoyo: true },
          lead + 0.5,
        );
        tl.to(
          this.mouse.s,
          { headRot: 15, headY: -1, duration: 0.08, ease: 'sine.inOut', repeat: 5, yoyo: true },
          lead + 1.5,
        );
        // An idea!
        this.O(
          tl,
          // Her far hand goes up, well away from her face.
          { eyes: MOUSE_EYES.happy, headRot: 4, headY: 0, armFX: 122, armFY: 40, armFB: 14 },
          { duration: 0.3, ease: 'back.out(2)' },
          lead + 2.6,
        );
        this.hopMouse(tl, lead + 2.65, 9);
        tl.to(
          this.mouse.s,
          { armFX: 130, duration: 0.13, ease: 'sine.inOut', repeat: 3, yoyo: true },
          lead + 3.0,
        );
        this.O(tl, { ...armsDown, headRot: 0, eyes: MOUSE_EYES.open }, { duration: 0.4 }, lead + 3.6);
      },
    ],
    milk: [
      // She lifts the big glass of milk from the table, leaning back under its weight,
      // and holds it out to him. « Tu veux du lait ? »
      (tl, lead) => {
        const lift = { rot: -10 };
        this.O(tl, { headRot: -10 }, { duration: 0.3, ease: 'power2.out' }, 0);
        this.O(
          tl,
          { ...lift, ...mouseReach('glass', mounts.tableGlass.glass!, lift), armNB: -8 },
          { duration: 0.35 },
          0.12,
        );
        this.carry(tl, 'glass', 'mouse', 0.47, { seconds: 0.05 });
        // Two steps nearer to him, as she lifts it.
        const offer = { rot: 3, x: -near };
        const held = { x: takeGlassAt.x - 18 * miloScale, y: takeGlassAt.y - 18 * miloScale };
        this.walkMouse(tl, 0, -near, 0.55, 0.5);
        this.O(
          tl,
          { rot: 3, ...mouseReach('glass', held, offer), armNB: -14, headRot: 4 },
          { duration: 0.5, ease: 'back.out(1.3)' },
          0.55,
        );
        this.O(tl, { sy: 0.96 }, { duration: 0.15 }, 0.55);
        this.O(tl, { sy: 1 }, spring(), 0.7);
        this.O(tl, { eyes: MOUSE_EYES.happy }, {}, 0.9);
        this.M(tl, { eyes: EYES.open, lookX: 0.8, lookY: 0.3 }, { duration: 0.25, ease: 'power2.out' }, 0.45);
        this.M(tl, { headRot: 4 }, { duration: 0.35 }, 0.58);
        this.M(tl, { eyeOpen: 1.25, mouth: MOUTH.oh, mouthOpen: 0.4 }, { duration: 0.15 }, 0.95);
        this.sayMouse(tl, lead + 0.02, 0.8);
        tl.addLabel('still', lead + 0.4);
        this.M(tl, { mouth: MOUTH.smile, eyeOpen: 1.1, brows: 0 }, { duration: 0.2 }, lead + 0.3);
      },
      // « Oui, s'il te plaît. »: he takes the glass from her hands.
      tl => {
        this.sayMilo(tl, 0.05, 1.35);
        this.M(tl, { eyes: EYES.happy, headY: 4 }, { duration: 0.15 }, 0.05);
        this.M(tl, { headY: 0 }, { duration: 0.25 }, 0.25);
        this.M(tl, { armRY: 262 }, { duration: 0.1, ease: 'power1.out' }, 0.12);
        this.M(
          tl,
          {
            ...miloReach('glass', 'R', {
              x: takeGlassAt.x - 18 * miloScale,
              y: takeGlassAt.y - 18 * miloScale,
            }),
            armRB: -12,
          },
          { duration: 0.38, ease: 'power2.out' },
          0.22,
        );
        this.carry(tl, 'glass', 'miloR', 0.62, { seconds: 0.08 });
        tl.addLabel('still', 0.65);
        this.O(tl, { ...armsDown, rot: 0, headRot: 0 }, { duration: 0.35 }, 0.72);
        this.walkMouse(tl, -near, 0, 0.8, 0.5);
        this.M(tl, { ...glassDown, lookX: 0.3 }, { duration: 0.4 }, 0.75);
      },
    ],
    slide: [
      // « Je bois. » He drinks, his head back; the cheese slides off it and the mouse
      // catches it. Then « ah ! », and a milk moustache.
      tl => {
        this.M(tl, { eyes: EYES.open, lookX: 0.5, lookY: 0.4 }, { duration: 0.2 }, 0);
        this.sayMilo(tl, 0.03, 0.58);
        this.M(tl, glassAtMouth, { duration: 0.45, ease: 'power2.inOut' }, 0.65);
        this.M(
          tl,
          { mouth: MOUTH.oh, mouthOpen: 0.6, headY: -3, lookY: -0.15, lookX: 0 },
          { duration: 0.3 },
          0.85,
        );
        this.M(tl, { eyes: EYES.closed }, {}, 1.1);
        // His head goes back, and over to one side.
        this.M(tl, { headRot: 14, rot: 3, armRX: 230, armRY: 134, holdR: -112 }, { duration: 0.45 }, 1.1);
        tl.to(this.milo.s, { headY: -6, duration: 0.2, ease: 'sine.inOut', repeat: 3, yoyo: true }, 1.55);
        tl.to(this.thing('glass').s, { full: 0.2, duration: 1.2, ease: 'sine.inOut' }, 1.15);
        // She sees it tip and holds up her hands for it.
        this.O(tl, { headRot: 12, eyes: MOUSE_EYES.open }, { duration: 0.3 }, 0.95);
        this.O(tl, { ...catching, eyeOpen: 1.25 }, { duration: 0.3, ease: 'back.out(1.6)' }, 1.25);
        this.carry(tl, 'cheese', 'mouse', 1.45, { seconds: 0.75, hop: 40, spin: 0.3, ease: 'sine.in' });
        tl.addLabel('still', 1.9);
        this.O(tl, { y: 3, sy: 0.92 }, { duration: 0.08, ease: 'power2.out' }, 2.2);
        this.O(tl, { y: 0, sy: 1 }, spring(0.5), 2.28);
        this.O(tl, { eyes: MOUSE_EYES.happy, eyeOpen: 1 }, {}, 2.24);
        this.O(tl, { ...armsDown, ...hugging, headRot: 0 }, { duration: 0.4 }, 2.45);
        // Down goes the glass: « ah ! ».
        this.M(
          tl,
          { ...glassDown, headRot: 0, rot: 0, headY: -2, lookY: 0 },
          { duration: 0.42, ease: 'power2.inOut' },
          2.4,
        );
        this.M(tl, { eyes: EYES.happy, mouth: MOUTH.laugh, headRot: -3 }, { duration: 0.3 }, 2.75);
        this.P(tl, { moustache: 1 }, { duration: 0.2 }, 2.75);
        this.M(tl, { mouth: MOUTH.smile, headRot: 0, headY: 0, lookX: 0.3 }, { duration: 0.3 }, 3.3);
      },
    ],
    gone: [
      // « Merci ! »: she hops for joy with the cheese; he has not seen a thing.
      (tl, lead) => {
        this.hopMouse(tl, lead, 10);
        this.O(tl, { headRot: 6 }, { duration: 0.2 }, lead);
        this.sayMouse(tl, lead + 0.02, 0.65);
        tl.addLabel('still', lead + 0.35);
        tl.to(this.milo.s, { headRot: 3, duration: 0.35, ease: 'sine.inOut', repeat: 1, yoyo: true }, 0.2);
      },
      // He sees it, feels the top of his head: nothing. « Oh ! Mon fromage ! »
      (tl, lead) => {
        this.M(tl, { eyes: EYES.open, lookX: 0.85, lookY: 0.3 }, { duration: 0.2, ease: 'power2.out' }, 0);
        this.M(tl, { headRot: 4 }, { duration: 0.3 }, 0.1);
        this.M(
          tl,
          { eyeOpen: 1.35, brows: 0.8, mouth: MOUTH.oh, mouthOpen: 0.6 },
          { duration: 0.15, ease: 'power2.out' },
          0.3,
        );
        this.M(tl, { y: -5 }, { duration: 0.1, ease: 'power2.out' }, 0.3);
        this.M(tl, { y: 0 }, { duration: 0.25, ease: 'bounce.out' }, 0.4);
        this.M(tl, sideUp, { duration: 0.25, ease: 'power2.in' }, 0.4);
        this.M(tl, overHead, { duration: 0.2, ease: 'none' }, 0.65);
        this.M(tl, { armLX: 140, armLY: 4, armLB: 10 }, { duration: 0.2, ease: 'power2.out' }, 0.85);
        this.M(tl, { lookX: 0.1, lookY: -0.9 }, { duration: 0.25 }, 0.5);
        tl.to(this.milo.s, { armLY: 12, duration: 0.1, ease: 'sine.inOut', repeat: 3, yoyo: true }, 1.05);
        this.sayMilo(tl, lead + 0.02, 1.65);
        tl.to(this.p, { huh: 1, ...pop }, lead + 0.05);
        tl.addLabel('still', lead + 0.45);
        this.M(tl, overHead, { duration: 0.2, ease: 'power1.in' }, lead + 0.65);
        this.M(tl, sideUp, { duration: 0.2, ease: 'none' }, lead + 0.85);
        this.M(tl, restL, { duration: 0.3, ease: 'power2.out' }, lead + 1.05);
        this.M(tl, { lookX: 0.85, lookY: 0.3 }, { duration: 0.25 }, lead + 0.7);
        this.O(tl, { eyes: MOUSE_EYES.open, headRot: 2 }, { duration: 0.3 }, 0.35);
        this.O(tl, { sy: 0.97, headY: 2 }, { duration: 0.3 }, lead + 0.3);
        this.O(tl, { sy: 1, headY: 0 }, { duration: 0.4 }, lead + 1);
      },
    ],
    share: [
      // She puts the cheese down on the table and cuts it in two with one chop; he puts
      // his glass down by his side. « Je partage. »
      (tl, lead) => {
        this.P(tl, { huh: 0 }, { duration: 0.2 }, 0);
        const down = { rot: -8 };
        this.O(tl, { headRot: -10 }, { duration: 0.3, ease: 'power2.out' }, 0);
        this.O(tl, { ...down, ...mouseReach('cheese', mounts.cut.cheese!, down) }, { duration: 0.4 }, 0.1);
        this.carry(tl, 'cheese', 'cut', 0.5, { seconds: 0.1 });
        this.O(
          tl,
          { armNX: -6, armNY: 50, armNB: -24, rot: -2, headRot: -4 },
          { duration: 0.28, ease: 'power2.out' },
          0.6,
        );
        const chop = { rot: -6 };
        this.O(
          tl,
          { ...chop, ...inMouseArm({ x: cutAt.x - 4, y: cutAt.y - 30 }, chop), armNB: -10 },
          { duration: 0.1, ease: 'power3.in' },
          0.9,
        );
        this.O(tl, { sy: 0.95 }, { duration: 0.06 }, 1);
        this.O(tl, { sy: 1 }, spring(0.4), 1.06);
        this.put(tl, 'cheese', 'none', 1);
        this.put(tl, 'halfL', 'cut', 1);
        this.put(tl, 'halfR', 'cut', 1);
        this.carry(tl, 'halfL', 'cutL', 1, { seconds: 0.3, hop: 6 });
        this.carry(tl, 'halfR', 'cutR', 1, { seconds: 0.3, hop: 6 });
        this.O(tl, { armNX: 20, armNY: 100, armNB: -6, rot: 0 }, { duration: 0.3 }, 1.06);
        // He watches, passes his glass to his other paw and puts it down.
        this.M(tl, { lookX: 0.6, lookY: 0.7, eyeOpen: 1.1, mouthOpen: 0.25 }, { duration: 0.2 }, 0);
        this.M(tl, { armRX: 214, armRY: 228, holdR: 0 }, { duration: 0.3 }, 0.15);
        this.M(tl, { armLX: 190, armLY: 232, armLB: 6 }, { duration: 0.3 }, 0.15);
        this.carry(tl, 'glass', 'miloL', 0.45, { seconds: 0.12 });
        this.M(tl, restR, { duration: 0.35 }, 0.55);
        this.M(tl, { ...miloReach('glass', 'L', mounts.tableLeft.glass!), armLB: 8 }, { duration: 0.4 }, 0.6);
        this.carry(tl, 'glass', 'tableLeft', 1, { seconds: 0.05 });
        this.M(tl, restL, { duration: 0.3 }, 1.05);
        this.M(tl, { eyeOpen: 1.3 }, { duration: 0.1 }, 1);
        this.M(tl, { eyeOpen: 1.1, mouth: MOUTH.smile }, { duration: 0.3 }, 1.3);
        this.O(tl, { eyes: MOUSE_EYES.happy, armNX: 8, armNY: 112, headRot: 4 }, { duration: 0.3 }, lead);
        this.sayMouse(tl, lead + 0.02, 0.95);
        tl.addLabel('still', lead + 0.4);
      },
      // She picks up one half by its end and holds it out to him. « Tu veux du
      // fromage ? »
      (tl, lead) => {
        const down = { rot: -10 };
        this.O(tl, { headRot: -10, eyes: MOUSE_EYES.open }, { duration: 0.3, ease: 'power2.out' }, 0);
        this.O(
          tl,
          { ...down, ...mouseReach('halfL', mounts.cutL.halfL!, down), armNB: -8 },
          { duration: 0.35 },
          0.1,
        );
        this.carry(tl, 'halfL', 'mouse', 0.45, { seconds: 0.06 });
        const offer = { rot: -2, x: -mouseStride };
        const held = { x: takeHalfAt.x, y: takeHalfAt.y + grips.miloR.halfL!.y * miloScale };
        this.walkMouse(tl, 0, -mouseStride, 0.55, 0.5);
        this.O(
          tl,
          { rot: -2, ...mouseReach('halfL', held, offer), armNB: -12, headRot: 4 },
          { duration: 0.4, ease: 'back.out(1.3)' },
          0.55,
        );
        this.M(tl, { lookX: 0.6, lookY: 0.5, brows: 0.4 }, { duration: 0.25 }, 0.5);
        this.sayMouse(tl, lead + 0.02, 1.1);
        this.O(tl, { headRot: 8 }, { duration: 0.3 }, lead + 0.6);
        tl.addLabel('still', lead + 0.5);
      },
      // « Oui, s'il te plaît. »: he takes it from her.
      tl => {
        this.sayMilo(tl, 0.05, 1.35);
        this.M(tl, { eyes: EYES.happy, brows: 0, lookY: 0.3 }, {}, 0.05);
        this.M(tl, { armRY: 262 }, { duration: 0.1, ease: 'power1.out' }, 0.12);
        this.M(
          tl,
          {
            ...miloReach('halfL', 'R', {
              x: takeHalfAt.x,
              y: takeHalfAt.y + grips.miloR.halfL!.y * miloScale,
            }),
            armRB: -10,
          },
          { duration: 0.38, ease: 'power2.out' },
          0.22,
        );
        this.carry(tl, 'halfL', 'miloR', 0.62, { seconds: 0.08 });
        tl.addLabel('still', 0.65);
        this.O(tl, { ...armsDown, rot: 0, headRot: 4, eyes: MOUSE_EYES.happy }, { duration: 0.35 }, 0.72);
        this.walkMouse(tl, -mouseStride, 0, 0.8, 0.5);
        this.M(tl, { armRX: 240, armRY: 244, armRB: -8, lookX: 0.5 }, { duration: 0.4 }, 0.75);
        this.hopMilo(tl, 1.0, 6);
      },
    ],
    feast: [
      // She picks up her half and nibbles it; he takes a bite of his and chews. « Je
      // mange. »
      (tl, lead) => {
        const down = { rot: -14 };
        this.O(tl, { headRot: -12, eyes: MOUSE_EYES.open }, { duration: 0.25 }, 0);
        this.O(
          tl,
          { ...down, ...mouseReach('halfR', mounts.cutR.halfR!, down), armNB: -8 },
          { duration: 0.35 },
          0.05,
        );
        this.carry(tl, 'halfR', 'mouse', 0.4, { seconds: 0.06 });
        // Up to her mouth: nibble, nibble.
        this.O(
          tl,
          { rot: 0, armNX: 36, armNY: 99, armNB: -8, headRot: 0 },
          { duration: 0.35, ease: 'power2.inOut' },
          0.45,
        );
        this.O(tl, { eyes: MOUSE_EYES.happy }, {}, 0.75);
        tl.to(
          this.mouse.s,
          { headRot: -7, headY: 2, duration: 0.08, ease: 'sine.inOut', repeat: 3, yoyo: true },
          0.8,
        );
        tl.to(this.thing('halfR').s, { bites: 1, duration: 0.2, ease: 'power1.out' }, 0.88);
        this.O(tl, { headRot: 0, headY: 0, armNX: 2, armNY: 118 }, { duration: 0.3 }, lead - 0.15);
        // He brings his half up and bites its top, his head bent to it, and chews.
        this.M(tl, { eyes: EYES.open, lookX: 0.2, lookY: 0.6 }, { duration: 0.2 }, 0.05);
        this.M(tl, { armRX: 150, armRY: 250, armRB: -10 }, { duration: 0.4, ease: 'power2.inOut' }, 0.15);
        this.M(tl, { mouth: MOUTH.oh, mouthOpen: 0.3 }, {}, 0.4);
        this.M(
          tl,
          { mouthOpen: 1, headY: 12, headRot: -4, lookY: 0.9 },
          { duration: 0.22, ease: 'power2.out' },
          0.42,
        );
        this.M(tl, { mouth: MOUTH.smile, eyes: EYES.closed }, {}, 0.66);
        tl.to(this.thing('halfL').s, { bites: 1, duration: 0.06, ease: 'none' }, 0.66);
        this.crumbsFall(tl, 0.7);
        this.M(
          tl,
          { headY: 0, headRot: 0, lookY: 0, armRX: 240, armRY: 244, armRB: -8 },
          { duration: 0.35, ease: 'power2.out' },
          0.7,
        );
        this.M(tl, { eyes: EYES.happy }, {}, 0.85);
        this.chew(tl, 0.8, Math.max(1, Math.floor((lead - 0.85) / 0.38)));
        this.sayMouse(tl, lead + 0.02, 0.65);
        tl.addLabel('still', lead + 0.3);
        tl.to(this.milo.s, { armLX: 134, armLY: 240, armLB: 16, duration: 0.3, ease: 'power2.out' }, lead);
        tl.to(
          this.milo.s,
          { armLY: 232, duration: 0.15, ease: 'sine.inOut', repeat: 1, yoyo: true },
          lead + 0.3,
        );
        this.M(tl, restL, { duration: 0.3 }, lead + 0.65);
      },
      // « Quel bon goûter ! À bientôt ! »: he waves goodbye, and she waves too.
      tl => {
        this.sayMilo(tl, 0.05, 2.6);
        this.M(tl, { lookX: 0, lookY: 0, headRot: 3 }, { duration: 0.3 }, 0.05);
        this.M(tl, { armRY: 232 }, { duration: 0.3 }, 0.1);
        this.M(
          tl,
          { armLX: 34, armLY: 146, armLB: 14, palmL: 1, mouth: MOUTH.laugh },
          { duration: 0.3, ease: 'back.out(1.5)' },
          1.35,
        );
        tl.to(
          this.milo.s,
          { armLX: 16, headRot: -2, duration: 0.17, ease: 'sine.inOut', repeat: 5, yoyo: true },
          1.65,
        );
        this.O(
          tl,
          { armFX: 124, armFY: 65, armFB: 12, headRot: 6 },
          { duration: 0.25, ease: 'back.out(2)' },
          1.45,
        );
        tl.to(this.mouse.s, { armFX: 132, duration: 0.15, ease: 'sine.inOut', repeat: 5, yoyo: true }, 1.7);
        this.hopMouse(tl, 1.5, 8);
        tl.addLabel('still', 2);
        this.M(tl, { ...restL, mouth: MOUTH.smile, headRot: 0, armRY: 244 }, { duration: 0.4 }, 2.75);
        this.O(
          tl,
          { armFX: mouseRest.armFX, armFY: mouseRest.armFY, armFB: mouseRest.armFB, headRot: 2 },
          { duration: 0.4 },
          2.65,
        );
      },
    ],
  };

  // Shorthands: a move of Milo's, of the mouse's, of the props.
  private M(tl: gsap.core.Timeline, pose: MiloPose, vars: gsap.TweenVars, at: number) {
    this.milo.to(tl, pose, vars, at);
  }
  private O(tl: gsap.core.Timeline, pose: MousePose, vars: gsap.TweenVars, at: number) {
    if (Object.keys(pose).length) this.mouse.to(tl, pose, vars, at);
  }
  private P(tl: gsap.core.Timeline, props: Partial<Props>, vars: gsap.TweenVars, at: number) {
    tl.to(this.p, { ...props, ...vars }, at);
  }
  private sayMilo(tl: gsap.core.Timeline, at: number, seconds: number) {
    tl.add(this.milo.talk(seconds), at);
  }
  private sayMouse(tl: gsap.core.Timeline, at: number, seconds: number) {
    tl.add(this.mouse.talk(seconds), at);
  }
  private hopMilo(tl: gsap.core.Timeline, at: number, height: number) {
    this.M(tl, { y: -height, sy: 1.03 }, { duration: 0.14, ease: 'power2.out' }, at);
    this.M(tl, { y: 0, sy: 0.97 }, { duration: 0.14, ease: 'power2.in' }, at + 0.14);
    this.M(tl, { sy: 1 }, spring(0.35), at + 0.28);
  }
  private hopMouse(tl: gsap.core.Timeline, at: number, height: number) {
    this.O(tl, { y: -height, sy: 1.06 }, { duration: 0.14, ease: 'power2.out' }, at);
    this.O(tl, { y: 0, sy: 0.94 }, { duration: 0.14, ease: 'power2.in' }, at + 0.14);
    this.O(tl, { sy: 1 }, spring(0.3), at + 0.28);
  }
  // She walks from `from` to `to`: her feet stay where they are put down, because her
  // steps and her way along the table go together, with the same ease.
  private walkMouse(tl: gsap.core.Timeline, from: number, to: number, at: number, seconds: number) {
    const steps = (from - to) / mouseStride;
    tl.to(this.mouse.s, { walk: 1, duration: 0.1, ease: 'power1.out' }, at);
    tl.to(
      this.mouse.s,
      { x: to, step: `+=${steps}`, duration: seconds, ease: 'sine.inOut', overwrite: 'auto' },
      at,
    );
    tl.to(this.mouse.s, { walk: 0, duration: 0.15, ease: 'power1.out' }, at + seconds - 0.05);
  }
  // He reaches down under the table, comes up with `food` and holds it out to her.
  private offer(tl: gsap.core.Timeline, food: Item, at: number, held: MiloPose, lean = 3) {
    this.M(tl, { lookX: 0.5, lookY: 0.8 }, { duration: 0.2, ease: 'power2.out' }, at);
    this.M(tl, { headRot: 3, headY: 4 }, { duration: 0.3 }, at + 0.05);
    this.M(tl, underTable, { duration: 0.3, ease: 'power2.in' }, at);
    this.put(tl, food, 'miloR', at + 0.3);
    this.M(tl, { ...held, armRB: -10 }, { duration: 0.4, ease: 'back.out(1.4)' }, at + 0.33);
    this.M(tl, { rot: lean }, { duration: 0.4 }, at + 0.38);
    this.M(
      tl,
      { lookX: 0.85, lookY: 0.05, eyeOpen: 1.15, mouth: MOUTH.smile, brows: 0 },
      { duration: 0.2 },
      at + 0.45,
    );
    this.M(tl, { headRot: 6, headY: 0 }, { duration: 0.35 }, at + 0.55);
  }
  // He puts `food` back under the table.
  // He puts `food` back under the table; his paw stays there if he takes something else.
  private putBack(tl: gsap.core.Timeline, food: Item, at: number, stay = false) {
    this.M(tl, { ...underTable, rot: 0 }, { duration: 0.3, ease: 'power2.inOut' }, at);
    this.put(tl, food, 'none', at + 0.3);
    if (!stay) this.M(tl, restR, { duration: 0.3, ease: 'power2.out' }, at + 0.32);
  }
  // « Non, merci. »: arms crossed, eyes shut, head turned away and shaken.
  private refuse(tl: gsap.core.Timeline, at: number, away = 9) {
    this.O(tl, { ...refusing, headRot: away, rot: 0 }, { duration: 0.25, ease: 'power2.out' }, at);
    this.O(tl, { eyes: MOUSE_EYES.shut }, {}, at + 0.05);
    this.sayMouse(tl, at + 0.02, 0.8);
    tl.to(this.mouse.s, { headRot: away - 5, duration: 0.12, ease: 'sine.inOut' }, at + 0.3);
    tl.to(
      this.mouse.s,
      { headRot: away + 4, duration: 0.12, ease: 'sine.inOut', repeat: 3, yoyo: true },
      at + 0.42,
    );
    tl.to(this.mouse.s, { headRot: away, duration: 0.12, ease: 'sine.inOut' }, at + 0.9);
  }
  // He chews: his mouth opens a little and shuts, and his head bobs with it.
  private chew(tl: gsap.core.Timeline, at: number, count: number) {
    const beat = 0.19;
    for (let i = 0; i < count; i++) {
      const t = at + i * beat * 2;
      this.M(tl, { mouth: MOUTH.oh, mouthOpen: 0.12 }, {}, t);
      tl.to(this.milo.s, { headY: 2, headRot: i % 2 ? -1.5 : 1.5, duration: beat, ease: 'sine.inOut' }, t);
      this.M(tl, { mouth: MOUTH.smile }, {}, t + beat);
      tl.to(this.milo.s, { headY: -0.5, duration: beat, ease: 'sine.inOut' }, t + beat);
    }
    tl.to(this.milo.s, { headY: 0, headRot: 0, duration: 0.2, ease: 'sine.inOut' }, at + count * beat * 2);
  }
  // After a bite the crumbs spring from his mouth and fall.
  private crumbsFall(tl: gsap.core.Timeline, at: number) {
    const from = { x: 161, y: 168 };
    const places = [
      { x: 146, y: 196 },
      { x: 176, y: 204 },
      { x: 158, y: 214 },
    ];
    this.crumbs.forEach((crumb, index) => {
      const dx = from.x - places[index].x;
      const dy = from.y - places[index].y;
      tl.set(crumb, { x: dx, y: dy, opacity: 1 }, at);
      tl.to(crumb, { x: dx * 0.4 + (index - 1) * 6, duration: 0.5, ease: 'power1.out' }, at);
      tl.to(crumb, { y: 6 + index * 3, duration: 0.5, ease: 'power2.in' }, at);
      tl.to(crumb, { opacity: 0, duration: 0.25, ease: 'power1.in' }, at + 0.6);
    });
  }

  private thing(item: Item) {
    return this.things.get(item)!;
  }
  // A thing changes place at once: where it is drawn does not change, or cannot be seen.
  private put(tl: gsap.core.Timeline, item: Item, place: Place, at: number) {
    tl.call(() => Object.assign(this.thing(item), { at: place, flying: false }), [], at);
  }
  // A thing goes from where it is drawn to `place`, and ends where that place is then.
  private carry(tl: gsap.core.Timeline, item: Item, place: Place, at: number, flight: Flight) {
    const thing = this.thing(item);
    tl.call(
      () => {
        this.pose();
        thing.from = decompose(this.drawn(thing), middles[item]);
        Object.assign(thing, { at: place, flying: true, hop: flight.hop ?? 0, spin: flight.spin ?? 0 });
      },
      [],
      at,
    );
    tl.fromTo(
      thing.s,
      { along: 0 },
      { along: 1, duration: flight.seconds, ease: flight.ease ?? 'power1.inOut', immediateRender: false },
      at,
    );
    tl.call(() => void (thing.flying = false), [], at + flight.seconds);
  }

  private part(name: string) {
    return this.parts.get(name)!;
  }
  private matrixOf(el: SVGGraphicsElement) {
    return this.inverse.multiply(DOMMatrix.fromMatrix(el.getScreenCTM()!));
  }
  // Where a place puts a thing, on the picture.
  private target(thing: Thing): DOMMatrix | undefined {
    const { at, item } = thing;
    if (at === 'none') return undefined;
    if (isSlot(at)) return this.matrixOf(thing.copies.get(at)!);
    if (at === 'head') {
      const scale = sizes[item] / miloScale;
      return this.matrixOf(this.headAnchor)
        .translate(onHead.x, onHead.y)
        .scale(scale)
        .translate(-middles[item].x, -middles[item].y);
    }
    const spot = mounts[at][item]!;
    return compose({ x: spot.x, y: spot.y, rot: spot.rot ?? 0, scale: sizes[item] }, middles[item]);
  }
  private drawn(thing: Thing) {
    if (thing.flying && thing.shown) return thing.shown;
    return this.target(thing) ?? new DOMMatrix();
  }
  // The puppets take their pose now, so that where things are can be measured.
  private pose() {
    const screen = this.svg.getScreenCTM();
    if (screen) this.inverse = DOMMatrix.fromMatrix(screen).inverse();
    this.milo.render();
    this.mouse.render(this.still ? 0 : gsap.ticker.time);
  }
  // Once a frame: the puppets take their pose, then everything that follows them is put
  // where they are.
  private tick = () => {
    if (!this.svg.getScreenCTM()) return;
    this.pose();
    const { mouse, p } = this;
    this.part('mouseShadow').setAttribute('cx', String(mouseAt.x + (76 + mouse.s.x) * mouseScale));
    for (const thing of this.things.values()) this.place(thing);
    const nose = this.matrixOf(this.noseAnchor);
    this.part('moustache').setAttribute('transform', matrixText(nose));
    this.part('moustache').setAttribute('opacity', String(p.moustache));
    const head = this.matrixOf(this.headAnchor);
    const huh = this.part('huh');
    huh.setAttribute(
      'transform',
      `${matrixText(head)} translate(102 22) rotate(12) scale(${(0.4 + 0.6 * p.huh).toFixed(3)})`,
    );
    huh.setAttribute('opacity', String(Math.min(1, p.huh * 1.5)));
  };
  private place(thing: Thing) {
    const front = this.part('front');
    const back = this.part('back');
    const inPaw = isSlot(thing.at) && !thing.flying ? thing.at : undefined;
    thing.copies.forEach((copy, slot) =>
      copy.setAttribute('visibility', slot === inPaw ? 'visible' : 'hidden'),
    );
    const target = this.target(thing);
    let shown: DOMMatrix | undefined;
    if (target && (thing.flying || !inPaw)) {
      if (thing.flying) {
        const to = decompose(target, middles[thing.item]);
        const { from } = thing;
        const a = thing.s.along;
        shown = compose(
          {
            x: from.x + (to.x - from.x) * a,
            y: from.y + (to.y - from.y) * a - thing.hop * Math.sin(Math.PI * a),
            rot: from.rot + (to.rot - from.rot) * a + thing.spin * 360 * a,
            scale: from.scale + (to.scale - from.scale) * a,
          },
          middles[thing.item],
        );
      } else shown = target;
    }
    thing.shown = shown ?? target;
    const el = thing.scene;
    el.setAttribute('visibility', shown ? 'visible' : 'hidden');
    if (shown) {
      el.setAttribute('transform', matrixText(shown));
      // On the table it is behind the mouse; in the air or on Milo's head, in front.
      const layer = thing.flying || thing.at === 'head' ? front : back;
      if (el.parentNode !== layer) layer.appendChild(el);
    }
    if (thing.item === 'halfL' || thing.item === 'halfR') {
      const bites = thing.s.bites;
      [el, ...thing.copies.values()].forEach(copy =>
        copy.querySelectorAll<SVGCircleElement>('[data-bite]').forEach(circle => {
          const n = Number(circle.dataset.bite);
          circle.setAttribute('r', String((Math.max(0, Math.min(1, bites - n)) * biteR).toFixed(2)));
        }),
      );
    }
    if (thing.item === 'glass') {
      [el, ...thing.copies.values()].forEach(copy => {
        if (copy.getAttribute('visibility') !== 'visible') return;
        const m = this.matrixOf(copy);
        const deg = (Math.atan2(m.b, m.a) * 180) / Math.PI;
        copy
          .querySelector('[data-x="drink"]')
          ?.setAttribute(
            'transform',
            `translate(0 -18) rotate(${(-deg).toFixed(1)}) translate(0 ${drinkTop(deg, thing.s.full).toFixed(1)})`,
          );
      });
    }
  }
}
// The mouse's near hand, put on a point of the picture.
function inMouseArm(point: Point, pose: { x?: number; rot?: number }): MousePose {
  const at = inMouse(point, pose);
  return { armNX: at.x, armNY: at.y };
}

// One picture of the story: a page, and the line being said on it.
function CheesePicture({ scene, line, run }: { scene: CheeseScene; line: number; run: number }) {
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
      <svg ref={svg} viewBox="0 0 800 400" role="img" aria-label={sceneLabels[scene]}>
        <rect width="800" height="400" fill="#eaf0e4" />
        <path
          d="M50 0v400M150 0v400M250 0v400M350 0v400M450 0v400M550 0v400M650 0v400M750 0v400"
          stroke="#e0e8da"
          strokeWidth="2"
        />
        <path d="M600 215v-95a65 65 0 0 1 130 0v95Z" fill="#cce5ea" stroke="#6d929d" strokeWidth="6" />
        <path d="M665 58v157M600 140h130" stroke="#6d929d" strokeWidth="3" />
        <g data-s="milo" transform={`translate(${miloAt.x} ${miloAt.y}) scale(${miloScale})`}>
          <MiloPuppet outfit="apron" heldL={<Held slot="miloL" />} heldR={<Held slot="miloR" />} />
        </g>
        {/* The table hides him from the tummy down. */}
        <path d={`M0 ${tableTop}h800v${400 - tableTop}H0Z`} fill="#d4ac7e" />
        <path d={`M0 ${tableTop}h800`} stroke="#a97d59" strokeWidth="8" />
        <ellipse
          cx={plateAt.x}
          cy={plateAt.y}
          rx="62"
          ry="12"
          fill="#fff9ed"
          stroke="#6d929d"
          strokeWidth="3"
        />
        <ellipse
          cx={plateAt.x}
          cy={plateAt.y}
          rx="38"
          ry="6.5"
          fill="none"
          stroke="#9db2c1"
          strokeWidth="2"
        />
        {/* His tummy's rumble, raised above the table's edge. */}
        <g transform={`translate(${miloAt.x} ${miloAt.y}) scale(${miloScale}) translate(0 -24)`}>
          <Rumble />
        </g>
        <g data-s="back">
          {items.map(item => (
            <g key={item} data-item={item} visibility="hidden">
              <Content item={item} />
            </g>
          ))}
        </g>
        <ellipse data-s="mouseShadow" cy={mouseFeet + 1} rx="38" ry="6" fill="#a97d59" opacity=".3" />
        <g
          data-s="mouse"
          transform={`translate(${mouseAt.x} ${mouseAt.y.toFixed(2)}) scale(${mouseScale.toFixed(5)})`}
        >
          <MousePuppet held={<Held slot="mouse" />} />
        </g>
        <g data-s="front" />
        <g transform={`translate(${miloAt.x} ${miloAt.y}) scale(${miloScale})`}>
          <Crumbs food="cheese" />
        </g>
        <path
          data-s="moustache"
          d="M-22 12q11 12 22 3 11 9 22-3"
          fill="none"
          stroke="#fffdf6"
          strokeWidth="9"
          strokeLinecap="round"
          opacity="0"
        />
        <text
          data-s="huh"
          fill="#365878"
          fontFamily="Delius, cursive"
          fontSize="70"
          stroke="#fffdf6"
          strokeWidth="6"
          paintOrder="stroke"
          opacity="0"
        >
          ?!
        </text>
      </svg>
    </div>
  );
}

export function MouseStory({ onHome }: { onHome: () => void }) {
  return (
    <StoryPlayer
      title={cheeseStory.title}
      contentId={cheeseStory.id}
      pages={pages}
      onHome={onHome}
      scene={(page, line, run) => (
        <CheesePicture
          scene={pages[page].scene}
          line={Math.min(line, pages[page].lines.length - 1)}
          run={run}
        />
      )}
    />
  );
}
