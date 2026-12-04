import { useId, type ReactNode } from 'react';
import { appleStory, type AppleScene } from '../content/gardenStory';
import { FoodArt, Milo } from './Art';
import { SideFigure } from './GaitArt';
import { MoveFigure } from './GardenArt';
import { Mouse, type MouseArms, type MouseEyes } from './MouseStory';
import { StoryPlayer } from './StoryPlayer';

const sceneLabels: Record<AppleScene, string> = {
  tree: 'Dans le jardin, la souris regarde une pomme tout en haut de l’arbre',
  walk: 'La souris marche vers l’arbre',
  'mouse-jump': 'La souris saute très haut sous la pomme, qui est encore trop haute',
  run: 'La souris court vers l’arbre et bondit vers la pomme',
  fall: 'La souris tombe sous l’arbre',
  milo: 'Milo arrive et parle à la souris',
  'milo-jump': 'Milo saute sous la pomme, qui est encore trop haute',
  climb: 'La souris est montée sur la tête de Milo et attrape la pomme',
  party: 'Milo danse et la souris tourne, la pomme posée dans l’herbe',
  share: 'La souris a coupé la pomme en deux et en donne une moitié à Milo',
  eat: 'Milo et la souris mangent chacun leur moitié de pomme',
};

// Draw a 320 × 400 move figure, or Milo's 320 × 350 box, at a place in the scene. The
// scene is drawn from 0 to 640 across and widened to the story frame's 800.
function At({ x, y, width, children }: { x: number; y: number; width: number; children: ReactNode }) {
  return (
    <svg x={x} y={y} width={width} height={width * 1.25} viewBox="0 0 320 400" overflow="visible">
      {children}
    </svg>
  );
}
// Where their feet are, and how big they are: the mouse is half Milo's height, so that
// standing on his head she reaches what he cannot.
const grass = 372;
const miloWidth = 200;
const mouseWidth = 130;
const top = (width: number) => grass - (380 * width) / 320;
function MiloAt({ x, children }: { x: number; children: ReactNode }) {
  return (
    <At x={x} y={top(miloWidth)} width={miloWidth}>
      {children}
    </At>
  );
}
// The mouse is drawn facing left; `flip` turns her to face Milo on her right.
function MouseAt({
  x,
  lift = 0,
  flip = false,
  children,
}: {
  x: number;
  lift?: number;
  flip?: boolean;
  children: ReactNode;
}) {
  return (
    <g transform={flip ? `translate(${2 * x + mouseWidth} 0) scale(-1 1)` : undefined}>
      <At x={x} y={top(mouseWidth) - lift} width={mouseWidth}>
        {children}
      </At>
    </g>
  );
}
function StandingMilo(props: Parameters<typeof Milo>[0]) {
  return (
    <svg x="0" y="34" width="320" height="350" viewBox="0 0 320 350" overflow="visible">
      <Milo {...props} />
    </svg>
  );
}
function StandingMouse({ arms = 'down', eyes = 'open' }: { arms?: MouseArms; eyes?: MouseEyes }) {
  return (
    <svg x="58" y="164" width="204" height="218" viewBox="0 0 140 150">
      <Mouse arms={arms} eyes={eyes} />
    </svg>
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
function Garden({ apple, children }: { apple: boolean; children: ReactNode }) {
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
    walk: (
      <MouseAt x={390}>
        <MoveFigure who="mouse" move="walk" />
      </MouseAt>
    ),
    // She crouches, leaps far above her own height with her arms up, and still comes
    // down without the apple.
    'mouse-jump': (
      <>
        <ellipse className="story-leap-shadow" cx="270" cy="375" rx="34" ry="5" fill="#65885C" opacity=".4" />
        <g className="story-leap" style={{ transformOrigin: '270px 372px' }}>
          <MouseAt x={205}>
            <StandingMouse arms="up" />
          </MouseAt>
        </g>
      </>
    ),
    // She runs in from the right, as fast as her feet take her over the grass, and
    // bounds at the apple; her shadow stays on the ground.
    run: (
      <g className="story-dash">
        <ellipse cx="215" cy="375" rx="34" ry="5" fill="#65885C" opacity=".4" />
        <g className="story-dash-leap">
          <MouseAt x={150}>
            <SideFigure who="mouse" pose="run" />
          </MouseAt>
        </g>
      </g>
    ),
    fall: (
      <MouseAt x={215}>
        <MoveFigure who="mouse" move="fall" />
      </MouseAt>
    ),
    milo: (
      <>
        <MouseAt x={215}>
          <StandingMouse arms={line === 2 ? 'cheer' : 'down'} eyes={line === 2 ? 'happy' : 'open'} />
        </MouseAt>
        {line === 0 ? (
          <MiloAt x={430}>
            <MoveFigure who="milo" move="walk" />
          </MiloAt>
        ) : (
          <MiloAt x={380}>
            <StandingMilo waving happy />
          </MiloAt>
        )}
      </>
    ),
    'milo-jump': (
      <>
        <MiloAt x={170}>
          <MoveFigure who="milo" move="jump" />
        </MiloAt>
        <MouseAt x={420}>
          <StandingMouse />
        </MouseAt>
      </>
    ),
    climb: (
      <>
        <MiloAt x={170}>
          <StandingMilo happy />
        </MiloAt>
        {/* She stands on his head, her arms up to the apple. */}
        <MouseAt x={205} lift={grass - miloHead}>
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
        <HalfApple x={284} y={308} />
        {line === 0 ? <HalfApple x={176} y={330} /> : <HalfApple x={484} y={216} size={56} />}
        <MiloAt x={330}>
          <StandingMilo happy waving={line > 0} />
        </MiloAt>
      </>
    ),
    eat: (
      <>
        <MouseAt x={190} flip>
          <StandingMouse arms="forward" eyes="happy" />
        </MouseAt>
        <HalfApple x={284} y={308} bitten />
        <MiloAt x={330}>
          <StandingMilo expression="eating" waving />
        </MiloAt>
        <HalfApple x={484} y={216} size={56} bitten />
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
