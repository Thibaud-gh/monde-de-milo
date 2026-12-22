import { useId, type ReactNode } from 'react';
import type { PicnicFood } from '../../content/picnic';
import { FoodArt } from '../Art';
import { BugPuppet } from './BugRig';
import { foodShapes } from './picnicActs';

// What « Où est le fromage ? » (PicnicStory.tsx) draws besides Milo and the mouse: a garden
// twice as wide as the picture, the two picnics' blankets, the foods, and the ladybirds.
// The stage moves everything marked `data-s`; nothing here moves on its own.

const round = (value: number) => Math.round(value * 100) / 100;

// ---------- The foods ----------

// How wide each food is drawn, in the picture's units, and how high that makes it. The
// foods are drawn about their middle.
export const foodWidths = { bread: 92, cheese: 86, apple: 57 };
export type StoryFood = keyof typeof foodWidths;
const scaleOf = (food: StoryFood) => foodWidths[food] / (foodShapes[food].right - foodShapes[food].left);
export const foodHigh = (food: StoryFood) => scaleOf(food) * (foodShapes[food].bottom - foodShapes[food].top);

function Shape({ food, children }: { food: StoryFood; children?: ReactNode }) {
  const shape = foodShapes[food as PicnicFood];
  const cx = (shape.left + shape.right) / 2;
  const cy = (shape.top + shape.bottom) / 2;
  return (
    <g transform={`scale(${round(scaleOf(food))}) translate(${-cx} ${-cy})`}>
      <g transform={shape.turn ? `rotate(${shape.turn} 90 90)` : undefined}>
        <svg width="180" height="180" viewBox="0 0 180 180" overflow="visible">
          <FoodArt food={food} />
        </svg>
      </g>
      {children}
    </g>
  );
}
// A food with up to three bites, whose sizes the stage sets (`<name>-bite1`…): the bites
// eat into its left or its right side. `bites` are places from its middle.
function Bitten({ name, bites, children }: { name: string; bites: [number, number][]; children: ReactNode }) {
  const mask = `story-${name}-${useId().replace(/:/g, '')}`;
  return (
    <>
      <mask id={mask} maskUnits="userSpaceOnUse" x="-80" y="-80" width="160" height="160">
        <rect x="-80" y="-80" width="160" height="160" fill="#fff" />
        {bites.map(([x, y], index) => (
          <circle key={index} data-s={`${name}-bite${index + 1}`} cx={x} cy={y} r="0" fill="#000" />
        ))}
      </mask>
      <g mask={`url(#${mask})`}>{children}</g>
    </>
  );
}

export const WholeFood = Shape;
export function CheeseArt() {
  return (
    <Bitten
      name="cheese"
      bites={[
        [-40, -6],
        [-33, 6],
        [-30, -14],
      ]}
    >
      <Shape food="cheese" />
    </Bitten>
  );
}

// The bread broken in two along a ragged line, its crumb showing: its left half, for the
// mouse, and its right half, whose end (`cut`) is a piece on its own, for the ladybirds.
// Each part is drawn where it is in the whole bread, so that the halves of a bread just
// broken are the bread itself.
const crack = '78 40 72 54 81 66 71 80 80 92 72 106 79 118 75 140';
const cut = '124 40 130 58 122 74 130 90 123 106 129 122 124 140';
const crackBack = '75 140 79 118 72 106 80 92 71 80 81 66 72 54 78 40';
const breadParts = {
  halfA: { clip: `-10 40 ${crack} -10 140`, edges: [crack] },
  halfB: { clip: `${cut} ${crackBack}`, edges: [crack, cut] },
  piece: { clip: `190 40 ${cut} 190 140`, edges: [cut] },
};
export type BreadPart = keyof typeof breadParts;
function BreadClip({ part }: { part: BreadPart }) {
  const id = `story-${part}-${useId().replace(/:/g, '')}`;
  const { clip, edges } = breadParts[part];
  const shape = foodShapes.bread;
  const cx = (shape.left + shape.right) / 2;
  const cy = (shape.top + shape.bottom) / 2;
  return (
    <>
      <clipPath id={id}>
        <polygon points={clip} transform={`scale(${round(scaleOf('bread'))}) translate(${-cx} ${-cy})`} />
      </clipPath>
      <g clipPath={`url(#${id})`}>
        <Shape food="bread">
          {edges.map(edge => (
            <polyline
              key={edge}
              points={edge}
              fill="none"
              stroke="#FBEBC6"
              strokeWidth="17"
              strokeLinejoin="round"
              clipPath={`url(#${id}-loaf)`}
            />
          ))}
          <clipPath id={`${id}-loaf`}>
            <rect x="0" y="60" width="180" height="66" rx="30" />
          </clipPath>
        </Shape>
      </g>
    </>
  );
}
// Where the middle of each part is, from the middle of the whole bread.
export const breadMiddle: Record<BreadPart, number> = { halfA: -27, halfB: 6, piece: 33 };
export function BreadPartArt({ part }: { part: BreadPart }) {
  const art = (
    <g transform={`translate(${-breadMiddle[part]} 0)`}>
      <BreadClip part={part} />
    </g>
  );
  if (part === 'halfA')
    return (
      <Bitten
        name="halfA"
        bites={[
          [-20, -4],
          [-15, 9],
          [-13, -13],
        ]}
      >
        {art}
      </Bitten>
    );
  if (part === 'halfB')
    return (
      <Bitten
        name="halfB"
        bites={[
          [-14, -5],
          [-11, 9],
          [-8, -13],
        ]}
      >
        {art}
      </Bitten>
    );
  return art;
}
// A small wedge of the cheese, about its middle.
export function ChunkArt() {
  return (
    <g strokeLinejoin="round">
      <path d="M-15 5 9-12q8 2 9 11v9l-6 4-27-2Z" fill="#E4AB3D" stroke="#B58136" strokeWidth="1.6" />
      <path d="M-15 5 9-12q8 2 9 11l-7 5Z" fill="#FFE291" />
      <path d="m-15 5 26-1v8l-26-2Z" fill="#F5C44F" />
      <circle cx="2" cy="8" r="2" fill="#D39336" />
    </g>
  );
}

// ---------- The garden ----------

// How far the picture goes along from the picnic to the big flower.
export const flowerAway = 820;
// How much slower than the grass the hills go by.
export const hillsPace = 0.35;

// The sky never moves; the hills go by slowly, and the grass with everything on it at full
// speed: the first 800 units are the garden of the other stories, tree and all.
export function Sky() {
  return (
    <>
      <rect x="-80" width="800" height="400" fill="#cce5ea" />
    </>
  );
}
// The sun and a cloud, going by more slowly than the hills: over the flower's picnic the
// sun is to one side of the flower.
export const skyPace = 0.3;
export function Clouds() {
  return (
    <>
      <circle cx="620" cy="70" r="36" fill="#f8d767" />
      <path d="M440 96q22-26 48-6 26-18 44 8Z" fill="#fffdf6" />
      <path d="M840 82q22-26 48-6 26-18 44 8Z" fill="#fffdf6" />
    </>
  );
}
export function Hills() {
  return (
    <path d="M-80 300c120-40 260-40 380-6 150-40 290-40 420 6 90-30 220-44 340-14v114H-80Z" fill="#a9c69a" />
  );
}
function Tuft({ x, y, size = 1 }: { x: number; y: number; size?: number }) {
  return (
    <path
      transform={`translate(${x} ${y}) scale(${size})`}
      d="M0 0c-2-8-6-13-11-16m11 16c-1-10 0-17 2-23m-2 23c2-8 6-13 12-15"
      fill="none"
      stroke="#7fa072"
      strokeWidth="3"
      strokeLinecap="round"
    />
  );
}
function Daisy({ x, y, colour = '#fffdf6' }: { x: number; y: number; colour?: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M0 0v-15" stroke="#5f9160" strokeWidth="2.4" strokeLinecap="round" />
      <g transform="translate(0 -17)">
        {[0, 72, 144, 216, 288].map(turn => (
          <circle key={turn} cy="-4" r="3.4" fill={colour} transform={`rotate(${turn})`} />
        ))}
        <circle r="2.8" fill="#f8d767" />
      </g>
    </g>
  );
}
function Bush({ x, y, size = 1 }: { x: number; y: number; size?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`} fill="#6f9f6c">
      <circle cx="-34" cy="-20" r="24" />
      <circle cx="0" cy="-34" r="32" />
      <circle cx="36" cy="-20" r="25" />
      <path d="M-58-10h118q0 10-10 10h-98q-10 0-10-10Z" />
    </g>
  );
}
export function Ground() {
  const tree = 1.16;
  return (
    <>
      <path d="M-80 336c200-26 400-26 800 0 260-24 560-24 900 0v64H-80Z" fill="#b8cda8" />
      <g transform={`translate(-22 356) scale(${tree}) translate(-124 -372)`}>
        <path d="M96 372q16-130-2-260h58q-14 130 6 260Z" fill="#8a6a4f" />
        <g fill="#5f9160">
          <circle cx="-20" cy="50" r="80" />
          <circle cx="60" cy="20" r="90" />
          <circle cx="160" cy="30" r="86" />
          <circle cx="236" cy="6" r="56" />
          <circle cx="10" cy="118" r="62" />
          <circle cx="112" cy="104" r="56" />
          <circle cx="196" cy="86" r="48" />
        </g>
      </g>
      <Bush x={790} y={350} size={0.9} />
      <Bush x={1010} y={344} size={1.15} />
      <Bush x={1545} y={352} size={1} />
      <Tuft x={690} y={352} />
      <Tuft x={-40} y={392} />
      <Tuft x={760} y={392} size={1.2} />
      <Tuft x={905} y={362} />
      <Tuft x={1080} y={394} size={1.1} />
      <Tuft x={1130} y={352} size={0.9} />
      <Daisy x={840} y={384} />
      <Daisy x={868} y={390} colour="#f4c3cf" />
      <Daisy x={960} y={358} />
      <Daisy x={730} y={366} colour="#f4c3cf" />
      <Daisy x={1510} y={384} />
      <Daisy x={176} y={392} />
      <Daisy x={-52} y={360} colour="#f4c3cf" />
    </>
  );
}

// A blanket on the grass, seen from a little above, from `left` to `right` across its near
// edge: the one of the chapter's game, in the size it is asked for.
export function Blanket({
  left,
  right,
  top,
  bottom,
  columns = 6,
  inset = 24,
}: {
  left: number;
  right: number;
  top: number;
  bottom: number;
  columns?: number;
  inset?: number;
}) {
  const x = (along: number, y: number) => {
    const k = (y - top) / (bottom - top);
    const from = left + inset * (1 - k);
    return round(from + along * (right - inset * (1 - k) - from));
  };
  const quad = (a: number, b: number, from: number, to: number) =>
    `M${x(a, from)} ${round(from)}L${x(b, from)} ${round(from)}L${x(b, to)} ${round(to)}L${x(a, to)} ${round(to)}Z`;
  const deep = bottom - top;
  return (
    <>
      <path d={quad(0, 1, top + 3, bottom + 3)} fill="#65885C" opacity=".35" />
      <path d={quad(0, 1, top, bottom)} fill="#FBF1E1" />
      <g fill="#E58F86" opacity=".42">
        {Array.from({ length: columns }, (_, i) => (
          <path key={i} d={quad((2 * i + 0.5) / (2 * columns), (2 * i + 1.5) / (2 * columns), top, bottom)} />
        ))}
        <path d={quad(0, 1, top + deep * 0.24, top + deep * 0.4)} />
        <path d={quad(0, 1, top + deep * 0.6, top + deep * 0.8)} />
      </g>
      <path
        d={quad(0, 1, top, bottom)}
        fill="none"
        stroke="#C9736B"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
    </>
  );
}
// A plate, about its middle, and the crumbs of what was on it.
export function Plate({ name }: { name: string }) {
  return (
    <>
      <ellipse cy="2.5" rx="48" ry="11" fill="#A9B8BE" />
      <ellipse rx="48" ry="11" fill="#FFFFFF" />
      <ellipse rx="33" ry="6.6" fill="#E3EBEE" />
      <g data-s={`${name}-crumbs`} fill="#E8B84A" stroke="#B58136" strokeWidth=".8" opacity="0">
        <circle cx="-15" cy="1" r="3" />
        <circle cx="5" cy="-2" r="2.3" />
        <circle cx="17" cy="2.5" r="2.7" />
      </g>
    </>
  );
}

// ---------- The ladybirds ----------

// The ladybird of « Sur mon nez ! » (BugRig.tsx), given six legs that walk and an eye that
// shows where it looks and how hard it works. It faces left and stands on the point (0, 0).
export type BugState = {
  // Where it is along the garden, and how high above the ground its feet are.
  x: number;
  y: number;
  // 1 faces left, −1 right; through 0 it turns round.
  face: number;
  // Steps taken, and how much its legs show them.
  step: number;
  walk: number;
  sy: number;
  rot: number;
  // 0 to 1: its shell lifted and its wings beating.
  open: number;
  // 0 to 1: its eye screwed up with the effort; and where it looks, in its own direction.
  squint: number;
  lookX: number;
  lookY: number;
  show: number;
};
export const bugRest: BugState = {
  x: 0,
  y: 0,
  face: 1,
  step: 0,
  walk: 0,
  sy: 1,
  rot: 0,
  open: 0,
  squint: 0,
  lookX: 0,
  lookY: 0,
  show: 1,
};
// The feet, from the front one back: the three on our side, and the three on the other.
const hips = [-7, 2, 11, -4, 5, 13];
const splay = [-3, 0, 3, -2, 1, 4];
export function StoryBug() {
  return (
    <g data-b="all">
      <g stroke="#47362F" strokeLinecap="round" strokeWidth="2">
        {hips.map((_, i) => (
          <path key={i} data-b={`leg${i}`} opacity={i > 2 ? 0.6 : 1} />
        ))}
      </g>
      <g data-b="lift">
        <BugPuppet />
        <circle cx="-13" cy="-9.4" r="3.1" fill="#fff9ed" data-b="eye" />
        <circle cx="-13.6" cy="-9.4" r="1.6" fill="#47362F" data-b="pupil" />
        <circle cx="-13.4" cy="-9.4" r="2.2" fill="#47362F" data-b="shut" />
        <path
          data-b="squint"
          d="M-15.8-11.8l4.8 2.4-4.8 2.4"
          fill="none"
          stroke="#fff9ed"
          strokeWidth="1.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M-15.6-4.8q1.8 1.6 3.8.3"
          fill="none"
          stroke="#f2b9a8"
          strokeWidth="1.1"
          strokeLinecap="round"
        />
      </g>
    </g>
  );
}

export class StoryBugRig {
  s: BugState = { ...bugRest };
  private root: SVGElement;
  private size: number;
  private parts = new Map<string, SVGElement>();
  constructor(root: SVGElement, size: number) {
    this.root = root;
    this.size = size;
    root.querySelectorAll<SVGElement>('[data-b]').forEach(el => this.parts.set(el.dataset.b!, el));
    root.querySelectorAll<SVGElement>('[data-p]').forEach(el => this.parts.set(el.dataset.p!, el));
    this.parts.get('bugLegs')!.setAttribute('display', 'none');
  }
  render(ground: number, time: number) {
    const s = this.s;
    const face = Math.abs(s.face) < 0.05 ? 0.05 * Math.sign(s.face || 1) : s.face;
    this.root.setAttribute('display', s.show > 0.01 ? 'inline' : 'none');
    this.root.setAttribute(
      'transform',
      `translate(${round(s.x)} ${round(ground - s.y)}) rotate(${round(s.rot)}) scale(${round(face * this.size)} ${this.size})`,
    );
    hips.forEach((hip, i) => {
      // Three feet go forward while the other three push back, as an insect's do.
      const cycle = Math.PI * (s.step + (i % 2 ? 1 : 0));
      const swing = Math.sin(cycle) * 3.6 * s.walk;
      const lift = Math.max(0, Math.cos(cycle)) * 3 * s.walk + (s.y > 3 ? -1 : 0);
      this.parts
        .get(`leg${i}`)!
        .setAttribute('d', `M${hip} ${round(-6 * s.sy)}L${round(hip + splay[i] - swing)} ${round(-lift)}`);
    });
    const bob = Math.abs(Math.sin(Math.PI * s.step)) * 0.8 * s.walk;
    this.parts
      .get('lift')!
      .setAttribute(
        'transform',
        `translate(0 ${round(-3.4 * s.sy - bob)}) scale(${round(2 - s.sy)} ${round(s.sy)})`,
      );
    this.parts.get('bugShell')!.setAttribute('transform', `rotate(${round(-42 * s.open)} -10 -3)`);
    const wing = this.parts.get('bugWing')!;
    wing.setAttribute('opacity', String(round(Math.min(1, s.open * 1.6) * 0.85)));
    wing.setAttribute('transform', `rotate(${round(-18 + 22 * Math.sin(time * 75))} -8 -6)`);
    const open = s.squint < 0.5;
    for (const name of ['eye', 'pupil'])
      this.parts.get(name)!.setAttribute('display', open ? 'inline' : 'none');
    for (const name of ['shut', 'squint'])
      this.parts.get(name)!.setAttribute('display', open ? 'none' : 'inline');
    this.parts
      .get('pupil')!
      .setAttribute('transform', `translate(${round(s.lookX * 1.4)} ${round(s.lookY * 1.4)})`);
  }
}
