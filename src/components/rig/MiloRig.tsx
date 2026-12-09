import gsap from 'gsap';
import type { ReactNode } from 'react';
import { MiloNapkin } from '../Art';

// Milo as a puppet: the same bear as `Milo` in Art.tsx, cut into parts that each move on
// their own. He wears his waiter's apron, a customer's napkin, or nothing, and then shows
// the paler tummy and the toes of the body chapter.
// The drawing is in Milo's own 320 × 350 box. `MiloPuppet` is the drawing; `MiloRig`
// holds the numbers that pose it (`s`) and writes them to the drawing once per frame.
// Animations tween the numbers, so that any pose flows into the next one.

const fur = '#C18B58';
const dark = '#B47D4F';
const pale = '#E8C7A0';
const ink = '#47362F';

export const EYES = { open: 0, closed: 1, happy: 2, squeeze: 3 } as const;
// `shut`: the lips pressed together; `tongue`: the tongue out (how far: `tongue`).
export const MOUTH = { smile: 0, oh: 1, laugh: 2, sad: 3, shut: 4, tongue: 5 } as const;

const shoulderL = { x: 97, y: 204 };
const shoulderR = { x: 223, y: 204 };
// His feet on the ground: the point he leans, squashes and bounces about.
const ground = { x: 160, y: 344 };

export const miloRest = {
  // The whole bear: moved, leaned about his feet, squashed and stretched.
  x: 0,
  y: 0,
  rot: 0,
  sx: 1,
  sy: 1,
  // Tipped over about a point on the ground (`tipX`), for a fall.
  tip: 0,
  tipX: 292,
  // 0 to 1, breathing in: his tummy rises and his head with it.
  breath: 0,
  headRot: 0,
  headX: 0,
  headY: 0,
  // Where he looks, −1 to 1 each way: his face slides that way on his head.
  lookX: 0,
  lookY: 0,
  // 0 to 1: his eyes cross, to look at his own nose.
  cross: 0,
  eyes: EYES.open as number,
  // 1 is an open eye, 0 a shut one, above 1 a wide one.
  eyeOpen: 1,
  mouth: MOUTH.smile as number,
  // How open an « oh ! » is, 0 to 1.
  mouthOpen: 1,
  // 0 to 1, his mouth moving as he speaks.
  talk: 0,
  // With MOUTH.tongue: how far out his tongue is, 0 to 1, and its wag, in degrees.
  tongue: 1,
  tongueRot: 0,
  brows: 0,
  earL: 0,
  earR: 0,
  // Each arm goes from its shoulder to its paw (x, y), bowed by `B`.
  armLX: 72,
  armLY: 254,
  armLB: 7,
  armRX: 248,
  armRY: 254,
  armRB: -7,
  // 0 to 1: the paw shows its pads.
  palmL: 0,
  palmR: 0,
  // From a half: the arm is drawn in front of his head instead of behind it, for a paw
  // that reaches up to his head, whose arm would otherwise be hidden.
  frontL: 0,
  frontR: 0,
  footL: 0,
  footR: 0,
  footLY: 0,
  footRY: 0,
  // 0 to 1: his head dips as he speaks. The figures set it from his voice.
  nod: 0,
  // What a paw holds (`heldL` and `heldR` of MiloPuppet): how much of it shows, 0 to 1,
  // how far it is turned, and how big it is drawn (1: as given).
  heldL: 0,
  heldR: 0,
  holdL: 0,
  holdR: 0,
  sizeL: 1,
  sizeR: 1,
};
export type MiloState = typeof miloRest;
export type MiloPose = Partial<MiloState>;
// A whole pose: everything but what never stops (his breathing) and what his voice moves.
export const miloWhole: MiloPose = (() => {
  const whole: MiloPose = { ...miloRest };
  delete whole.breath;
  delete whole.talk;
  delete whole.nod;
  return whole;
})();
export type MiloOutfit = 'apron' | 'napkin' | 'none';

// Where things sit on him, in his own box: `data-anchor` marks in the drawing.
type Spot = 'foot' | 'belly' | 'hand' | 'nose' | 'head';
export type MiloAnchor = Spot | `ring-${Spot}`;

function Eye({ x, side }: { x: number; side: 'L' | 'R' }) {
  return (
    <g data-p={`eye${side}`}>
      <ellipse data-p={`eyeOpen${side}`} cx={x} cy="106" rx="6" ry="8" fill={ink} />
      <g fill="none" stroke={ink} strokeWidth="6" strokeLinecap="round">
        <path data-p={`eyeClosed${side}`} d={`M${x - 10} 104q10 9 20 0`} />
        <path data-p={`eyeHappy${side}`} d={`M${x - 10} 108q10-12 20 0`} />
        <path
          data-p={`eyeSqueeze${side}`}
          d={side === 'L' ? `M${x - 9} 98l16 8-16 8` : `M${x + 9} 98l-16 8 16 8`}
          strokeLinejoin="round"
        />
      </g>
    </g>
  );
}
function Foot({ x, side, toes }: { x: number; side: 'L' | 'R'; toes: boolean }) {
  return (
    <g data-p={`foot${side}`}>
      <ellipse cx={x} cy="321" rx="43" ry="24" fill={dark} />
      {toes && (
        <g fill={pale}>
          <ellipse cx={x} cy="327" rx="19" ry="9" />
          <circle cx={x - 22} cy="312" r="6" />
          <circle cx={x} cy="307" r="6.5" />
          <circle cx={x + 22} cy="312" r="6" />
        </g>
      )}
      {side === 'L' && (
        <>
          <g data-anchor="foot" transform={`translate(${x - 4} 313)`} />
          <g data-anchor="ring-foot" transform={`translate(${x} 322)`} />
        </>
      )}
    </g>
  );
}
// His waiter's apron, as `MiloApron` in Art.tsx, but with its straps going straight up
// under his chin: the puppet's arms are in front of his body, and would hide straps that
// went out to his shoulders.
function Apron() {
  return (
    <>
      <path d="M122 229l2-39h13l-1 39h49l-1-39h13l2 39 13 9 14 73c-35 13-97 14-132 0l14-73Z" fill="#365878" />
      <path d="M136 266h50v30c-15 8-35 8-50 0Z" fill="#F8D767" />
      <path d="m142 272 11 9 11-9 11 9 6-9" fill="none" stroke="#E8BB43" strokeWidth="2" />
      <path
        d="M100 300q27 10 60 10t61-9m-83-28 1 21q21 7 44 0v-22"
        fill="none"
        stroke="#9DB6B9"
        strokeWidth="2.2"
        strokeDasharray="4 5"
        strokeLinecap="round"
      />
    </>
  );
}
// An arm is drawn behind his head and its paw in front of it, so that a shoulder never
// shows on his face when he looks down, and a paw held up beside his head stays whole.
// An arm that reaches up to his head is drawn in front of it (`frontL`, `frontR`).
// What he holds is drawn about the middle of his paw, behind it, so that the paw grips it.
function Paw({ side, held }: { side: 'L' | 'R'; held?: ReactNode }) {
  return (
    <g data-p={`paw${side}`}>
      <g data-p={`held${side}`}>{held}</g>
      <circle r="23" fill={fur} />
      {/* The pads, laid out along the arm: its toes are at the far end. */}
      <g data-p={`pads${side}`} fill={pale}>
        <ellipse cx="-4" cy="0" rx="11" ry="12" />
        <circle cx="14" cy="-14" r="5" />
        <circle cx="19" cy="0" r="5" />
        <circle cx="14" cy="14" r="5" />
      </g>
      {side === 'R' && (
        <>
          <g data-anchor="hand" transform="translate(0 -3)" />
          <g data-anchor="ring-hand" />
        </>
      )}
    </g>
  );
}

export function MiloPuppet({
  outfit = 'none',
  toes = outfit === 'none',
  heldL,
  heldR,
}: {
  outfit?: MiloOutfit;
  toes?: boolean;
  // Drawn in the paw's own coordinates: (0, 0) is the middle of the paw.
  heldL?: ReactNode;
  heldR?: ReactNode;
}) {
  return (
    <g data-p="milo">
      <Foot x={105} side="L" toes={toes} />
      <Foot x={218} side="R" toes={toes} />
      <g data-p="torso">
        <path d="M88 199c5-23 29-43 72-43s68 20 73 43l16 99c-36 32-140 32-177 0Z" fill={fur} />
        {outfit === 'none' && (
          <>
            <ellipse cx="160" cy="249" rx="45" ry="39" fill="#D9AE82" />
            <path d="M155 262q5 5 10 0" fill="none" stroke="#A87349" strokeWidth="3" strokeLinecap="round" />
          </>
        )}
        {outfit === 'apron' && <Apron />}
        {outfit === 'napkin' && <MiloNapkin />}
        <g data-anchor="belly" transform="translate(166 238)" />
        <g data-anchor="ring-belly" transform="translate(160 250)" />
      </g>
      {/* A darker edge, the colour of his feet, so that an arm can be seen in front of
          his body. */}
      <g fill="none" stroke={dark} strokeWidth="49" strokeLinecap="round">
        <path data-p="armEdgeL" />
        <path data-p="armEdgeR" />
      </g>
      <g fill="none" stroke={fur} strokeWidth="44" strokeLinecap="round">
        <path data-p="armL" />
        <path data-p="armR" />
      </g>
      <g data-p="head">
        <g data-p="earL">
          <circle cx="75" cy="60" r="35" fill={dark} />
          <circle cx="76" cy="61" r="20" fill="#DEB78B" />
        </g>
        <g data-p="earR">
          <circle cx="246" cy="60" r="35" fill={dark} />
          <circle cx="246" cy="61" r="20" fill="#DEB78B" />
        </g>
        <path d="M56 113c0-58 47-89 104-89s105 32 105 89c0 62-43 97-105 97S56 175 56 113" fill={fur} />
        <path data-p="tuft" d="m135 43 5-7m13 5 3-8" stroke="#A87349" strokeWidth="3" strokeLinecap="round" />
        <g data-p="cheeks" fill="#D59A79">
          <ellipse cx="88" cy="139" rx="14" ry="8" />
          <ellipse cx="234" cy="139" rx="14" ry="8" />
        </g>
        <g data-p="muzzle">
          <path d="M100 146c0-26 29-43 61-43s60 17 60 43-27 47-60 47-61-21-61-47" fill={pale} />
          <g data-p="mouthSmile" fill="none" stroke={ink} strokeWidth="4" strokeLinecap="round">
            <path d="M161 145v12m-18 0q9 15 18 0 9 15 18 0" />
          </g>
          <g data-p="mouthSad" fill="none" stroke={ink} strokeWidth="4" strokeLinecap="round">
            <path d="M161 145v11m-14 9q14-16 28 0" />
          </g>
          <ellipse data-p="mouthOh" cx="161" cy="163" rx="11" ry="13" fill={ink} />
          <g data-p="mouthLaugh">
            <path d="M139 153q22 8 44 0 0 27-22 27t-22-27Z" fill={ink} />
            <path d="M149 173q12-8 24 0-4 7-12 7t-12-7Z" fill="#D9736A" />
          </g>
          <ellipse data-p="mouthTalk" cx="161" cy="161" rx="9" ry="6" fill={ink} />
          <path
            data-p="mouthShut"
            d="M161 145v13m-20 3h40"
            fill="none"
            stroke={ink}
            strokeWidth="6"
            strokeLinecap="round"
          />
          <g data-p="mouthTongue">
            <path d="M161 145v10" fill="none" stroke={ink} strokeWidth="4" strokeLinecap="round" />
            <path d="M143 158q18 9 36 0-2 9-18 9t-18-9Z" fill={ink} />
            <g data-p="tongue">
              <path d="M145 160q16 5 32 0 3 32-16 34t-16-34Z" fill="#E0757A" />
              <path d="M161 166v15" stroke="#B9525A" strokeWidth="2.6" strokeLinecap="round" />
            </g>
          </g>
          <g data-p="nose">
            <ellipse cx="161" cy="136" rx="16" ry="11" fill={ink} />
            <g data-anchor="nose" transform="translate(161 127)" />
            <g data-anchor="ring-nose" transform="translate(161 137)" />
          </g>
        </g>
        <g data-p="brows" fill="none" stroke="#775134" strokeWidth="5" strokeLinecap="round">
          <path d="m96 90 18-7m92 0 18 7" />
        </g>
        <Eye x={108} side="L" />
        <Eye x={213} side="R" />
        <g data-anchor="head" transform="translate(160 25)" />
        <g data-anchor="ring-head" transform="translate(160 116)" />
      </g>
      <g fill="none" stroke={dark} strokeWidth="49" strokeLinecap="round">
        <path data-p="armEdgeLFront" display="none" />
        <path data-p="armEdgeRFront" display="none" />
      </g>
      <g fill="none" stroke={fur} strokeWidth="44" strokeLinecap="round">
        <path data-p="armLFront" display="none" />
        <path data-p="armRFront" display="none" />
      </g>
      <Paw side="L" held={heldL} />
      <Paw side="R" held={heldR} />
    </g>
  );
}

const round = (value: number) => Math.round(value * 100) / 100;
// A transform that turns and scales about a point.
function about(x: number, y: number, rot: number, sx = 1, sy = 1) {
  const scale = sx === 1 && sy === 1 ? '' : ` scale(${round(sx)} ${round(sy)})`;
  return `translate(${round(x)} ${round(y)}) rotate(${round(rot)})${scale} translate(${round(-x)} ${round(-y)})`;
}
const shift = (x: number, y: number) => `translate(${round(x)} ${round(y)})`;

export class MiloRig {
  s: MiloState = { ...miloRest };
  private parts = new Map<string, SVGElement>();
  private anchors = new Map<string, SVGGraphicsElement>();

  constructor(root: SVGElement) {
    root.querySelectorAll<SVGElement>('[data-p]').forEach(el => this.parts.set(el.dataset.p!, el));
    root
      .querySelectorAll<SVGGraphicsElement>('[data-anchor]')
      .forEach(el => this.anchors.set(el.dataset.anchor!, el));
    this.render();
  }
  anchor(name: MiloAnchor) {
    return this.anchors.get(name)!;
  }
  set(pose: MiloPose) {
    gsap.killTweensOf(this.s, Object.keys(pose).join(','));
    Object.assign(this.s, pose);
  }
  // Adds a move to `pose` to a timeline.
  to(timeline: gsap.core.Timeline, pose: MiloPose, vars: gsap.TweenVars = {}, at?: gsap.Position) {
    const { eyes, mouth, ...moving } = pose;
    const kinds: MiloPose = {};
    if (eyes !== undefined) kinds.eyes = eyes;
    if (mouth !== undefined) kinds.mouth = mouth;
    if (Object.keys(kinds).length) timeline.set(this.s, kinds, at);
    if (Object.keys(moving).length)
      timeline.to(this.s, { duration: 0.4, ease: 'power2.inOut', overwrite: 'auto', ...moving, ...vars }, at);
    return timeline;
  }
  // His mouth moves for as long as a line lasts, a syllable at a time.
  talk(seconds: number) {
    const timeline = gsap.timeline();
    const syllable = 0.17;
    const count = Math.max(1, Math.round(seconds / syllable));
    for (let i = 0; i < count; i++) {
      const open = 0.55 + 0.45 * Math.abs(Math.sin(i * 2.3 + 1));
      timeline
        .to(this.s, { talk: open, duration: syllable * 0.45, ease: 'sine.out' })
        .to(this.s, { talk: 0.12, duration: syllable * 0.55, ease: 'sine.in' });
    }
    timeline.to(this.s, { talk: 0, duration: 0.08 });
    return timeline;
  }
  // One blink, if his eyes are open.
  blink() {
    if (this.s.eyes !== EYES.open || this.s.eyeOpen < 0.9 || this.s.eyeOpen > 1.05) return;
    gsap
      .timeline()
      .to(this.s, { eyeOpen: 0.08, duration: 0.07, ease: 'power1.in' })
      .to(this.s, { eyeOpen: 1, duration: 0.11, ease: 'power1.out' });
  }

  private part(name: string) {
    return this.parts.get(name)!;
  }
  private show(name: string, visible: boolean) {
    this.part(name).setAttribute('display', visible ? 'inline' : 'none');
  }
  private arm(
    side: 'L' | 'R',
    shoulder: { x: number; y: number },
    x: number,
    y: number,
    bow: number,
    palm: number,
  ) {
    const dx = x - shoulder.x;
    const dy = y - shoulder.y;
    const length = Math.hypot(dx, dy) || 1;
    const cx = (shoulder.x + x) / 2 + (-dy / length) * bow;
    const cy = (shoulder.y + y) / 2 + (dx / length) * bow;
    const d = `M${shoulder.x} ${shoulder.y}Q${round(cx)} ${round(cy)} ${round(x)} ${round(y)}`;
    const front = (side === 'L' ? this.s.frontL : this.s.frontR) >= 0.5;
    for (const name of [`arm${side}`, `armEdge${side}`]) {
      this.part(name).setAttribute('d', d);
      this.show(name, !front);
      this.part(`${name}Front`).setAttribute('d', d);
      this.show(`${name}Front`, front);
    }
    this.part(`paw${side}`).setAttribute('transform', shift(x, y));
    const pads = this.part(`pads${side}`);
    pads.setAttribute('transform', `rotate(${round((Math.atan2(y - cy, x - cx) * 180) / Math.PI)})`);
    pads.setAttribute('opacity', String(round(palm)));
    const held = this.part(`held${side}`);
    const shown = side === 'L' ? this.s.heldL : this.s.heldR;
    held.setAttribute('display', shown > 0.001 ? 'inline' : 'none');
    held.setAttribute('opacity', String(round(Math.min(1, shown))));
    const turn = side === 'L' ? this.s.holdL : this.s.holdR;
    const size = side === 'L' ? this.s.sizeL : this.s.sizeR;
    held.setAttribute('transform', `rotate(${round(turn)}) scale(${round(size)})`);
  }
  render() {
    const s = this.s;
    this.part('milo').setAttribute(
      'transform',
      `${shift(s.x, s.y)} ${about(s.tipX, ground.y, s.tip)} ${about(ground.x, ground.y, s.rot, s.sx, s.sy)}`,
    );
    this.part('torso').setAttribute(
      'transform',
      about(160, 322, 0, 1 + s.breath * 0.012, 1 + s.breath * 0.028),
    );
    this.part('head').setAttribute(
      'transform',
      `${shift(s.headX, s.headY - s.breath * 2.6 + s.nod * 3)} ${about(160, 200, s.headRot)}`,
    );
    this.part('earL').setAttribute(
      'transform',
      `${shift(-s.lookX * 4, -s.lookY * 2)} ${about(96, 84, s.earL)}`,
    );
    this.part('earR').setAttribute(
      'transform',
      `${shift(-s.lookX * 4, -s.lookY * 2)} ${about(225, 84, s.earR)}`,
    );
    this.part('tuft').setAttribute('transform', shift(s.lookX * 3, s.lookY * 2));
    this.part('cheeks').setAttribute('transform', shift(s.lookX * 6, s.lookY * 5));
    this.part('muzzle').setAttribute('transform', shift(s.lookX * 9, s.lookY * 7));
    this.part('nose').setAttribute('transform', shift(s.lookX * 3, s.lookY * 2));
    this.part('brows').setAttribute('transform', shift(s.lookX * 7, s.lookY * 5 - (s.eyeOpen - 1) * 14));
    this.part('brows').setAttribute('opacity', String(round(s.brows)));
    for (const side of ['L', 'R'] as const) {
      const inward = side === 'L' ? 1 : -1;
      this.part(`eye${side}`).setAttribute(
        'transform',
        shift(s.lookX * 7 + inward * s.cross * 17, s.lookY * 6 + s.cross * 7),
      );
      const open = s.eyes === EYES.open;
      this.show(`eyeOpen${side}`, open);
      this.show(`eyeClosed${side}`, s.eyes === EYES.closed);
      this.show(`eyeHappy${side}`, s.eyes === EYES.happy);
      this.show(`eyeSqueeze${side}`, s.eyes === EYES.squeeze);
      if (open) {
        const x = side === 'L' ? 108 : 213;
        const wide = Math.max(1, s.eyeOpen);
        this.part(`eyeOpen${side}`).setAttribute(
          'transform',
          about(x, 106, 0, wide, Math.max(0.06, s.eyeOpen)),
        );
      }
    }
    const speaking = s.talk > 0.03 && (s.mouth === MOUTH.smile || s.mouth === MOUTH.sad);
    this.show('mouthSmile', s.mouth === MOUTH.smile && !speaking);
    this.show('mouthSad', s.mouth === MOUTH.sad && !speaking);
    this.show('mouthOh', s.mouth === MOUTH.oh);
    this.show('mouthLaugh', s.mouth === MOUTH.laugh);
    this.show('mouthShut', s.mouth === MOUTH.shut);
    this.show('mouthTongue', s.mouth === MOUTH.tongue);
    if (s.mouth === MOUTH.tongue)
      this.part('tongue').setAttribute(
        'transform',
        about(161, 161, s.tongueRot, 1, Math.max(0.05, s.tongue + s.talk * 0.12)),
      );
    this.show('mouthTalk', speaking);
    if (speaking)
      this.part('mouthTalk').setAttribute(
        'transform',
        about(161, 161, 0, 0.8 + s.talk * 0.35, 0.25 + s.talk),
      );
    if (s.mouth === MOUTH.oh) {
      const open = 0.35 + 0.65 * s.mouthOpen + s.talk * 0.3;
      this.part('mouthOh').setAttribute('transform', about(161, 163, 0, 0.6 + 0.4 * s.mouthOpen, open));
    }
    if (s.mouth === MOUTH.laugh)
      this.part('mouthLaugh').setAttribute(
        'transform',
        about(161, 153, 0, 1 - s.talk * 0.06, 0.72 + s.talk * 0.58),
      );
    this.arm('L', shoulderL, s.armLX, s.armLY, s.armLB, s.palmL);
    this.arm('R', shoulderR, s.armRX, s.armRY, s.armRB, s.palmR);
    this.part('footL').setAttribute('transform', `${shift(0, -s.footLY)} ${about(105, 338, s.footL)}`);
    this.part('footR').setAttribute('transform', `${shift(0, -s.footRY)} ${about(218, 338, s.footR)}`);
  }
}
