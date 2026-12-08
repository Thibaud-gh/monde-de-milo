import gsap from 'gsap';
import { useLayoutEffect, useRef, type ReactNode, type RefObject } from 'react';
import { voiceLevel, type Voice } from '../../lib/audio';
import { MiloPuppet, MiloRig, miloWhole, type MiloOutfit, type MiloPose } from './MiloRig';
import { MousePuppet, MouseRig, mouseWhole, type MousePose } from './MouseRig';

// Milo and the mouse alive on a screen of a game: a puppet (MiloRig, MouseRig) that
// breathes, blinks, moves its mouth with its own voice, and does an *act*. Changing the
// act moves the puppet from wherever it is to the new one; nothing is redrawn.
//
// An act is a pose and, if it moves, what happens once the pose is reached:
//
//   export const wave: MiloAct = {
//     pose: { armRX: 281, armRY: 178, armRB: 16, palmR: 1 },
//     play: (tl, rig) => {
//       tl.to(rig.s, { armRX: 297, duration: 0.17, ease: 'sine.inOut', repeat: 5, yoyo: true }, 0.4);
//     },
//   };
//
// - `pose` must tell the act on its own: it is what is shown, at once, on a card that
//   does not move and with reduced motion. It is laid over the rest pose, so it only says
//   what differs.
// - `play` adds moves to the timeline `tl`, whose time 0 is the moment the act is asked
//   for. The puppet is already on its way to `pose` (0.35 s); a move added here on the
//   same numbers takes over. Use `rig.to(tl, pose, vars, at)` for a move to a pose, or
//   `tl.to(rig.s, { … }, at)`; a loop is `repeat: -1` on a tween or on a timeline added
//   to `tl`. Do not move `breath`, `talk` or `nod`: the figure does.
// - `extra(name)` finds an element drawn with `data-x={name}` among the figure's
//   children (a mark, a drop, a crumb), for moves of things that are not the puppet.
//   Children are drawn in the puppet's own box, over it, as they should look in `pose`.
// - An act is a constant: the figure starts it again whenever it is given another one.
export type Act<Rig, Pose> = {
  pose: Pose;
  play?: (tl: gsap.core.Timeline, rig: Rig, extra: (name: string) => SVGElement | null) => void;
};
export type MiloAct = Act<MiloRig, MiloPose>;
export type MouseAct = Act<MouseRig, MousePose>;

type Living = { breath: number; talk: number; nod: number };
type Puppet<Pose> = {
  s: Living;
  set(pose: Pose): void;
  to(timeline: gsap.core.Timeline, pose: Pose, vars?: gsap.TweenVars, at?: gsap.Position): unknown;
  blink(): void;
  render(time?: number): void;
};

// Runs a puppet inside `svg`: its small life, its voice, and the act it is given.
function usePuppet<Pose, Rig extends Puppet<Pose>>(
  svg: RefObject<SVGSVGElement | null>,
  make: (root: SVGSVGElement) => Rig,
  whole: Pose,
  act: Act<Rig, Pose>,
  { still, voice, breath }: { still: boolean; voice?: Voice; breath: number },
) {
  const rig = useRef<Rig | null>(null);
  const timeline = useRef<gsap.core.Timeline | null>(null);
  const frozen = useRef(still);
  const speaks = useRef(voice);
  const started = useRef(false);
  useLayoutEffect(() => {
    speaks.current = voice;
  }, [voice]);
  useLayoutEffect(() => {
    const puppet = make(svg.current!);
    rig.current = puppet;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const tick = () => {
      const s = puppet.s;
      const level = !frozen.current && !reduced && speaks.current ? voiceLevel(speaks.current) : 0;
      // The mouth follows the voice quickly; the head, slowly.
      s.talk += (level - s.talk) * 0.55;
      if (s.talk < 0.01) s.talk = 0;
      s.nod += (level - s.nod) * 0.12;
      // A still figure does not breathe.
      if (frozen.current) s.breath = 0;
      puppet.render(frozen.current || reduced ? 0 : gsap.ticker.time);
    };
    gsap.ticker.add(tick);
    const life: gsap.core.Tween[] = [];
    if (!reduced) {
      life.push(
        gsap.to(puppet.s, { breath: 1, duration: breath, ease: 'sine.inOut', yoyo: true, repeat: -1 }),
      );
      const again = (): gsap.core.Tween =>
        gsap.delayedCall(2.4 + Math.random() * 2.6, () => {
          if (!frozen.current) puppet.blink();
          life[1] = again();
        });
      life.push(again());
    }
    return () => {
      gsap.ticker.remove(tick);
      life.forEach(each => each.kill());
      timeline.current?.kill();
      gsap.killTweensOf(puppet.s);
      rig.current = null;
      started.current = false;
    };
    // A puppet is made once for its drawing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useLayoutEffect(() => {
    const puppet = rig.current;
    if (!puppet) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    frozen.current = still;
    timeline.current?.kill();
    timeline.current = null;
    const pose = { ...whole, ...act.pose };
    if (still || reduced) {
      puppet.set(pose);
    } else {
      // A move that `play` adds takes over, from the move to the pose, the numbers it moves.
      const tl = gsap.timeline({ defaults: { overwrite: 'auto' } });
      // The first act is where the puppet starts; later ones are moved to.
      if (started.current) puppet.to(tl, pose, { duration: 0.35, ease: 'power2.out' }, 0);
      else puppet.set(pose);
      act.play?.(tl, puppet, name => svg.current?.querySelector<SVGElement>(`[data-x="${name}"]`) ?? null);
      timeline.current = tl;
    }
    started.current = true;
    puppet.render(0);
    // `whole` is a constant of each kind of puppet.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [act, still]);
}

type FigureProps<A> = {
  act: A;
  // A figure on a card that must not move shows the act's pose.
  still?: boolean;
  // Whose voice moves the mouth: the puppet's own, unless `false` (several figures of the
  // same character on a screen: only one should speak).
  speaks?: boolean;
  className?: string;
  // Drawn in the puppet's box, over it: the marks of an act. See `extra` above.
  children?: ReactNode;
};

// Milo, in his 320 × 350 box: a drop-in for `Milo` in Art.tsx. He is not cut off at the
// edge of his box, so that he can jump or wave beyond it.
export function MiloFigure({
  act,
  outfit = 'apron',
  still = false,
  speaks = true,
  className,
  children,
  heldL,
  heldR,
  ...box
}: FigureProps<MiloAct> & {
  outfit?: MiloOutfit;
  // What each paw holds, drawn about the middle of the paw; an act shows it with
  // `heldL: 1` or `heldR: 1` in its pose and turns it with `holdL`, `holdR`.
  heldL?: ReactNode;
  heldR?: ReactNode;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
}) {
  const svg = useRef<SVGSVGElement>(null);
  usePuppet(svg, root => new MiloRig(root), miloWhole, act, {
    still,
    voice: speaks ? 'milo' : undefined,
    breath: 1.9,
  });
  return (
    <svg ref={svg} className={className} viewBox="0 0 320 350" overflow="visible" aria-hidden="true" {...box}>
      <MiloPuppet outfit={outfit} heldL={heldL} heldR={heldR} />
      {children}
    </svg>
  );
}

// The mouse, facing left in her 140 × 150 box: a drop-in for `Mouse` in MouseStory.tsx,
// which is drawn inside an svg with this viewBox.
export function MouseFigure({
  act,
  still = false,
  speaks = true,
  className,
  children,
  held,
  viewBox = '0 0 140 150',
  ...box
}: FigureProps<MouseAct> & {
  // What her near hand holds, drawn about the hand; an act shows it with `held: 1`.
  held?: ReactNode;
  viewBox?: string;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
}) {
  const svg = useRef<SVGSVGElement>(null);
  usePuppet(svg, root => new MouseRig(root), mouseWhole, act, {
    still,
    voice: speaks ? 'mouse' : undefined,
    breath: 1.3,
  });
  return (
    <svg ref={svg} className={className} viewBox={viewBox} overflow="visible" aria-hidden="true" {...box}>
      <MousePuppet held={held} />
      {children}
    </svg>
  );
}
