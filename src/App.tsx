import { initializeMenuMusic, setMenuMusicActive } from './lib/menuMusic';
import { useEffect, useState } from 'react';
import type { ComponentType } from 'react';
import { chapters, type ThemeId } from './content/chapters';
import type { ActivityId } from './content/week1';
import { Home } from './components/Home';
import { Chapter } from './components/Chapter';
import type { GameKind } from './lib/progression';
import { activityKey, canStartActivity, stageActivities } from './lib/progression';
import { childApp } from './lib/platform';
import { getStore, record } from './lib/store';
import { SessionTwoStory } from './components/SessionTwo';
import { MouseStory } from './components/MouseStory';
import { SpeakingCafe } from './components/SpeakingCafe';
import { BonjourListening, ServiceListeningGame, SnackListening } from './components/CafeListening';
import { ServiceSpeaking } from './components/ServiceSpeaking';
import { GardenListening } from './components/GardenListening';
import { BodyListening } from './components/BodyListening';
import { TouchListening } from './components/TouchListening';
import { PicnicListening } from './components/PicnicListening';
import { JacquesSpeaking } from './components/JacquesSpeaking';
import { LadybirdStory } from './components/LadybirdStory';
import { HiccupStory } from './components/HiccupStory';
import { PicnicStory } from './components/PicnicStory';
import { MovesSpeaking } from './components/MovesSpeaking';
import { LadybirdSpeaking } from './components/LadybirdSpeaking';
import { PicnicSpeaking } from './components/PicnicSpeaking';
import { GardenStory } from './components/GardenStory';
import { Story } from './components/Story';
import { Dashboard } from './components/Dashboard';
import { ParentGate } from './components/ParentGate';
import { setDashboardOpen, stopAudio } from './lib/audio';
type Screen = 'home' | 'chapter' | 'story' | 'parent' | ActivityId;
type GameScreen = ComponentType<{ onHome: () => void }>;
// The screens of each playable chapter, by chapter id. A new chapter is an entry here
// and in content/chapters.ts, plus its stored identifiers in lib/progression.ts.
const chapterScreens: Record<
  string,
  {
    Listening: ComponentType<{ activity: ActivityId; onHome: () => void; onNext?: () => void }>;
    Speaking?: GameScreen;
    Story?: GameScreen;
  }
> = {
  'bonjour-milo': { Listening: BonjourListening, Story },
  'jai-faim': { Listening: SnackListening, Speaking: SpeakingCafe, Story: SessionTwoStory },
  'je-voudrais': { Listening: ServiceListeningGame, Speaking: ServiceSpeaking, Story: MouseStory },
  bouge: { Listening: GardenListening, Speaking: MovesSpeaking, Story: GardenStory },
  corps: { Listening: BodyListening, Speaking: LadybirdSpeaking, Story: LadybirdStory },
  jacques: { Listening: TouchListening, Speaking: JacquesSpeaking, Story: HiccupStory },
  'pique-nique': { Listening: PicnicListening, Speaking: PicnicSpeaking, Story: PicnicStory },
};
export default function App() {
  const [screen, setScreen] = useState<Screen>(() =>
    location.hash.startsWith('#/parent') ? 'parent' : 'home',
  );
  const [chapterIndex, setChapterIndex] = useState(0);
  // The place shown on the home screen: the café or the garden.
  const [theme, setTheme] = useState<ThemeId>('cafe');
  const [gameKind, setGameKind] = useState<GameKind>('understanding');
  const [parentPassed, setParentPassed] = useState(() => !childApp);
  const [gate, setGate] = useState(screen === 'parent' && !parentPassed);
  useEffect(initializeMenuMusic, []);
  useEffect(() => {
    setMenuMusicActive(!gate && (screen === 'home' || screen === 'chapter'));
  }, [screen, gate]);
  useEffect(() => setDashboardOpen(screen === 'parent' && !gate), [screen, gate]);
  useEffect(() => {
    const changed = () => {
      if (location.hash.startsWith('#/parent')) {
        setScreen('parent');
        if (!parentPassed) setGate(true);
      } else setScreen('home');
    };
    window.addEventListener('hashchange', changed);
    return () => window.removeEventListener('hashchange', changed);
  }, [parentPassed]);
  function go(next: Screen) {
    // Before the menu music, which would start on the way back to the home screen.
    setDashboardOpen(next === 'parent');
    setMenuMusicActive(next === 'home' || next === 'chapter');
    stopAudio();
    setScreen(next);
    window.scrollTo(0, 0);
  }
  function goHome() {
    go('home');
    setGate(false);
    history.replaceState(null, '', location.pathname + location.search);
  }
  function openChapter(index: number) {
    setChapterIndex(index);
    go('chapter');
  }
  function openParent() {
    setMenuMusicActive(false);
    if (parentPassed) {
      go('parent');
      history.replaceState(null, '', '#/parent');
    } else setGate(true);
  }
  if (gate)
    return (
      <>
        <Home theme={theme} onTheme={setTheme} onChapter={openChapter} onParent={openParent} />
        <ParentGate
          onPass={() => {
            setParentPassed(true);
            setGate(false);
            go('parent');
            history.replaceState(null, '', '#/parent');
          }}
          onClose={goHome}
        />
      </>
    );
  if (screen === 'parent') return <Dashboard onHome={goHome} />;
  const { Listening, Speaking, Story: ChapterStory } = chapterScreens[chapters[chapterIndex].id] ?? {};
  if (screen === 'story' && ChapterStory) return <ChapterStory onHome={() => go('chapter')} />;
  if (screen === 'chapter')
    return (
      <Chapter
        index={chapterIndex}
        onHome={goHome}
        onActivity={(kind, id) => {
          if (canStartActivity(getStore().events, chapterIndex, id, kind)) {
            setGameKind(kind);
            go(id);
          }
        }}
        onStory={() => go('story')}
        onRestartListening={() =>
          record({
            kind: 'engagement',
            contentId: activityKey(chapterIndex, 'find', 'understanding'),
            sessionId: crypto.randomUUID(),
            event: 'activity_reset',
          })
        }
      />
    );
  if (screen !== 'home' && screen !== 'story' && Listening) {
    const back = () => go('chapter');
    if (gameKind === 'speaking' && Speaking) return <Speaking onHome={back} />;
    // From the end of a level she can go straight on to the next one.
    const next = stageActivities[stageActivities.indexOf(screen) + 1];
    return (
      <Listening
        key={screen}
        activity={screen}
        onHome={back}
        onNext={next && (() => canStartActivity(getStore().events, chapterIndex, next, gameKind) && go(next))}
      />
    );
  }
  return <Home theme={theme} onTheme={setTheme} onChapter={openChapter} onParent={openParent} />;
}
