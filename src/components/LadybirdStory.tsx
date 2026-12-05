import { useState, type AnimationEvent, type CSSProperties, type ReactNode } from 'react';
import type { Part } from '../content/body';
import { ladybirdStory, type LadybirdScene } from '../content/ladybirdStory';
import { BodyMilo, rings } from './BodyArt';
import { SideFigure, groundSpeed } from './GaitArt';
import { At, Garden, StandingMouse, useArrival, type Group } from './GardenStory';
import type { MouseArms } from './MouseStory';
import { StoryPlayer } from './StoryPlayer';

const sceneLabels: Record<LadybirdScene, string> = {
  nap: 'Milo dort, assis dans l’herbe du jardin',
  foot: 'Une coccinelle arrive en volant et se pose sur le pied de Milo, qui se réveille',
  belly: 'La coccinelle saute sur le ventre de Milo, qui rit',
  hand: 'La coccinelle est sur la main que Milo a levée',
  nose: 'La coccinelle se pose sur le nez de Milo ; il éternue et tombe sur le côté',
  search: 'La coccinelle est sur la tête de Milo, qui la cherche sur son pied, son ventre et sa main',
  mouse: 'La souris arrive et montre la coccinelle sur la tête de Milo',
  flower: 'La souris prend la coccinelle et la pose sur une fleur ; Milo la remercie',
};

// Milo sits in the middle of the garden, drawn large: the story is told on his body. The
// mouse keeps her size beside him (he is about 1.75 times as tall).
const grass = 372;
const miloWidth = 250;
const miloScale = miloWidth / 320;
const miloX = 175;
const miloTop = grass - 380 * miloScale;
const mouseWidth = 190;
const mouseScale = mouseWidth / 320;
const mouseX = 440;
const mouseTop = grass - 380 * mouseScale;
type Spot = { x: number; y: number };
// A point of Milo's 320 × 400 figure, or of the standing mouse's 140 × 150 drawing, in
// the scene.
const onMilo = (x: number, y: number): Spot => ({ x: miloX + x * miloScale, y: miloTop + y * miloScale });
const onMouse = (x: number, y: number): Spot => ({
  x: mouseX + (46.6 + 1.62 * x) * mouseScale,
  y: mouseTop + (139 + 1.62 * y) * mouseScale,
});

// Where the ladybird sits, one place after the other.
const headTop = { x: 160, y: 52 };
const flowerX = mouseX + 26;
const spots = {
  sky: { x: 700, y: 30 },
  foot: onMilo(105, 337),
  belly: onMilo(167, 270),
  hand: onMilo(282, 213),
  nose: onMilo(161, 163),
  head: onMilo(headTop.x, headTop.y),
  paw: { ...onMouse(39, 12), y: onMouse(39, 12).y - 3 },
  flower: { x: flowerX, y: 318 },
} satisfies Record<string, Spot>;

// The ladybird, facing left, sitting on the point (0, 0): drawn 28 across, shown larger.
function Bug() {
  return (
    <g transform="scale(1.4)">
      <g className="bug-wiggle">
        <path d="M-9-2l-4 4m9-3v5m8-5 4 4" stroke="#47362F" strokeWidth="1.6" strokeLinecap="round" />
        <path
          d="M-13-13q-4-6-8-5m6 9q-6-3-9 0"
          fill="none"
          stroke="#47362F"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <circle cx="-11" cy="-8" r="6" fill="#47362F" />
        <circle cx="-13.5" cy="-9.5" r="1.3" fill="#fff9ed" />
        <path d="M-11-2a13 12 0 0 1 26 0Z" fill="#D94B43" />
        <path d="M2-14v12" stroke="#47362F" strokeWidth="1.4" />
        <g fill="#47362F">
          <circle cx="-4" cy="-8" r="2.1" />
          <circle cx="7" cy="-9" r="2.1" />
          <circle cx="-2" cy="-4" r="1.5" />
          <circle cx="10" cy="-4" r="1.6" />
        </g>
      </g>
    </g>
  );
}

// The ladybird where it sits (`at`), having flown there from `from` in an arc, once. The
// keyframes start it at `from` and bring it home, so that without animation it is simply
// where it has landed. `then` is a second flight, started once the first is over.
type Flight = { from: Spot; seconds?: number; delay?: number; hop?: number };
function flightStyle(at: Spot, { from, seconds = 0.8, delay = 0.25, hop = 44 }: Flight) {
  return {
    '--bug-x': `${(from.x - at.x).toFixed(1)}px`,
    '--bug-y': `${(from.y - at.y).toFixed(1)}px`,
    '--bug-peak': `${(Math.min(from.y, at.y) - hop - at.y).toFixed(1)}px`,
    '--bug-seconds': `${seconds}s`,
    '--bug-delay': `${delay}s`,
  } as CSSProperties;
}
function Ladybird({
  at,
  flight,
  onLeaving,
  onLanded,
}: {
  at: Spot;
  flight?: Flight;
  // Called when it takes off, after the flight's delay, and when it lands.
  onLeaving?: () => void;
  onLanded?: () => void;
}) {
  const style = flight && flightStyle(at, flight);
  const flying = (then?: () => void) => (event: AnimationEvent<SVGGElement>) => {
    if (event.animationName === 'bug-x') then?.();
  };
  return (
    <g transform={`translate(${at.x.toFixed(1)} ${at.y.toFixed(1)})`}>
      <g
        className={flight ? 'bug-x' : undefined}
        style={style}
        onAnimationStart={flying(onLeaving)}
        onAnimationEnd={flying(onLanded)}
      >
        <g className={flight ? 'bug-y' : undefined} style={style}>
          <Bug />
        </g>
      </g>
    </g>
  );
}

function MiloAt({ groups, children }: { groups?: Group[]; children: ReactNode }) {
  return (
    <At x={miloX} y={miloTop} width={miloWidth} groups={groups}>
      {children}
    </At>
  );
}
// The yellow ring of the listening game, around the part Milo names; `delay` leaves the
// ladybird time to land there first. When he is looking for the ladybird, a « ? » stands
// beside the ring, clear of his body: on his fur it could not be read.
function Ring({ part, delay = 0, asking = false }: { part: Part; delay?: number; asking?: boolean }) {
  const ring = rings.milo[part];
  const beside = part === 'hand' ? 'right' : 'left';
  return (
    <g className="story-ring" style={{ '--ring-delay': `${delay}s` } as CSSProperties}>
      <ellipse {...ring} fill="none" stroke="#F2B640" strokeWidth="8" />
      {asking && (
        <text
          x={beside === 'right' ? ring.cx + ring.rx + 8 : Math.min(ring.cx - ring.rx - 14, 44)}
          y={beside === 'right' ? ring.cy - ring.ry + 6 : ring.cy + 16}
          textAnchor={beside === 'right' ? 'start' : 'end'}
          fontSize="54"
          fontFamily="Delius, cursive"
          fontWeight="700"
          fill="#365878"
          stroke="#fffdf6"
          strokeWidth="7"
          strokeLinejoin="round"
          paintOrder="stroke"
        >
          ?
        </text>
      )}
    </g>
  );
}
function Zzz() {
  return (
    <g className="garden-zzz" fill="#365878" fontFamily="Delius, cursive" fontWeight="700">
      <text x="252" y="92" fontSize="38">
        Z
      </text>
      <text x="282" y="60" fontSize="29">
        z
      </text>
      <text x="304" y="34" fontSize="22">
        z
      </text>
    </g>
  );
}
function Flower() {
  return (
    <g transform={`translate(${flowerX} ${grass})`}>
      <path d="M0 0q-3-22 0-44" fill="none" stroke="#5f9160" strokeWidth="4" strokeLinecap="round" />
      <path d="M0-14q-12-2-16-12 12 0 16 12Z" fill="#5f9160" />
      <g transform="translate(0 -46)">
        {[0, 60, 120, 180, 240, 300].map(turn => (
          <ellipse key={turn} cx="0" cy="-9" rx="5.5" ry="9" fill="#fffdf6" transform={`rotate(${turn})`} />
        ))}
        <circle r="6" fill="#f8d767" />
      </g>
    </g>
  );
}

// The sneeze sends the ladybird up onto his head; then he tips over onto his side, the
// ladybird still on his head, and sees stars.
const toppleAbout = { x: 292, y: 380 };
function Sneeze({ line }: { line: number }) {
  if (line < 2)
    return (
      <>
        <MiloAt groups={line === 1 ? [{ className: 'story-sneeze' }] : undefined}>
          <BodyMilo raised={line === 0} move={line === 1 ? 'fall' : undefined} />
          {line === 0 && <Ring part="nose" delay={1} />}
          {line === 1 && (
            <path
              className="story-puff"
              d="M118 214l-22 10m24 2-16 20m98-32 22 10m-24 2 16 20"
              fill="none"
              stroke="#fffdf6"
              strokeWidth="7"
              strokeLinecap="round"
            />
          )}
        </MiloAt>
        {line === 0 ? (
          <Ladybird key="to-nose" at={spots.nose} flight={{ from: spots.hand }} />
        ) : (
          <Ladybird
            key="to-head"
            at={spots.head}
            flight={{ from: spots.nose, hop: 70, seconds: 0.7, delay: 0.1 }}
          />
        )}
      </>
    );
  const pivot = onMilo(toppleAbout.x, toppleAbout.y);
  return (
    <>
      <MiloAt
        groups={[
          { className: 'story-topple', style: { transformOrigin: `${toppleAbout.x}px ${toppleAbout.y}px` } },
        ]}
      >
        <BodyMilo move="fall" />
        <g transform={`translate(${headTop.x} ${headTop.y}) scale(${(1 / miloScale).toFixed(3)})`}>
          <Bug />
        </g>
      </MiloAt>
      <g className="story-stars">
        <g
          className="story-stars-sway"
          fill="#F2B640"
          stroke="#C98A1C"
          strokeWidth="2"
          strokeLinejoin="round"
        >
          {[
            [pivot.x + 132, 176],
            [pivot.x + 170, 152],
            [pivot.x + 208, 176],
          ].map(([x, y]) => (
            <path
              key={x}
              transform={`translate(${x} ${y}) scale(.8)`}
              d="M0-13 4-4 13 0 4 4 0 13-4 4-13 0-4-4Z"
            />
          ))}
        </g>
      </g>
    </>
  );
}

// The mouse walks in from the right and stops beside Milo; her arms then follow the lines.
function MouseAt({ groups, children }: { groups?: Group[]; children: ReactNode }) {
  return (
    <At x={mouseX} y={mouseTop} width={mouseWidth} groups={groups}>
      {children}
    </At>
  );
}
function MouseArrives({ line }: { line: number }) {
  const [arrived, onAnimationEnd] = useArrival(line);
  const seconds = 2.2;
  if (line === 0 && !arrived)
    return (
      <g
        style={
          {
            '--travel': (groundSpeed('mouse', 'walk') * mouseScale * seconds).toFixed(0),
            '--travel-seconds': `${seconds}s`,
          } as CSSProperties
        }
      >
        <MouseAt
          groups={[
            {
              className: 'story-travel',
              style: { '--u': `${(1 / mouseScale).toFixed(3)}px` } as CSSProperties,
              onAnimationEnd,
            },
          ]}
        >
          <SideFigure who="mouse" pose="walk" />
        </MouseAt>
      </g>
    );
  return (
    <MouseAt>
      <StandingMouse arms={line === 2 ? 'hello' : 'down'} eyes={line === 2 ? 'happy' : 'open'} />
    </MouseAt>
  );
}

// She holds up her hands and the ladybird flies down from his head onto them. She keeps
// it there a moment (« La souris a la coccinelle ! »), then bends to the flower as it
// leaves her hands, and puts it down. All of it happens during the narrator's line and
// the silence after it, before Milo thanks her.
type Carry = 'reaching' | 'holding' | 'putting';
function ToTheFlower({ line }: { line: number }) {
  const [carry, setCarry] = useState<Carry>('reaching');
  const [last, setLast] = useState(line);
  if (last !== line) {
    setLast(line);
    if (line === 0) setCarry('reaching');
  }
  // On Milo's line it is on the flower, whatever was seen of the flights.
  const arms: MouseArms = carry === 'putting' || line > 0 ? 'forward' : 'up';
  return (
    <>
      <Flower />
      <MouseAt>
        <StandingMouse arms={arms} eyes="happy" />
      </MouseAt>
      {carry !== 'reaching' || line > 0 ? (
        <Ladybird
          key="down"
          at={spots.flower}
          flight={{ from: spots.paw, hop: 10, seconds: 0.7, delay: 0.7 }}
          onLeaving={() => setCarry('putting')}
        />
      ) : (
        <Ladybird
          key="over"
          at={spots.paw}
          flight={{ from: spots.head, hop: 30, seconds: 1, delay: 0.3 }}
          onLanded={() => setCarry('holding')}
        />
      )}
    </>
  );
}

// One picture of the story: a page, and the line being said on it.
export function LadybirdPicture({ scene, line }: { scene: LadybirdScene; line: number }) {
  const asleep = scene === 'nap' || (scene === 'foot' && line === 0);
  const searched: Part[] = ['foot', 'belly', 'hand'];
  const figures: Record<LadybirdScene, ReactNode> = {
    nap: null,
    // It flies in from the sky during the narrator's line; Milo wakes on his own.
    foot: <Ladybird at={spots.foot} flight={{ from: spots.sky, hop: 20, seconds: 1.7, delay: 0.4 }} />,
    belly: (
      <>
        <MiloAt groups={[{ className: 'story-giggle', style: { transformOrigin: '160px 380px' } }]}>
          <BodyMilo happy />
          <Ring part="belly" delay={1} />
        </MiloAt>
        <Ladybird at={spots.belly} flight={{ from: spots.foot }} />
      </>
    ),
    hand: (
      <>
        <MiloAt>
          <BodyMilo raised />
          <Ring part="hand" delay={1} />
        </MiloAt>
        <Ladybird at={spots.hand} flight={{ from: spots.belly }} />
      </>
    ),
    nose: <Sneeze line={line} />,
    search: (
      <>
        <MiloAt>
          <BodyMilo raised={line === 2} />
          <Ring key={line} part={searched[Math.min(line, 2)]} asking />
        </MiloAt>
        <Ladybird at={spots.head} />
      </>
    ),
    mouse: (
      <>
        <MiloAt>
          <BodyMilo raised={line === 1} happy={line === 2} />
          {line === 2 && <Ring part="head" />}
        </MiloAt>
        <Ladybird at={spots.head} />
        <MouseArrives line={line} />
      </>
    ),
    flower: (
      <>
        <MiloAt>
          <BodyMilo happy raised={line === 1} />
        </MiloAt>
        <ToTheFlower line={line} />
      </>
    ),
  };
  return (
    <div className="story-scene-frame">
      <svg viewBox="-80 0 800 400" role="img" aria-label={sceneLabels[scene]}>
        <Garden apple={false}>
          {(scene === 'nap' || scene === 'foot') && (
            <MiloAt groups={asleep ? [{ className: 'garden-move garden-move-sleep' }] : undefined}>
              <BodyMilo move={asleep ? 'sleep' : 'fall'} />
              {asleep ? <Zzz /> : <Ring part="foot" />}
            </MiloAt>
          )}
          {/* Each page starts its own pictures again from their beginning. */}
          <g key={scene}>{figures[scene]}</g>
        </Garden>
      </svg>
    </div>
  );
}

export function LadybirdStory({ onHome }: { onHome: () => void }) {
  const { title, pages } = ladybirdStory;
  return (
    <StoryPlayer
      title={title}
      contentId={ladybirdStory.id}
      pages={pages}
      scene={(page, line) => <LadybirdPicture scene={pages[page].scene} line={line} />}
      onHome={onHome}
    />
  );
}
