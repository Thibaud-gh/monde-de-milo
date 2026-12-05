import {
  cheerClip,
  knownMoves,
  makeMoveTurns,
  moveLevels,
  moveTitles,
  sayClip,
  type Move,
} from '../content/garden';
import type { ActivityId } from '../content/week1';
import { moveCheckpoint } from '../lib/progression';
import { CardListening, type CardGame } from './CardListening';
import { MoveFigure, moveLabel } from './GardenArt';

// Garden chapter 1's listening game. Milo or the mouse says what they are doing
// (« Je saute ! ») and she finds the card where they do it. The game itself is
// CardListening, shared with the other garden chapters.
const game: CardGame<Move> = {
  chapterId: 'bouge',
  titles: moveTitles,
  reviewTitle: 'Tous les gestes',
  fresh: activity => moveLevels[activity].fresh,
  known: knownMoves,
  makeTurns: activity => makeMoveTurns(activity).map(({ move, ...turn }) => ({ ...turn, target: move })),
  savedTurns(events, chapter, activity) {
    const saved = moveCheckpoint(events, chapter, activity);
    return (
      saved && {
        ...saved,
        trials: saved.trials.map(({ move, ...turn }) => ({ ...turn, target: move })),
      }
    );
  },
  // The examples say the same line as the game: « Je saute ! ».
  ask: (who, move) => sayClip({ who, move }),
  show: (who, move) => sayClip({ who, move }),
  cheer: (who, move) => cheerClip({ who, move }),
  Figure: ({ item, ...props }) => <MoveFigure move={item} {...props} />,
  label: moveLabel,
  stored: {
    turns: turns => ({ moveTurns: turns.map(({ target, ...turn }) => ({ ...turn, move: target })) }),
    answer: ({ who, target, chosen, ...rest }) => ({
      moveResponse: { ...rest, target: { who, move: target }, answer: { who, move: chosen } },
    }),
    examples: moves => ({ moves }),
    examplesSeen: payload => payload.moves,
  },
  bravo: {
    figure: <MoveFigure who="milo" move="dance" className="garden-completion-figure" />,
    title: 'Bravo, tu fais bouger Milo !',
    replay: 'Tu peux refaire la grande danse quand tu veux.',
  },
};

export function GardenListening(props: { activity: ActivityId; onHome: () => void; onNext?: () => void }) {
  return <CardListening game={game} {...props} />;
}
