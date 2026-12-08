import catalog from '../../public/audio/catalog.json';

// Garden chapter 1's story. The mouse wants the apple at the top of the tree. She jumps,
// then runs, leaps and falls: it is too high. Milo walks up and jumps: too high for him
// as well. So she climbs onto Milo, and together they get it. She thanks him and shares
// the apple as she shared the cheese in « Pas mon fromage ! », they eat it, and only then,
// the apple got and eaten together, they cheer and dance. The narrator tells what happens; Milo and the mouse say what they do in the first person.
// Words the games have not taught are listed in docs/story-vocabulary.md.
export type AppleScene =
  'tree' | 'mouse-jump' | 'dash' | 'milo' | 'milo-jump' | 'climb' | 'share' | 'eat' | 'party';
export type AppleSpeaker = 'La conteuse' | 'Milo' | 'La souris';
export type AppleLine = { speaker: AppleSpeaker; text: string; clip: string; audio?: string; gap?: number };
export type ApplePage = { scene: AppleScene; lines: AppleLine[]; pause?: number };

const clips = catalog.clips as Record<string, { text?: string }>;
// A line is spoken once its clip is in the catalog; until then it is shown without sound.
function line(speaker: AppleSpeaker, text: string, clip: string): AppleLine {
  return { speaker, text, clip, audio: clip in clips ? clip : undefined };
}
const teller = (text: string, clip: string) => line('La conteuse', text, clip);
const milo = (text: string, clip: string) => line('Milo', text, clip);
const mouse = (text: string, clip: string) => line('La souris', text, clip);

const tooHigh = () => teller('La pomme est trop haute.', 'narrator-apple-high');

export const appleStory: { id: string; title: string; pages: ApplePage[] } = {
  id: 'garden-apple-too-high',
  title: 'La pomme est trop haute !',
  pages: [
    {
      scene: 'tree',
      lines: [
        teller('Dans le jardin, il y a une pomme.', 'narrator-apple-garden'),
        mouse('J’ai faim.', 'mouse-hungry'),
        mouse('Je voudrais la pomme.', 'mouse-want-apple'),
      ],
    },
    { scene: 'mouse-jump', lines: [mouse('Je saute !', 'mouse-move-jump'), tooHigh()] },
    // One picture for the run, the leap and the fall. She runs in while she says « Je
    // cours ! » and for a moment after it (`gap`); the narrator's « Oh ! » starts the leap.
    {
      scene: 'dash',
      lines: [
        { ...mouse('Je cours !', 'mouse-move-run'), gap: 1400 },
        teller('Oh ! La souris tombe.', 'narrator-mouse-falls'),
        mouse('Je tombe !', 'mouse-move-fall'),
      ],
      pause: 1500,
    },
    {
      scene: 'milo',
      lines: [
        // He walks in across the garden during these two lines, and stops for the third.
        teller('Milo arrive.', 'narrator-milo-arrives'),
        { ...milo('Je marche !', 'garden-say-walk'), gap: 600 },
        milo('Tu veux la pomme ?', 'garden-story-want-apple'),
        mouse('Oui, s’il te plaît.', 'mouse-yes'),
      ],
    },
    { scene: 'milo-jump', lines: [milo('Je saute !', 'garden-say-jump'), tooHigh()] },
    {
      scene: 'climb',
      lines: [
        mouse('Je monte sur Milo !', 'mouse-climb'),
        teller('La souris a la pomme !', 'narrator-mouse-has-apple'),
      ],
      pause: 1500,
    },
    {
      scene: 'share',
      lines: [
        mouse('Merci, Milo !', 'mouse-thanks-milo'),
        mouse('Je partage.', 'mouse-share'),
        teller('La souris partage la pomme.', 'narrator-mouse-shares'),
      ],
    },
    {
      scene: 'eat',
      lines: [milo('Merci !', 'merci'), mouse('Je mange la pomme. Miam, miam !', 'mouse-eat-apple')],
    },
    // The apple is eaten: now they cheer, and dance.
    {
      scene: 'party',
      lines: [
        mouse('Youpi !', 'mouse-youpi'),
        milo('Je danse !', 'garden-say-dance'),
        mouse('Je tourne !', 'mouse-move-turn'),
      ],
    },
  ],
};
