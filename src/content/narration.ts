import catalog from '../../public/audio/catalog.json';
import phrases from '../../public/audio/phrases.json';
import bodyLines from '../../scripts/body-corpus.json';
import bodyMouseLines from '../../scripts/body-mouse-corpus.json';
import gardenLines from '../../scripts/garden-corpus.json';
import gardenMouseLines from '../../scripts/garden-mouse-corpus.json';
import hiccupLines from '../../scripts/hiccup-corpus.json';
import ladybirdLines from '../../scripts/ladybird-corpus.json';
import narratorLines from '../../scripts/narrator-corpus.json';
import picnicLines from '../../scripts/picnic-corpus.json';
import picnicMouseLines from '../../scripts/picnic-mouse-corpus.json';
import picnicStoryLines from '../../scripts/picnic-story-corpus.json';
import touchLines from '../../scripts/touch-corpus.json';
import touchMouseLines from '../../scripts/touch-mouse-corpus.json';
import { learner, personal } from './learner';
import type { PersonalPack } from './learner';

const transcripts: Record<string, string> = phrases;
// The narrator's and the mouse's lines are catalogued with their own voices.
const others = catalog.clips as Record<string, { text?: string }>;
// Lines written but not recorded yet keep their text: they are shown without sound
// until their clips are installed, as story lines are.
const written: Record<string, string> = {
  ...gardenLines,
  ...gardenMouseLines,
  ...narratorLines,
  ...bodyLines,
  ...bodyMouseLines,
  ...touchLines,
  ...touchMouseLines,
  ...picnicLines,
  ...picnicMouseLines,
  ...ladybirdLines.narrator,
  ...ladybirdLines.milo,
  ...ladybirdLines.mouse,
  ...hiccupLines.narrator,
  ...hiccupLines.milo,
  ...hiccupLines.mouse,
  ...picnicStoryLines.narrator,
  ...picnicStoryLines.milo,
  ...picnicStoryLines.mouse,
};
// Lines a module writes itself (garden chapter 3's, built from its words), shown until
// they are in a corpus: a corpus's text wins.
export function addWritten(lines: Record<string, string>) {
  for (const [id, text] of Object.entries(lines)) if (!(id in written)) written[id] = text;
}
const genericAlternatives: Record<string, string> = {
  bonjour: 'bonjour-generic',
  'story-1': 'story-1-generic',
  'story-5': 'story-5-generic',
  'story-6': 'story-6-generic',
};

// A first name without its accents or capitals: the name typed for a parent account may
// differ in those from the one the clips were recorded for.
function plain(name: string) {
  return name
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('fr');
}
// Whether this build holds clips that say this child's name (see learner.ts).
export function hasNamedRecordings(name: string, pack: PersonalPack | null = personal) {
  return !!pack && plain(name) !== '' && plain(name) === plain(pack.firstName);
}

// Select exactly one prepared, complete utterance. Never splice a name clip
// onto another recording. Unknown names always get the unnamed version.
export function narrationFor(
  id: string,
  name: string = learner.firstName,
  pack: PersonalPack | null = personal,
) {
  // Personal greetings are warm; repeating the name on every turn is tiring.
  const greeting = ['bonjour', 'fini', 'story-1', 'story-6'].includes(id);
  const named = greeting && hasNamedRecordings(name, pack) ? pack?.clips[`named-${id}`] : undefined;
  if (named) return { audio: `named-${id}`, text: named.text };
  const audio = genericAlternatives[id] ?? id;
  const text = transcripts[audio] ?? others[audio]?.text ?? written[audio];
  if (!text) throw new Error(`Missing narration: ${audio}`);
  return { audio, text };
}
