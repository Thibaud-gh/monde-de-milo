import { cafeFoods } from './cafe';
import type { Mover } from './garden';
import { answer } from './ladybirdGame';
import { picnicClips, picnicParts, the, type PicnicDrink, type PicnicFood, type PicnicPart } from './picnic';
import { requestFood } from './session2';
import { isDrink, type Need } from './session3';
import type { Food } from './week1';

// Garden chapter 4's speaking game, « Le pique-nique ». Nothing new is taught: it mixes the
// café's foods and sentences with the garden's body and its third person. Milo and the mouse
// say what they need, she offers them something (« Tu veux du pain ? »), says where it ended
// up (« Sur la tête ! ») and what they do with it (« Milo mange. »). The narrator asks about
// the scene and models every line she is to say; Milo and the mouse only speak as themselves.

export const partList = Object.keys(picnicParts) as PicnicPart[];
// A glass does not stand on a nose, nor on a foot.
export const drinkParts: PicnicPart[] = ['head', 'hand'];

// The lines written for this game, as they are to be recorded; all the others come from the
// café, the ladybird's game and this chapter's listening game. The narrator's are in
// scripts/narrator-corpus.json, the mouse's in scripts/picnic-mouse-corpus.json.
export const picnicGameLines = {
  narrator: {
    'narrator-where-apple': 'Où est la pomme ?',
    'narrator-where-banana': 'Où est la banane ?',
    'narrator-where-bread': 'Où est le pain ?',
    'narrator-where-cheese': 'Où est le fromage ?',
    'narrator-where-milk': 'Où est le lait ?',
    'narrator-where-water': 'Où est l’eau ?',
    'narrator-what-mouse': 'Que fait la souris ?',
    'narrator-milo-eat': 'Milo mange.',
    'narrator-milo-drink': 'Milo boit.',
    'narrator-mouse-eat': 'La souris mange.',
    'narrator-mouse-drink': 'La souris boit.',
    'narrator-mouse-starter': 'La souris…',
  },
  mouse: {
    'mouse-picnic-not-head': 'Ma tête ? Non.',
    'mouse-picnic-not-hand': 'Ma main ? Non.',
    'mouse-picnic-not-foot': 'Mon pied ? Non.',
    'mouse-picnic-not-nose': 'Mon nez ? Non.',
  },
} as const;

const verbOf = (food: Food) => (isDrink(food) ? 'drink' : 'eat');
const cafe = (who: Mover) => (who === 'milo' ? 's3' : 'mouse');
export const gameClips = {
  // What the guest says.
  need: (who: Mover, need: Need) => `${cafe(who)}-${need}`,
  yes: (who: Mover) => `${cafe(who)}-yes`,
  no: (who: Mover) => `${cafe(who)}-no`,
  found: picnicClips.yes,
  not: picnicClips.not,
  me: (who: Mover, food: Food) => picnicClips.me(who, verbOf(food), food as PicnicFood | PicnicDrink),
  // What the narrator asks.
  where: (food: Food) => `narrator-where-${food}`,
  what: (who: Mover) => (who === 'milo' ? 'narrator-what' : 'narrator-what-mouse'),
  // Her models of the child's lines: the start of each, and the whole of it.
  offerStarter: 'narrator-offer-starter',
  offer: (food: Food) => `narrator-offer-${food}`,
  onStarter: 'narrator-on-starter',
  on: (part: PicnicPart) => `narrator-on-${part}`,
  tellStarter: (who: Mover) => `narrator-${who}-starter`,
  tell: (who: Mover, food: Food) => `narrator-${who}-${verbOf(food)}`,
  yourTurn: 'narrator-your-turn',
};

// What she says, as the parent's buttons show it.
export const offerLine = (food: Food) => `Tu veux ${requestFood[food]} ?`;
export const onPartLine = (part: PicnicPart) => answer(part);
export const tellStart = (who: Mover) => (who === 'milo' ? 'Milo…' : 'La souris…');
export const tellLine = (who: Mover, food: Food) =>
  `${who === 'milo' ? 'Milo' : 'La souris'} ${isDrink(food) ? 'boit' : 'mange'}.`;
export const whereLine = (food: Food) => `Où est ${the(food as PicnicFood | PicnicDrink)} ?`;
export const whatLine = (who: Mover) => (who === 'milo' ? 'Que fait Milo ?' : 'Que fait la souris ?');

const movers: Mover[] = ['milo', 'mouse'];
const needs: Need[] = ['hungry', 'thirsty'];
// Every clip the game plays.
export function picnicGameClips() {
  return [
    ...movers.flatMap(who => [
      ...needs.map(need => gameClips.need(who, need)),
      gameClips.yes(who),
      gameClips.no(who),
      ...partList.flatMap(part => [gameClips.found(who, part), gameClips.not(who, part)]),
      ...cafeFoods.map(food => gameClips.me(who, food)),
      gameClips.what(who),
      gameClips.tellStarter(who),
      gameClips.tell(who, 'bread'),
      gameClips.tell(who, 'milk'),
    ]),
    ...cafeFoods.flatMap(food => [gameClips.where(food), gameClips.offer(food)]),
    gameClips.offerStarter,
    gameClips.onStarter,
    ...partList.map(gameClips.on),
    gameClips.yourTurn,
  ];
}

// How long « Ma tête ? Non. » lasts, when the part is named (`word`) and when « Non. » comes
// (`no`): the guest feels the part, then shakes their head. Measured on the clips
// (Milo's: see `lineTimes` in ladybirdGame.ts).
export const notTimes: Record<Mover, { seconds: number; word: number; no: number }> = {
  milo: { seconds: 1.6, word: 0.27, no: 1.05 },
  mouse: { seconds: 1.46, word: 0.34, no: 1.11 },
};
// How long a line without its clip yet stays: about what it takes to say it.
export const silentSeconds = (text: string) => 0.4 + text.length * 0.06;
