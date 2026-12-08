import { useEffect, useRef, useState } from 'react';
import {
  askClip,
  foundClip,
  knownParts,
  makePartTurns,
  partLabel,
  partLevels,
  partTitles,
  showClip,
  type Part,
} from '../content/body';
import type { ActivityId } from '../content/week1';
import { partCheckpoint } from '../lib/progression';
import { PartFigure } from './BodyArt';
import { CardListening, type CardFigure, type CardGame } from './CardListening';
import { MoveFigure } from './GardenArt';

// A card's part shows itself once the card is found, which the game marks on the card's
// button, and on the example cards, the only ones that carry their own name.
const Figure: CardFigure<Part> = ({ item, label, ...props }) => {
  const picture = useRef<SVGSVGElement>(null);
  const [found, setFound] = useState(false);
  useEffect(() => {
    const button = picture.current?.closest('button');
    if (!button) return;
    const check = () => setFound(button.dataset.result === 'correct');
    check();
    const watch = new MutationObserver(check);
    watch.observe(button, { attributes: true, attributeFilter: ['data-result'] });
    return () => watch.disconnect();
  }, []);
  return (
    <PartFigure ref={picture} part={item} label={label} found={found || label !== undefined} {...props} />
  );
};

// Garden chapter 2's listening game. Milo or the mouse asks « Où est mon nez ? » and she
// touches the card where their nose is lit. The examples name each new part first
// (« C’est mon nez ! »). The game itself is CardListening, shared with chapter 1.
const game: CardGame<Part> = {
  chapterId: 'corps',
  titles: partTitles,
  reviewTitle: 'De la tête aux pieds',
  fresh: activity => partLevels[activity].fresh,
  known: knownParts,
  makeTurns: makePartTurns,
  savedTurns: partCheckpoint,
  ask: (who, part) => askClip({ who, part }),
  show: (who, part) => showClip({ who, part }),
  cheer: (who, part) => foundClip({ who, part }),
  Figure,
  label: partLabel,
  stored: {
    turns: partTurns => ({ partTurns }),
    answer: ({ who, target, chosen, ...rest }) => ({
      partResponse: { ...rest, target: { who, part: target }, answer: { who, part: chosen } },
    }),
    examples: parts => ({ parts }),
    examplesSeen: payload => payload.parts,
  },
  bravo: {
    figure: <MoveFigure who="milo" move="jump" className="garden-completion-figure" />,
    title: 'Bravo, tu as tout trouvé !',
    replay: 'Tu peux rejouer quand tu veux.',
  },
};

export function BodyListening(props: { activity: ActivityId; onHome: () => void; onNext?: () => void }) {
  return <CardListening game={game} {...props} />;
}
