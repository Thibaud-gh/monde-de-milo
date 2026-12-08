import type { Food } from '../content/week1';
import type { ServiceScene } from '../content/session3';
import { FoodArt } from './Art';
import { MiloFigure, type MiloAct } from './rig/Figures';
import { miloActs } from './rig/acts';
import { BittenFood, Crumbs, Drop, Glass, Rumble, drinkingFull, miloFood, needActs } from './rig/needActs';

// Milo, alive, at the café: hungry, thirsty, eating or drinking (`scene`), or serving
// when there is no scene. `bare` leaves out the backdrop, counter and table items, so that
// Milo and his pose can be placed inside a larger picture with `x`, `y`, `width` and
// `height`. `answer` is his answer, as a customer, to what he is offered.
// Several of these are often on a screen at once, as choices: by default his mouth does
// not follow his voice (`speaks`), and `still` shows the pose without moving.
export function ServiceArt({
  scene,
  food,
  className,
  bare = false,
  customer = false,
  answer,
  still = false,
  speaks = false,
  ...box
}: {
  scene?: ServiceScene;
  food?: Food;
  className?: string;
  bare?: boolean;
  // Milo is being served: a napkin instead of his waiter's apron.
  customer?: boolean;
  // Hungry or thirsty, he says yes to what he is offered, or no thank you.
  answer?: 'yes' | 'no';
  still?: boolean;
  speaks?: boolean;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
}) {
  const eating = scene === 'eating';
  const drinking = scene === 'drinking';
  const thirsty = scene === 'thirsty';
  const hungry = scene === 'hungry';
  const milk = food === 'milk';

  let act: MiloAct = miloActs.serve;
  if (hungry)
    act = answer === 'yes' ? needActs.hungryYes : answer === 'no' ? needActs.hungryNo : needActs.hungry;
  if (thirsty)
    act = answer === 'yes' ? needActs.thirstyYes : answer === 'no' ? needActs.thirstyNo : needActs.thirsty;
  if (eating) act = needActs.eating;
  if (drinking) act = needActs.drinking;
  const bite: Food = food && food !== 'water' && food !== 'milk' ? food : 'apple';

  return (
    <svg className={className} viewBox="0 0 300 252" aria-hidden="true" {...box}>
      {!bare && (
        <rect
          x="12"
          y="10"
          width="276"
          height="225"
          rx="24"
          fill={drinking || thirsty ? '#dbeaf1' : scene ? '#f5e9c7' : '#dce9e3'}
        />
      )}
      <MiloFigure
        act={act}
        outfit={customer ? 'napkin' : 'apron'}
        still={still}
        speaks={speaks}
        x={48}
        y={0}
        width={184}
        height={201}
        heldR={
          thirsty ? (
            <Glass />
          ) : drinking ? (
            <Glass drink={milk ? 'milk' : 'water'} turn={needActs.drinking.pose.holdR} full={drinkingFull} />
          ) : eating ? (
            <BittenFood key={bite} food={bite} bitten={1} {...miloFood} />
          ) : undefined
        }
      >
        {hungry && !answer && <Rumble />}
        {thirsty && !answer && <Drop />}
        {eating && <Crumbs food={bite} />}
      </MiloFigure>
      {!bare && (
        <>
          <path d="M28 190h244v30H28Z" fill="#d4ac7e" />
          <path d="M28 190h244" stroke="#a97d59" strokeWidth="5" strokeLinecap="round" />
        </>
      )}
      {hungry && !bare && (
        <>
          <ellipse cx="212" cy="196" rx="49" ry="14" fill="#fff9ed" stroke="#6d929d" strokeWidth="3" />
          <ellipse cx="212" cy="196" rx="29" ry="7" fill="none" stroke="#9db2c1" strokeWidth="2" />
        </>
      )}
      {drinking && milk && !bare && (
        <svg x="217" y="142" width="65" height="65">
          <FoodArt food="milk" />
        </svg>
      )}
    </svg>
  );
}
