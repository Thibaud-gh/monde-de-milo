import gsap from 'gsap';
import { MiloRig, miloRest, miloWhole, type MiloPose, type MiloState } from './MiloRig';

// What the café's two stories share: a stage that owns Milo's puppet and plays a story's
// pages on it, as LadybirdStory does (see its `Stage`). Every line of every page adds
// its moves to a timeline; each move starts from wherever the puppet is; the last line of
// a page ends in the pose the next page starts from; another page, or the same page told
// again (another `run`), starts the page afresh from its first pose. With reduced motion a
// line shows the moment labelled `still`, or where its moves end.
//
// Things Milo holds (an apple, a glass, the cloth he lifts) are drawn by the story, not
// inside the puppet, so that they can lie on a table, sit in a basket, or be in a paw. Where
// a paw or his head is, this frame, is worked out from his numbers (`miloPoint`, `pawPoint`,
// `headPoint`) and not read back from the drawing, so that it is right even when a
// timeline is jumped to its end.

export type Point = { x: number; y: number };
export type Line = (tl: gsap.core.Timeline, lead: number) => void;
// The spoken parts of a clip, in seconds from its start, measured on the recording.
export type Speech = readonly (readonly [number, number])[];

const ground = { x: 160, y: 344 };
const rad = Math.PI / 180;
function turn(p: Point, about: Point, degrees: number, sx = 1, sy = 1): Point {
  const dx = (p.x - about.x) * sx;
  const dy = (p.y - about.y) * sy;
  const c = Math.cos(degrees * rad);
  const s = Math.sin(degrees * rad);
  return { x: about.x + dx * c - dy * s, y: about.y + dx * s + dy * c };
}
type Body = Pick<MiloState, 'x' | 'y' | 'rot' | 'sx' | 'sy' | 'tip' | 'tipX'>;
// Where a point of Milo's own box is in the picture, for the pose `s`, his box being put
// at `at` and drawn `scale` times its size. The same transforms as MiloRig.render.
export function miloPoint(s: Body, local: Point, at: Point, scale: number): Point {
  const leaned = turn(local, ground, s.rot, s.sx, s.sy);
  const tipped = turn(leaned, { x: s.tipX, y: ground.y }, s.tip);
  return { x: at.x + scale * (tipped.x + s.x), y: at.y + scale * (tipped.y + s.y) };
}
// The other way: which point of his box is at `world` in the picture.
export function miloLocal(s: Body, world: Point, at: Point, scale: number): Point {
  const shifted = { x: (world.x - at.x) / scale - s.x, y: (world.y - at.y) / scale - s.y };
  const untipped = turn(shifted, { x: s.tipX, y: ground.y }, -s.tip);
  const back = turn(untipped, ground, -s.rot);
  return {
    x: ground.x + (back.x - ground.x) / s.sx,
    y: ground.y + (back.y - ground.y) / s.sy,
  };
}
// A point of his head (in his box, as drawn when the head is still) where the head is now.
export function headLocal(s: MiloState, p: Point): Point {
  const turned = turn(p, { x: 160, y: 200 }, s.headRot);
  return { x: turned.x + s.headX, y: turned.y + s.headY - s.breath * 2.6 + s.nod * 3 };
}

export abstract class PuppetStage<Scene extends string, Props extends Record<string, number>> {
  protected svg: SVGSVGElement;
  protected milo: MiloRig;
  protected p: Props;
  private rest: Props;
  private parts = new Map<string, SVGElement>();
  private scene?: Scene;
  private line = -1;
  private run = 0;
  private timeline?: gsap.core.Timeline;
  private idle: (gsap.core.Tween | gsap.core.Timeline)[] = [];
  protected still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Where his box is put in the picture, and how big it is drawn.
  protected abstract at: Point;
  protected abstract scale: number;
  protected abstract scenes: readonly Scene[];
  protected abstract starts: Record<Scene, { milo: MiloPose; props?: Partial<Props> }>;
  protected abstract moves: Record<Scene, Line[]>;
  // The silence before a line's voice, in seconds.
  protected abstract leadOf(scene: Scene, line: number): number;
  // How many lines a page has.
  protected abstract linesOf(scene: Scene): number;
  // Once a frame, after the puppet has taken its pose: put everything else where it goes.
  protected abstract draw(time: number): void;

  constructor(svg: SVGSVGElement, rest: Props) {
    this.svg = svg;
    this.rest = rest;
    this.p = { ...rest };
    svg.querySelectorAll<SVGElement>('[data-s]').forEach(el => this.parts.set(el.dataset.s!, el));
    this.milo = new MiloRig(this.part('milo'));
    if (!this.still) {
      this.idle.push(
        gsap.to(this.milo.s, { breath: 1, duration: 1.9, ease: 'sine.inOut', yoyo: true, repeat: -1 }),
      );
      const again = (): gsap.core.Tween =>
        gsap.delayedCall(2.4 + Math.random() * 2.6, () => {
          this.milo.blink();
          this.idle.push(again());
        });
      this.idle.push(again());
    }
    gsap.ticker.add(this.tick);
  }
  destroy() {
    gsap.ticker.remove(this.tick);
    this.timeline?.kill();
    this.idle.forEach(each => each.kill());
    gsap.killTweensOf([this.milo.s, this.p]);
  }

  show(scene: Scene, line: number, run: number) {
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
    if (this.still) this.timeline.pause().seek(this.timeline.labels.still ?? this.timeline.duration(), false);
    this.tick();
  }
  private enter(scene: Scene) {
    this.timeline?.kill();
    this.timeline = undefined;
    this.milo.set({ ...miloWhole, talk: 0, ...this.starts[scene].milo });
    gsap.killTweensOf(this.p);
    Object.assign(this.p, this.rest, this.starts[scene].props);
  }
  private play(scene: Scene, line: number) {
    const timeline = gsap.timeline();
    this.moves[scene][line]?.(timeline, this.leadOf(scene, line));
    // Without animation, a line shows where its own moves end, not the next page.
    if (timeline.labels.still === undefined) timeline.addLabel('still', timeline.duration());
    const next = this.scenes[this.scenes.indexOf(scene) + 1];
    if (next && line === this.linesOf(scene) - 1) {
      const start = this.starts[next];
      const end = timeline.duration();
      this.milo.to(timeline, { ...miloWhole, ...start.milo }, { duration: 0.25 }, end);
      timeline.to(this.p, { ...this.rest, ...start.props, duration: 0.25 }, end);
    }
    return timeline;
  }

  // Shorthands: a move of Milo's; a move of the things on the picture.
  protected M(tl: gsap.core.Timeline, pose: MiloPose, vars: gsap.TweenVars, at: number) {
    this.milo.to(tl, pose, vars, at);
  }
  protected P(tl: gsap.core.Timeline, props: Partial<Props>, vars: gsap.TweenVars, at: number) {
    tl.to(this.p, { ...props, ...vars }, at);
  }
  // His mouth moves while he speaks, and only then: once for each spoken part of the clip.
  protected say(tl: gsap.core.Timeline, lead: number, speech: Speech) {
    for (const [from, to] of speech) tl.add(this.milo.talk(to - from), lead + from);
  }
  // Eyes first, then the head, then the body.
  protected look(tl: gsap.core.Timeline, eyes: MiloPose, head: MiloPose, body: MiloPose, at: number) {
    this.M(tl, eyes, { duration: 0.16, ease: 'power2.out' }, at);
    if (Object.keys(head).length) this.M(tl, head, { duration: 0.4, ease: 'power2.inOut' }, at + 0.08);
    if (Object.keys(body).length) this.M(tl, body, { duration: 0.5, ease: 'power2.inOut' }, at + 0.16);
  }
  // A shake of the head, no.
  protected no(tl: gsap.core.Timeline, at: number, size = 8) {
    this.M(tl, { headX: -size }, { duration: 0.1, ease: 'sine.inOut' }, at);
    this.M(tl, { headX: size }, { duration: 0.15, ease: 'sine.inOut' }, at + 0.1);
    this.M(tl, { headX: -size * 0.75 }, { duration: 0.13, ease: 'sine.inOut' }, at + 0.25);
    this.M(tl, { headX: 0 }, { duration: 0.13, ease: 'sine.inOut' }, at + 0.38);
  }
  // A small hop of joy: he sinks, leaves the ground, squashes as he lands and settles.
  protected hop(tl: gsap.core.Timeline, at: number, height = 9) {
    this.M(tl, { y: 3, sy: 0.96, sx: 1.03 }, { duration: 0.1, ease: 'power2.out' }, at);
    this.M(tl, { y: -height, sy: 1.05, sx: 0.97 }, { duration: 0.17, ease: 'power2.out' }, at + 0.1);
    this.M(tl, { y: 0, sy: 0.95, sx: 1.04 }, { duration: 0.14, ease: 'power2.in' }, at + 0.27);
    this.M(tl, { sy: 1, sx: 1 }, { duration: 0.5, ease: 'elastic.out(1.1, 0.4)' }, at + 0.41);
    return at + 0.6;
  }
  // He walks to `x` (his box's place, in its own units) in `steps` steps. He is behind the
  // table, so it is his body that shows the steps: it rises and sinks at each one and
  // rolls onto the foot that is down, his paws swing, and his head steadies against the
  // roll. He sinks a little before he sets off, and settles when he arrives.
  protected walk(tl: gsap.core.Timeline, x: number, at: number, steps: number, step = 0.34) {
    const s = this.milo.s;
    this.M(tl, { y: 3, sy: 0.97, sx: 1.02 }, { duration: 0.12, ease: 'power2.out' }, at);
    const off = at + 0.12;
    tl.to(s, { x, duration: steps * step, ease: 'power1.inOut' }, off);
    for (let i = 0; i < steps; i++) {
      const t = off + i * step;
      const side = i % 2 ? 1 : -1;
      tl.to(s, { y: -6, sy: 1.015, sx: 0.99, duration: step / 2, ease: 'sine.out' }, t);
      tl.to(
        s,
        { y: i === steps - 1 ? 2 : 0, sy: 1, sx: 1, duration: step / 2, ease: 'sine.in' },
        t + step / 2,
      );
      tl.to(
        s,
        {
          rot: side * 2.6,
          headRot: -side * 1.6,
          armLY: miloRest.armLY - side * 7,
          armRY: miloRest.armRY + side * 7,
          footLY: side < 0 ? 10 : 0,
          footRY: side > 0 ? 10 : 0,
          duration: step,
          ease: 'sine.inOut',
        },
        t,
      );
    }
    const end = off + steps * step;
    this.M(
      tl,
      { rot: 0, headRot: 0, armLY: miloRest.armLY, armRY: miloRest.armRY, footLY: 0, footRY: 0 },
      { duration: 0.3, ease: 'power2.out' },
      end,
    );
    this.M(tl, { y: 0, sy: 0.97, sx: 1.03 }, { duration: 0.1, ease: 'power2.out' }, end);
    this.M(tl, { sy: 1, sx: 1 }, { duration: 0.45, ease: 'elastic.out(1.1, 0.45)' }, end + 0.1);
    return end;
  }

  protected part(name: string) {
    return this.parts.get(name)!;
  }
  // Where a point of his box is in the picture now.
  protected world(local: Point) {
    return miloPoint(this.milo.s, local, this.at, this.scale);
  }
  // Where a paw (of the pose `s`, by default his pose now) is in the picture.
  protected paw(side: 'L' | 'R', s: MiloState = this.milo.s) {
    return miloPoint(s, { x: s[`arm${side}X`], y: s[`arm${side}Y`] }, this.at, this.scale);
  }
  // Which paw pose puts the paw at `world` when his body is posed as `body`.
  protected reach(side: 'L' | 'R', world: Point, body: Partial<Body> = {}): MiloPose {
    const local = miloLocal({ ...miloRest, ...body }, world, this.at, this.scale);
    return { [`arm${side}X`]: Math.round(local.x), [`arm${side}Y`]: Math.round(local.y) };
  }
  protected tick = () => {
    if (!this.svg.isConnected) return;
    this.render();
    this.draw(this.still ? 0 : gsap.ticker.time);
  };
  // The puppet takes its pose. A story can change a number for this frame only (a paw that
  // holds on to a cloth) by overriding it.
  protected render() {
    this.milo.render();
  }
}

// Sets a transform on an element: a place, a turn and a size.
export function place(el: SVGElement, x: number, y: number, rot = 0, scale = 1) {
  el.setAttribute(
    'transform',
    `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot.toFixed(2)}) scale(${scale.toFixed(3)})`,
  );
}
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
