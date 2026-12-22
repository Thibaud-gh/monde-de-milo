import catalog from '../../public/audio/catalog.json';

// Garden chapter 4's story. Milo and the mouse have a picnic; while they dance with their
// backs to it, three ladybirds carry the cheese off, and only the child sees them. Milo
// suspects the mouse, looks in her mouth and under her arms (« Ouvre la bouche ! »,
// « Lève les bras ! », two of chapter 3's orders) and finds nothing. Then the apple walks
// off on small legs. They run after it to the big flower, where the ladybirds are having a
// picnic of their own, and Milo shares his bread with everyone. Words the games have not
// taught are listed in docs/story-vocabulary.md.
export type PicnicStoryScene =
  'picnic' | 'dance' | 'gone' | 'mouth' | 'arms' | 'apple' | 'chase' | 'flower' | 'share';
export type PicnicStorySpeaker = 'La conteuse' | 'Milo' | 'La souris';
export type PicnicStoryLine = {
  speaker: PicnicStorySpeaker;
  text: string;
  clip: string;
  audio?: string;
  // Silence after the line and before it, in milliseconds, while the picture moves: what
  // happens in them is in components/PicnicStory.tsx.
  gap?: number;
  lead?: number;
};
export type PicnicStoryPage = { scene: PicnicStoryScene; lines: PicnicStoryLine[]; pause?: number };

const clips = catalog.clips as Record<string, { text?: string; durationSeconds?: number }>;
// A line is spoken once its clip is in the catalog; until then it is shown without sound.
function line(speaker: PicnicStorySpeaker, text: string, clip: string): PicnicStoryLine {
  return { speaker, text, clip, audio: clip in clips ? clip : undefined };
}
const teller = (text: string, clip: string) => line('La conteuse', text, clip);
const milo = (text: string, clip: string) => line('Milo', text, clip);
const mouse = (text: string, clip: string) => line('La souris', text, clip);

// Where the voice starts in each clip (`at`), how long it speaks (`length`), and, for a
// clip of two sentences, where the second starts (`then`), in seconds. `foods` is where
// « pain », « fromage » and « pomme » are said: Milo puts each one down on its name. The
// picture moves on these times, and on nothing else.
export type PicnicStoryVoice = {
  at: number;
  length: number;
  then?: number;
  foods?: readonly [number, number, number];
};
export const picnicStoryVoice: Record<string, PicnicStoryVoice> = {
  // Measured on the recorded clips (silence at -37 dB).
  'narrator-picnic-opens': { at: 0.21, length: 2.21 },
  'picnic-story-have': { at: 0.28, length: 2.68, foods: [0.75, 1.24, 2.6] },
  'picnic-story-where': { at: 0.27, length: 1.68, then: 1.11 },
  'mouse-picnic-story-apple-walks': { at: 0.1, length: 1.75, then: 0.83 },
  'narrator-ladybird-has-cheese': { at: 0.06, length: 2.35, then: 0.41 },
  'picnic-story-share': { at: 0.13, length: 0.75 },
  'mouse-picnic-story-miam': { at: 0.08, length: 1.0 },
  'mouse-move-dance': { at: 0.09, length: 0.68 },
  'garden-say-dance': { at: 0.57, length: 0.63 },
  'touch-order-open-mouth': { at: 0.27, length: 0.83 },
  'mouse-touch-me-open-mouth': { at: 0.36, length: 0.95 },
  'touch-order-raise-arms': { at: 0.26, length: 0.7 },
  'mouse-touch-me-raise-arms': { at: 0.09, length: 0.9 },
  'narrator-milo-run': { at: 0.21, length: 0.93 },
  'narrator-mouse-run': { at: 0.18, length: 1.26 },
};

export const picnicStory: { id: string; title: string; pages: PicnicStoryPage[] } = {
  id: 'garden-picnic-cheese',
  title: 'Où est le fromage ?',
  pages: [
    {
      scene: 'picnic',
      lines: [
        teller('Dans le jardin, c’est le pique-nique !', 'narrator-picnic-opens'),
        milo('J’ai du pain, du fromage et une pomme !', 'picnic-story-have'),
      ],
      // The mouse claps.
      pause: 1500,
    },
    {
      scene: 'dance',
      // They walk away from the blanket before she speaks.
      lines: [
        { ...mouse('Je danse !', 'mouse-move-dance'), lead: 1300, gap: 250 },
        milo('Je danse !', 'garden-say-dance'),
      ],
      // The theft, while they go on dancing.
      pause: 7400,
    },
    {
      scene: 'gone',
      // They come back; after the line he looks around him and under the plate.
      lines: [{ ...milo('J’ai faim ! Où est le fromage ?', 'picnic-story-where'), lead: 1300 }],
      pause: 3200,
    },
    {
      scene: 'mouth',
      // He goes up to her; after her line he looks into her mouth.
      lines: [
        { ...milo('Ouvre la bouche !', 'touch-order-open-mouth'), lead: 1200, gap: 250 },
        mouse('J’ouvre la bouche !', 'mouse-touch-me-open-mouth'),
      ],
      pause: 2500,
    },
    {
      scene: 'arms',
      // He looks under her arms, she turns round; behind him the apple gets its legs.
      lines: [
        { ...milo('Lève les bras !', 'touch-order-raise-arms'), lead: 300, gap: 250 },
        mouse('Je lève les bras !', 'mouse-touch-me-raise-arms'),
      ],
      pause: 3700,
    },
    {
      scene: 'apple',
      lines: [{ ...mouse('Oh ! La pomme marche !', 'mouse-picnic-story-apple-walks'), lead: 800 }],
      pause: 1500,
    },
    {
      scene: 'chase',
      // He snatches up the bread first; the picture follows them to the big flower.
      lines: [
        { ...teller('Milo court.', 'narrator-milo-run'), lead: 700 },
        teller('La souris court.', 'narrator-mouse-run'),
      ],
      pause: 2300,
    },
    {
      scene: 'flower',
      lines: [
        {
          ...teller('Oh ! La coccinelle a le fromage !', 'narrator-ladybird-has-cheese'),
          lead: 300,
        },
      ],
      pause: 1700,
    },
    {
      scene: 'share',
      // He comes nearer and breaks the bread; after his line everyone is given some, and
      // the ladybirds give some cheese.
      lines: [
        { ...milo('Je partage.', 'picnic-story-share'), lead: 1300, gap: 4200 },
        mouse('Miam, miam !', 'mouse-picnic-story-miam'),
      ],
    },
  ],
};

// How long a mouth moves for a line.
export function picnicStoryTalk(clip: string) {
  return picnicStoryVoice[clip].length;
}
