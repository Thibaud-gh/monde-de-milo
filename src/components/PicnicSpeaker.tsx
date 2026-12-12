import { useEffect, useMemo, useState } from 'react';
import type { Mover } from '../content/garden';
import type { CardScene } from './CardListening';
import { Icon } from './Icon';
import { MouseHands } from './PicnicArt';
import { MiloFigure, MouseFigure, type Act, type MiloAct, type MouseAct } from './rig/Figures';
import { EYES, type MiloPose, type MiloRig } from './rig/MiloRig';
import { MOUSE_EYES, type MousePose, type MouseRig } from './rig/MouseRig';

// Who speaks in garden chapter 4's listening game, « Sur la tête ! », shown above the cards
// in place of the written line, so that she sees which kind of line it is: one is about the
// one who speaks, the other is told to someone else. She does not mix them up; the picture
// shows what each form means:
// - « J’ai une pomme sur la tête ! »: the one who speaks, alone, both paws on their chest
//   (« me »), the line in a bubble at their mouth;
// - « Lève la pomme ! »: both, the one who speaks pointing at the other, who waits, and an
//   arrow from the bubble to the one told.
// Milo is always on the left and the mouse on the right, whoever speaks; nobody holds a
// food, which would give the answer. The bubble is the button that plays the line again;
// its tail fades with the one who speaks when they leave the strip.
//
// The one who speaks makes the gesture each time the line starts and holds it; the one
// told leans in a little, listening, and never raises a paw (« Lève » is an answer). Once
// she has found it, whoever is shown big in place of the cards fades from the strip; after
// an order the one who gave it stays, pleased. From one turn to the next the strip fades
// into the next one. Its height never changes (styles.css), so that the cards never move.

// The figure moves to an act's pose in 0.35 s (Figures.tsx); moves of `play` start after.
const start = 0.36;

// ---------- Milo ----------
// His 320 × 350 box: shoulders (97, 204) and (223, 204), chin at about y 205, tummy (160, 250).

// Standing, before the line starts.
const miloStand: MiloAct = { pose: {} };
// « Me »: both paws flat on his chest, high above his tummy, the backs of the paws to us,
// and his head up a little, looking at us.
const miloMe: MiloPose = {
  armLX: 134,
  armLY: 210,
  armLB: 26,
  palmL: 0,
  armRX: 186,
  armRY: 210,
  armRB: -26,
  palmR: 0,
  headY: -7,
};
const miloMeFrom: MiloPose = { armLX: 74, armLY: 246, armLB: 6, armRX: 246, armRY: 246, armRB: -6 };
// Telling the mouse, on his right: his right arm straight out at her, his head turned to
// her, leaning her way.
const miloPoint: MiloPose = {
  armRX: 314,
  armRY: 192,
  armRB: -4,
  palmR: 0,
  headRot: 7,
  lookX: 0.9,
  rot: 2,
};
const miloPointFrom: MiloPose = { armRX: 250, armRY: 226, armRB: -10, headRot: 4, lookX: 0.6, rot: 1 };
// Told by the mouse: facing her, leaning in, his paws empty and low.
const miloWait: MiloAct = {
  pose: { rot: 3, headRot: 6, lookX: 0.8, armLX: 76, armLY: 262, armRX: 246, armRY: 260 },
  play: (tl, rig) => {
    tl.to(rig.s, { rot: 4.5, headRot: 8, duration: 1.5, ease: 'sine.inOut', yoyo: true, repeat: -1 }, start);
  },
};
// Pleased, once the mouse has done what he told her: his arm down, smiling at her, big
// below him.
const miloPleased: MiloAct = {
  pose: { eyes: EYES.happy, headRot: 5, lookX: 0.5, lookY: 0.6, rot: 1 },
};

// ---------- The mouse ----------
// Her 140 × 150 box, facing left: shoulders (54, 96) and (93, 98), her chest the yellow
// bib below her chin (53 to 84, 82 to 104).

const mouseStand: MouseAct = { pose: {} };
// « Me »: both hands on her chest, on the bib, her head up a little.
const mouseMe: MousePose = {
  armNX: 58,
  armNY: 100,
  armNB: -10,
  armFX: 70,
  armFY: 96,
  armFB: 8,
  headRot: 4,
};
const mouseMeFrom: MousePose = { armNX: 42, armNY: 118, armFX: 104, armFY: 118 };
// Telling Milo, on her left (the way she faces): her near arm straight out at him.
const mousePoint: MousePose = { armNX: -22, armNY: 86, armNB: -4, headRot: 4, rot: -2 };
const mousePointFrom: MousePose = { armNX: 30, armNY: 106, armNB: -6, headRot: 2, rot: -1 };
// Told by Milo: leaning in to him, her hands empty and low.
const mouseWait: MouseAct = {
  pose: { rot: -6, headRot: 2, armNX: 50, armNY: 126, armNB: -2, armFX: 100, armFY: 128, armFB: 2 },
  play: (tl, rig) => {
    tl.to(rig.s, { rot: -8, headRot: 4, duration: 1.4, ease: 'sine.inOut', yoyo: true, repeat: -1 }, start);
  },
};
const mousePleased: MouseAct = { pose: { eyes: MOUSE_EYES.happy, headRot: -6 } };

// The gesture of the one who speaks, made once each time the line starts and held. The
// first time, it waits a little in the ready pose for the strip to fade in (styles.css),
// so that it is seen; when the line is played again, back a little and to it again.
type Gesture = 'me' | 'point';
type Rig<P> = { to(tl: gsap.core.Timeline, pose: P, vars?: gsap.TweenVars, at?: gsap.Position): unknown };
function gesture<P, R extends Rig<P>>([pose, from]: [P, P], again: boolean): Act<R, P> {
  return {
    pose,
    play: (tl, rig) => {
      const ready = again ? 0.2 : 0.4;
      rig.to(tl, from, { duration: ready, ease: again ? 'power2.in' : 'sine.inOut' }, 0);
      rig.to(tl, pose, { duration: again ? 0.42 : 0.5, ease: 'back.out(1.5)' }, ready);
    },
  };
}
const miloGestures: Record<Gesture, [MiloPose, MiloPose]> = {
  me: [miloMe, miloMeFrom],
  point: [miloPoint, miloPointFrom],
};
const mouseGestures: Record<Gesture, [MousePose, MousePose]> = {
  me: [mouseMe, mouseMeFrom],
  point: [mousePoint, mousePointFrom],
};

// The tail of the bubble, from its side down to the mouth of the one who speaks: Milo's,
// or the tip of the mouse's snout, which is in front of her mouth. It goes when they do.
function Tail({ who, gone }: { who: Mover; gone: boolean }) {
  const tip = who === 'milo' ? '2 42' : '12 50';
  return (
    <svg
      className={`picnic-tail picnic-tail-${who} ${gone ? 'picnic-gone' : ''}`}
      viewBox="0 0 56 62"
      aria-hidden="true"
    >
      <path d={`M56 6 ${tip} 56 24Z`} fill="#fffdf6" />
      <path
        d={`M56 6 ${tip} 56 24`}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <rect x="54.5" y="7" width="5" height="16" fill="#fffdf6" />
    </svg>
  );
}

// From the bubble to the one told, drawn going right, down to the mouse's head.
function Arrow({ to, gone }: { to: Mover; gone: boolean }) {
  return (
    <svg
      className={`picnic-arrow picnic-arrow-${to} ${gone ? 'picnic-gone' : ''}`}
      viewBox="0 0 74 80"
      aria-hidden="true"
    >
      <g fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 14Q44 10 58 52" />
        <path d="M46 46 60 64 68 42" />
      </g>
    </svg>
  );
}

// One turn's picture. It is made before the line starts: `heard` counts the starts since.
function Scene({ scene, leaving = false }: { scene: CardScene; leaving?: boolean }) {
  const { who, order, cue, found, replay } = scene;
  const speaker: Mover = order ? (who === 'milo' ? 'mouse' : 'milo') : who;
  const told = order ? who : undefined;
  const [firstCue] = useState(cue);
  const heard = cue - firstCue;
  const kind: Gesture = order ? 'point' : 'me';
  // A new act each time the line starts, so that the gesture is made again.
  const miloSpeaks = useMemo(
    () => (heard ? gesture<MiloPose, MiloRig>(miloGestures[kind], heard > 1) : miloStand),
    [kind, heard],
  );
  const mouseSpeaks = useMemo(
    () => (heard ? gesture<MousePose, MouseRig>(mouseGestures[kind], heard > 1) : mouseStand),
    [kind, heard],
  );
  const miloAct = told === 'milo' ? miloWait : found && order ? miloPleased : miloSpeaks;
  const mouseAct = told === 'mouse' ? mouseWait : found && order ? mousePleased : mouseSpeaks;
  // Shown big in place of the cards: the one who has the food, or the one told.
  const big = found ? who : undefined;
  const figure = (one: Mover) => (
    <div key={one} className={`picnic-who picnic-who-${one} ${big === one ? 'picnic-gone' : ''}`}>
      <span className="picnic-shadow" />
      {one === 'milo' ? (
        <MiloFigure className="picnic-who-figure" act={miloAct} outfit="none" speaks={speaker === 'milo'} />
      ) : (
        <MouseFigure className="picnic-who-figure" act={mouseAct} speaks={speaker === 'mouse'}>
          <MouseHands />
        </MouseFigure>
      )}
    </div>
  );
  const bubble = (
    <button
      key="line"
      className={`picnic-bubble picnic-bubble-${speaker}`}
      aria-label={`Réécouter : ${replay.line}`}
      disabled={replay.disabled}
      onClick={replay.onClick}
    >
      <span className="garden-says-sound">
        <Icon name="sound" />
      </span>
      <span lang="fr">{replay.line}</span>
      <Tail who={speaker} gone={big === speaker} />
    </button>
  );
  // Left to right: Milo, the line, the mouse.
  const parts = told
    ? told === 'mouse'
      ? [figure('milo'), bubble, <Arrow key="arrow" to="mouse" gone={found} />, figure('mouse')]
      : [figure('milo'), <Arrow key="arrow" to="milo" gone={found} />, bubble, figure('mouse')]
    : speaker === 'milo'
      ? [figure('milo'), bubble]
      : [bubble, figure('mouse')];
  return (
    <div
      className={`picnic-scene picnic-scene-${order ? 'order' : 'alone'} ${leaving ? 'picnic-scene-leaving' : ''}`}
      inert={leaving}
      aria-hidden={leaving || undefined}
    >
      {parts}
    </div>
  );
}

// How long the last turn's picture takes to fade, as in styles.css.
const fade = 300;

export function PicnicSpeaker(scene: CardScene) {
  // The picture of the turn before, fading while this one comes in.
  const [shown, setShown] = useState(scene);
  const [leaving, setLeaving] = useState<CardScene>();
  if (shown !== scene) {
    if (shown.turnId !== scene.turnId) setLeaving(shown);
    setShown(scene);
  }
  useEffect(() => {
    if (!leaving) return;
    const done = setTimeout(() => setLeaving(undefined), fade);
    return () => clearTimeout(done);
  }, [leaving]);
  return (
    <div className="picnic-says">
      {leaving && <Scene key={leaving.turnId} scene={leaving} leaving />}
      <Scene key={scene.turnId} scene={scene} />
    </div>
  );
}
