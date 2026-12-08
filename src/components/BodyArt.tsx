import gsap from 'gsap';
import { useId, useLayoutEffect, useRef, type ReactNode, type Ref, type RefObject } from 'react';
import type { Part } from '../content/body';
import type { Mover } from '../content/garden';
import { miloBodyActs, mouseBodyActs } from './rig/bodyActs';
import { MiloFigure, MouseFigure, type MiloAct, type MouseAct } from './rig/Figures';
import { MiloPuppet, MiloRig, miloWhole } from './rig/MiloRig';
import { MousePuppet, MouseRig, mouseWhole } from './rig/MouseRig';

// Milo or the mouse showing one part of their body. The whole figure is there, pale, so
// that she sees where the part is; the part itself keeps its colours inside a yellow
// ring. Among the choices nothing moves but the ring, which beats gently: the ring alone
// tells one card from another. Once found, or named as an example, the part shows itself
// (the foot taps, the tummy is patted, the hand waves, the nose sniffs, the head nods).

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

// Where the puppets stand in the figure's box.
const miloBox = { x: 0, y: 34, width: 320, height: 350 };
const mouseBox = { x: 58, y: 164, width: 204, height: 218 };

// A puppet in its act's pose, with no life at all: no breath, no blink, no voice. The
// figures of Figures.tsx keep breathing when `still`, and the cards among the choices
// must not move.
function useStill(make: (root: SVGSVGElement) => { set(pose: object): void; render(): void }, pose: object) {
  const svg = useRef<SVGSVGElement>(null);
  useLayoutEffect(() => {
    const rig = make(svg.current!);
    rig.set(pose);
    rig.render();
    // A card keeps its part: the pose never changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return svg;
}
function StillMilo({ act, children }: { act: MiloAct; children: ReactNode }) {
  const svg = useStill(root => new MiloRig(root), { ...miloWhole, ...act.pose });
  return (
    <svg ref={svg} viewBox="0 0 320 350" overflow="visible" aria-hidden="true" {...miloBox}>
      <MiloPuppet outfit="none" />
      {children}
    </svg>
  );
}
function StillMouse({ act, children }: { act: MouseAct; children: ReactNode }) {
  const svg = useStill(root => new MouseRig(root), { ...mouseWhole, ...act.pose });
  return (
    <svg ref={svg} viewBox="0 0 140 150" overflow="visible" aria-hidden="true" {...mouseBox}>
      <MousePuppet />
      {children}
    </svg>
  );
}

// What the puppets lack for this chapter, drawn over them. An element marked
// `data-follow` takes the transforms of the puppet's parts it names, every frame, so
// that it goes with them; one marked `data-at` sits at the end of that arm.
//
// Milo's toes: the puppet's are partly hidden behind his tummy.
function MiloMarks() {
  return (
    <>
      {(['L', 'R'] as const).map(side => {
        const x = side === 'L' ? 105 : 218;
        return (
          <g key={side} data-follow={`milo foot${side}`}>
            <g data-x={`toes${side}`} fill="#E8C7A0">
              <ellipse cx={x} cy="327" rx="19" ry="9" />
              <circle cx={x - 22} cy="312" r="6" />
              <circle cx={x} cy="307" r="6.5" />
              <circle cx={x + 22} cy="312" r="6" />
            </g>
          </g>
        );
      })}
    </>
  );
}
// The mouse's toes; her near foot, drawn again so that it can tap on its own (the
// puppet's is hidden); and the palm of her raised hand.
function MouseMarks({ part }: { part: Part }) {
  const toes = { fill: 'none', stroke: '#c98686', strokeWidth: 1.4, strokeLinecap: 'round' as const };
  return (
    <>
      <g data-follow="mouse footB">
        <path d="M84 140v4m6-5v5m6-4v4" {...toes} />
      </g>
      <g data-follow="mouse footA">
        <g data-x="foot">
          <ellipse cx="62" cy="142" rx="12" ry="5.5" fill="#e9a9a9" />
          <path d="M55 140v4m6-5v5m6-4v4" {...toes} />
        </g>
      </g>
      {part === 'hand' && (
        <g data-follow="mouse body">
          <circle data-at="armF" r="8" fill="#f2c1c1" stroke="#a49db7" strokeWidth="1.5" />
        </g>
      )}
    </>
  );
}

// Keeps the marks on the puppet: once, for a card that does not move, and every frame,
// after the puppet has drawn itself, for one that does.
function useFollow(figure: RefObject<SVGGElement | null>, moving: boolean) {
  useLayoutEffect(() => {
    const root = figure.current!;
    const part = (name: string) => root.querySelector(`[data-p="${name}"]`);
    // The puppet's own pieces that the marks replace.
    root
      .querySelectorAll('[data-p="footL"] > g[fill], [data-p="footR"] > g[fill], [data-p="footA"]')
      .forEach(piece => piece.setAttribute('visibility', 'hidden'));
    const follow = () => {
      root.querySelectorAll<SVGElement>('[data-follow]').forEach(mark => {
        const chain = mark.dataset
          .follow!.split(' ')
          .map(name => part(name)?.getAttribute('transform') ?? '');
        mark.setAttribute('transform', chain.join(' '));
      });
      root.querySelectorAll<SVGElement>('[data-at]').forEach(mark => {
        // An arm is drawn « M shoulder Q bend hand »: its last two numbers are the hand.
        const [x, y] = (part(mark.dataset.at!)?.getAttribute('d') ?? '').split(/[MQ ]/).slice(-2).map(Number);
        mark.setAttribute('transform', `translate(${x} ${y - 2})`);
      });
    };
    follow();
    if (!moving) return;
    // The figure that has just started moving added its own ticker first, so this runs
    // after the puppet has drawn each frame.
    gsap.ticker.add(follow);
    return () => gsap.ticker.remove(follow);
  }, [figure, moving]);
}

// They face us as in the garden's other pictures, the hand raised to show it. Their feet
// have toes, the raised hand shows its palm and Milo has a paler tummy, so that each part
// looks like itself even alone in the ring.
function Facing({ who, part, found }: { who: Mover; part: Part; found: boolean }) {
  if (who === 'milo') {
    const act = miloBodyActs[part];
    return found ? (
      <MiloFigure act={act} outfit="none" {...miloBox}>
        <MiloMarks />
      </MiloFigure>
    ) : (
      <StillMilo act={act}>
        <MiloMarks />
      </StillMilo>
    );
  }
  const act = mouseBodyActs[part];
  const marks = <MouseMarks part={part} />;
  return found ? (
    <MouseFigure act={act} {...mouseBox}>
      {marks}
    </MouseFigure>
  ) : (
    <StillMouse act={act}>{marks}</StillMouse>
  );
}

export function PartFigure({
  who,
  part,
  className = '',
  label,
  close = false,
  found = false,
  ref,
}: {
  who: Mover;
  part: Part;
  className?: string;
  label?: string;
  // Frame the mouse closer, so she is as big as Milo on a card of her own.
  close?: boolean;
  // The card is the answer and has been found, or is an example: the part shows itself.
  found?: boolean;
  ref?: Ref<SVGSVGElement>;
}) {
  const id = `part-${useId().replace(/[^\w-]/g, '')}`;
  const drawn = useRef<SVGGElement>(null);
  useFollow(drawn, found);
  const ring = rings[who][part];
  // The figure is drawn once, out of sight, and shown twice, pale and inside the ring:
  // the two are one drawing, and cannot be out of step.
  const figure = <use href={`#${id}-figure`} />;
  return (
    <svg
      ref={ref}
      className={`garden-figure body-figure ${found ? 'body-found' : ''} ${className}`}
      viewBox={close && who === 'mouse' ? '10 116 300 284' : '0 0 320 400'}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <defs>
        <g id={`${id}-figure`} ref={drawn}>
          <Facing who={who} part={part} found={found} />
        </g>
        <clipPath id={`${id}-ring`}>
          <ellipse {...ring} />
        </clipPath>
      </defs>
      <ellipse
        cx="160"
        cy="386"
        rx={who === 'milo' ? 112 : 70}
        ry={who === 'milo' ? 13 : 9}
        fill="#65885C"
        opacity=".3"
      />
      <g className="body-rest">{figure}</g>
      <g className="body-part" style={{ transformOrigin: `${ring.cx}px ${ring.cy}px` }}>
        <ellipse {...ring} fill="#FFF1B8" />
        <g clipPath={`url(#${id}-ring)`}>{figure}</g>
        <ellipse {...ring} fill="none" stroke="#F2B640" strokeWidth={who === 'milo' ? 7 : 6} />
      </g>
    </svg>
  );
}
