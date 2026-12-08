import { snackStory } from '../content/session2';
import { SnackPicture, snackLeads, snackScenes } from './SnackStory';
import { StoryPlayer } from './StoryPlayer';

// Leave time to spot the cheese before Milo does. Some lines wait a moment before the
// voice, while the picture shows what the line is about to name.
const pages = snackStory.map((page, index) => ({
  lines: [{ text: page.text, audio: page.audio, lead: snackLeads[snackScenes[index]] || undefined }],
  pause: page.hat && page.thought ? 2200 : 900,
}));

export function SessionTwoStory({ onHome }: { onHome: () => void }) {
  return (
    <StoryPlayer
      title="Le goûter de Milo"
      contentId="milo-snack"
      pages={pages}
      onHome={onHome}
      scene={(page, _line, run) => <SnackPicture scene={snackScenes[page]} run={run} />}
    />
  );
}
