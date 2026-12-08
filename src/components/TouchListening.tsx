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
import { GestureFigure } from './TouchArt';

// Garden chapter 3's listening game, « Écoute bien ! ». Milo or the mouse says what they
// do (« Je touche mon nez ! ») and she touches the card where it is done; every card shows
// the same figure doing another gesture, again and again. In stage 3 Milo also gives the
// mouse orders (« Touche ton nez ! »), and the cards show her. The game itself is
// CardListening, shared with the garden's other chapters.
const game: CardGame<GestureId> = {
  chapterId: 'jacques',
  titles: touchTitles,
  reviewTitle: 'Tous les gestes',
  fresh: activity => touchLevels[activity].fresh,
  known: knownGestures,
  makeTurns: makeTouchTurns,
  savedTurns: touchCheckpoint,
  ask: (who, target, order) => touchAskClip({ who, target, order }),
  // The examples say the same line as the game: « Je touche mon nez ! ».
  show: (who, target) => touchAskClip({ who, target }),
  cheer: (who, target, order) => touchCheerClip({ who, target, order }),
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
