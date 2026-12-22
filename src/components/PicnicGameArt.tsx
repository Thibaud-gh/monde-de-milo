import gsap from 'gsap';
import { memo, useLayoutEffect, useRef, type RefObject } from 'react';
import { cafeFoods } from '../content/cafe';
import type { Mover } from '../content/garden';
import type { PicnicFood, PicnicPart } from '../content/picnic';
import { notTimes, partList } from '../content/picnicGame';
import { isDrink, type Need } from '../content/session3';
import type { Food } from '../content/week1';
import { voiceLevel, voiceOf } from '../lib/audio';
import { currentFood, currentRound, type PicnicState } from '../lib/livePicnic';
import { FoodArt } from './Art';
import { chainTransform, MiloFoot, miloRest, mouseHands, mouseRest, noseTilt } from './PicnicArt';
import { MiloPuppet, MiloRig, miloWhole } from './rig/MiloRig';
import { MousePuppet, MouseRig, mouseWhole } from './rig/MouseRig';
import { BittenFood, Crumbs, Drop, Glass, miloFood, Rumble } from './rig/needActs';
import { drinkTransform, foodShapes, foodSizes, foodWidth, mouseMeal } from './rig/picnicActs';
import {
  consumeAct,
  danceAct,
  feelAct,
  finishAct,
  fullGlass,
  inHand,
  mouseGlassOver,
  mouseGlassSize,
  needAct,
  onAct,
  refuseAct,
  tellAct,
  watchAct,
  yesAct,
  type AnyAct,
  type Level,
} from './rig/picnicGameActs';

// The picture of « Le pique-nique », garden chapter 4's game with the parent: Milo on the
// left and the mouse on the right of a blanket in the garden, three things to eat or drink
// between them. The screen (PicnicSpeaking.tsx) asks the stage for each moment of a round
// and plays the voices.
//
// Each of the two is a puppet given one act after another (rig/picnicGameActs.ts), as the
// games' figures are. A thing is drawn once: it lies on its plate, flies to a part of the
// guest, stays on that part wherever it goes, and flies to their hand. There the puppet's
// own drawing of a food or a glass in the hand takes over, exactly where the thing arrives,
// so that the paw is in front of it and it can be bitten.

// The two of them stand on the blanket, all of it within the middle 600 of the garden's 800
// units: a narrow screen shows only that part (`slice` below).
const grass = 374;
const at: Record<Mover, { x: number; y: number; scale: number }> = {
  milo: { x: 14, y: grass - 344 * 0.78, scale: 0.78 },
  mouse: { x: 452, y: grass - 147 * 1.2, scale: 1.2 },
};
// The three places on the blanket, two behind and one in front: where a thing stands.
const places = [
  { x: 286, y: 354 },
  { x: 346, y: 391 },
  { x: 406, y: 354 },
];
// How wide an apple is on the blanket, and how big a glass (1 is 72 by 96).
const onBlanket = { food: 58, glass: 0.68 };
// The glass on the head or the hand, in each one's own units.
const glassOn: Record<Mover, number> = { milo: 0.8, mouse: 0.46 };
const glassMiddle = { x: -18, y: -18 };
const glassHalf = 48;

const rad = Math.PI / 180;
const turned = (x: number, y: number, degrees: number) => ({
  x: x * Math.cos(degrees * rad) - y * Math.sin(degrees * rad),
  y: x * Math.sin(degrees * rad) + y * Math.cos(degrees * rad),
});
// Where a thing is: the point it rests on or is held by, turned by `rot`; from there to its
// middle; its own turn about its middle; its size, and which way it faces (−1: mirrored, as
// the mouse holds a food, to bite it on her side).
type Spot = {
  x: number;
  y: number;
  rot: number;
  cx: number;
  cy: number;
  turn: number;
  size: number;
  face: number;
};
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const mixed = (a: Spot, b: Spot, k: number): Spot => ({
  x: lerp(a.x, b.x, k),
  y: lerp(a.y, b.y, k),
  rot: lerp(a.rot, b.rot, k),
  cx: lerp(a.cx, b.cx, k),
  cy: lerp(a.cy, b.cy, k),
  turn: lerp(a.turn, b.turn, k),
  size: lerp(a.size, b.size, k),
  face: lerp(a.face, b.face, k),
});
type Where = { on: 'blanket' } | { on: 'part'; who: Mover; part: PicnicPart } | { on: 'hand'; who: Mover };
type Thing = {
  food: Food;
  el: SVGElement;
  from: Where;
  to: Where;
  // `k`: how far it is from `from` to `to`; `hop`: how high it goes on the way; `rock`: its
  // turn about the point it rests on; `grow`: its size; `shown`: 1 until it is in a hand.
  s: { k: number; hop: number; rock: number; grow: number; shown: number };
};
// The size of a food's drawing (Art.tsx draws them in 180 × 180) for a width.
function foodScale(food: Food, width: number) {
  const shape = foodShapes[food as PicnicFood];
  return width / (shape.right - shape.left);
}
const foodTall = (food: Food) => foodShapes[food as PicnicFood].bottom - foodShapes[food as PicnicFood].top;

type Actor = {
  who: Mover;
  rig: MiloRig | MouseRig;
  root: SVGElement;
  timeline?: gsap.core.Timeline;
  talking?: gsap.core.Timeline;
  voiced: boolean;
  // What the hand holds: a food or a drink of the game, the empty glass of « J’ai soif. ».
  holding?: string;
  // How far the foot is stuck out, 0 to 1, with a thing on it.
  footOut: number;
  // When a thing rests on them, they balance it: since when, on their act's clock.
  balancing: boolean;
  level: Level;
};

export class PicnicStage {
  private svg: SVGSVGElement;
  private actors: Record<Mover, Actor>;
  private things = new Map<Food, Thing>();
  private items: Food[];
  private moves = new Set<gsap.core.Animation>();
  private idle: gsap.core.Animation[] = [];
  private inverse!: DOMMatrix;
  // Without animation each moment is a pose, one after the other at the same times.
  private still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  constructor(svg: SVGSVGElement, state: PicnicState) {
    this.svg = svg;
    this.items = state.items;
    const actor = (who: Mover): Actor => {
      const root = svg.querySelector<SVGElement>(`[data-s="${who}"]`)!;
      return {
        who,
        root,
        rig: who === 'milo' ? new MiloRig(root) : new MouseRig(root),
        voiced: false,
        footOut: 0,
        balancing: false,
        level: { full: fullGlass },
      };
    };
    this.actors = { milo: actor('milo'), mouse: actor('mouse') };
    for (const food of state.items) {
      const el = svg.querySelector<SVGElement>(`[data-s="thing-${food}"]`)!;
      this.things.set(food, {
        food,
        el,
        from: { on: 'blanket' },
        to: { on: 'blanket' },
        s: { k: 1, hop: 0, rock: 0, grow: 1, shown: state.taken.includes(food) ? 0 : 1 },
      });
    }
    if (!this.still)
      for (const who of ['milo', 'mouse'] as const) {
        const { rig } = this.actors[who];
        this.idle.push(
          gsap.to(rig.s, {
            breath: 1,
            duration: who === 'milo' ? 1.9 : 1.3,
            ease: 'sine.inOut',
            yoyo: true,
            repeat: -1,
          }),
        );
        const again = (): gsap.core.Tween =>
          gsap.delayedCall(2.4 + Math.random() * 2.6, () => {
            rig.blink();
            this.idle.push(again());
          });
        this.idle.push(again());
      }
    this.restore(state);
    gsap.ticker.add(this.tick);
    this.tick();
  }
  destroy() {
    gsap.ticker.remove(this.tick);
    for (const { rig, timeline, talking } of Object.values(this.actors)) {
      timeline?.kill();
      talking?.kill();
      gsap.killTweensOf(rig.s);
    }
    gsap.killTweensOf([...Object.values(this.actors), ...[...this.things.values()].map(thing => thing.s)]);
    this.moves.forEach(move => move.kill());
    this.idle.forEach(each => each.kill());
  }

  // The picture of a game in the middle, as when the screen comes back to it.
  private restore(state: PicnicState) {
    for (const who of ['milo', 'mouse'] as const) this.perform(who, watchAct(who));
    if (state.phase === 'finished' || state.busy === 'opening' || !state.version) return;
    const { who, need, part } = currentRound(state);
    const food = currentFood(state);
    if (state.phase === 'offer' || !food) {
      this.needs(who, need);
      return;
    }
    const thing = this.things.get(food)!;
    if (state.phase === 'find') {
      thing.from = thing.to = { on: 'part', who, part };
      thing.s.shown = 1;
      this.actors[who].footOut = part === 'foot' ? 1 : 0;
      this.perform(who, onAct(who, part), true);
    } else {
      this.hold(who, food);
      this.perform(who, consumeAct(who, isDrink(food), this.actors[who].level));
    }
  }

  // ---------- The moments of a game ----------

  // Their mouth for a line they say: their voice moves it, or, for a line not recorded yet,
  // a syllable at a time for as long as the line should last.
  say(who: Mover, clip: string, seconds: number) {
    const actor = this.actors[who];
    actor.talking?.kill();
    actor.rig.s.talk = 0;
    actor.voiced = !!voiceOf(clip);
    if (!actor.voiced && !this.still) actor.talking = actor.rig.talk(seconds);
  }
  // « J’ai faim. », « J’ai soif. »: paws on the tummy, or the empty glass turned over.
  needs(who: Mover, need: Need) {
    this.hold(who, need === 'thirsty' ? 'empty' : undefined);
    this.mark(who, need);
    this.perform(who, needAct(who, need));
  }
  // What she offered does not fit: it hops on its plate, they shake their head, then need
  // something as before. Returns when it is over.
  refuses(who: Mover, need: Need, food: Food) {
    const thing = this.things.get(food)!;
    this.shake(thing, 0, 9);
    this.mark(who);
    this.perform(who, refuseAct(who, need));
    const end = 1.25;
    this.later(end, () => this.needs(who, need));
    return end;
  }
  // Yes please: it flies from the blanket to a part of the guest, who balances it there.
  // Returns when it has settled.
  accepts(who: Mover, food: Food, part: PicnicPart) {
    const actor = this.actors[who];
    this.mark(who);
    // An empty glass goes as their arms open.
    this.perform(who, yesAct(who));
    const off = 0.4;
    const flight = 0.75;
    this.later(off, () => {
      this.hold(who, undefined);
      this.perform(who, onAct(who, part), true);
      if (part === 'foot') this.tween(actor, { footOut: 1, duration: 0.35, ease: 'power2.out' });
    });
    const lands = off + flight;
    this.fly(food, { on: 'part', who, part }, off, flight, part === 'head' ? 46 : 70);
    this.later(lands, () => this.shake(this.things.get(food)!, 0, 8));
    return lands + 0.35;
  }
  // She named another part: they feel it, « Non. », and the thing wiggles where it is.
  // Returns when it is over.
  notThere(who: Mover, said: PicnicPart, food: Food, part: PicnicPart) {
    const { seconds, no } = notTimes[who];
    this.perform(who, feelAct(who, said, part, no), true);
    const thing = this.things.get(food)!;
    this.shake(thing, no + 0.1, 20, 1.22);
    const end = Math.max(seconds, no + 0.75);
    this.later(end, () => this.perform(who, onAct(who, part), true));
    return end + 0.25;
  }
  // « Oui ! Sur la tête ! »: it hops where it is.
  yesThere(food: Food) {
    this.shake(this.things.get(food)!, 0.1, 10, 1.15);
  }
  // Then they take it from there and start on it.
  takes(who: Mover, food: Food) {
    const actor = this.actors[who];
    this.tween(actor, { footOut: 0, duration: 0.3, ease: 'power2.inOut' });
    actor.level.full = fullGlass;
    this.hold(who, food, false);
    this.perform(who, consumeAct(who, isDrink(food), actor.level));
    // The hand's own drawing shows when the thing gets there.
    this.fly(food, { on: 'hand', who }, 0, inHand, 14);
    this.later(inHand, () => {
      this.things.get(food)!.s.shown = 0;
      this.show(who, food);
    });
  }
  // « Je mange le pain ! », held down from their mouth while they say it.
  tells(who: Mover, food: Food) {
    this.perform(who, tellAct(who, isDrink(food), this.actors[who].level));
  }
  // Then the end of it. Returns when nothing is left, and when they are standing again.
  finishes(who: Mover, food: Food) {
    const actor = this.actors[who];
    const { act, gone, end } = finishAct(who, isDrink(food), actor.level);
    this.perform(who, act);
    this.later(end, () => {
      this.hold(who, undefined);
      this.perform(who, watchAct(who));
    });
    return { gone, end };
  }
  // The end of the game: everything is eaten, and they dance.
  dance() {
    for (const who of ['milo', 'mouse'] as const) {
      this.hold(who, undefined);
      this.mark(who);
      this.perform(who, danceAct(who));
    }
  }

  // ---------- How they are done ----------

  private later(seconds: number, then: () => void) {
    const call: gsap.core.Tween = gsap.delayedCall(seconds, () => {
      this.moves.delete(call);
      then();
    });
    this.moves.add(call);
  }
  private tween(target: object, vars: gsap.TweenVars) {
    if (this.still) gsap.set(target, { ...vars, duration: 0, delay: 0 });
    else gsap.to(target, { ...vars, overwrite: 'auto' });
  }
  // The puppet goes from wherever it is to the act, as the games' figures do (Figures.tsx).
  private perform(who: Mover, act: AnyAct, balancing = false, seconds = 0.35) {
    const actor = this.actors[who];
    const rig = actor.rig as MiloRig;
    actor.timeline?.kill();
    actor.balancing = balancing;
    const pose: Record<string, number> = {
      ...(who === 'milo' ? miloWhole : mouseWhole),
      ...((this.still && act.still) || act.pose),
    };
    // What leaves a hand goes as it was held, no bigger and not turned.
    const [held, ...how] = who === 'milo' ? ['heldR', 'holdR', 'sizeR'] : ['held', 'hold', 'size'];
    if (!pose[held]) for (const key of how) delete pose[key];
    if (this.still) {
      rig.set(pose);
      actor.timeline = undefined;
      return;
    }
    const tl = gsap.timeline({ defaults: { overwrite: 'auto' } });
    rig.to(tl, pose, { duration: seconds, ease: 'power2.out' }, 0);
    act.play?.(tl, rig as never, name => this.extra(actor, name));
    actor.timeline = tl;
  }
  // The marks an act moves: those of what they hold now, then their own.
  private extra(actor: Actor, name: string) {
    const held = actor.holding && this.heldOf(actor, actor.holding);
    return (
      (held && held.querySelector<SVGElement>(`[data-x="${name}"]`)) ||
      actor.root.querySelector<SVGElement>(`[data-crumbs="${actor.holding}"] [data-x="${name}"]`) ||
      actor.root.querySelector<SVGElement>(`[data-mark] [data-x="${name}"]`)
    );
  }
  private heldOf(actor: Actor, name: string) {
    return actor.root.querySelector<SVGElement>(`[data-held="${name}"]`);
  }
  // What is in their hand, whole again; `shown` later, for a thing on its way there.
  private hold(who: Mover, name: string | undefined, shown = true) {
    const actor = this.actors[who];
    actor.holding = name;
    this.show(who, shown ? name : undefined);
    if (!name) return;
    this.heldOf(actor, name)!
      .querySelectorAll('[data-x^="bite"]')
      .forEach(bite => bite.setAttribute('r', '0'));
    const crumbs = actor.root.querySelectorAll('[data-crumbs] [data-x]');
    if (crumbs.length) gsap.set(crumbs, { opacity: 0 });
  }
  private show(who: Mover, name: string | undefined) {
    this.actors[who].root
      .querySelectorAll<SVGElement>('[data-held], [data-crumbs]')
      .forEach(el =>
        el.setAttribute(
          'display',
          name && (el.dataset.held ?? el.dataset.crumbs) === name ? 'inline' : 'none',
        ),
      );
  }
  // The signs of a need: the tummy's rumble, the last drop.
  private mark(who: Mover, need?: Need) {
    this.actors[who].root
      .querySelectorAll<SVGElement>('[data-mark]')
      .forEach(el => el.setAttribute('display', el.dataset.mark === need ? 'inline' : 'none'));
  }
  private fly(food: Food, to: Where, after: number, seconds: number, hop: number) {
    const thing = this.things.get(food)!;
    this.later(after, () => {
      thing.from = thing.to;
      thing.to = to;
      thing.s.k = this.still ? 1 : 0;
      thing.s.hop = hop;
      this.svg.querySelector('[data-s="things"]')!.append(thing.el);
      this.tween(thing.s, { k: 1, duration: seconds, ease: 'sine.inOut' });
    });
  }
  // A thing wiggles where it is: `size` degrees each way, and swells by `grow`.
  private shake(thing: Thing, after: number, size: number, grow = 1.08) {
    if (this.still) return;
    const tl = gsap.timeline({ delay: after, onComplete: () => void this.moves.delete(tl) });
    tl.to(thing.s, { grow, duration: 0.14, ease: 'power2.out' }, 0);
    tl.to(thing.s, { rock: size, duration: 0.09, ease: 'sine.out' }, 0);
    tl.to(thing.s, { rock: -size, duration: 0.15, ease: 'sine.inOut', repeat: 3, yoyo: true }, 0.09);
    tl.to(thing.s, { rock: 0, grow: 1, duration: 0.35, ease: 'power2.out' }, 0.69);
    this.moves.add(tl);
  }

  private part(actor: Actor, name: string) {
    return actor.root.querySelector<SVGGraphicsElement>(`[data-p="${name}"]`);
  }
  // Where the origin of an element is now, in the picture, and how it is turned.
  private place(el: SVGGraphicsElement) {
    const matrix = this.inverse.multiply(el.getScreenCTM()!);
    return { x: matrix.e, y: matrix.f, rot: Math.atan2(matrix.b, matrix.a) / rad };
  }
  private spot(thing: Thing, where: Where): Spot {
    const { food } = thing;
    const drink = isDrink(food);
    if (where.on === 'blanket') {
      const { x, y } = places[this.items.indexOf(food)];
      const size = drink ? onBlanket.glass : foodScale(food, foodWidth(food as PicnicFood, onBlanket.food));
      const half = drink ? glassHalf : foodTall(food) / 2;
      return { x, y, rot: 0, cx: 0, cy: -half * size, turn: 0, size, face: 1 };
    }
    const { who } = where;
    const actor = this.actors[who];
    const { scale } = at[who];
    const face = who === 'mouse' && !drink ? -1 : 1;
    if (where.on === 'part') {
      const { part } = where;
      const rest = this.place(actor.root.querySelector<SVGGraphicsElement>(`[data-rest="${part}"]`)!);
      if (drink) {
        const size = glassOn[who] * scale;
        return { ...rest, cx: 0, cy: -glassHalf * size, turn: 0, size, face };
      }
      const width = foodWidth(food as PicnicFood, foodSizes[who][part]) * scale;
      const size = foodScale(food, width);
      const tilt = who === 'milo' && part === 'nose' ? (noseTilt[food as PicnicFood] ?? 0) : 0;
      // How tall it stands, turned.
      const a = Math.abs(tilt) * rad;
      const tall = width * Math.sin(a) + foodTall(food) * size * Math.cos(a);
      return { ...rest, cx: 0, cy: -tall / 2, turn: tilt, size, face };
    }
    // In their hand, as the puppet's own drawing of it is (`heldFood` below).
    const hand = this.place(this.part(actor, who === 'milo' ? 'pawR' : 'handN')!);
    const milo = this.actors.milo.rig.s as MiloRig['s'];
    const mouse = this.actors.mouse.rig.s as MouseRig['s'];
    const rot = hand.rot + (who === 'milo' ? milo.holdR : mouse.hold);
    const held = scale * (who === 'milo' ? milo.sizeR : mouse.size);
    if (drink)
      return { ...hand, rot, cx: glassMiddle.x * held, cy: glassMiddle.y * held, turn: 0, size: held, face };
    const meal = who === 'milo' ? miloFood : mouseMeal;
    const shape = foodShapes[food as PicnicFood];
    const size = (meal.size / 180) * held;
    // The drawing is held as Art.tsx gives it, slanting: from the middle of its box to the
    // middle of the food.
    const off = turned((shape.left + shape.right) / 2 - 90, (shape.top + shape.bottom) / 2 - 90, -shape.turn);
    return {
      ...hand,
      rot,
      cx: (meal.x + meal.size / 2) * held + face * off.x * size,
      cy: (meal.y + meal.size / 2) * held + off.y * size,
      turn: -shape.turn * face,
      size,
      face,
    };
  }

  // Once a frame: the two take their poses, then what follows them is put where they are.
  private tick = () => {
    const screen = this.svg.getScreenCTM();
    if (!screen) return;
    this.inverse = screen.inverse();
    const time = this.still ? 0 : gsap.ticker.time;
    for (const actor of Object.values(this.actors)) {
      const s = actor.rig.s;
      if (actor.voiced && !this.still) {
        const level = voiceLevel(actor.who);
        s.talk += (level - s.talk) * 0.55;
        if (s.talk < 0.01) s.talk = 0;
        s.nod += (level - s.nod) * 0.12;
      }
      actor.rig.render(time);
      actor.root.querySelectorAll<SVGElement>('[data-follow]').forEach(el =>
        el.setAttribute(
          'transform',
          chainTransform(name => this.part(actor, name), el.dataset.follow!.split(' ')),
        ),
      );
      const out = actor.footOut;
      const foot = actor.root.querySelector<SVGElement>('[data-foot]')!;
      if (actor.who === 'milo') {
        // Milo's own foot is behind his body: the one stuck out is drawn over it.
        foot.setAttribute('transform', `translate(${-42 * out} ${-30 * out}) rotate(${-12 * out} 105 321)`);
        foot.setAttribute('visibility', out > 0.02 ? 'visible' : 'hidden');
        this.part(actor, 'footL')!.setAttribute('visibility', out > 0.02 ? 'hidden' : 'visible');
      } else foot.setAttribute('transform', `translate(${-26 * out} ${-9 * out}) rotate(${4 * out} 72 143)`);
    }
    for (const thing of this.things.values()) {
      const { k, hop, rock, grow, shown } = thing.s;
      thing.el.setAttribute('visibility', shown > 0.5 ? 'visible' : 'hidden');
      if (shown <= 0.5) continue;
      const spot =
        k >= 1
          ? this.spot(thing, thing.to)
          : mixed(this.spot(thing, thing.from), this.spot(thing, thing.to), k);
      // Balanced on a part, it rocks a little about the point it rests on.
      const holder = thing.to.on === 'part' ? this.actors[thing.to.who] : undefined;
      const sway = holder?.balancing && k >= 1 && !this.still ? 3.5 * Math.sin(time * 2.8) : 0;
      const up = hop * Math.sin(Math.PI * k);
      const n = (value: number) => value.toFixed(2);
      thing.el.setAttribute(
        'transform',
        `translate(${n(spot.x)} ${n(spot.y - up)}) rotate(${n(spot.rot + rock + sway)}) scale(${n(grow)}) translate(${n(spot.cx)} ${n(spot.cy)}) rotate(${n(spot.turn)}) scale(${(spot.size * (Math.abs(spot.face) < 0.05 ? 0.05 : spot.face)).toFixed(4)} ${spot.size.toFixed(4)})`,
      );
      // The drink stays level.
      if (isDrink(thing.food))
        thing.el
          .querySelector('[data-x="drink"]')!
          .setAttribute('transform', drinkTransform(spot.rot + rock + sway, fullGlass));
    }
  };
}

// ---------- The drawing ----------

const solids = cafeFoods.filter(food => !isDrink(food)) as PicnicFood[];
const drinks = cafeFoods.filter(isDrink) as ('water' | 'milk')[];

// Everything a hand can hold, about the middle of the hand; the stage shows one at a time.
function heldFood(who: Mover) {
  return (
    <>
      {solids.map(food => (
        <g key={food} data-held={food} display="none">
          {who === 'milo' ? (
            <BittenFood food={food} {...miloFood} />
          ) : (
            // Turned round, as in PicnicArt.tsx: she bites it on her side.
            <g transform="scale(-1 1)">
              <BittenFood food={food} {...mouseMeal} x={-(mouseMeal.x + mouseMeal.size)} side="left" />
            </g>
          )}
        </g>
      ))}
      {drinks.map(drink => (
        <g key={drink} data-held={drink} display="none">
          <Glass drink={drink} full={fullGlass} />
        </g>
      ))}
      <g data-held="empty" display="none">
        <Glass />
      </g>
    </>
  );
}
// The points of the body a thing rests on, kept there by the stage.
function Rests({ who }: { who: Mover }) {
  const rests: Record<PicnicPart, { chain: string; x: number; y: number; turn?: number }> =
    who === 'milo' ? miloRest : mouseRest;
  return partList
    .filter(part => part !== 'foot')
    .map(part => {
      const { chain, x, y, turn = 0 } = rests[part];
      return (
        <g key={part} data-follow={chain}>
          <g data-rest={part} transform={`translate(${x} ${y}) rotate(${turn})`} />
        </g>
      );
    });
}

// A thing on the blanket or on someone, about its middle, lying flat.
function ThingArt({ food }: { food: Food }) {
  if (isDrink(food))
    return (
      <g transform={`translate(${-glassMiddle.x} ${-glassMiddle.y})`}>
        <Glass drink={food as 'water' | 'milk'} full={fullGlass} />
      </g>
    );
  const shape = foodShapes[food as PicnicFood];
  return (
    <g transform={`translate(${-(shape.left + shape.right) / 2} ${-(shape.top + shape.bottom) / 2})`}>
      <g transform={shape.turn ? `rotate(${shape.turn} 90 90)` : undefined}>
        <svg width="180" height="180" viewBox="0 0 180 180" overflow="visible">
          <FoodArt food={food} />
        </svg>
      </g>
    </g>
  );
}

// The garden of the theme's stories, going on past the picture on every side, to the edges
// of whatever screen shows it: the hills repeat, the grass goes down. The sky is the page's.
function Backdrop() {
  return (
    <>
      <circle cx="588" cy="30" r="34" fill="#f8d767" />
      <path d="M392 58q22-26 48-6 26-18 44 8Z" fill="#fffdf6" />
      <path d={`M-2100 300${'c110-44 290-44 400 0'.repeat(12)}V400H-2100Z`} fill="#a9c69a" />
      <path d={`M-2100 334q200-14 400 0${'t400 0'.repeat(11)}V3000H-2100Z`} fill="#b8cda8" />
      <g transform="translate(124 372) scale(.78) translate(-124 -372)" fill="#5f9160">
        <path d="M96 372q16-130-2-260h58q-14 130 6 260Z" fill="#8a6a4f" />
        <circle cx="-20" cy="50" r="80" />
        <circle cx="60" cy="20" r="90" />
        <circle cx="160" cy="30" r="86" />
        <circle cx="236" cy="6" r="56" />
      </g>
    </>
  );
}

// The blanket, lying on the grass, seen from a little above.
function Blanket() {
  const top = 332;
  const bottom = 397;
  // Its edges go off towards the same far point.
  const x = (along: number, y: number) => {
    const k = (y - top) / (bottom - top);
    return lerp(48 + along * 544, 26 + along * 588, k);
  };
  const quad = (a: number, b: number, from: number, to: number) =>
    `M${x(a, from)} ${from}L${x(b, from)} ${from}L${x(b, to)} ${to}L${x(a, to)} ${to}Z`;
  const rows = [top, 348, 370, bottom];
  return (
    <g data-s="blanket">
      <path d={quad(0, 1, top + 3, bottom + 3)} fill="#65885C" opacity=".35" />
      <path d={quad(0, 1, top, bottom)} fill="#FBF1E1" />
      <g fill="#E58F86" opacity=".42">
        {Array.from({ length: 7 }, (_, i) => (
          <path key={i} d={quad((2 * i + 0.5) / 14, (2 * i + 1.5) / 14, top, bottom)} />
        ))}
        <path d={quad(0, 1, rows[1], rows[1] + 9)} />
        <path d={quad(0, 1, rows[2], rows[2] + 12)} />
      </g>
      <path
        d={quad(0, 1, top, bottom)}
        fill="none"
        stroke="#C9736B"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
    </g>
  );
}

// The drawing, made once for a game: the stage moves it, React never redraws it.
const Drawing = memo(function Drawing({ items }: { items: Food[] }) {
  return (
    <>
      <Backdrop />
      <Blanket />
      {/* Each thing has its plate, which stays when it has gone. */}
      {items.map((food, i) => (
        <g key={food} transform={`translate(${places[i].x} ${places[i].y - 3})`}>
          <ellipse rx="42" ry="10" fill="#A9B8BE" />
          <ellipse cy="-1.5" rx="42" ry="10" fill="#FFFFFF" />
          <ellipse cy="-1.5" rx="29" ry="6" fill="#EAF0F2" />
        </g>
      ))}
      <ellipse
        cx={at.milo.x + 160 * at.milo.scale}
        cy={grass + 2}
        rx="92"
        ry="8"
        fill="#7A4A42"
        opacity=".25"
      />
      <ellipse
        cx={at.mouse.x + 78 * at.mouse.scale}
        cy={grass + 1}
        rx="46"
        ry="6"
        fill="#7A4A42"
        opacity=".25"
      />
      <g data-s="milo" transform={`translate(${at.milo.x} ${at.milo.y}) scale(${at.milo.scale})`}>
        <MiloPuppet heldR={heldFood('milo')} />
        <Rests who="milo" />
        <g data-follow={miloRest.foot.chain}>
          <g data-foot="">
            <MiloFoot />
            <g data-rest="foot" transform={`translate(${miloRest.foot.x} ${miloRest.foot.y})`} />
          </g>
        </g>
        <g data-mark="hungry" display="none">
          <Rumble />
        </g>
        <g data-mark="thirsty" display="none">
          <Drop />
        </g>
        {solids.map(food => (
          <g key={food} data-crumbs={food} display="none">
            <Crumbs food={food} />
          </g>
        ))}
      </g>
      <g data-s="mouse" transform={`translate(${at.mouse.x} ${at.mouse.y}) scale(${at.mouse.scale})`}>
        <MousePuppet held={heldFood('mouse')} />
        <g data-follow={mouseRest.foot.chain}>
          <g data-foot="">
            <ellipse cx="62" cy="142" rx="12" ry="5.5" fill="#e9a9a9" />
            <g data-rest="foot" transform={`translate(${mouseRest.foot.x} ${mouseRest.foot.y})`} />
          </g>
        </g>
        <Rests who="mouse" />
        {mouseHands}
        {/* Milo's signs, at her size: about her tummy, and under her glass. */}
        <g data-mark="hungry" display="none">
          <g transform="translate(76 112) scale(.52) translate(-160 -262)">
            <Rumble />
          </g>
        </g>
        <g data-mark="thirsty" display="none">
          <g
            transform={`translate(${mouseGlassOver.x + 14} ${mouseGlassOver.y + 34}) scale(${mouseGlassSize}) translate(-294 -216)`}
          >
            <Drop />
          </g>
        </g>
      </g>
      <g data-s="things">
        {items.map(food => (
          <g key={food} data-s={`thing-${food}`}>
            <ThingArt food={food} />
          </g>
        ))}
      </g>
    </>
  );
});

// The picture. `state` places it when it first shows (as when the screen comes back to a
// game in the middle); after that `stage` moves it.
export function PicnicScene({
  stage,
  state,
  label,
  finale = false,
}: {
  stage?: RefObject<PicnicStage | null>;
  state: PicnicState;
  label: string;
  finale?: boolean;
}) {
  const svg = useRef<SVGSVGElement>(null);
  useLayoutEffect(() => {
    const made = new PicnicStage(svg.current!, state);
    if (stage) stage.current = made;
    if (finale) made.dance();
    return () => {
      made.destroy();
      if (stage?.current === made) stage.current = null;
    };
    // The stage is made once for its picture; `state` only places it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <svg
      ref={svg}
      className="picnic-live-scene"
      viewBox="-80 0 800 400"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label={label}
    >
      <Drawing items={state.items} />
    </svg>
  );
}
