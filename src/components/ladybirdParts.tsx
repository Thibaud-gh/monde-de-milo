import type { ReactNode } from 'react';
import { rings } from './BodyArt';
import { miloRest, type MiloPose } from './rig/MiloRig';

// What the story « Sur mon nez ! » and the game « Où est la coccinelle ? » share: Milo's
// poses as he looks at a part of himself, the yellow ring around a part, and the flower
// the ladybird goes to in the end.

export type RingPart = 'foot' | 'belly' | 'hand' | 'nose' | 'head';
export const ringParts: RingPart[] = ['foot', 'belly', 'hand', 'nose', 'head'];

// Milo's poses. Each is laid over his rest pose, so a pose only says what differs.
export const armsRest: MiloPose = {
  armLX: miloRest.armLX,
  armLY: miloRest.armLY,
  armLB: miloRest.armLB,
  armRX: miloRest.armRX,
  armRY: miloRest.armRY,
  armRB: miloRest.armRB,
  palmL: 0,
  palmR: 0,
};
export const handUp: MiloPose = { armRX: 281, armRY: 178, armRB: 16, palmR: 1 };
export const lookFoot: MiloPose = { lookX: -0.55, lookY: 1, headRot: -5, headY: 5 };
export const lookBelly: MiloPose = { lookX: 0.05, lookY: 0.85, headRot: 0, headY: 5 };
export const lookHand: MiloPose = { lookX: 0.9, lookY: 0.05, headRot: 6, headY: 0 };
export const lookUp: MiloPose = { lookX: 0.15, lookY: -1, eyeOpen: 1.15, cross: 0.25 };

// A ring around a part of Milo, in his own units, with the « ? » he asks with when he
// looks for the ladybird. It is placed every frame on the part's mark (`ring-<part>`).
export function Ring({ part }: { part: RingPart }) {
  const { rx, ry } = rings.milo[part];
  const right = part === 'hand';
  return (
    <g data-s={`ring-${part}`} opacity="0">
      <ellipse rx={rx} ry={ry} fill="none" stroke="#F2B640" strokeWidth="8" />
      {/* The « ? » stands beside the ring, clear of his body: on his fur it could not
          be read. */}
      <text
        data-s={`ask-${part}`}
        x={right ? rx + 8 : part === 'foot' ? -69 : -(rx + 54)}
        y={right ? -ry + 6 : 16}
        textAnchor={right ? 'start' : 'end'}
        fontSize="54"
        fontFamily="Delius, cursive"
        fontWeight="700"
        fill="#365878"
        stroke="#fffdf6"
        strokeWidth="7"
        strokeLinejoin="round"
        paintOrder="stroke"
      >
        ?
      </text>
    </g>
  );
}

// The flower, standing on the point (0, 0), its head bent by `data-s="flowerHead"`.
// `children` are drawn on its head, about the middle of it: the marks a ladybird lands on.
// `head` enlarges the head alone, on the same stem: the game's flower holds five ladybirds.
export function Flower({ children, head = 1 }: { children?: ReactNode; head?: number }) {
  return (
    <g data-s="flowerHead">
      <path d="M0 0q-3-26 0-52" fill="none" stroke="#5f9160" strokeWidth="4" strokeLinecap="round" />
      <path d="M0-16q-13-2-18-13 13 0 18 13Z" fill="#5f9160" />
      <g transform={head === 1 ? 'translate(0 -54)' : `translate(0 -54) scale(${head})`}>
        {[0, 60, 120, 180, 240, 300].map(turn => (
          <ellipse key={turn} cy="-10" rx="6" ry="10" fill="#fffdf6" transform={`rotate(${turn})`} />
        ))}
        <circle r="6.5" fill="#f8d767" />
        {children}
      </g>
    </g>
  );
}
