import { useLayoutEffect, useRef } from 'react';
import { MusicButton } from './MusicButton';
import { narrationFor } from '../content/narration';
import { useProgress } from '../lib/store';
import { learner } from '../content/learner';
import { chapterNumber, chapters, themes, type ThemeId } from '../content/chapters';
import { playAudio, useHeldAudio } from '../lib/audio';
import { CafeScene } from './Art';
import { miloActs } from './rig/acts';
import { MiloFigure } from './rig/Figures';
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
  const pages = useRef<HTMLDivElement>(null);
  // Open on the place she was in, without sliding there.
  useLayoutEffect(() => {
    const strip = pages.current;
    if (strip) strip.scrollLeft = themes.findIndex(item => item.id === theme) * strip.clientWidth;
    // Only when the screen opens: afterwards the strip's own position decides the place.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  function showPlace(index: number) {
    const strip = pages.current;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    strip?.scrollTo({ left: index * strip.clientWidth, behavior: still ? 'auto' : 'smooth' });
  }
  // The place is whichever page is more than half in view.
  function onSlide() {
    const strip = pages.current;
    const shown = strip && themes[Math.round(strip.scrollLeft / strip.clientWidth)];
    if (shown && shown.id !== theme) onTheme(shown.id);
  }
  const name = useProgress().learnerName || learner.firstName;
  const greeting = narrationFor('bonjour', name);
  useHeldAudio([greeting.audio]);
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
        <span>{name ? `Bonjour, ${name} !` : 'Bonjour !'}</span>
        <h1>Le monde de Milo</h1>
        <p>{place.tagline}</p>
      </div>
      <div className="place-switch" role="tablist" aria-label="Les lieux de Milo">
        {themes.map((item, i) => (
          <button key={item.id} role="tab" aria-selected={item.id === theme} onClick={() => showPlace(i)}>
            <PlaceArt theme={item.id} />
            {item.place}
          </button>
        ))}
      </div>
      {/* One page per place, side by side: she slides from one to the next. */}
      <div className="place-pages" ref={pages} onScroll={onSlide}>
        {themes.map(item => {
          const list = chapters
            .map((chapter, i) => ({ chapter, i }))
            .filter(({ chapter }) => chapter.theme === item.id);
          return (
            <div
              key={item.id}
              className="place-page"
              role="tabpanel"
              aria-label={item.place}
              inert={item.id !== theme}
            >
              {/* The scene takes the height the titles and the chapters leave (styles.css). */}
              <div className="scene-slot">
                <div className="cafe-frame">
                  {item.id === 'garden' ? (
                    <GardenScene />
                  ) : (
                    <CafeScene
                      milo={<MiloFigure act={miloActs.wave} x={397} y={125} width={320} height={350} />}
                    />
                  )}
                </div>
              </div>
              <section className="chapter-journey" aria-label="Les chapitres">
                <h2>Choisis un chapitre</h2>
                <div className={`chapter-list chapters-${list.length}`}>
                  {list.map(({ chapter, i }) => (
                    <button
                      key={chapter.id}
                      className={`chapter-tile ${chapter.available ? 'available' : 'upcoming'}`}
                      onClick={() => onChapter(i)}
                      disabled={!chapter.available}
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
                  ))}
                </div>
              </section>
            </div>
          );
        })}
      </div>
      <footer className="home-footer">
        <span className="little-dash" /> À ton rythme, avec Milo. <span className="little-dash" />
      </footer>
    </main>
  );
}
