import {
  knownGestures,
  makeTouchTurns,
  touchAskClip,
  touchCheerClip,
  touchLabel,
  touchLevels,
  touchTitles,
  type GestureId,
} from '../content/touch';
import type { ActivityId } from '../content/week1';
import { touchCheckpoint } from '../lib/progression';
import { CardListening, type CardGame } from './CardListening';
import { GestureFigure, GesturePayoff } from './TouchArt';

// Garden chapter 3's listening game, « Écoute bien ! ». Milo and the mouse take turns to
// give each other an order (« Touche ton nez ! »); she touches the card where the one told
// does it, every card showing that one doing another gesture, again and again. Found, the
// one told does it, big, and says so (« Je touche mon nez ! »). Not this one: the order
// again. The game itself is CardListening, shared with the garden's other chapters.
// Once she has found it: from the card's disappearing to « Je… » (the payoff figure starts
// to move after 0.25 s, and a paw lands about 0.5 s later), and from the end of « Je… » to
// the next turn. With the recorded clips (Milo's voice starts about 0.3 s into a clip, the
// mouse's about 0.1 s), the verb is heard as the paw lands.
export const touchPayoffTimes = { lead: 0.8, hold: 1.4 };

const game: CardGame<GestureId> = {
  chapterId: 'jacques',
  titles: touchTitles,
  reviewTitle: 'Tous les gestes',
  fresh: activity => touchLevels[activity].fresh,
  known: knownGestures,
  makeTurns: makeTouchTurns,
  savedTurns: touchCheckpoint,
  ask: (who, target, order) => touchAskClip({ who, target, order }),
  // The examples are a turn played for her: the order, then the one told saying what they do.
  show: (who, target) => touchAskClip({ who, target, order: true }),
  showReply: (who, target) => touchCheerClip({ who, target }),
  cheer: (who, target, order) => touchCheerClip({ who, target, order }),
  payoff: {
    show: (who, target) => <GesturePayoff who={who} gesture={target} />,
    lead: touchPayoffTimes.lead,
    hold: touchPayoffTimes.hold,
  },
  // Found, the card glows; it was moving already.
  Figure: ({ item, found, className = '', ...props }) => (
    <GestureFigure gesture={item} className={`${className} ${found ? 'garden-proud' : ''}`} {...props} />
  ),
  label: touchLabel,
  stored: {
    turns: touchTurns => ({ touchTurns }),
    answer: ({ who, target, chosen, order, ...rest }) => ({
      touchResponse: {
        ...rest,
        target: { who, gesture: target, ...(order ? { order } : {}) },
        answer: { who, gesture: chosen },
      },
    }),
    examples: gestures => ({ gestures }),
    examplesSeen: payload => payload.gestures,
  },
  bravo: {
    figure: <GestureFigure who="milo" gesture="raise-arms" className="garden-completion-figure" />,
    title: 'Bravo, tu as tout compris !',
    replay: 'Tu peux rejouer quand tu veux.',
  },
};

export function TouchListening(props: { activity: ActivityId; onHome: () => void; onNext?: () => void }) {
  return <CardListening game={game} {...props} />;
}
