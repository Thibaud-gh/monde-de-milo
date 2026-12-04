import type { CSSProperties, ReactNode } from 'react';
import type { Mover } from '../content/garden';
import { footLength, gaits, groundSeconds, sole, type GaitName } from '../lib/gait';
import { MouseHead } from './MouseStory';

// Milo and the mouse seen from the side, facing left. Walking or running, their legs bend
// at the hip, the knee and the ankle; src/lib/gait.ts works out the angles. Standing, the
// same figure is laid down to sleep, tipped over to fall, and used as the side views of
// the turn. Drawn in MoveFigure's 320 × 400 box, standing on its ground.
export type SidePose = GaitName | 'stand';
// Happy, asleep, or surprised (« oh ! ») as they fall.
export type SideFace = 'happy' | 'asleep' | 'oh';
const ground = 380;
// How far a tuft of grass slides under them before it fades.
const slide = 340;

type Build = {
  // The length of one leg segment, and where the hip and the shoulder are.
  leg: number;
  hipX: number;
  shoulder: [number, number];
  legWidth: number;
  armWidth: number;
  // The arm hanging for the walk, and bent for the run.
  arms: Record<GaitName, string>;
  // How high the run's flight carries the body, on top of what the legs give.
  air: number;
  near: { limb: string; foot: string };
  far: { limb: string; foot: string };
};

const builds: Record<Mover, Build> = {
  milo: {
    leg: 50,
    hipX: 168,
    shoulder: [172, 206],
    legWidth: 32,
    armWidth: 28,
    arms: { walk: 'v68', run: 'l8 38-40 10' },
    air: 0,
    near: { limb: '#C18B58', foot: '#B47D4F' },
    far: { limb: '#A9764B', foot: '#96673F' },
  },
  mouse: {
    leg: 30,
    hipX: 176,
    shoulder: [168, 260],
    legWidth: 12,
    armWidth: 11,
    arms: { walk: 'v32', run: 'l4 17-18 5' },
    // Her legs are short: without this she would not be seen leaving the ground.
    air: 24,
    near: { limb: '#a49db7', foot: '#e9a9a9' },
    far: { limb: '#8f88a3', foot: '#d79b9b' },
  },
};

function Leg({ build, leg, far = false }: { build: Build; leg: number; far?: boolean }) {
  const { hipX: x, legWidth } = build;
  const y = ground - (2 + sole) * leg;
  const colors = far ? build.far : build.near;
  const joint = (at: number): CSSProperties => ({ transformOrigin: `${x}px ${at}px` });
  return (
    <g className={far ? 'gait-far' : undefined} fill="none" strokeLinecap="round">
      <g className="gait-hip" style={joint(y)}>
        <path d={`M${x} ${y}v${leg}`} stroke={colors.limb} strokeWidth={legWidth} />
        <g className="gait-knee" style={joint(y + leg)}>
          <path d={`M${x} ${y + leg}v${leg}`} stroke={colors.limb} strokeWidth={legWidth * 0.9} />
          <g className="gait-ankle" style={joint(y + 2 * leg)}>
            <path
              d={`M${x} ${y + 2 * leg}h${-footLength * leg}`}
              stroke={colors.foot}
              strokeWidth={2 * sole * leg}
            />
          </g>
        </g>
      </g>
    </g>
  );
}

function Arm({ build, gait, far = false }: { build: Build; gait: GaitName; far?: boolean }) {
  // Standing still, the arm hangs as it does in the walk.
  const [x, y] = build.shoulder;
  return (
    <path
      className={`gait-arm ${far ? 'gait-far' : ''}`}
      style={{ transformOrigin: `${x}px ${y}px` }}
      d={`M${x} ${y}${build.arms[gait]}`}
      fill="none"
      stroke={far ? build.far.limb : build.near.limb}
      strokeWidth={build.armWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  );
}

function MiloBody() {
  return (
    <>
      <ellipse cx="166" cy="236" rx="60" ry="68" fill="#C18B58" />
      {/* His apron from the side: the bib in front, the skirt around him, a bow behind. */}
      <path d="M140 184q26-12 54 4" fill="none" stroke="#365878" strokeWidth="8" strokeLinecap="round" />
      <path d="M222 224q20-14 22 2-4 10-22-2 16 4 20 18-14 4-20-18Z" fill="#365878" />
      <path
        d="M110 226c-4-22 6-40 24-48l20-2 8 52q32 6 62-4c8 24 4 46-4 64q-54 20-108 0c-8-20-10-42-4-62Z"
        fill="#365878"
      />
      <path d="M150 250h42v26c-13 8-29 8-42 0Z" fill="#F8D767" />
      <path d="m155 256 9 8 9-8 9 8 6-8" fill="none" stroke="#E8BB43" strokeWidth="2" />
    </>
  );
}

function MiloHead({ face }: { face: SideFace }) {
  return (
    <>
      <circle cx="108" cy="52" r="30" fill="#A9764B" />
      <circle cx="202" cy="54" r="35" fill="#B47D4F" />
      <circle cx="202" cy="55" r="20" fill="#DEB78B" />
      <ellipse cx="152" cy="112" rx="88" ry="84" fill="#C18B58" />
      <ellipse cx="94" cy="136" rx="43" ry="33" fill="#E8C7A0" />
      <ellipse cx="58" cy="123" rx="13" ry="10" fill="#47362F" />
      {face === 'oh' ? (
        <>
          <ellipse cx="80" cy="152" rx="8" ry="10" fill="#47362F" />
          <ellipse cx="121" cy="98" rx="6" ry="8" fill="#47362F" />
        </>
      ) : (
        <>
          <path d="M63 134q2 19 28 13" fill="none" stroke="#47362F" strokeWidth="4" strokeLinecap="round" />
          <path
            d={face === 'asleep' ? 'M112 97q10 9 20 0' : 'M112 100q10-12 20 0'}
            fill="none"
            stroke="#47362F"
            strokeWidth="6"
            strokeLinecap="round"
          />
        </>
      )}
      <ellipse cx="150" cy="140" rx="14" ry="8" fill="#D59A79" />
      <path d="m150 35 5-7m13 5 3-8" stroke="#A87349" strokeWidth="3" strokeLinecap="round" />
    </>
  );
}

function MouseBody({ face }: { face: SideFace }) {
  return (
    <>
      <ellipse cx="172" cy="278" rx="42" ry="44" fill="#b7b1c6" />
      <ellipse cx="154" cy="284" rx="20" ry="28" fill="#efeaf3" />
      <g transform="translate(52.4 125.3) scale(1.457)">
        <path d="M53 82h31l-15 22Z" fill="#f8d767" stroke="#e8bb43" strokeWidth="2" strokeLinejoin="round" />
        <MouseHead eyes={face === 'asleep' ? 'shut' : face === 'oh' ? 'open' : 'happy'} />
      </g>
    </>
  );
}

export function SideFigure({
  who,
  pose,
  face = 'happy',
  leg,
  tail = true,
}: {
  who: Mover;
  pose: SidePose;
  face?: SideFace;
  // Shorter legs, to stand as tall as the figure seen from the front.
  leg?: number;
  // Lying on her back, the mouse's tail is drawn on the ground instead.
  tail?: boolean;
}) {
  const build = builds[who];
  const length = leg ?? build.leg;
  const hip: CSSProperties = { transformOrigin: `${build.hipX}px ${ground - (2 + sole) * length}px` };
  // The body is drawn for the full legs; shorter ones bring it down.
  const lower = `translate(0 ${(2 + sole) * (build.leg - length)})`;
  const gait = pose === 'stand' ? undefined : pose;
  const seconds = gait && groundSeconds(gaits[gait], length, slide);
  const behind: ReactNode =
    who === 'mouse' && tail ? (
      <path
        d="M206 294q48 10 44-28-4-18-18-10"
        fill="none"
        stroke="#e9a9a9"
        strokeWidth="7"
        strokeLinecap="round"
      />
    ) : undefined;
  return (
    <g
      className={gait && `gait-${gait}`}
      style={{ '--leg': `${length}px`, '--air': `${build.air}px` } as CSSProperties}
    >
      {/* The grass slides back under their feet: slowly for the walk, fast for the run. */}
      {seconds && (
        <g stroke="#4F7347" strokeWidth="3" strokeLinecap="round">
          {[0, 1, 2].map(i => (
            <path
              key={i}
              className="gait-tuft"
              style={{ animationDuration: `${seconds}s`, animationDelay: `${(-seconds * i) / 3}s` }}
              d="M-10 394l-5-11m5 11v-14m0 14 6-10"
            />
          ))}
        </g>
      )}
      <g className="gait-bob">
        <g className="gait-torso" style={hip}>
          <g transform={lower}>
            {behind}
            <Arm build={build} gait={gait ?? 'walk'} far />
          </g>
        </g>
        <Leg build={build} leg={length} far />
        <Leg build={build} leg={length} />
        <g className="gait-torso" style={hip}>
          <g transform={lower}>
            {who === 'milo' ? (
              <>
                <MiloBody />
                <MiloHead face={face} />
              </>
            ) : (
              <MouseBody face={face} />
            )}
            <Arm build={build} gait={gait ?? 'walk'} />
          </g>
        </g>
      </g>
    </g>
  );
}

// How fast the ground goes by under their walk or their run, in the figure's units per
// second: a figure that really crosses a picture has to move at this speed for its feet
// not to slip.
export function groundSpeed(who: Mover, gait: GaitName) {
  const { front, back, stance, seconds } = gaits[gait];
  return ((front + back) * builds[who].leg) / (stance * seconds);
}

// Where the tips of the toes and of the nose are: a figure that has fallen forward
// rests on them.
export function sideTips(who: Mover) {
  const build = builds[who];
  const toes = { x: build.hipX - (footLength + sole) * build.leg, y: ground };
  return { toes, nose: who === 'milo' ? { x: 46, y: 123 } : { x: 67, y: 217 } };
}
// The back of the head and body, which lie on the ground when they sleep.
export const sideBack: Record<Mover, number> = { milo: 238, mouse: 216 };
export const sideTop: Record<Mover, number> = { milo: 28, mouse: 128 };

// The mouse seen from the front and from behind, her arms out, for the turn. She stands
// as tall as she does from the side.
export function MouseTurned({ back = false }: { back?: boolean }) {
  return (
    <>
      {!back && (
        <path
          d="M196 300q46 8 42-28-4-18-18-10"
          fill="none"
          stroke="#e9a9a9"
          strokeWidth="7"
          strokeLinecap="round"
        />
      )}
      <path d="M146 316v50M174 316v50" stroke="#a49db7" strokeWidth="12" strokeLinecap="round" />
      <ellipse cx="146" cy="372" rx="14" ry="8" fill="#e9a9a9" />
      <ellipse cx="174" cy="372" rx="14" ry="8" fill="#e9a9a9" />
      <path
        d="M124 268q-22-2-36-18M196 268q22-2 36-18"
        fill="none"
        stroke="#a49db7"
        strokeWidth="12"
        strokeLinecap="round"
      />
      <ellipse cx="160" cy="280" rx="44" ry="44" fill="#b7b1c6" />
      <circle cx="128" cy="160" r="27" fill="#b7b1c6" />
      <circle cx="192" cy="160" r="27" fill="#b7b1c6" />
      {back ? (
        <>
          <circle cx="160" cy="204" r="44" fill="#b7b1c6" />
          <path
            d="M146 244h28l-14 18Z"
            fill="#f8d767"
            stroke="#e8bb43"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <path
            d="M160 314q62 26 78-24 6-24-16-18"
            fill="none"
            stroke="#e9a9a9"
            strokeWidth="7"
            strokeLinecap="round"
          />
        </>
      ) : (
        <>
          <circle cx="128" cy="160" r="16" fill="#f2c1c1" />
          <circle cx="192" cy="160" r="16" fill="#f2c1c1" />
          <ellipse cx="160" cy="288" rx="27" ry="32" fill="#efeaf3" />
          <path
            d="M138 246h44l-22 32Z"
            fill="#f8d767"
            stroke="#e8bb43"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <circle cx="160" cy="204" r="44" fill="#b7b1c6" />
          <ellipse cx="131" cy="216" rx="10" ry="6" fill="#e9a9a9" opacity=".65" />
          <ellipse cx="189" cy="216" rx="10" ry="6" fill="#e9a9a9" opacity=".65" />
          <path
            d="M132 220l-22-4m22 10-20 7M188 220l22-4m-22 10 20 7"
            fill="none"
            stroke="#8d86a0"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <circle cx="160" cy="217" r="7" fill="#e58a8a" />
          <path
            d="M138 201q8-10 16 0M166 201q8-10 16 0"
            fill="none"
            stroke="#47362f"
            strokeWidth="4.4"
            strokeLinecap="round"
          />
          <path d="M151 229q9 7 18 0" fill="none" stroke="#47362f" strokeWidth="3.6" strokeLinecap="round" />
        </>
      )}
    </>
  );
}
