import type { ReactNode } from 'react';
import { moves, movers, type Move, type Mover } from '../content/garden';
import { Milo } from './Art';
import { Mouse, type MouseArms } from './MouseStory';

// Milo or the mouse doing one of the garden's five moves. The pose shows the move
// even when animations are turned off; the animation and the marks around the figure
// (notes, « Zzz », speed lines) make it unmistakable.
const mouseArms: Record<Move, MouseArms> = {
  jump: 'up',
  dance: 'hello',
  turn: 'forward',
  run: 'forward',
  sleep: 'down',
};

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
        <text x={small ? 214 : 236} y={small ? 196 : 92} fontSize="34">
          Z
        </text>
        <text x={small ? 240 : 264} y={small ? 168 : 62} fontSize="26">
          z
        </text>
        <text x={small ? 260 : 286} y={small ? 146 : 38} fontSize="20">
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
}: {
  who: Mover;
  move: Move;
  // A figure on a card keeps its pose but does not move until it is chosen.
  still?: boolean;
  className?: string;
  label?: string;
}) {
  const figure: ReactNode =
    who === 'milo' ? (
      <svg x="0" y="34" width="320" height="350">
        <Milo move={move} />
      </svg>
    ) : (
      <svg x="58" y="164" width="204" height="218" viewBox="0 0 140 150">
        <Mouse arms={mouseArms[move]} eyes={move === 'sleep' ? 'shut' : 'happy'} />
      </svg>
    );
  return (
    <svg
      className={`garden-figure garden-figure-${who} ${still ? 'garden-still' : ''} ${className}`}
      viewBox="0 0 320 400"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <ellipse
        className={`garden-shadow garden-shadow-${move}`}
        cx="160"
        cy="386"
        rx={who === 'milo' ? 112 : 70}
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
