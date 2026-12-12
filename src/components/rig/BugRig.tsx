import gsap from 'gsap';

// The ladybird as a puppet, facing left and sitting on the point (0, 0). It is always
// either sitting on an anchor (a mark on Milo, on the mouse's hand, on the flower), and
// then follows it wherever it goes, or flying to one: the flight ends on the anchor
// where it is at that moment, so that it lands on a hand even while the hand is rising.

const ink = '#47362F';
const size = 1.4;

export function BugPuppet() {
  return (
    <g data-p="bug">
      <g data-p="bugBody">
        <path
          data-p="bugLegs"
          d="M-9-2l-4 4m9-3v5m8-5 4 4"
          stroke={ink}
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        <path
          d="M-13-13q-4-6-8-5m6 9q-6-3-9 0"
          fill="none"
          stroke={ink}
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <circle cx="-11" cy="-8" r="6" fill={ink} />
        <circle cx="-13.5" cy="-9.5" r="1.3" fill="#fff9ed" />
        <path d="M-10-3a12 11 0 0 1 24 0Z" fill={ink} />
        <ellipse
          data-p="bugWing"
          cx="6"
          cy="-9"
          rx="15"
          ry="5.5"
          fill="#fffdf6"
          stroke="#9db2c1"
          strokeWidth="1"
        />
        <g data-p="bugShell">
          <path d="M-11-2a13 12 0 0 1 26 0Z" fill="#D94B43" />
          <path d="M2-14v12" stroke={ink} strokeWidth="1.4" />
          <g fill={ink}>
            <circle cx="-4" cy="-8" r="2.1" />
            <circle cx="7" cy="-9" r="2.1" />
            <circle cx="-2" cy="-4" r="1.5" />
            <circle cx="10" cy="-4" r="1.6" />
          </g>
        </g>
      </g>
    </g>
  );
}

export type Place = { x: number; y: number; rot: number };
export type Flight = {
  seconds?: number;
  // How high above the straight line the flight rises, and how much it weaves.
  hop?: number;
  weave?: number;
  // Whole turns in the air, for a ladybird sent flying.
  spin?: number;
};

const round = (value: number) => Math.round(value * 100) / 100;

export class BugRig {
  s = {
    // 0 at take-off, 1 on landing.
    along: 1,
    // 0 to 1: its shell lifted and its wings out.
    open: 0,
    // Squashed on landing.
    sy: 1,
  };
  private root: SVGElement;
  private parts = new Map<string, SVGElement>();
  private anchor: SVGGraphicsElement;
  private flying = false;
  private from = { x: 0, y: 0 };
  private flight: Required<Flight> = { seconds: 0.8, hop: 40, weave: 0, spin: 0 };
  private facing = 1;
  private at: Place = { x: 0, y: 0, rot: 0 };

  constructor(root: SVGElement, anchor: SVGGraphicsElement) {
    this.root = root.matches('[data-p="bug"]') ? root : root.querySelector<SVGElement>('[data-p="bug"]')!;
    this.root.querySelectorAll<SVGElement>('[data-p]').forEach(el => this.parts.set(el.dataset.p!, el));
    this.anchor = anchor;
  }
  // Put it down on an anchor, at once; `facing` -1 turns it to the right, as it is after a
  // flight from left to right.
  sit(anchor: SVGGraphicsElement, facing?: 1 | -1) {
    gsap.killTweensOf(this.s);
    this.anchor = anchor;
    if (facing) this.facing = facing;
    this.flying = false;
    Object.assign(this.s, { along: 1, open: 0, sy: 1 });
  }
  get sitsOn() {
    return this.anchor;
  }
  // Adds a flight to `anchor` to a timeline.
  fly(timeline: gsap.core.Timeline, anchor: SVGGraphicsElement, at: number, flight: Flight = {}) {
    const all = { seconds: 0.8, hop: 40, weave: 0, spin: 0, ...flight };
    timeline.call(
      () => {
        this.from = { x: this.at.x, y: this.at.y };
        this.anchor = anchor;
        this.flight = all;
        this.flying = true;
      },
      [],
      at,
    );
    timeline.fromTo(
      this.s,
      { along: 0 },
      { along: 1, duration: all.seconds, ease: 'sine.inOut', immediateRender: false },
      at,
    );
    timeline.to(this.s, { open: 1, duration: 0.12, ease: 'power1.out' }, at);
    timeline.to(this.s, { open: 0, duration: 0.16, ease: 'power1.in' }, at + all.seconds - 0.06);
    timeline.call(() => void (this.flying = false), [], at + all.seconds);
    timeline.to(this.s, { sy: 0.7, duration: 0.06, ease: 'power1.out' }, at + all.seconds);
    timeline.to(this.s, { sy: 1, duration: 0.4, ease: 'elastic.out(1.2, 0.4)' }, at + all.seconds + 0.06);
    return timeline;
  }
  // It lifts its shell and beats its wings where it sits.
  flutter(timeline: gsap.core.Timeline, at: number, seconds = 0.35) {
    timeline.to(this.s, { open: 0.75, duration: 0.1, ease: 'power1.out' }, at);
    timeline.to(this.s, { open: 0, duration: 0.14, ease: 'power1.in' }, at + seconds);
    return timeline;
  }
  // `place` says where an anchor is now; `time` beats the wings.
  render(place: (anchor: SVGGraphicsElement) => Place, time: number) {
    const s = this.s;
    const target = place(this.anchor);
    let { x, y, rot } = target;
    if (this.flying) {
      const { hop, weave, spin } = this.flight;
      const dx = target.x - this.from.x;
      if (Math.abs(dx) > 4) this.facing = dx > 0 ? -1 : 1;
      x = this.from.x + dx * s.along;
      y =
        this.from.y +
        (target.y - this.from.y) * s.along -
        hop * Math.sin(Math.PI * s.along) +
        weave * Math.sin(s.along * Math.PI * 5) * (1 - s.along);
      // Its nose up as it climbs and down as it comes in.
      rot = target.rot * s.along + this.facing * 16 * Math.cos(Math.PI * s.along) + spin * 360 * s.along;
    }
    this.at = { x, y, rot };
    this.root.setAttribute(
      'transform',
      `translate(${round(x)} ${round(y)}) rotate(${round(rot)}) scale(${round(size * this.facing)} ${size})`,
    );
    this.parts.get('bugBody')!.setAttribute('transform', `scale(${round(2 - s.sy)} ${round(s.sy)})`);
    this.parts.get('bugShell')!.setAttribute('transform', `rotate(${round(-42 * s.open)} -10 -3)`);
    const wing = this.parts.get('bugWing')!;
    wing.setAttribute('opacity', String(round(Math.min(1, s.open * 1.6) * 0.85)));
    wing.setAttribute('transform', `rotate(${round(-18 + 22 * Math.sin(time * 75))} -8 -6)`);
    this.parts.get('bugLegs')!.setAttribute('opacity', String(round(1 - s.open)));
  }
}
