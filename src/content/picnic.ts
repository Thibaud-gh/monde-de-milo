import type { CardTurn } from './cardTurns';
import { movers, type Mover } from './garden';
import { addWritten } from './narration';
import { shuffled, type ActivityId } from './week1';

// Garden chapter 4, « Le pique-nique »: nothing new, the café's foods with the garden's
// body and gestures. Two kinds of lines, both built from words she knows:
// - a food on a part of the body, said by the one who has it: « J’ai une pomme sur la
//   tête ! » (« J’ai… » and the foods of the café, « sur » and the parts of chapter 2);
// - an order with a food, given by the other one, and what the one told then says:
//   « Lève la pomme ! », « Je lève la pomme ! » (the verbs of chapter 3, « mange » and
//   « bois » of the café).
// Each line has two words to hear: the cards of a turn cross two foods with two parts, or
// two verbs with two foods, so neither word alone gives the answer.

export const picnicFoods = {
  apple: { a: 'une pomme', the: 'la pomme' },
  banana: { a: 'une banane', the: 'la banane' },
  bread: { a: 'du pain', the: 'le pain' },
  cheese: { a: 'du fromage', the: 'le fromage' },
} as const;
export const picnicDrinks = {
  milk: { the: 'le lait' },
  water: { the: 'l’eau' },
} as const;
// Where a food can rest: the body parts of chapter 2, without the tummy.
export const picnicParts = {
  head: 'la tête',
  nose: 'le nez',
  hand: 'la main',
  foot: 'le pied',
} as const;
export const picnicVerbs = {
  touch: { order: 'Touche', me: 'Je touche' },
  raise: { order: 'Lève', me: 'Je lève' },
  lower: { order: 'Baisse', me: 'Je baisse' },
  eat: { order: 'Mange', me: 'Je mange' },
  drink: { order: 'Bois', me: 'Je bois' },
} as const;
export type PicnicFood = keyof typeof picnicFoods;
export type PicnicDrink = keyof typeof picnicDrinks;
export type PicnicPart = keyof typeof picnicParts;
export type PicnicVerb = keyof typeof picnicVerbs;
type FoodVerb = Exclude<PicnicVerb, 'drink'>;

// What a card shows: a food on a part, or something done with a food or a drink.
export type Picnic =
  | { kind: 'on'; food: PicnicFood; part: PicnicPart }
  | { kind: 'do'; verb: FoodVerb; food: PicnicFood }
  | { kind: 'do'; verb: 'drink'; food: PicnicDrink };
// « on-apple-head », « raise-apple », « drink-milk »: its name in clips and records.
export type PicnicId = string;
export function picnicId(picnic: Picnic): PicnicId {
  return picnic.kind === 'on' ? `on-${picnic.food}-${picnic.part}` : `${picnic.verb}-${picnic.food}`;
}

const foodNames = Object.keys(picnicFoods) as PicnicFood[];
const drinkNames = Object.keys(picnicDrinks) as PicnicDrink[];
const partNames = Object.keys(picnicParts) as PicnicPart[];
const foodVerbs: FoodVerb[] = ['touch', 'raise', 'lower', 'eat'];
const on = (food: PicnicFood, part: PicnicPart): Picnic => ({ kind: 'on', food, part });
const act = (verb: FoodVerb, food: PicnicFood): Picnic => ({ kind: 'do', verb, food });
const drink = (food: PicnicDrink): Picnic => ({ kind: 'do', verb: 'drink', food });

// The sixteen foods on a part, and the eighteen things done.
export const onPicnics: Picnic[] = foodNames.flatMap(food => partNames.map(part => on(food, part)));
export const doPicnics: Picnic[] = [
  ...foodVerbs.flatMap(verb => foodNames.map(food => act(verb, food))),
  ...drinkNames.map(drink),
];
export const picnics: Picnic[] = [...onPicnics, ...doPicnics];
const byId = new Map(picnics.map(picnic => [picnicId(picnic), picnic]));
export function picnicById(id: string) {
  return byId.get(id);
}
export function isPicnicId(value: unknown): value is PicnicId {
  return typeof value === 'string' && byId.has(value);
}

// « J’ai une pomme sur la tête ! »
export function onLine(food: PicnicFood, part: PicnicPart) {
  return `J’ai ${picnicFoods[food].a} sur ${picnicParts[part]} !`;
}
// « Oui ! Sur la tête ! »
export function yesLine(part: PicnicPart) {
  return `Oui ! Sur ${picnicParts[part]} !`;
}
// « Ma tête ? Non. »: in the game with the parent, she named another part. Milo's are the
// ones he says in « Où est la coccinelle ? »; the mouse's are recorded with this chapter.
const mine: Record<PicnicPart, string> = {
  head: 'Ma tête',
  nose: 'Mon nez',
  hand: 'Ma main',
  foot: 'Mon pied',
};
export function notLine(part: PicnicPart) {
  return `${mine[part]} ? Non.`;
}
export const the = (food: PicnicFood | PicnicDrink) =>
  food in picnicFoods ? picnicFoods[food as PicnicFood].the : picnicDrinks[food as PicnicDrink].the;
// « Lève la pomme ! », « Bois le lait ! »
export function picnicOrderLine(verb: PicnicVerb, food: PicnicFood | PicnicDrink) {
  return `${picnicVerbs[verb].order} ${the(food)} !`;
}
// « Je lève la pomme ! », « Je bois le lait ! »
export function picnicMeLine(verb: PicnicVerb, food: PicnicFood | PicnicDrink) {
  return `${picnicVerbs[verb].me} ${the(food)} !`;
}

// The clips, in the voice of the one who speaks (the mouse's start with « mouse- »).
const voice = (who: Mover) => (who === 'milo' ? 'picnic' : 'mouse-picnic');
export const picnicClips = {
  on: (who: Mover, food: PicnicFood, part: PicnicPart) => `${voice(who)}-on-${food}-${part}`,
  yes: (who: Mover, part: PicnicPart) => `${voice(who)}-yes-${part}`,
  not: (who: Mover, part: PicnicPart) =>
    who === 'milo' ? `ladybird-not-${part}` : `mouse-picnic-not-${part}`,
  order: (who: Mover, verb: PicnicVerb, food: PicnicFood | PicnicDrink) =>
    `${voice(who)}-order-${verb}-${food}`,
  me: (who: Mover, verb: PicnicVerb, food: PicnicFood | PicnicDrink) => `${voice(who)}-me-${verb}-${food}`,
};

// What each clip says, for each voice. The clips are recorded from the corpora in scripts/
// (picnic-corpus.json, picnic-mouse-corpus.json), whose texts must be these; until a line
// is recorded it is shown with this text, without sound.
export function picnicTexts(who: Mover): Record<string, string> {
  const texts: Record<string, string> = {};
  for (const picnic of onPicnics) {
    if (picnic.kind !== 'on') continue;
    texts[picnicClips.on(who, picnic.food, picnic.part)] = onLine(picnic.food, picnic.part);
  }
  for (const part of partNames) texts[picnicClips.yes(who, part)] = yesLine(part);
  for (const picnic of doPicnics) {
    if (picnic.kind !== 'do') continue;
    texts[picnicClips.order(who, picnic.verb, picnic.food)] = picnicOrderLine(picnic.verb, picnic.food);
    texts[picnicClips.me(who, picnic.verb, picnic.food)] = picnicMeLine(picnic.verb, picnic.food);
  }
  if (who === 'mouse') for (const part of partNames) texts[picnicClips.not(who, part)] = notLine(part);
  return texts;
}
addWritten({ ...picnicTexts('milo'), ...picnicTexts('mouse') });

// ---------- The listening game, « Sur la tête ! » ----------
// The garden's card game (CardListening). Stage 1: Milo or the mouse says what they have
// and where, and the four cards show them with two foods on two parts. Stage 2: they give
// each other orders with the foods, as in chapter 3 (`order`, and `who` is the one who
// obeys); found, the one told does it and says so. Stage 3 mixes both.
export type PicnicTurn = CardTurn<PicnicId>;

export const picnicTitles: Record<ActivityId, string> = {
  find: 'Une pomme sur le nez !',
  give: 'Lève la pomme !',
  mission: 'Le grand pique-nique',
};
// A stage opens with a few examples, not with everything it can ask: each food and each
// part once, then each verb once.
const onExamples = [on('apple', 'head'), on('banana', 'nose'), on('bread', 'hand'), on('cheese', 'foot')];
// Shown in turn by the mouse and Milo, the mouse first: she eats the cheese.
const doExamples = [
  act('touch', 'apple'),
  act('raise', 'banana'),
  act('eat', 'cheese'),
  act('lower', 'bread'),
  drink('milk'),
];
export const picnicLevels: Record<ActivityId, { fresh: PicnicId[]; turns: number }> = {
  find: { fresh: onExamples.map(picnicId), turns: 8 },
  give: { fresh: doExamples.map(picnicId), turns: 10 },
  // Nothing new.
  mission: { fresh: [], turns: 10 },
};
// The examples the « Exemples » button of a stage goes through again.
export function picnicExamples(activity: ActivityId): PicnicId[] {
  if (activity === 'find') return picnicLevels.find.fresh;
  if (activity === 'give') return picnicLevels.give.fresh;
  return [...picnicLevels.find.fresh, ...picnicLevels.give.fresh];
}
// Everything a stage can ask or show on a card.
export function knownPicnics(activity: ActivityId): PicnicId[] {
  if (activity === 'find') return onPicnics.map(picnicId);
  if (activity === 'give') return doPicnics.map(picnicId);
  return picnics.map(picnicId);
}

const pick = <T>(list: readonly T[], random: () => number) => list[Math.floor(random() * list.length)];
const other = <T>(list: readonly T[], not: T, random: () => number) =>
  pick(
    list.filter(each => each !== not),
    random,
  );

// `count` foods on parts, each food and each part as often as the others, none twice.
function onTargets(count: number, random: () => number): Picnic[] {
  const targets: Picnic[] = [];
  for (let tries = 0; targets.length < count && tries < 50; tries++) {
    const parts = shuffled(partNames, random);
    const round = shuffled(foodNames, random).map((food, i) => on(food, parts[i]));
    if (round.some(each => targets.some(had => picnicId(had) === picnicId(each)))) continue;
    targets.push(...round);
  }
  return shuffled(targets, random).slice(0, count);
}
// `count` things done, none twice: each verb in turn (the drinks: one, then the other),
// with the foods going round, and never the same verb twice in a row.
function doTargets(count: number, random: () => number): Picnic[] {
  const verbs = shuffled<PicnicVerb>([...foodVerbs, 'drink'], random);
  const drinks = shuffled(drinkNames, random);
  const draw = () => {
    let foods: PicnicFood[] = [];
    return Array.from({ length: count }, (_, i): Picnic => {
      const verb = verbs[i % verbs.length];
      if (verb === 'drink') return drink(drinks[Math.floor(i / verbs.length) % drinks.length]);
      if (!foods.length) foods = shuffled(foodNames, random);
      return act(verb, foods.pop()!);
    });
  };
  let targets = draw();
  for (let tries = 0; tries < 30 && new Set(targets.map(picnicId)).size < count; tries++) targets = draw();
  const verbOf = (each: Picnic) => (each.kind === 'do' ? each.verb : undefined);
  let list = shuffled(targets, random);
  for (
    let tries = 0;
    tries < 30 && list.some((each, i) => i > 0 && verbOf(each) === verbOf(list[i - 1]));
    tries++
  )
    list = shuffled(targets, random);
  return list;
}

const opposites: Partial<Record<PicnicVerb, FoodVerb>> = { raise: 'lower', lower: 'raise' };
// The four cards of a turn: the answer, the same food elsewhere (or the same verb with
// another food), another food there (or another verb with this food), and the two others
// together. « Lève… » always comes with « Baisse… »; a drink comes with the other drink
// and with two foods eaten.
export function picnicChoices(target: Picnic, random = Math.random): PicnicId[] {
  let cards: Picnic[];
  if (target.kind === 'on') {
    const food = other(foodNames, target.food, random);
    const part = other(partNames, target.part, random);
    cards = [target, on(target.food, part), on(food, target.part), on(food, part)];
  } else if (target.verb === 'drink') {
    const food = pick(foodNames, random);
    cards = [target, drink(other(drinkNames, target.food, random)), act('eat', food)];
    cards.push(act('eat', other(foodNames, food, random)));
  } else {
    const verb = opposites[target.verb] ?? other(foodVerbs, target.verb, random);
    const food = other(foodNames, target.food, random);
    cards = [target, act(target.verb, food), act(verb, target.food), act(verb, food)];
  }
  return shuffled(cards.map(picnicId), random);
}

export function makePicnicTurns(activity: ActivityId, random = Math.random): PicnicTurn[] {
  const { turns } = picnicLevels[activity];
  let targets: Picnic[];
  if (activity === 'find') targets = onTargets(turns, random);
  else if (activity === 'give') targets = doTargets(turns, random);
  else {
    // Half and half, one kind after the other.
    const ons = onTargets(turns / 2, random);
    const dos = doTargets(turns / 2, random);
    targets = ons.flatMap((each, i) => (random() < 0.5 ? [each, dos[i]] : [dos[i], each]));
  }
  // Milo and the mouse are shown in turn. An order is given by the other one: Milo gives
  // the first.
  return targets.map((target, i) => ({
    id: crypto.randomUUID(),
    who: i % 2 === 0 ? 'mouse' : 'milo',
    target: picnicId(target),
    choices: picnicChoices(target, random),
    ...(target.kind === 'do' ? { order: true } : {}),
  }));
}

const otherOne = (who: Mover): Mover => (who === 'milo' ? 'mouse' : 'milo');
// The line she answers: what the one shown has, or the other one's order to them.
export function picnicAskClip(who: Mover, id: PicnicId) {
  const picnic = picnicById(id)!;
  if (picnic.kind === 'on') return picnicClips.on(who, picnic.food, picnic.part);
  return picnicClips.order(otherOne(who), picnic.verb, picnic.food);
}
// Once she has found it: « Oui ! Sur la tête ! », or the one told saying what they do.
export function picnicCheerClip(who: Mover, id: PicnicId) {
  const picnic = picnicById(id)!;
  if (picnic.kind === 'on') return picnicClips.yes(who, picnic.part);
  return picnicClips.me(who, picnic.verb, picnic.food);
}
// An example of an order is heard as the order, then the answer.
export function picnicReplyClip(who: Mover, id: PicnicId) {
  return picnicById(id)!.kind === 'do' ? picnicCheerClip(who, id) : undefined;
}
export function picnicLabel(who: Mover, id: PicnicId) {
  const picnic = picnicById(id)!;
  const line =
    picnic.kind === 'on' ? onLine(picnic.food, picnic.part) : picnicMeLine(picnic.verb, picnic.food);
  return `${movers[who]} : ${line}`;
}

export function isPicnicTurn(value: unknown): value is PicnicTurn {
  if (!value || typeof value !== 'object') return false;
  const turn = value as PicnicTurn;
  if (typeof turn.id !== 'string' || (turn.who !== 'milo' && turn.who !== 'mouse')) return false;
  const target = picnicById(turn.target);
  if (!target || !Array.isArray(turn.choices) || !turn.choices.includes(turn.target)) return false;
  // An order is a thing done, and all the cards of a turn are of its kind.
  return (
    (turn.order === true) === (target.kind === 'do') &&
    turn.choices.every(id => picnicById(id)?.kind === target.kind)
  );
}
