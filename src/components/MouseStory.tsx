import type { ReactNode } from 'react';
import { cheeseStory, type CheeseScene, type Speaker } from '../content/mouseStory';
import type { Food } from '../content/week1';
import { FoodArt, Milo } from './Art';
import { ServiceArt } from './ServiceArt';
import { StoryPlayer } from './StoryPlayer';

const sceneLabels: Record<CheeseScene, string> = {
  plate: 'Milo est à table devant un beau morceau de fromage',
  arrival: 'Une petite souris arrive sur la table et regarde le fromage',
  mine: 'Milo serre le fromage contre lui',
  bread: 'Milo cache le fromage sous son bras et tend du pain à la souris',
  pile: 'Milo tend d’autres aliments à la souris, qui croise les bras',
  hidden: 'Milo a posé le fromage sur sa tête et regarde ailleurs ; la souris renifle',
  milk: 'La souris tend un grand verre de lait à Milo, le fromage toujours sur sa tête',
  slide: 'Milo boit en penchant la tête ; le fromage glisse jusque dans l’assiette de la souris',
  gone: 'La souris tient le fromage ; Milo, une moustache de lait, cherche le sien',
  share: 'La souris coupe le fromage en deux et en tend un morceau à Milo',
  feast: 'Milo et la souris mangent le fromage ensemble',
};

export type MouseArms = 'down' | 'hello' | 'up' | 'cheer' | 'crossed' | 'forward' | 'show';
export type MouseEyes = 'open' | 'shut' | 'happy';

// The mouse's head, facing left, in the 140 × 150 box she is drawn in.
export function MouseHead({ eyes, sniffing }: { eyes: MouseEyes; sniffing?: boolean }) {
  return (
    <g transform={sniffing ? 'rotate(16 68 60)' : undefined}>
      <circle cx="43" cy="24" r="18" fill="#b7b1c6" />
      <circle cx="43" cy="24" r="10.5" fill="#f2c1c1" />
      <circle cx="91" cy="22" r="20" fill="#b7b1c6" />
      <circle cx="91" cy="22" r="12" fill="#f2c1c1" />
      <path d="M45 37Q20 50 12 64q18 15 40 12Z" fill="#b7b1c6" />
      <circle cx="67" cy="54" r="30" fill="#b7b1c6" />
      <ellipse cx="61" cy="67" rx="8" ry="5" fill="#e9a9a9" opacity=".65" />
      <circle cx="14" cy="63" r="5.5" fill="#e58a8a" />
      <path d="M27 66l-13 9m15-5-8 13" fill="none" stroke="#8d86a0" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M31 73q7 5 14 0" fill="none" stroke="#47362f" strokeWidth="2.5" strokeLinecap="round" />
      {eyes === 'open' ? (
        <>
          <ellipse cx="50" cy="50" rx="4.5" ry="5.5" fill="#47362f" />
          <circle cx="48.5" cy="48" r="1.5" fill="#fff9ed" />
        </>
      ) : (
        <path
          d={eyes === 'happy' ? 'M44 52q6-7 12 0' : 'M44 49l12 3'}
          fill="none"
          stroke="#47362f"
          strokeWidth="3"
          strokeLinecap="round"
        />
      )}
      {sniffing && (
        <path
          d="M3 50q-5-6 0-12m-8 20q-8-12-1-26"
          fill="none"
          stroke="#8d86a0"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      )}
    </g>
  );
}

// A small mouse facing left, drawn in a 140 × 150 box.
export function Mouse({
  arms,
  eyes,
  sniffing,
  dancing,
}: {
  arms: MouseArms;
  eyes: MouseEyes;
  sniffing?: boolean;
  // In the garden her head, arms and feet each move on their own when she dances.
  dancing?: boolean;
}) {
  const armPaths: Record<MouseArms, string> = {
    down: 'M54 96q-8 10-6 20M93 98q8 10 5 20',
    hello: 'M54 94q-16-4-21-24M93 98q8 10 5 20',
    up: 'M56 92q-24-30-17-80M94 92q24-30 17-80',
    // Raised to the sides, clear of her face, as she jumps.
    cheer: 'M54 95q-22-5-29-32M95 97q22-5 29-32',
    crossed: 'M51 99q17 14 39 3M93 99q-17 14-39 3',
    forward: 'M55 95q-14 3-28-5M58 105q-14 5-28 1',
    // One hand held up beside her, away from her face, to show it.
    show: 'M54 96q-8 10-6 20M95 97q22-5 29-32',
  };
  return (
    <>
      <path
        d="M102 130q34 6 30-24-3-15-15-9"
        fill="none"
        stroke="#e9a9a9"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <ellipse
        className={dancing ? 'dance-foot-a' : undefined}
        cx="62"
        cy="142"
        rx="12"
        ry="5.5"
        fill="#e9a9a9"
      />
      <ellipse
        className={dancing ? 'dance-foot-b' : undefined}
        cx="91"
        cy="142"
        rx="12"
        ry="5.5"
        fill="#e9a9a9"
      />
      <ellipse cx="76" cy="105" rx="33" ry="37" fill="#b7b1c6" />
      <ellipse cx="70" cy="111" rx="20" ry="25" fill="#efeaf3" />
      <path d="M53 82h31l-15 22Z" fill="#f8d767" stroke="#e8bb43" strokeWidth="2" strokeLinejoin="round" />
      <g
        className={dancing ? 'dance-head' : undefined}
        style={dancing ? { transformOrigin: '70px 82px' } : undefined}
      >
        <MouseHead eyes={eyes} sniffing={sniffing} />
      </g>
      {dancing ? (
        // Both arms in the air, each swinging from its shoulder.
        <g fill="none" stroke="#a49db7" strokeWidth="9" strokeLinecap="round">
          <path className="dance-arm" style={{ transformOrigin: '54px 95px' }} d="M54 95q-20-4-27-27" />
          <path className="dance-arm" style={{ transformOrigin: '95px 97px' }} d="M95 97q20-4 27-27" />
        </g>
      ) : (
        <path d={armPaths[arms]} fill="none" stroke="#a49db7" strokeWidth="9" strokeLinecap="round" />
      )}
    </>
  );
}

function Piece({ food, x, y, size }: { food: Food; x: number; y: number; size: number }) {
  return (
    <svg x={x} y={y} width={size} height={size}>
      <FoodArt food={food} />
    </svg>
  );
}

// Milo stands behind the table on the left; the mouse stands on it on the right.
const miloBox = { x: 170, y: 30, width: 270, height: 295 };
// The same Milo inside ServiceArt's wider box, for the poses it already draws.
const poseBox = { x: 99.6, y: 30, width: 440.2, height: 369.8 };
// Draw in Milo's own 320 × 350 coordinates.
function OnMilo({ children }: { children: ReactNode }) {
  return <g transform="translate(170 30) scale(.84375 .84286)">{children}</g>;
}

function CheeseStoryScene({ scene, line, speaker }: { scene: CheeseScene; line: number; speaker: Speaker }) {
  const refusing = (scene === 'bread' || scene === 'pile') && speaker === 'La souris';
  const offered: Food | undefined =
    scene === 'bread' ? 'bread' : scene === 'pile' ? (line < 2 ? 'apple' : 'banana') : undefined;
  // What Milo has already tried, left on the table.
  const pile: Food[] =
    scene === 'pile'
      ? line < 2
        ? ['bread']
        : ['bread', 'apple']
      : ['hidden', 'milk', 'slide', 'gone', 'share', 'feast'].includes(scene)
        ? ['bread', 'apple', 'banana']
        : [];
  const pilePlaces: Partial<Record<Food, { x: number; y: number; size: number }>> = {
    bread: { x: 418, y: 282, size: 74 },
    apple: { x: 474, y: 278, size: 64 },
    banana: { x: 444, y: 306, size: 66 },
  };
  const onHead = scene === 'hidden' || scene === 'milk';
  // Milo says yes to his half once the mouse has offered it.
  const accepting = scene === 'share' && speaker === 'Milo';
  const pleased = (scene === 'plate' && line === 1) || scene === 'hidden' || (line === 1 && scene === 'milk');
  const reaching = scene === 'bread' || scene === 'pile' || (line === 1 && scene === 'milk') || accepting;
  const mouseArms: MouseArms = refusing
    ? 'crossed'
    : scene === 'arrival'
      ? 'hello'
      : scene === 'slide'
        ? 'up'
        : ['milk', 'gone', 'share', 'feast'].includes(scene)
          ? 'forward'
          : 'down';
  const mouseEyes: MouseEyes = refusing
    ? 'shut'
    : ['milk', 'slide', 'gone', 'share', 'feast'].includes(scene)
      ? 'happy'
      : 'open';

  return (
    <div className="story-scene-frame">
      <svg viewBox="0 0 800 400" role="img" aria-label={sceneLabels[scene]}>
        <rect width="800" height="400" fill="#eaf0e4" />
        <path
          d="M50 0v400M150 0v400M250 0v400M350 0v400M450 0v400M550 0v400M650 0v400M750 0v400"
          stroke="#e0e8da"
          strokeWidth="2"
        />
        <path d="M590 215v-95a65 65 0 0 1 130 0v95Z" fill="#cce5ea" stroke="#6d929d" strokeWidth="6" />
        <path d="M655 58v157M590 140h130" stroke="#6d929d" strokeWidth="3" />

        <g className={speaker === 'Milo' ? 'story-speaking' : undefined}>
          {scene === 'slide' ? (
            <g transform="rotate(9 305 318)">
              <ServiceArt bare scene="drinking" food="milk" {...poseBox} />
            </g>
          ) : scene === 'feast' ? (
            <ServiceArt bare scene="eating" food="cheese" {...poseBox} />
          ) : scene === 'plate' && line === 0 ? (
            <ServiceArt bare scene="hungry" {...poseBox} />
          ) : (
            <svg {...miloBox}>
              <Milo
                happy={pleased || accepting}
                waving={reaching}
                serving={scene === 'gone'}
                expression={scene === 'mine' ? 'hungry' : undefined}
              />
            </svg>
          )}
          <OnMilo>
            {scene === 'mine' && (
              <>
                <Piece food="cheese" x={95} y={158} size={130} />
                <path
                  d="M70 238q42 24 84 6M250 238q-42 24-84 6"
                  fill="none"
                  stroke="#c18b58"
                  strokeWidth="30"
                  strokeLinecap="round"
                />
              </>
            )}
            {offered && (
              <>
                <Piece food="cheese" x={18} y={192} size={105} />
                <path
                  d="M92 190q-24 40-8 80"
                  fill="none"
                  stroke="#c18b58"
                  strokeWidth="28"
                  strokeLinecap="round"
                />
                <Piece food={offered} x={258} y={92} size={92} />
              </>
            )}
            {onHead && <Piece food="cheese" x={108} y={-51} size={105} />}
            {scene === 'hidden' && (
              <g fill="#365878" fontSize="34">
                <text x="236" y="152">
                  ♪
                </text>
                <text x="264" y="118" fontSize="26">
                  ♪
                </text>
              </g>
            )}
            {(scene === 'gone' || scene === 'share') && (
              <path
                d="M139 149q11 12 22 3 11 9 22-3"
                fill="none"
                stroke="#fffdf6"
                strokeWidth="9"
                strokeLinecap="round"
              />
            )}
            {scene === 'gone' && (
              <text
                x="262"
                y="52"
                fill="#365878"
                fontFamily="Delius, cursive"
                fontSize="62"
                transform="rotate(12 262 52)"
              >
                ?!
              </text>
            )}
          </OnMilo>
        </g>

        <path d="M0 318h800v82H0Z" fill="#d4ac7e" />
        <path d="M0 318h800" stroke="#a97d59" strokeWidth="8" />

        {['plate', 'arrival', 'mine', 'bread', 'pile'].includes(scene) && (
          <>
            <ellipse cx="305" cy="342" rx="66" ry="13" fill="#fff9ed" stroke="#6d929d" strokeWidth="3" />
            <ellipse cx="305" cy="342" rx="40" ry="7" fill="none" stroke="#9db2c1" strokeWidth="2" />
          </>
        )}
        {(scene === 'plate' || scene === 'arrival') && <Piece food="cheese" x={255} y={263} size={100} />}
        {pile.map(food => (
          <Piece key={food} food={food} {...pilePlaces[food]!} />
        ))}

        {scene !== 'plate' && (
          <g className={speaker === 'La souris' ? 'story-speaking' : undefined}>
            <g className={refusing ? 'mouse-refuses' : undefined}>
              <svg x="585" y="178" width="160" height="172" viewBox="0 0 140 150">
                <Mouse arms={mouseArms} eyes={mouseEyes} sniffing={scene === 'hidden'} />
              </svg>
            </g>
          </g>
        )}

        {scene === 'milk' && <Piece food="milk" x={528} y={248} size={86} />}
        {['slide', 'gone', 'share', 'feast'].includes(scene) && (
          <Piece food="milk" x={352} y={258} size={78} />
        )}
        {scene === 'slide' && (
          <>
            <ellipse cx="671" cy="187" rx="58" ry="10" fill="#fff9ed" stroke="#6d929d" strokeWidth="3" />
            <g className="cheese-slide">
              <Piece food="cheese" x={627} y={119} size={89} />
            </g>
          </>
        )}
        {scene === 'gone' && <Piece food="cheese" x={530} y={262} size={89} />}
        {scene === 'share' && (
          <>
            <Piece food="cheese" x={528} y={258} size={62} />
            <Piece food="cheese" x={735} y={300} size={58} />
          </>
        )}
        {scene === 'feast' && (
          <>
            <Piece food="cheese" x={548} y={228} size={56} />
            <g fill="#d39a37">
              <circle cx="584" cy="300" r="3" />
              <circle cx="596" cy="312" r="2.5" />
              <circle cx="572" cy="316" r="2" />
            </g>
          </>
        )}
      </svg>
    </div>
  );
}

export function MouseStory({ onHome }: { onHome: () => void }) {
  return (
    <StoryPlayer
      title={cheeseStory.title}
      contentId={cheeseStory.id}
      pages={cheeseStory.pages}
      onHome={onHome}
      scene={(page, line) => {
        const { scene, lines } = cheeseStory.pages[page];
        const spoken = Math.min(line, lines.length - 1);
        return <CheeseStoryScene key={page} scene={scene} line={spoken} speaker={lines[spoken].speaker} />;
      }}
    />
  );
}
