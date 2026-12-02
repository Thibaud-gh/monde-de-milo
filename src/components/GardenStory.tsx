import type { ReactNode } from 'react';
import { nightStory, type NightScene } from '../content/gardenStory';
import { FoodArt, Milo } from './Art';
import { MoveFigure } from './GardenArt';
import { Mouse } from './MouseStory';
import { StoryPlayer } from './StoryPlayer';

const sceneLabels: Record<NightScene, string> = {
  evening: 'Le soir dans le jardin, Milo dort debout sous la lune',
  dance: 'La souris danse à côté de Milo, qui ouvre les yeux',
  jump: 'La souris saute sur le ventre de Milo',
  turn: 'La souris tourne sur la tête de Milo',
  run: 'La souris court, et Milo court derrière elle',
  thirsty: 'Milo tend un verre de lait à la souris',
  drink: 'La souris boit son lait',
  'mouse-asleep': 'La souris dort aux pieds de Milo, qui lui fait au revoir',
  'both-asleep': 'Milo et la souris dorment sous la lune',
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
function StandingMilo(props: Parameters<typeof Milo>[0]) {
  return (
    <svg x="0" y="34" width="320" height="350" viewBox="0 0 320 350" overflow="visible">
      <Milo {...props} />
    </svg>
  );
}

function NightGarden({ children }: { children: ReactNode }) {
  return (
    <>
      <rect x="-80" width="800" height="400" fill="#2f4a6b" />
      {[
        [-40, 60],
        [60, 40],
        [150, 90],
        [250, 30],
        [330, 70],
        [420, 26],
        [470, 100],
        [560, 50],
        [610, 120],
        [690, 40],
      ].map(([x, y]) => (
        <path key={x} d={`M${x} ${y - 6}l2 4 5 2-5 2-2 4-2-4-5-2 5-2Z`} fill="#f8d767" />
      ))}
      <circle cx="540" cy="80" r="34" fill="#fff4c6" />
      <circle cx="556" cy="70" r="30" fill="#2f4a6b" />
      <path d="M-80 300c120-40 260-40 380-6 150-40 290-40 420 6v100H-80Z" fill="#4d6b5b" />
      <path d="M-80 336c200-26 400-26 800 0v64H-80Z" fill="#5f7f62" />
      <path d="M560 330q10-80-6-150h40q-14 76-2 150Z" fill="#6b5340" />
      <circle cx="560" cy="170" r="54" fill="#3f5f4a" />
      <circle cx="610" cy="150" r="46" fill="#3f5f4a" />
      {children}
    </>
  );
}

function Scene({ scene, line }: { scene: NightScene; line: number }) {
  // Milo opens his eyes only once the mouse has woken him.
  const grumpy = <StandingMilo expression="hungry" />;
  const figures: Record<NightScene, ReactNode> = {
    evening: (
      <At x={150} y={70} width={260}>
        <MoveFigure who="milo" move="sleep" />
      </At>
    ),
    dance: (
      <>
        <At x={70} y={70} width={260}>
          {line === 0 ? <MoveFigure who="milo" move="sleep" /> : grumpy}
        </At>
        <At x={330} y={110} width={230}>
          <MoveFigure who="mouse" move="dance" />
        </At>
      </>
    ),
    jump: (
      <>
        <At x={170} y={70} width={260}>
          {grumpy}
        </At>
        <At x={225} y={150} width={150}>
          <MoveFigure who="mouse" move="jump" />
        </At>
      </>
    ),
    turn: (
      <>
        <At x={170} y={110} width={240}>
          {grumpy}
        </At>
        <At x={230} y={14} width={120}>
          <MoveFigure who="mouse" move="turn" />
        </At>
      </>
    ),
    run: (
      <>
        <At x={40} y={130} width={200}>
          <MoveFigure who="mouse" move="run" />
        </At>
        <At x={280} y={70} width={260}>
          <MoveFigure who="milo" move="run" />
        </At>
      </>
    ),
    thirsty: (
      <>
        <At x={80} y={70} width={260}>
          <StandingMilo serving={line > 0} happy />
          {line > 0 && (
            <svg x="250" y="150" width="70" height="70">
              <FoodArt food="milk" />
            </svg>
          )}
        </At>
        <At x={360} y={110} width={230}>
          <svg x="58" y="164" width="204" height="218" viewBox="0 0 140 150">
            <Mouse arms={line === 2 ? 'up' : 'down'} eyes={line === 2 ? 'happy' : 'open'} />
          </svg>
        </At>
      </>
    ),
    drink: (
      <>
        <At x={80} y={70} width={260}>
          <StandingMilo happy />
        </At>
        <At x={360} y={110} width={230}>
          <svg x="58" y="164" width="204" height="218" viewBox="0 0 140 150">
            <Mouse arms="forward" eyes="shut" />
          </svg>
          <svg x="36" y="248" width="70" height="70">
            <FoodArt food="milk" />
          </svg>
        </At>
      </>
    ),
    'mouse-asleep': (
      <>
        <At x={120} y={70} width={260}>
          <StandingMilo happy waving />
        </At>
        <At x={340} y={170} width={180}>
          <MoveFigure who="mouse" move="sleep" />
        </At>
      </>
    ),
    'both-asleep': (
      <>
        <At x={110} y={70} width={260}>
          <MoveFigure who="milo" move="sleep" />
        </At>
        <At x={340} y={170} width={180}>
          <MoveFigure who="mouse" move="sleep" />
        </At>
      </>
    ),
  };
  return (
    <div className="story-scene-frame">
      <svg className="garden-night" viewBox="-80 0 800 400" role="img" aria-label={sceneLabels[scene]}>
        <NightGarden>{figures[scene]}</NightGarden>
      </svg>
    </div>
  );
}

export function GardenStory({ onHome }: { onHome: () => void }) {
  const { title, pages } = nightStory;
  return (
    <StoryPlayer
      title={title}
      contentId={nightStory.id}
      pages={pages}
      scene={(page, line) => <Scene scene={pages[page].scene} line={line} />}
      onHome={onHome}
    />
  );
}
