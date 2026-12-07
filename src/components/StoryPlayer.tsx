import { useEffect, useRef, useState, type ReactNode } from 'react';
import { playAudio, stopAudio, useHeldAudio } from '../lib/audio';
import { getStore, record } from '../lib/store';
import { Icon } from './Icon';

// `gap` is the silence after a line, when the picture needs longer than the voice; `lead`
// is the silence before it, when something must happen in the picture before it is named.
export type StoryLine = { speaker?: string; text: string; audio?: string; gap?: number; lead?: number };
export type StoryPage = { lines: readonly StoryLine[]; pause?: number };

// A line without a recording stays on screen long enough to be read aloud by an adult.
function readingTime(text: string) {
  return 1400 + text.length * 55;
}

// A narrated picture story: one or more spoken lines per page, optional autoplay and
// replay, and no quiz. `scene` draws the picture for the page and the line being spoken;
// `run` changes each time the page is told again, for a picture that plays once.
export function StoryPlayer({
  title,
  contentId,
  pages,
  scene,
  onHome,
}: {
  title: string;
  contentId: string;
  pages: readonly StoryPage[];
  scene: (page: number, line: number, run: number) => ReactNode;
  onHome: () => void;
}) {
  const [page, setPage] = useState(0);
  const [line, setLine] = useState(0);
  const [run, setRun] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);
  const [audioError, setAudioError] = useState(false);
  const [player] = useState(() => new Audio());
  const [sessionId] = useState(() => crypto.randomUUID());
  const autoPlayRef = useRef(true);
  const nextTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const visited = useRef(new Set<number>());
  const complete = useRef(false);
  const isLastPage = page === pages.length - 1;
  const current = pages[page].lines[Math.min(line, pages[page].lines.length - 1)];
  const severalSpeakers = new Set(pages.flatMap(each => each.lines.map(spoken => spoken.speaker))).size > 1;
  function changePage(nextPage: number) {
    clearTimeout(nextTimer.current);
    stopAudio();
    setLine(0);
    setPage(nextPage);
  }
  function narratePage() {
    clearTimeout(nextTimer.current);
    setAudioError(false);
    const { lines, pause = 900 } = pages[page];
    const say = (index: number) => {
      setLine(index);
      const spoken = lines[index];
      const next = () => {
        if (index + 1 < lines.length) nextTimer.current = setTimeout(() => say(index + 1), spoken.gap ?? 350);
        else if (autoPlayRef.current && !isLastPage)
          nextTimer.current = setTimeout(() => changePage(page + 1), pause);
      };
      const speak = () => {
        if (spoken.audio)
          playAudio(spoken.audio, spoken.text, next, () => setAudioError(true), undefined, player);
        else nextTimer.current = setTimeout(next, readingTime(spoken.text));
      };
      if (!spoken.audio || spoken.lead) stopAudio();
      if (spoken.lead) nextTimer.current = setTimeout(speak, spoken.lead);
      else speak();
    };
    say(0);
  }
  useHeldAudio(pages.flatMap(each => each.lines.flatMap(spoken => (spoken.audio ? [spoken.audio] : []))));
  function toggleAutoPlay() {
    const enabled = !autoPlayRef.current;
    autoPlayRef.current = enabled;
    setAutoPlay(enabled);
    clearTimeout(nextTimer.current);
    if (enabled && !isLastPage) {
      setRun(count => count + 1);
      narratePage();
    }
  }
  function replayPage() {
    record({ kind: 'engagement', contentId, sessionId, event: 'story_audio_replay', page });
    setRun(count => count + 1);
    narratePage();
  }
  useEffect(() => {
    const start = Date.now();
    const familiar = getStore().events.some(
      e =>
        e.payload.kind === 'engagement' &&
        e.payload.contentId === contentId &&
        e.payload.event === 'story_open',
    );
    record({ kind: 'engagement', contentId, sessionId, event: 'story_open', familiar });
    return () => {
      stopAudio();
      record({
        kind: 'engagement',
        contentId,
        sessionId,
        event: 'story_close',
        durationSeconds: Math.round((Date.now() - start) / 1000),
        familiar,
      });
    };
  }, [contentId, sessionId]);
  useEffect(() => {
    narratePage();
    visited.current.add(page);
    record({ kind: 'engagement', contentId, sessionId, event: 'story_page', page });
    if (visited.current.size === pages.length && !complete.current) {
      complete.current = true;
      record({ kind: 'engagement', contentId, sessionId, event: 'story_complete' });
    }
    return () => {
      clearTimeout(nextTimer.current);
      stopAudio();
    };
    // Page narration owns its audio; callbacks from older pages are cancelled.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, sessionId]);
  function restart() {
    visited.current.clear();
    complete.current = false;
    record({ kind: 'engagement', contentId, sessionId, event: 'story_replay' });
    changePage(0);
  }
  return (
    <main className="read-together child-screen">
      <header className="story-header">
        <button className="round" onClick={onHome} aria-label="Retour au chapitre">
          <Icon name="left" />
        </button>
        <h1>{title}</h1>
        <span>
          {page + 1} / {pages.length}
        </span>
      </header>
      {scene(page, line, run)}
      <div className="story-caption">
        <p>
          {severalSpeakers && <small className="story-speaker">{current.speaker}</small>}
          {current.text}
        </p>
        <button className="round yellow" aria-label="Réécouter la page" onClick={replayPage}>
          <Icon name="sound" />
        </button>
      </div>
      {audioError && (
        <button className="audio-notice" onClick={replayPage}>
          Touche ici pour écouter.
        </button>
      )}
      <nav className="story-controls snack-story-controls" aria-label="Les pages">
        <button
          className="round"
          disabled={page === 0}
          aria-label="Page précédente"
          onClick={() => changePage(page - 1)}
        >
          <Icon name="left" />
        </button>
        <button className="story-autoplay" type="button" aria-pressed={autoPlay} onClick={toggleAutoPlay}>
          <Icon name={autoPlay ? 'pause' : 'play'} size={18} /> Lecture automatique
        </button>
        {isLastPage ? (
          <button className="primary" onClick={restart}>
            <Icon name="refresh" /> Encore !
          </button>
        ) : (
          <button className="round" aria-label="Page suivante" onClick={() => changePage(page + 1)}>
            <Icon name="right" />
          </button>
        )}
      </nav>
    </main>
  );
}
