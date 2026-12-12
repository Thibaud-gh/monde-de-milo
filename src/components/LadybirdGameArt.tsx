import gsap from 'gsap';
import { memo, useLayoutEffect, useRef, type RefObject } from 'react';
import type { Part } from '../content/body';
import { lineTimes } from '../content/ladybirdGame';
import { voiceLevel, voiceOf } from '../lib/audio';
import { ladybirdRounds } from '../lib/liveLadybird';
import { Garden, miloScale as appleStoryMilo } from './GardenStory';
import {
  Flower,
  Ring,
  armsRest,
  handUp,
  lookBelly,
  lookFoot,
  lookHand,
  lookUp,
  ringParts,
  type RingPart,
} from './ladybirdParts';
import { BugPuppet, BugRig, type Place } from './rig/BugRig';
import { EYES, MOUTH, MiloPuppet, MiloRig, miloWhole, type MiloPose } from './rig/MiloRig';

// The picture of « Où est la coccinelle ? »: Milo in the garden of the story « Sur mon nez ! »,
// with the flower beside him. Each round a ladybird flies in and lands on him while he
// watches the sky; found, it flies to the flower, which keeps the ladybirds of the game:
// five on the flower is the goal, and its five places are drawn from the start.
// The screen (LadybirdSpeaking.tsx) asks the stage for each moment of a round and plays the
// voices; the moves are placed on the times of the lines (`lineTimes`).

// Milo sits where he sits in the story, at the same size.
const grass = 372;
const miloScale = 250 / 320;
const miloAt = { x: 175, y: grass - 346 * miloScale };
// The flower is the story's, drawn at the story's size, with a head made larger to hold
// five ladybirds.
const flowerAt = { x: 552, y: 390 };
const flowerSize = 3.1;
const flowerHead = 1.37;
// Where the ladybirds sit on the flower's head: a crown around its heart, filled from the
// left round to the right and back along the bottom. A ladybird is about 50 by 28 of the
// picture's units and stands above its mark; the middles of the five are 52 from the
// heart, which leaves each clear of its neighbours.
const spots = [
  { x: -49.5, y: -16 },
  { x: 0, y: -52 },
  { x: 49.5, y: -16 },
  { x: 30.6, y: 42 },
  { x: -30.6, y: 42 },
].map(({ x, y }) => ({ x: x / (flowerSize * flowerHead), y: (y + 11) / (flowerSize * flowerHead) }));

const propsRest = {
  // The flower's head, bent by a ladybird landing.
  flower: 0,
  // The little stars that burst from the flower as a ladybird lands, 0 to 1.
  burst: 0,
  ringFoot: 0,
  ringBelly: 0,
  ringHand: 0,
  ringNose: 0,
  ringHead: 0,
  // The « ? » beside a ring: he looks where she said, and it is not there.
  ask: 0,
  // An empty place on the flower, 1 until its ladybird lands there.
  ghost0: 1,
  ghost1: 1,
  ghost2: 1,
  ghost3: 1,
  ghost4: 1,
};
type Props = typeof propsRest;
const ringKey = (part: RingPart) => `ring${part[0].toUpperCase()}${part.slice(1)}` as keyof Props;
const ghostKey = (index: number) => `ghost${index}` as keyof Props;

// Milo's poses for the game.
// Back to himself, looking at her: what he does between rounds.
const waiting: MiloPose = { ...miloWhole, lookY: 0.1, brows: 0.35 };
// He watches the ladybird come in, up in the sky to his right.
const watching: MiloPose = { lookX: 0.8, lookY: -0.8, headRot: 7, headY: -3, eyeOpen: 1.15 };
// He asks with his paws out, palms up.
const shrugL: MiloPose = { armLX: 54, armLY: 222, armLB: -6, palmL: 1 };
const shrugR: MiloPose = { armRX: 266, armRY: 222, armRB: 6, palmR: 1 };
// His left paw on top of his head, in front of it.
// (As his right paw reaches for the cheese on his head in « Le goûter de Milo », mirrored.)
const pawOnHead: MiloPose = { armLX: 90, armLY: 12, armLB: -70, palmL: 1, frontL: 1 };
const pawOnBelly: MiloPose = { armLX: 136, armLY: 262, armLB: 12, palmL: 0 };
const crossEyed: MiloPose = { lookX: 0, lookY: 0.3, cross: 1, eyeOpen: 1.2, brows: 1, headRot: 0 };
const delighted: MiloPose = { eyes: EYES.happy, mouth: MOUTH.laugh, brows: 0, cross: 0 };

const pop = { duration: 0.35, ease: 'back.out(2.5)' };
const spring = (seconds = 0.45) => ({ duration: seconds, ease: 'elastic.out(1.1, 0.4)' });

export type LadybirdStart = {
  // How many ladybirds are on the flower already.
  found: number;
  // The ladybird of the round, if it has landed: where it is.
  current?: Part;
};

export class LadybirdStage {
  private svg: SVGSVGElement;
  private milo: MiloRig;
  private bugs: BugRig[];
  private p: Props = { ...propsRest };
  private anchors = new Map<string, SVGGraphicsElement>();
  private parts = new Map<string, SVGElement>();
  private timeline?: gsap.core.Timeline;
  private talking?: gsap.core.Timeline;
  private idle: (gsap.core.Tween | gsap.core.Timeline)[] = [];
  private inverse!: DOMMatrix;
  // Whether his mouth follows his voice (a recorded line) or a timeline (a line without
  // its clip yet).
  private voiced = false;
  // Without animation each moment shows its end, and nothing moves on its own.
  private still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  constructor(svg: SVGSVGElement, start: LadybirdStart) {
    this.svg = svg;
    svg.querySelectorAll<SVGElement>('[data-s]').forEach(el => this.parts.set(el.dataset.s!, el));
    svg
      .querySelectorAll<SVGGraphicsElement>('[data-anchor]')
      .forEach(el => this.anchors.set(el.dataset.anchor!, el));
    this.milo = new MiloRig(this.part('milo'));
    this.milo.set(waiting);
    this.bugs = Array.from(
      { length: ladybirdRounds },
      // The first comes from far off to the right, the others from the sky just above him to
      // the right, clear of the flower where the one before is landing.
      (_, index) => new BugRig(this.part(`bug-${index}`), this.anchor(index ? 'above' : 'sky')),
    );
    for (let index = 0; index < start.found; index++) {
      // Facing the way the ones that flew there from Milo face.
      this.bugs[index].sit(this.anchor(`spot-${index}`), -1);
      this.p[ghostKey(index)] = 0;
    }
    if (start.current && start.found < ladybirdRounds)
      this.bugs[start.found].sit(this.milo.anchor(start.current));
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
    this.tick();
  }
  destroy() {
    gsap.ticker.remove(this.tick);
    this.timeline?.kill();
    this.talking?.kill();
    this.idle.forEach(each => each.kill());
    gsap.killTweensOf([this.milo.s, this.p, ...this.bugs.map(bug => bug.s)]);
  }

  // His mouth for a line he says: his voice moves it, or, for a line not recorded yet, a
  // syllable at a time for as long as the line should last.
  say(clip: string, seconds: number) {
    this.talking?.kill();
    this.voiced = !!voiceOf(clip);
    if (!this.voiced && !this.still) this.talking = this.milo.talk(seconds);
  }

  // A ladybird flies in while he watches the sky, and lands on him where he does not look;
  // he looks around for it, and asks. Returns when, from now, he asks, and when it is over.
  arrive(index: number, part: Part) {
    const tl = this.begin();
    this.M(tl, waiting, { duration: 0.4 }, 0);
    this.M(tl, { ...watching, lookX: 0.95, lookY: -0.95 }, { duration: 0.5, ease: 'power2.out' }, 0.25);
    // It comes in from the sky and swoops in front of him, where he follows it…
    this.bugs[index].fly(tl, this.anchor('watch'), 0.3, { seconds: 1.5, hop: 30, weave: 22 });
    this.M(tl, watching, { duration: 1.2, ease: 'sine.inOut' }, 0.7);
    // …then darts down onto him while he still looks up there.
    const lands = 1.85 + 0.85;
    this.bugs[index].fly(tl, this.milo.anchor(part), 1.85, { seconds: 0.85, hop: part === 'head' ? 34 : 14 });
    this.M(tl, { lookX: 0.65, lookY: -0.9 }, { duration: 0.5, ease: 'sine.inOut' }, 1.9);
    // Gone? He blinks, and looks one way, then the other.
    this.M(tl, { eyeOpen: 0.08 }, { duration: 0.07 }, lands + 0.25);
    this.M(tl, { eyeOpen: 1.15 }, { duration: 0.12 }, lands + 0.32);
    const look = lands + 0.55;
    this.M(
      tl,
      { lookX: -0.9, lookY: -0.15, headRot: -8, headY: 0, brows: 0.6, mouth: MOUTH.oh, mouthOpen: 0.3 },
      { duration: 0.4, ease: 'power2.inOut' },
      look,
    );
    this.M(tl, { lookX: 0.9, lookY: 0.05, headRot: 8 }, { duration: 0.5, ease: 'power2.inOut' }, look + 0.6);
    // « Où est la coccinelle ? », to her, his paws out.
    const ask = look + 1.3;
    return this.end(tl, { ask, end: this.asks(tl, part, ask) });
  }

  // She said where it is: he looks there, finds it and says so, and the ladybird flies to
  // the flower. After the last one he cheers; before that, the `next` one comes in while
  // this one is on its way (see `handOver`). Time 0 is the start of his line; `ask` is when
  // he asks about the next one, `clear` when his line's bubble goes.
  found(index: number, part: Part, next?: Part): { end: number; ask?: number; clear?: number } {
    const tl = this.begin();
    const { seconds, word } = lineTimes.found[part];
    const bug = this.bugs[index];
    this.M(tl, { brows: 0, mouth: MOUTH.smile }, { duration: 0.2 }, 0);
    if (part === 'foot') {
      this.M(tl, lookFoot, { duration: 0.3, ease: 'power2.out' }, 0.06);
      // « Oh ! »
      this.M(
        tl,
        { mouth: MOUTH.oh, mouthOpen: 0.9, eyeOpen: 1.35, y: -12, sy: 1.05, sx: 0.97 },
        { duration: 0.14, ease: 'power2.out' },
        0.24,
      );
      this.M(tl, { y: 0, sy: 0.95, sx: 1.04 }, { duration: 0.12, ease: 'power2.in' }, 0.38);
      this.M(tl, { sy: 1, sx: 1 }, spring(), 0.5);
      this.M(tl, { mouth: MOUTH.smile, eyeOpen: 1.12 }, { duration: 0.2 }, word - 0.1);
      this.M(tl, { footL: -9 }, { duration: 0.12, ease: 'sine.inOut' }, word + 0.13);
      this.M(tl, { footL: 7 }, { duration: 0.14, ease: 'sine.inOut' }, word + 0.25);
      this.M(tl, { footL: 0 }, spring(0.35), word + 0.39);
    } else if (part === 'hand') {
      this.M(tl, { ...handUp, ...lookHand, eyeOpen: 1.2 }, { duration: 0.45, ease: 'power2.out' }, 0);
      this.M(tl, { armRY: 186 }, { duration: 0.08 }, word + 0.3);
      this.M(tl, { armRY: handUp.armRY }, spring(), word + 0.38);
    } else if (part === 'nose') {
      this.M(tl, crossEyed, { duration: 0.35, ease: 'power2.out' }, 0);
      this.M(tl, { headY: 4 }, { duration: 0.07 }, word + 0.2);
      this.M(tl, { headY: 0 }, spring(), word + 0.27);
    } else if (part === 'belly') {
      this.M(tl, { ...lookBelly, eyeOpen: 1.15 }, { duration: 0.35 }, 0);
      // « Ha ha ha ! »: it tickles, and he shakes with laughter.
      const laugh = lineTimes.found.belly.laugh ?? 0.5;
      this.M(
        tl,
        {
          ...delighted,
          armLX: 112,
          armLY: 262,
          armLB: -8,
          armRX: 208,
          armRY: 262,
          armRB: 8,
          lookY: 0.3,
          headY: 0,
        },
        { duration: 0.25, ease: 'power2.out' },
        laugh,
      );
      tl.to(
        this.milo.s,
        { rot: 2.6, y: -3, duration: 0.085, ease: 'sine.inOut', repeat: 5, yoyo: true },
        laugh + 0.05,
      );
      this.M(tl, { rot: 0, y: 0 }, { duration: 0.25 }, laugh + 0.55);
      this.M(
        tl,
        { eyes: EYES.open, mouth: MOUTH.smile, ...armsRest, ...lookBelly, eyeOpen: 1.1 },
        { duration: 0.3 },
        word - 0.3,
      );
    } else {
      // His paw goes up to his head: there it is.
      this.M(tl, { ...pawOnHead, frontL: 0 }, { duration: 0.4, ease: 'power2.out' }, 0);
      tl.set(this.milo.s, { frontL: 1 }, 0.12);
      this.M(tl, { ...lookUp, eyeOpen: 1.3 }, { duration: 0.35, ease: 'power2.out' }, 0.05);
      tl.to(
        this.milo.s,
        { armLY: 2, duration: 0.12, ease: 'sine.inOut', repeat: 3, yoyo: true },
        word + 0.15,
      );
    }
    this.ring(tl, part, word + 0.05);
    tl.addLabel('still', word + 0.4);
    if (next) return this.handOver(tl, index, part, next);
    // The last one. Off it goes to the flower; he watches it, delighted.
    const off = Math.max(seconds, word + 0.6) + 0.15;
    const flight = 1.1;
    const lands = off + flight;
    this.P(tl, { [ringKey(part)]: 0 }, { duration: 0.2 }, off - 0.05);
    bug.fly(tl, this.anchor(`spot-${index}`), off, { seconds: flight, hop: 70, weave: 8 });
    this.M(
      tl,
      {
        ...armsRest,
        ...delighted,
        lookX: 0.95,
        lookY: -0.3,
        headRot: 7,
        headY: 0,
        footL: 0,
        footLY: 0,
        rot: 0,
        y: 0,
        sx: 1,
        sy: 1,
      },
      { duration: 0.45, ease: 'power2.out' },
      off + 0.15,
    );
    if (part === 'head') tl.set(this.milo.s, { frontL: 0 }, off + 0.45);
    this.M(tl, { lookY: 0.15 }, { duration: flight - 0.3, ease: 'sine.inOut' }, off + 0.6);
    this.landOnFlower(tl, index, lands);
    // He claps twice and hops.
    const clap = lands + 0.1;
    for (const at of [clap, clap + 0.3]) {
      this.M(
        tl,
        { armLX: 146, armLY: 228, armLB: 0, armRX: 174, armRY: 228, armRB: 0 },
        { duration: 0.12 },
        at,
      );
      this.M(tl, { armLX: 104, armLY: 226, armRX: 216, armRY: 226 }, { duration: 0.14 }, at + 0.13);
    }
    this.M(tl, { y: -14, sy: 1.05 }, { duration: 0.16, ease: 'power2.out' }, clap + 0.1);
    this.M(tl, { y: 0, sy: 0.95 }, { duration: 0.14, ease: 'power2.in' }, clap + 0.26);
    this.M(tl, { sy: 1 }, spring(0.3), clap + 0.4);
    bug.flutter(tl, lands + 0.5, 0.35);
    this.M(tl, { ...armsRest, mouth: MOUTH.smile }, { duration: 0.4 }, clap + 0.75);
    return this.end(tl, { end: clap + 1.1 });
  }

  // From the end of a found line to the next question, with the two ladybirds in the air
  // together. The found one takes off as he finishes naming the part; he sees it off with
  // a glance and a hop, then looks up to the sky, where the next one comes in. It lands on
  // the flower while he looks up there (she sees it; he already knows), and the next one
  // darts down onto him while he still looks up. He blinks, looks away for it, and asks.
  private handOver(tl: gsap.core.Timeline, index: number, part: Part, next: Part) {
    const { seconds, word } = lineTimes.found[part];
    const off = Math.max(word + 0.55, seconds - 0.3);
    const flight = 0.85;
    this.P(tl, { [ringKey(part)]: 0 }, { duration: 0.2 }, off - 0.05);
    // From low on him it keeps low, across his tummy rather than in front of his face.
    const low = part === 'foot' || part === 'belly';
    this.bugs[index].fly(tl, this.anchor(`spot-${index}`), off, {
      seconds: flight,
      hop: low ? 12 : 45,
      weave: 8,
    });
    this.landOnFlower(tl, index, off + flight);
    // His eyes open to follow it (laughing, they would be shut), his paws back down out of
    // its way, and a little hop.
    this.M(
      tl,
      {
        ...armsRest,
        eyes: EYES.open,
        mouth: MOUTH.smile,
        brows: 0,
        cross: 0,
        eyeOpen: 1.15,
        lookX: 0.95,
        lookY: 0.1,
        headRot: 7,
        headY: 0,
        footL: 0,
        footLY: 0,
        rot: 0,
      },
      { duration: 0.3, ease: 'power2.out' },
      off,
    );
    if (part === 'head') tl.set(this.milo.s, { frontL: 0 }, off + 0.2);
    this.M(tl, { y: -10, sy: 1.04, sx: 0.98 }, { duration: 0.15, ease: 'power2.out' }, off + 0.05);
    this.M(tl, { y: 0, sy: 0.96, sx: 1.03 }, { duration: 0.13, ease: 'power2.in' }, off + 0.2);
    this.M(tl, { sy: 1, sx: 1 }, spring(0.3), off + 0.33);
    // The next one, from the sky above him to the right, straight down onto him.
    const comes = off + 0.1;
    const flies = 0.95;
    this.bugs[index + 1].fly(tl, this.milo.anchor(next), comes, {
      seconds: flies,
      hop: next === 'head' ? 34 : 24,
      weave: 18,
    });
    this.M(
      tl,
      { ...watching, eyes: EYES.open, mouth: MOUTH.smile, brows: 0.35 },
      { duration: 0.35, ease: 'sine.inOut' },
      off + 0.4,
    );
    const lands = comes + flies;
    this.M(tl, { eyeOpen: 0.08 }, { duration: 0.07 }, lands + 0.15);
    this.M(tl, { eyeOpen: 1.15 }, { duration: 0.12 }, lands + 0.22);
    this.M(
      tl,
      { lookX: -0.9, lookY: -0.15, headRot: -8, headY: 0, brows: 0.6, mouth: MOUTH.oh, mouthOpen: 0.3 },
      { duration: 0.3, ease: 'power2.inOut' },
      lands + 0.3,
    );
    const ask = lands + 0.8;
    const end = this.asks(tl, next, ask);
    return this.end(tl, { end, ask, clear: comes });
  }

  // He turns to her, paws out, and asks « Où est la coccinelle ? » at `ask`; returns when
  // it is over.
  private asks(tl: gsap.core.Timeline, part: Part, ask: number) {
    const { seconds } = lineTimes.where;
    this.M(
      tl,
      {
        lookX: 0,
        lookY: 0.1,
        headRot: -5,
        brows: 1,
        mouth: MOUTH.smile,
        ...shrugL,
        ...(part === 'hand' ? {} : shrugR),
      },
      { duration: 0.35, ease: 'back.out(1.6)' },
      ask - 0.3,
    );
    this.M(tl, { headRot: 4 }, { duration: 0.5, ease: 'sine.inOut' }, ask + 0.2);
    this.M(tl, { ...armsRest, headRot: 0, brows: 0.6 }, { duration: 0.45 }, ask + seconds);
    tl.addLabel('still', ask);
    return ask + seconds + 0.2;
  }

  // A ladybird lands on the flower at `at`: the flower bows, its place fills, little stars
  // burst out.
  private landOnFlower(tl: gsap.core.Timeline, index: number, at: number) {
    this.P(tl, { flower: -8 }, { duration: 0.1, ease: 'power1.out' }, at);
    this.P(tl, { flower: 0 }, { duration: 0.9, ease: 'elastic.out(1.3, 0.3)' }, at + 0.1);
    this.P(tl, { [ghostKey(index)]: 0 }, { duration: 0.2 }, at);
    tl.fromTo(
      this.p,
      { burst: 0 },
      { burst: 1, duration: 0.8, ease: 'power2.out', immediateRender: false },
      at,
    );
    tl.set(this.p, { burst: 0 }, at + 0.82);
  }

  // She named another part: he looks there (its ring asks « ? »), « Non. », he shakes his
  // head, and the ladybird beats its wings where it really is: here I am! Time 0 is the
  // start of his line.
  notThere(said: Part, index: number) {
    const tl = this.begin();
    const { seconds, word, no } = lineTimes.not[said];
    const look = 0.08;
    this.M(tl, { brows: 0.4, mouth: MOUTH.smile }, { duration: 0.2 }, 0);
    if (said === 'foot') {
      this.M(tl, { ...lookFoot, footLY: 14, footL: -10 }, { duration: 0.3, ease: 'power2.out' }, look);
      this.M(tl, { footL: 8 }, { duration: 0.15, ease: 'sine.inOut' }, look + 0.4);
      this.M(tl, { footL: -8 }, { duration: 0.15, ease: 'sine.inOut' }, look + 0.55);
    } else if (said === 'belly') {
      this.M(tl, { ...lookBelly, ...pawOnBelly }, { duration: 0.3, ease: 'power2.out' }, look);
      tl.to(
        this.milo.s,
        { armLY: 254, duration: 0.12, ease: 'sine.inOut', repeat: 3, yoyo: true },
        look + 0.35,
      );
    } else if (said === 'hand') {
      this.M(tl, { ...lookHand, ...handUp }, { duration: 0.35, ease: 'power2.out' }, look);
    } else if (said === 'nose') {
      this.M(tl, crossEyed, { duration: 0.3, ease: 'power2.out' }, look);
    } else {
      this.M(tl, { ...pawOnHead, frontL: 0 }, { duration: 0.35, ease: 'power2.out' }, look);
      tl.set(this.milo.s, { frontL: 1 }, look + 0.12);
      this.M(tl, { ...lookUp, cross: 0 }, { duration: 0.3, ease: 'power2.out' }, look);
      tl.to(this.milo.s, { armLY: 2, duration: 0.12, ease: 'sine.inOut', repeat: 3, yoyo: true }, look + 0.4);
    }
    tl.set(this.p, { ask: 1 }, 0);
    this.ring(tl, said, word + 0.03);
    // Without animation: he is looking there, and its ring asks.
    tl.addLabel('still', no - 0.1);
    this.M(tl, { headX: -8, brows: 0.8 }, { duration: 0.1, ease: 'sine.inOut' }, no);
    this.M(tl, { headX: 8 }, { duration: 0.15, ease: 'sine.inOut' }, no + 0.1);
    this.M(tl, { headX: -6 }, { duration: 0.13, ease: 'sine.inOut' }, no + 0.25);
    this.M(tl, { headX: 0 }, { duration: 0.13, ease: 'sine.inOut' }, no + 0.38);
    this.P(tl, { [ringKey(said)]: 0 }, { duration: 0.2 }, no + 0.35);
    this.bugs[index].flutter(tl, no + 0.15, 0.3);
    this.bugs[index].flutter(tl, no + 0.6, 0.3);
    const back = no + 0.5;
    this.M(tl, { ...waiting, brows: 0.6 }, { duration: 0.45 }, back);
    if (said === 'head') tl.set(this.milo.s, { frontL: 0 }, back + 0.3);
    tl.set(this.p, { ask: 0 }, back + 0.2);
    return this.end(tl, { end: Math.max(seconds, back + 0.6) + 0.1 });
  }

  // The end of the game: the five ladybirds on the flower, and Milo waves, delighted.
  finale() {
    const tl = this.begin();
    this.M(tl, { ...handUp, ...delighted, lookX: 0.5, lookY: 0, headRot: 4 }, { duration: 0.3 }, 0);
    if (!this.still) {
      tl.to(
        this.milo.s,
        { armRX: 297, headRot: 8, duration: 0.17, ease: 'sine.inOut', repeat: 5, yoyo: true },
        0.4,
      );
      this.M(tl, { ...armsRest, mouth: MOUTH.smile, headRot: 3 }, { duration: 0.4 }, 2.6);
      const flutters = gsap.timeline({ repeat: -1, repeatDelay: 1.2, delay: 1 });
      this.bugs.forEach((bug, index) => bug.flutter(flutters, index * 0.35, 0.35));
      this.idle.push(flutters);
    }
    return this.end(tl, { end: 0 });
  }

  // A moment starts where the one before it ended: that one is finished at once.
  private begin() {
    this.timeline?.progress(1).kill();
    return gsap.timeline();
  }
  private end<T>(tl: gsap.core.Timeline, times: T): T {
    this.timeline = tl;
    if (this.still) tl.progress(1);
    return times;
  }

  // Shorthands: a move of Milo's, of the props.
  private M(tl: gsap.core.Timeline, pose: MiloPose, vars: gsap.TweenVars, at: number) {
    this.milo.to(tl, pose, vars, at);
  }
  private P(tl: gsap.core.Timeline, props: Partial<Props>, vars: gsap.TweenVars, at: number) {
    tl.to(this.p, { ...props, ...vars }, at);
  }
  private ring(tl: gsap.core.Timeline, part: RingPart, at: number) {
    tl.to(this.p, { [ringKey(part)]: 1, ...pop }, at);
  }
  private part(name: string) {
    return this.parts.get(name)!;
  }
  private anchor(name: string) {
    return this.anchors.get(name)!;
  }
  // Where an anchor is now, in the picture's own coordinates.
  private place = (anchor: SVGGraphicsElement): Place => {
    const matrix = this.inverse.multiply(anchor.getScreenCTM()!);
    return { x: matrix.e, y: matrix.f, rot: (Math.atan2(matrix.b, matrix.a) * 180) / Math.PI };
  };
  // Once a frame: Milo takes his pose, then everything that follows him is put where he is.
  private tick = () => {
    const screen = this.svg.getScreenCTM();
    if (!screen) return;
    this.inverse = screen.inverse();
    const time = this.still ? 0 : gsap.ticker.time;
    const { p, milo } = this;
    if (this.voiced && !this.still) {
      const level = voiceLevel('milo');
      milo.s.talk += (level - milo.s.talk) * 0.55;
      if (milo.s.talk < 0.01) milo.s.talk = 0;
      milo.s.nod += (level - milo.s.nod) * 0.12;
    }
    milo.render();
    this.part('flowerHead').setAttribute(
      'transform',
      `rotate(${(p.flower + (this.still ? 0 : 1.6 * Math.sin(time * 1.1))).toFixed(2)})`,
    );
    for (let index = 0; index < ladybirdRounds; index++)
      this.part(`ghost-${index}`).setAttribute('opacity', String(p[ghostKey(index)].toFixed(2)));
    for (const part of ringParts) {
      const shown = p[ringKey(part)];
      const ring = this.part(`ring-${part}`);
      ring.setAttribute('opacity', String(Math.max(0, Math.min(1, shown * 1.6))));
      if (shown <= 0.001) continue;
      const { x, y } = this.place(milo.anchor(`ring-${part}`));
      const beat = shown > 0.95 && !this.still ? 1 + 0.025 * Math.sin(time * 5) : 1;
      ring.setAttribute(
        'transform',
        `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(miloScale * (0.55 + 0.45 * shown) * beat).toFixed(3)})`,
      );
      this.part(`ask-${part}`).setAttribute('opacity', String(p.ask));
    }
    const burst = this.part('burst');
    burst.setAttribute(
      'opacity',
      p.burst <= 0 || p.burst >= 1 ? '0' : Math.sin(Math.PI * p.burst).toFixed(2),
    );
    if (p.burst > 0) {
      const middle = this.place(this.anchor('flowerMiddle'));
      [0, 1, 2, 3, 4].forEach(index => {
        const turn = -Math.PI / 2 + ((index - 2) * Math.PI) / 3.2;
        const far = 72 + 45 * p.burst;
        this.part(`burst-${index}`).setAttribute(
          'transform',
          `translate(${(middle.x + far * Math.cos(turn)).toFixed(1)} ${(middle.y + far * Math.sin(turn)).toFixed(1)}) scale(${(1.6 - 0.6 * p.burst).toFixed(2)})`,
        );
      });
    }
    for (const bug of this.bugs) bug.render(this.place, time);
  };
}

// An empty place on the flower: a pale ladybird, dashed, the size of one and facing the way
// one lands there (from Milo's side, so to the right).
function Ghost({ index }: { index: number }) {
  const { x, y } = spots[index];
  const size = (1.4 / (flowerSize * flowerHead)).toFixed(3);
  return (
    <g
      data-s={`ghost-${index}`}
      transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) scale(-${size} ${size})`}
    >
      <g fill="#f7e3dc" stroke="#D94B43" strokeWidth="1.4" strokeDasharray="2.6 2.2" strokeLinejoin="round">
        <circle cx="-11" cy="-8" r="6" />
        <path d="M-11-2a13 12 0 0 1 26 0Z" />
      </g>
      <path d="M2-14v12" stroke="#E7A9A2" strokeWidth="1.4" />
    </g>
  );
}

// The drawing, made once: the stage moves it, React never redraws it.
const Drawing = memo(function Drawing() {
  return (
    <Garden apple={false} tree={miloScale / appleStoryMilo}>
      <ellipse cx={miloAt.x + 160 * miloScale} cy={grass + 1} rx="96" ry="8" fill="#65885C" opacity=".35" />
      <g data-s="milo" transform={`translate(${miloAt.x} ${miloAt.y.toFixed(2)}) scale(${miloScale})`}>
        <MiloPuppet />
      </g>
      <ellipse cx={flowerAt.x} cy={flowerAt.y - 1} rx="34" ry="6" fill="#65885C" opacity=".35" />
      <g transform={`translate(${flowerAt.x} ${flowerAt.y}) scale(${flowerSize})`}>
        <Flower head={flowerHead}>
          <g data-anchor="flowerMiddle" />
          {spots.map((_, index) => (
            <Ghost key={index} index={index} />
          ))}
          {spots.map(({ x, y }, index) => (
            <g key={index} data-anchor={`spot-${index}`} transform={`translate(${x} ${y})`} />
          ))}
        </Flower>
      </g>
      <g data-s="burst" fill="#F2B640" stroke="#C98A1C" strokeWidth="2" strokeLinejoin="round" opacity="0">
        {[0, 1, 2, 3, 4].map(index => (
          <path
            key={index}
            data-s={`burst-${index}`}
            d="M0-11 3.5-3.5 11 0 3.5 3.5 0 11-3.5 3.5-11 0-3.5-3.5Z"
          />
        ))}
      </g>
      {ringParts.map(part => (
        <Ring key={part} part={part} />
      ))}
      <g data-anchor="sky" transform="translate(790 -40)" />
      <g data-anchor="above" transform="translate(440 -50)" />
      {/* Where the ladybird hovers before it darts onto him: up to his right, where he
          looks. */}
      <g data-anchor="watch" transform="translate(478 128)" />
      {Array.from({ length: ladybirdRounds }, (_, index) => (
        <g key={index} data-s={`bug-${index}`}>
          <BugPuppet />
        </g>
      ))}
    </Garden>
  );
});

// The picture. `start` places it when it first shows (as when the screen comes back to a
// game in the middle); after that `stage` moves it.
export function LadybirdScene({
  stage,
  start,
  label,
  finale = false,
}: {
  stage?: RefObject<LadybirdStage | null>;
  start: LadybirdStart;
  label: string;
  finale?: boolean;
}) {
  const svg = useRef<SVGSVGElement>(null);
  useLayoutEffect(() => {
    const made = new LadybirdStage(svg.current!, start);
    if (stage) stage.current = made;
    if (finale) made.finale();
    return () => {
      made.destroy();
      if (stage?.current === made) stage.current = null;
    };
    // The stage is made once for its picture; `start` only places it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <svg ref={svg} className="ladybird-scene" viewBox="-80 0 800 400" role="img" aria-label={label}>
      <Drawing />
    </svg>
  );
}
