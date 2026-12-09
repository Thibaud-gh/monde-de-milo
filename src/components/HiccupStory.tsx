import gsap from 'gsap';
import { useLayoutEffect, useRef } from 'react';
import { hiccupStory, hiccupVoice, talkTime, type HiccupScene } from '../content/hiccupStory';
import { Garden, miloScale as appleStoryMilo } from './GardenStory';
import { armsRest } from './ladybirdParts';
import { EYES, MOUTH, MiloPuppet, MiloRig, miloWhole, type MiloPose } from './rig/MiloRig';
import { MOUSE_EYES, MousePuppet, MouseRig, mouseRest, mouseWhole, type MousePose } from './rig/MouseRig';
import { StoryPlayer } from './StoryPlayer';

// « Hic ! », played by puppets on the pattern of « Sur mon nez ! » (LadybirdStory.tsx):
// Milo and the mouse are drawn once and stay on the picture, a `Stage` adds each line's
// moves to a timeline, every move starts from wherever the puppet is, and each page ends
// in the pose the next one starts from.
//
// What the rigs do not draw is done here, around them: the mouse's ears flick and droop
// and her mouth turns down (her ears and mouth are parts of her drawing the rig leaves
// alone), each hiccup pops a « hic ! » bubble over her head with lines around her, and a
// « ? » rises beside Milo when he listens for the next hiccup. Milo falls to the left,
// away from her, about his left foot (`tipX`).
//
// The gestures are the poses of the chapter's games (rig/touchActs.ts), copied here so
// that the story keeps its own.

const sceneLabels: Record<HiccupScene, string> = {
  arrive: 'Dans le jardin, la souris arrive près de Milo ; elle fait « hic ! » et sursaute',
  arms: 'Milo dit à la souris de lever les bras ; elle lève les bras, puis fait encore « hic ! »',
  nose: 'Milo dit à la souris de toucher son nez ; elle touche son nez, puis fait encore « hic ! »',
  head: 'Milo dit à la souris de baisser la tête ; elle baisse la tête, fait encore « hic ! » et devient triste',
  foot: 'La souris a une idée : elle dit à Milo de toucher son pied, et Milo se penche pour toucher son pied',
  fall: 'Penché sur un pied, Milo lève les bras, vacille et tombe dans l’herbe',
  laugh:
    'La souris rit très fort ; Milo se relève et écoute, la main sur l’oreille : plus de hoquet ! La souris saute de joie',
  thanks: 'La souris remercie Milo en faisant coucou ; Milo lui fait coucou aussi',
};

// Milo stands left of the middle, drawn as large as in « Sur mon nez ! », so that there is
// room on his left to fall; the mouse stands on his right, facing him. Both stand on the
// grass line.
const grass = 372;
const miloScale = 250 / 320;
const miloAt = { x: 190, y: grass - 346 * miloScale };
const mouseScale = 0.967;
const mouseAt = { x: 462, y: grass - 148 * mouseScale };
// How far off the picture she waits, in her own units, and how many steps bring her in.
const mouseAway = 300;
const mouseSteps = 13;
// The point on the ground he falls over about, in his own box: his left foot's outer edge.
const fallX = 40;

// What is on the picture besides the puppets, as numbers the timelines move.
const propsRest = {
  // The « hic ! » bubble, 0 to 1 as it pops, rises and fades; 0 again once it has gone.
  hic: 0,
  // The lines around the mouse as she jolts, 0 to 1.
  jolt: 0,
  // The mouse's ears, turned about where they meet her head (up and in: positive left,
  // negative right), and lifted.
  earL: 0,
  earR: 0,
  earY: 0,
  // Her mouth turned down, 0 to 1.
  frown: 0,
  // The « ? » beside Milo's head.
  ask: 0,
  // The stars over Milo's head once he has fallen.
  stars: 0,
};
type Props = typeof propsRest;
const sadProps: Partial<Props> = { earL: -42, earR: 42, earY: 4, frown: 1 };

// ---------- Poses ----------

// Milo: looking at her, giving an order (his paw held out to her), startled.
const miloWatch: MiloPose = { lookX: 0.7, headRot: 4 };
const miloOrder: MiloPose = {
  armRX: 300,
  armRY: 196,
  armRB: -10,
  palmR: 1,
  lookX: 0.8,
  headRot: 5,
  brows: 0.3,
};
const miloStartled: MiloPose = { eyeOpen: 1.4, mouth: MOUTH.oh, mouthOpen: 0.8, brows: 0.8 };
const miloSad: MiloPose = { mouth: MOUTH.sad, brows: 1, sy: 0.97, headY: 6, lookX: 0.6, lookY: 0.35 };
// Bent over his right foot (on the screen, near her), his paw on it, as in the game.
const miloBent: MiloPose = {
  ...armsRest,
  armRX: 224,
  armRY: 300,
  armRB: 18,
  palmR: 0,
  sy: 0.82,
  sx: 1.06,
  rot: 8,
  headY: 16,
  lookY: 1,
  lookX: 0.5,
  headRot: 0,
  footRY: 8,
  footR: -6,
  mouth: MOUTH.smile,
  brows: 0,
};
const miloArmsUp: MiloPose = {
  armLX: 40,
  armLY: 22,
  armLB: -22,
  palmL: 1,
  armRX: 280,
  armRY: 22,
  armRB: 22,
  palmR: 1,
};
const miloFallen: MiloPose = {
  ...armsRest,
  tip: -90,
  tipX: fallX,
  eyes: EYES.squeeze,
  mouth: MOUTH.oh,
  mouthOpen: 0.5,
};
// Listening for the next hiccup: leaning to her, his paw cupped behind his ear.
const miloListen: MiloPose = {
  rot: 4,
  headRot: 10,
  armRX: 270,
  armRY: 90,
  armRB: 26,
  palmR: 1,
  lookX: 0.65,
  lookY: -0.35,
  brows: 0.5,
  eyeOpen: 1.1,
  mouth: MOUTH.oh,
  mouthOpen: 0.3,
};
const miloPat: MiloPose = {
  ...armsRest,
  armRX: 318,
  armRY: 162,
  armRB: -10,
  palmR: 0,
  lookX: 0.9,
  lookY: 0.7,
  headRot: 10,
  headY: 4,
  eyes: EYES.happy,
};
const miloHappy: MiloPose = { eyes: EYES.happy, mouth: MOUTH.smile, lookX: 0.6, headRot: 4 };

// The mouse (she faces left, towards Milo).
const mouseArmsUp: MousePose = { armNX: -12, armNY: 18, armNB: -26, armFX: 128, armFY: 12, armFB: 14 };
const mouseNose: MousePose = { armNX: 17, armNY: 63, armNB: -18, headRot: -3 };
const mouseHeadDown: MousePose = { headRot: -24, headY: 5 };
const mouseArmsRest: MousePose = {
  armNX: mouseRest.armNX,
  armNY: mouseRest.armNY,
  armNB: mouseRest.armNB,
  armFX: mouseRest.armFX,
  armFY: mouseRest.armFY,
  armFB: mouseRest.armFB,
};
const mouseSad: MousePose = { ...mouseArmsRest, headRot: -10, headY: 3, sy: 0.96, eyeOpen: 0.8, tail: 22 };
// Pointing at Milo, at his foot, and up.
const mousePoint: MousePose = { armNX: -4, armNY: 80, armNB: -10, headRot: 4, eyes: MOUSE_EYES.happy };
const mousePointFoot: MousePose = { armNX: 0, armNY: 114, armNB: -10, headRot: -6, rot: -6 };
const mousePointUp: MousePose = { armNX: -6, armNY: 34, armNB: -24, headRot: 8, rot: 0 };
// Her paws flung up beside her face, as he falls.
const mouseGasp: MousePose = {
  armNX: 8,
  armNY: 52,
  armNB: -20,
  armFX: 122,
  armFY: 50,
  armFB: 14,
  eyes: MOUSE_EYES.open,
  eyeOpen: 1.35,
  rot: 0,
  headRot: 0,
};
// Laughing: pointing at him, her other paw on her tummy (as in « Jacques a dit »).
const mouseLaugh: MousePose = {
  armNX: -6,
  armNY: 86,
  armNB: -4,
  armFX: 70,
  armFY: 116,
  armFB: 6,
  eyes: MOUSE_EYES.happy,
  headRot: 8,
};
// The end: she hugs him round the middle (`hugX` is where she stands then, in her units),
// and he pats her head.
const hugX = -90;
const mouseHug: MousePose = {
  armNX: 0,
  armNY: 100,
  armNB: -10,
  armFX: 24,
  armFY: 106,
  armFB: -8,
  headRot: -4,
  rot: -8,
  eyes: MOUSE_EYES.happy,
};
const mouseCheer: MousePose = { ...mouseArmsUp, eyes: MOUSE_EYES.happy, headRot: 6, tail: -20 };

// How each page begins: where the page before it ends.
type Start = { milo: MiloPose; mouse?: MousePose; props?: Partial<Props> };
const starts: Record<HiccupScene, Start> = {
  arrive: { milo: { lookX: 0.5, headRot: 3 } },
  arms: { milo: miloWatch, mouse: {} },
  nose: { milo: miloWatch, mouse: {} },
  head: { milo: miloWatch, mouse: {} },
  foot: { milo: { ...miloSad, lookX: 0.7 }, mouse: mouseSad, props: sadProps },
  fall: { milo: miloBent, mouse: { ...mousePointFoot, eyes: MOUSE_EYES.happy } },
  laugh: { milo: miloFallen, mouse: mouseGasp, props: { stars: 1 } },
  thanks: { milo: { ...miloHappy, ...miloArmsUp }, mouse: mouseCheer },
};
const scenes = hiccupStory.pages.map(page => page.scene);

const spring = (seconds = 0.45) => ({ duration: seconds, ease: 'elastic.out(1.1, 0.4)' });
// A clip's voice: where it starts, how long the mouth moves, where its second sentence is.
const voice = (clip: string) => ({ ...hiccupVoice[clip], length: talkTime(clip) });

class Stage {
  private svg: SVGSVGElement;
  private milo: MiloRig;
  private mouse: MouseRig;
  private p: Props = { ...propsRest };
  private parts = new Map<string, SVGElement>();
  private ears: { left: SVGElement[]; right: SVGElement[] };
  private mouth: SVGElement;
  private scene?: HiccupScene;
  private line = -1;
  private run = 0;
  private timeline?: gsap.core.Timeline;
  private idle: (gsap.core.Tween | gsap.core.Timeline)[] = [];
  private inverse!: DOMMatrix;
  // Without animation each line shows where it ends, or its best moment, and nothing
  // moves on its own.
  private still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  constructor(svg: SVGSVGElement) {
    this.svg = svg;
    svg.querySelectorAll<SVGElement>('[data-s]').forEach(el => this.parts.set(el.dataset.s!, el));
    const mouse = this.part('mouse');
    this.milo = new MiloRig(this.part('milo'));
    this.mouse = new MouseRig(mouse);
    // Her ears are two circles each (the ear and its pink inside), at x 43 and x 91.
    this.ears = {
      left: [...mouse.querySelectorAll<SVGElement>('circle[cx="43"]')],
      right: [...mouse.querySelectorAll<SVGElement>('circle[cx="91"]')],
    };
    this.mouth = mouse.querySelector<SVGElement>('[data-p="mouth"]')!;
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
    gsap.killTweensOf([this.milo.s, this.mouse.s, this.p]);
  }

  // Show a line of a page. Going on to the next line, the picture carries on from where
  // it is; anything else (another page, the page told again: another `run`) starts the
  // page afresh.
  show(scene: HiccupScene, line: number, run: number) {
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
  private enter(scene: HiccupScene) {
    this.timeline?.kill();
    this.timeline = undefined;
    const start = starts[scene];
    this.milo.set({ ...miloWhole, talk: 0, ...start.milo });
    this.mouse.set({ ...mouseWhole, talk: 0, x: mouseAway, ...start.mouse });
    if (start.mouse) this.mouse.set({ x: 0 });
    gsap.killTweensOf(this.p);
    Object.assign(this.p, propsRest, start.props);
  }
  private play(scene: HiccupScene, line: number) {
    const timeline = gsap.timeline();
    const page = scenes.indexOf(scene);
    const spoken = hiccupStory.pages[page].lines[line];
    const lead = (spoken.lead ?? 0) / 1000;
    this.moves[scene][line]?.(timeline, lead, voice(spoken.clip));
    // The page's last line ends exactly where the next page begins.
    const next = scenes[page + 1];
    if (next && line === hiccupStory.pages[page].lines.length - 1) {
      const start = starts[next];
      const end = timeline.duration();
      this.milo.to(timeline, { ...miloWhole, ...start.milo }, { duration: 0.3 }, end);
      if (start.mouse) this.mouse.to(timeline, { ...mouseWhole, ...start.mouse }, { duration: 0.3 }, end);
      timeline.to(this.p, { ...propsRest, ...start.props, duration: 0.3 }, end);
    }
    return timeline;
  }

  // The moves of each line, in seconds from the moment the line is shown: `lead` is the
  // silence before its voice, `v` the times of its voice (content/hiccupStory.ts).
  private moves: Record<
    HiccupScene,
    ((tl: gsap.core.Timeline, lead: number, v: ReturnType<typeof voice>) => void)[]
  > = {
    arrive: [
      // She walks in during the narrator's line; he turns to see her come.
      tl => {
        this.mouse.walkIn(tl, mouseSteps, 2.2, 0.1);
        this.M(tl, { lookX: 0.8, headRot: 5, eyeOpen: 1.1 }, { duration: 0.5 }, 1);
        this.M(tl, { eyeOpen: 1 }, { duration: 0.3 }, 2.4);
      },
      // « Hic ! »: she jumps, and so does he.
      (tl, _lead, v) => {
        this.hic(tl, v.at);
        this.M(
          tl,
          { ...miloStartled, y: -10, sy: 1.04 },
          { duration: 0.12, ease: 'power2.out' },
          v.at + 0.06,
        );
        this.M(tl, { y: 0, sy: 1 }, spring(0.5), v.at + 0.18);
        this.M(tl, { eyeOpen: 1.15, mouthOpen: 0.4, headRot: 9, brows: 0.5 }, { duration: 0.4 }, v.at + 0.6);
      },
      // « Oh ! La souris a le hoquet. »: she puts her paw to her mouth, a little ashamed;
      // he smiles at her.
      (tl, _lead, v) => {
        this.O(tl, { armNX: 34, armNY: 74, armNB: -14, headRot: -5 }, { duration: 0.3 }, v.at);
        this.P(tl, { earL: -12, earR: 12 }, { duration: 0.4 }, v.at);
        this.O(tl, { eyes: MOUSE_EYES.happy }, {}, v.at + 0.4);
        this.M(
          tl,
          { ...miloWatch, mouth: MOUTH.smile, brows: 0.3, eyeOpen: 1 },
          { duration: 0.4 },
          v.then! + 0.2,
        );
        this.O(
          tl,
          { ...mouseArmsRest, headRot: 0, eyes: MOUSE_EYES.open },
          { duration: 0.4 },
          v.at + v.length,
        );
        this.P(tl, { earL: 0, earR: 0 }, { duration: 0.4 }, v.at + v.length);
      },
    ],
    arms: [
      (tl, _lead, v) => this.order(tl, 'up', v),
      // « Je lève les bras ! »: up they go, and she is proud of it.
      (tl, _lead, v) => {
        this.O(tl, { ...mouseArmsUp, tail: -12 }, { duration: 0.45, ease: 'back.out(1.6)' }, v.at + 0.2);
        tl.add(this.mouse.talk(v.length), v.at);
        this.hop(tl, v.at + 0.25, 8);
        this.O(tl, { eyes: MOUSE_EYES.happy }, {}, v.at + 0.6);
        this.M(tl, { eyes: EYES.happy, mouth: MOUTH.smile, armRX: 248, armRY: 254 }, { duration: 0.4 }, 0.2);
        tl.addLabel('still', v.at + 0.8);
      },
      // A beat, and « Hic ! »: her arms jerk up, then flop down.
      (tl, lead, v) => {
        this.O(tl, { eyes: MOUSE_EYES.open, headRot: 6 }, { duration: 0.3 }, 0.2);
        this.M(tl, { eyes: EYES.open, eyeOpen: 1.1, brows: 0.2 }, { duration: 0.2 }, 0.3);
        const at = lead + v.at;
        this.hic(tl, at, { armNY: 4, armFY: -2 });
        this.flop(tl, at + 0.55);
        this.dismay(tl, at + 0.08);
      },
    ],
    nose: [
      (tl, _lead, v) => this.order(tl, 'point', v),
      // « Je touche mon nez ! »: her paw goes to the tip of her snout and taps it twice.
      (tl, _lead, v) => {
        this.O(tl, mouseNose, { duration: 0.45, ease: 'power2.inOut' }, v.at);
        tl.add(this.mouse.talk(v.length), v.at);
        for (let i = 0; i < 2; i++) {
          const t = v.at + 0.55 + i * 0.3;
          this.O(tl, { armNX: 23, armNY: 66 }, { duration: 0.14, ease: 'power2.out' }, t);
          this.O(tl, { armNX: 17, armNY: 63 }, { duration: 0.12, ease: 'power3.in' }, t + 0.14);
          this.O(tl, { eyeOpen: 0.3 }, { duration: 0.06 }, t + 0.24);
          this.O(tl, { eyeOpen: 1 }, { duration: 0.12 }, t + 0.3);
        }
        this.M(tl, { eyes: EYES.happy, armRX: 248, armRY: 254, palmR: 0 }, { duration: 0.4 }, 0.2);
        tl.addLabel('still', v.at + 0.6);
      },
      // « Hic ! »: the jolt knocks her paw off her nose.
      (tl, lead, v) => {
        this.O(tl, { headRot: 4 }, { duration: 0.3 }, 0.2);
        this.M(tl, { eyes: EYES.open, eyeOpen: 1.1 }, { duration: 0.2 }, 0.3);
        const at = lead + v.at;
        this.hic(tl, at, { armNX: 30, armNY: 44 });
        this.flop(tl, at + 0.55);
        this.dismay(tl, at + 0.08);
      },
    ],
    head: [
      (tl, _lead, v) => this.order(tl, 'down', v),
      // « Je baisse la tête ! »: she bows her head and shuts her eyes, trying hard.
      (tl, _lead, v) => {
        this.O(tl, { ...mouseHeadDown, sy: 0.97 }, { duration: 0.5, ease: 'power2.inOut' }, v.at + 0.2);
        this.O(tl, { eyes: MOUSE_EYES.shut }, {}, v.at + 0.55);
        tl.add(this.mouse.talk(v.length), v.at);
        this.M(tl, { eyes: EYES.happy, armRX: 248, armRY: 254, palmR: 0 }, { duration: 0.4 }, 0.2);
        tl.addLabel('still', v.at + 0.9);
      },
      // « Hic ! »: her head jerks up; this time she is sad, and so is he.
      (tl, lead, v) => {
        this.M(tl, { eyes: EYES.open, eyeOpen: 1.05 }, { duration: 0.2 }, 0.3);
        const at = lead + v.at;
        this.hic(tl, at, { headRot: 12, headY: -3 });
        this.dismay(tl, at + 0.08);
        this.O(tl, mouseSad, { duration: 0.7, ease: 'power2.inOut' }, at + 0.6);
        this.P(tl, sadProps, { duration: 0.6, ease: 'power2.inOut' }, at + 0.6);
        // A sigh.
        this.O(tl, { sy: 0.92, headY: 6 }, { duration: 0.35, ease: 'sine.inOut' }, at + 1.3);
        this.O(tl, { sy: 0.96, headY: 3 }, { duration: 0.5, ease: 'sine.inOut' }, at + 1.65);
        this.M(tl, miloSad, { duration: 0.6 }, at + 0.8);
        tl.addLabel('still', at + 1.4);
      },
    ],
    foot: [
      // She has an idea: her ears go up, her head comes up, she smiles. « À toi, Milo ! »:
      // she points at him, and he puts a paw to his chest (« me? »); « Touche ton pied ! »:
      // she points at his foot, and he looks at it.
      (tl, lead, v) => {
        this.P(tl, { earL: 14, earR: -14, earY: -5, frown: 0 }, { duration: 0.18, ease: 'back.out(3)' }, 0.2);
        this.O(
          tl,
          { headRot: 8, headY: 0, sy: 1.03, eyeOpen: 1.35, tail: -18 },
          { duration: 0.2, ease: 'back.out(2)' },
          0.2,
        );
        this.hop(tl, 0.45, 10);
        this.M(
          tl,
          { ...miloWatch, mouth: MOUTH.smile, brows: 0.3, sy: 1, headY: 0, lookY: 0, eyeOpen: 1.1 },
          { duration: 0.35 },
          0.4,
        );
        const at = lead + v.at;
        this.O(tl, { ...mousePoint, sy: 1, tail: 0 }, { duration: 0.25, ease: 'back.out(2)' }, at - 0.05);
        this.P(tl, { earL: 0, earR: 0, earY: 0 }, spring(0.5), at);
        tl.add(this.mouse.talk(v.length), at);
        this.O(tl, { armNX: -10 }, { duration: 0.1 }, at + 0.35);
        this.O(tl, { armNX: -4 }, { duration: 0.14 }, at + 0.45);
        this.M(
          tl,
          {
            armLX: 150,
            armLY: 236,
            armLB: 10,
            palmL: 0,
            eyeOpen: 1.3,
            brows: 0.6,
            mouth: MOUTH.oh,
            mouthOpen: 0.4,
          },
          { duration: 0.3, ease: 'back.out(1.6)' },
          at + 0.35,
        );
        const then = lead + v.then!;
        this.O(tl, mousePointFoot, { duration: 0.3, ease: 'back.out(1.6)' }, then - 0.05);
        this.O(tl, { armNY: 120 }, { duration: 0.1 }, then + 0.4);
        this.O(tl, { armNY: 114 }, { duration: 0.14 }, then + 0.5);
        this.M(
          tl,
          {
            ...armsRest,
            lookX: 0.5,
            lookY: 1,
            headY: 6,
            headRot: 0,
            eyeOpen: 1.1,
            mouth: MOUTH.smile,
            brows: 0,
          },
          { duration: 0.4 },
          then + 0.1,
        );
        tl.addLabel('still', then + 0.5);
      },
      // « Je touche mon pied ! »: he bends down, his foot comes up to meet his paw, and he
      // taps it twice.
      (tl, _lead, v) => {
        this.M(tl, miloBent, { duration: 0.55, ease: 'power2.inOut' }, v.at - 0.1);
        tl.add(this.milo.talk(v.length), v.at);
        for (let i = 0; i < 2; i++) {
          const t = v.at + 0.55 + i * 0.3;
          this.M(tl, { armRY: 288 }, { duration: 0.14, ease: 'power2.out' }, t);
          this.M(tl, { armRY: 300 }, { duration: 0.12, ease: 'power3.in' }, t + 0.14);
        }
        this.O(
          tl,
          { ...mouseArmsRest, rot: 0, headRot: 0, eyes: MOUSE_EYES.happy },
          { duration: 0.4 },
          v.at + 0.3,
        );
        tl.addLabel('still', v.at + 0.9);
      },
    ],
    fall: [
      // « Lève les bras ! », with a cheeky flick of her paw up; still bent over, he looks
      // up at her.
      (tl, _lead, v) => {
        this.O(tl, mousePointUp, { duration: 0.3, ease: 'back.out(2)' }, v.at - 0.05);
        tl.add(this.mouse.talk(v.length), v.at);
        this.O(tl, { armNY: 24 }, { duration: 0.1 }, v.at + 0.35);
        this.O(tl, { armNY: 34 }, { duration: 0.14 }, v.at + 0.45);
        this.hop(tl, v.at + 0.3, 7);
        this.M(tl, { headY: 6, lookY: -0.3, lookX: 0.8, headRot: 6 }, { duration: 0.4 }, 0.1);
      },
      // « Je lève les bras ! »: up go his arms, bent over on one foot. He starts to wobble.
      (tl, _lead, v) => {
        this.M(
          tl,
          { ...miloArmsUp, footRY: 18, footR: -10, eyeOpen: 1.2 },
          { duration: 0.5, ease: 'back.out(1.4)' },
          v.at + 0.15,
        );
        tl.add(this.milo.talk(v.length), v.at);
        this.O(tl, { ...mouseArmsRest, eyes: MOUSE_EYES.happy, headRot: 4 }, { duration: 0.4 }, 0.1);
        const wobble = v.at + 0.75;
        const swings = [9, 0, 11, -2, 12];
        swings.forEach((rot, i) =>
          this.M(
            tl,
            { rot, armLY: i % 2 ? 40 : 12, armRY: i % 2 ? 10 : 44 },
            { duration: 0.28, ease: 'sine.inOut' },
            wobble + i * 0.28,
          ),
        );
        this.M(
          tl,
          { eyeOpen: 1.4, mouth: MOUTH.oh, mouthOpen: 0.7, brows: 0.8 },
          { duration: 0.2 },
          v.at + v.length,
        );
        this.O(tl, { eyes: MOUSE_EYES.open, eyeOpen: 1.2 }, { duration: 0.2 }, wobble + 0.6);
        tl.addLabel('still', wobble + 0.6);
      },
      // « Oh ! » at 0.22: he sways further each way and topples over to his left;
      // « Milo tombe. » from 1.65, once he is down. She gasps.
      (tl, _lead, v) => {
        tl.set(this.milo.s, { tipX: fallX }, 0);
        this.M(
          tl,
          { rot: -8, armLX: 20, armLY: 70, armRX: 296, armRY: 0, eyeOpen: 1.3, mouthOpen: 1 },
          { duration: 0.32, ease: 'sine.inOut' },
          0.05,
        );
        this.M(
          tl,
          { rot: 12, armLX: 46, armLY: 6, armRX: 304, armRY: 70 },
          { duration: 0.34, ease: 'sine.inOut' },
          0.37,
        );
        this.M(
          tl,
          { rot: -5, armLX: 20, armLY: 60, armRX: 290, armRY: 10 },
          { duration: 0.28, ease: 'sine.inOut' },
          0.71,
        );
        this.M(tl, { rot: 0 }, { duration: 0.2, ease: 'sine.in' }, 0.99);
        this.M(
          tl,
          { tip: -90, sy: 1, sx: 1, headY: 0, footRY: 0, footR: 0, lookY: 0, lookX: 0, headRot: 0 },
          { duration: 0.5, ease: 'power2.in' },
          1,
        );
        this.M(tl, { tip: -84 }, { duration: 0.12, ease: 'power1.out' }, 1.5);
        this.M(tl, { tip: -90 }, { duration: 0.14, ease: 'power1.in' }, 1.62);
        this.M(tl, { eyes: EYES.squeeze, mouthOpen: 0.5, ...armsRest }, { duration: 0.3 }, 1.52);
        this.P(tl, { stars: 1 }, { duration: 0.3 }, 1.6);
        this.O(tl, mouseGasp, { duration: 0.25, ease: 'back.out(2)' }, v.at + 0.1);
        this.O(tl, { y: -8 }, { duration: 0.1, ease: 'power2.out' }, 1.5);
        this.O(tl, { y: 0 }, { duration: 0.2, ease: 'bounce.out' }, 1.6);
        tl.addLabel('still', 1.9);
      },
    ],
    laugh: [
      // « Ha ha ha ! »: a big laugh that shakes her, pointing at him; then she stops. He
      // opens his eyes and smiles from the grass.
      (tl, _lead, v) => {
        this.O(tl, mouseLaugh, { duration: 0.2, ease: 'back.out(2)' }, v.at - 0.05);
        tl.add(this.mouse.talk(v.length), v.at);
        const shakes = Math.max(3, Math.round(v.length / 0.1)) | 1;
        tl.to(
          this.mouse.s,
          { rot: 9, y: -11, headRot: 18, duration: 0.1, ease: 'sine.inOut', repeat: shakes, yoyo: true },
          v.at + 0.1,
        );
        tl.to(
          this.mouse.s,
          { armNX: -12, armFY: 110, duration: 0.1, ease: 'sine.inOut', repeat: shakes, yoyo: true },
          v.at + 0.1,
        );
        this.P(tl, { earL: 10, earR: -10 }, { duration: 0.2 }, v.at);
        const stop = v.at + 0.1 + (shakes + 1) * 0.1;
        this.O(
          tl,
          { ...mouseArmsRest, rot: 0, y: 0, headRot: 0, eyes: MOUSE_EYES.open, eyeOpen: 1.1 },
          { duration: 0.3 },
          stop,
        );
        this.P(tl, { earL: 0, earR: 0 }, { duration: 0.3 }, stop);
        this.P(tl, { stars: 0 }, { duration: 0.4 }, v.at + 0.5);
        this.M(tl, { eyes: EYES.open, eyeOpen: 1, mouth: MOUTH.smile }, { duration: 0.2 }, v.at + 0.6);
        tl.addLabel('still', v.at + 0.5);
      },
      // He gets up, and listens, a paw behind his ear: « Hic ? ». They wait; nothing.
      (tl, lead, v) => {
        this.M(tl, { tip: 6, eyes: EYES.open, eyeOpen: 1 }, { duration: 0.8, ease: 'power2.inOut' }, 0.1);
        this.M(tl, { tip: 0 }, { duration: 0.3, ease: 'sine.out' }, 0.9);
        this.M(tl, miloListen, { duration: 0.35, ease: 'back.out(1.6)' }, lead - 0.3);
        const at = lead + v.at;
        tl.add(this.milo.talk(v.length), at);
        tl.to(this.p, { ask: 1, duration: 0.3, ease: 'back.out(2.5)' }, at + 0.1);
        this.M(tl, { rot: 7, headRot: 13 }, { duration: 0.6, ease: 'sine.inOut' }, at + v.length + 0.1);
        // She holds her breath and waits for it, then looks at her tummy: nothing.
        this.O(tl, { headRot: 6, sy: 1.04, eyeOpen: 1.25 }, { duration: 0.4 }, at + 0.3);
        this.P(tl, { earY: -3 }, { duration: 0.4 }, at + 0.3);
        this.O(tl, { headRot: -8, sy: 1, eyeOpen: 1.1 }, { duration: 0.4 }, at + 1.2);
        tl.addLabel('still', at + 0.9);
      },
      // « Je n’ai plus le hoquet ! »: she leaps for joy, and he cheers.
      (tl, _lead, v) => {
        tl.to(this.p, { ask: 0, duration: 0.2 }, 0);
        this.O(tl, { ...mouseCheer, headRot: 10 }, { duration: 0.3, ease: 'back.out(2)' }, v.at - 0.1);
        this.P(tl, { earL: 14, earR: -14, earY: -4 }, { duration: 0.2, ease: 'back.out(3)' }, v.at - 0.1);
        tl.add(this.mouse.talk(v.length), v.at);
        this.hop(tl, v.at, 22);
        this.hop(tl, v.at + 0.75, 14);
        this.M(
          tl,
          {
            ...miloArmsUp,
            rot: 0,
            headRot: 4,
            lookX: 0.6,
            lookY: 0,
            eyes: EYES.happy,
            mouth: MOUTH.laugh,
            brows: 0,
          },
          { duration: 0.4, ease: 'back.out(1.5)' },
          v.at + 0.3,
        );
        this.M(tl, { y: -10 }, { duration: 0.16, ease: 'power2.out' }, v.at + 0.5);
        this.M(tl, { y: 0 }, { duration: 0.2, ease: 'power2.in' }, v.at + 0.66);
        this.M(tl, { mouth: MOUTH.smile }, {}, v.at + v.length);
        tl.addLabel('still', v.at + 0.6);
      },
    ],
    thanks: [
      // « Merci, Milo ! »: she waves; he waves back.
      (tl, _lead, v) => {
        this.O(
          tl,
          { ...mouseArmsRest, armFX: 126, armFY: 10, armFB: 12, eyes: MOUSE_EYES.happy, headRot: 6, tail: 0 },
          { duration: 0.35, ease: 'back.out(1.6)' },
          0.05,
        );
        this.P(tl, { earL: 0, earR: 0, earY: 0 }, { duration: 0.3 }, 0.05);
        tl.add(this.mouse.talk(v.length), v.at);
        tl.to(this.mouse.s, { armFX: 110, duration: 0.17, ease: 'sine.inOut', repeat: 5, yoyo: true }, 0.4);
        this.hop(tl, v.at + 0.1, 10);
        this.M(
          tl,
          { ...armsRest, armRX: 281, armRY: 178, armRB: 16, palmR: 1, eyes: EYES.happy, mouth: MOUTH.laugh },
          { duration: 0.35, ease: 'back.out(1.5)' },
          0.3,
        );
        tl.to(
          this.milo.s,
          { armRX: 297, headRot: 8, duration: 0.17, ease: 'sine.inOut', repeat: 5, yoyo: true },
          0.7,
        );
        // She skips over to him and hugs him; he pats her head.
        this.O(tl, { ...mouseArmsRest, headRot: 0 }, { duration: 0.3 }, 1.45);
        tl.set(this.mouse.s, { walk: 1 }, 1.6);
        tl.to(this.mouse.s, { x: hugX, step: '+=5', duration: 0.9, ease: 'none' }, 1.6);
        tl.to(this.mouse.s, { walk: 0, duration: 0.2, ease: 'power2.out' }, 2.5);
        this.O(tl, mouseHug, { duration: 0.35, ease: 'back.out(1.6)' }, 2.5);
        this.M(tl, { ...miloPat, mouth: MOUTH.smile }, { duration: 0.45, ease: 'power2.inOut' }, 2.55);
        for (let i = 0; i < 2; i++) {
          this.M(tl, { armRY: miloPat.armRY! - 9 }, { duration: 0.14, ease: 'power2.out' }, 3.05 + i * 0.32);
          this.M(tl, { armRY: miloPat.armRY }, { duration: 0.14, ease: 'power2.in' }, 3.19 + i * 0.32);
        }
        tl.addLabel('still', 3.3);
      },
    ],
  };

  // ---------- Moves used on several pages ----------

  // A hiccup, at `at`: a squash, a jolt up off the ground with her ears and tail flicking
  // and her eyes wide, the « hic ! » bubble and lines around her, and a landing. `jerk` is
  // what else jumps with her (her arms, her head).
  private hic(tl: gsap.core.Timeline, at: number, jerk: MousePose = {}) {
    this.O(tl, { sy: 0.93, sx: 1.04 }, { duration: 0.06, ease: 'power1.in' }, at - 0.06);
    this.O(
      tl,
      { ...jerk, y: -32, sy: 1.14, sx: 0.92, eyes: MOUSE_EYES.open, eyeOpen: 1.5, tail: -32 },
      { duration: 0.09, ease: 'power3.out' },
      at,
    );
    this.P(tl, { earL: 20, earR: -20, earY: -6 }, { duration: 0.07, ease: 'power2.out' }, at);
    tl.add(this.mouse.talk(0.25), at);
    tl.fromTo(this.p, { hic: 0 }, { hic: 1, duration: 1.1, ease: 'none', immediateRender: false }, at);
    tl.set(this.p, { hic: 0 }, at + 1.12);
    tl.fromTo(this.p, { jolt: 1 }, { jolt: 0, duration: 0.4, ease: 'power1.in', immediateRender: false }, at);
    this.O(tl, { y: 0, sy: 0.9, sx: 1.08 }, { duration: 0.16, ease: 'power2.in' }, at + 0.13);
    this.O(tl, { sy: 1, sx: 1 }, spring(0.45), at + 0.29);
    this.P(tl, { earL: 0, earR: 0, earY: 0 }, spring(0.6), at + 0.12);
    this.O(tl, { tail: 0, eyeOpen: 1.15 }, { duration: 0.4 }, at + 0.25);
    // Without animation: up in the air, the bubble out.
    tl.addLabel('still', at + 0.12);
  }
  // After a hiccup, what she was doing falls apart: her arms drop, her ears sag a little.
  private flop(tl: gsap.core.Timeline, at: number) {
    this.O(tl, { ...mouseArmsRest, headRot: -4, eyeOpen: 1 }, { duration: 0.5, ease: 'power2.in' }, at);
    this.P(tl, { earL: -10, earR: 10 }, { duration: 0.4 }, at + 0.2);
  }
  // Milo, as she hiccups again: a start, an « oh ! », a tilt of the head.
  private dismay(tl: gsap.core.Timeline, at: number) {
    this.M(tl, { ...miloStartled, eyes: EYES.open, y: -6 }, { duration: 0.1, ease: 'power2.out' }, at);
    this.M(tl, { y: 0 }, { duration: 0.25, ease: 'bounce.out' }, at + 0.1);
    this.M(tl, { eyeOpen: 1.1, mouthOpen: 0.45, headRot: 8, brows: 0.7 }, { duration: 0.4 }, at + 0.5);
  }
  // Milo gives her an order, his paw held out to her: a flick up for « Lève… », a little
  // jab towards her for « Touche… », a press down for « Baisse… ».
  private order(tl: gsap.core.Timeline, way: 'up' | 'point' | 'down', v: ReturnType<typeof voice>) {
    this.M(
      tl,
      { ...miloOrder, eyes: EYES.open, mouth: MOUTH.smile, eyeOpen: 1.05 },
      { duration: 0.3, ease: 'back.out(1.6)' },
      v.at - 0.15,
    );
    tl.add(this.milo.talk(v.length), v.at);
    const beat = v.at + 0.35;
    const flick: MiloPose =
      way === 'up'
        ? { armRY: 150, armRX: 292 }
        : way === 'down'
          ? { armRY: 236, palmR: 0 }
          : { armRX: 316, armRY: 192 };
    this.M(tl, flick, { duration: 0.14, ease: 'power2.out' }, beat);
    this.M(tl, { armRX: miloOrder.armRX, armRY: miloOrder.armRY }, { duration: 0.25 }, beat + 0.18);
    this.O(tl, { eyeOpen: 1.1, headRot: 4 }, { duration: 0.3 }, v.at + 0.2);
    this.M(tl, { ...armsRest, ...miloWatch }, { duration: 0.4 }, v.at + v.length + 0.05);
  }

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
  private hop(tl: gsap.core.Timeline, at: number, height = 12) {
    this.O(tl, { y: -height, sy: 1.06 }, { duration: 0.14, ease: 'power2.out' }, at);
    this.O(tl, { y: 0, sy: 0.94 }, { duration: 0.14, ease: 'power2.in' }, at + 0.14);
    this.O(tl, { sy: 1 }, spring(0.3), at + 0.28);
  }

  private part(name: string) {
    return this.parts.get(name)!;
  }
  // Where a mark of Milo's is now, in the picture's own coordinates.
  private place = (anchor: SVGGraphicsElement) => {
    const matrix = this.inverse.multiply(anchor.getScreenCTM()!);
    return { x: matrix.e, y: matrix.f };
  };
  // Once a frame: the puppets take their pose, then everything that follows them is put
  // where they are.
  private tick = () => {
    const screen = this.svg.getScreenCTM();
    if (!screen) return;
    this.inverse = screen.inverse();
    const time = this.still ? 0 : gsap.ticker.time;
    const { p, milo, mouse } = this;
    milo.render();
    mouse.render(time);
    const r = (value: number) => value.toFixed(1);
    // His shadow stretches out to the left as he falls.
    const fall = Math.max(0, -milo.s.tip / 90);
    const miloShadow = this.part('miloShadow');
    miloShadow.setAttribute('cx', r(miloAt.x + (160 - fall * 270) * miloScale));
    miloShadow.setAttribute('rx', r(96 + fall * 50));
    this.part('mouseShadow').setAttribute('cx', r(mouseAt.x + (76 + mouse.s.x) * mouseScale));
    this.part('mouseShadow').setAttribute('rx', r(34 * (1 - Math.min(0.4, -mouse.s.y / 60))));
    // Her ears, about where they meet her head; her mouth, turned down when she is sad.
    const ear = (circles: SVGElement[], turn: number, x: number) =>
      circles.forEach(circle =>
        circle.setAttribute('transform', `translate(0 ${r(p.earY)}) rotate(${r(turn)} ${x} 37)`),
      );
    ear(this.ears.left, p.earL, 54);
    ear(this.ears.right, p.earR, 80);
    const f = p.frown;
    this.mouth.setAttribute('d', `M31 ${r(73 + 3 * f)}q7 ${r(5 - 10 * f)} 14 0`);
    // Over her head, the « hic ! »: it pops, rises and fades.
    const head = {
      x: mouseAt.x + (mouse.s.x + 67) * mouseScale,
      y: mouseAt.y + (mouse.s.y + 54) * mouseScale,
    };
    const bubble = this.part('hic');
    const shown = p.hic > 0 && p.hic < 1;
    bubble.setAttribute('opacity', shown ? (p.hic < 0.65 ? '1' : r((1 - p.hic) / 0.35)) : '0');
    const grow =
      p.hic < 0.12 ? 0.4 + (p.hic / 0.12) * 0.75 : p.hic < 0.2 ? 1.15 - ((p.hic - 0.12) / 0.08) * 0.15 : 1;
    bubble.setAttribute(
      'transform',
      `translate(${r(head.x + 52)} ${r(head.y - 66 - p.hic * 26)}) scale(${grow.toFixed(3)})`,
    );
    const jolt = this.part('jolt');
    jolt.setAttribute('opacity', r(p.jolt));
    jolt.setAttribute(
      'transform',
      `translate(${r(head.x)} ${r(head.y + 20)}) scale(${(0.9 + 0.3 * (1 - p.jolt)).toFixed(3)})`,
    );
    // Beside Milo's head, the « ? » he listens with.
    const top = this.place(milo.anchor('head'));
    const ask = this.part('ask');
    ask.setAttribute('opacity', r(Math.min(1, p.ask)));
    ask.setAttribute('transform', `translate(${r(top.x + 92)} ${r(top.y + 20)}) scale(${p.ask.toFixed(3)})`);
    // The stars over his head once he is down.
    const face = this.place(milo.anchor('ring-head'));
    this.part('stars').setAttribute('opacity', r(p.stars));
    [0, 1, 2].forEach(index => {
      const turn = (this.still ? 0.6 : time * 2.4) + (index * Math.PI * 2) / 3;
      const depth = 1.25 + 0.3 * Math.sin(turn);
      this.part(`star-${index}`).setAttribute(
        'transform',
        `translate(${r(face.x + 58 * Math.cos(turn))} ${r(face.y - 90 + 14 * Math.sin(turn))}) scale(${depth.toFixed(2)})`,
      );
    });
  };
}

// One picture of the story: a page, and the line being said on it.
export function HiccupPicture({ scene, line, run = 0 }: { scene: HiccupScene; line: number; run?: number }) {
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
        <Garden apple={false} tree={miloScale / appleStoryMilo}>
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
          {/* The lines around her as she jolts, about her head. */}
          <g data-s="jolt" fill="none" stroke="#365878" strokeWidth="4" strokeLinecap="round" opacity="0">
            <path d="M-58-40l-12-8m10 24-15 0m15 18-12 8" />
            <path d="M58-48l12-8m-6 26 15 0m-16 18 12 8" />
          </g>
          <g data-s="hic" opacity="0">
            <path
              d="M-40 6c-8-16 6-28 20-24 6-12 30-14 38-2 14-6 30 6 24 20 10 10-2 26-18 22-8 10-30 10-38 2-16 4-30-8-26-18Z"
              fill="#fffdf6"
              stroke="#365878"
              strokeWidth="3"
              strokeLinejoin="round"
            />
            <circle cx="-30" cy="30" r="5" fill="#fffdf6" stroke="#365878" strokeWidth="2.5" />
            <text
              y="10"
              textAnchor="middle"
              fontSize="24"
              fontFamily="Delius, cursive"
              fontWeight="700"
              fill="#365878"
            >
              hic !
            </text>
          </g>
          <text
            data-s="ask"
            textAnchor="middle"
            fontSize="48"
            fontFamily="Delius, cursive"
            fontWeight="700"
            fill="#365878"
            stroke="#fffdf6"
            strokeWidth="7"
            strokeLinejoin="round"
            paintOrder="stroke"
            opacity="0"
          >
            ?
          </text>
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
        </Garden>
      </svg>
    </div>
  );
}

export function HiccupStory({ onHome }: { onHome: () => void }) {
  const { title, pages } = hiccupStory;
  return (
    <StoryPlayer
      title={title}
      contentId={hiccupStory.id}
      pages={pages}
      scene={(page, line, run) => <HiccupPicture scene={pages[page].scene} line={line} run={run} />}
      onHome={onHome}
    />
  );
}
