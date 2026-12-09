import catalog from '../../public/audio/catalog.json';

// Garden chapter 3's story. The mouse has the hiccups. Milo gives her orders to chase them
// away (« Lève les bras ! », « Touche ton nez ! », « Baisse la tête ! »); she does each
// one, saying what she does (« Je lève les bras ! »), and hiccups again. Then it is her
// turn: she gives Milo the orders (« Touche ton pied ! » and, once he is bent over,
// « Lève les bras ! »), he wobbles and falls, she laughs, and the laugh has chased the
// hiccups away. Words the games have not taught are listed in docs/story-vocabulary.md.
export type HiccupScene = 'arrive' | 'arms' | 'nose' | 'head' | 'foot' | 'fall' | 'laugh' | 'thanks';
export type HiccupSpeaker = 'La conteuse' | 'Milo' | 'La souris';
export type HiccupLine = {
  speaker: HiccupSpeaker;
  text: string;
  clip: string;
  audio?: string;
  // Silence after the line and before it, in milliseconds, while the picture moves: what
  // happens in them is in components/HiccupStory.tsx.
  gap?: number;
  lead?: number;
};
export type HiccupPage = { scene: HiccupScene; lines: HiccupLine[]; pause?: number };

const clips = catalog.clips as Record<string, { text?: string; durationSeconds?: number }>;
// A line is spoken once its clip is in the catalog; until then it is shown without sound.
function line(speaker: HiccupSpeaker, text: string, clip: string): HiccupLine {
  return { speaker, text, clip, audio: clip in clips ? clip : undefined };
}
const teller = (text: string, clip: string) => line('La conteuse', text, clip);
const milo = (text: string, clip: string) => line('Milo', text, clip);
const mouse = (text: string, clip: string) => line('La souris', text, clip);
const hic = () => mouse('Hic !', 'mouse-hiccup-hic');

// Where the voice starts in each clip (`at`), how long it speaks (`length`), and, for a
// clip of two sentences, where the second starts (`then`), in seconds. The picture moves
// on these times: the hiccup's jolt on the « Hic ! », a gesture on its verb.
// ESTIMATES until the clips are recorded: measure them on the clips and correct them here
// (the mouths follow a recorded clip's own length, from the catalog).
export const hiccupVoice: Record<string, { at: number; length: number; then?: number }> = {
  'narrator-hiccup-arrives': { at: 0.25, length: 2.3 },
  'mouse-hiccup-hic': { at: 0.2, length: 0.35 },
  'narrator-hiccup-has': { at: 0.25, length: 2.1, then: 0.95 },
  'touch-order-raise-arms': { at: 0.25, length: 1.0 },
  'mouse-touch-me-raise-arms': { at: 0.25, length: 1.2 },
  'touch-order-touch-nose': { at: 0.25, length: 1.0 },
  'mouse-touch-me-touch-nose': { at: 0.25, length: 1.3 },
  'touch-order-lower-head': { at: 0.25, length: 1.0 },
  'mouse-touch-me-lower-head': { at: 0.25, length: 1.3 },
  'mouse-hiccup-your-turn': { at: 0.25, length: 2.4, then: 1.45 },
  'touch-me-touch-foot': { at: 0.25, length: 1.3 },
  'mouse-touch-order-raise-arms': { at: 0.25, length: 1.0 },
  'touch-me-raise-arms': { at: 0.25, length: 1.2 },
  // Recorded (« Sur mon nez ! »): « Oh ! » at 0.22, « Milo tombe. » from 1.65.
  'narrator-milo-falls': { at: 0.22, length: 2.2, then: 1.65 },
  'mouse-hiccup-laugh': { at: 0.2, length: 1.4 },
  'hiccup-listen': { at: 0.25, length: 0.6 },
  'mouse-hiccup-gone': { at: 0.25, length: 1.6 },
  'mouse-hiccup-thanks': { at: 0.25, length: 1.1 },
};
// How long a mouth moves for a line: the recorded clip's length once there is one.
export function talkTime(clip: string) {
  const voice = hiccupVoice[clip];
  const recorded = clips[clip]?.durationSeconds;
  return recorded ? Math.max(0.3, recorded - voice.at - 0.2) : voice.length;
}

export const hiccupStory: { id: string; title: string; pages: HiccupPage[] } = {
  id: 'garden-hiccup',
  title: 'Hic !',
  pages: [
    {
      scene: 'arrive',
      // She walks in during the narrator's line; the first hiccup startles Milo.
      lines: [
        teller('Dans le jardin, la souris arrive.', 'narrator-hiccup-arrives'),
        { ...hic(), gap: 600 },
        teller('Oh ! La souris a le hoquet.', 'narrator-hiccup-has'),
      ],
      pause: 1100,
    },
    // Each try: Milo's order, the mouse doing it as she says it, a beat in which it seems
    // to have worked, and the hiccup again.
    {
      scene: 'arms',
      lines: [
        milo('Lève les bras !', 'touch-order-raise-arms'),
        { ...mouse('Je lève les bras !', 'mouse-touch-me-raise-arms'), gap: 200 },
        { ...hic(), lead: 900, gap: 900 },
      ],
    },
    {
      scene: 'nose',
      lines: [
        milo('Touche ton nez !', 'touch-order-touch-nose'),
        { ...mouse('Je touche mon nez !', 'mouse-touch-me-touch-nose'), gap: 200 },
        { ...hic(), lead: 900, gap: 900 },
      ],
    },
    {
      scene: 'head',
      // The third hiccup makes her sad.
      lines: [
        milo('Baisse la tête !', 'touch-order-lower-head'),
        { ...mouse('Je baisse la tête !', 'mouse-touch-me-lower-head'), gap: 200 },
        { ...hic(), lead: 900, gap: 1500 },
      ],
      pause: 1200,
    },
    {
      scene: 'foot',
      // She has an idea before she speaks; Milo bends down for his foot.
      lines: [
        { ...mouse('À toi, Milo ! Touche ton pied !', 'mouse-hiccup-your-turn'), lead: 900, gap: 300 },
        { ...milo('Je touche mon pied !', 'touch-me-touch-foot'), gap: 600 },
      ],
    },
    {
      scene: 'fall',
      // Bent over on one foot, he raises his arms, wobbles, and falls.
      lines: [
        mouse('Lève les bras !', 'mouse-touch-order-raise-arms'),
        { ...milo('Je lève les bras !', 'touch-me-raise-arms'), gap: 700 },
        teller('Oh ! Milo tombe.', 'narrator-milo-falls'),
      ],
      pause: 1000,
    },
    {
      scene: 'laugh',
      // She laughs and stops; he gets up and listens for the next hiccup, which does not
      // come.
      lines: [
        { ...mouse('Ha ha ha !', 'mouse-hiccup-laugh'), gap: 700 },
        { ...milo('Hic ?', 'hiccup-listen'), lead: 1500, gap: 1600 },
        mouse('Je n’ai plus le hoquet !', 'mouse-hiccup-gone'),
      ],
    },
    { scene: 'thanks', lines: [mouse('Merci, Milo !', 'mouse-hiccup-thanks')] },
  ],
};
