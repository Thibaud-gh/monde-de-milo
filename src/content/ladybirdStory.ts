import catalog from '../../public/audio/catalog.json';

// Garden chapter 2's story. Milo naps in the garden and a ladybird lands on him: on his
// foot, his belly, his hand, his nose. Each time he reaches for it, it moves on. A sneeze
// sends it onto his head, where he cannot see it, and he looks for it everywhere else.
// The mouse arrives; he asks her to show him (« Montre-moi… », from the café), she does,
// takes it and puts it on a flower. Milo names each part of his body as the ladybird
// lands on it. Words the games have not taught are listed in docs/story-vocabulary.md.
export type LadybirdScene = 'nap' | 'foot' | 'belly' | 'hand' | 'nose' | 'search' | 'mouse' | 'flower';
export type LadybirdSpeaker = 'La conteuse' | 'Milo' | 'La souris';
export type LadybirdLine = {
  speaker: LadybirdSpeaker;
  text: string;
  clip: string;
  audio?: string;
  // Silence after the line and before it, in milliseconds, while the picture moves: what
  // happens in them is in components/LadybirdStory.tsx, which reads `lead`.
  gap?: number;
  lead?: number;
};
export type LadybirdPage = { scene: LadybirdScene; lines: LadybirdLine[]; pause?: number };

const clips = catalog.clips as Record<string, { text?: string }>;
// A line is spoken once its clip is in the catalog; until then it is shown without sound.
function line(speaker: LadybirdSpeaker, text: string, clip: string): LadybirdLine {
  return { speaker, text, clip, audio: clip in clips ? clip : undefined };
}
const teller = (text: string, clip: string) => line('La conteuse', text, clip);
const milo = (text: string, clip: string) => line('Milo', text, clip);
const mouse = (text: string, clip: string) => line('La souris', text, clip);

export const ladybirdStory: { id: string; title: string; pages: LadybirdPage[] } = {
  id: 'garden-ladybird',
  title: 'Sur mon nez !',
  pages: [
    {
      scene: 'nap',
      lines: [
        teller('Dans le jardin, Milo dort.', 'narrator-ladybird-nap'),
        milo('Je dors.', 'garden-story-sleep'),
      ],
    },
    {
      scene: 'foot',
      // The ladybird flies in during the narrator's line; it lands, and Milo wakes.
      lines: [
        { ...teller('Une coccinelle arrive.', 'narrator-ladybird-arrives'), gap: 1400 },
        milo('Oh ! Sur mon pied !', 'ladybird-foot'),
      ],
    },
    // He reaches for it and it flies on, before he says where it is now.
    {
      scene: 'belly',
      lines: [{ ...milo('Ha ha ha ! Sur mon ventre !', 'ladybird-belly'), lead: 1500 }],
      pause: 1000,
    },
    { scene: 'hand', lines: [{ ...milo('Sur ma main !', 'ladybird-hand'), lead: 1600 }], pause: 1100 },
    {
      scene: 'nose',
      lines: [
        // After the line the sneeze builds up; after the sneeze he sways.
        { ...milo('Sur mon nez !', 'ladybird-nose'), lead: 1300, gap: 1000 },
        { ...milo('Atchoum !', 'ladybird-sneeze'), gap: 1050 },
        teller('Oh ! Milo tombe.', 'narrator-milo-falls'),
      ],
      pause: 1300,
    },
    {
      scene: 'search',
      lines: [
        // He gets up first and looks around.
        { ...milo('Où est la coccinelle ?', 'ladybird-where'), lead: 1500, gap: 500 },
        { ...milo('Mon pied ? Non.', 'ladybird-not-foot'), gap: 500 },
        { ...milo('Mon ventre ? Non.', 'ladybird-not-belly'), gap: 500 },
        milo('Ma main ? Non.', 'ladybird-not-hand'),
      ],
    },
    {
      scene: 'mouse',
      lines: [
        { ...teller('La souris arrive.', 'narrator-mouse-arrives'), gap: 1200 },
        milo('Montre-moi la coccinelle !', 'ladybird-show'),
        mouse('Ici ! Sur ta tête !', 'mouse-ladybird-here'),
      ],
    },
    {
      scene: 'flower',
      // She takes it during the narrator's line and puts it down before Milo thanks her.
      lines: [
        { ...teller('La souris a la coccinelle !', 'narrator-mouse-has-ladybird'), gap: 1900 },
        milo('Merci !', 'merci'),
      ],
    },
  ],
};
