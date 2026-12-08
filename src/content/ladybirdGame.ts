import type { Part } from './body';

// Garden chapter 2's speaking game, « Où est la coccinelle ? ». A ladybird lands on Milo
// where he cannot see it, he asks where it is, and she tells him: « Sur le pied ! ». He
// names the parts with « mon » and « ma », as in the chapter's other games; she says « le »
// and « la », since it is his body, not hers. The narrator gives the hints, never Milo.
// (Only types are imported here: narration.ts reads these lines, and body.ts leads back to it.)

export const whereClip = 'ladybird-where';
// « Oh ! Sur mon pied ! »: he has found it there.
export const foundClip = (part: Part) => `ladybird-${part}`;
// « Mon pied ? Non. »: she named another part.
export const notClip = (part: Part) => `ladybird-not-${part}`;
// The narrator's models of her answer: « Sur… », and the whole of it.
export const starterClip = 'narrator-on-starter';
export const answerClip = (part: Part) => `narrator-on-${part}`;

// Every line of the game, as it is to be recorded. The found lines and three of the « no »
// lines are the story's own recordings; the others are new.
export const ladybirdGameLines = {
  milo: {
    'ladybird-where': 'Où est la coccinelle ?',
    'ladybird-head': 'Sur ma tête !',
    'ladybird-hand': 'Sur ma main !',
    'ladybird-foot': 'Oh ! Sur mon pied !',
    'ladybird-nose': 'Sur mon nez !',
    'ladybird-belly': 'Ha ha ha ! Sur mon ventre !',
    'ladybird-not-head': 'Ma tête ? Non.',
    'ladybird-not-hand': 'Ma main ? Non.',
    'ladybird-not-foot': 'Mon pied ? Non.',
    'ladybird-not-nose': 'Mon nez ? Non.',
    'ladybird-not-belly': 'Mon ventre ? Non.',
  },
  narrator: {
    'narrator-on-starter': 'Sur…',
    'narrator-on-head': 'Sur la tête !',
    'narrator-on-hand': 'Sur la main !',
    'narrator-on-foot': 'Sur le pied !',
    'narrator-on-nose': 'Sur le nez !',
    'narrator-on-belly': 'Sur le ventre !',
  },
} as const;

// What she says, as the parent's buttons show it: « Sur la tête ! ».
export const answer = (part: Part) => ladybirdGameLines.narrator[`narrator-on-${part}`];

// How long Milo's lines last, and when inside each he names the part: the game's moves are
// placed on these times, measured on the clips. `seconds` is the clip's length, `word` when
// its speech (or, after « Oh ! » or the laugh, the part) starts.
type Timing = { seconds: number; word: number };
export const lineTimes: {
  where: Timing;
  found: Record<Part, Timing & { laugh?: number }>;
  not: Record<Part, Timing & { no: number }>;
} = {
  // « Où est la coccinelle ? », said from 0.27 to 1.35.
  where: { seconds: 1.44, word: 0.27 },
  found: {
    head: { seconds: 1.12, word: 0.27 },
    hand: { seconds: 1.28, word: 0.2 },
    // « Oh ! » at 0.27, then « Sur mon pied ! » from 0.77.
    foot: { seconds: 1.6, word: 0.77 },
    nose: { seconds: 0.96, word: 0.27 },
    // « Ha ha ha ! » from 0.30 to 0.80, « Sur mon ventre ! » from 1.20 to 1.84.
    belly: { seconds: 2.08, word: 1.2, laugh: 0.3 },
  },
  not: {
    // « Ma tête ? » from `word`, « Non. » at `no`: measured on « Mon pied ? Non. », and
    // taken to be the same in the others, which end at about the same time (1.35).
    head: { seconds: 1.6, word: 0.29, no: 1.05 },
    hand: { seconds: 1.6, word: 0.27, no: 1.05 },
    foot: { seconds: 1.44, word: 0.27, no: 1.05 },
    nose: { seconds: 1.6, word: 0.25, no: 1.05 },
    belly: { seconds: 1.6, word: 0.27, no: 1.05 },
  },
};

// Every clip the game plays.
export function ladybirdGameClips() {
  return [
    ...Object.keys(ladybirdGameLines.milo),
    ...Object.keys(ladybirdGameLines.narrator),
    'narrator-your-turn',
  ];
}
