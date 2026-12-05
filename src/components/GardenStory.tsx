import { useId, useState, type AnimationEvent, type CSSProperties, type ReactNode } from 'react';
import { appleStory, type AppleScene } from '../content/gardenStory';
import { FoodArt, Milo } from './Art';
import { SideFigure, groundSpeed, sideTips } from './GaitArt';
import { MoveFigure } from './GardenArt';
import { Mouse, type MouseArms, type MouseEyes } from './MouseStory';
import { StoryPlayer } from './StoryPlayer';

const sceneLabels: Record<AppleScene, string> = {
  tree: 'Dans le jardin, la souris regarde une pomme tout en haut de l’arbre',
  'mouse-jump': 'La souris saute très haut sous la pomme, qui est encore trop haute',
  dash: 'La souris court vers l’arbre, bondit vers la pomme et tombe à plat ventre',
  milo: 'Milo arrive en marchant et parle à la souris',
  'milo-jump': 'Milo saute sous la pomme, qui est encore trop haute',
  climb: 'La souris est montée sur la tête de Milo et attrape la pomme',
  party: 'Milo danse et la souris tourne, la pomme posée dans l’herbe',
  share: 'La souris a coupé la pomme en deux et en donne une moitié à Milo',
  eat: 'Milo et la souris mangent chacun leur moitié de pomme',
};

// Draw a 320 × 400 move figure, or Milo's 320 × 350 box, at a place in the scene. The
// scene is drawn from 0 to 640 across and widened to the story frame's 800. `groups` are
// nested inside the box, the first outermost: whatever moves a figure is animated there,
// in the figure's own coordinates (feet at 160, 380), as the game's cards do. Animating a
// group around the box instead is not something the iPad has been seen to do.
export type Group = {
  className?: string;
  style?: CSSProperties;
  onAnimationEnd?: (event: AnimationEvent<SVGGElement>) => void;
};
export function At({
  x,
  y,
  width,
  groups = [],
  children,
}: {
  x: number;
  y: number;
  width: number;
  groups?: Group[];
  children: ReactNode;
}) {
  const inside = groups.reduceRight<ReactNode>(
    (content, group) => (
      <g className={group.className} style={group.style} onAnimationEnd={group.onAnimationEnd}>
        {content}
      </g>
    ),
    children,
  );
  return (
    <svg x={x} y={y} width={width} height={width * 1.25} viewBox="0 0 320 400" overflow="visible">
      {inside}
    </svg>
  );
}
// Where their feet are, and how big they are. Milo stands not quite twice as tall as the
// mouse, 183 to her 105, and he is much the wider of the two: any taller and he dwarfs
// her. On his head, her arms up, she reaches the apple that neither reaches alone. She is
// as tall standing as walking or running.
const grass = 372;
const miloWidth = 182;
const mouseWidth = 142;
const mouseScale = mouseWidth / 320;
const miloScale = miloWidth / 320;
const top = (width: number) => grass - (380 * width) / 320;
function MiloAt({ x, groups, children }: { x: number; groups?: Group[]; children: ReactNode }) {
  return (
    <At x={x} y={top(miloWidth)} width={miloWidth} groups={groups}>
      {children}
    </At>
  );
}
// The mouse is drawn facing left; `flip` turns her to face Milo on her right.
function MouseAt({
  x,
  lift = 0,
  flip = false,
  groups,
  children,
}: {
  x: number;
  lift?: number;
  flip?: boolean;
  groups?: Group[];
  children: ReactNode;
}) {
  return (
    <g transform={flip ? `translate(${2 * x + mouseWidth} 0) scale(-1 1)` : undefined}>
      <At x={x} y={top(mouseWidth) - lift} width={mouseWidth} groups={groups}>
        {children}
      </At>
    </g>
  );
}
// One unit of the scene, in the figure's own units: the keyframes count in scene units and
// multiply by `--u`, which is 1px for what is drawn in the scene itself (a shadow).
const mouseUnit = { '--u': `${(1 / mouseScale).toFixed(3)}px` } as CSSProperties;
const miloUnit = { '--u': `${(1 / miloScale).toFixed(3)}px` } as CSSProperties;
// A walk or a run that really crosses the picture: how far it comes in `seconds`, at the
// speed the feet push the grass back, so that they do not slip.
function travel(who: 'milo' | 'mouse', gait: 'walk' | 'run', seconds: number) {
  const distance = groundSpeed(who, gait) * (who === 'milo' ? miloScale : mouseScale) * seconds;
  return { '--travel': distance.toFixed(0), '--travel-seconds': `${seconds}s` } as CSSProperties;
}
// Whether the one who walks or runs in has arrived. The picture changes when the crossing
// ends, not when the voice does: the iPad starts a recording later than a computer, and
// someone waiting for the next line would tread on the spot. Replaying the page from its
// first line sends them back to the start.
export function useArrival(line: number) {
  const [arrived, setArrived] = useState(false);
  const [last, setLast] = useState(line);
  if (last !== line) {
    setLast(line);
    if (line === 0) setArrived(false);
  }
  const onAnimationEnd = (event: AnimationEvent<SVGGElement>) => {
    if (event.animationName === 'story-travel') setArrived(true);
  };
  return [arrived, onAnimationEnd] as const;
}
function StandingMilo(props: Parameters<typeof Milo>[0]) {
  return (
    <svg x="0" y="34" width="320" height="350" viewBox="0 0 320 350" overflow="visible">
      <Milo {...props} />
    </svg>
  );
}
// Drawn a little larger than on her game cards, to stand as tall as she does from the side.
export function StandingMouse({ arms = 'down', eyes = 'open' }: { arms?: MouseArms; eyes?: MouseEyes }) {
  return (
    <svg x="46" y="139" width="228" height="243" viewBox="0 0 140 150">
      <Mouse arms={arms} eyes={eyes} />
    </svg>
  );
}
export function Shadow({ x, className }: { x: number; className?: string }) {
  return <ellipse className={className} cx={x} cy="375" rx="34" ry="5" fill="#65885C" opacity=".4" />;
}

// Milo walks in from the right while the narrator says « Milo arrive. » and he says « Je
// marche ! », stops where his walk ends, facing us, and waves when he speaks to the mouse.
// The walk is a little shorter than the two lines, so that he is there before the third.
function MiloArrives({ line }: { line: number }) {
  const [arrived, onAnimationEnd] = useArrival(line);
  if (line < 2 && !arrived)
    return (
      <g style={travel('milo', 'walk', 3.2)}>
        <MiloAt x={380} groups={[{ className: 'story-travel', style: miloUnit, onAnimationEnd }]}>
          <SideFigure who="milo" pose="walk" />
        </MiloAt>
      </g>
    );
  return (
    <MiloAt x={380}>
      <StandingMilo happy waving={line >= 2} />
    </MiloAt>
  );
}

// The run, the leap and the fall, in one picture. She runs in from the right at the speed
// her feet push the grass back, takes off where the run ends, dives at the apple, passes
// under it and lands flat on her nose and her toes, where she stays, seeing stars.
const dashStart = 337;
const dashToes = sideTips('mouse');
const dashTurn =
  180 -
  (Math.atan2(dashToes.nose.y - dashToes.toes.y, dashToes.nose.x - dashToes.toes.x) * 180) / Math.PI -
  360;
const dashFeet = dashStart + dashToes.toes.x * mouseScale;
function Dash({ line }: { line: number }) {
  const [arrived, onAnimationEnd] = useArrival(line);
  // She takes off as her run ends, or on the narrator's « Oh ! » if that comes first.
  if (line === 0 && !arrived)
    return (
      <g style={travel('mouse', 'run', 2.3)}>
        <Shadow x={dashFeet + 5} className="story-travel" />
        <MouseAt x={dashStart} groups={[{ className: 'story-travel', style: mouseUnit, onAnimationEnd }]}>
          <SideFigure who="mouse" pose="run" />
        </MouseAt>
      </g>
    );
  return (
    <>
      <Shadow x={dashFeet - 22} className="story-dive-shadow" />
      <MouseAt
        x={dashStart}
        groups={[
          { className: 'story-dive-x', style: mouseUnit },
          { className: 'story-dive-y', style: mouseUnit },
          {
            className: 'story-dive-turn',
            style: {
              transformOrigin: `${dashToes.toes.x}px ${dashToes.toes.y}px`,
              '--dive-turn': `${dashTurn.toFixed(1)}deg`,
            } as CSSProperties,
          },
        ]}
      >
        <SideFigure who="mouse" pose="stand" face="oh" />
      </MouseAt>
      <g className="story-stars">
        <g
          className="story-stars-sway"
          fill="#F2B640"
          stroke="#C98A1C"
          strokeWidth="2"
          strokeLinejoin="round"
        >
          {[
            [187, 306],
            [213, 290],
            [239, 304],
          ].map(([x, y]) => (
            <path
              key={x}
              transform={`translate(${x} ${y}) scale(.55)`}
              d="M0-13 4-4 13 0 4 4 0 13-4 4-13 0-4-4Z"
            />
          ))}
        </g>
      </g>
    </>
  );
}
function Apple({ x, y, size = 44 }: { x: number; y: number; size?: number }) {
  return (
    <svg x={x} y={y} width={size} height={size}>
      <FoodArt food="apple" />
    </svg>
  );
}
// Half of the apple, seen from its cut side; `bitten` once they are eating it.
const applePath =
  'M88 57C62 39 32 46 25 78c-8 33 9 74 38 83 12 4 17-1 26-1 10 0 16 5 27 1 29-10 48-53 39-84-8-29-35-38-60-23Z';
function HalfApple({
  x,
  y,
  size = 46,
  bitten = false,
}: {
  x: number;
  y: number;
  size?: number;
  bitten?: boolean;
}) {
  const mask = `half-apple-${useId().replace(/:/g, '')}`;
  return (
    <svg x={x} y={y} width={size} height={size} viewBox="0 0 180 180" fill="none">
      <mask id={mask}>
        <rect width="180" height="180" fill="#fff" />
        {bitten && <path d="M180 40a34 34 0 1 0-28 62 30 30 0 0 0 28 20Z" fill="#000" />}
      </mask>
      <path d="M90 60q-4-26 13-40" stroke="#724B39" strokeWidth="8" strokeLinecap="round" />
      <g mask={`url(#${mask})`}>
        <path d={applePath} fill="#DF5851" />
        <path d={applePath} transform="translate(90 108) scale(.82) translate(-90 -108)" fill="#FBF0D2" />
        <path d="M90 82c-15 12-15 36 0 48 15-12 15-36 0-48Z" stroke="#E6D3A3" strokeWidth="4" />
        <ellipse cx="83" cy="106" rx="4" ry="8" transform="rotate(-10 83 106)" fill="#724B39" />
        <ellipse cx="97" cy="106" rx="4" ry="8" transform="rotate(10 97 106)" fill="#724B39" />
      </g>
    </svg>
  );
}

// The garden with its apple tree on the left; Milo and the mouse come from the right.
// The top of Milo's head, where the mouse stands to reach the apple.
const miloHead = top(miloWidth) + (58 * miloWidth) / 320;
export function Garden({ apple, children }: { apple: boolean; children: ReactNode }) {
  return (
    <>
      <rect x="-80" width="800" height="400" fill="#cce5ea" />
      <circle cx="620" cy="70" r="36" fill="#f8d767" />
      <path d="M440 96q22-26 48-6 26-18 44 8Z" fill="#fffdf6" />
      <path d="M-80 300c120-40 260-40 380-6 150-40 290-40 420 6v100H-80Z" fill="#a9c69a" />
      <path d="M-80 336c200-26 400-26 800 0v64H-80Z" fill="#b8cda8" />
      <path d="M96 372q16-130-2-260h58q-14 130 6 260Z" fill="#8a6a4f" />
      <g fill="#5f9160">
        <circle cx="-20" cy="50" r="80" />
        <circle cx="60" cy="20" r="90" />
        <circle cx="160" cy="30" r="86" />
        <circle cx="236" cy="6" r="56" />
      </g>
      {apple && (
        <>
          <path d="M270 50v16" stroke="#724B39" strokeWidth="4" strokeLinecap="round" />
          <Apple x={248} y={52} />
        </>
      )}
      {children}
    </>
  );
}

function Scene({ scene, line }: { scene: AppleScene; line: number }) {
  const figures: Record<AppleScene, ReactNode> = {
    tree: (
      <>
        <path
          d="m226 54-12-8m14 30-16 2m88-24 12-8m-14 30 16 2"
          stroke="#e8bb43"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <MouseAt x={330}>
          <StandingMouse arms={line === 0 ? 'down' : 'hello'} />
        </MouseAt>
      </>
    ),
    // She crouches, leaps far above her own height with her arms up, and still comes
    // down without the apple.
    'mouse-jump': (
      <>
        <Shadow x={270} className="story-leap-shadow" />
        <MouseAt
          x={199}
          groups={[
            {
              className: 'story-leap',
              style: {
                transformOrigin: '160px 380px',
                '--leap': `${(-124 / mouseScale).toFixed(0)}px`,
              } as CSSProperties,
            },
          ]}
        >
          <StandingMouse arms="up" />
        </MouseAt>
      </>
    ),
    dash: <Dash line={line} />,
    milo: (
      <>
        <MouseAt x={197}>
          <StandingMouse arms={line === 3 ? 'cheer' : 'down'} eyes={line === 3 ? 'happy' : 'open'} />
        </MouseAt>
        <MiloArrives line={line} />
      </>
    ),
    'milo-jump': (
      <>
        <MiloAt x={179}>
          <MoveFigure who="milo" move="jump" />
        </MiloAt>
        <MouseAt x={420}>
          <StandingMouse />
        </MouseAt>
      </>
    ),
    climb: (
      <>
        <MiloAt x={179}>
          <StandingMilo happy />
        </MiloAt>
        {/* She stands on his head, her arms up to the apple. */}
        <MouseAt x={199} lift={grass - miloHead}>
          <StandingMouse arms="up" eyes="happy" />
        </MouseAt>
        {line > 0 && <Apple x={248} y={66} />}
      </>
    ),
    party: (
      <>
        <MouseAt x={150}>
          <MoveFigure who="mouse" move="turn" />
        </MouseAt>
        <Apple x={284} y={334} />
        <MiloAt x={340}>
          <MoveFigure who="milo" move="dance" />
        </MiloAt>
      </>
    ),
    share: (
      <>
        <MouseAt x={190} flip>
          <StandingMouse arms="forward" eyes="happy" />
        </MouseAt>
        <HalfApple x={301} y={299} />
        {line === 0 ? <HalfApple x={176} y={330} /> : <HalfApple x={490} y={229} size={52} />}
        <MiloAt x={350}>
          <StandingMilo happy waving={line > 0} />
        </MiloAt>
      </>
    ),
    eat: (
      <>
        <MouseAt x={190} flip>
          <StandingMouse arms="forward" eyes="happy" />
        </MouseAt>
        <HalfApple x={301} y={299} bitten={line > 0} />
        <MiloAt x={350}>
          <StandingMilo expression={line > 0 ? 'eating' : undefined} happy={line === 0} waving />
        </MiloAt>
        <HalfApple x={490} y={229} size={52} bitten={line > 0} />
      </>
    ),
  };
  // The apple stays on its branch until the mouse has it.
  const onTree = !['party', 'share', 'eat'].includes(scene) && !(scene === 'climb' && line > 0);
  return (
    <div className="story-scene-frame">
      <svg viewBox="-80 0 800 400" role="img" aria-label={sceneLabels[scene]}>
        <Garden apple={onTree}>{figures[scene]}</Garden>
      </svg>
    </div>
  );
}

export function GardenStory({ onHome }: { onHome: () => void }) {
  const { title, pages } = appleStory;
  return (
    <StoryPlayer
      title={title}
      contentId={appleStory.id}
      pages={pages}
      scene={(page, line) => <Scene scene={pages[page].scene} line={line} />}
      onHome={onHome}
    />
  );
}
