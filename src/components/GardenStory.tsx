import type { ReactNode } from 'react';
import { appleStory, type AppleScene } from '../content/gardenStory';
import { FoodArt, Milo } from './Art';
import { MoveFigure } from './GardenArt';
import { Mouse, type MouseArms, type MouseEyes } from './MouseStory';
import { StoryPlayer } from './StoryPlayer';

const sceneLabels: Record<AppleScene, string> = {
  tree: 'Dans le jardin, la souris regarde une pomme tout en haut de l’arbre',
  walk: 'La souris marche vers l’arbre',
  'mouse-jump': 'La souris saute sous la pomme, qui est bien trop haute',
  run: 'La souris court vers l’arbre',
  fall: 'La souris tombe sous l’arbre',
  milo: 'Milo arrive et parle à la souris',
  'milo-jump': 'Milo saute sous la pomme, qui est encore trop haute',
  climb: 'La souris est montée sur la tête de Milo et attrape la pomme',
  party: 'Milo danse et la souris tourne, la pomme posée dans l’herbe',
  eat: 'Milo et la souris mangent la pomme',
  night: 'Le soir, Milo et la souris dorment sous l’arbre',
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
function MouseAt({ x, lift = 0, children }: { x: number; lift?: number; children: ReactNode }) {
  return (
    <At x={x} y={top(mouseWidth) - lift} width={mouseWidth}>
      {children}
    </At>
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

// The garden with its apple tree on the left; Milo and the mouse come from the right.
// The top of Milo's head, where the mouse stands to reach the apple.
const miloHead = top(miloWidth) + (58 * miloWidth) / 320;
function Garden({ night, apple, children }: { night: boolean; apple: boolean; children: ReactNode }) {
  const leaves = night ? '#3f5f4a' : '#5f9160';
  return (
    <>
      <rect x="-80" width="800" height="400" fill={night ? '#2f4a6b' : '#cce5ea'} />
      {night ? (
        <>
          {[
            [340, 60],
            [400, 110],
            [450, 30],
            [520, 90],
            [600, 40],
            [660, 120],
            [700, 60],
          ].map(([x, y]) => (
            <path key={x} d={`M${x} ${y - 6}l2 4 5 2-5 2-2 4-2-4-5-2 5-2Z`} fill="#f8d767" />
          ))}
          <circle cx="600" cy="90" r="34" fill="#fff4c6" />
          <circle cx="616" cy="80" r="30" fill="#2f4a6b" />
        </>
      ) : (
        <>
          <circle cx="620" cy="70" r="36" fill="#f8d767" />
          <path d="M440 96q22-26 48-6 26-18 44 8Z" fill="#fffdf6" />
        </>
      )}
      <path
        d="M-80 300c120-40 260-40 380-6 150-40 290-40 420 6v100H-80Z"
        fill={night ? '#4d6b5b' : '#a9c69a'}
      />
      <path d="M-80 336c200-26 400-26 800 0v64H-80Z" fill={night ? '#5f7f62' : '#b8cda8'} />
      <path d="M96 372q16-130-2-260h58q-14 130 6 260Z" fill={night ? '#6b5340' : '#8a6a4f'} />
      <g fill={leaves}>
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
    'mouse-jump': (
      <MouseAt x={205}>
        <MoveFigure who="mouse" move="jump" />
      </MouseAt>
    ),
    run: (
      <MouseAt x={360}>
        <MoveFigure who="mouse" move="run" />
      </MouseAt>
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
    eat: (
      <>
        <MouseAt x={190}>
          <StandingMouse arms="forward" eyes="happy" />
        </MouseAt>
        <Apple x={196} y={322} size={30} />
        <MiloAt x={310}>
          <StandingMilo expression="eating" waving />
        </MiloAt>
        <Apple x={470} y={226} size={40} />
      </>
    ),
    night: (
      <>
        <MouseAt x={180}>
          {line < 2 ? <StandingMouse eyes="happy" /> : <MoveFigure who="mouse" move="sleep" />}
        </MouseAt>
        <MiloAt x={330}>{line < 1 ? <StandingMilo happy /> : <MoveFigure who="milo" move="sleep" />}</MiloAt>
      </>
    ),
  };
  const night = scene === 'night';
  // The apple stays on its branch until the mouse has it.
  const onTree = !['party', 'eat', 'night'].includes(scene) && !(scene === 'climb' && line > 0);
  return (
    <div className="story-scene-frame">
      <svg
        className={night ? 'garden-night' : undefined}
        viewBox="-80 0 800 400"
        role="img"
        aria-label={sceneLabels[scene]}
      >
        <Garden night={night} apple={onTree}>
          {figures[scene]}
        </Garden>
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
