import { MusicButton } from './MusicButton';
import { chapterNumber, chapters } from '../content/chapters';
import { activityState, gameStage, stageActivities, stageCompletions } from '../lib/progression';
import type { GameKind } from '../lib/progression';
import type { ActivityId } from '../content/week1';
import { useProgress } from '../lib/store';
import { BookArt, FoodArt } from './Art';
import { MiloFigure } from './rig/Figures';
import { miloActs } from './rig/acts';
import { Icon } from './Icon';
import { PartFigure } from './BodyArt';
import { MoveFigure } from './GardenArt';
import { GestureFigure } from './TouchArt';
import { PicnicFigure } from './PicnicArt';
export function Chapter({
  index,
  onHome,
  onActivity,
  onStory,
  onRestartListening,
}: {
  index: number;
  onHome: () => void;
  onActivity: (kind: GameKind, id: ActivityId) => void;
  onStory: () => void;
  onRestartListening: () => void;
}) {
  const chapter = chapters[index];
  const { events } = useProgress();
  const games: { kind: GameKind; title: string; description?: string; food: 'apple' | 'banana' }[] = [
    { kind: 'understanding', ...chapter.listening, food: 'apple' },
  ];
  if (chapter.speaking) games.push({ kind: 'speaking', ...chapter.speaking, food: 'banana' });
  const cards = games.length + (chapter.story ? 1 : 0);
  return (
    <main className="chapter child-screen">
      <header className="chapter-header">
        <button className="round" onClick={onHome} aria-label="Tous les chapitres">
          <Icon name="left" />
        </button>
        <span>Chapitre {chapterNumber(index)}</span>
        <div className="chapter-header-actions">
          <MusicButton />
          {chapter.available && (
            <button
              className="chapter-reset"
              aria-label="Recommencer le jeu d’écoute"
              title="Recommencer le jeu d’écoute"
              onClick={() => {
                if (window.confirm('Recommencer le jeu d’écoute de ce chapitre à l’étape 1 ?'))
                  onRestartListening();
              }}
            >
              <Icon name="refresh" size={18} />
            </button>
          )}
        </div>
      </header>
      <div className="chapter-welcome">
        <div>
          <h1>{chapter.title}</h1>
          <p>{chapter.welcome}</p>
        </div>
        <MiloFigure act={miloActs.wave} />
      </div>
      {chapter.available ? (
        <div className={`game-choices chapter-card-grid ${cards === 2 ? 'two-cards' : ''}`}>
          {games.map((game, i) => {
            const singleGame = game.kind === 'speaking';
            const stage = singleGame ? 3 : gameStage(events, index, game.kind);
            const activity = stageActivities[stage - 1];
            const state = activityState(events, index, activity, game.kind);
            const finished = stageCompletions(events, index, game.kind);
            const action =
              state === 'resume' ? 'Continuer' : stage === 3 && finished[2] ? 'Rejouer' : 'Jouer';
            return (
              <button
                key={game.kind}
                className={`game-choice game-choice-${game.kind === 'speaking' ? 'give' : 'find'}`}
                onClick={() => onActivity(game.kind, activity)}
                aria-label={`Jeu ${i + 1} : ${game.title} · ${singleGame ? action : `Étape ${stage} · ${action}`}`}
              >
                <span className="choice-label">
                  {game.kind === 'speaking' ? 'Avec un adulte' : 'Comprendre'}
                </span>
                <div className="choice-picture">
                  {chapter.id === 'corps' ? (
                    <PartFigure who="milo" part={game.kind === 'speaking' ? 'hand' : 'nose'} />
                  ) : chapter.id === 'jacques' ? (
                    <GestureFigure
                      who="milo"
                      gesture={game.kind === 'speaking' ? 'raise-arms' : 'touch-nose'}
                      still
                    />
                  ) : chapter.id === 'pique-nique' ? (
                    <PicnicFigure
                      who="milo"
                      item={game.kind === 'speaking' ? 'eat-bread' : 'on-apple-head'}
                      still
                    />
                  ) : chapter.theme === 'garden' ? (
                    <MoveFigure who="milo" move={game.kind === 'speaking' ? 'dance' : 'jump'} still />
                  ) : (
                    <FoodArt food={game.food} />
                  )}
                  <span>
                    <Icon name={game.kind === 'speaking' ? 'parent' : 'hand'} size={30} />
                  </span>
                </div>
                <strong>{game.title}</strong>
                <small>
                  {(!singleGame && chapter.listening.stageTitles?.[activity]) || game.description}
                </small>
                {!singleGame && (
                  <div
                    className="stage-stars"
                    aria-label={`${finished.filter(Boolean).length} étapes terminées sur 3`}
                  >
                    {finished.map((done, n) => (
                      <span
                        key={n}
                        className={done ? 'earned' : ''}
                        aria-label={`Étape ${n + 1}${done ? ' terminée' : ' à découvrir'}`}
                      >
                        <Icon name="star" size={25} />
                      </span>
                    ))}
                  </div>
                )}
                <span className="choice-start">
                  <Icon name="play" size={18} />
                  {singleGame ? action : `Étape ${stage} · ${action}`}
                </span>
              </button>
            );
          })}
          {chapter.story && (
            <button
              className="game-choice game-choice-mission story-card"
              onClick={onStory}
              aria-label={`Histoire : ${chapter.story.title}`}
            >
              <span className="choice-label">L’histoire</span>
              <div className="choice-picture">
                <BookArt />
                <span>
                  <Icon name="book" size={30} />
                </span>
              </div>
              <strong>{chapter.story.title}</strong>
              <small>{chapter.story.teaser}</small>
              <span className="choice-start">
                <Icon name="sound" size={18} />
                Écouter
              </span>
            </button>
          )}
        </div>
      ) : (
        <p className="coming-soon">Milo prépare ce chapitre. À bientôt !</p>
      )}
      {chapter.available && (
        <footer className="home-footer">
          <span className="little-dash" /> À l’étape 3, le jeu d’écoute se rejoue à volonté.{' '}
          <span className="little-dash" />
        </footer>
      )}
    </main>
  );
}
