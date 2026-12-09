import gsap from 'gsap';
import type { ReactNode } from 'react';

// The mouse as a puppet: the same mouse as `Mouse` in MouseStory.tsx, facing left in her
// 140 × 150 box, cut into parts that move on their own. See MiloRig.tsx for how a rig
// works: `s` holds the numbers of her pose and `render` writes them to the drawing.

const coat = '#b7b1c6';
const pink = '#e9a9a9';
const ink = '#47362f';

export const MOUSE_EYES = { open: 0, happy: 1, shut: 2 } as const;
// `open`: her mouth wide open (how wide: `mouthOpen`); `shut`: pressed shut; `tongue`: her
// tongue out (how far: `tongue`).
export const MOUSE_MOUTH = { smile: 0, open: 1, shut: 2, tongue: 3 } as const;

const shoulderNear = { x: 54, y: 96 };
const shoulderFar = { x: 93, y: 98 };
const ground = { x: 76, y: 147 };
// How far a foot goes with each step, in her own units.
export const mouseStride = 18;

export const mouseRest = {
  // Where she stands, from her place: she walks in from the right.
  x: 0,
  y: 0,
  // Leaning about her feet; she faces left, so a lean forward is negative.
  rot: 0,
  sx: 1,
  sy: 1,
  breath: 0,
  headRot: 0,
  headY: 0,
  eyes: MOUSE_EYES.open as number,
  eyeOpen: 1,
  mouth: MOUSE_MOUTH.smile as number,
  mouthOpen: 1,
  tongue: 1,
  tongueRot: 0,
  talk: 0,
  // Each arm goes from its shoulder to its hand (x, y), bowed by `B`.
  armNX: 48,
  armNY: 116,
  armNB: -3,
  armFX: 98,
  armFY: 118,
  armFB: 3,
  tail: 0,
  // Steps taken so far, and how much of a walk her feet and body show (0 to 1).
  step: 0,
  walk: 0,
  // 0 to 1: her head dips as she speaks. The figures set it from her voice.
  nod: 0,
  // What her near hand holds (`held` of MousePuppet): how much of it shows, and its turn.
  held: 0,
  hold: 0,
  // How big what she holds is drawn (1: as given).
  size: 1,
  // Her whole self, feet and tail too, squeezed about her middle: 1 faces left, −1 right.
  // Going from one to the other through 0 turns her round on the spot.
  turn: 1,
};
export type MouseState = typeof mouseRest;
export type MousePose = Partial<MouseState>;
// A whole pose: everything but what never stops (her breathing) and what her voice moves.
export const mouseWhole: MousePose = (() => {
  const whole: MousePose = { ...mouseRest };
  delete whole.breath;
  delete whole.talk;
  delete whole.nod;
  return whole;
})();

// `held` is drawn about her near hand: (0, 0) is the hand.
export function MousePuppet({ held }: { held?: ReactNode }) {
  return (
    <g data-p="mouse">
      <path
        data-p="tail"
        d="M102 130q34 6 30-24-3-15-15-9"
        fill="none"
        stroke={pink}
        strokeWidth="5"
        strokeLinecap="round"
      />
      <ellipse data-p="footA" cx="62" cy="142" rx="12" ry="5.5" fill={pink} />
      <ellipse data-p="footB" cx="91" cy="142" rx="12" ry="5.5" fill={pink} />
      <g data-p="body">
        <ellipse cx="76" cy="105" rx="33" ry="37" fill={coat} />
        <ellipse cx="70" cy="111" rx="20" ry="25" fill="#efeaf3" />
        <path d="M53 82h31l-15 22Z" fill="#f8d767" stroke="#e8bb43" strokeWidth="2" strokeLinejoin="round" />
        <g data-p="head">
          <circle cx="43" cy="24" r="18" fill={coat} />
          <circle cx="43" cy="24" r="10.5" fill="#f2c1c1" />
          <circle cx="91" cy="22" r="20" fill={coat} />
          <circle cx="91" cy="22" r="12" fill="#f2c1c1" />
          <path d="M45 37Q20 50 12 64q18 15 40 12Z" fill={coat} />
          <circle cx="67" cy="54" r="30" fill={coat} />
          <ellipse cx="61" cy="67" rx="8" ry="5" fill={pink} opacity=".65" />
          <circle cx="14" cy="63" r="5.5" fill="#e58a8a" />
          <path
            d="M27 66l-13 9m15-5-8 13"
            fill="none"
            stroke="#8d86a0"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <path
            data-p="mouth"
            d="M31 73q7 5 14 0"
            fill="none"
            stroke={ink}
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <ellipse data-p="mouthTalk" cx="38" cy="75" rx="5" ry="3.4" fill={ink} />
          <ellipse data-p="mouthOpen" cx="37" cy="77" rx="7" ry="6" fill={ink} />
          <path
            data-p="mouthShut"
            d="M28 73.5h18"
            fill="none"
            stroke={ink}
            strokeWidth="3.6"
            strokeLinecap="round"
          />
          <g data-p="mouthTongue">
            <path d="M30 73q8 5 16 0-2 5-8 5t-8-5Z" fill={ink} />
            <g data-p="tongue">
              <path d="M31 75q7 2.5 14 0 2 18-7 19t-7-19Z" fill="#e0757a" />
              <path d="M38 78v9" stroke="#b9525a" strokeWidth="1.6" strokeLinecap="round" />
            </g>
          </g>
          <g data-p="eyeOpen">
            <ellipse cx="50" cy="50" rx="4.5" ry="5.5" fill={ink} />
            <circle cx="48.5" cy="48" r="1.5" fill="#fff9ed" />
          </g>
          <path
            data-p="eyeHappy"
            d="M44 52q6-7 12 0"
            fill="none"
            stroke={ink}
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path
            data-p="eyeShut"
            d="M44 49l12 3"
            fill="none"
            stroke={ink}
            strokeWidth="3"
            strokeLinecap="round"
          />
        </g>
        <g fill="none" stroke="#a49db7" strokeWidth="9" strokeLinecap="round">
          <path data-p="armF" />
          <path data-p="armN" />
        </g>
        {/* What she holds sits on her near hand. */}
        <g data-p="handN">
          <g data-p="held">{held}</g>
          <g data-anchor="paw" transform="translate(-1 -5)" />
        </g>
      </g>
    </g>
  );
}

const round = (value: number) => Math.round(value * 100) / 100;
function about(x: number, y: number, rot: number, sx = 1, sy = 1) {
  const scale = sx === 1 && sy === 1 ? '' : ` scale(${round(sx)} ${round(sy)})`;
  return `translate(${round(x)} ${round(y)}) rotate(${round(rot)})${scale} translate(${round(-x)} ${round(-y)})`;
}
const shift = (x: number, y: number) => `translate(${round(x)} ${round(y)})`;

export class MouseRig {
  s: MouseState = { ...mouseRest };
  private parts = new Map<string, SVGElement>();
  private anchors = new Map<string, SVGGraphicsElement>();

  constructor(root: SVGElement) {
    root.querySelectorAll<SVGElement>('[data-p]').forEach(el => this.parts.set(el.dataset.p!, el));
    root
      .querySelectorAll<SVGGraphicsElement>('[data-anchor]')
      .forEach(el => this.anchors.set(el.dataset.anchor!, el));
    this.render();
  }
  anchor(name: 'paw') {
    return this.anchors.get(name)!;
  }
  set(pose: MousePose) {
    gsap.killTweensOf(this.s, Object.keys(pose).join(','));
    Object.assign(this.s, pose);
  }
  to(timeline: gsap.core.Timeline, pose: MousePose, vars: gsap.TweenVars = {}, at?: gsap.Position) {
    const { eyes, mouth, ...moving } = pose;
    const kinds: MousePose = {};
    if (eyes !== undefined) kinds.eyes = eyes;
    if (mouth !== undefined) kinds.mouth = mouth;
    if (Object.keys(kinds).length) timeline.set(this.s, kinds, at);
    if (Object.keys(moving).length)
      timeline.to(
        this.s,
        { duration: 0.35, ease: 'power2.inOut', overwrite: 'auto', ...moving, ...vars },
        at,
      );
    return timeline;
  }
  talk(seconds: number) {
    const timeline = gsap.timeline();
    const syllable = 0.15;
    const count = Math.max(1, Math.round(seconds / syllable));
    for (let i = 0; i < count; i++) {
      const open = 0.55 + 0.45 * Math.abs(Math.sin(i * 1.9 + 0.5));
      timeline
        .to(this.s, { talk: open, duration: syllable * 0.45, ease: 'sine.out' })
        .to(this.s, { talk: 0.1, duration: syllable * 0.55, ease: 'sine.in' });
    }
    timeline.to(this.s, { talk: 0, duration: 0.08 });
    return timeline;
  }
  blink() {
    if (this.s.eyes !== MOUSE_EYES.open || this.s.eyeOpen < 0.9) return;
    gsap
      .timeline()
      .to(this.s, { eyeOpen: 0.1, duration: 0.07, ease: 'power1.in' })
      .to(this.s, { eyeOpen: 1, duration: 0.11, ease: 'power1.out' });
  }
  // She walks `steps` steps to the left and stops: her feet stay where they are put down,
  // because she moves forward by one stride for each step.
  walkIn(timeline: gsap.core.Timeline, steps: number, seconds: number, at: gsap.Position = 0) {
    timeline.set(this.s, { x: steps * mouseStride, step: 0, walk: 1 }, at);
    timeline.to(this.s, { x: 0, step: steps, duration: seconds, ease: 'none', overwrite: 'auto' }, at);
    timeline.to(this.s, { walk: 0, duration: 0.22, ease: 'power2.out' }, '>');
    // She settles: a lean into the stop, and back.
    timeline.to(this.s, { rot: -5, duration: 0.14, ease: 'power2.out' }, '<');
    timeline.to(this.s, { rot: 0, duration: 0.5, ease: 'elastic.out(1.1, 0.45)' }, '>');
    return timeline;
  }

  private part(name: string) {
    return this.parts.get(name)!;
  }
  private arm(name: string, shoulder: { x: number; y: number }, x: number, y: number, bow: number) {
    const dx = x - shoulder.x;
    const dy = y - shoulder.y;
    const length = Math.hypot(dx, dy) || 1;
    const cx = (shoulder.x + x) / 2 + (-dy / length) * bow;
    const cy = (shoulder.y + y) / 2 + (dx / length) * bow;
    this.part(name).setAttribute(
      'd',
      `M${shoulder.x} ${shoulder.y}Q${round(cx)} ${round(cy)} ${round(x)} ${round(y)}`,
    );
  }
  // A foot during the walk: half the time on the ground, going back under her as she
  // moves on, half the time lifted and carried forward.
  private foot(name: string, restX: number, phase: number) {
    const s = this.s;
    const cycle = (((s.step + phase) % 2) + 2) % 2;
    const planted = cycle < 1;
    const along = planted ? cycle : cycle - 1;
    const x = planted ? -0.5 + along : 0.5 - along;
    const lift = planted ? 0 : Math.sin(Math.PI * along);
    this.part(name).setAttribute(
      'transform',
      `${shift(x * mouseStride * s.walk, -lift * 5 * s.walk)} ${about(restX, 142, -lift * 14 * s.walk)}`,
    );
  }
  // `time` sways her tail while she stands.
  render(time = 0) {
    const s = this.s;
    const bounce = Math.abs(Math.sin(Math.PI * s.step)) * s.walk;
    const swing = Math.sin(Math.PI * s.step) * s.walk;
    this.part('mouse').setAttribute(
      'transform',
      s.turn === 1 ? shift(s.x, s.y) : `${shift(s.x, s.y)} ${about(ground.x, ground.y, 0, s.turn, 1)}`,
    );
    this.part('body').setAttribute(
      'transform',
      `${shift(0, -bounce * 2.5)} ${about(ground.x, ground.y, s.rot - 4 * s.walk, s.sx, s.sy * (1 + s.breath * 0.02))}`,
    );
    this.part('head').setAttribute(
      'transform',
      `${shift(0, s.headY - bounce * 1.2 + s.nod * 1.5)} ${about(70, 82, s.headRot)}`,
    );
    this.part('tail').setAttribute(
      'transform',
      about(102, 130, s.tail + swing * 9 + Math.sin(time * 1.4) * 4),
    );
    this.foot('footA', 62, 0);
    this.foot('footB', 91, 1);
    const open = s.eyes === MOUSE_EYES.open;
    this.part('eyeOpen').setAttribute('display', open ? 'inline' : 'none');
    this.part('eyeHappy').setAttribute('display', s.eyes === MOUSE_EYES.happy ? 'inline' : 'none');
    this.part('eyeShut').setAttribute('display', s.eyes === MOUSE_EYES.shut ? 'inline' : 'none');
    if (open) this.part('eyeOpen').setAttribute('transform', about(50, 50, 0, 1, Math.max(0.08, s.eyeOpen)));
    const speaking = s.talk > 0.03 && s.mouth === MOUSE_MOUTH.smile;
    const shown = (name: string, on: boolean) =>
      this.part(name).setAttribute('display', on ? 'inline' : 'none');
    shown('mouth', s.mouth === MOUSE_MOUTH.smile && !speaking);
    shown('mouthTalk', speaking);
    shown('mouthOpen', s.mouth === MOUSE_MOUTH.open);
    shown('mouthShut', s.mouth === MOUSE_MOUTH.shut);
    shown('mouthTongue', s.mouth === MOUSE_MOUTH.tongue);
    if (speaking) this.part('mouthTalk').setAttribute('transform', about(38, 75, 0, 1, 0.3 + s.talk));
    if (s.mouth === MOUSE_MOUTH.open)
      this.part('mouthOpen').setAttribute(
        'transform',
        about(37, 73, 0, 0.6 + 0.4 * s.mouthOpen, Math.max(0.1, s.mouthOpen + s.talk * 0.25)),
      );
    if (s.mouth === MOUSE_MOUTH.tongue)
      this.part('tongue').setAttribute(
        'transform',
        about(38, 75, s.tongueRot, 1, Math.max(0.05, s.tongue + s.talk * 0.12)),
      );
    // Walking, her arms swing against her feet.
    const nearX = s.armNX - swing * 7;
    const farX = s.armFX + swing * 7;
    this.arm('armN', shoulderNear, nearX, s.armNY, s.armNB);
    this.arm('armF', shoulderFar, farX, s.armFY, s.armFB);
    this.part('handN').setAttribute('transform', shift(nearX, s.armNY));
    const held = this.part('held');
    held.setAttribute('display', s.held > 0.001 ? 'inline' : 'none');
    held.setAttribute('opacity', String(round(Math.min(1, s.held))));
    held.setAttribute('transform', `rotate(${round(s.hold)}) scale(${round(s.size)})`);
  }
}
