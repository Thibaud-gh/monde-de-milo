import gsap from 'gsap';
import type { Mover } from '../../content/garden';
import type { PicnicPart } from '../../content/picnic';
import type { Need } from '../../content/session3';
import { miloActs, mouseActs } from './acts';
import type { Act, MiloAct, MouseAct } from './Figures';
import { EYES, MOUTH, miloWhole, type MiloPose } from './MiloRig';
import { miloMoves, mouseMoves } from './moveActs';
import { MOUSE_EYES, MOUSE_MOUTH, mouseWhole, type MousePose } from './MouseRig';
import { needActs } from './needActs';
import {
  chew,
  crumbsFall,
  drinkTransform,
  hop,
  miloBite,
  miloFoodAtMouth,
  miloFoodHeld,
  miloPicnicCard,
  miloSipper,
  mouseFoodLow,
  mouseNibble,
  mousePicnicCard,
  mouseSipper,
  nibble,
  type Sipper,
} from './picnicActs';

// The acts of « Le pique-nique », garden chapter 4's game with the parent, for Milo and the
// mouse: needing something, answering an offer, feeling the part she named, eating or
// drinking what they were given. A food resting on a part is the listening game's own act
// (picnicActs.ts). The stage (PicnicGameArt.tsx) plays them; see Figures.tsx for what an act
// is. What they hold is the stage's: `bite1`…`bite3` and `drink` are the marks of the thing
// in their hand now.

type Timeline = gsap.core.Timeline;
type Extra = (name: string) => SVGElement | null;
type State = Record<string, number>;
type Rig = { s: object };
// `still`: the pose that shows the act without animation, when its own pose does not.
export type AnyAct = Act<never, object> & { still?: object };
// How full the glass in someone's hand is, from one act to the next.
export type Level = { full: number };
export const fullGlass = 0.85;

// ---------- What they need ----------

// The mouse hungry: both hands on her tummy, her snout down to it, and it rumbles.
const mouseHungry: MousePose = {
  ...mouseWhole,
  armNX: 62,
  armNY: 116,
  armNB: 5,
  armFX: 84,
  armFY: 118,
  armFB: -6,
  headRot: -9,
  headY: 3,
};
const mouseHungryAct: MouseAct = {
  pose: mouseHungry,
  play: (tl, rig, extra) => {
    const s = rig.s as unknown as State;
    const marks = [extra('rumbleL'), extra('rumbleR')].filter(Boolean) as SVGElement[];
    const cycle = gsap.timeline({ repeat: -1, repeatDelay: 0.4 });
    cycle.set(marks, { opacity: 1, scale: 1, transformOrigin: '50% 50%' }, 0.001);
    cycle.to(marks, { opacity: 0, scale: 0.6, duration: 0.3, ease: 'power2.in' }, 0.4);
    const rub = { p: 0 };
    cycle.fromTo(
      rub,
      { p: 0 },
      {
        p: 2,
        duration: 1.7,
        ease: 'sine.inOut',
        onUpdate: () => {
          const a = rub.p * Math.PI * 2;
          s.armNX = 62 + 4 * Math.sin(a);
          s.armNY = 116 + 4 * (Math.cos(a) - 1);
          s.armFX = 84 - 4 * Math.sin(a);
          s.armFY = 118 + 4 * (Math.cos(a) - 1);
        },
      },
      0.3,
    );
    // It rumbles, she shakes with it, and looks up.
    const at = 2.1;
    cycle.to(marks, { opacity: 1, scale: 1.2, duration: 0.18, ease: 'back.out(3)' }, at);
    cycle.to(marks, { scale: 1, duration: 0.3, ease: 'sine.inOut' }, at + 0.18);
    cycle.to(s, { x: 1, duration: 0.05, ease: 'sine.inOut', repeat: 7, yoyo: true }, at);
    cycle.to(s, { x: 0, duration: 0.05 }, at + 0.4);
    cycle.to(s, { eyeOpen: 1.25, headRot: -12, duration: 0.2, ease: 'power2.out' }, at + 0.05);
    cycle.to(s, { eyeOpen: 1, headRot: 0, headY: 0, duration: 0.4, ease: 'power2.inOut' }, at + 0.7);
    cycle.to(s, { headRot: -9, headY: 3, duration: 0.45, ease: 'power2.inOut' }, at + 1.8);
    tl.add(cycle, 0.4);
  },
};

// The mouse thirsty: her empty glass turned over in front of her, as Milo's; she shakes it
// and one last drop falls.
export const mouseGlassSize = 0.52;
export const mouseGlassOver = { x: 2, y: 84, turn: 172 };
const mouseThirsty: MousePose = {
  ...mouseWhole,
  armNX: mouseGlassOver.x,
  armNY: mouseGlassOver.y,
  armNB: -12,
  held: 1,
  hold: mouseGlassOver.turn,
  size: mouseGlassSize,
  headRot: -6,
};
const mouseThirstyAct: MouseAct = {
  pose: mouseThirsty,
  play: (tl, rig, extra) => {
    const s = rig.s as unknown as State;
    const drop = extra('drop');
    const cycle = gsap.timeline({ repeat: -1, repeatDelay: 0.5 });
    cycle.to(
      s,
      {
        armNY: mouseGlassOver.y - 6,
        hold: mouseGlassOver.turn - 8,
        duration: 0.09,
        ease: 'sine.inOut',
        repeat: 5,
        yoyo: true,
      },
      0.1,
    );
    if (drop) {
      cycle.fromTo(
        drop,
        { y: 0, scaleX: 0.3, scaleY: 0.3, opacity: 1, transformOrigin: '50% 0%' },
        { scaleX: 1, scaleY: 1, duration: 0.45, ease: 'power2.out' },
        0.7,
      );
      cycle.to(drop, { y: 70, duration: 0.42, ease: 'power2.in' }, 1.5);
      cycle.to(drop, { opacity: 0, duration: 0.1 }, 1.92);
    }
    // Her eyes and her snout go down with it, then she looks up, her mouth dry.
    cycle.to(s, { headRot: -14, headY: 3, duration: 0.4, ease: 'power2.in' }, 1.5);
    cycle.set(s, { mouth: MOUSE_MOUTH.open, mouthOpen: 0.35 }, 2.2);
    cycle.to(s, { headRot: 2, headY: 0, duration: 0.4, ease: 'power2.out' }, 2.2);
    cycle.to(s, { mouthOpen: 0.1, duration: 0.15, ease: 'sine.inOut', repeat: 5, yoyo: true }, 2.4);
    cycle.set(s, { mouth: MOUSE_MOUTH.smile }, 3.4);
    cycle.to(s, { headRot: -6, duration: 0.35, ease: 'sine.inOut' }, 3.4);
    tl.add(cycle, 0.4);
  },
};

// The café's « Non, merci. » of the mouse, whatever she needs.
const needing: Record<Mover, Record<Need, { ask: unknown; no: unknown }>> = {
  milo: {
    hungry: { ask: needActs.hungry, no: needActs.hungryNo },
    thirsty: { ask: needActs.thirsty, no: needActs.thirstyNo },
  },
  mouse: {
    hungry: { ask: mouseHungryAct, no: mouseActs.refuse },
    thirsty: { ask: mouseThirstyAct, no: mouseActs.refuse },
  },
};
export const needAct = (who: Mover, need: Need) => needing[who][need].ask as AnyAct;
export const refuseAct = (who: Mover, need: Need) => needing[who][need].no as AnyAct;

// ---------- The one whose turn it is not ----------
const miloWatching: MiloAct = { pose: { lookX: 0.6, lookY: 0.15, headRot: 3 } };
export const watchAct = (who: Mover) => (who === 'milo' ? miloWatching : mouseActs.idle) as AnyAct;

// Yes please: arms out for it.
export const yesAct = (who: Mover) => (who === 'milo' ? miloActs.served : mouseActs.happy) as AnyAct;
export const danceAct = (who: Mover) => (who === 'milo' ? miloMoves.dance : mouseMoves.dance) as AnyAct;

// ---------- The thing on a part ----------

// They sway to keep it there: the listening game's act, the same for every food. A card's
// figure is already in its pose when its act starts; here they come to it from another, so
// the sway is told where it will swing from.
export function onAct(who: Mover, part: PicnicPart): AnyAct {
  const act = (who === 'milo' ? miloPicnicCard : mousePicnicCard)(`on-apple-${part}`) as AnyAct;
  const pose = act.pose as State;
  return {
    pose: act.pose,
    play: (tl: Timeline, rig: Rig, extra: Extra) => {
      const s = rig.s as State;
      const now = { ...s };
      Object.assign(s, pose);
      act.play?.(tl, rig as never, extra);
      Object.assign(s, now);
    },
  } as unknown as AnyAct;
}

// She named another part than `at`, where the thing is: they feel it and find nothing, then
// shake their head at `no`. What rests at `at` stays there: Milo feels with his left paw,
// since his right one may hold it, and the mouse with the hand that is free.
const miloFeel: Record<PicnicPart, MiloPose> = {
  head: {
    armLX: 108,
    armLY: 20,
    armLB: -70,
    palmL: 1,
    frontL: 1,
    lookX: 0.15,
    lookY: -1,
    eyeOpen: 1.15,
    cross: 0,
  },
  nose: {
    armLX: 139,
    armLY: 142,
    armLB: 30,
    palmL: 0,
    frontL: 1,
    cross: 1,
    eyeOpen: 1.2,
    lookX: 0,
    lookY: 0.2,
  },
  hand: { ...miloWhole, lookX: 0.9, lookY: 0.05, headRot: 6, armRX: 288, armRY: 196, armRB: 12, palmR: 1 },
  foot: { lookX: -0.55, lookY: 1, headRot: -5, headY: 5, footLY: 14, footL: -10, cross: 0 },
};
const mouseFeel: Record<PicnicPart, MousePose> = {
  head: { armFX: 72, armFY: 22, armFB: 22, headRot: -6 },
  nose: { armNX: 17, armNY: 63, armNB: -18, headRot: -3 },
  hand: { armNX: -8, armNY: 102, armNB: -10, headRot: -12, headY: 1 },
  foot: { rot: -12, headRot: -14, armNX: 50, armNY: 128, armNB: -6 },
};
export function feelAct(who: Mover, said: PicnicPart, at: PicnicPart, no: number): AnyAct {
  const base = onAct(who, at).pose as State;
  const feel = { ...(who === 'milo' ? miloFeel : mouseFeel)[said] } as State;
  if (who === 'milo' && said === 'hand') {
    // Only the arm and the eyes: the rest stays as it holds the thing.
    for (const key of Object.keys(feel))
      if (!['lookX', 'lookY', 'headRot', 'armRX', 'armRY', 'armRB', 'palmR'].includes(key)) delete feel[key];
    feel.cross = 0;
  }
  // The mouse's near hand holds it: she feels with the far one.
  if (who === 'mouse' && at === 'hand') {
    for (const key of ['armNX', 'armNY', 'armNB']) delete feel[key];
    if (said === 'nose') Object.assign(feel, { armFX: 20, armFY: 68, armFB: 14 });
    if (said === 'foot') Object.assign(feel, { armFX: 74, armFY: 130, armFB: 8 });
  }
  // A thing on her snout or her head: she does not tip it off to look at her foot.
  if (who === 'mouse' && said === 'foot' && at !== 'hand') feel.headRot = -6;
  const { frontL, ...reach } = feel;
  return {
    pose: base,
    still: { ...base, ...feel },
    play: (tl: Timeline, rig: Rig) => {
      const s = rig.s as State;
      tl.to(s, { ...reach, duration: 0.35, ease: 'power2.out' }, 0.05);
      if (frontL) tl.set(s, { frontL }, 0.17);
      // Two pats on it.
      const pat: State =
        who === 'milo'
          ? {
              head: { armLY: 10 },
              nose: { armLX: 128, armLY: 148 },
              hand: { armRY: 184 },
              foot: { footL: 8 },
            }[said]
          : said === 'head'
            ? { armFY: 15 }
            : at === 'hand'
              ? { armFY: (feel.armFY ?? 100) - 6 }
              : { armNY: (feel.armNY ?? 100) - 6 };
      tl.to(s, { ...pat, duration: 0.12, ease: 'sine.inOut', repeat: 3, yoyo: true }, 0.42);
      // « Non. »
      if (who === 'milo') {
        tl.to(s, { headX: -8, brows: 0.8, duration: 0.1, ease: 'sine.inOut' }, no)
          .to(s, { headX: 8, duration: 0.15, ease: 'sine.inOut' }, no + 0.1)
          .to(s, { headX: -6, duration: 0.13, ease: 'sine.inOut' }, no + 0.25)
          .to(s, { headX: 0, duration: 0.13, ease: 'sine.inOut' }, no + 0.38);
        if (said === 'head') {
          // The paw goes down on the outside, beside his head, never across his face.
          tl.to(s, { armLX: 44, armLY: 52, armLB: -40, duration: 0.17, ease: 'sine.in' }, no + 0.32);
          tl.set(s, { frontL: 0 }, no + 0.49);
          tl.to(s, { armLX: 30, armLY: 150, armLB: -20, duration: 0.24, ease: 'sine.out' }, no + 0.49);
        } else if (frontL) tl.set(s, { frontL: 0 }, no + 0.62);
      } else {
        const turn = feel.headRot ?? 0;
        tl.to(s, { headRot: turn - 6, duration: 0.1, ease: 'sine.inOut' }, no)
          .to(s, { headRot: turn + 6, duration: 0.15, ease: 'sine.inOut', repeat: 1, yoyo: true }, no + 0.1)
          .to(s, { headRot: turn, duration: 0.12, ease: 'sine.inOut' }, no + 0.4);
      }
    },
  } as AnyAct;
}

// ---------- Eating and drinking ----------

// The food comes to them in 0.45 s (the stage brings it to their hand); they take a bite,
// and go on eating it, chewing and nibbling, for as long as she thinks. Two bites show at
// most: it is finished only once she has said what they do.
export const inHand = 0.45;
const miloEating: MiloAct = {
  pose: { ...miloWhole, ...miloFoodHeld, heldR: 1, lookX: 0.15 },
  play: (tl, rig, extra) => {
    const s = rig.s;
    const bite = (c: Timeline, at: number, mark?: string) => {
      c.set(s, { eyes: EYES.open }, at);
      c.to(s, { lookX: 0.55, lookY: 0.35, duration: 0.2, ease: 'power2.out' }, at);
      c.to(s, { ...miloFoodAtMouth, duration: 0.38, ease: 'power2.inOut' }, at);
      c.set(s, { mouth: MOUTH.oh, mouthOpen: 0.3 }, at + 0.15);
      c.to(s, { mouthOpen: 1, duration: 0.18, ease: 'power2.out' }, at + 0.15);
      c.to(s, { headX: 6, headY: 5, headRot: 5, duration: 0.28, ease: 'power2.out' }, at + 0.16);
      c.set(s, { mouth: MOUTH.smile, eyes: EYES.closed }, at + 0.45);
      const el = mark && extra(mark);
      if (el) c.set(el, { attr: { r: miloBite } }, at + 0.45);
      crumbsFall(c, extra, at + 0.48);
      c.to(s, { headX: 0, headY: -3, headRot: -3, duration: 0.24, ease: 'power2.out' }, at + 0.48);
      c.to(s, { ...miloFoodHeld, duration: 0.4, ease: 'power2.out' }, at + 0.5);
      c.to(s, { lookX: 0.15, lookY: 0, duration: 0.3, ease: 'sine.inOut' }, at + 0.57);
      c.set(s, { eyes: EYES.happy }, at + 0.72);
      chew(c, s, at + 0.74, 4);
      return at + 2.6;
    };
    const again = bite(tl, inHand, 'bite1');
    const second = bite(tl, again, 'bite2');
    // Small bites that leave no mark.
    const cycle = gsap.timeline({ repeat: -1 });
    cycle.set({}, {}, bite(cycle, 0));
    tl.add(cycle, second);
  },
};
const mouseEating: MouseAct = {
  pose: { ...mouseNibble, eyes: MOUSE_EYES.open },
  play: (tl, rig, extra) => {
    const s = rig.s;
    tl.set(s, { eyes: MOUSE_EYES.happy }, inHand + 0.05);
    nibble(tl, s, extra, 1, inHand + 0.05);
    nibble(tl, s, extra, 2, inHand + 1.3);
    const cycle = gsap.timeline({ repeat: -1, repeatDelay: 0.5 });
    // Nibbling at it, no further bite showing.
    nibble(cycle, s, () => null, 3, 0);
    tl.add(cycle, inHand + 2.4);
  },
};

// The drink stays level in the glass, however it turns.
function follows(tl: Timeline, rig: Rig, extra: Extra, sipper: Sipper, level: Level) {
  const drink = extra('drink');
  const s = rig.s as State;
  if (drink)
    tl.eventCallback('onUpdate', () =>
      drink.setAttribute('transform', drinkTransform(sipper.turn(s), level.full)),
    );
}
function drinkingAct(sipper: Sipper, whole: object, level: Level): AnyAct {
  return {
    pose: { ...whole, ...sipper.down, ...sipper.look },
    play: (tl: Timeline, rig: Rig, extra: Extra) => {
      const s = rig.s as State;
      follows(tl, rig, extra, sipper, level);
      const sip = (c: Timeline, at: number, to?: number) => {
        c.to(s, { ...sipper.atMouth, duration: 0.42, ease: 'power2.inOut' }, at);
        c.set(s, sipper.eyesShut, at + 0.35);
        if (to !== undefined) c.to(level, { full: to, duration: 1.2, ease: 'sine.inOut' }, at + 0.45);
        c.to(s, { ...sipper.gulp, duration: 0.2, ease: 'sine.inOut', repeat: 5, yoyo: true }, at + 0.5);
        c.to(s, { ...sipper.down, headY: 0, duration: 0.42, ease: 'power2.inOut' }, at + 1.8);
        c.set(s, sipper.ah, at + 2.05);
        c.set(s, { ...sipper.smile, ...sipper.look }, at + 2.7);
        return at + 3;
      };
      // Two sips that show, then sips that hardly do: the glass is never empty before she
      // has said it.
      const again = sip(tl, inHand, 0.62);
      const small = sip(tl, again, 0.45);
      const cycle = gsap.timeline({ repeat: -1 });
      cycle.set({}, {}, sip(cycle, 0));
      tl.add(cycle, small);
    },
  } as unknown as AnyAct;
}
export function consumeAct(who: Mover, drink: boolean, level: Level): AnyAct {
  if (drink)
    return who === 'milo'
      ? drinkingAct(miloSipper, miloWhole, level)
      : drinkingAct(mouseSipper, mouseWhole, level);
  return (who === 'milo' ? miloEating : mouseEating) as AnyAct;
}

// « Je mange le pain ! »: said with it held down from their mouth.
function heldDown(who: Mover, drink: boolean) {
  const milo = who === 'milo';
  const smile = milo
    ? { mouth: MOUTH.smile, eyes: EYES.open }
    : { mouth: MOUSE_MOUTH.smile, eyes: MOUSE_EYES.open };
  if (drink)
    return { ...(milo ? miloWhole : mouseWhole), ...(milo ? miloSipper : mouseSipper).down, ...smile };
  return milo ? { ...miloWhole, ...miloFoodHeld, heldR: 1, ...smile } : { ...mouseFoodLow, ...smile };
}
export function tellAct(who: Mover, drink: boolean, level: Level): AnyAct {
  return {
    pose: heldDown(who, drink),
    play: (tl: Timeline, rig: Rig, extra: Extra) => {
      if (drink) follows(tl, rig, extra, who === 'milo' ? miloSipper : mouseSipper, level);
      // As long as the line may last.
      tl.to({}, { duration: 6 }, 0);
    },
  } as unknown as AnyAct;
}

// Then the rest of it goes in one bite, or one long sip. `gone` is when nothing is left;
// `end` when they are back to standing.
export function finishAct(who: Mover, drink: boolean, level: Level) {
  const at = 0.05;
  const gone = at + (drink ? 0.9 : 0.42);
  const end = gone + 0.75;
  const milo = who === 'milo';
  const sipper = milo ? miloSipper : mouseSipper;
  const whole = milo ? miloWhole : mouseWhole;
  const smiling = milo
    ? { mouth: MOUTH.smile, eyes: EYES.happy }
    : { mouth: MOUSE_MOUTH.smile, eyes: MOUSE_EYES.happy };
  const empty = milo ? { heldR: 0 } : { held: 0 };
  const act = {
    pose: heldDown(who, drink),
    play: (tl: Timeline, rig: Rig, extra: Extra) => {
      const s = rig.s as State;
      if (drink) {
        follows(tl, rig, extra, sipper, level);
        tl.to(s, { ...sipper.atMouth, duration: 0.35, ease: 'power2.inOut' }, at);
        tl.set(s, sipper.eyesShut, at + 0.28);
        tl.to(level, { full: 0, duration: 0.55, ease: 'sine.inOut' }, at + 0.35);
        tl.to(s, { ...sipper.gulp, duration: 0.14, ease: 'sine.inOut', repeat: 3, yoyo: true }, at + 0.35);
        // Empty: they lower it, « ah ! », and put it away.
        tl.to(s, { ...sipper.down, headY: 0, duration: 0.35, ease: 'power2.inOut' }, gone);
        tl.set(s, sipper.ah, gone + 0.15);
        tl.to(s, { ...empty, duration: 0.2 }, gone + 0.35);
      } else if (milo) {
        tl.to(s, { ...miloFoodAtMouth, duration: 0.35, ease: 'power2.inOut' }, at);
        tl.set(s, { mouth: MOUTH.oh, mouthOpen: 1 }, at + 0.12);
        tl.to(s, { headX: 6, headY: 5, headRot: 5, duration: 0.28, ease: 'power2.out' }, at + 0.1);
        tl.to(s, { ...empty, duration: 0.08 }, gone - 0.08);
        tl.set(s, { mouth: MOUTH.smile, eyes: EYES.happy }, gone);
        crumbsFall(tl, extra, gone);
        chew(tl, s, gone + 0.02, 2);
      } else {
        const { eyes, ...up } = mouseNibble;
        tl.to(s, { ...up, duration: 0.3, ease: 'power2.inOut' }, at);
        tl.set(s, { eyes }, at + 0.2);
        tl.to(
          s,
          { headRot: -7, headY: 2, duration: 0.07, ease: 'sine.inOut', repeat: 5, yoyo: true },
          at + 0.25,
        );
        tl.to(s, { ...empty, duration: 0.08 }, gone);
      }
      // Pleased: arms down, and a hop.
      const rest = { ...whole, ...smiling, ...empty } as State;
      for (const key of ['eyes', 'mouth', 'y', 'sx', 'sy']) delete rest[key];
      tl.to(s, { ...rest, duration: 0.35, ease: 'power2.inOut' }, end - 0.32);
      tl.set(s, smiling, end - 0.3);
      hop(tl, s, end - 0.3, milo ? 10 : 8);
    },
  } as unknown as AnyAct;
  return { act, gone, end };
}
