import { useLayoutEffect, useRef } from 'react';
import { foods, type Food } from '../content/week1';
import { FoodArt } from './Art';
import { EYES, MOUTH, MiloPuppet, miloRest, type MiloPose } from './rig/MiloRig';
import { BittenFood, Glass, Rumble, crumbColours, miloFood } from './rig/needActs';
import { PuppetStage, headLocal, lerp, place, type Line, type Speech } from './rig/puppetStage';

// « Le goûter de Milo », played by the puppet. Milo stands in front of the café's table
// with an empty glass on it, and a piece of cheese on his head that he does not know
// about: it is there from the first page, for her to spot. He is hungry, asks for an
// apple, is given one and bites it, puts it down; he is thirsty, finds his glass empty,
// asks for water, drinks; he asks for cheese; he finds it on his head, tips it like a hat,
// then takes it down, bites it and waves goodbye.
//
// The apple, the glass and the cheese are drawn over him, not inside the puppet: each has
// a point (where a paw holds it) that is on the table, on his head, or in a paw, and is
// worked out from his numbers each frame, so that what he holds stays in his paw.

export type SnackScene = 'hungry' | 'want' | 'apple' | 'thirsty' | 'thanks' | 'cheese' | 'hat' | 'bye';
const scenes: SnackScene[] = ['hungry', 'want', 'apple', 'thirsty', 'thanks', 'cheese', 'hat', 'bye'];
export const snackScenes = scenes;

const labels: Record<SnackScene, string> = {
  hungry:
    'Milo a un morceau de fromage sur la tête, sans le savoir. Il a faim : il se frotte le ventre, qui gargouille',
  want: 'Milo pense à une pomme et la demande',
  apple: 'Milo reçoit une pomme et croque dedans',
  thirsty: 'Milo pose sa pomme, trouve son verre vide et voudrait de l’eau',
  thanks: 'On remplit le verre de Milo ; il boit, dit merci et se demande quoi manger',
  cheese: 'Milo voudrait du fromage ; il en a un morceau sur la tête, sans le savoir',
  hat: 'Milo trouve le fromage sur sa tête et le soulève comme un chapeau',
  bye: 'Milo prend le fromage, le croque et dit au revoir',
};

// The silence before each page's voice, in milliseconds, while the picture shows what the
// line is about to name.
export const snackLeads: Record<SnackScene, number> = {
  hungry: 0,
  want: 500,
  apple: 1000,
  thirsty: 1000,
  thanks: 2200,
  cheese: 700,
  hat: 700,
  bye: 900,
};

// The spoken parts of each page's clip, measured on the recordings.
const speech: Record<SnackScene, Speech> = {
  hungry: [
    [0.3, 1.57],
    [2.1, 2.59],
  ],
  want: [[0.47, 1.62]],
  apple: [
    [0.28, 0.73],
    [1.24, 2.12],
    [2.52, 3.24],
  ],
  thirsty: [
    [0.48, 1.71],
    [2.18, 3.07],
  ],
  thanks: [
    [0.28, 0.72],
    [1.46, 2.06],
    [2.34, 2.84],
  ],
  cheese: [[0.28, 1.5]],
  hat: [
    [0.39, 0.53],
    [0.82, 2.58],
    [3.04, 4.27],
  ],
  bye: [[0.47, 2.11]],
};

// The picture is 800 × 380, as the drawn scene was; Milo stands in the middle in front of
// the table, his box drawn at 0.84 of its size.
const scale = 0.84;
const miloAt = { x: 245, y: 65 };
// Where things stand on the table: the point where a paw would hold each.
const glassSpot = { x: 505, y: 290 };
const appleSpot = { x: 322, y: 295 };
// Where the cheese is, in his head, as a hat: the point a paw would hold it by.
const hatPoint = { x: 196, y: 30 };
const hatTurn = -12;
// Where his paw takes hold of it there, by its right end.
const grab = { x: 232, y: 6 };
// His arm on its way up there: in front of his head, and bowed out past his face, his
// elbow at his side, so that it is not hidden behind his head and does not cross his eye.
const reachBow = 70;
const biteR = miloFood.size * 0.15;

// The drink in his glass stays level however the glass turns (as in needActs' Glass).
function drinkTransform(turn: number, full: number) {
  const tipped = Math.min(1, Math.abs(turn) / 100);
  const fullTop = -32 + 20 * tipped;
  const emptyTop = 44 - 2 * tipped;
  const top = emptyTop + (fullTop - emptyTop) * full;
  return `translate(0 -18) rotate(${(-turn).toFixed(1)}) translate(0 ${top.toFixed(1)})`;
}

const propsRest = {
  // The thought bubble: how much it shows, and of what (0 apple, 1 water, 2 cheese).
  bubble: 0,
  thought: 0,
  rumble: 0,
  // Crumbs after a bite: 0 to 1 as they fall, then gone.
  crumbs: 0,
  // The apple: shown, where it is when nothing holds it, held (0 to 1), in which paw (0
  // the right one, 1 the left one), turned, and bitten how many times.
  apple: 0,
  appleX: 440,
  appleY: 460,
  appleHeld: 0,
  appleLeft: 0,
  appleTurn: 0,
  appleBites: 0,
  // The glass: where it stands, held, turned, how full, water poured into it, the last drop.
  glassX: glassSpot.x,
  glassY: glassSpot.y,
  glassHeld: 0,
  glassTurn: 0,
  full: 0,
  pour: 0,
  drop: 0,
  // The cheese is on his head from the start. In his paw (0 to 1), turned, lifted off his
  // head like a hat, bitten.
  cheeseHeld: 0,
  cheeseTurn: 0,
  tip: 0,
  cheeseBites: 0,
  // How far the cheese is from the paw holding it, in his units, while he takes it.
  cheeseDX: 0,
  cheeseDY: 0,
};
type Props = typeof propsRest;

// Milo's poses, laid over his rest pose.
const pawsOnTummy: MiloPose = {
  armLX: 134,
  armLY: 252,
  armLB: 16,
  armRX: 186,
  armRY: 252,
  armRB: -16,
  palmL: 0,
  palmR: 0,
};
const hungry: MiloPose = { ...pawsOnTummy, mouth: MOUTH.sad, brows: 1, lookY: 0.5, headRot: 3, headY: 4 };
const cupped: MiloPose = {
  armLX: 122,
  armLY: 252,
  armLB: 12,
  armRX: 198,
  armRY: 252,
  armRB: -12,
  palmL: 1,
  palmR: 1,
};
const asking: MiloPose = { ...cupped, headRot: 6, lookX: 0, lookY: 0.15, brows: 0.3, mouth: MOUTH.smile };
const foodHeld: MiloPose = { armRX: 276, armRY: 222, armRB: -18, palmR: 0 };
// Held up at his side to be shown, clear of his face.
const foodShow: MiloPose = { armRX: 312, armRY: 252, armRB: -14, palmR: 0 };
// Paws held low in front of him, to catch what is given without hiding his face.
const cuppedLow: MiloPose = { ...cupped, armLY: 278, armRY: 278 };
const foodAtMouth: MiloPose = { armRX: 246, armRY: 184, armRB: -12 };
const glassOut: MiloPose = { armRX: 280, armRY: 206, armRB: 8, palmR: 0 };
const glassAtMouth: MiloPose = { armRX: 234, armRY: 137, armRB: -22 };
const glassDown: MiloPose = { armRX: 262, armRY: 222, armRB: -16 };
// « Que manger ? »: a paw at his chin, looking up, wondering.
const wondering: MiloPose = {
  armRX: 196,
  armRY: 188,
  armRB: -30,
  palmR: 0,
  frontR: 1,
  headRot: -6,
  lookX: -0.3,
  lookY: -0.6,
  brows: 0.45,
};
const armsDown: MiloPose = {
  armLX: miloRest.armLX,
  armLY: miloRest.armLY,
  armLB: miloRest.armLB,
  armRX: miloRest.armRX,
  armRY: miloRest.armRY,
  armRB: miloRest.armRB,
  palmL: 0,
  palmR: 0,
};
const pawLUp: MiloPose = { armLX: 39, armLY: 178, armLB: -16, palmL: 1 };
const onTable = { glassX: glassSpot.x, glassY: glassSpot.y, glassHeld: 0, glassTurn: 0 };
const appleDown = {
  apple: 1,
  appleX: appleSpot.x,
  appleY: appleSpot.y,
  appleHeld: 0,
  appleLeft: 1,
  appleBites: 1,
};

class SnackStage extends PuppetStage<SnackScene, Props> {
  protected at = miloAt;
  protected scale = scale;
  protected scenes = scenes;
  private crumbEls: SVGElement[];
  private appleBites: SVGElement[];
  private cheeseBites: SVGElement[];
  private drink: SVGElement;
  private rumbles: SVGElement[];

  constructor(svg: SVGSVGElement) {
    super(svg, { ...propsRest });
    const all = (sel: string) => [...svg.querySelectorAll<SVGElement>(sel)];
    this.crumbEls = all('[data-s="crumbs"] circle');
    this.appleBites = all('[data-s="apple"] [data-x^="bite"]');
    this.cheeseBites = all('[data-s="cheese"] [data-x^="bite"]');
    this.rumbles = all('[data-s="rumble"] [data-x^="rumble"]');
    this.drink = svg.querySelector<SVGElement>('[data-s="glass"] [data-x="drink"]')!;
  }

  protected starts: Record<SnackScene, { milo: MiloPose; props?: Partial<Props> }> = {
    hungry: { milo: {} },
    want: { milo: hungry },
    apple: { milo: asking, props: { bubble: 1, thought: 0 } },
    thirsty: {
      milo: { ...foodShow, eyes: EYES.happy },
      props: { apple: 1, appleHeld: 1, appleTurn: 8, appleBites: 1 },
    },
    thanks: {
      milo: { ...glassOut, brows: 0.3, headRot: 6, mouth: MOUTH.smile },
      props: { ...appleDown, glassHeld: 1, glassTurn: 8, bubble: 1, thought: 1 },
    },
    cheese: { milo: wondering, props: { ...appleDown, ...onTable, full: 0.45 } },
    hat: {
      milo: asking,
      props: { ...appleDown, ...onTable, full: 0.45, bubble: 1, thought: 2 },
    },
    bye: {
      milo: { eyes: EYES.happy },
      props: { ...appleDown, ...onTable, full: 0.45 },
    },
  };
  protected leadOf(scene: SnackScene) {
    return snackLeads[scene] / 1000;
  }
  protected linesOf() {
    return 1;
  }

  protected moves: Record<SnackScene, Line[]> = {
    // « C'est l'heure du goûter. » He claps and hops. « J'ai faim ! » His paws go to his
    // tummy, which rumbles, and he rubs it.
    hungry: [
      (tl, lead) => {
        this.say(tl, lead, speech.hungry);
        this.M(tl, { eyes: EYES.happy, headRot: 3, lookY: 0.2 }, { duration: 0.2 }, lead + 0.25);
        this.clap(tl, lead + 0.35);
        this.clap(tl, lead + 0.65);
        this.hop(tl, lead + 0.75, 8);
        this.M(tl, { ...armsDown, eyes: EYES.open, headRot: 0, lookY: 0 }, { duration: 0.4 }, lead + 1.3);
        const faim = lead + 2.1;
        this.M(tl, { armLY: 238, armRY: 238 }, { duration: 0.14, ease: 'power2.in' }, faim - 0.5);
        this.M(tl, hungry, { duration: 0.4, ease: 'power2.inOut' }, faim - 0.36);
        // It rumbles: the marks spring out, his tummy shakes, his eyes go wide.
        this.P(tl, { rumble: 1 }, { duration: 0.18, ease: 'back.out(3)' }, faim + 0.1);
        tl.to(this.milo.s, { x: 1.8, duration: 0.05, ease: 'sine.inOut', repeat: 7, yoyo: true }, faim + 0.1);
        this.M(tl, { x: 0 }, { duration: 0.05 }, faim + 0.5);
        this.M(
          tl,
          { eyeOpen: 1.25, lookY: 0.75, headY: 6 },
          { duration: 0.2, ease: 'power2.out' },
          faim + 0.12,
        );
        tl.addLabel('still', faim + 0.35);
        this.P(tl, { rumble: 0 }, { duration: 0.3, ease: 'power2.in' }, faim + 0.7);
        this.M(tl, { eyeOpen: 1, lookY: 0.5, headY: 4 }, { duration: 0.4 }, faim + 0.7);
        this.rub(tl, faim + 0.75, 1);
      },
    ],
    // He thinks of an apple, and asks: « Je voudrais une pomme. »
    want: [
      (tl, lead) => {
        this.say(tl, lead, speech.want);
        tl.set(this.p, { thought: 0 }, 0);
        this.look(tl, { lookX: 0.6, lookY: -0.6, eyeOpen: 1.1 }, { headRot: 6, headY: 0 }, {}, 0.05);
        this.P(tl, { bubble: 1 }, { duration: 0.45, ease: 'back.out(1.8)' }, 0.2);
        this.M(tl, { mouth: MOUTH.smile, brows: 0.2 }, { duration: 0.2 }, 0.3);
        this.M(
          tl,
          { armLX: 112, armLY: 240, armRX: 208, armRY: 240 },
          { duration: 0.14, ease: 'power2.in' },
          lead + 0.25,
        );
        this.M(tl, { ...asking, eyeOpen: 1 }, { duration: 0.4, ease: 'back.out(1.5)' }, lead + 0.39);
        tl.addLabel('still', lead + 0.9);
        tl.to(
          this.milo.s,
          { armLY: 244, armRY: 244, duration: 0.2, ease: 'sine.inOut', yoyo: true, repeat: 1 },
          lead + 1.3,
        );
      },
    ],
    // The apple is given to him; he catches it. « Maintenant, j'ai une pomme. » He holds it
    // up. « Miam, miam ! » He bites it and chews.
    apple: [
      (tl, lead) => {
        this.say(tl, lead, speech.apple);
        const catchAt = 0.62;
        const paw = this.paw('R', { ...this.milo.s, ...miloRest, ...cuppedLow } as typeof this.milo.s);
        this.M(tl, cuppedLow, { duration: 0.3, ease: 'power2.inOut' }, 0.05);
        tl.set(this.p, { apple: 1, appleX: 640, appleY: 420, appleHeld: 0, appleLeft: 0, appleTurn: 30 }, 0);
        tl.to(this.p, { appleX: paw.x, appleTurn: 0, duration: catchAt, ease: 'power1.out' }, 0);
        tl.to(this.p, { appleY: paw.y - 22, duration: catchAt * 0.6, ease: 'power2.out' }, 0);
        tl.to(this.p, { appleY: paw.y, duration: catchAt * 0.4, ease: 'power2.in' }, catchAt * 0.6);
        this.P(tl, { bubble: 0 }, { duration: 0.3 }, 0.1);
        this.M(tl, { lookX: 0.5, lookY: 0.7, eyeOpen: 1.2 }, { duration: 0.15, ease: 'power2.out' }, 0.05);
        this.M(tl, { lookX: 0.1, lookY: 0.5, headRot: 2 }, { duration: 0.3 }, 0.3);
        tl.set(this.p, { appleHeld: 1 }, catchAt);
        // The weight: his paws give a little, and spring back.
        this.M(tl, { armLY: 288, armRY: 288 }, { duration: 0.08, ease: 'power2.out' }, catchAt);
        this.M(
          tl,
          { armLY: 278, armRY: 278 },
          { duration: 0.4, ease: 'elastic.out(1, 0.45)' },
          catchAt + 0.08,
        );
        this.M(tl, { eyes: EYES.happy, eyeOpen: 1 }, { duration: 0.01 }, catchAt + 0.12);
        this.hop(tl, catchAt + 0.2, 7);
        // He holds it up at his side.
        const show = lead + 0.2;
        this.M(
          tl,
          {
            ...foodShow,
            armLX: miloRest.armLX,
            armLY: miloRest.armLY,
            armLB: miloRest.armLB,
            palmL: 0,
            headRot: 3,
            lookX: 0.2,
            lookY: 0,
          },
          { duration: 0.45, ease: 'power2.inOut' },
          show,
        );
        this.P(tl, { appleTurn: 8 }, { duration: 0.45 }, show);
        tl.addLabel('still', lead + 1.6);
        // The bite, as in needActs: eyes, paw, mouth, head; the bite shows; crumbs.
        const bite = lead + 2.5;
        this.M(
          tl,
          { eyes: EYES.open, lookX: 0.55, lookY: 0.35 },
          { duration: 0.2, ease: 'power2.out' },
          bite - 0.55,
        );
        this.M(tl, foodAtMouth, { duration: 0.42, ease: 'power2.inOut' }, bite - 0.45);
        this.P(tl, { appleTurn: -4 }, { duration: 0.42, ease: 'power2.inOut' }, bite - 0.45);
        this.M(tl, { mouth: MOUTH.oh, mouthOpen: 0.3 }, { duration: 0.01 }, bite - 0.3);
        this.M(tl, { mouthOpen: 1 }, { duration: 0.2, ease: 'power2.out' }, bite - 0.3);
        this.M(tl, { headX: 6, headY: 5, headRot: 5 }, { duration: 0.28, ease: 'power2.out' }, bite - 0.28);
        this.M(tl, { mouth: MOUTH.smile, eyes: EYES.closed }, { duration: 0.01 }, bite);
        this.P(tl, { appleBites: 1 }, { duration: 0.06, ease: 'none' }, bite);
        this.crumbsFall(tl, bite + 0.04);
        this.M(tl, { headX: 0, headY: -3, headRot: -3 }, { duration: 0.24, ease: 'power2.out' }, bite + 0.04);
        this.M(tl, foodShow, { duration: 0.45, ease: 'power2.out' }, bite + 0.06);
        this.P(tl, { appleTurn: 8 }, { duration: 0.4 }, bite + 0.06);
        this.M(tl, { eyes: EYES.happy, lookX: 0.15, lookY: 0 }, { duration: 0.3 }, bite + 0.3);
        this.munch(tl, bite + 0.3, 3);
      },
    ],
    // He passes the apple to his other paw and puts it down. « Maintenant, j'ai soif. » He
    // takes his glass, looks in, turns it over: one drop. « Je voudrais de l'eau. »
    thirsty: [
      (tl, lead) => {
        this.say(tl, lead, speech.thirsty);
        this.M(tl, { eyes: EYES.open, lookX: -0.2, lookY: 0.4 }, { duration: 0.2 }, 0);
        this.M(
          tl,
          { armRX: 192, armRY: 286, armRB: -14, armLX: 132, armLY: 288, armLB: 14 },
          { duration: 0.4, ease: 'power2.inOut' },
          0.05,
        );
        this.P(tl, { appleLeft: 1, appleTurn: 0 }, { duration: 0.25, ease: 'power2.inOut' }, 0.4);
        const down = this.reach('L', appleSpot);
        this.M(tl, { lookX: -0.6, lookY: 0.8, headRot: -4 }, { duration: 0.3 }, 0.55);
        this.M(
          tl,
          { ...down, armLB: 8, armRX: miloRest.armRX, armRY: miloRest.armRY, armRB: miloRest.armRB },
          { duration: 0.4, ease: 'power2.inOut' },
          0.62,
        );
        tl.set(this.p, { appleX: appleSpot.x, appleY: appleSpot.y }, 0);
        tl.set(this.p, { appleHeld: 0 }, 1.02);
        this.M(
          tl,
          { armLX: miloRest.armLX, armLY: miloRest.armLY, armLB: miloRest.armLB },
          { duration: 0.35, ease: 'power2.out' },
          1.05,
        );
        // The glass.
        const lean = { rot: 5 };
        this.look(tl, { lookX: 0.6, lookY: 0.8 }, { headRot: 5 }, lean, 1.1);
        this.M(
          tl,
          { ...this.reach('R', glassSpot, lean), armRB: -8 },
          { duration: 0.38, ease: 'power2.out' },
          1.25,
        );
        tl.set(this.p, { glassHeld: 1 }, 1.63);
        // He lifts it and looks into it: nothing.
        this.M(
          tl,
          { armRX: 262, armRY: 172, armRB: 6, rot: 0, lookX: 0.8, lookY: -0.35, headRot: 7, headX: 4 },
          { duration: 0.42, ease: 'power2.inOut' },
          1.68,
        );
        this.P(tl, { glassTurn: 18 }, { duration: 0.42, ease: 'power2.inOut' }, 1.68);
        this.M(tl, { mouth: MOUTH.sad, brows: 0.8 }, { duration: 0.01 }, 2.0);
        // He turns it over and shakes it; a last drop falls; his eyes follow it.
        this.M(
          tl,
          { armRX: 270, armRY: 150, armRB: 10, headX: 0, lookX: 0.55, lookY: -0.2, headRot: 4 },
          { duration: 0.36, ease: 'power2.inOut' },
          2.4,
        );
        this.P(tl, { glassTurn: 175 }, { duration: 0.36, ease: 'power2.inOut' }, 2.4);
        tl.to(this.milo.s, { armRY: 142, duration: 0.08, ease: 'sine.inOut', repeat: 3, yoyo: true }, 2.78);
        tl.to(this.p, { glassTurn: 168, duration: 0.08, ease: 'sine.inOut', repeat: 3, yoyo: true }, 2.78);
        this.P(tl, { drop: 1 }, { duration: 0.5, ease: 'power2.in' }, 3.0);
        this.M(tl, { lookY: 0.7, lookX: 0.45 }, { duration: 0.4, ease: 'power2.in' }, 3.05);
        tl.addLabel('still', 3.2);
        // « Je voudrais de l'eau. »: he thinks of water and holds out his glass.
        const water = lead + 2.18;
        tl.set(this.p, { thought: 1 }, water - 0.3);
        this.P(tl, { bubble: 1 }, { duration: 0.45, ease: 'back.out(1.8)' }, water - 0.3);
        this.M(
          tl,
          { ...glassOut, mouth: MOUTH.smile, brows: 0.3, headRot: 6, lookX: 0, lookY: 0.1 },
          { duration: 0.42, ease: 'back.out(1.4)' },
          water - 0.1,
        );
        this.P(tl, { glassTurn: 8 }, { duration: 0.42, ease: 'power2.inOut' }, water - 0.1);
      },
    ],
    // Water is poured into his glass; he drinks, « ah ! ». « Merci ! » He puts it down.
    // « Maintenant, que manger ? », a paw at his chin, wondering.
    thanks: [
      (tl, lead) => {
        this.say(tl, lead, speech.thanks);
        this.P(tl, { bubble: 0 }, { duration: 0.3 }, 0.05);
        this.P(tl, { pour: 1 }, { duration: 0.15 }, 0.15);
        this.P(tl, { full: 0.7 }, { duration: 0.85, ease: 'sine.inOut' }, 0.2);
        this.P(tl, { pour: 0 }, { duration: 0.15 }, 1.0);
        this.M(tl, { lookX: 0.6, lookY: 0.1, eyeOpen: 1.15, headRot: 3 }, { duration: 0.25 }, 0.1);
        this.M(tl, { armRY: 212 }, { duration: 0.6, ease: 'sine.inOut' }, 0.3);
        // He drinks: the glass at his mouth, his eyes shut, gulp, gulp.
        this.M(tl, { lookX: 0.5, lookY: 0.4 }, { duration: 0.2 }, 1.05);
        this.M(tl, { ...glassAtMouth, eyeOpen: 1 }, { duration: 0.42, ease: 'power2.inOut' }, 1.15);
        this.P(tl, { glassTurn: -100 }, { duration: 0.42, ease: 'power2.inOut' }, 1.15);
        this.M(tl, { mouth: MOUTH.oh, mouthOpen: 0.6 }, { duration: 0.01 }, 1.2);
        this.M(
          tl,
          { headY: -3, headRot: 0, lookX: 0, lookY: -0.15 },
          { duration: 0.3, ease: 'power2.out' },
          1.3,
        );
        this.M(tl, { mouth: MOUTH.smile, eyes: EYES.closed }, { duration: 0.01 }, 1.5);
        this.P(tl, { full: 0.45, glassTurn: -108 }, { duration: 0.5, ease: 'sine.inOut' }, 1.57);
        tl.to(this.milo.s, { headY: -1, duration: 0.12, ease: 'sine.inOut', repeat: 3, yoyo: true }, 1.6);
        this.M(tl, { ...glassDown, headY: -2, lookY: 0 }, { duration: 0.38, ease: 'power2.inOut' }, 2.08);
        this.P(tl, { glassTurn: -8 }, { duration: 0.38, ease: 'power2.inOut' }, 2.08);
        this.M(tl, { mouth: MOUTH.laugh, eyes: EYES.happy, headRot: -3 }, { duration: 0.2 }, 2.3);
        // « Merci ! »: a small bow.
        const merci = lead + speech.thanks[0][0];
        this.M(
          tl,
          { mouth: MOUTH.smile, headY: 5, headRot: 0 },
          { duration: 0.18, ease: 'power2.out' },
          merci,
        );
        this.M(tl, { headY: 0 }, { duration: 0.4, ease: 'power2.inOut' }, merci + 0.2);
        tl.addLabel('still', merci + 0.3);
        // He puts it back on the table.
        const lean = { rot: 5 };
        this.M(tl, { eyes: EYES.open, lookX: 0.6, lookY: 0.8, headRot: 5 }, { duration: 0.3 }, merci + 0.5);
        this.M(
          tl,
          { ...this.reach('R', glassSpot, lean), armRB: -8, rot: 5 },
          { duration: 0.45, ease: 'power2.inOut' },
          merci + 0.55,
        );
        this.P(
          tl,
          { glassTurn: 0, glassX: glassSpot.x, glassY: glassSpot.y },
          { duration: 0.45, ease: 'power2.inOut' },
          merci + 0.55,
        );
        tl.set(this.p, { glassHeld: 0 }, merci + 1.0);
        // « Maintenant, que manger ? »: he stands straight, a paw to his chin, and wonders.
        const what = lead + speech.thanks[1][0];
        this.M(tl, { rot: 0 }, { duration: 0.3, ease: 'power2.inOut' }, what - 0.25);
        this.M(tl, wondering, { duration: 0.45, ease: 'power2.inOut' }, what - 0.15);
        this.M(tl, { headRot: -2, lookX: 0.3 }, { duration: 0.5, ease: 'sine.inOut' }, what + 0.7);
        this.M(tl, { headRot: -6, lookX: -0.3 }, { duration: 0.6, ease: 'sine.inOut' }, what + 1.3);
      },
    ],
    // He thinks of cheese, with the cheese on his head all the while: « Je voudrais du
    // fromage. »
    cheese: [
      (tl, lead) => {
        this.say(tl, lead, speech.cheese);
        this.M(
          tl,
          { armRX: miloRest.armRX, armRY: miloRest.armRY, armRB: miloRest.armRB, palmR: 0, frontR: 0 },
          { duration: 0.4 },
          0.1,
        );
        tl.set(this.p, { thought: 2 }, 0.3);
        this.P(tl, { bubble: 1 }, { duration: 0.45, ease: 'back.out(1.8)' }, 0.3);
        this.look(tl, { lookX: 0.6, lookY: -0.6 }, { headRot: 6 }, {}, 0.35);
        // The cheese on his head rocks as he looks up: there it is.
        this.P(tl, { cheeseTurn: 6 }, { duration: 0.12, ease: 'power2.out' }, 0.45);
        this.P(tl, { cheeseTurn: 0 }, { duration: 0.6, ease: 'elastic.out(1.2, 0.35)' }, 0.57);
        this.M(
          tl,
          { armLX: 112, armLY: 240, armRX: 208, armRY: 240 },
          { duration: 0.14, ease: 'power2.in' },
          lead + 0.05,
        );
        this.M(tl, asking, { duration: 0.4, ease: 'back.out(1.5)' }, lead + 0.19);
        tl.addLabel('still', lead + 0.8);
      },
    ],
    // He feels his head. « Oh ! J'ai du fromage sur la tête ! » « Quel drôle de chapeau ! »
    // He laughs and lifts it like a hat.
    hat: [
      (tl, lead) => {
        this.say(tl, lead, speech.hat);
        this.P(tl, { bubble: 0 }, { duration: 0.3 }, 0.05);
        this.M(tl, { armRX: 246, armRY: 262, palmR: 0 }, { duration: 0.14, ease: 'power2.in' }, 0.05);
        this.M(
          tl,
          {
            armRX: grab.x,
            armRY: grab.y,
            armRB: reachBow,
            palmR: 1,
            lookX: 0.3,
            lookY: -1,
            eyeOpen: 1.1,
            headRot: 2,
          },
          { duration: 0.42, ease: 'power2.out' },
          0.19,
        );
        tl.set(this.milo.s, { frontR: 1 }, 0.27);
        this.P(tl, { cheeseTurn: 8 }, { duration: 0.08 }, 0.6);
        this.P(tl, { cheeseTurn: 0 }, { duration: 0.6, ease: 'elastic.out(1.2, 0.35)' }, 0.68);
        const oh = lead + 0.39;
        this.M(
          tl,
          { mouth: MOUTH.oh, mouthOpen: 0.9, eyeOpen: 1.4, y: -6, sy: 1.04, earL: -10, earR: 10 },
          { duration: 0.14, ease: 'power2.out' },
          oh - 0.08,
        );
        this.M(
          tl,
          { y: 0, sy: 1, earL: 0, earR: 0 },
          { duration: 0.4, ease: 'elastic.out(1.1, 0.45)' },
          oh + 0.1,
        );
        this.M(tl, { mouthOpen: 0.5, eyeOpen: 1.25 }, { duration: 0.3 }, oh + 0.4);
        // He pats it.
        const pat = lead + 1.2;
        tl.to(this.milo.s, { armRY: -4, duration: 0.12, ease: 'sine.inOut', yoyo: true, repeat: 3 }, pat);
        tl.to(this.p, { cheeseTurn: 4, duration: 0.12, ease: 'sine.inOut', yoyo: true, repeat: 3 }, pat);
        tl.addLabel('still', pat + 0.6);
        // « Quel drôle de chapeau ! »: he laughs and tips his hat.
        const funny = lead + 3.04;
        this.M(tl, { mouth: MOUTH.laugh, eyes: EYES.happy, lookY: -0.3 }, { duration: 0.15 }, funny - 0.2);
        this.M(tl, { armRY: -14, armRX: 226 }, { duration: 0.3, ease: 'power2.out' }, funny);
        this.P(tl, { tip: 1 }, { duration: 0.3, ease: 'power2.out' }, funny);
        this.M(tl, { armRY: 6, armRX: 232 }, { duration: 0.35, ease: 'power2.inOut' }, funny + 0.45);
        this.P(tl, { tip: 0 }, { duration: 0.35, ease: 'power2.inOut' }, funny + 0.45);
        this.M(tl, { rot: 2.5, headRot: 4 }, { duration: 0.25, ease: 'sine.inOut' }, funny + 0.2);
        this.M(tl, { rot: -2.5, headRot: -2 }, { duration: 0.3, ease: 'sine.inOut' }, funny + 0.45);
        this.M(tl, { rot: 0, headRot: 0 }, { duration: 0.3, ease: 'sine.inOut' }, funny + 0.75);
        this.M(
          tl,
          { ...armsDown, mouth: MOUTH.smile },
          { duration: 0.45, ease: 'power2.inOut' },
          funny + 1.0,
        );
        tl.set(this.milo.s, { frontR: 0 }, funny + 1.3);
      },
    ],
    // He takes the cheese off his head and bites it. « Quel bon goûter ! À bientôt ! » He
    // waves with his other paw, and hops.
    bye: [
      (tl, lead) => {
        this.say(tl, lead, speech.bye);
        this.M(tl, { eyes: EYES.open, lookY: -0.8, lookX: 0.2 }, { duration: 0.2 }, 0.0);
        this.M(tl, { armRX: 246, armRY: 262 }, { duration: 0.12, ease: 'power2.in' }, 0.05);
        this.M(
          tl,
          { armRX: grab.x, armRY: grab.y, armRB: reachBow, palmR: 1 },
          { duration: 0.36, ease: 'power2.out' },
          0.17,
        );
        tl.set(this.milo.s, { frontR: 1 }, 0.24);
        tl.set(this.milo.s, { frontR: 0 }, 0.8);
        tl.set(this.p, { cheeseDX: hatPoint.x - grab.x, cheeseDY: hatPoint.y - grab.y }, 0);
        this.P(tl, { cheeseHeld: 1 }, { duration: 0.06 }, 0.53);
        this.P(tl, { cheeseDX: 0, cheeseDY: 0 }, { duration: 0.5, ease: 'power2.inOut' }, 0.6);
        // Out to his side first, so that it does not pass over his face.
        this.M(tl, { armRX: 304, armRY: 70, armRB: 10 }, { duration: 0.25, ease: 'power2.out' }, 0.6);
        this.M(
          tl,
          { ...foodHeld, palmR: 0, lookX: 0.4, lookY: 0.2, eyes: EYES.happy },
          { duration: 0.3, ease: 'power2.inOut' },
          0.85,
        );
        this.P(tl, { cheeseTurn: 20 }, { duration: 0.5, ease: 'power2.inOut' }, 0.6);
        // A bite.
        const bite = 1.35;
        this.M(tl, { eyes: EYES.open, lookX: 0.55, lookY: 0.35 }, { duration: 0.15 }, bite - 0.4);
        this.M(tl, foodAtMouth, { duration: 0.32, ease: 'power2.inOut' }, bite - 0.35);
        this.P(tl, { cheeseTurn: 8 }, { duration: 0.32, ease: 'power2.inOut' }, bite - 0.35);
        this.M(
          tl,
          { mouth: MOUTH.oh, mouthOpen: 1, headX: 6, headY: 5, headRot: 5 },
          { duration: 0.2, ease: 'power2.out' },
          bite - 0.2,
        );
        this.M(tl, { mouth: MOUTH.smile, eyes: EYES.happy }, { duration: 0.01 }, bite);
        this.P(tl, { cheeseBites: 1 }, { duration: 0.06, ease: 'none' }, bite);
        this.crumbsFall(tl, bite + 0.04);
        this.M(
          tl,
          { ...foodHeld, headX: 0, headY: 0, headRot: 0, lookX: 0, lookY: 0 },
          { duration: 0.35, ease: 'power2.out' },
          bite + 0.05,
        );
        this.P(tl, { cheeseTurn: 20 }, { duration: 0.35 }, bite + 0.05);
        // « À bientôt ! »: he waves with his other paw.
        const soon = lead + 1.13;
        this.M(tl, { armLX: 70, armLY: 236 }, { duration: 0.12, ease: 'power2.in' }, soon - 0.45);
        this.M(tl, pawLUp, { duration: 0.35, ease: 'back.out(1.6)' }, soon - 0.33);
        tl.to(
          this.milo.s,
          { armLX: 23, headRot: -4, duration: 0.18, ease: 'sine.inOut', repeat: 5, yoyo: true },
          soon,
        );
        tl.addLabel('still', soon + 0.3);
        this.hop(tl, soon + 0.35, 8);
        this.M(tl, { armLX: pawLUp.armLX, headRot: 0 }, { duration: 0.3, ease: 'sine.out' }, soon + 1.1);
      },
    ],
  };

  // Two quick claps in front of his chest.
  private clap(tl: gsap.core.Timeline, at: number) {
    this.M(
      tl,
      { armLX: 108, armRX: 212, armLY: 246, armRY: 246, armLB: 14, armRB: -14 },
      { duration: 0.12, ease: 'power2.out' },
      at,
    );
    this.M(
      tl,
      { armLX: 139, armRX: 181, armLY: 252, armRY: 252 },
      { duration: 0.1, ease: 'power2.in' },
      at + 0.12,
    );
  }
  // He rubs his tummy round and round.
  private rub(tl: gsap.core.Timeline, at: number, turns: number) {
    const s = this.milo.s;
    const rub = { a: 0 };
    tl.fromTo(
      rub,
      { a: 0 },
      {
        a: turns,
        duration: turns * 0.8,
        ease: 'sine.inOut',
        onUpdate: () => {
          const a = rub.a * Math.PI * 2;
          s.armLX = 134 + 10 * Math.sin(a);
          s.armLY = 252 + 9 * (Math.cos(a) - 1);
          s.armRX = 186 - 10 * Math.sin(a);
          s.armRY = 252 + 9 * (Math.cos(a) - 1);
        },
      },
      at,
    );
  }
  // He chews, his head nodding with each bite, his mouth left to his voice.
  private munch(tl: gsap.core.Timeline, at: number, count: number) {
    for (let i = 0; i < count; i++) {
      this.M(
        tl,
        { headY: 2.5, headRot: i % 2 ? -1.5 : 1.5 },
        { duration: 0.19, ease: 'sine.inOut' },
        at + i * 0.38,
      );
      this.M(tl, { headY: -0.5 }, { duration: 0.19, ease: 'sine.inOut' }, at + i * 0.38 + 0.19);
    }
    this.M(tl, { headY: 0, headRot: 0 }, { duration: 0.25, ease: 'sine.inOut' }, at + count * 0.38);
  }
  private crumbsFall(tl: gsap.core.Timeline, at: number) {
    tl.fromTo(this.p, { crumbs: 0 }, { crumbs: 1, duration: 1.2, ease: 'none', immediateRender: false }, at);
    tl.set(this.p, { crumbs: 0 }, at + 1.21);
  }

  // Where the cheese's point is when it is his hat.
  private hat(): { x: number; y: number; rot: number } {
    const s = this.milo.s;
    const local = headLocal(s, hatPoint);
    const lifted = { x: local.x - 6 * this.p.tip, y: local.y - 22 * this.p.tip };
    const world = this.world(lifted);
    return { ...world, rot: hatTurn + s.headRot + s.rot - 14 * this.p.tip };
  }

  protected draw(time: number) {
    const { p } = this;
    const s = this.milo.s;
    // The marks drawn in his box move as he does.
    const inner = this.part('milo').querySelector('[data-p="milo"]')!.getAttribute('transform') ?? '';
    this.part('marks').setAttribute('transform', inner);
    const bubble = this.part('bubble');
    bubble.setAttribute('opacity', Math.min(1, p.bubble * 2).toFixed(2));
    bubble.setAttribute(
      'transform',
      `translate(515 160) scale(${Math.max(0.001, p.bubble).toFixed(3)}) translate(-515 -160)`,
    );
    const thought = Math.round(p.thought);
    (['apple', 'water', 'cheese'] as const).forEach((food, index) =>
      this.part(`thought-${food}`).setAttribute('display', index === thought ? 'inline' : 'none'),
    );
    this.part('thought-bob').setAttribute(
      'transform',
      `translate(0 ${(this.still ? 0 : 3 * Math.sin(time * 2.2)).toFixed(1)})`,
    );
    this.part('rumble').setAttribute('opacity', Math.max(0, Math.min(1, p.rumble)).toFixed(2));
    this.rumbles.forEach(el => el.setAttribute('transform', `scale(${(0.6 + 0.5 * p.rumble).toFixed(3)})`));
    this.part('crumbs').setAttribute('fill', crumbColours[p.cheeseHeld > 0 ? 'cheese' : 'apple']);
    this.crumbEls.forEach((crumb, index) => {
      const t = p.crumbs;
      crumb.setAttribute('opacity', t <= 0 || t >= 1 ? '0' : Math.min(1, (1 - t) * 3).toFixed(2));
      const fall = Math.min(1, t / 0.45);
      crumb.setAttribute(
        'transform',
        `translate(${((index - 1) * 8 * fall).toFixed(1)} ${(-24 + 30 * fall * fall).toFixed(1)})`,
      );
    });
    // The apple.
    const apple = this.part('apple');
    apple.setAttribute('display', p.apple > 0 ? 'inline' : 'none');
    if (p.apple > 0) {
      const right = this.paw('R');
      const left = this.paw('L');
      const x = lerp(p.appleX, lerp(right.x, left.x, p.appleLeft), p.appleHeld);
      const y = lerp(p.appleY, lerp(right.y, left.y, p.appleLeft), p.appleHeld);
      place(apple, x, y, p.appleTurn + s.rot * p.appleHeld, scale);
      this.appleBites.forEach((bite, index) =>
        bite.setAttribute('r', (Math.max(0, Math.min(1, p.appleBites - index)) * biteR).toFixed(1)),
      );
    }
    // The glass.
    const right = this.paw('R');
    const gx = lerp(p.glassX, right.x, p.glassHeld);
    const gy = lerp(p.glassY, right.y, p.glassHeld);
    const turn = p.glassTurn + s.rot * p.glassHeld;
    place(this.part('glass'), gx, gy, turn, scale);
    this.drink.setAttribute('transform', drinkTransform(turn, p.full));
    // Where its rim is: water is poured into it there, and the last drop falls from it.
    const c = Math.cos((turn * Math.PI) / 180);
    const sn = Math.sin((turn * Math.PI) / 180);
    const rim = { x: gx + scale * (-18 * c + 66 * sn), y: gy + scale * (-18 * sn - 66 * c) };
    const pour = this.part('pour');
    pour.setAttribute('opacity', p.pour.toFixed(2));
    pour.setAttribute('d', `M${rim.x.toFixed(1)} 0V${rim.y.toFixed(1)}`);
    const drop = this.part('drop');
    drop.setAttribute('opacity', p.drop > 0 && p.drop < 1 && Math.abs(turn) > 120 ? '1' : '0');
    place(drop, rim.x, rim.y + p.drop * 90);
    // The cheese.
    const head = this.hat();
    place(
      this.part('cheese'),
      lerp(head.x, right.x + p.cheeseDX * scale, p.cheeseHeld),
      lerp(head.y, right.y + p.cheeseDY * scale, p.cheeseHeld),
      lerp(head.rot, s.rot, p.cheeseHeld) + p.cheeseTurn,
      scale,
    );
    this.cheeseBites.forEach((bite, index) =>
      bite.setAttribute('r', (Math.max(0, Math.min(1, p.cheeseBites - index)) * biteR).toFixed(1)),
    );
  }
}

function Thought({ food }: { food: Food }) {
  return (
    <g data-s={`thought-${food}`} display="none">
      <svg x="520" y="40" width="100" height="100" role="img" aria-label={`Milo pense à ${foods[food].name}`}>
        <FoodArt food={food} />
      </svg>
    </g>
  );
}

// One picture of the story: a page, told for the `run`-th time.
export function SnackPicture({ scene, run }: { scene: SnackScene; run: number }) {
  const svg = useRef<SVGSVGElement>(null);
  const stage = useRef<SnackStage | null>(null);
  useLayoutEffect(() => {
    const made = new SnackStage(svg.current!);
    stage.current = made;
    return () => {
      made.destroy();
      stage.current = null;
    };
  }, []);
  useLayoutEffect(() => stage.current?.show(scene, 0, run), [scene, run]);
  return (
    <div className="story-scene-frame">
      <svg ref={svg} viewBox="0 0 800 380" role="img" aria-label={labels[scene]}>
        <defs>
          <pattern id="snack-wall" width="50" height="380" patternUnits="userSpaceOnUse">
            <rect width="50" height="380" fill="#eaf0e4" />
            <rect x="49" width="2" height="380" fill="#e0e8da" />
          </pattern>
        </defs>
        <rect width="800" height="380" fill="url(#snack-wall)" />
        <path d="M80 226V116a73 73 0 0 1 146 0v110Z" fill="#cce5ea" stroke="#6d929d" strokeWidth="6" />
        <rect y="300" width="800" height="80" fill="#d4ac7e" />
        <rect y="300" width="800" height="10" fill="#a97d59" />
        <ellipse cx="379" cy="356" rx="120" ry="7" fill="#a97d59" opacity=".45" />
        <g data-s="milo" transform={`translate(${miloAt.x} ${miloAt.y}) scale(${scale})`}>
          <MiloPuppet outfit="apron" />
        </g>
        <g data-s="glass">
          <Glass drink="water" />
        </g>
        <path data-s="pour" opacity="0" fill="none" stroke="#79b8cb" strokeWidth="9" strokeLinecap="round" />
        <path
          data-s="drop"
          opacity="0"
          d="M0 0c-3 8-11 14-11 22a11 11 0 0 0 22 0c0-8-8-14-11-22Z"
          fill="#88bdcf"
          stroke="#527c92"
          strokeWidth="2.5"
        />
        <g data-s="apple" display="none">
          <BittenFood food="apple" {...miloFood} />
        </g>
        <g data-s="cheese">
          <BittenFood food="cheese" {...miloFood} />
        </g>
        <g transform={`translate(${miloAt.x} ${miloAt.y}) scale(${scale})`}>
          <g data-s="marks">
            <g data-s="rumble" opacity="0">
              <Rumble />
            </g>
            <g data-s="crumbs" fill={crumbColours.apple} stroke="#a97d59" strokeWidth="1.2">
              <circle cx="146" cy="196" r="4.5" opacity="0" />
              <circle cx="176" cy="204" r="3.5" opacity="0" />
              <circle cx="158" cy="214" r="3" opacity="0" />
            </g>
          </g>
        </g>
        <g data-s="bubble" opacity="0">
          <ellipse cx="570" cy="91" rx="70" ry="57" fill="#fffdf6" stroke="#9db2c1" strokeWidth="2" />
          <ellipse cx="505" cy="146" rx="10" ry="8" fill="#fffdf6" stroke="#9db2c1" strokeWidth="2" />
          <ellipse cx="490" cy="162" rx="6" ry="5" fill="#fffdf6" stroke="#9db2c1" strokeWidth="2" />
          <g data-s="thought-bob">
            <Thought food="apple" />
            <Thought food="water" />
            <Thought food="cheese" />
          </g>
        </g>
      </svg>
    </div>
  );
}
