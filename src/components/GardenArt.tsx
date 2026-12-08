import gsap from 'gsap';
import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { moves, movers, type Move, type Mover } from '../content/garden';
import { Milo, MiloBack } from './Art';
import { MouseTurned, SideFigure, sideBack, sideTips, sideTop } from './GaitArt';
import { MiloFigure, MouseFigure } from './rig/Figures';
import { miloRest } from './rig/MiloRig';
import { mouseRest } from './rig/MouseRig';
import { liftAt, miloMoves, mouseMoves, noteAt, noteCount, shadowAt } from './rig/moveActs';

// Milo or the mouse doing one of the garden's moves. The pose shows the move
// even when animations are turned off; the animation and the marks around the figure
// (notes, « Zzz », speed lines) make it unmistakable. Jumping and dancing face us, played
// by the puppets; walking and running are seen from the side, where the legs tell them
// apart; they sleep and fall lying on the ground; and the turn goes through all four sides.
const ground = 380;
const wide = 300;

type Leaping = 'jump' | 'dance';
const facingActs = {
  milo: { jump: miloMoves.jump, dance: miloMoves.dance },
  mouse: { jump: mouseMoves.jump, dance: mouseMoves.dance },
};

// Milo and the mouse facing us, as puppets that jump or dance (moveActs.ts), at their
// usual size and place in MoveFigure's box. The mark `garden-box` lets the act find
// MoveFigure's box, where it moves the shadow and the marks.
function Facing({
  who,
  move,
  still,
  speaks,
}: {
  who: Mover;
  move: Leaping;
  still: boolean;
  speaks: boolean;
}) {
  const hook = <g data-x="garden-box" />;
  return who === 'milo' ? (
    <MiloFigure
      act={facingActs.milo[move]}
      still={still}
      speaks={speaks}
      outfit="apron"
      x={0}
      y={34}
      width={320}
      height={350}
    >
      {hook}
    </MiloFigure>
  ) : (
    <MouseFigure
      act={facingActs.mouse[move]}
      still={still}
      speaks={speaks}
      x={58}
      y={164}
      width={204}
      height={218}
    >
      {hook}
    </MouseFigure>
  );
}

// Where the body is in the pose of a jump or a dance: what a still card shows.
function posed(who: Mover, move: Leaping) {
  return { ...(who === 'milo' ? miloRest : mouseRest), ...facingActs[who][move].pose };
}

// The shadow of a jump or a dance, drawn under the puppet where it is in the act's pose.
export function PuppetShadow({ who, move }: { who: Mover; move: Leaping }) {
  return <ellipse data-mark="shadow" cy="386" fill="#65885C" {...shadowAt(who, posed(who, move))} />;
}

// The lines under a jump, or the notes of a dance, where they are in the act's pose; the
// act moves them with the puppet.
export function PuppetMarks({ who, move }: { who: Mover; move: Leaping }) {
  const body = posed(who, move);
  if (move === 'jump')
    return (
      <path
        data-mark="lift"
        fill="none"
        stroke="#9DB2C1"
        strokeWidth="6"
        strokeLinecap="round"
        {...liftAt(who, body)}
      />
    );
  return (
    <g fill="#365878">
      {Array.from({ length: noteCount }, (_, i) => (
        <g key={i} data-mark="note" {...noteAt(who, i, body, 0)}>
          <ellipse cx="0" cy="26" rx="11" ry="8" transform="rotate(-20 0 26)" />
          <path d="M9 24V-8l18 6v8l-18-6" stroke="#365878" strokeWidth="4" strokeLinejoin="round" />
        </g>
      ))}
    </g>
  );
}

// Asleep on their back, the head to the right, as long as the box is wide.
function Asleep({ who }: { who: Mover }) {
  const length = ground - sideTop[who];
  const scale = Math.min(1, wide / length);
  const left = (320 - scale * length) / 2;
  return (
    <>
      {who === 'mouse' && (
        <path
          d="M104 372q-34 10-64 0-10-6-4-12"
          fill="none"
          stroke="#e9a9a9"
          strokeWidth="7"
          strokeLinecap="round"
        />
      )}
      <g
        transform={`translate(${left - scale * sideBack[who]} ${ground * (1 - scale)}) scale(${scale}) rotate(90 ${sideBack[who]} ${ground})`}
      >
        <SideFigure who={who} pose="stand" face="asleep" tail={false} />
      </g>
    </>
  );
}

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const round = (value: number) => Math.round(value * 100) / 100;

// Falling forward, again and again: a wobble back and forth, a tip that speeds up as it
// goes, down onto the nose and the toes with a bounce, sliding a little so that they end
// up in the middle of the box, dizzy stars popping out, and back up with a sway. Still,
// or with reduced motion, they lie on the ground with the stars.
const starPlaces: Record<Mover, [number, number][]> = {
  milo: [
    [48, 200],
    [92, 176],
    [136, 200],
  ],
  mouse: [
    [78, 222],
    [121, 198],
    [164, 222],
  ],
};
function Falling({ who, still }: { who: Mover; still: boolean }) {
  const { toes, nose } = sideTips(who);
  const length = ground - sideTop[who];
  const scale = Math.min(1, 290 / length);
  const turn = 180 - (Math.atan2(nose.y - toes.y, nose.x - toes.x) * 180) / Math.PI - 360;
  const start = 160 * (1 - scale) + scale * toes.x;
  const slide = (160 + scale * length * 0.47 - start) / scale;
  // `tip` is how far over they are, in degrees; `along` how much of the slide is done.
  const place = (tip: number, along: number) =>
    `translate(${round(slide * along)} 0) rotate(${round(tip)} ${toes.x} ${toes.y})`;
  const shine = (x: number, y: number, size: number, spin: number) =>
    `translate(${x} ${y}) rotate(${round(spin)}) scale(${round(Math.max(0.001, size))})`;
  const body = useRef<SVGGElement>(null);
  const stars = useRef<SVGGElement>(null);
  useLayoutEffect(() => {
    const figure = body.current;
    const marks = stars.current;
    if (still || reducedMotion() || !figure || !marks) return;
    const fall = { tip: 0, along: 0 };
    const dizzy = [0, 1, 2].map(() => ({ size: 0, spin: 0, opacity: 0 }));
    const draw = () => {
      figure.setAttribute('transform', place(fall.tip, fall.along));
      [...marks.children].forEach((star, i) => {
        const [x, y] = starPlaces[who][i];
        star.setAttribute('transform', shine(x, y, dizzy[i].size, dizzy[i].spin));
        star.setAttribute('opacity', String(round(dizzy[i].opacity)));
      });
    };
    const once = gsap.timeline({ repeat: -1, onUpdate: draw });
    // Wobbling: back, forward, back a little, each sway quicker than the last.
    once
      .to(fall, { tip: 9, duration: 0.3, ease: 'sine.inOut' }, 0.1)
      .to(fall, { tip: -11, duration: 0.32, ease: 'sine.inOut' })
      .to(fall, { tip: 5, duration: 0.24, ease: 'sine.inOut' })
      // Over: slow at first, faster and faster, as things fall.
      .to(fall, { tip: turn, duration: 0.42, ease: 'power2.in' })
      .to(fall, { along: 1, duration: 0.42, ease: 'power1.in' }, '<')
      // Down: a bounce, a smaller one, and still.
      .to(fall, { tip: turn + 8, duration: 0.11, ease: 'power2.out' })
      .to(fall, { tip: turn, duration: 0.13, ease: 'power2.in' })
      .to(fall, { tip: turn + 2.5, duration: 0.07, ease: 'power2.out' })
      .to(fall, { tip: turn, duration: 0.08, ease: 'power2.in' });
    const down = 0.1 + 0.3 + 0.32 + 0.24 + 0.42;
    // The stars pop out one after the other, turn while they lie there, and go.
    dizzy.forEach((star, i) => {
      once
        .to(star, { size: 1, opacity: 1, duration: 0.3, ease: 'back.out(3)' }, down + 0.08 + i * 0.09)
        .to(star, { spin: 160, duration: 1.4, ease: 'none' }, down + 0.08 + i * 0.09)
        .to(star, { size: 0.4, opacity: 0, duration: 0.2, ease: 'power1.in' }, down + 1.35);
    });
    // Up again, swaying past standing and back.
    once
      .to(fall, { tip: 5, along: 0, duration: 0.5, ease: 'power2.out' }, down + 1.45)
      .to(fall, { tip: 0, duration: 0.55, ease: 'elastic.out(1, 0.4)' }, down + 1.95)
      .set({}, {}, down + 2.45);
    // Begin lying down, where the still card was, and get up from there.
    once.seek(down + 0.6);
    draw();
    return () => {
      once.kill();
      figure.setAttribute('transform', place(turn, 1));
      [...marks.children].forEach((star, i) => {
        const [x, y] = starPlaces[who][i];
        star.setAttribute('transform', shine(x, y, 1, 0));
        star.setAttribute('opacity', '1');
      });
    };
    // The drawing's numbers follow from `who`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [still, who]);
  return (
    <>
      <g transform={`translate(${160 * (1 - scale)} ${ground * (1 - scale)}) scale(${scale})`}>
        <g ref={body} transform={place(turn, 1)}>
          <SideFigure who={who} pose="stand" face="oh" />
        </g>
      </g>
      <g ref={stars} fill="#F2B640" stroke="#C98A1C" strokeWidth="2" strokeLinejoin="round">
        {starPlaces[who].map(([x, y]) => (
          <path key={x} transform={shine(x, y, 1, 0)} d="M0-13 4-4 13 0 4 4 0 13-4 4-13 0-4-4Z" />
        ))}
      </g>
    </>
  );
}

// The « Zzz » of a sleeper: each letter in turn rises from the head, grows and fades,
// a new one every little while. Still, or with reduced motion, all three show.
const snorePlaces: Record<Mover, [number, number, number][]> = {
  milo: [
    [244, 200, 34],
    [270, 170, 26],
    [292, 146, 20],
  ],
  mouse: [
    [214, 204, 34],
    [240, 176, 26],
    [260, 154, 20],
  ],
};
// The letters are drawn at one size and placed and sized by their transform: on the
// move each one is small near the head and grows as it goes.
const letterSize = 26;
const letterAt = (x: number, y: number, size: number) =>
  `translate(${round(x)} ${round(y)}) scale(${round(size / letterSize)})`;
function Snoring({ who, still }: { who: Mover; still: boolean }) {
  const letters = useRef<SVGGElement>(null);
  useLayoutEffect(() => {
    const group = letters.current;
    if (still || reducedMotion() || !group) return;
    const [first, , last] = snorePlaces[who];
    const each = [...group.children];
    const zs = each.map(() => ({ rise: 0, opacity: 0 }));
    const draw = () =>
      each.forEach((letter, i) => {
        const { rise, opacity } = zs[i];
        // It drifts up and to the side, swaying a little as it goes.
        const x = first[0] - 6 + (last[0] + 20 - first[0]) * rise + Math.sin(rise * Math.PI * 2) * 7;
        const y = first[1] + 10 + (last[1] - 24 - first[1]) * rise;
        letter.setAttribute('transform', letterAt(x, y, 14 + 26 * rise));
        letter.setAttribute('opacity', String(round(opacity)));
      });
    const snore = gsap.timeline({ onUpdate: draw });
    // A letter lives 2.6 s, and a new one sets off every 0.95 s.
    zs.forEach((z, i) => {
      const life = gsap.timeline({ repeat: -1, repeatDelay: 3 * 0.95 - 2.6 });
      life
        .set(z, { rise: 0, opacity: 0 })
        .to(z, { rise: 1, duration: 2.6, ease: 'power1.out' }, 0)
        .to(z, { opacity: 1, duration: 0.5, ease: 'power1.out' }, 0)
        .to(z, { opacity: 0, duration: 0.8, ease: 'power1.in' }, 1.8);
      snore.add(life, i * 0.95);
    });
    // Start with letters already on their way, as if they had been sleeping a while.
    snore.seek(4);
    draw();
    return () => {
      snore.kill();
      each.forEach((letter, i) => {
        const [x, y, size] = snorePlaces[who][i];
        letter.setAttribute('transform', letterAt(x, y, size));
        letter.setAttribute('opacity', '1');
      });
    };
  }, [still, who]);
  return (
    <g ref={letters} fill="#365878" fontFamily="Delius, cursive" fontWeight="700" fontSize={letterSize}>
      {snorePlaces[who].map(([x, y, size], i) => (
        <text key={i} transform={letterAt(x, y, size)}>
          Z
        </text>
      ))}
    </g>
  );
}

// Turning on the spot: from the front, from the side, from behind, from the other side.
function Turning({ who }: { who: Mover }) {
  // Milo's side view stands on shorter legs, to be as tall as he is from the front,
  // and moves over so that he turns about his middle.
  const side =
    who === 'milo' ? (
      <g transform="translate(14 0)">
        <SideFigure who="milo" pose="stand" leg={35} />
      </g>
    ) : (
      <SideFigure who="mouse" pose="stand" />
    );
  const views: ReactNode[] =
    who === 'milo'
      ? [
          <svg x="0" y="34" width="320" height="350">
            <Milo />
          </svg>,
          side,
          <svg x="0" y="34" width="320" height="350">
            <MiloBack />
          </svg>,
        ]
      : [<MouseTurned />, side, <MouseTurned back />];
  return (
    <>
      {views.map((view, i) => (
        <g key={i} className={`spin-view spin-${i + 1}`}>
          {view}
        </g>
      ))}
      <g className="spin-view spin-4" transform="translate(320 0) scale(-1 1)">
        {side}
      </g>
    </>
  );
}

function Marks({ move, who, still }: { move: Move; who: Mover; still: boolean }) {
  const small = who === 'mouse';
  if (move === 'sleep') return <Snoring who={who} still={still} />;
  if (move === 'run')
    return (
      <g className="garden-speed" stroke="#9DB2C1" strokeWidth="7" strokeLinecap="round">
        <path d={small ? 'M278 250h34M288 280h26M280 310h32' : 'M290 170h28M296 220h22M288 270h30'} />
      </g>
    );
  if (move === 'turn')
    return (
      <g className="garden-swirl" fill="none" stroke="#9DB2C1" strokeWidth="6" strokeLinecap="round">
        <path d="M64 372q96 34 192 0" />
        <path d="m244 360 14 12-18 6" />
        <path d="M88 346q72-22 144 0" strokeDasharray="4 14" />
      </g>
    );
  return null;
}

export function MoveFigure({
  who,
  move,
  still = false,
  className = '',
  label,
  close = false,
  speaks = false,
}: {
  who: Mover;
  move: Move;
  // A figure on a card keeps its pose but does not move until it is chosen.
  still?: boolean;
  className?: string;
  label?: string;
  // Frame the mouse closer, so she is as big as Milo on a card of her own.
  close?: boolean;
  // A jumping or dancing puppet's mouth follows its own voice.
  speaks?: boolean;
}) {
  const box = close && who === 'mouse' ? '10 116 300 284' : '0 0 320 400';
  const frame = `garden-figure garden-figure-${who} ${still ? 'garden-still' : ''} ${className}`;
  if (move === 'jump' || move === 'dance')
    return (
      <svg
        className={frame}
        viewBox={box}
        role={label ? 'img' : undefined}
        aria-label={label}
        aria-hidden={label ? undefined : true}
      >
        {/* Drawn again, where the act's pose puts them, whenever the card stops or starts:
            the act moves them while it plays. */}
        <PuppetShadow key={`shadow-${still}`} who={who} move={move} />
        <Facing who={who} move={move} still={still} speaks={speaks} />
        <PuppetMarks key={`marks-${still}`} who={who} move={move} />
      </svg>
    );
  const figure: ReactNode =
    move === 'walk' || move === 'run' ? (
      <SideFigure who={who} pose={move} />
    ) : move === 'sleep' ? (
      <Asleep who={who} />
    ) : move === 'fall' ? (
      <Falling who={who} still={still} />
    ) : (
      <Turning who={who} />
    );
  const lying = move === 'sleep';
  return (
    <svg
      className={frame}
      viewBox={box}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <ellipse
        cx="160"
        cy="386"
        rx={lying ? 140 : who === 'milo' ? 112 : 70}
        ry={who === 'milo' ? 13 : 9}
        fill="#65885C"
        opacity=".3"
      />
      <g className={`garden-move garden-move-${move}`}>{figure}</g>
      <Marks move={move} who={who} still={still} />
    </svg>
  );
}

export function moveLabel(who: Mover, move: Move) {
  return `${movers[who]} ${moves[move].third}`;
}
