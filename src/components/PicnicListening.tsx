import {
  makePicnicTurns,
  picnicAskClip,
  picnicCheerClip,
  picnicExamples,
  picnicLabel,
  picnicLevels,
  picnicReplyClip,
  picnicTitles,
  type PicnicId,
} from '../content/picnic';
import type { ActivityId } from '../content/week1';
import { picnicCheckpoint } from '../lib/progression';
import { CardListening, type CardGame } from './CardListening';
import { PicnicFigure, PicnicPayoff } from './PicnicArt';
import { PicnicSpeaker } from './PicnicSpeaker';

// Garden chapter 4's listening game, « Sur la tête ! »: the café's foods with the garden's
// body and gestures. Milo or the mouse says what they have and where (« J’ai une pomme sur
// la tête ! »), or one gives the other an order with a food (« Lève la pomme ! »), and she
// touches the card that shows it; every card shows the one who has it or who is told. Found,
// that one is shown big: pleased (« Oui ! Sur la tête ! »), or doing it and saying so (« Je
// lève la pomme ! »). The game itself is CardListening, shared with the garden's chapters.
// Once she has found it: from the cards' disappearing to the cheer, and from its end to the
// next turn, as in chapter 3 (see `touchPayoffTimes` in TouchListening.tsx).
export const picnicPayoffTimes = { lead: 0.8, hold: 1.4 };

const game: CardGame<PicnicId> = {
  chapterId: 'pique-nique',
  titles: picnicTitles,
  reviewTitle: 'Tous les exemples',
  fresh: activity => picnicLevels[activity].fresh,
  // What the « Exemples » button goes through: the examples of the stages, not all it asks.
  known: picnicExamples,
  makeTurns: makePicnicTurns,
  savedTurns: picnicCheckpoint,
  ask: picnicAskClip,
  // An example is a turn played for her: the line, and for an order the answer after it.
  show: picnicAskClip,
  showReply: picnicReplyClip,
  cheer: picnicCheerClip,
  payoff: {
    show: (who, item) => <PicnicPayoff who={who} item={item} />,
    lead: picnicPayoffTimes.lead,
    hold: picnicPayoffTimes.hold,
  },
  // Who speaks, and to whom, above the cards (PicnicSpeaker.tsx).
  says: scene => <PicnicSpeaker {...scene} />,
  // Found, the card glows; it was moving already.
  Figure: ({ found, className = '', ...props }) => (
    <PicnicFigure className={`${className} ${found ? 'garden-proud' : ''}`} {...props} />
  ),
  label: picnicLabel,
  stored: {
    turns: picnicTurns => ({ picnicTurns }),
    answer: ({ who, target, chosen, order, ...rest }) => ({
      picnicResponse: {
        ...rest,
        target: { who, picnic: target, ...(order ? { order } : {}) },
        answer: { who, picnic: chosen },
      },
    }),
    examples: picnics => ({ picnics }),
    examplesSeen: payload => payload.picnics,
  },
  bravo: {
    figure: <PicnicFigure who="milo" item="on-apple-head" className="garden-completion-figure" />,
    title: 'Bravo, tu as tout compris !',
    replay: 'Tu peux rejouer quand tu veux.',
  },
};

export function PicnicListening(props: { activity: ActivityId; onHome: () => void; onNext?: () => void }) {
  return <CardListening game={game} {...props} />;
}
