import catalog from '../../public/audio/catalog.json';
import phrases from '../../public/audio/phrases.json';
import bodyLines from '../../scripts/body-corpus.json';
import bodyMouseLines from '../../scripts/body-mouse-corpus.json';
import gardenLines from '../../scripts/garden-corpus.json';
import gardenMouseLines from '../../scripts/garden-mouse-corpus.json';
import ladybirdLines from '../../scripts/ladybird-corpus.json';
import narratorLines from '../../scripts/narrator-corpus.json';
import { learner } from './learner';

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
  ...ladybirdLines.narrator,
  ...ladybirdLines.milo,
  ...ladybirdLines.mouse,
};
const genericAlternatives: Record<string, string> = {
  bonjour: 'bonjour-generic',
  'story-1': 'story-1-generic',
  'story-5': 'story-5-generic',
  'story-6': 'story-6-generic',
};

export function hasNamedRecordings(name: string) {
  return (
    name
      .trim()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLocaleLowerCase('fr') === 'prenom'
  );
}

// Select exactly one prepared, complete utterance. Never splice a name clip
// onto another recording. Unknown names always get the unnamed version.
export function narrationFor(id: string, name: string = learner.firstName) {
  // Personal greetings are warm; repeating the name on every turn is tiring.
  const personal = ['bonjour', 'fini', 'story-1', 'story-6'].includes(id);
  const audio = personal && hasNamedRecordings(name) ? `named-${id}` : (genericAlternatives[id] ?? id);
  const text = transcripts[audio] ?? others[audio]?.text ?? written[audio];
  if (!text) throw new Error(`Missing narration: ${audio}`);
  return { audio, text };
}
