import type { CSSProperties, ReactNode } from 'react';
import { moves, movers, type Move, type Mover } from '../content/garden';
import { Milo, MiloBack } from './Art';
import { MouseTurned, SideFigure, sideBack, sideTips, sideTop } from './GaitArt';
import { Mouse } from './MouseStory';

// Milo or the mouse doing one of the garden's moves. The pose shows the move
// even when animations are turned off; the animation and the marks around the figure
// (notes, « Zzz », speed lines) make it unmistakable. Jumping and dancing face us;
// walking and running are seen from the side, where the legs tell them apart; they
// sleep and fall lying on the ground; and the turn goes through all four sides.
const ground = 380;
const wide = 300;

// Milo and the mouse as they usually face us, in MoveFigure's box.
function Facing({ who, move }: { who: Mover; move: Move }) {
  return who === 'milo' ? (
    <svg x="0" y="34" width="320" height="350">
      <Milo move={move} />
    </svg>
  ) : (
    <svg x="58" y="164" width="204" height="218" viewBox="0 0 140 150">
      <Mouse arms={move === 'jump' ? 'cheer' : 'down'} eyes="happy" dancing={move === 'dance'} />
    </svg>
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

// Falling forward: a wobble, then down onto the nose and the toes, sliding a little so
// that they end up in the middle of the box.
function Falling({ who }: { who: Mover }) {
  const { toes, nose } = sideTips(who);
  const length = ground - sideTop[who];
  const scale = Math.min(1, 290 / length);
  const turn = 180 - (Math.atan2(nose.y - toes.y, nose.x - toes.x) * 180) / Math.PI - 360;
  const start = 160 * (1 - scale) + scale * toes.x;
  const slide = (160 + scale * length * 0.47 - start) / scale;
  return (
    <g transform={`translate(${160 * (1 - scale)} ${ground * (1 - scale)}) scale(${scale})`}>
      <g
        className="garden-tumble"
        style={
          {
            transformOrigin: `${toes.x}px ${toes.y}px`,
            '--fall-turn': `${turn.toFixed(1)}deg`,
            '--fall-slide': `${slide.toFixed(1)}px`,
          } as CSSProperties
        }
      >
        <SideFigure who={who} pose="stand" face="oh" />
      </g>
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
          <Facing who="milo" move="turn" />,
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

function Marks({ move, who }: { move: Move; who: Mover }) {
  const small = who === 'mouse';
  if (move === 'dance')
    return (
      <g className="garden-notes" fill="#365878">
        {[
          [small ? 70 : 34, small ? 170 : 92, 1],
          [small ? 236 : 268, small ? 150 : 70, 0.8],
        ].map(([x, y, scale]) => (
          <g key={x} transform={`translate(${x} ${y}) scale(${scale})`}>
            <ellipse cx="0" cy="26" rx="11" ry="8" transform="rotate(-20 0 26)" />
            <path d="M9 24V-8l18 6v8l-18-6" stroke="#365878" strokeWidth="4" strokeLinejoin="round" />
          </g>
        ))}
      </g>
    );
  if (move === 'sleep')
    return (
      <g className="garden-zzz" fill="#365878" fontFamily="Delius, cursive" fontWeight="700">
        <text x={small ? 214 : 244} y={small ? 204 : 200} fontSize="34">
          Z
        </text>
        <text x={small ? 240 : 270} y={small ? 176 : 170} fontSize="26">
          z
        </text>
        <text x={small ? 260 : 292} y={small ? 154 : 146} fontSize="20">
          z
        </text>
      </g>
    );
  if (move === 'run')
    return (
      <g className="garden-speed" stroke="#9DB2C1" strokeWidth="7" strokeLinecap="round">
        <path d={small ? 'M278 250h34M288 280h26M280 310h32' : 'M290 170h28M296 220h22M288 270h30'} />
      </g>
    );
  if (move === 'walk') return null;
  if (move === 'fall')
    return (
      <g className="garden-dizzy" fill="#F2B640" stroke="#C98A1C" strokeWidth="2" strokeLinejoin="round">
        {(small
          ? [
              [78, 222],
              [121, 198],
              [164, 222],
            ]
          : [
              [48, 200],
              [92, 176],
              [136, 200],
            ]
        ).map(([x, y]) => (
          <path key={x} transform={`translate(${x} ${y})`} d="M0-13 4-4 13 0 4 4 0 13-4 4-13 0-4-4Z" />
        ))}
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
  return (
    <g className="garden-hop-marks" stroke="#9DB2C1" strokeWidth="6" strokeLinecap="round">
      <path d={small ? 'M94 340v-24M226 340v-24' : 'M44 360v-30M276 360v-30'} />
    </g>
  );
}

export function MoveFigure({
  who,
  move,
  still = false,
  className = '',
  label,
  close = false,
}: {
  who: Mover;
  move: Move;
  // A figure on a card keeps its pose but does not move until it is chosen.
  still?: boolean;
  className?: string;
  label?: string;
  // Frame the mouse closer, so she is as big as Milo on a card of her own.
  close?: boolean;
}) {
  const figure: ReactNode =
    move === 'walk' || move === 'run' ? (
      <SideFigure who={who} pose={move} />
    ) : move === 'sleep' ? (
      <Asleep who={who} />
    ) : move === 'fall' ? (
      <Falling who={who} />
    ) : move === 'turn' ? (
      <Turning who={who} />
    ) : (
      <Facing who={who} move={move} />
    );
  const lying = move === 'sleep';
  return (
    <svg
      className={`garden-figure garden-figure-${who} ${still ? 'garden-still' : ''} ${className}`}
      viewBox={close && who === 'mouse' ? '10 116 300 284' : '0 0 320 400'}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <ellipse
        className={`garden-shadow garden-shadow-${move}`}
        cx="160"
        cy="386"
        rx={lying ? 140 : who === 'milo' ? 112 : 70}
        ry={who === 'milo' ? 13 : 9}
        fill="#65885C"
        opacity=".3"
      />
      <g className={`garden-move garden-move-${move}`}>{figure}</g>
      <Marks move={move} who={who} />
    </svg>
  );
}

export function moveLabel(who: Mover, move: Move) {
  return `${movers[who]} ${moves[move].third}`;
}
