import gsap from 'gsap';
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import type { Mover } from '../content/garden';
import { gestureById, type BodyWord, type GestureId, type Verb } from '../content/touch';
import { PuppetMarks, PuppetShadow } from './GardenArt';
import { MiloFigure, MouseFigure, type MiloAct, type MouseAct } from './rig/Figures';
import { miloStageAct, mouseStageAct, touchCardActs, type Raised } from './rig/touchActs';

// Garden chapter 3's pictures: Milo and the mouse doing the chapter's gestures, played by
// the puppets with the acts of rig/touchActs.ts. `TouchMilo` and `TouchMouse` are the two
// figures with what those acts need drawn over them; `GestureFigure` is a card of the
// listening game, in the 320 × 400 box of the garden's other cards.

const fur = '#C18B58';
const dark = '#B47D4F';

// Milo seen from behind, as `MiloBack` in Art.tsx but without his apron: what the turn
// shows halfway round. The turn shows it in place of the puppet.
function MiloBackBare() {
  return (
    <g data-x="back" visibility="hidden">
      <g fill={dark}>
        <ellipse cx="105" cy="321" rx="43" ry="24" />
        <ellipse cx="218" cy="321" rx="43" ry="24" />
      </g>
      <path d="M93 184C65 180 54 205 33 201C10 196 10 220 32 225C69 239 96 227 114 229" fill={fur} />
      <path d="M225 184C255 180 266 205 287 201C310 196 310 220 288 225C251 239 224 227 206 229" fill={fur} />
      <path d="M88 199c5-23 29-43 72-43s68 20 73 43l16 99c-36 32-140 32-177 0Z" fill={fur} />
      <circle cx="160" cy="292" r="15" fill={dark} />
      <circle cx="75" cy="60" r="35" fill={dark} />
      <circle cx="246" cy="60" r="35" fill={dark} />
      <path d="M56 113c0-58 47-89 104-89s105 32 105 89c0 62-43 97-105 97S56 175 56 113" fill={fur} />
      <path d="m158 43 5-8m10 7 4-8" stroke="#A87349" strokeWidth="3" strokeLinecap="round" />
    </g>
  );
}

// The arrow that shows which way a part goes on a card (touchActs.ts places it).
function Arrow() {
  return (
    <g data-x="arrow" opacity="0">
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

// The « Zzz » of a sleeper, above the head (touchActs.ts makes it rise).
function Snore({ x, y, size }: { x: number; y: number; size: number }) {
  return (
    <g data-x="zzz" opacity="0" transform={`translate(${x} ${y}) scale(${size})`}>
      {[0, 1, 2].map(i => (
        <path
          key={i}
          d={`M${i * 12} ${-i * 14}h${10 + i * 3}l-${10 + i * 3} ${12 + i * 3}h${10 + i * 3}`}
          fill="none"
          stroke="#365878"
          strokeWidth="4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </g>
  );
}

type Box = { x?: number; y?: number; width?: number; height?: number };
type FigureOptions = {
  still?: boolean;
  speaks?: boolean;
  // Draw the arrow of the cards.
  arrow?: boolean;
  children?: ReactNode;
} & Box;

// Milo without his apron, so that his tummy shows; his back is there for the turn.
export function TouchMilo({ act, arrow = false, children, ...props }: FigureOptions & { act: MiloAct }) {
  return (
    <MiloFigure act={act} outfit="none" {...props}>
      <g data-x="hook" />
      <g data-x="garden-box" />
      <MiloBackBare />
      <Snore x={238} y={40} size={1.3} />
      {arrow && <Arrow />}
      {children}
    </MiloFigure>
  );
}
// The mouse with two small hands at the ends of her arms, so that what a hand touches is
// seen, and her near foot drawn again over her (the puppet's is behind her tummy), so that
// a hand can hold it; the acts move it as `foot`. Both follow the puppet every frame.
export function TouchMouse({ act, arrow = false, children, ...props }: FigureOptions & { act: MouseAct }) {
  const marks = useRef<SVGGElement>(null);
  useLayoutEffect(() => {
    const root = marks.current?.ownerSVGElement;
    if (!root) return;
    const part = (name: string) => root.querySelector(`[data-p="${name}"]`);
    part('footA')?.setAttribute('visibility', 'hidden');
    const transform = (...names: string[]) =>
      names.map(name => part(name)?.getAttribute('transform') ?? '').join(' ');
    const foot = root.querySelector('[data-follow="foot"]');
    const hands = root.querySelector('[data-follow="hands"]');
    const follow = () => {
      foot?.setAttribute('transform', transform('mouse', 'footA'));
      hands?.setAttribute('transform', transform('mouse', 'body'));
      hands?.querySelectorAll<SVGElement>('[data-at]').forEach(hand => {
        // An arm is drawn « M shoulder Q bend hand »: its last two numbers are the hand.
        const [x, y] = (part(hand.dataset.at!)?.getAttribute('d') ?? '').split(/[MQ ]/).slice(-2).map(Number);
        if (Number.isFinite(x) && Number.isFinite(y)) hand.setAttribute('transform', `translate(${x} ${y})`);
      });
    };
    follow();
    // Added after the puppet's own, so it runs once the puppet has drawn the frame.
    gsap.ticker.add(follow);
    return () => gsap.ticker.remove(follow);
  }, []);
  return (
    <MouseFigure act={act} {...props}>
      <g ref={marks} data-x="hook" />
      <g data-x="garden-box" />
      <g data-follow="foot">
        <g data-x="foot">
          <ellipse cx="62" cy="142" rx="12" ry="5.5" fill="#e9a9a9" />
        </g>
      </g>
      <g data-follow="hands" fill="#f2c1c1" stroke="#a49db7" strokeWidth="1.6">
        <circle data-at="armF" r="5" />
        <circle data-at="armN" r="5.5" />
      </g>
      <Snore x={98} y={14} size={0.6} />
      {arrow && <Arrow />}
      {children}
    </MouseFigure>
  );
}

// Where each stands in a card's 320 × 400 box, as on the garden's other cards.
export const cardBoxes: Record<Mover, Required<Box>> = {
  milo: { x: 0, y: 34, width: 320, height: 350 },
  mouse: { x: 58, y: 164, width: 204, height: 218 },
};

// A card: one figure doing one gesture, again and again.
export function GestureFigure({
  who,
  gesture,
  className = '',
  label,
  close = false,
  still = false,
}: {
  who: Mover;
  gesture: GestureId;
  className?: string;
  label?: string;
  // Frame the mouse closer, so she is as big as Milo on a card of her own.
  close?: boolean;
  still?: boolean;
}) {
  const { verb } = gestureById(gesture)!;
  const leaping = verb === 'jump' || verb === 'dance' ? verb : undefined;
  const figure =
    who === 'milo' ? (
      <TouchMilo
        key={gesture}
        act={touchCardActs.milo[gesture]}
        still={still}
        speaks={false}
        arrow
        {...cardBoxes.milo}
      />
    ) : (
      <TouchMouse
        key={gesture}
        act={touchCardActs.mouse[gesture]}
        still={still}
        speaks={false}
        arrow
        {...cardBoxes.mouse}
      />
    );
  return (
    <svg
      className={`garden-figure garden-figure-${who} touch-figure ${className}`}
      viewBox={close && who === 'mouse' ? '10 116 300 284' : '0 0 320 400'}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {leaping ? (
        <PuppetShadow key={`shadow-${gesture}-${still}`} who={who} move={leaping} />
      ) : (
        <ellipse
          cx="160"
          cy="386"
          rx={who === 'milo' ? 112 : 70}
          ry={who === 'milo' ? 13 : 9}
          fill="#65885C"
          opacity=".3"
        />
      )}
      {verb === 'turn' && (
        <g fill="none" stroke="#9DB2C1" strokeWidth="6" strokeLinecap="round">
          <path d="M64 372q96 34 192 0" />
          <path d="m244 360 14 12-18 6" />
        </g>
      )}
      {figure}
      {leaping && <PuppetMarks key={`marks-${gesture}-${still}`} who={who} move={leaping} />}
    </svg>
  );
}

// Once she has found the card: the one who was told does it, big, in place of the cards,
// from standing (or, for a « Baisse… », with the part up first), and holds it while saying
// what they do. They are not still cards: their mouth moves with their voice.
export function GesturePayoff({ who, gesture }: { who: Mover; gesture: GestureId }) {
  const [doing, setDoing] = useState(false);
  useEffect(() => {
    const wait = setTimeout(() => setDoing(true), 250);
    return () => clearTimeout(wait);
  }, []);
  const found = gestureById(gesture)!;
  const raised: Raised = found.verb === 'lower' ? [found.part] : [];
  const act = doing ? { kind: 'do' as const, gesture, raised } : { kind: 'stand' as const, raised };
  return (
    <svg
      className={`garden-figure garden-figure-${who} touch-figure touch-payoff`}
      viewBox={who === 'mouse' ? '10 116 300 284' : '0 0 320 400'}
      aria-hidden="true"
    >
      <ellipse
        cx="160"
        cy="386"
        rx={who === 'milo' ? 112 : 70}
        ry={who === 'milo' ? 13 : 9}
        fill="#65885C"
        opacity=".3"
      />
      {who === 'milo' ? (
        <TouchMilo act={miloStageAct(act)} {...cardBoxes.milo} />
      ) : (
        <TouchMouse act={mouseStageAct(act)} {...cardBoxes.mouse} />
      )}
    </svg>
  );
}

// The little pictures of the reminder in the live game: each verb and each part of the
// body, drawn simply, in a 64 × 64 box.
const stroke = { fill: 'none', stroke: '#47362F', strokeWidth: 4, strokeLinecap: 'round' as const };
function Head() {
  return (
    <>
      <circle cx="17" cy="16" r="9" fill={dark} />
      <circle cx="47" cy="16" r="9" fill={dark} />
      <circle cx="32" cy="34" r="22" fill={fur} />
      <ellipse cx="32" cy="42" rx="12" ry="9" fill="#E8C7A0" />
      <circle cx="24" cy="30" r="2.6" fill="#47362F" />
      <circle cx="40" cy="30" r="2.6" fill="#47362F" />
      <ellipse cx="32" cy="38" rx="4" ry="3" fill="#47362F" />
    </>
  );
}
export const verbPictures: Record<Verb, ReactNode> = {
  // A paw touching a nose.
  touch: (
    <>
      <Head />
      <circle cx="50" cy="44" r="9" fill={fur} stroke={dark} strokeWidth="2" />
      <path d="M41 41l-4-2" {...stroke} strokeWidth="3" />
    </>
  ),
  raise: (
    <>
      <path d="M32 58V14" {...stroke} stroke="#C98A1C" strokeWidth="7" />
      <path d="M16 28 32 10l16 18" {...stroke} stroke="#C98A1C" strokeWidth="7" strokeLinejoin="round" />
    </>
  ),
  lower: (
    <>
      <path d="M32 6v44" {...stroke} stroke="#C98A1C" strokeWidth="7" />
      <path d="M16 36l16 18 16-18" {...stroke} stroke="#C98A1C" strokeWidth="7" strokeLinejoin="round" />
    </>
  ),
  // A figure in the air above the lines of a jump.
  jump: (
    <>
      <circle cx="32" cy="14" r="8" fill={fur} />
      <path d="M32 22v16M22 18l10 8 10-8M24 48l8-10 8 10" {...stroke} stroke={fur} strokeWidth="6" />
      <path d="M22 58h20" {...stroke} stroke="#9DB2C1" />
    </>
  ),
  // Two notes.
  dance: (
    <g fill="#365878">
      <ellipse cx="20" cy="46" rx="8" ry="6" transform="rotate(-20 20 46)" />
      <ellipse cx="46" cy="40" rx="8" ry="6" transform="rotate(-20 46 40)" />
      <path d="M26 44V14l26-6v30" fill="none" stroke="#365878" strokeWidth="4" strokeLinejoin="round" />
    </g>
  ),
  // Two lids opening, arrows out; then two lids closed, arrows in.
  open: (
    <>
      <path d="M10 26q22-14 44 0M10 40q22 14 44 0" {...stroke} strokeWidth="5" />
      <path d="M32 16V4m-6 6 6-6 6 6M32 50v10m-6-6 6 6 6-6" {...stroke} stroke="#C98A1C" strokeWidth="4" />
    </>
  ),
  close: (
    <>
      <path d="M10 32q22 10 44 0" {...stroke} strokeWidth="5" />
      <path d="M32 4v14m-6-6 6 6 6-6M32 60V46m-6 6 6-6 6 6" {...stroke} stroke="#C98A1C" strokeWidth="4" />
    </>
  ),
  // The tongue, pulled out of the mouth: an arrow.
  pull: (
    <>
      <path d="M8 24q14 8 28 0" {...stroke} strokeWidth="5" />
      <path d="M12 27q10 5 20 0 2 20-10 20t-10-20Z" fill="#E0757A" />
      <path d="M40 40h16m-6-6 6 6-6 6" {...stroke} stroke="#C98A1C" strokeWidth="4" strokeLinejoin="round" />
    </>
  ),
  // A round arrow.
  turn: (
    <>
      <path d="M50 32a18 18 0 1 1-6-13" {...stroke} stroke="#365878" strokeWidth="6" />
      <path d="M46 8l0 14-14 0" {...stroke} stroke="#365878" strokeWidth="6" strokeLinejoin="round" />
    </>
  ),
  // Leaning forward, legs wide apart, with speed lines.
  run: (
    <>
      <circle cx="40" cy="12" r="7" fill={fur} />
      <path
        d="M37 20 30 36M30 36l12 6-2 14M30 36l-12 4-6 12M34 26l10 6M34 26l-12-2"
        {...stroke}
        stroke={fur}
        strokeWidth="6"
      />
      <path d="M2 22h10M4 32h8M2 42h8" {...stroke} stroke="#9DB2C1" />
    </>
  ),
  // Upright, one small step.
  walk: (
    <>
      <circle cx="32" cy="10" r="7" fill={fur} />
      <path
        d="M32 18v20M32 38l-7 18M32 38l7 18M32 24l-8 10M32 24l8 10"
        {...stroke}
        stroke={fur}
        strokeWidth="6"
      />
    </>
  ),
  // A moon and a « z ».
  sleep: (
    <>
      <path d="M38 8a22 22 0 1 0 18 34A18 18 0 0 1 38 8Z" fill="#F2D27A" />
      <path d="M8 10h10L8 22h10" {...stroke} stroke="#365878" strokeWidth="3.5" strokeLinejoin="round" />
    </>
  ),
};
export const partPictures: Record<BodyWord, ReactNode> = {
  head: <Head />,
  nose: (
    <>
      <ellipse cx="32" cy="36" rx="26" ry="20" fill="#E8C7A0" />
      <ellipse cx="32" cy="30" rx="13" ry="9" fill="#47362F" />
    </>
  ),
  belly: (
    <>
      <path d="M12 18c4-8 14-12 20-12s16 4 20 12l6 36c-12 10-40 10-52 0Z" fill={fur} />
      <ellipse cx="32" cy="36" rx="15" ry="13" fill="#D9AE82" />
      <path d="M30 40q2 2 4 0" {...stroke} stroke="#A87349" strokeWidth="2" />
    </>
  ),
  foot: (
    <>
      <ellipse cx="32" cy="40" rx="24" ry="15" fill={dark} />
      <ellipse cx="32" cy="44" rx="10" ry="6" fill="#E8C7A0" />
      <circle cx="20" cy="32" r="4" fill="#E8C7A0" />
      <circle cx="32" cy="29" r="4.5" fill="#E8C7A0" />
      <circle cx="44" cy="32" r="4" fill="#E8C7A0" />
    </>
  ),
  arms: (
    <>
      <path d="M22 60V38M42 60V38M22 38 12 10M42 38l10-28" {...stroke} stroke={fur} strokeWidth="8" />
      <circle cx="12" cy="10" r="6" fill={fur} />
      <circle cx="52" cy="10" r="6" fill={fur} />
    </>
  ),
  hand: (
    <>
      <circle cx="32" cy="34" r="20" fill={fur} />
      <ellipse cx="30" cy="40" rx="9" ry="8" fill="#E8C7A0" />
      <circle cx="20" cy="24" r="4" fill="#E8C7A0" />
      <circle cx="32" cy="20" r="4" fill="#E8C7A0" />
      <circle cx="44" cy="24" r="4" fill="#E8C7A0" />
    </>
  ),
  eyes: (
    <>
      <ellipse cx="18" cy="32" rx="12" ry="14" fill="#fff" stroke="#47362F" strokeWidth="2" />
      <ellipse cx="46" cy="32" rx="12" ry="14" fill="#fff" stroke="#47362F" strokeWidth="2" />
      <circle cx="19" cy="34" r="6" fill="#47362F" />
      <circle cx="45" cy="34" r="6" fill="#47362F" />
    </>
  ),
  mouth: (
    <>
      <path d="M8 24q24 10 48 0-4 28-24 28T8 24Z" fill="#47362F" />
      <path d="M20 44q12-8 24 0-5 8-12 8t-12-8Z" fill="#D9736A" />
    </>
  ),
  tongue: (
    <>
      <path d="M10 16q22 8 44 0" {...stroke} strokeWidth="5" />
      <path d="M18 20q14 5 28 0 3 34-14 34T18 20Z" fill="#E0757A" />
      <path d="M32 26v16" {...stroke} stroke="#B9525A" strokeWidth="3" />
    </>
  ),
};
