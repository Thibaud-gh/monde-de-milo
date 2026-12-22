import gsap from 'gsap';
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import type { Mover } from '../content/garden';
import { picnicById, type Picnic, type PicnicFood, type PicnicId } from '../content/picnic';
import { FoodArt } from './Art';
import { MiloFigure, MouseFigure, type MiloAct, type MouseAct } from './rig/Figures';
import { BittenFood, Crumbs, Glass, miloFood } from './rig/needActs';
import {
  arrowEnds,
  foodShapes,
  foodSizes,
  foodWidth,
  glassStates,
  grassSpots,
  miloPicnicCard,
  miloPicnicPayoff,
  mousePicnicCard,
  mousePicnicPayoff,
  mouseMeal,
  type Place,
} from './rig/picnicActs';

// Garden chapter 4's pictures, « Le pique-nique »: Milo and the mouse with the café's foods,
// played by the puppets with the acts of rig/picnicActs.ts. `PicnicFigure` is a card of
// the listening game « Sur la tête ! », in the 320 × 400 box of the garden's other cards;
// `PicnicPayoff` is the one who was told doing it, big, once she has found the card.
//
// The figures draw over the puppet what the acts need (see picnicActs.ts). A food resting
// on a part is drawn in a group that follows that part of the puppet every frame (after
// the puppet has drawn its frame), so that it stays on the head, the nose, the paw or the
// foot whatever the puppet does; the acts only rock it.

type Who = Mover;

// A food, `width` wide, the middle of its bottom edge at (x, y), or its middle there.
function FoodShape({
  food,
  width,
  x,
  y,
  middle = false,
}: {
  food: PicnicFood;
  width: number;
  x: number;
  y: number;
  middle?: boolean;
}) {
  const shape = foodShapes[food];
  const scale = width / (shape.right - shape.left);
  const cx = (shape.left + shape.right) / 2;
  const cy = middle ? (shape.top + shape.bottom) / 2 : shape.bottom;
  const r = (n: number) => Math.round(n * 1000) / 1000;
  return (
    <g transform={`translate(${r(x)} ${r(y)}) scale(${r(scale)}) translate(${r(-cx)} ${r(-cy)})`}>
      <g transform={shape.turn ? `rotate(${shape.turn} 90 90)` : undefined}>
        <svg width="180" height="180" viewBox="0 0 180 180" overflow="visible">
          <FoodArt food={food} />
        </svg>
      </g>
    </g>
  );
}
const sized = (who: Who, food: PicnicFood, place: Place) => foodWidth(food, foodSizes[who][place]);

// The arrow beside a food that goes up or down, where the move ends (the acts move it).
function Arrow({ end, up }: { end: [number, number, number]; up: boolean }) {
  const [x, y, scale] = end;
  return (
    <g data-x="arrow" transform={`translate(${x} ${y}) rotate(${up ? 0 : 180}) scale(${scale})`}>
      <path
        d="M0-30 22-6H9v30H-9V-6h-13Z"
        fill="#F2B640"
        stroke="#C98A1C"
        strokeWidth="4"
        strokeLinejoin="round"
      />
    </g>
  );
}

// Where the parts of a puppet named by a chain (see `useFollow`) put what follows them.
export function chainTransform(part: (name: string) => Element | null | undefined, chain: string[]) {
  return chain
    .map(name => {
      if (!name.startsWith('hand:')) return part(name)?.getAttribute('transform') ?? '';
      const [x, y] = (part(name.slice(5))?.getAttribute('d') ?? '').split(/[MQ ]/).slice(-2).map(Number);
      return Number.isFinite(x) && Number.isFinite(y) ? `translate(${x} ${y})` : '';
    })
    .join(' ');
}
// Keeps every `data-follow` group of the figure on the parts of the puppet it names: a
// list of parts (`data-p`), whose transforms are laid one over the other, and
// `hand:<arm>` for the end of an arm (an arm is drawn « M shoulder Q bend hand »). Runs
// after the puppet's own frame. `hide` parts of the puppet are drawn again by the figure.
function useFollow(hook: React.RefObject<SVGGElement | null>, hide: string[]) {
  const hidden = hide.join(' ');
  useLayoutEffect(() => {
    const root = hook.current?.ownerSVGElement;
    if (!root) return;
    const part = (name: string) => root.querySelector(`[data-p="${name}"]`);
    if (hidden) hidden.split(' ').forEach(name => part(name)?.setAttribute('visibility', 'hidden'));
    const followers = [...root.querySelectorAll<SVGGElement>('[data-follow]')].map(el => ({
      el,
      chain: el.dataset.follow!.split(' '),
    }));
    const follow = () => {
      for (const { el, chain } of followers) el.setAttribute('transform', chainTransform(part, chain));
    };
    follow();
    // Added after the puppet's own, so it runs once the puppet has drawn the frame.
    gsap.ticker.add(follow);
    return () => gsap.ticker.remove(follow);
  }, [hook, hidden]);
}

// Where a food rests on each part, in the coordinates of the parts it follows: on top of
// the head, on the nose, on the paw, on the foot stuck out.
export const miloRest = {
  head: { chain: 'milo head', x: 160, y: 30 },
  nose: { chain: 'milo head muzzle nose', x: 161, y: 128 },
  hand: { chain: 'milo pawR', x: 0, y: -17 },
  foot: { chain: 'milo footL', x: 105, y: 300 },
};
// The long foods stand up on his nose, tilted, balanced on one end as a seal balances a
// ball: lying flat between his eyes they would look like a brow or a moustache.
export const noseTilt: Partial<Record<PicnicFood, number>> = { banana: -58, bread: -62 };
function TiltedFood({ food, width, x, y }: { food: PicnicFood; width: number; x: number; y: number }) {
  const shape = foodShapes[food];
  const height = (width * (shape.bottom - shape.top)) / (shape.right - shape.left);
  const turn = noseTilt[food] ?? 0;
  const a = (Math.abs(turn) * Math.PI) / 180;
  // How tall it stands, turned: its lowest point rests on (x, y).
  const tall = width * Math.sin(a) + height * Math.cos(a);
  return (
    <g transform={`translate(${x} ${Math.round((y - tall / 2) * 10) / 10}) rotate(${turn})`}>
      <FoodShape food={food} width={width} x={0} y={0} middle />
    </g>
  );
}
// His left foot stuck out to the side and up, drawn over him (the puppet's is behind his
// body).
const miloFootOut = 'translate(-42 -30) rotate(-12 105 321)';
const fur = '#B47D4F';
const pale = '#E8C7A0';
export function MiloFoot() {
  return (
    <>
      <ellipse cx="105" cy="321" rx="43" ry="24" fill={fur} />
      <g fill={pale}>
        <ellipse cx="105" cy="327" rx="19" ry="9" />
        <circle cx="83" cy="312" r="6" />
        <circle cx="105" cy="307" r="6.5" />
        <circle cx="127" cy="312" r="6" />
      </g>
    </>
  );
}

const pick = (picnic: Picnic) => ({
  on: picnic.kind === 'on' ? picnic : undefined,
  verb: picnic.kind === 'do' ? picnic.verb : undefined,
  food: picnic.food,
});

type FigureProps<A> = {
  picnic: Picnic;
  act: A;
  still?: boolean;
  speaks?: boolean;
  // A payoff: the food is not yet bitten, the glass is full and upright.
  payoff?: boolean;
  arrow?: boolean;
  x: number;
  y: number;
  width: number;
  height: number;
};

// Milo without his apron, with what the picture needs.
function PicnicMilo({ picnic, act, payoff = false, arrow = false, ...props }: FigureProps<MiloAct>) {
  const hook = useRef<SVGGElement>(null);
  const { on, verb, food } = pick(picnic);
  useFollow(hook, on?.part === 'foot' ? ['footL'] : []);
  let held: ReactNode;
  if (verb === 'raise' || verb === 'lower')
    held = (
      <FoodShape
        food={food as PicnicFood}
        width={sized('milo', food as PicnicFood, 'held')}
        x={-48}
        y={-6}
        middle
      />
    );
  if (verb === 'eat') held = <BittenFood food={food as PicnicFood} bitten={payoff ? 0 : 1} {...miloFood} />;
  if (verb === 'drink') {
    const glass = glassStates.milo[payoff ? 'payoff' : 'card'];
    held = <Glass drink={food as 'milk' | 'water'} turn={glass.turn} full={glass.full} />;
  }
  const rest = on && miloRest[on.part];
  return (
    <MiloFigure act={act} outfit="none" heldR={held} {...props}>
      <g ref={hook} data-x="hook" />
      {on && rest && (
        <g data-follow={rest.chain}>
          <g transform={on.part === 'foot' ? miloFootOut : undefined}>
            {on.part === 'foot' && <MiloFoot />}
            <g data-x="wobble">
              {on.part === 'nose' && noseTilt[on.food] ? (
                <TiltedFood food={on.food} width={sized('milo', on.food, 'nose')} x={rest.x} y={rest.y} />
              ) : (
                <FoodShape food={on.food} width={sized('milo', on.food, on.part)} x={rest.x} y={rest.y} />
              )}
            </g>
          </g>
        </g>
      )}
      {verb === 'eat' && <Crumbs food={food as PicnicFood} />}
      {arrow && (verb === 'raise' || verb === 'lower') && (
        <Arrow end={arrowEnds.milo[verb]} up={verb === 'raise'} />
      )}
    </MiloFigure>
  );
}

// The mouse, with two small hands at the ends of her arms and her near foot drawn again
// over her, as chapter 3's (TouchArt.tsx), and what the picture needs.
export const mouseRest = {
  head: { chain: 'mouse body head', x: 67, y: 27, turn: 0 },
  // Her snout is up (the act turns her head by 9°): the food is turned back upright.
  nose: { chain: 'mouse body head', x: 15, y: 59, turn: -9 },
  hand: { chain: 'mouse body hand:armN', x: 0, y: -4, turn: 0 },
  foot: { chain: 'mouse footA', x: 60, y: 138, turn: 0 },
};
// Her two small hands, kept at the ends of her arms by `useFollow`.
export const mouseHands = (
  <g fill="#f2c1c1" stroke="#a49db7" strokeWidth="1.6">
    <circle data-follow="mouse body hand:armF" r="5" />
    <circle data-follow="mouse body hand:armN" r="5.5" />
  </g>
);
// The mouse's hands alone, for a figure that holds nothing (PicnicSpeaker.tsx).
export function MouseHands() {
  const hook = useRef<SVGGElement>(null);
  useFollow(hook, []);
  return (
    <>
      <g ref={hook} data-x="hook" />
      {mouseHands}
    </>
  );
}
// Her near foot stuck out in front of her.
const mouseFootOut = 'translate(-26 -9) rotate(4 72 143)';
function PicnicMouse({ picnic, act, payoff = false, arrow = false, ...props }: FigureProps<MouseAct>) {
  const hook = useRef<SVGGElement>(null);
  const { on, verb, food } = pick(picnic);
  useFollow(hook, ['footA']);
  let held: ReactNode;
  // What she eats is turned round: she faces left, and is bitten on its right.
  if (verb === 'eat')
    held = (
      <g transform="scale(-1 1)">
        <BittenFood
          food={food as PicnicFood}
          bitten={payoff ? 0 : 1}
          {...mouseMeal}
          x={-(mouseMeal.x + mouseMeal.size)}
          side="left"
        />
      </g>
    );
  if (verb === 'drink') {
    const glass = glassStates.mouse[payoff ? 'payoff' : 'card'];
    held = <Glass drink={food as 'milk' | 'water'} turn={glass.turn} full={glass.full} />;
  }
  const rest = on && mouseRest[on.part];
  const lifted = verb === 'raise' || verb === 'lower';
  return (
    <MouseFigure act={act} held={held} {...props}>
      <g ref={hook} data-x="hook" />
      <g data-follow="mouse footA">
        <g transform={on?.part === 'foot' ? mouseFootOut : undefined}>
          <ellipse cx="62" cy="142" rx="12" ry="5.5" fill="#e9a9a9" />
          {on?.part === 'foot' && (
            <g data-x="wobble">
              <FoodShape food={on.food} width={sized('mouse', on.food, 'foot')} x={60} y={138} />
            </g>
          )}
        </g>
      </g>
      {on && rest && on.part !== 'foot' && (
        <g data-follow={rest.chain}>
          <g transform={rest.turn ? `rotate(${rest.turn} ${rest.x} ${rest.y})` : undefined}>
            <g data-x="wobble">
              <FoodShape food={on.food} width={sized('mouse', on.food, on.part)} x={rest.x} y={rest.y} />
            </g>
          </g>
        </g>
      )}
      {lifted && (
        <g data-follow="mouse body hand:armF">
          <FoodShape
            food={food as PicnicFood}
            width={sized('mouse', food as PicnicFood, 'held')}
            x={2}
            y={6}
          />
        </g>
      )}
      {mouseHands}
      {arrow && lifted && <Arrow end={arrowEnds.mouse[verb]} up={verb === 'raise'} />}
    </MouseFigure>
  );
}

// Where each stands in a card's 320 × 400 box. Milo is a little smaller than on the garden's
// other cards, so that a food held up above his head stays on the card.
const boxes: Record<Who, { x: number; y: number; width: number; height: number }> = {
  milo: { x: 20, y: 76, width: 280, height: 306.25 },
  mouse: { x: 72, y: 164, width: 204, height: 218 },
};
const scales: Record<Who, number> = { milo: 280 / 320, mouse: 204 / 140 };
// The mouse framed closer, so that she is about as big as Milo on a card of her own.
const closeView = '22 104 288 290';

// The grass under them, and a food touched lying on it (behind the figure, so that the paw
// comes down over it).
function Ground({ who, food }: { who: Who; food?: PicnicFood }) {
  const box = boxes[who];
  const scale = scales[who];
  const feet = who === 'milo' ? box.x + 160 * scale : box.x + 78 * scale;
  return (
    <>
      <ellipse
        cx={feet}
        cy="386"
        rx={who === 'milo' ? 102 : 52}
        ry={who === 'milo' ? 12 : 8}
        fill="#65885C"
        opacity=".3"
      />
      {food && (
        <g transform={`translate(${box.x} ${box.y}) scale(${scale})`}>
          <ellipse
            cx={grassSpots[who].x}
            cy={grassSpots[who].y - 1}
            rx={sized(who, food, 'grass') * 0.45}
            ry={who === 'milo' ? 7 : 3}
            fill="#65885C"
            opacity=".35"
          />
          <FoodShape
            food={food}
            width={sized(who, food, 'grass')}
            x={grassSpots[who].x}
            y={grassSpots[who].y}
          />
        </g>
      )}
    </>
  );
}

// A card: one figure with one food, again and again.
export function PicnicFigure({
  who,
  item,
  className = '',
  label,
  close = false,
  still = false,
}: {
  who: Mover;
  item: PicnicId;
  className?: string;
  label?: string;
  // Frame the mouse closer, so she is as big as Milo on a card of her own.
  close?: boolean;
  still?: boolean;
}) {
  const picnic = picnicById(item)!;
  const touched = picnic.kind === 'do' && picnic.verb === 'touch' ? picnic.food : undefined;
  return (
    <svg
      className={`garden-figure garden-figure-${who} picnic-figure ${className}`}
      viewBox={close && who === 'mouse' ? closeView : '0 0 320 400'}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <Ground who={who} food={touched} />
      {who === 'milo' ? (
        <PicnicMilo
          key={item}
          picnic={picnic}
          act={miloPicnicCard(item)}
          still={still}
          speaks={false}
          arrow
          {...boxes.milo}
        />
      ) : (
        <PicnicMouse
          key={item}
          picnic={picnic}
          act={mousePicnicCard(item)}
          still={still}
          speaks={false}
          arrow
          {...boxes.mouse}
        />
      )}
    </svg>
  );
}

// Once she has found the card: the one who has the food or was told, big, in place of the
// cards. A food on a part is there from the start, and they are pleased with it; a thing
// to do is done from standing (a « Baisse… » with the food up first) and held, while they
// say it. Their mouth moves with their voice.
export function PicnicPayoff({ who, item }: { who: Mover; item: PicnicId }) {
  const [doing, setDoing] = useState(false);
  useEffect(() => {
    const wait = setTimeout(() => setDoing(true), 250);
    return () => clearTimeout(wait);
  }, []);
  const picnic = picnicById(item)!;
  const touched = picnic.kind === 'do' && picnic.verb === 'touch' ? picnic.food : undefined;
  const step = doing ? 'doing' : 'stand';
  return (
    <svg
      className={`garden-figure garden-figure-${who} picnic-figure picnic-payoff`}
      viewBox={who === 'mouse' ? closeView : '0 0 320 400'}
      aria-hidden="true"
    >
      <Ground who={who} food={touched} />
      {who === 'milo' ? (
        <PicnicMilo key={item} picnic={picnic} act={miloPicnicPayoff(item)[step]} payoff {...boxes.milo} />
      ) : (
        <PicnicMouse key={item} picnic={picnic} act={mousePicnicPayoff(item)[step]} payoff {...boxes.mouse} />
      )}
    </svg>
  );
}
