import catalog from '../../public/audio/catalog.json';

// Garden chapter 1's story. Milo wants to sleep; the mouse dances, jumps, spins and runs.
// A glass of milk, from the café chapters, sends them both to sleep. The narrator tells
// the evening; Milo and the mouse speak in the first person.
export type NightScene =
  'evening' | 'dance' | 'jump' | 'turn' | 'run' | 'thirsty' | 'drink' | 'mouse-asleep' | 'both-asleep';
export type NightSpeaker = 'La conteuse' | 'Milo' | 'La souris';
export type NightLine = { speaker: NightSpeaker; text: string; clip: string; audio?: string };
export type NightPage = { scene: NightScene; lines: NightLine[]; pause?: number };

const clips = catalog.clips as Record<string, { text?: string }>;
// A line is spoken once its clip is in the catalog; until then it is shown without sound.
function line(speaker: NightSpeaker, text: string, clip: string): NightLine {
  return { speaker, text, clip, audio: clip in clips ? clip : undefined };
}
const teller = (text: string, clip: string) => line('La conteuse', text, clip);
const milo = (text: string, clip: string) => line('Milo', text, clip);
const mouse = (text: string, clip: string) => line('La souris', text, clip);

export const nightStory: { id: string; title: string; pages: NightPage[] } = {
  id: 'garden-sleep-mouse',
  title: 'Dors, petite souris !',
  pages: [
    {
      scene: 'evening',
      lines: [
        teller('C’est le soir dans le jardin.', 'narrator-story-evening'),
        milo('Je dors.', 'garden-story-sleep'),
      ],
    },
    {
      scene: 'dance',
      lines: [mouse('Je danse !', 'mouse-move-dance'), milo('Chut ! Je dors !', 'garden-story-hush')],
    },
    // Leave time to see her land on Milo's tummy.
    { scene: 'jump', lines: [mouse('Je saute !', 'mouse-move-jump')], pause: 2000 },
    {
      scene: 'turn',
      lines: [mouse('Je tourne !', 'mouse-move-turn'), milo('Dors, petite souris !', 'garden-story-title')],
    },
    {
      scene: 'run',
      lines: [mouse('Non ! Je cours !', 'mouse-story-run'), milo('Je cours aussi !', 'garden-story-chase')],
    },
    {
      scene: 'thirsty',
      lines: [
        mouse('J’ai soif.', 'mouse-thirsty'),
        milo('Tu veux du lait ?', 's3-offer-milk'),
        mouse('Oui, s’il te plaît.', 'mouse-yes'),
      ],
    },
    { scene: 'drink', lines: [mouse('Je bois.', 'mouse-drinking')], pause: 1800 },
    {
      scene: 'mouse-asleep',
      lines: [
        teller('La souris dort.', 'narrator-mouse-sleep'),
        milo('Bonne nuit, petite souris.', 'garden-story-night'),
      ],
    },
    {
      scene: 'both-asleep',
      lines: [teller('Milo dort.', 'narrator-milo-sleep'), teller('Bonne nuit !', 'narrator-good-night')],
    },
  ],
};
