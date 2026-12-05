import { useId } from 'react';
import type { Part } from '../content/body';
import type { Mover } from '../content/garden';
import { Milo } from './Art';
import { Mouse } from './MouseStory';

// Milo or the mouse showing one part of their body. The whole figure is there, pale, so
// that she sees where the part is; the part itself keeps its colours inside a yellow
// ring, and beats gently. The ring alone tells the part when animations are turned off.

// Where each part is, in the figure's 320 × 400 box: the ring's centre and radii.
export type Ring = { cx: number; cy: number; rx: number; ry: number };
export const rings: Record<Mover, Record<Part, Ring>> = {
  milo: {
    head: { cx: 160, cy: 150, rx: 146, ry: 124 },
    nose: { cx: 161, cy: 171, rx: 31, ry: 25 },
    hand: { cx: 281, cy: 212, rx: 38, ry: 40 },
    foot: { cx: 105, cy: 356, rx: 55, ry: 35 },
    belly: { cx: 160, cy: 284, rx: 62, ry: 54 },
  },
  mouse: {
    head: { cx: 148, cy: 226, rx: 80, ry: 68 },
    nose: { cx: 80, cy: 256, rx: 24, ry: 23 },
    hand: { cx: 238, cy: 256, rx: 27, ry: 27 },
    foot: { cx: 148, cy: 370, rx: 31, ry: 19 },
    belly: { cx: 161, cy: 333, rx: 33, ry: 37 },
  },
};

// Milo as this chapter draws him, in the figure's 320 × 400 box: no apron, a paler tummy
// with its button, toes on his feet and, when he raises his hand, its palm. The other
// props are Milo's own (his eyes, his mouth, his arms).
export function BodyMilo({
  raised = false,
  ...props
}: Omit<Parameters<typeof Milo>[0], 'outfit' | 'waving'> & { raised?: boolean }) {
  return (
    <svg x="0" y="34" width="320" height="350">
      <Milo outfit="none" waving={raised} {...props} />
      <ellipse cx="160" cy="249" rx="45" ry="39" fill="#D9AE82" />
      <path d="M155 262q5 5 10 0" fill="none" stroke="#A87349" strokeWidth="3" strokeLinecap="round" />
      <g fill="#E8C7A0">
        {[105, 218].map(x => (
          <g key={x}>
            <ellipse cx={x} cy="327" rx="19" ry="9" />
            <circle cx={x - 22} cy="312" r="6" />
            <circle cx={x} cy="307" r="6.5" />
            <circle cx={x + 22} cy="312" r="6" />
          </g>
        ))}
        {raised && (
          <>
            <ellipse cx="281" cy="186" rx="12" ry="11" />
            <circle cx="268" cy="168" r="5" />
            <circle cx="282" cy="163" r="5" />
            <circle cx="296" cy="169" r="5" />
          </>
        )}
      </g>
    </svg>
  );
}

// They face us as in the garden's other pictures, and raise a hand to show it. Here
// their feet have toes, the raised hand shows its palm and Milo has a paler tummy, so
// that each part looks like itself even alone in the ring.
function Facing({ who, part }: { who: Mover; part: Part }) {
  const raised = part === 'hand';
  return who === 'milo' ? (
    <BodyMilo happy raised={raised} />
  ) : (
    <svg x="58" y="164" width="204" height="218" viewBox="0 0 140 150">
      <Mouse arms={raised ? 'show' : 'down'} eyes="open" />
      <path
        d="M55 140v4m6-5v5m6-4v4m17-4v4m6-5v5m6-4v4"
        fill="none"
        stroke="#c98686"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      {raised && (
        <g fill="#f2c1c1" stroke="#a49db7" strokeWidth="1.5">
          <circle cx="124" cy="63" r="8" />
        </g>
      )}
    </svg>
  );
}

export function PartFigure({
  who,
  part,
  className = '',
  label,
  close = false,
}: {
  who: Mover;
  part: Part;
  className?: string;
  label?: string;
  // Frame the mouse closer, so she is as big as Milo on a card of her own.
  close?: boolean;
}) {
  const clip = `part-${useId().replace(/:/g, '')}`;
  const ring = rings[who][part];
  const figure = <Facing who={who} part={part} />;
  return (
    <svg
      className={`garden-figure body-figure ${className}`}
      viewBox={close && who === 'mouse' ? '10 116 300 284' : '0 0 320 400'}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <ellipse
        cx="160"
        cy="386"
        rx={who === 'milo' ? 112 : 70}
        ry={who === 'milo' ? 13 : 9}
        fill="#65885C"
        opacity=".3"
      />
      <g className="body-rest">{figure}</g>
      <clipPath id={clip}>
        <ellipse {...ring} />
      </clipPath>
      <g className="body-part" style={{ transformOrigin: `${ring.cx}px ${ring.cy}px` }}>
        <ellipse {...ring} fill="#FFF1B8" />
        <g clipPath={`url(#${clip})`}>{figure}</g>
        <ellipse {...ring} fill="none" stroke="#F2B640" strokeWidth={who === 'milo' ? 7 : 6} />
      </g>
    </svg>
  );
}
