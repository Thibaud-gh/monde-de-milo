import gsap from 'gsap';
import { useId } from 'react';
import type { Food } from '../../content/week1';
import { FoodArt } from '../Art';
import type { MiloAct, MouseAct } from './Figures';
import { miloActs } from './acts';
import { EYES, MOUTH, type MiloPose } from './MiloRig';
import { MOUSE_EYES, type MousePose } from './MouseRig';

// What Milo needs and does at the café: hungry, thirsty, eating, drinking, and how he and
// the mouse answer in the service game. See Figures.tsx for what an act is. The things
// they hold (a glass, a bitten food) and the marks of an act (a rumble, a drop, crumbs)
// are drawn here too, as they look in each act's pose; the acts move them by `data-x`.

type Timeline = gsap.core.Timeline;
type Extra = (name: string) => SVGElement | null;
type State = Record<string, number>;

// ---------- The glass ----------

// Milo's glass, in the coordinates of the paw that holds it: his paw grips its right side,
// low down, so that it hides neither the drink nor his face when he drinks.
const grip = -18;
const rim = { y: -66, half: 36 };
const foot = { y: 30, half: 28 };
const glassMiddle = (rim.y + foot.y) / 2;
const glassInside = `M${-rim.half + 4} ${rim.y + 2}L${-foot.half + 3} ${foot.y - 6}Q${-foot.half + 3} ${foot.y - 3} ${-foot.half + 7} ${foot.y - 3}H${foot.half - 7}Q${foot.half - 3} ${foot.y - 3} ${foot.half - 3} ${foot.y - 6}L${rim.half - 4} ${rim.y + 2}Z`;
const glassOutline = `M${-rim.half} ${rim.y}L${-foot.half} ${foot.y - 4}Q${-foot.half} ${foot.y} ${-foot.half + 4} ${foot.y}H${foot.half - 4}Q${foot.half} ${foot.y} ${foot.half} ${foot.y - 4}L${rim.half} ${rim.y}`;

// Where the top of the drink is, measured from the middle of the glass straight down in the
// picture, for a glass turned by `turn` degrees and `full` from 0 to 1. Tipped to drink,
// the drink runs to the rim, which is then the lowest point of the glass.
function drinkTop(turn: number, full: number) {
  const tipped = Math.min(1, Math.abs(turn) / 100);
  const fullTop = -32 + 20 * tipped;
  const emptyTop = 44 - 2 * tipped;
  return emptyTop + (fullTop - emptyTop) * full;
}
// The drink stays level however the glass turns: it is turned back by the glass's turn.
const drinkTransform = (turn: number, full: number) =>
  `translate(0 ${glassMiddle}) rotate(${Math.round(-turn * 10) / 10}) translate(0 ${Math.round(drinkTop(turn, full) * 10) / 10})`;

export const drinkColours: Record<'water' | 'milk', { body: string; top: string }> = {
  water: { body: '#5fa3bf', top: '#9ccbdc' },
  milk: { body: '#fffdf7', top: '#ddd0b6' },
};

// A glass, empty or with a drink in it. `turn` and `full` are those of the act's pose.
export function Glass({
  drink,
  turn = 0,
  full = 0,
}: {
  drink?: 'water' | 'milk';
  turn?: number;
  full?: number;
}) {
  const inside = useId();
  const colours = drink && drinkColours[drink];
  return (
    <g transform={`translate(${grip} 0)`}>
      <path d={`${glassOutline}Z`} fill="#d5e8f0" fillOpacity="0.85" />
      {colours && (
        <g clipPath={`url(#${inside})`}>
          <clipPath id={inside}>
            <path d={glassInside} />
          </clipPath>
          <g data-x="drink" transform={drinkTransform(turn, full)}>
            <rect x="-120" y="0" width="240" height="240" fill={colours.body} />
            <rect x="-120" y="-2" width="240" height="6" fill={colours.top} />
          </g>
        </g>
      )}
      <path
        d={`M${-rim.half + 9} ${rim.y + 14}l4 ${foot.y - rim.y - 26}`}
        stroke="#fff"
        strokeWidth="5"
        strokeLinecap="round"
        opacity="0.9"
      />
      <path d={glassOutline} fill="none" stroke="#527c92" strokeWidth="4" strokeLinejoin="round" />
      <ellipse
        cx="0"
        cy={rim.y}
        rx={rim.half}
        ry="7"
        fill="#d4e7ee"
        fillOpacity="0.6"
        stroke="#527c92"
        strokeWidth="4"
      />
    </g>
  );
}

// ---------- A food with bites ----------

// Where a food is bitten, on its left edge or its right edge, in FoodArt's 180 × 180 box:
// about the same height for all, so that the bite meets the mouth whatever the food.
const biteSpots: Record<'left' | 'right', Partial<Record<Food, { x: number; y: number }>>> = {
  left: {
    apple: { x: 26, y: 100 },
    banana: { x: 40, y: 119 },
    bread: { x: 26, y: 112 },
    cheese: { x: 22, y: 108 },
  },
  right: { cheese: { x: 156, y: 106 } },
};
export type Bites = { size: number; x: number; y: number; side: 'left' | 'right' };
// Three bites, one after the other, going into the food from its edge.
function bitePlaces({ size, x, y, side }: Bites, food: Food = 'apple') {
  const scale = size / 180;
  const spot = biteSpots[side][food] ?? biteSpots[side].apple ?? { x: side === 'left' ? 24 : 156, y: 105 };
  const sx = x + spot.x * scale;
  const sy = y + spot.y * scale;
  const into = side === 'left' ? 1 : -1;
  const r = size * 0.15;
  return {
    r,
    places: [
      { cx: sx - into * r * 0.3, cy: sy - r * 0.35 },
      { cx: sx + into * r * 0.35, cy: sy + r * 0.75 },
      { cx: sx + into * r * 0.75, cy: sy - r * 1.05 },
    ],
  };
}

// A food held by its edge, `size` wide with its box's corner at (x, y) of the hand; `bitten`
// is how many bites show in the act's pose.
export function BittenFood({ food, bitten = 0, ...bites }: Bites & { food: Food; bitten?: number }) {
  const mask = useId();
  const { r, places } = bitePlaces(bites, food);
  return (
    <g>
      <mask id={mask} maskUnits="userSpaceOnUse" x="-400" y="-400" width="800" height="800">
        <rect x="-400" y="-400" width="800" height="800" fill="#fff" />
        {places.map((place, index) => (
          <circle key={index} data-x={`bite${index + 1}`} {...place} r={index < bitten ? r : 0} fill="#000" />
        ))}
      </mask>
      <g mask={`url(#${mask})`}>
        <svg x={bites.x} y={bites.y} width={bites.size} height={bites.size}>
          <FoodArt food={food} />
        </svg>
      </g>
    </g>
  );
}
function biteRadius(bites: Bites) {
  return bitePlaces(bites).r;
}

// What Milo eats, in the paw that holds it: a little to the left of his paw, towards his
// mouth, so that its bitten edge meets his mouth while his paw stays off his face.
export const miloFood: Bites = { size: 124, x: -100, y: -90, side: 'left' };
// What the mouse eats, above her near hand, in front of her snout: she faces left, so the
// bites are on its right, towards her.
export const mouseFood: Bites = { size: 42, x: -24, y: -36, side: 'right' };

export const crumbColours: Record<Food, string> = {
  apple: '#f3dfa9',
  banana: '#f1d77c',
  bread: '#c98f4e',
  cheese: '#f0c44c',
  water: '#88bdcf',
  milk: '#fffdf8',
};

// ---------- The marks of the acts, in Milo's box ----------

// His tummy rumbles: three short arcs on each side of it.
export function Rumble() {
  const arcs = (side: 1 | -1) =>
    [0, 1, 2].map(i => (
      <path
        key={i}
        d={`M${side * (8 + i * 9)} -14q${side * 7} 14 0 28`}
        fill="none"
        stroke="#a97d59"
        strokeWidth="4.5"
        strokeLinecap="round"
      />
    ));
  return (
    <>
      <g transform="translate(64 262)">
        <g data-x="rumbleL">{arcs(-1)}</g>
      </g>
      <g transform="translate(256 262)">
        <g data-x="rumbleR">{arcs(1)}</g>
      </g>
    </>
  );
}

// The last drop of his empty glass, hanging from its rim at (x, y).
const dropAt = { x: 294, y: 216 };
export function Drop() {
  return (
    <g transform={`translate(${dropAt.x} ${dropAt.y})`}>
      <path
        data-x="drop"
        d="M0 0c-4 10-13 17-13 26a13 13 0 0 0 26 0c0-9-9-16-13-26Z"
        fill="#88bdcf"
        stroke="#527c92"
        strokeWidth="3"
      />
    </g>
  );
}

// Crumbs, just under his mouth, as they fall after a bite.
const crumbPlaces = [
  { x: 146, y: 196, r: 4.5 },
  { x: 176, y: 204, r: 3.5 },
  { x: 158, y: 214, r: 3 },
];
export function Crumbs({ food }: { food: Food }) {
  return (
    <g fill={crumbColours[food]} stroke="#a97d59" strokeWidth="1.2">
      {crumbPlaces.map((crumb, index) => (
        <circle key={index} data-x={`crumb${index + 1}`} cx={crumb.x} cy={crumb.y} r={crumb.r} />
      ))}
    </g>
  );
}
// After a bite the crumbs spring from his mouth and fall.
function crumbsFall(tl: Timeline, extra: Extra, at: number, from = { x: 161, y: 168 }) {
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

// ---------- Small moves ----------

// He chews: his mouth opens a little and shuts, and his head bobs with it.
function chew(tl: Timeline, s: State, at: number, count: number) {
  const beat = 0.19;
  for (let i = 0; i < count; i++) {
    const t = at + i * beat * 2;
    tl.set(s, { mouth: MOUTH.oh, mouthOpen: 0.12 }, t);
    tl.to(s, { headY: 2, headRot: i % 2 ? -1.5 : 1.5, duration: beat, ease: 'sine.inOut' }, t);
    tl.set(s, { mouth: MOUTH.smile }, t + beat);
    tl.to(s, { headY: -0.5, duration: beat, ease: 'sine.inOut' }, t + beat);
  }
  tl.to(s, { headY: 0, headRot: 0, duration: 0.25, ease: 'sine.inOut' }, at + count * beat * 2);
  return at + count * beat * 2 + 0.25;
}
// A shake of the head, no.
function shakeHead(tl: Timeline, s: State, at: number, size = 9) {
  tl.to(s, { headX: -size, duration: 0.12, ease: 'sine.inOut' }, at)
    .to(s, { headX: size, duration: 0.2, ease: 'sine.inOut', repeat: 2, yoyo: true })
    .to(s, { headX: 0, duration: 0.14, ease: 'sine.inOut' });
}
// A small hop of joy, as in acts.ts.
function hop(tl: Timeline, s: object, at: number, height = 10) {
  tl.to(s, { y: -height, sy: 1.05, sx: 0.97, duration: 0.16, ease: 'power2.out' }, at)
    .to(s, { y: 0, sy: 0.95, sx: 1.04, duration: 0.14, ease: 'power2.in' }, at + 0.16)
    .to(s, { sy: 1, sx: 1, duration: 0.45, ease: 'elastic.out(1.1, 0.4)' }, at + 0.3);
}
// A loop, added once the puppet has reached the act's pose (0.35 s): each one ends in the
// pose it starts from, so that it can go round for ever without a jump.
function loop(tl: Timeline, at: number, gap = 0) {
  const cycle = gsap.timeline({ repeat: -1, repeatDelay: gap });
  tl.add(cycle, Math.max(0.4, at));
  return cycle;
}

// ---------- Milo's needs ----------

// Both paws on his tummy.
const pawsOnTummy: MiloPose = {
  armLX: 134,
  armLY: 252,
  armLB: 16,
  armRX: 186,
  armRY: 252,
  armRB: -16,
  palmL: 0,
  palmR: 0,
};
const hungryPose: MiloPose = {
  ...pawsOnTummy,
  mouth: MOUTH.sad,
  brows: 1,
  lookY: 0.5,
  headRot: 3,
  headY: 4,
};

// His empty glass, upside down, held up beside him: the last drop hangs from its rim.
const glassUp: MiloPose = { armRX: 270, armRY: 150, armRB: 10, holdR: 175, heldR: 1, palmR: 0 };
const thirstyPose: MiloPose = {
  ...glassUp,
  mouth: MOUTH.sad,
  brows: 1,
  lookX: 0.55,
  lookY: -0.2,
  headRot: 4,
};

// The food at his mouth, a bite taken.
const foodAtMouth: MiloPose = { armRX: 246, armRY: 184, armRB: -12, holdR: -4 };
// The food a little away from his mouth, so that the bite and his face both show.
const foodHeld: MiloPose = { armRX: 276, armRY: 222, armRB: -18, holdR: 8 };
const eatingPose: MiloPose = {
  ...foodHeld,
  heldR: 1,
  palmR: 0,
  eyes: EYES.happy,
  mouth: MOUTH.smile,
  lookX: 0.15,
};

// The glass tipped at his mouth: he drinks with his eyes shut.
const glassAtMouth: MiloPose = { armRX: 234, armRY: 137, armRB: -22, holdR: -100 };
const glassDown: MiloPose = { armRX: 262, armRY: 222, armRB: -16, holdR: -8 };
const drinkingPose: MiloPose = {
  ...glassAtMouth,
  heldR: 1,
  palmR: 0,
  eyes: EYES.closed,
  headY: -3,
  lookY: -0.15,
};
// How full his glass is in the drinking pose.
export const drinkingFull = 0.7;

export const needActs = {
  // J'ai faim : both paws on his empty tummy, rubbing it; it rumbles; he looks at us,
  // worried.
  hungry: {
    pose: hungryPose,
    play: (tl, rig, extra) => {
      const s = rig.s as unknown as State;
      const marks = [extra('rumbleL'), extra('rumbleR')].filter(Boolean) as SVGElement[];
      const cycle = loop(tl, 0.4, 0.4);
      cycle.set(marks, { opacity: 1, scale: 1, transformOrigin: '50% 50%' }, 0.001);
      cycle.to(marks, { opacity: 0, scale: 0.6, duration: 0.3, ease: 'power2.in' }, 0.3);
      // He rubs it round and round.
      const rub = { p: 0 };
      cycle.fromTo(
        rub,
        { p: 0 },
        {
          p: 3,
          duration: 2.4,
          ease: 'sine.inOut',
          onUpdate: () => {
            const a = rub.p * Math.PI * 2;
            s.armLX = 134 + 10 * Math.sin(a);
            s.armLY = 252 + 9 * (Math.cos(a) - 1);
            s.armRX = 186 - 10 * Math.sin(a);
            s.armRY = 252 + 9 * (Math.cos(a) - 1);
            s.headRot = 3 + 2 * Math.sin(a);
          },
        },
        0.2,
      );
      // It rumbles: the marks spring out, his tummy shakes, his eyes go wide.
      const at = 2.75;
      cycle.to(marks, { opacity: 1, scale: 1.15, duration: 0.18, ease: 'back.out(3)' }, at);
      cycle.to(marks, { scale: 1, duration: 0.3, ease: 'sine.inOut' }, at + 0.18);
      cycle.to(s, { x: 1.6, duration: 0.05, ease: 'sine.inOut', repeat: 7, yoyo: true }, at);
      cycle.to(s, { x: 0, duration: 0.05 }, at + 0.4);
      cycle.set(s, { mouth: MOUTH.oh, mouthOpen: 0.45 }, at + 0.05);
      cycle.to(s, { eyeOpen: 1.25, lookY: 0.75, headY: 6, duration: 0.2, ease: 'power2.out' }, at + 0.05);
      // Then he looks up at us: « j'ai faim ».
      cycle.set(s, { mouth: MOUTH.sad }, at + 0.7);
      cycle.to(
        s,
        { eyeOpen: 1, lookY: 0, headY: 0, headRot: 6, duration: 0.4, ease: 'power2.inOut' },
        at + 0.7,
      );
      cycle.to(s, { lookY: 0.5, headY: 4, headRot: 3, duration: 0.45, ease: 'power2.inOut' }, at + 2.1);
    },
  },
  // J'ai soif : he looks into his glass, turns it over, shakes it; one last drop falls,
  // his eyes follow it, and he droops.
  thirsty: {
    pose: thirstyPose,
    play: (tl, rig, extra) => {
      const s = rig.s as unknown as State;
      const drop = extra('drop');
      const cycle = loop(tl, 0.4, 0.5);
      if (drop) cycle.set(drop, { y: 0, scaleX: 1, scaleY: 1, opacity: 1, transformOrigin: '50% 0%' }, 0.001);
      // The drop that hung there falls first.
      const fall = (at: number) => {
        if (!drop) return;
        cycle.fromTo(
          drop,
          { scaleY: 0.3, scaleX: 0.6, opacity: 1, y: 0 },
          { scaleY: 1, scaleX: 1, duration: 0.4, ease: 'power2.out' },
          at,
        );
        cycle.to(drop, { scaleY: 1.25, scaleX: 0.85, duration: 0.18, ease: 'sine.inOut' }, at + 0.45);
        cycle.to(drop, { y: 82, scaleY: 1, scaleX: 1, duration: 0.42, ease: 'power2.in' }, at + 0.63);
        cycle.to(
          drop,
          { opacity: 0, scaleX: 1.8, scaleY: 0.3, duration: 0.12, ease: 'power1.out' },
          at + 1.05,
        );
      };
      if (drop) {
        cycle.to(drop, { y: 82, duration: 0.42, ease: 'power2.in' }, 0.1);
        cycle.to(drop, { opacity: 0, duration: 0.1 }, 0.52);
      }
      cycle.to(s, { lookY: 0.7, duration: 0.35, ease: 'power2.out' }, 0.2);
      // He turns the glass up and looks into it: nothing.
      cycle.to(s, { armRX: 262, armRY: 172, armRB: 6, holdR: 18, duration: 0.45, ease: 'power2.inOut' }, 0.9);
      cycle.to(
        s,
        { lookX: 0.8, lookY: -0.35, headRot: 7, headX: 4, duration: 0.35, ease: 'power2.out' },
        1.05,
      );
      cycle.set(s, { mouth: MOUTH.oh, mouthOpen: 0.3 }, 1.3);
      // He turns it over again and shakes it.
      cycle.set(s, { mouth: MOUTH.sad }, 2.0);
      cycle.to(
        s,
        { armRX: 270, armRY: 150, armRB: 10, holdR: 175, headX: 0, duration: 0.42, ease: 'power2.inOut' },
        2.0,
      );
      cycle.to(s, { lookX: 0.55, lookY: -0.2, headRot: 4, duration: 0.35, ease: 'power2.inOut' }, 2.1);
      cycle.to(s, { armRY: 140, holdR: 168, duration: 0.09, ease: 'sine.inOut', repeat: 5, yoyo: true }, 2.5);
      cycle.to(s, { armRY: 150, holdR: 175, duration: 0.1, ease: 'sine.out' }, 3.05);
      // One last drop gathers on the rim and falls; his eyes go down with it.
      fall(3.1);
      cycle.to(s, { lookY: 0.9, lookX: 0.4, duration: 0.4, ease: 'power2.in' }, 3.75);
      // He droops, his mouth open and dry.
      cycle.set(s, { mouth: MOUTH.oh, mouthOpen: 0.4 }, 4.3);
      cycle.to(
        s,
        { sy: 0.97, headY: 6, lookX: 0, lookY: 0.1, headRot: -2, duration: 0.45, ease: 'power2.out' },
        4.3,
      );
      cycle.to(s, { mouthOpen: 0.15, duration: 0.16, ease: 'sine.inOut', repeat: 5, yoyo: true }, 4.5);
      cycle.set(s, { mouth: MOUTH.sad }, 5.5);
      cycle.to(
        s,
        { sy: 1, headY: 0, lookX: 0.55, lookY: -0.2, headRot: 4, duration: 0.45, ease: 'power2.inOut' },
        5.6,
      );
      // A new drop hangs on the rim for the next time.
      if (drop)
        cycle.fromTo(
          drop,
          { y: 0, scaleX: 0.3, scaleY: 0.3, opacity: 0 },
          { scaleX: 1, scaleY: 1, opacity: 1, duration: 0.4, ease: 'power2.out' },
          5.8,
        );
    },
  },
  // Je mange : his eyes go to the food, his paw brings it, his mouth opens and his head
  // comes forward; he bites (the bite shows), his head rocks back, he chews. Three bites,
  // then another one just like it.
  eating: {
    pose: eatingPose,
    play: (tl, rig, extra) => {
      const s = rig.s as unknown as State;
      const r = biteRadius(miloFood);
      const bites = [1, 2, 3].map(n => extra(`bite${n}`));
      const bite = (c: Timeline, n: number, at: number) => {
        c.set(s, { eyes: EYES.open }, at);
        c.to(s, { lookX: 0.55, lookY: 0.35, duration: 0.2, ease: 'power2.out' }, at);
        c.to(s, { ...foodAtMouth, duration: 0.42, ease: 'power2.inOut' }, at + 0.15);
        c.set(s, { mouth: MOUTH.oh, mouthOpen: 0.3 }, at + 0.3);
        c.to(s, { mouthOpen: 1, duration: 0.2, ease: 'power2.out' }, at + 0.3);
        c.to(s, { headX: 6, headY: 5, headRot: 5, duration: 0.3, ease: 'power2.out' }, at + 0.32);
        // The bite.
        c.set(s, { mouth: MOUTH.smile, eyes: EYES.closed }, at + 0.62);
        const mark = bites[n - 1];
        if (mark)
          c.fromTo(mark, { attr: { r: 0 } }, { attr: { r }, duration: 0.06, ease: 'none' }, at + 0.62);
        crumbsFall(c, extra, at + 0.66);
        c.to(s, { headX: 0, headY: -3, headRot: -3, duration: 0.24, ease: 'power2.out' }, at + 0.66);
        c.to(s, { ...foodHeld, duration: 0.4, ease: 'power2.out' }, at + 0.68);
        c.to(s, { lookX: 0.15, lookY: 0, duration: 0.3, ease: 'sine.inOut' }, at + 0.75);
        c.set(s, { eyes: EYES.happy }, at + 0.9);
        return chew(c, s, at + 0.92, 4) + 0.5;
      };
      // He chews the bite of the pose first.
      chew(tl, s, 0.15, 3);
      const cycle = loop(tl, 1.6);
      bites.forEach((mark, index) => mark && cycle.set(mark, { attr: { r: index === 0 ? r : 0 } }, 0.001));
      let at = bite(cycle, 2, 0.1);
      at = bite(cycle, 3, at);
      // That one is finished: another, whole.
      cycle.to(s, { heldR: 0, duration: 0.25, ease: 'power1.in' }, at);
      bites.forEach(mark => mark && cycle.set(mark, { attr: { r: 0 } }, at + 0.3));
      cycle.to(s, { heldR: 1, duration: 0.3, ease: 'power1.out' }, at + 0.45);
      bite(cycle, 1, at + 0.9);
    },
  },
  // Je bois : the glass tipped at his mouth, he swallows, gulp, gulp; he lowers it,
  // « ah ! », looks at it and drinks again. Each sip the drink goes down.
  drinking: {
    pose: drinkingPose,
    play: (tl, rig, extra) => {
      const s = rig.s as unknown as State;
      const drink = extra('drink');
      const level = { full: drinkingFull };
      if (drink)
        tl.eventCallback('onUpdate', () =>
          drink.setAttribute('transform', drinkTransform(s.holdR, level.full)),
        );
      const sip = (c: Timeline, at: number, from: number, to: number) => {
        c.fromTo(level, { full: from }, { full: to, duration: 1.3, ease: 'sine.inOut' }, at);
        c.to(s, { armRX: 228, armRY: 136, holdR: -108, duration: 1.3, ease: 'sine.inOut' }, at);
        // Gulp, gulp.
        c.to(s, { headY: 0, duration: 0.2, ease: 'sine.inOut', repeat: 3, yoyo: true }, at + 0.25);
        // Down, and « ah ! ».
        c.to(s, { ...glassDown, duration: 0.42, ease: 'power2.inOut' }, at + 1.35);
        c.to(s, { headY: -2, lookY: 0, duration: 0.3, ease: 'power2.out' }, at + 1.5);
        c.set(s, { mouth: MOUTH.laugh, eyes: EYES.happy }, at + 1.6);
        c.to(s, { headRot: -3, duration: 0.3, ease: 'power2.out' }, at + 1.6);
        c.set(s, { mouth: MOUTH.smile }, at + 2.3);
        // He looks at his glass, and brings it back up, his mouth opening for it.
        c.set(s, { eyes: EYES.open }, at + 2.5);
        c.to(s, { lookX: 0.5, lookY: 0.4, headRot: 2, duration: 0.25, ease: 'power2.out' }, at + 2.5);
        c.to(s, { ...glassAtMouth, duration: 0.45, ease: 'power2.inOut' }, at + 2.85);
        c.set(s, { mouth: MOUTH.oh, mouthOpen: 0.6 }, at + 2.95);
        c.to(
          s,
          { headY: -3, headRot: 0, lookX: 0, lookY: -0.15, duration: 0.35, ease: 'power2.out' },
          at + 3.0,
        );
        c.set(s, { mouth: MOUTH.smile, eyes: EYES.closed }, at + 3.3);
        return at + 3.35;
      };
      const cycle = loop(tl, 0.4);
      const next = sip(cycle, 0.05, drinkingFull, 0.45);
      // The second time he has nearly finished it: it is filled up again while it is down.
      sip(cycle, next, 0.45, 0.15);
      cycle.to(level, { full: drinkingFull, duration: 0.8, ease: 'power1.inOut' }, next + 1.7);
    },
  },
  // Not that, thank you: still hungry, paws on his tummy, he shakes his head.
  hungryNo: {
    pose: { ...pawsOnTummy, mouth: MOUTH.sad, brows: 1 },
    play: (tl, rig) => shakeHead(tl, rig.s as unknown as State, 0.15),
  },
  // Not that, thank you: still thirsty, holding his empty glass, he shakes his head.
  thirstyNo: {
    pose: { armRX: 262, armRY: 206, armRB: -10, holdR: 8, heldR: 1, palmR: 0, mouth: MOUTH.sad, brows: 1 },
    play: (tl, rig) => shakeHead(tl, rig.s as unknown as State, 0.15),
  },
  // Yes please! Both paws out for it, and a hop.
  hungryYes: miloActs.served,
  // Yes please! He holds out his empty glass to be filled, and hops.
  thirstyYes: {
    pose: { ...miloActs.served.pose, armRX: 280, armRY: 206, armRB: 8, holdR: 8, heldR: 1, palmR: 0 },
    play: (tl, rig) => hop(tl, rig.s, 0.05, 9),
  },
} satisfies Record<string, MiloAct>;

// ---------- Milo the waiter ----------

export const waiterActs = {
  // « Tu veux… ? » Both paws held out, palms up, his head on one side: he waits for an
  // answer, tilting his head now and then.
  ask: {
    pose: { ...miloActs.serve.pose, headRot: 6, lookX: 0.1 },
    play: (tl, rig) => {
      const tilt = gsap.timeline({ repeat: -1, repeatDelay: 1.2 });
      tilt
        .to(rig.s, { headRot: -5, lookX: -0.1, duration: 0.5, ease: 'sine.inOut' }, 1.2)
        .to(rig.s, { armLY: 206, armRY: 206, duration: 0.3, ease: 'sine.inOut', yoyo: true, repeat: 1 }, 1.25)
        .to(rig.s, { headRot: 6, lookX: 0.1, duration: 0.5, ease: 'sine.inOut' }, 2.6);
      tl.add(tilt, 0.35);
    },
  },
  // No? All right: a small shrug, palms up, and a sorry little mouth.
  sorry: {
    pose: {
      armLX: 52,
      armLY: 236,
      armLB: -14,
      armRX: 268,
      armRY: 236,
      armRB: 14,
      palmL: 1,
      palmR: 1,
      mouth: MOUTH.sad,
      brows: 1,
      headRot: -6,
    },
    play: (tl, rig) => {
      tl.to(rig.s, { armLY: 224, armRY: 224, headY: 4, duration: 0.22, ease: 'power2.out' }, 0.3).to(
        rig.s,
        { armLY: 236, armRY: 236, headY: 0, duration: 0.4, ease: 'power2.inOut' },
        0.62,
      );
    },
  },
  // Berk ! She tasted something horrid: he screws up his face and leans away with her.
  yuck: {
    pose: { eyes: EYES.squeeze, mouth: MOUTH.sad, brows: 0.5, rot: 4, headRot: 8, headX: 6 },
    play: (tl, rig) => {
      const s = rig.s as unknown as State;
      tl.fromTo(s, { rot: 0 }, { rot: 5, duration: 0.25, ease: 'power2.out' }, 0);
      tl.to(s, { headX: 2, duration: 0.07, ease: 'sine.inOut', repeat: 5, yoyo: true }, 0.3);
      tl.to(s, { rot: 4, headX: 6, duration: 0.3, ease: 'sine.inOut' }, 0.75);
    },
  },
} satisfies Record<string, MiloAct>;

// ---------- The mouse ----------

// The cheese held up in front of her snout, bitten.
const cheeseUp: MousePose = { armNX: 26, armNY: 96, armNB: -8, armFX: 44, armFY: 98, armFB: 10, held: 1 };
const nibblePose: MousePose = { ...cheeseUp, eyes: MOUSE_EYES.happy };

export const mouseNeedActs = {
  // She takes the cheese from her plate, lifts it to her snout and nibbles it, nibble,
  // nibble, nibble, and rests.
  eat: {
    pose: nibblePose,
    play: (tl, rig, extra) => {
      const s = rig.s as unknown as State;
      const r = biteRadius(mouseFood);
      const bites = [1, 2, 3].map(n => extra(`bite${n}`));
      // She reaches down and forward for it, and it is in her hand.
      tl.set(s, { eyes: MOUSE_EYES.open }, 0);
      tl.to(s, { held: 0, duration: 0.01, overwrite: 'auto' }, 0);
      bites.forEach(mark => mark && tl.set(mark, { attr: { r: 0 } }, 0));
      tl.to(
        s,
        {
          armNX: 8,
          armNY: 128,
          armNB: -10,
          armFX: 30,
          armFY: 128,
          armFB: 6,
          rot: -6,
          headRot: -6,
          duration: 0.35,
          ease: 'power2.out',
        },
        0,
      );
      tl.to(s, { held: 1, duration: 0.12 }, 0.4);
      tl.to(s, { ...cheeseUp, rot: 0, headRot: 0, duration: 0.4, ease: 'power2.inOut' }, 0.6);
      tl.set(s, { eyes: MOUSE_EYES.happy }, 0.9);
      const cycle = gsap.timeline({ repeat: -1, repeatDelay: 0.7 });
      // Nibble, nibble, nibble: her head dips to it three times, quickly.
      const nibbles = (c: Timeline, n: number, at: number) => {
        c.to(s, { headRot: -7, headY: 2, duration: 0.09, ease: 'sine.inOut', repeat: 5, yoyo: true }, at);
        const mark = bites[n - 1];
        if (mark)
          c.fromTo(mark, { attr: { r: 0 } }, { attr: { r }, duration: 0.2, ease: 'power1.out' }, at + 0.1);
        c.to(s, { headRot: 0, headY: 0, duration: 0.15, ease: 'sine.out' }, at + 0.55);
      };
      cycle.set(s, { ...nibblePose, headRot: 0, headY: 0 }, 0.001);
      bites.forEach(mark => mark && cycle.set(mark, { attr: { r: 0 } }, 0.001));
      nibbles(cycle, 1, 0.05);
      nibbles(cycle, 2, 1.2);
      nibbles(cycle, 3, 2.35);
      cycle.to(s, { held: 0, duration: 0.25 }, 3.4);
      cycle.to(s, { held: 1, duration: 0.25 }, 3.8);
      tl.add(cycle, 1.0);
    },
  },
} satisfies Record<string, MouseAct>;
