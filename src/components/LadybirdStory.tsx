import gsap from 'gsap';
import { useLayoutEffect, useRef } from 'react';
import { ladybirdStory, type LadybirdScene } from '../content/ladybirdStory';
import { rings } from './BodyArt';
import { Garden } from './GardenStory';
import { BugPuppet, BugRig, type Place } from './rig/BugRig';
import {
  EYES,
  MOUTH,
  MiloPuppet,
  MiloRig,
  miloRest,
  miloWhole,
  type MiloAnchor,
  type MiloPose,
} from './rig/MiloRig';
import { MOUSE_EYES, MousePuppet, MouseRig, mouseRest, mouseWhole, type MousePose } from './rig/MouseRig';
import { StoryPlayer } from './StoryPlayer';

// « Sur mon nez ! », played by puppets. Milo, the mouse and the ladybird are each drawn
// once, cut into parts (components/rig), and stay on the picture for the whole story. A
// `Stage` poses them: every line of every page adds its moves to a timeline, and each
// move starts from wherever the puppet is, so that one pose flows into the next instead
// of one drawing replacing another. The ladybird sits on a mark of whatever carries it
// (Milo's foot, his raised paw, the mouse's hand) and goes where that goes.

const sceneLabels: Record<LadybirdScene, string> = {
  nap: 'Milo dort, assis dans l’herbe du jardin',
  foot: 'Une coccinelle arrive en volant et se pose sur le pied de Milo, qui se réveille',
  belly: 'La coccinelle saute sur le ventre de Milo, qui rit',
  hand: 'La coccinelle est sur la main que Milo a levée',
  nose: 'La coccinelle se pose sur le nez de Milo ; il éternue et tombe sur le côté',
  search: 'La coccinelle est sur la tête de Milo, qui la cherche sur son pied, son ventre et sa main',
  mouse: 'La souris arrive et montre la coccinelle sur la tête de Milo',
  flower: 'La souris prend la coccinelle et la pose sur une fleur ; Milo la remercie',
};

// Milo sits in the middle of the garden, drawn large: the story is told on his body. The
// mouse keeps her size beside him (he is about 1.75 times as tall). Both stand on the
// grass line; the flower is nearer to us, in front of them.
const grass = 372;
const miloScale = 250 / 320;
const miloAt = { x: 175, y: grass - 346 * miloScale };
const mouseScale = 0.967;
const mouseAt = { x: 467.3, y: grass - 148 * mouseScale };
const flowerAt = { x: 466, y: 390 };
// How far off the picture she waits, in her own units, and how many steps bring her in.
const mouseAway = 300;
const mouseSteps = 12;

type RingPart = 'foot' | 'belly' | 'hand' | 'nose' | 'head';
const ringParts: RingPart[] = ['foot', 'belly', 'hand', 'nose', 'head'];

// What is on the picture besides the puppets, as numbers the timelines move.
const propsRest = {
  zzz: 0,
  stars: 0,
  // The puff of the sneeze, 0 to 1 as it spreads and fades; 0 again once it has gone.
  puff: 0,
  ringFoot: 0,
  ringBelly: 0,
  ringHand: 0,
  ringNose: 0,
  ringHead: 0,
  // The « ? » beside a ring, when Milo is looking for the ladybird.
  ask: 0,
  // The flower's head, bent by what lands on it.
  flower: 0,
};
type Props = typeof propsRest;
const ringKey = (part: RingPart) => `ring${part[0].toUpperCase()}${part.slice(1)}` as keyof Props;

// Milo's poses. Each is laid over his rest pose, so a pose only says what differs.
const armsRest: MiloPose = {
  armLX: miloRest.armLX,
  armLY: miloRest.armLY,
  armLB: miloRest.armLB,
  armRX: miloRest.armRX,
  armRY: miloRest.armRY,
  armRB: miloRest.armRB,
  palmL: 0,
  palmR: 0,
};
const handUp: MiloPose = { armRX: 281, armRY: 178, armRB: 16, palmR: 1 };
const asleep: MiloPose = {
  eyes: EYES.closed,
  headRot: 9,
  headY: 7,
  lookY: 0.25,
  armLX: 78,
  armLY: 258,
  armRX: 242,
  armRY: 258,
};
const lookFoot: MiloPose = { lookX: -0.55, lookY: 1, headRot: -5, headY: 5 };
const lookBelly: MiloPose = { lookX: 0.05, lookY: 0.85, headRot: 0, headY: 5 };
const lookHand: MiloPose = { lookX: 0.9, lookY: 0.05, headRot: 6, headY: 0 };
const fallen: MiloPose = { tip: 90, eyes: EYES.squeeze, mouth: MOUTH.oh, mouthOpen: 0.5 };
const sad: MiloPose = { mouth: MOUTH.sad, brows: 1, sy: 0.97, headY: 7, lookY: 0.45 };
const lookUp: MiloPose = { lookX: 0.15, lookY: -1, eyeOpen: 1.15, cross: 0.25 };
// « Où est la coccinelle ? » is spoken from 0.27 to 1.35 of its clip.
const WHERE_TALK = 1.05;
// Her arm goes out in front of her and up, under her snout: any shorter and her hand
// would be on her own nose.
const mousePointing: MousePose = { armNX: -4, armNY: 38, armNB: -24, headRot: 6, eyes: MOUSE_EYES.happy };

// How each page begins: where the page before it ends.
type Start = { milo: MiloPose; mouse?: MousePose; bug: MiloAnchor | 'sky'; props?: Partial<Props> };
const starts: Record<LadybirdScene, Start> = {
  nap: { milo: asleep, bug: 'sky', props: { zzz: 1 } },
  foot: { milo: asleep, bug: 'sky', props: { zzz: 1 } },
  belly: { milo: lookFoot, bug: 'foot', props: { ringFoot: 1 } },
  hand: { milo: lookBelly, bug: 'belly', props: { ringBelly: 1 } },
  nose: { milo: { ...lookHand, ...handUp }, bug: 'hand', props: { ringHand: 1 } },
  search: { milo: fallen, bug: 'head', props: { stars: 1 } },
  mouse: { milo: sad, bug: 'head' },
  flower: { milo: lookUp, mouse: mousePointing, bug: 'head', props: { ringHead: 1 } },
};
const scenes = ladybirdStory.pages.map(page => page.scene);

const pop = { duration: 0.35, ease: 'back.out(2.5)' };
const spring = (seconds = 0.45) => ({ duration: seconds, ease: 'elastic.out(1.1, 0.4)' });

class Stage {
  private svg: SVGSVGElement;
  private milo: MiloRig;
  private mouse: MouseRig;
  private bug: BugRig;
  private p: Props = { ...propsRest };
  private anchors = new Map<string, SVGGraphicsElement>();
  private parts = new Map<string, SVGElement>();
  private scene?: LadybirdScene;
  private line = -1;
  private run = 0;
  private timeline?: gsap.core.Timeline;
  private idle: (gsap.core.Tween | gsap.core.Timeline)[] = [];
  private inverse!: DOMMatrix;
  // Without animation each line shows where it ends, and nothing moves on its own.
  private still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  constructor(svg: SVGSVGElement) {
    this.svg = svg;
    svg.querySelectorAll<SVGElement>('[data-s]').forEach(el => this.parts.set(el.dataset.s!, el));
    svg
      .querySelectorAll<SVGGraphicsElement>('[data-anchor]')
      .forEach(el => this.anchors.set(el.dataset.anchor!, el));
    this.milo = new MiloRig(this.part('milo'));
    this.mouse = new MouseRig(this.part('mouse'));
    this.bug = new BugRig(this.part('bug'), this.anchor('sky'));
    if (!this.still) {
      this.idle.push(
        gsap.to(this.milo.s, { breath: 1, duration: 1.9, ease: 'sine.inOut', yoyo: true, repeat: -1 }),
        gsap.to(this.mouse.s, { breath: 1, duration: 1.3, ease: 'sine.inOut', yoyo: true, repeat: -1 }),
      );
      const blinking = (blink: () => void) => {
        const again = (): gsap.core.Tween =>
          gsap.delayedCall(2.4 + Math.random() * 2.6, () => {
            blink();
            this.idle.push(again());
          });
        this.idle.push(again());
      };
      blinking(() => this.milo.blink());
      blinking(() => this.mouse.blink());
    }
    gsap.ticker.add(this.tick);
  }
  destroy() {
    gsap.ticker.remove(this.tick);
    this.timeline?.kill();
    this.idle.forEach(each => each.kill());
    gsap.killTweensOf([this.milo.s, this.mouse.s, this.bug.s, this.p]);
  }

  // Show a line of a page. Going on to the next line, the picture carries on from where
  // it is; anything else (another page, the page told again: another `run`) starts the
  // page afresh.
  show(scene: LadybirdScene, line: number, run: number) {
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
    // Without animation a line shows its end, or the moment that tells it best.
    if (this.still) this.timeline.pause().seek(this.timeline.labels.still ?? this.timeline.duration(), false);
    this.tick();
  }
  private enter(scene: LadybirdScene) {
    this.timeline?.kill();
    this.timeline = undefined;
    const start = starts[scene];
    this.milo.set({ ...miloWhole, talk: 0, ...start.milo });
    this.mouse.set({ ...mouseWhole, talk: 0, x: mouseAway, ...start.mouse });
    if (start.mouse) this.mouse.set({ x: 0 });
    gsap.killTweensOf(this.p);
    Object.assign(this.p, propsRest, { ask: scene === 'search' ? 1 : 0 }, start.props);
    this.bug.sit(this.anchor(start.bug));
  }
  private play(scene: LadybirdScene, line: number) {
    const timeline = gsap.timeline();
    const page = scenes.indexOf(scene);
    const lead = (ladybirdStory.pages[page].lines[line].lead ?? 0) / 1000;
    this.moves[scene][line]?.(timeline, lead);
    // The page's last line ends exactly where the next page begins.
    const next = scenes[page + 1];
    if (next && line === ladybirdStory.pages[page].lines.length - 1) {
      const start = starts[next];
      const end = timeline.duration();
      this.milo.to(timeline, { ...miloWhole, ...start.milo }, { duration: 0.25 }, end);
      if (start.mouse) this.mouse.to(timeline, { ...mouseWhole, ...start.mouse }, { duration: 0.25 }, end);
      timeline.to(
        this.p,
        { ...propsRest, ask: next === 'search' ? 1 : 0, ...start.props, duration: 0.25 },
        end,
      );
      timeline.call(
        () => {
          if (this.bug.sitsOn !== this.anchor(start.bug)) this.bug.sit(this.anchor(start.bug));
        },
        [],
        end + 0.25,
      );
    }
    return timeline;
  }

  // The moves of each line, in seconds from the moment the line is shown; `lead` is when
  // its voice starts. The times of the words inside a line were measured on its clip.
  private moves: Record<LadybirdScene, ((tl: gsap.core.Timeline, lead: number) => void)[]> = {
    nap: [
      tl => {
        this.M(tl, { earR: 14 }, { duration: 0.1, ease: 'power1.out' }, 1.1);
        this.M(tl, { earR: 0 }, spring(), 1.2);
      },
      // « Je dors. », in his sleep.
      tl => {
        tl.add(this.milo.talk(0.75), 0.15);
        this.M(tl, { headRot: 11, headY: 8 }, { duration: 0.5, ease: 'sine.inOut' }, 0.2);
        this.M(tl, { headRot: 9, headY: 7 }, { duration: 0.6, ease: 'sine.inOut' }, 0.8);
      },
    ],
    foot: [
      // The ladybird flies in and lands on his foot; the foot twitches and he wakes.
      tl => {
        this.bug.fly(tl, this.anchor('foot'), 0.15, { seconds: 2, hop: 26, weave: 16 });
        this.M(tl, { footL: -12, footLY: 5 }, { duration: 0.1, ease: 'power1.out' }, 2.2);
        this.M(tl, { footL: 0, footLY: 0 }, spring(0.5), 2.3);
        this.M(tl, { earL: -14 }, { duration: 0.1, ease: 'power1.out' }, 2.3);
        this.M(tl, { earL: 0 }, spring(), 2.4);
        this.P(tl, { zzz: 0 }, { duration: 0.25 }, 2.35);
        this.M(tl, { eyes: EYES.open, eyeOpen: 0.06 }, { duration: 0.01 }, 2.5);
        this.M(tl, { eyeOpen: 0.55 }, { duration: 0.25, ease: 'power1.out' }, 2.52);
        this.M(tl, { eyeOpen: 0.08 }, { duration: 0.08 }, 2.85);
        this.M(tl, { eyeOpen: 1 }, { duration: 0.2, ease: 'power1.out' }, 2.93);
        this.M(
          tl,
          { headRot: 0, headY: 0, lookY: 0, ...armsRest },
          { duration: 0.6, ease: 'power2.out' },
          2.5,
        );
      },
      // « Oh ! » at 0.27, « Sur mon pied ! » from 0.77 to 1.48.
      tl => {
        this.M(tl, lookFoot, { duration: 0.3, ease: 'power2.out' }, 0.06);
        this.M(
          tl,
          { mouth: MOUTH.oh, mouthOpen: 0.9, eyeOpen: 1.35, y: -12, sy: 1.05, sx: 0.97 },
          { duration: 0.14, ease: 'power2.out' },
          0.24,
        );
        this.M(
          tl,
          { armLX: 44, armLY: 222, armRX: 276, armRY: 222 },
          { duration: 0.16, ease: 'power2.out' },
          0.24,
        );
        this.M(tl, { y: 0, sy: 0.95, sx: 1.04 }, { duration: 0.12, ease: 'power2.in' }, 0.38);
        this.M(tl, { sy: 1, sx: 1 }, spring(), 0.5);
        this.M(tl, armsRest, { duration: 0.5 }, 0.55);
        this.M(tl, { mouth: MOUTH.smile, eyeOpen: 1.12 }, { duration: 0.2 }, 0.68);
        tl.add(this.milo.talk(0.7), 0.77);
        this.ring(tl, 'foot', 0.8);
        this.M(tl, { footL: -9 }, { duration: 0.12, ease: 'sine.inOut' }, 0.9);
        this.M(tl, { footL: 7 }, { duration: 0.14, ease: 'sine.inOut' }, 1.02);
        this.M(tl, { footL: -6 }, { duration: 0.14, ease: 'sine.inOut' }, 1.16);
        this.M(tl, { footL: 0 }, spring(0.35), 1.3);
        this.M(tl, { eyeOpen: 1 }, { duration: 0.3 }, 1.5);
      },
    ],
    belly: [
      // He reaches for his foot; the ladybird hops onto his tummy, and it tickles.
      // « Ha ha ha ! » from 0.3 to 0.8 of the clip, « Sur mon ventre ! » from 1.2 to 1.84.
      (tl, lead) => {
        this.P(tl, { ringFoot: 0 }, { duration: 0.2 }, 0);
        this.M(tl, { armLX: 98, armLY: 288, armLB: 14, headY: 8 }, { duration: 0.42 }, 0.02);
        this.bug.fly(tl, this.anchor('belly'), 0.36, { seconds: 0.9, hop: 50 });
        this.M(
          tl,
          { eyeOpen: 1.25, lookX: -0.25, lookY: 0.3, headRot: -2, headY: 2 },
          { duration: 0.35, ease: 'power2.out' },
          0.42,
        );
        this.M(
          tl,
          { armLX: miloRest.armLX, armLY: miloRest.armLY, armLB: miloRest.armLB },
          { duration: 0.5 },
          0.62,
        );
        this.M(tl, { ...lookBelly, eyeOpen: 1.1 }, { duration: 0.4 }, 0.95);
        this.M(tl, { sx: 1.035, sy: 0.97 }, { duration: 0.08 }, 1.27);
        this.M(tl, { sx: 1, sy: 1 }, spring(0.5), 1.35);
        const giggle = lead + 0.25;
        this.M(
          tl,
          {
            eyes: EYES.happy,
            mouth: MOUTH.laugh,
            armLX: 112,
            armLY: 262,
            armLB: -8,
            armRX: 208,
            armRY: 262,
            armRB: 8,
            headY: 0,
            lookY: 0.3,
          },
          { duration: 0.25, ease: 'power2.out' },
          giggle,
        );
        tl.add(this.milo.talk(0.5), lead + 0.3);
        // He shakes with laughter.
        tl.to(
          this.milo.s,
          { rot: 2.6, y: -3, duration: 0.085, ease: 'sine.inOut', repeat: 5, yoyo: true },
          giggle + 0.05,
        );
        this.M(tl, { rot: 0, y: 0 }, { duration: 0.25 }, giggle + 0.6);
        this.M(
          tl,
          { eyes: EYES.open, mouth: MOUTH.smile, ...armsRest, ...lookBelly, eyeOpen: 1.1 },
          {},
          lead + 1.0,
        );
        tl.add(this.milo.talk(0.65), lead + 1.2);
        this.ring(tl, 'belly', lead + 1.25);
        this.M(tl, { eyeOpen: 1 }, { duration: 0.3 }, lead + 1.85);
      },
    ],
    hand: [
      // He reaches for his tummy; the ladybird flies up and lands on the paw he raises.
      (tl, lead) => {
        this.P(tl, { ringBelly: 0 }, { duration: 0.2 }, 0);
        this.M(tl, { armRX: 182, armRY: 252, armRB: -16 }, { duration: 0.4 }, 0.02);
        this.bug.fly(tl, this.anchor('hand'), 0.33, { seconds: 1.05, hop: 66 });
        this.M(
          tl,
          { eyeOpen: 1.25, lookX: 0.3, lookY: -0.1, headY: 0 },
          { duration: 0.3, ease: 'power2.out' },
          0.42,
        );
        this.M(tl, handUp, { duration: 0.55, ease: 'power2.out' }, 0.5);
        this.M(tl, { ...lookHand, eyeOpen: 1.15 }, { duration: 0.45 }, 0.9);
        this.M(tl, { armRY: 186 }, { duration: 0.08 }, 1.38);
        this.M(tl, { armRY: 178 }, spring(), 1.46);
        tl.add(this.milo.talk(1), lead + 0.2);
        this.ring(tl, 'hand', lead + 0.25);
        this.M(tl, { eyeOpen: 1 }, { duration: 0.3 }, lead + 1);
      },
    ],
    nose: [
      // He brings his paw closer to look; the ladybird hops onto his nose and his eyes
      // cross. « Sur mon nez ! » from 0.27 to 0.85; then it tickles, and a sneeze builds.
      (tl, lead) => {
        this.P(tl, { ringHand: 0 }, { duration: 0.2 }, 0);
        this.M(tl, { armRX: 268, armRY: 166, lookX: 0.8, headRot: 4 }, { duration: 0.4 }, 0.02);
        this.bug.fly(tl, this.anchor('nose'), 0.42, { seconds: 0.8, hop: 34 });
        this.M(tl, { lookX: 0, lookY: 0.3, cross: 1, headRot: 0, eyeOpen: 1.2, brows: 1 }, {}, 0.85);
        this.M(
          tl,
          { armRX: miloRest.armRX, armRY: miloRest.armRY, armRB: miloRest.armRB, palmR: 0 },
          { duration: 0.6 },
          0.95,
        );
        this.M(tl, { headY: 4 }, { duration: 0.07 }, 1.22);
        this.M(tl, { headY: 0 }, spring(), 1.29);
        tl.add(this.milo.talk(0.6), lead + 0.27);
        this.ring(tl, 'nose', lead + 0.3);
        const tickle = lead + 1;
        this.P(tl, { ringNose: 0 }, { duration: 0.2 }, tickle);
        this.M(
          tl,
          {
            mouth: MOUTH.oh,
            mouthOpen: 0.35,
            eyeOpen: 0.7,
            headY: -5,
            lookY: -0.15,
            sy: 1.03,
            armLX: 64,
            armLY: 240,
            armRX: 256,
            armRY: 240,
          },
          { duration: 0.3, ease: 'power1.inOut' },
          tickle,
        );
        this.M(tl, { headY: -2, sy: 1.01 }, { duration: 0.15 }, tickle + 0.32);
        this.M(
          tl,
          {
            mouthOpen: 0.75,
            eyeOpen: 0.45,
            headY: -10,
            lookY: -0.4,
            sy: 1.06,
            sx: 0.97,
            armLX: 56,
            armLY: 226,
            armRX: 264,
            armRY: 226,
          },
          { duration: 0.4, ease: 'power1.inOut' },
          tickle + 0.5,
        );
      },
      // « Atchoum ! » starts at 0.27: the ladybird is blown up into the air and comes
      // down on his head, where he cannot see it.
      tl => {
        const sneeze = 0.27;
        this.M(
          tl,
          { mouthOpen: 1, eyeOpen: 0.3, headY: -13, lookY: -0.5, sy: 1.08 },
          { duration: 0.24, ease: 'power1.in' },
          0,
        );
        this.M(
          tl,
          {
            eyes: EYES.squeeze,
            headY: 16,
            lookY: 0.6,
            sy: 0.88,
            sx: 1.08,
            cross: 0,
            brows: 0,
            armLX: 34,
            armLY: 236,
            armRX: 286,
            armRY: 236,
          },
          { duration: 0.09, ease: 'power3.out' },
          sneeze,
        );
        tl.fromTo(
          this.p,
          { puff: 0 },
          { puff: 1, duration: 0.5, ease: 'power2.out', immediateRender: false },
          sneeze,
        );
        tl.set(this.p, { puff: 0 }, sneeze + 0.52);
        this.bug.fly(tl, this.anchor('head'), sneeze + 0.01, { seconds: 0.95, hop: 120, spin: 2 });
        this.M(tl, { sy: 1, sx: 1, headY: 0, lookY: 0 }, spring(0.6), sneeze + 0.14);
        this.M(tl, armsRest, { duration: 0.5 }, sneeze + 0.3);
        this.M(tl, { eyes: EYES.open, eyeOpen: 0.85, mouthOpen: 0.4 }, { duration: 0.2 }, sneeze + 0.55);
        // Dazed, he sways.
        this.M(tl, { rot: -2.5 }, { duration: 0.4, ease: 'sine.inOut' }, sneeze + 0.7);
        this.M(tl, { rot: 2.5 }, { duration: 0.45, ease: 'sine.inOut' }, sneeze + 1.1);
      },
      // « Oh ! » at 0.22; he sways further each way and tips over; « Milo tombe. » from
      // 1.65, once he is down.
      tl => {
        this.M(
          tl,
          { rot: -6, armLX: 40, armLY: 200, armRX: 270, armRY: 246, eyeOpen: 1.2, mouthOpen: 0.8 },
          { duration: 0.32, ease: 'sine.inOut' },
          0.05,
        );
        this.M(
          tl,
          { rot: 7, armLX: 52, armLY: 250, armRX: 284, armRY: 200 },
          { duration: 0.34, ease: 'sine.inOut' },
          0.37,
        );
        this.M(
          tl,
          { rot: -4, armLX: 40, armLY: 205, armRX: 270, armRY: 246 },
          { duration: 0.28, ease: 'sine.inOut' },
          0.71,
        );
        this.M(tl, { rot: 0 }, { duration: 0.2, ease: 'sine.in' }, 0.99);
        this.M(
          tl,
          { tip: 90, mouthOpen: 1, eyeOpen: 1.3, armLX: 44, armLY: 196, armRX: 276, armRY: 196 },
          { duration: 0.5, ease: 'power2.in' },
          1,
        );
        this.M(tl, { tip: 84 }, { duration: 0.12, ease: 'power1.out' }, 1.5);
        this.M(tl, { tip: 90 }, { duration: 0.14, ease: 'power1.in' }, 1.62);
        this.M(tl, { eyes: EYES.squeeze, mouthOpen: 0.5, ...armsRest }, { duration: 0.3 }, 1.52);
        this.P(tl, { stars: 1 }, { duration: 0.3 }, 1.6);
      },
    ],
    search: [
      // He gets up and shakes his head. « Où est la coccinelle ? »: paws open, he looks
      // to one side, then the other; then he looks where the ladybird has been.
      (tl, lead) => {
        this.P(tl, { stars: 0 }, { duration: 0.4 }, 0.1);
        this.M(tl, { tip: -5 }, { duration: 0.6 }, 0.15);
        this.M(tl, { tip: 0 }, { duration: 0.35, ease: 'sine.out' }, 0.75);
        this.M(tl, { eyes: EYES.open, eyeOpen: 0.9, mouth: MOUTH.sad, brows: 0.9 }, { duration: 0.2 }, 0.6);
        this.M(tl, { headX: -8 }, { duration: 0.11, ease: 'sine.inOut' }, 0.95);
        this.M(tl, { headX: 8 }, { duration: 0.16, ease: 'sine.inOut' }, 1.06);
        this.M(tl, { headX: -6 }, { duration: 0.14, ease: 'sine.inOut' }, 1.22);
        this.M(tl, { headX: 0 }, { duration: 0.14, ease: 'sine.inOut' }, 1.36);
        this.M(
          tl,
          {
            armLX: 52,
            armLY: 214,
            armLB: -4,
            armRX: 268,
            armRY: 214,
            armRB: 4,
            palmL: 1,
            palmR: 1,
            brows: 0.6,
            mouth: MOUTH.oh,
            eyeOpen: 1.1,
            lookX: -0.8,
            lookY: 0,
            headRot: -7,
          },
          { duration: 0.35, ease: 'back.out(1.4)' },
          lead - 0.1,
        );
        tl.add(this.milo.talk(WHERE_TALK), lead + 0.27);
        this.M(tl, { lookX: 0.8, headRot: 7 }, { duration: 0.4, ease: 'sine.inOut' }, lead + 0.7);
        this.M(
          tl,
          { ...armsRest, lookX: 0, headRot: 0, brows: 0.9, mouth: MOUTH.sad, eyeOpen: 0.95 },
          { duration: 0.4 },
          lead + 0.27 + WHERE_TALK + 0.1,
        );
      },
      tl => this.search(tl, 'foot', 0),
      tl => this.search(tl, 'belly', 0),
      tl => {
        this.search(tl, 'hand', 0);
        // Nowhere: he sinks a little.
        this.M(tl, { ...sad, lookX: 0, headRot: 0, eyeOpen: 1 }, { duration: 0.5 }, 1.6);
      },
    ],
    mouse: [
      // She walks in during the narrator's line and a little after; he sees her come.
      tl => {
        this.mouse.walkIn(tl, mouseSteps, 2.05, 0.05);
        this.M(
          tl,
          {
            lookX: 0.95,
            lookY: 0.05,
            headRot: 5,
            headY: 0,
            sy: 1,
            brows: 0,
            eyeOpen: 1.2,
            mouth: MOUTH.oh,
            mouthOpen: 0.45,
            earL: -5,
            earR: 6,
          },
          { duration: 0.4, ease: 'power2.out' },
          1,
        );
        this.M(tl, { mouth: MOUTH.smile, eyeOpen: 1.05, earL: 0, earR: 0 }, { duration: 0.3 }, 1.9);
      },
      // « Montre-moi la coccinelle ! », from 0.26: he holds out both paws to her.
      tl => {
        this.M(
          tl,
          {
            rot: 4,
            armLX: 52,
            armLY: 214,
            armLB: -4,
            armRX: 268,
            armRY: 214,
            armRB: 4,
            palmL: 1,
            palmR: 1,
            brows: 0.6,
          },
          { duration: 0.3, ease: 'back.out(1.6)' },
          0.1,
        );
        tl.add(this.milo.talk(1.45), 0.26);
        this.M(tl, { y: -5 }, { duration: 0.1, ease: 'power1.out' }, 0.3);
        this.M(tl, { y: 0 }, { duration: 0.25, ease: 'bounce.out' }, 0.4);
        this.O(tl, { headRot: -7 }, { duration: 0.3 }, 0.3);
        this.M(tl, { ...armsRest, rot: 0, brows: 0 }, { duration: 0.45 }, 1.62);
      },
      // « Ici ! » at once: she hops and points. « Sur ta tête ! » from 0.75: the ring,
      // and he looks up.
      tl => {
        this.hop(tl, 0);
        this.O(tl, mousePointing, { duration: 0.22, ease: 'back.out(2)' }, 0.02);
        tl.add(this.mouse.talk(0.5), 0);
        tl.add(this.mouse.talk(0.85), 0.75);
        this.O(tl, { armNX: -9, armNY: 31 }, { duration: 0.1 }, 0.8);
        this.O(tl, { armNX: -4, armNY: 38 }, { duration: 0.14 }, 0.9);
        this.O(tl, { armNX: -9, armNY: 31 }, { duration: 0.1 }, 1.15);
        this.O(tl, { armNX: -4, armNY: 38 }, { duration: 0.14 }, 1.25);
        this.ring(tl, 'head', 0.8);
        this.M(
          tl,
          { ...lookUp, eyeOpen: 1.3, headRot: 0, mouth: MOUTH.oh, mouthOpen: 0.6, brows: 0.5 },
          { duration: 0.3, ease: 'power2.out' },
          0.85,
        );
        this.bug.flutter(tl, 1, 0.4);
        this.M(tl, { mouth: MOUTH.smile, eyeOpen: 1.15, brows: 0 }, { duration: 0.3 }, 1.5);
      },
    ],
    flower: [
      // Milo bows his head to her and she holds up her hand: the ladybird flies onto it.
      // She shows it as the narrator ends, then carries it down to the flower and lets
      // it walk off her hand.
      tl => {
        this.P(tl, { ringHead: 0 }, { duration: 0.2 }, 0);
        this.O(
          tl,
          { armNX: -6, armNY: 40, armNB: -24, rot: -6, y: -3, headRot: 8, eyes: MOUSE_EYES.open },
          { duration: 0.4, ease: 'power2.out' },
          0.02,
        );
        this.M(
          tl,
          { rot: 5, headRot: 14, headX: 8, lookX: 0.75, lookY: -0.2, cross: 0, eyeOpen: 1.05 },
          { duration: 0.45 },
          0.02,
        );
        this.bug.fly(tl, this.anchor('paw'), 0.4, { seconds: 1, hop: 34 });
        this.M(tl, { rot: 0, headRot: 5, headX: 0, lookX: 0.95, lookY: 0.2 }, { duration: 0.5 }, 1);
        this.O(tl, { armNY: 46 }, { duration: 0.08 }, 1.4);
        this.O(
          tl,
          { armNX: -3, armNY: 30, rot: 0, y: 0, headRot: 10, eyes: MOUSE_EYES.happy },
          { duration: 0.4, ease: 'back.out(1.8)' },
          1.5,
        );
        this.O(
          tl,
          { armNX: 14, armNY: 84, armNB: -8, rot: -10, headRot: -6, eyes: MOUSE_EYES.open },
          { duration: 0.45 },
          2.05,
        );
        this.O(tl, { armNX: 17, armNY: 86, armNB: -4, rot: -16, headRot: -10 }, { duration: 0.35 }, 2.5);
        this.M(tl, { lookY: 0.7, headY: 3 }, { duration: 0.6 }, 2.1);
        this.bug.fly(tl, this.anchor('flower'), 2.95, { seconds: 0.38, hop: 12 });
        tl.to(this.p, { flower: -8, duration: 0.1, ease: 'power1.out' }, 3.33);
        tl.to(this.p, { flower: 0, duration: 0.9, ease: 'elastic.out(1.3, 0.3)' }, 3.43);
        this.O(
          tl,
          {
            armNX: mouseRest.armNX,
            armNY: mouseRest.armNY,
            armNB: mouseRest.armNB,
            rot: 0,
            headRot: 0,
            eyes: MOUSE_EYES.happy,
          },
          { duration: 0.45 },
          3.38,
        );
        this.M(tl, { eyes: EYES.happy, lookY: 0.3, headY: 0 }, { duration: 0.3 }, 3.5);
      },
      // « Merci ! »: he waves, she waves back, and the ladybird beats its wings.
      tl => {
        this.M(
          tl,
          { ...handUp, eyes: EYES.happy, mouth: MOUTH.laugh, lookX: 0.6, lookY: 0, headRot: 4, headY: 0 },
          { duration: 0.3, ease: 'back.out(1.5)' },
          0.05,
        );
        tl.add(this.milo.talk(0.7), 0.25);
        tl.to(
          this.milo.s,
          { armRX: 297, headRot: 8, duration: 0.17, ease: 'sine.inOut', repeat: 5, yoyo: true },
          0.4,
        );
        this.hop(tl, 0.45);
        this.O(tl, { armNX: -2, armNY: 40, armNB: -24 }, { duration: 0.25, ease: 'back.out(2)' }, 0.5);
        tl.to(this.mouse.s, { armNX: -10, duration: 0.15, ease: 'sine.inOut', repeat: 5, yoyo: true }, 0.8);
        this.bug.flutter(tl, 0.7, 0.7);
        tl.to(this.p, { flower: 5, duration: 0.25, ease: 'sine.inOut', repeat: 3, yoyo: true }, 0.7);
        this.M(tl, { mouth: MOUTH.smile }, { duration: 0.2 }, 1.65);
      },
    ],
  };

  // Shorthands: a move of Milo's, of the mouse's, of the props.
  private M(tl: gsap.core.Timeline, pose: MiloPose, vars: gsap.TweenVars, at: number) {
    this.milo.to(tl, pose, vars, at);
  }
  private O(tl: gsap.core.Timeline, pose: MousePose, vars: gsap.TweenVars, at: number) {
    this.mouse.to(tl, pose, vars, at);
  }
  private P(tl: gsap.core.Timeline, props: Partial<Props>, vars: gsap.TweenVars, at: number) {
    tl.to(this.p, { ...props, ...vars }, at);
  }
  private ring(tl: gsap.core.Timeline, part: RingPart, at: number) {
    tl.to(this.p, { [ringKey(part)]: 1, ...pop }, at);
  }
  private hop(tl: gsap.core.Timeline, at: number) {
    this.O(tl, { y: -12, sy: 1.06 }, { duration: 0.14, ease: 'power2.out' }, at);
    this.O(tl, { y: 0, sy: 0.94 }, { duration: 0.14, ease: 'power2.in' }, at + 0.14);
    this.O(tl, { sy: 1 }, spring(0.3), at + 0.28);
  }
  // « Mon pied ? Non. »: he looks at a part, its ring asks, and at « Non. » (1.1 into
  // the clip) he shakes his head. On his head the ladybird beats its wings: here I am!
  private search(tl: gsap.core.Timeline, part: 'foot' | 'belly' | 'hand', voice: number) {
    const look = voice + 0.08;
    const no = voice + 1.05;
    if (part === 'foot') {
      this.M(tl, { ...lookFoot, footLY: 14, footL: -10 }, { duration: 0.3, ease: 'power2.out' }, look);
      this.M(tl, { footL: 8 }, { duration: 0.15, ease: 'sine.inOut' }, look + 0.4);
      this.M(tl, { footL: -8 }, { duration: 0.15, ease: 'sine.inOut' }, look + 0.55);
      this.M(tl, { footLY: 0, footL: 0 }, { duration: 0.3 }, no + 0.3);
    } else if (part === 'belly') {
      this.M(
        tl,
        { ...lookBelly, armLX: 50, armLY: 232, armRX: 270, armRY: 232 },
        { duration: 0.3, ease: 'power2.out' },
        look,
      );
      this.M(tl, armsRest, { duration: 0.35 }, no + 0.3);
    } else {
      this.M(tl, { ...lookHand, ...handUp }, { duration: 0.35, ease: 'power2.out' }, look);
      this.M(tl, armsRest, { duration: 0.4 }, no + 0.3);
    }
    this.ring(tl, part, voice + 0.3);
    // Without animation: he is looking at it, and its ring asks.
    tl.addLabel('still', voice + 0.95);
    tl.add(this.milo.talk(0.5), voice + 0.27);
    tl.add(this.milo.talk(0.2), voice + 1.1);
    this.M(tl, { headX: -8 }, { duration: 0.1, ease: 'sine.inOut' }, no);
    this.M(tl, { headX: 8 }, { duration: 0.15, ease: 'sine.inOut' }, no + 0.1);
    this.M(tl, { headX: -6 }, { duration: 0.13, ease: 'sine.inOut' }, no + 0.25);
    this.M(tl, { headX: 0 }, { duration: 0.13, ease: 'sine.inOut' }, no + 0.38);
    this.bug.flutter(tl, no + 0.1, 0.3);
    this.P(tl, { [ringKey(part)]: 0 }, { duration: 0.2 }, no + 0.35);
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
  // Once a frame: the puppets take their pose, then everything that follows them is
  // put where they are.
  private tick = () => {
    const screen = this.svg.getScreenCTM();
    if (!screen) return;
    this.inverse = screen.inverse();
    const time = this.still ? 0 : gsap.ticker.time;
    const { p, milo, mouse } = this;
    milo.render();
    mouse.render(time);
    const fall = milo.s.tip / 90;
    const miloShadow = this.part('miloShadow');
    miloShadow.setAttribute('cx', String(miloAt.x + (160 + fall * 190) * miloScale));
    miloShadow.setAttribute('rx', String(96 + fall * 44));
    this.part('mouseShadow').setAttribute('cx', String(mouseAt.x + (76 + mouse.s.x) * mouseScale));
    this.part('flowerHead').setAttribute(
      'transform',
      `rotate(${(p.flower + (this.still ? 0 : 1.6 * Math.sin(time * 1.1))).toFixed(2)})`,
    );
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
    const head = this.place(milo.anchor('head'));
    this.part('zzz').setAttribute('transform', `translate(${head.x.toFixed(1)} ${head.y.toFixed(1)})`);
    this.part('zzz').setAttribute('opacity', String(p.zzz));
    [0, 1, 2].forEach(index => {
      const rise = ((this.still ? 0.4 : time * 0.4) + index / 3) % 1;
      const letter = this.part(`zzz-${index}`);
      letter.setAttribute('transform', `translate(${(rise * 16).toFixed(1)} ${(-rise * 30).toFixed(1)})`);
      letter.setAttribute('opacity', String(this.still ? 1 : Math.sin(Math.PI * rise).toFixed(2)));
    });
    const face = this.place(milo.anchor('ring-head'));
    this.part('stars').setAttribute('opacity', String(p.stars));
    [0, 1, 2].forEach(index => {
      const turn = (this.still ? 0.6 : time * 2.4) + (index * Math.PI * 2) / 3;
      const depth = 1.25 + 0.3 * Math.sin(turn);
      this.part(`star-${index}`).setAttribute(
        'transform',
        `translate(${(face.x + 58 * Math.cos(turn)).toFixed(1)} ${(face.y - 100 + 14 * Math.sin(turn)).toFixed(1)}) scale(${depth.toFixed(2)})`,
      );
    });
    const nose = this.place(milo.anchor('ring-nose'));
    const puff = this.part('puff');
    puff.setAttribute('opacity', String(p.puff <= 0 || p.puff >= 1 ? 0 : (1 - p.puff).toFixed(2)));
    puff.setAttribute(
      'transform',
      `translate(${nose.x.toFixed(1)} ${nose.y.toFixed(1)}) scale(${(miloScale * (0.5 + p.puff)).toFixed(2)})`,
    );
    this.bug.render(this.place, time);
  };
}

function Ring({ part }: { part: RingPart }) {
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

// One picture of the story: a page, and the line being said on it.
export function LadybirdPicture({
  scene,
  line,
  run = 0,
}: {
  scene: LadybirdScene;
  line: number;
  run?: number;
}) {
  const svg = useRef<SVGSVGElement>(null);
  const stage = useRef<Stage | null>(null);
  useLayoutEffect(() => {
    const made = new Stage(svg.current!);
    stage.current = made;
    return () => {
      made.destroy();
      stage.current = null;
    };
  }, []);
  useLayoutEffect(() => stage.current?.show(scene, line, run), [scene, line, run]);
  return (
    <div className="story-scene-frame">
      <svg ref={svg} viewBox="-80 0 800 400" role="img" aria-label={sceneLabels[scene]}>
        <Garden apple={false}>
          <ellipse data-s="miloShadow" cy={grass + 1} ry="8" fill="#65885C" opacity=".35" />
          <g data-s="milo" transform={`translate(${miloAt.x} ${miloAt.y.toFixed(2)}) scale(${miloScale})`}>
            <MiloPuppet />
          </g>
          <ellipse data-s="mouseShadow" cy={grass + 1} rx="34" ry="5" fill="#65885C" opacity=".4" />
          <g
            data-s="mouse"
            transform={`translate(${mouseAt.x} ${mouseAt.y.toFixed(2)}) scale(${mouseScale})`}
          >
            <MousePuppet />
          </g>
          <g transform={`translate(${flowerAt.x} ${flowerAt.y})`}>
            <g data-s="flowerHead">
              <path d="M0 0q-3-26 0-52" fill="none" stroke="#5f9160" strokeWidth="4" strokeLinecap="round" />
              <path d="M0-16q-13-2-18-13 13 0 18 13Z" fill="#5f9160" />
              <g transform="translate(0 -54)">
                {[0, 60, 120, 180, 240, 300].map(turn => (
                  <ellipse key={turn} cy="-10" rx="6" ry="10" fill="#fffdf6" transform={`rotate(${turn})`} />
                ))}
                <circle r="6.5" fill="#f8d767" />
                <g data-anchor="flower" transform="translate(2 -13)" />
              </g>
            </g>
          </g>
          <g data-s="zzz" fill="#365878" fontFamily="Delius, cursive" fontWeight="700" opacity="0">
            <text data-s="zzz-0" x="62" y="26" fontSize="30">
              Z
            </text>
            <text data-s="zzz-1" x="84" y="2" fontSize="23">
              z
            </text>
            <text data-s="zzz-2" x="100" y="-18" fontSize="17">
              z
            </text>
          </g>
          <g
            data-s="stars"
            fill="#F2B640"
            stroke="#C98A1C"
            strokeWidth="2"
            strokeLinejoin="round"
            opacity="0"
          >
            {[0, 1, 2].map(index => (
              <path
                key={index}
                data-s={`star-${index}`}
                d="M0-11 3.5-3.5 11 0 3.5 3.5 0 11-3.5 3.5-11 0-3.5-3.5Z"
              />
            ))}
          </g>
          <path
            data-s="puff"
            d="M-44 42l-22 10m24 2-16 20m98-32 22 10m-24 2 16 20"
            fill="none"
            stroke="#fffdf6"
            strokeWidth="7"
            strokeLinecap="round"
            opacity="0"
          />
          {ringParts.map(part => (
            <Ring key={part} part={part} />
          ))}
          <g data-anchor="sky" transform="translate(790 -40)" />
          <g data-s="bug">
            <BugPuppet />
          </g>
        </Garden>
      </svg>
    </div>
  );
}

export function LadybirdStory({ onHome }: { onHome: () => void }) {
  const { title, pages } = ladybirdStory;
  return (
    <StoryPlayer
      title={title}
      contentId={ladybirdStory.id}
      pages={pages}
      scene={(page, line, run) => <LadybirdPicture scene={pages[page].scene} line={line} run={run} />}
      onHome={onHome}
    />
  );
}
