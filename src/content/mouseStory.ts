import catalog from '../../public/audio/catalog.json';

// Chapter 3's story. Milo will not share his cheese; the mouse gets it with the
// chapter's own phrases. The jokes are in the pictures, so a few lines may use words
// the lessons have not taught.
export type CheeseScene =
  'plate' | 'arrival' | 'mine' | 'bread' | 'pile' | 'hidden' | 'milk' | 'slide' | 'gone' | 'share' | 'feast';
export type Speaker = 'Milo' | 'La souris';
export type CheeseLine = { speaker: Speaker; text: string; clip: string; audio?: string };
export type CheesePage = { scene: CheeseScene; lines: CheeseLine[]; pause?: number };

const clips: Record<string, unknown> = catalog.clips;
// A line is spoken once its clip is in the catalog. A new line added before it is
// recorded is shown without sound until then.
function line(speaker: Speaker, text: string, clip: string): CheeseLine {
  return { speaker, text, clip, audio: clip in clips ? clip : undefined };
}
const milo = (text: string, clip: string) => line('Milo', text, clip);
// The mouse has a designed voice of her own, pinned in the catalog as `mouseVoice`.
const mouse = (text: string, clip: string) => line('La souris', text, clip);

export const cheeseStory: { id: string; title: string; pages: CheesePage[] } = {
  id: 'milo-mouse-cheese',
  title: 'Pas mon fromage !',
  pages: [
    {
      scene: 'plate',
      lines: [milo('J’ai faim.', 's3-hungry'), milo('J’ai du fromage.', 'cafe-have-cheese')],
    },
    {
      scene: 'arrival',
      lines: [mouse('J’ai faim.', 'mouse-hungry'), mouse('Je voudrais du fromage.', 'mouse-request-cheese')],
    },
    { scene: 'mine', lines: [milo('Ah non ! C’est mon fromage !', 's3-story-mine')] },
    {
      scene: 'bread',
      lines: [milo('Tu veux du pain ?', 's3-offer-bread'), mouse('Non, merci.', 'mouse-no')],
    },
    {
      scene: 'pile',
      lines: [
        milo('Tu veux une pomme ?', 's3-offer-apple'),
        mouse('Non, merci.', 'mouse-no'),
        milo('Tu veux une banane ?', 's3-offer-banana'),
        mouse('Non, merci.', 'mouse-no'),
      ],
    },
    // Leave time to spot the cheese on Milo's head.
    { scene: 'hidden', lines: [milo('Du fromage ? Quel fromage ?', 's3-story-which')], pause: 2200 },
    {
      scene: 'milk',
      lines: [mouse('Tu veux du lait ?', 'mouse-offer-milk'), milo('Oui, s’il te plaît.', 's3-yes')],
    },
    // The cheese slides off Milo's head while he drinks.
    { scene: 'slide', lines: [milo('Je bois.', 's3-drinking')], pause: 3400 },
    { scene: 'gone', lines: [mouse('Merci !', 'mouse-merci'), milo('Oh ! Mon fromage !', 's3-story-gone')] },
    {
      scene: 'share',
      lines: [
        mouse('Je partage.', 'mouse-share'),
        mouse('Tu veux du fromage ?', 'mouse-offer-cheese'),
        milo('Oui, s’il te plaît.', 's3-yes'),
      ],
    },
    {
      scene: 'feast',
      lines: [mouse('Je mange.', 'mouse-eating'), milo('Quel bon goûter ! À bientôt !', 's2-story-6')],
    },
  ],
};

// Lines still to be recorded in Milo's voice, as a corpus for scripts/generate-milo-audio.py.
export function unrecordedLines() {
  const lines = cheeseStory.pages.flatMap(page => page.lines).filter(spoken => !spoken.audio);
  return Object.fromEntries(lines.map(spoken => [spoken.clip, spoken.text]));
}
