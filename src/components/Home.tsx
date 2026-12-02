import { MusicButton } from './MusicButton';
import { narrationFor } from '../content/narration';
import { useProgress } from '../lib/store';
import { learner } from '../content/learner';
import { chapterNumber, chapters, themes, type ThemeId } from '../content/chapters';
import { playAudio } from '../lib/audio';
import { CafeScene } from './Art';
import { ChapterArt, GardenScene, PlaceArt } from './ThemeArt';
import { Icon } from './Icon';
export function Home({
  theme,
  onTheme,
  onChapter,
  onParent,
}: {
  theme: ThemeId;
  onTheme: (theme: ThemeId) => void;
  onChapter: (index: number) => void;
  onParent: () => void;
}) {
  const place = themes.find(item => item.id === theme)!;
  const name = useProgress().learnerName || learner.firstName;
  const greeting = narrationFor('bonjour', name);
  return (
    <main className="home child-screen">
      <header className="home-header">
        <button
          className="wordmark"
          aria-label="Bonjour Milo"
          onClick={() => playAudio(greeting.audio, greeting.text)}
        >
          <span className="brand-flower">
            <Icon name="flower" size={32} />
          </span>
          <span>Milo</span>
        </button>
        <div className="home-actions">
          <MusicButton />
          <button className="parent-link" onClick={onParent}>
            <Icon name="parent" size={19} /> Parents
          </button>
        </div>
      </header>
      <div className="home-title">
        <span>Bonjour, {name} !</span>
        <h1>Le monde de Milo</h1>
        <p>{place.tagline}</p>
      </div>
      <div className="place-switch" role="tablist" aria-label="Les lieux de Milo">
        {themes.map(item => (
          <button key={item.id} role="tab" aria-selected={item.id === theme} onClick={() => onTheme(item.id)}>
            <PlaceArt theme={item.id} />
            {item.place}
          </button>
        ))}
      </div>
      <div className="cafe-frame">{theme === 'garden' ? <GardenScene /> : <CafeScene />}</div>
      <section className="chapter-journey" aria-label="Les chapitres">
        <h2>Choisis un chapitre</h2>
        <div
          className={`chapter-list chapters-${chapters.filter(chapter => chapter.theme === theme).length}`}
        >
          {chapters.map(
            (chapter, i) =>
              chapter.theme === theme && (
                <button
                  key={chapter.id}
                  className={`chapter-tile ${chapter.available ? 'available' : 'upcoming'}`}
                  onClick={() => onChapter(i)}
                  aria-label={`Chapitre ${chapterNumber(i)} : ${chapter.title}${chapter.available ? '' : ', bientôt'}`}
                >
                  <span className="chapter-number">{chapterNumber(i)}</span>
                  <ChapterArt picture={chapter.picture} />
                  <span className="chapter-tile-text">
                    <strong>{chapter.title}</strong>
                    <small>{chapter.available ? chapter.summary : 'Bientôt'}</small>
                  </span>
                  <Icon name="right" size={18} />
                </button>
              ),
          )}
        </div>
      </section>
      <footer className="home-footer">
        <span className="little-dash" /> À ton rythme, avec Milo. <span className="little-dash" />
      </footer>
    </main>
  );
}
