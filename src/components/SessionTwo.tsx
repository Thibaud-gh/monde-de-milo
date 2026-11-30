import { foods } from '../content/week1';
import { snackStory } from '../content/session2';
import { FoodArt, Milo } from './Art';
import { StoryPlayer } from './StoryPlayer';

// Leave time to spot the cheese before Milo does.
const pages = snackStory.map(page => ({
  lines: [{ text: page.text, audio: page.audio }],
  pause: page.hat && page.thought ? 2200 : 900,
}));

export function SessionTwoStory({ onHome }: { onHome: () => void }) {
  return (
    <StoryPlayer
      title="Le goûter de Milo"
      contentId="milo-snack"
      pages={pages}
      onHome={onHome}
      scene={page => {
        const current = snackStory[page];
        return (
          <div className="snack-illustration">
            <div className="snack-window" />
            <div className="snack-milo">
              <Milo happy={page > 1 && !current.thought} waving={page === snackStory.length - 1} />
              {current.hat && (
                <div
                  className="snack-cheese-hat"
                  role="img"
                  aria-label="Un morceau de fromage sur la tête de Milo"
                >
                  <FoodArt food="cheese" />
                </div>
              )}
            </div>
            {current.thought && (
              <div
                className="snack-thought"
                role="img"
                aria-label={`Milo pense à ${foods[current.thought].name}`}
              >
                <FoodArt food={current.thought} />
              </div>
            )}
            {current.food && (
              <div className="snack-food">
                <FoodArt food={current.food} />
              </div>
            )}
            <div className="snack-table" />
          </div>
        );
      }}
    />
  );
}
