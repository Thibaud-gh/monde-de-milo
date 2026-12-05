import { useState, type CSSProperties, type ReactNode } from 'react';
import {
  cafeExamples,
  exampleClip,
  exampleKey,
  exampleLabel,
  type CafeChapterId,
  type CafeExample,
} from '../content/cafeExamples';
import { chapters } from '../content/chapters';
import type { ActivityId, Food } from '../content/week1';
import type { LearningEvent } from '../lib/model';
import { activityKey, listeningResetId } from '../lib/progression';
import { getStore, record } from '../lib/store';
import { FoodArt, Milo } from './Art';
import { ExampleCards } from './ExampleCards';
import { ServiceArt } from './ServiceArt';

// The café's example cards (see content/cafeExamples.ts for what each one shows).
// « Montre-moi » and « Donne-moi » move, in a loop; each is drawn in its last pose, so
// that without animation the finger points at the food and the food is in Milo's paw.

type Spot = { x: number; y: number; size: number };
// Milo stands behind the counter with his paws held out, as in chapter 2's game; what he
// has, or is given, is in his right paw.
const counter: Spot = { x: 380, y: 228, size: 106 };
const named: Spot = { x: 362, y: 208, size: 132 };
const held: Spot = { x: 252, y: 172, size: 96 };
const given: Spot = { x: 250, y: 176, size: 84 };
const thought: Spot = { x: 374, y: 74, size: 82 };

function Food({ food, at, className }: { food: Food; at: Spot; className?: string }) {
  return (
    <g className={className}>
      <svg x={at.x - at.size / 2} y={at.y - at.size / 2} width={at.size} height={at.size}>
        <FoodArt food={food} />
      </svg>
    </g>
  );
}

// A finger, its tip on the point (x, y), pointing up from below.
function Finger({
  x,
  y,
  className,
  style,
}: {
  x: number;
  y: number;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <g className={className} style={style}>
      <svg x={x - 23} y={y - 7} width="56" height="56" viewBox="0 0 24 24" overflow="visible">
        <path
          d="M8 12V5a2 2 0 0 1 4 0v6-2a2 2 0 0 1 4 0v2a2 2 0 0 1 4 0v5c0 4-3 6-7 6-2 0-4-1-5-3l-4-5c-2-3 0-5 2-3l2 2"
          fill="#fffdf6"
          stroke="#365878"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </g>
  );
}

// The food goes from the counter into his right paw, pushed by a finger.
function Given({ food, delay }: { food: Food; delay: number }) {
  const style = {
    '--cx-delay': `${delay}s`,
    '--cx-dx': `${counter.x - given.x}px`,
    '--cx-dy': `${counter.y - given.y}px`,
  } as CSSProperties;
  return (
    <>
      <g className="cx-carry" style={style}>
        <Food food={food} at={given} />
      </g>
      <Finger x={given.x} y={given.y + 10} className="cx-carry-finger" style={style} />
    </>
  );
}

// A thought bubble above his head, with the food in it.
function Bubble({ food }: { food: Food }) {
  return (
    <g>
      <g fill="#fffdf6" stroke="#9db2c1" strokeWidth="3">
        <circle cx="236" cy="112" r="7" />
        <circle cx="258" cy="94" r="11" />
        <path d="M300 112c-26 2-34-26-14-36-8-26 26-42 44-26 12-24 52-20 58 4 26-6 42 22 26 40 12 22-14 40-34 30-14 18-44 16-54 0-14 6-30 0-26-12Z" />
      </g>
      <Food food={food} at={thought} />
    </g>
  );
}

function CafeCard({ example }: { example: CafeExample }) {
  let props: ReactNode = null;
  switch (example.kind) {
    case 'food':
      props = <Food food={example.food} at={named} className="cx-named" />;
      break;
    case 'show':
      // A finger, hers, keeps pointing at the food on the counter.
      props = (
        <>
          <Food food={example.food} at={counter} />
          <Finger x={counter.x - 4} y={counter.y + 40} className="cx-point" />
        </>
      );
      break;
    case 'give':
      props = <Given food={example.food} delay={0.4} />;
      break;
    case 'have':
      props = <Food food={example.food} at={held} />;
      break;
    case 'want':
      props = <Bubble food={example.food} />;
      break;
    case 'scene':
      return <SceneCard {...example} />;
  }
  return (
    <svg
      className="cafe-example-picture garden-star"
      viewBox="0 0 480 340"
      role="img"
      aria-label={exampleLabel(example)}
    >
      <rect width="480" height="340" rx="28" fill="#f7ead0" />
      <path d="M30 30h420" stroke="#e9d4ae" strokeWidth="10" strokeLinecap="round" />
      <svg x="30" y="34" width="232" height="254">
        <Milo serving happy />
      </svg>
      <path d="M0 266h480v46a28 28 0 0 1-28 28H28A28 28 0 0 1 0 312Z" fill="#d4ac7e" />
      <path d="M0 266h480" stroke="#a97d59" strokeWidth="6" />
      {props}
    </svg>
  );
}

// Chapter 3: the scene its level shows. Hungry or thirsty, something to eat or drink comes
// up to him from her side of the counter, as she will slide it to him.
function SceneCard(example: Extract<CafeExample, { kind: 'scene' }>) {
  const { scene, food } = example;
  const arrives = scene === 'hungry' ? { x: 212, y: 170 } : scene === 'thirsty' ? { x: 266, y: 164 } : null;
  return (
    <svg
      className="cafe-example-picture garden-star"
      viewBox="0 0 300 252"
      role="img"
      aria-label={exampleLabel(example)}
    >
      <g className={arrives ? undefined : 'cx-chew'}>
        <ServiceArt scene={scene} food={food} x={0} y={0} width={300} height={252} />
      </g>
      {arrives && (
        <g className="cx-arrive">
          <svg x={arrives.x - 32} y={arrives.y - 32} width="64" height="64">
            <FoodArt food={food} />
          </svg>
        </g>
      )}
    </svg>
  );
}

export function cafeExampleCards(examples: CafeExample[]) {
  return examples.map(example => ({
    key: exampleKey(example),
    clip: exampleClip(example),
    picture: <CafeCard example={example} />,
  }));
}

// Puts a level's example cards before a café listening game, and level 3's review over
// it. The game stays open under the review, so that its round goes on afterwards; it
// says its line again when the review closes (`reviewed` changes).
export type ReviewProps = { onReview?: () => void; reviewed: number };
export function WithCafeExamples({
  chapterId,
  activity,
  title,
  resuming,
  onHome,
  children,
}: {
  chapterId: CafeChapterId;
  activity: ActivityId;
  title: string;
  // Whether the level picks up where she left it: then it goes straight on.
  resuming: (events: LearningEvent[]) => boolean;
  onHome: () => void;
  children: (review: ReviewProps) => ReactNode;
}) {
  const { intro, review } = cafeExamples[chapterId];
  const chapter = chapters.findIndex(each => each.id === chapterId);
  const contentId = activityKey(chapter, activity, 'understanding');
  const fresh = intro[activity];
  const [showing, setShowing] = useState<'intro' | 'review' | undefined>(() =>
    fresh.length && !resuming(getStore().events) ? 'intro' : undefined,
  );
  const [reviewed, setReviewed] = useState(0);
  // The game opens its own visit; this one only names the record of the examples.
  const [sessionId] = useState(() => crypto.randomUUID());
  if (showing === 'intro')
    return (
      <ExampleCards
        className="cafe-game cafe-examples"
        title={title}
        cards={cafeExampleCards(fresh)}
        doneLabel="On joue !"
        onBack={onHome}
        onDone={() => {
          record({
            kind: 'engagement',
            contentId,
            sessionId,
            event: 'examples_complete',
            resetId: listeningResetId(getStore().events, chapter),
            examples: fresh.map(exampleKey),
          });
          setShowing(undefined);
        }}
      />
    );
  const close = () => {
    setShowing(undefined);
    setReviewed(n => n + 1);
  };
  return (
    <>
      <div hidden={showing === 'review'}>
        {children({ onReview: activity === 'mission' ? () => setShowing('review') : undefined, reviewed })}
      </div>
      {showing === 'review' && (
        <ExampleCards
          className="cafe-game cafe-examples"
          title="Tout le chapitre"
          cards={cafeExampleCards(review)}
          doneLabel="On reprend !"
          onBack={close}
          onDone={close}
        />
      )}
    </>
  );
}
