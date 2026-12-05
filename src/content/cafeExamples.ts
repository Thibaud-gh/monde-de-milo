import type { ServiceScene } from './session3';
import { foods, type ActivityId, type Food } from './week1';

// The café's listening games open each level with its new things, one card each, the
// way the garden's games do. A card says a line the level itself uses, or names a new
// food, and its picture shows what that line asks for:
// - a food alone on the counter, named (« Une pomme. »);
// - « Montre-moi… »: a finger taps the food on the counter, which lifts up, as when she
//   touches it in the game;
// - « Donne-moi… »: the finger slides the food from the counter into Milo's paw, as when
//   she drags it to him;
// - « J’ai… »: the cloth that hides what Milo holds in the game lifts off his paw;
// - « Je voudrais… »: the food appears in a thought bubble, then slides into his paw,
//   since she gives him what he would like;
// - Chapter 3's scenes: the picture the level shows (« J’ai faim. », « Je mange. »); when
//   he is hungry or thirsty, something to eat or drink slides to him, as she will do.
// All of these lines are already recorded in Milo's voice.
export type CafeExample =
  | { kind: 'food'; food: Food }
  | { kind: 'show'; food: Food }
  | { kind: 'give'; food: Food }
  | { kind: 'have'; food: Food }
  | { kind: 'want'; food: Food }
  | { kind: 'have-want'; held: Food; food: Food }
  | { kind: 'have-give'; held: Food; food: Food }
  | { kind: 'scene'; scene: ServiceScene; food: Food };

export type CafeChapterId = 'bonjour-milo' | 'jai-faim' | 'je-voudrais';
type Examples = {
  // Before each level: only what it brings that is new. Level 3 brings nothing new.
  intro: Record<ActivityId, CafeExample[]>;
  // Level 3's « Exemples » button: everything the chapter has taught, once.
  review: CafeExample[];
};

export const cafeExamples: Record<CafeChapterId, Examples> = {
  // « Trouve ! » teaches the four foods and « Montre-moi », « Donne à Milo ! »
  // « Donne-moi », and « La mission » mixes both.
  'bonjour-milo': {
    intro: {
      find: [
        { kind: 'food', food: 'apple' },
        { kind: 'food', food: 'banana' },
        { kind: 'food', food: 'bread' },
        { kind: 'food', food: 'water' },
        { kind: 'show', food: 'apple' },
      ],
      give: [{ kind: 'give', food: 'banana' }],
      mission: [],
    },
    review: [
      { kind: 'show', food: 'apple' },
      { kind: 'give', food: 'banana' },
      { kind: 'show', food: 'bread' },
      { kind: 'give', food: 'water' },
    ],
  },
  // Level 1 says what Milo has and what he would like, together; level 2 brings milk and
  // cheese; level 3 adds « Donne-moi » to « J’ai ».
  'jai-faim': {
    intro: {
      find: [
        { kind: 'have', food: 'apple' },
        { kind: 'want', food: 'banana' },
        // The level says both at once: this is how it will sound.
        { kind: 'have-want', held: 'apple', food: 'banana' },
      ],
      give: [
        { kind: 'food', food: 'milk' },
        { kind: 'food', food: 'cheese' },
      ],
      mission: [],
    },
    review: [
      { kind: 'have-want', held: 'bread', food: 'water' },
      { kind: 'food', food: 'milk' },
      { kind: 'food', food: 'cheese' },
      { kind: 'have-give', held: 'milk', food: 'cheese' },
    ],
  },
  // « Faim ou soif ? », then « Que fait Milo ? », then both with a request.
  'je-voudrais': {
    intro: {
      find: [
        { kind: 'scene', scene: 'hungry', food: 'bread' },
        { kind: 'scene', scene: 'thirsty', food: 'water' },
      ],
      give: [
        { kind: 'scene', scene: 'eating', food: 'apple' },
        { kind: 'scene', scene: 'drinking', food: 'milk' },
      ],
      mission: [],
    },
    review: [
      { kind: 'scene', scene: 'hungry', food: 'bread' },
      { kind: 'scene', scene: 'thirsty', food: 'water' },
      { kind: 'scene', scene: 'eating', food: 'apple' },
      { kind: 'scene', scene: 'drinking', food: 'milk' },
    ],
  },
};

// The clip each card plays.
export function exampleClip(example: CafeExample) {
  switch (example.kind) {
    case 'food':
      return `cafe-menu-${example.food}`;
    case 'show':
    case 'give':
      return `${example.kind}-${example.food}`;
    case 'have':
      return `cafe-have-${example.food}`;
    case 'want':
      return `s2-request-${example.food}`;
    case 'have-want':
      return `cafe-${example.held}-${example.food}-have-first`;
    case 'have-give':
      return `cafe-${example.held}-${example.food}-give-have-first`;
    case 'scene':
      return `s3-${example.scene}`;
  }
}

export function exampleKey(example: CafeExample) {
  return [
    example.kind,
    'scene' in example ? example.scene : '',
    'held' in example ? example.held : '',
    example.food,
  ]
    .filter(Boolean)
    .join('-');
}

const the = (food: Food) => foods[food].name;
const sceneLabels: Record<ServiceScene, string> = {
  hungry: 'Milo a faim : il se frotte le ventre devant une assiette vide',
  thirsty: 'Milo a soif : il penche son verre vide',
  eating: 'Milo mange',
  drinking: 'Milo boit',
};
// What the picture shows, for a screen reader.
export function exampleLabel(example: CafeExample) {
  switch (example.kind) {
    case 'food':
      return foods[example.food].label;
    case 'show':
      return `Un doigt touche ${the(example.food)}, qui se soulève`;
    case 'give':
      return `Un doigt glisse ${the(example.food)} jusqu’à Milo`;
    case 'have':
      return `Le tissu se soulève : Milo a ${the(example.food)} dans la patte`;
    case 'want':
      return `Milo pense à ${the(example.food)}, puis on la lui donne`;
    case 'have-want':
      return `Milo a ${the(example.held)} dans la patte et pense à ${the(example.food)}, qu’on lui donne`;
    case 'have-give':
      return `Milo a ${the(example.held)} dans la patte, et on lui donne ${the(example.food)}`;
    case 'scene':
      return sceneLabels[example.scene];
  }
}
