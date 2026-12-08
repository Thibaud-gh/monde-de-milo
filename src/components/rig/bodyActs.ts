import gsap from 'gsap';
import type { Part } from '../../content/body';
import type { MiloAct, MouseAct } from './Figures';
import { EYES, type MiloRig } from './MiloRig';
import type { MouseRig } from './MouseRig';

// Garden chapter 2's pictures: Milo or the mouse showing one part of the body (BodyArt.tsx).
// Each act's `pose` is the card as it stands among the choices, where nothing but the
// ring may differ from one card to the next; its `play` is the small move that shows the
// part once the card is found, or named as an example. One part moves, the rest of the
// body hardly follows, and the move rests between goes. Every move stays inside its ring.
// See Figures.tsx for what an act is.

// The pieces of a puppet that its rig never writes to (a toe, a nose): an act may move
// them itself. They are found from the rig's anchors, which sit beside them.
function piecesOf(anchor: SVGElement, selector: string) {
  return [...(anchor.parentElement?.querySelectorAll<SVGElement>(selector) ?? [])];
}

// ---------- Milo ----------
// Milo is drawn in his 320 × 350 box, and the rings of BodyArt.tsx, moved into it, are:
// head (160, 116), nose (161, 137), hand (281, 178), belly (160, 250), foot (105, 322).

// BodyArt.tsx draws his toes again over him (`toesL`, `toesR`), as the puppet's are
// partly behind his tummy; they follow his feet.

// His eyes smile on every card, as they always have: they never blink, so a card that
// moves cannot show two figures out of step even for a blink.
const content = { eyes: EYES.happy };
const pawUp = { ...content, armRX: 281, armRY: 178, armRB: 16, palmR: 1 };

// He nods « oui » twice: a little lift first, then down and up, and down again, softer.
function nodding(tl: gsap.core.Timeline, rig: MiloRig) {
  const s = rig.s;
  const nod = gsap.timeline({ repeat: -1, repeatDelay: 1.7 });
  nod
    .to(s, { headY: -2, lookY: -0.1, duration: 0.16, ease: 'power2.out' })
    .to(s, { headY: 11, lookY: 0.55, duration: 0.2, ease: 'power2.inOut' })
    .to(s, { headY: -1, lookY: 0, duration: 0.22, ease: 'power2.inOut' })
    .to(s, { headY: 8, lookY: 0.4, duration: 0.2, ease: 'power2.inOut' })
    .to(s, { headY: 0, lookY: 0, duration: 0.5, ease: 'back.out(2)' });
  tl.add(nod, 0.2);
}

// He sniffs: his nose scrunches up three times, quickly, and his head lifts a little to
// follow the smell.
function sniffing(tl: gsap.core.Timeline, rig: MiloRig) {
  const s = rig.s;
  const [nose] = piecesOf(rig.anchor('ring-nose'), 'ellipse');
  const sniff = gsap.timeline({ repeat: -1, repeatDelay: 1.5 });
  sniff.to(s, { headY: -3, duration: 0.3, ease: 'power2.out' }, 0);
  for (let i = 0; i < 3; i++) {
    const at = 0.12 + i * 0.2;
    sniff
      .to(
        nose,
        { scaleX: 1.14, scaleY: 0.8, y: -2, svgOrigin: '161 136', duration: 0.07, ease: 'power2.out' },
        at,
      )
      .to(
        nose,
        { scaleX: 1, scaleY: 1, y: 0, svgOrigin: '161 136', duration: 0.12, ease: 'sine.inOut' },
        at + 0.07,
      );
  }
  sniff.to(s, { headY: 0, duration: 0.45, ease: 'power2.inOut' }, 0.75);
  tl.add(sniff, 0.2);
}

// He waves: a small dip, his paw swings out with a little overshoot, four waves, and it
// settles where it was.
function waving(tl: gsap.core.Timeline, rig: MiloRig) {
  const s = rig.s;
  const wave = gsap.timeline({ repeat: -1, repeatDelay: 1.6 });
  wave
    .to(s, { armRX: 277, armRY: 184, armRB: 19, duration: 0.16, ease: 'power2.inOut' })
    .to(s, { armRX: 290, armRY: 174, armRB: 11, headRot: 2, duration: 0.3, ease: 'back.out(2)' })
    .to(s, { armRX: 270, armRY: 177, armRB: 21, duration: 0.2, ease: 'sine.inOut', repeat: 3, yoyo: true })
    .to(s, { armRX: 281, armRY: 178, armRB: 16, headRot: 0, duration: 0.4, ease: 'back.out(1.6)' });
  tl.add(wave, 0.2);
}

// He brings his paw to his tummy and pats it three times: up gently, down quickly, his
// body giving a little at each pat. His paw stays there a moment, and pats again.
function patting(tl: gsap.core.Timeline, rig: MiloRig) {
  const s = rig.s;
  rig.to(tl, { armRX: 184, armRY: 254, armRB: -10 }, { duration: 0.45, ease: 'power2.out' }, 0.15);
  const pat = gsap.timeline({ repeat: -1, repeatDelay: 1.3 });
  for (let i = 0; i < 3; i++) {
    pat
      .to(s, { armRX: 194, armRY: 234, armRB: -16, duration: 0.2, ease: 'power2.out' })
      .to(s, { armRX: 184, armRY: 254, armRB: -10, duration: 0.09, ease: 'power3.in' })
      .to(s, { sy: 0.985, sx: 1.008, duration: 0.06, ease: 'power2.out' }, '<0.07')
      .to(s, { sy: 1, sx: 1, duration: 0.18, ease: 'power2.out' });
  }
  tl.add(pat, 0.7);
}

// He taps his foot three times, up gently and down quickly, then wiggles his toes one
// after the other, twice.
function tapping(tl: gsap.core.Timeline, rig: MiloRig, extra: (name: string) => SVGElement | null) {
  const s = rig.s;
  const toes = [...(extra('toesL')?.querySelectorAll('circle') ?? [])];
  const tap = gsap.timeline({ repeat: -1, repeatDelay: 1.4 });
  for (let i = 0; i < 3; i++) {
    tap
      .to(s, { footLY: 8, footL: -7, duration: 0.2, ease: 'power2.out' })
      .to(s, { footLY: 0, footL: 0, duration: 0.08, ease: 'power3.in' })
      .to({}, { duration: 0.1 });
  }
  tap.to(
    toes,
    {
      y: -4,
      duration: 0.13,
      ease: 'sine.inOut',
      stagger: { each: 0.09, repeat: 3, yoyo: true },
    },
    '+=0.25',
  );
  tl.add(tap, 0.2);
}

export const miloBodyActs: Record<Part, MiloAct> = {
  head: { pose: content, play: nodding },
  nose: { pose: content, play: sniffing },
  hand: { pose: pawUp, play: waving },
  belly: { pose: content, play: patting },
  foot: { pose: content, play: tapping },
};

// ---------- The mouse ----------
// The mouse faces left in her 140 × 150 box, and the rings, moved into it, are:
// head (62, 43), nose (15, 63), hand (124, 63), belly (71, 116), foot (62, 142).
// BodyArt.tsx draws her near foot (`foot`) again over the puppet, as her rig cannot move
// a foot alone, and the palm of her raised hand, which follows her hand.

// The mouse's own pieces, which her rig never writes to.
function mousePiece(rig: MouseRig, selector: string) {
  return rig.anchor('paw').closest('[data-p="mouse"]')?.querySelector<SVGElement>(selector) ?? null;
}

// She nods: her head lifts a touch, dips twice, and settles.
function mouseNodding(tl: gsap.core.Timeline, rig: MouseRig) {
  const s = rig.s;
  const nod = gsap.timeline({ repeat: -1, repeatDelay: 1.7 });
  nod
    .to(s, { headRot: 2, duration: 0.15, ease: 'power2.out' })
    .to(s, { headRot: -7, headY: 1.5, duration: 0.2, ease: 'power2.inOut' })
    .to(s, { headRot: 1, headY: 0, duration: 0.22, ease: 'power2.inOut' })
    .to(s, { headRot: -5, headY: 1, duration: 0.2, ease: 'power2.inOut' })
    .to(s, { headRot: 0, headY: 0, duration: 0.5, ease: 'back.out(2)' });
  tl.add(nod, 0.2);
}

// She sniffs: the tip of her nose puffs up four times, quickly, her whiskers twitch with
// it and her snout lifts a little.
function mouseSniffing(tl: gsap.core.Timeline, rig: MouseRig) {
  const s = rig.s;
  const nose = mousePiece(rig, 'circle[fill="#e58a8a"]');
  const whiskers = mousePiece(rig, 'path[stroke="#8d86a0"]');
  const sniff = gsap.timeline({ repeat: -1, repeatDelay: 1.5 });
  sniff.to(s, { headRot: 3, duration: 0.25, ease: 'power2.out' }, 0);
  for (let i = 0; i < 4; i++) {
    const at = 0.1 + i * 0.17;
    sniff
      .to(nose, { scale: 1.3, x: -0.6, y: -0.8, svgOrigin: '14 63', duration: 0.06, ease: 'power2.out' }, at)
      .to(nose, { scale: 1, x: 0, y: 0, svgOrigin: '14 63', duration: 0.1, ease: 'sine.inOut' }, at + 0.06)
      .to(whiskers, { rotation: -7, svgOrigin: '27 68', duration: 0.06, ease: 'power2.out' }, at)
      .to(whiskers, { rotation: 0, svgOrigin: '27 68', duration: 0.1, ease: 'sine.inOut' }, at + 0.06);
  }
  sniff.to(s, { headRot: 0, duration: 0.45, ease: 'power2.inOut' }, 0.8);
  tl.add(sniff, 0.2);
}

const showHand = { armFX: 124, armFY: 65, armFB: 12 };
// She waves the hand she holds up beside her, away from her snout: a dip, up with a
// little overshoot, four waves, and it settles.
function mouseWaving(tl: gsap.core.Timeline, rig: MouseRig) {
  const s = rig.s;
  const wave = gsap.timeline({ repeat: -1, repeatDelay: 1.6 });
  wave
    .to(s, { armFX: 121, armFY: 70, armFB: 14, duration: 0.16, ease: 'power2.inOut' })
    .to(s, { armFX: 128, armFY: 62, armFB: 8, duration: 0.3, ease: 'back.out(2)' })
    .to(s, { armFX: 118, armFY: 64, armFB: 16, duration: 0.2, ease: 'sine.inOut', repeat: 3, yoyo: true })
    .to(s, { ...showHand, duration: 0.4, ease: 'back.out(1.6)' });
  tl.add(wave, 0.2);
}

// She lays her near hand on her tummy and pats it three times, then keeps it there a
// moment.
function mousePatting(tl: gsap.core.Timeline, rig: MouseRig) {
  const s = rig.s;
  rig.to(tl, { armNX: 62, armNY: 117, armNB: 5 }, { duration: 0.45, ease: 'power2.out' }, 0.15);
  const pat = gsap.timeline({ repeat: -1, repeatDelay: 1.3 });
  for (let i = 0; i < 3; i++) {
    pat
      .to(s, { armNX: 55, armNY: 106, armNB: 2, duration: 0.2, ease: 'power2.out' })
      .to(s, { armNX: 62, armNY: 117, armNB: 5, duration: 0.08, ease: 'power3.in' })
      .to(s, { sy: 0.985, duration: 0.06, ease: 'power2.out' }, '<0.06')
      .to(s, { sy: 1, duration: 0.18, ease: 'power2.out' });
  }
  tl.add(pat, 0.7);
}

// She taps her near foot three times: its toes go up gently and come down quickly, the
// heel staying on the ground.
function mouseTapping(tl: gsap.core.Timeline, _rig: MouseRig, extra: (name: string) => SVGElement | null) {
  const foot = extra('foot');
  const tap = gsap.timeline({ repeat: -1, repeatDelay: 1.5 });
  for (let i = 0; i < 3; i++) {
    tap
      .to(foot, { rotation: 22, svgOrigin: '72 143', duration: 0.2, ease: 'power2.out' })
      .to(foot, { rotation: -2, svgOrigin: '72 143', duration: 0.08, ease: 'power3.in' })
      .to(foot, { rotation: 0, svgOrigin: '72 143', duration: 0.12, ease: 'power2.out' });
  }
  tl.add(tap, 0.2);
}

export const mouseBodyActs: Record<Part, MouseAct> = {
  head: { pose: {}, play: mouseNodding },
  nose: { pose: {}, play: mouseSniffing },
  hand: { pose: showHand, play: mouseWaving },
  belly: { pose: {}, play: mousePatting },
  foot: { pose: {}, play: mouseTapping },
};
