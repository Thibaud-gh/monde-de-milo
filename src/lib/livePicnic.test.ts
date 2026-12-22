import { describe, expect, it } from 'vitest';
import { cafeFoods } from '../content/cafe';
import { narrationFor } from '../content/narration';
import type { PicnicPart } from '../content/picnic';
import {
  gameClips,
  offerLine,
  partList,
  picnicGameClips,
  picnicGameLines,
  tellLine,
  whatLine,
  whereLine,
} from '../content/picnicGame';
import { isDrink } from '../content/session3';
import narratorCorpus from '../../scripts/narrator-corpus.json';
import mouseCorpus from '../../scripts/picnic-mouse-corpus.json';
import {
  advancePicnic,
  currentFood,
  currentRound,
  guestAccepts,
  isPicnicCommand,
  isPicnicState,
  leftOnBlanket,
  newPicnic,
  openPicnic,
  picnicQuestion,
  picnicRounds,
  settlePicnic,
  type PicnicCommand,
  type PicnicState,
} from './livePicnic';

function command(state: PicnicState, heard: Partial<PicnicCommand> = {}): PicnicCommand {
  return { id: state.id, version: state.version, commandId: 'tap', action: 'approve', ...heard };
}
// The same games every time: a small seeded generator.
function seeded(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const games = Array.from({ length: 400 }, (_, seed) => newPicnic(`game-${seed}`, seeded(seed)));
const ready = (seed = 1) => settlePicnic(openPicnic(newPicnic('game', seeded(seed))))!;
const fitting = (state: PicnicState) => leftOnBlanket(state).filter(item => guestAccepts(state, item));
const unfitting = (state: PicnicState) => leftOnBlanket(state).filter(item => !guestAccepts(state, item));
const offered = (state: PicnicState, food = fitting(state)[0]) =>
  settlePicnic(advancePicnic(state, command(state, { food }))!)!;
const found = (state: PicnicState) =>
  settlePicnic(advancePicnic(state, command(state, { part: currentRound(state).part }))!)!;
const told = (state: PicnicState) => settlePicnic(advancePicnic(state, command(state))!)!;
const otherPart = (state: PicnicState) =>
  partList.find(part => part !== currentRound(state).part) as PicnicPart;

describe('the plan of the picnic', () => {
  it('lays out two foods and a drink, drawn afresh for each game, in any order', () => {
    for (const { items } of games) {
      expect(items).toHaveLength(picnicRounds);
      expect(new Set(items).size).toBe(3);
      expect(items.filter(isDrink)).toHaveLength(1);
      for (const item of items) expect(cafeFoods).toContain(item);
    }
    // Six pairs of foods, two drinks, six orders.
    expect(new Set(games.map(({ items }) => items.join())).size).toBeGreaterThan(60);
  });

  it('gives the guests a round in turn, either of them first', () => {
    for (const { plan } of games)
      plan.slice(1).forEach((round, i) => expect(round.who).not.toBe(plan[i].who));
    expect(new Set(games.map(({ plan }) => plan[0].who))).toEqual(new Set(['milo', 'mouse']));
  });

  it('is hungry twice and thirsty once in every game, at any time', () => {
    for (const { plan } of games)
      expect(plan.map(round => round.need).sort()).toEqual(['hungry', 'hungry', 'thirsty']);
    expect(new Set(games.map(({ plan }) => plan.findIndex(round => round.need === 'thirsty'))).size).toBe(3);
  });

  it('puts the three things on three different parts, the drink on a head or a hand', () => {
    for (const { plan } of games) {
      expect(new Set(plan.map(round => round.part)).size).toBe(3);
      for (const { need, part } of plan) if (need === 'thirsty') expect(['head', 'hand']).toContain(part);
    }
    expect(new Set(games.flatMap(({ plan }) => plan.map(round => round.part))).size).toBe(4);
  });

  it('always leaves something that fits, whatever she offers, and starts with something that does not', () => {
    for (const [seed, game] of games.entries()) {
      const random = seeded(seed + 1000);
      let state = settlePicnic(openPicnic(game))!;
      expect(unfitting(state).length).toBeGreaterThan(0);
      while (state.phase !== 'finished') {
        const fits = fitting(state);
        expect(fits.length).toBeGreaterThan(0);
        state = offered(state, fits[Math.floor(random() * fits.length)]);
        expect(isPicnicState(state)).toBe(true);
        state = told(found(state));
        if (state.busy) state = settlePicnic(state)!;
      }
      expect(new Set(state.taken)).toEqual(new Set(state.items));
    }
  });

  it('plays again with the other three things, the other guest first', () => {
    for (const [seed, game] of games.entries()) {
      const again = newPicnic('again', seeded(seed + 2000), game);
      expect(new Set([...game.items, ...again.items])).toEqual(new Set(cafeFoods));
      expect(again.items.filter(isDrink)).toHaveLength(1);
      expect(again.plan[0].who).not.toBe(game.plan[0].who);
      expect(again).toMatchObject({ id: 'again', version: 0, round: 1, phase: 'offer', taken: [] });
      expect(isPicnicState(again)).toBe(true);
      // And once more: the first three come back.
      const third = newPicnic('third', seeded(seed + 3000), again);
      expect(new Set(third.items)).toEqual(new Set(game.items));
      expect(third.plan[0].who).toBe(game.plan[0].who);
    }
  });
});

describe('a round of the picnic', () => {
  it('opens with the first guest’s need, and takes no answer before', () => {
    const start = openPicnic(newPicnic('game', seeded(1)));
    expect(start).toMatchObject({ phase: 'offer', round: 1, busy: 'opening', taken: [] });
    expect(picnicQuestion(start)).toBeUndefined();
    expect(advancePicnic(start, command(start, { food: fitting(start)[0] }))).toBeUndefined();
    expect(settlePicnic(start)!.busy).toBeUndefined();
  });

  it('gives the guest any thing that fits', () => {
    const state = ready();
    for (const food of fitting(state)) {
      const next = advancePicnic(state, command(state, { food }))!;
      expect(next).toMatchObject({ phase: 'find', busy: 'accepting', taken: [food], refused: null });
      expect(currentFood(next)).toBe(food);
      expect(leftOnBlanket(next)).not.toContain(food);
      expect(next.items).toEqual(state.items);
    }
  });

  it('leaves on the blanket what does not fit, and she offers again', () => {
    const state = ready();
    const [food] = unfitting(state);
    const no = advancePicnic(state, command(state, { food }))!;
    expect(no).toMatchObject({ phase: 'offer', round: 1, busy: 'refusing', refused: food, taken: [] });
    const again = settlePicnic(no)!;
    expect(again).toMatchObject({ phase: 'offer', round: 1, busy: undefined });
    expect(leftOnBlanket(again)).toContain(food);
    expect(offered(again)).toMatchObject({ phase: 'find', refused: null });
  });

  it('ignores an offer of what is eaten or was never there, and a tap that says nothing', () => {
    const first = ready();
    const absent = cafeFoods.find(food => !first.items.includes(food))!;
    expect(advancePicnic(first, command(first, { food: absent }))).toBeUndefined();
    expect(advancePicnic(first, command(first))).toBeUndefined();
    const second = settlePicnic(told(found(offered(first))))!;
    expect(second).toMatchObject({ round: 2, phase: 'offer' });
    expect(advancePicnic(second, command(second, { food: second.taken[0] }))).toBeUndefined();
    const find = offered(second);
    expect(advancePicnic(find, command(find))).toBeUndefined();
  });

  it('starts on it when she says where it is', () => {
    const state = offered(ready());
    const { part } = currentRound(state);
    expect(advancePicnic(state, command(state, { part }))).toMatchObject({ phase: 'tell', busy: 'found' });
  });

  it('keeps it where it is when she names another part', () => {
    const state = offered(ready());
    const said = otherPart(state);
    const wrong = advancePicnic(state, command(state, { part: said }))!;
    expect(wrong).toMatchObject({ phase: 'find', round: 1, busy: 'wrong', said });
    const again = settlePicnic(wrong)!;
    expect(currentRound(again)).toEqual(currentRound(state));
    expect(found(again)).toMatchObject({ phase: 'tell', said: null });
  });

  it('goes to the other guest once she has said what they do', () => {
    const state = found(offered(ready()));
    const telling = advancePicnic(state, command(state))!;
    expect(telling).toMatchObject({ phase: 'tell', busy: 'told' });
    const next = settlePicnic(telling)!;
    expect(next).toMatchObject({ round: 2, phase: 'offer', busy: 'asking', hints: 0, model: null });
    expect(currentRound(next).who).not.toBe(currentRound(state).who);
    expect(settlePicnic(next)!.busy).toBeUndefined();
  });

  it('finishes after the third thing', () => {
    let state = ready();
    for (let round = 1; round <= picnicRounds; round++) {
      expect(state.round).toBe(round);
      state = told(found(offered(state)));
      if (state.busy) state = settlePicnic(state)!;
    }
    expect(state).toMatchObject({ phase: 'finished', round: 3, busy: undefined });
    expect(leftOnBlanket(state)).toEqual([]);
    expect(picnicQuestion(state)).toBeUndefined();
    expect(settlePicnic(state)).toBeUndefined();
    expect(advancePicnic(state, command(state))).toBeUndefined();
    expect(isPicnicState(state)).toBe(true);
  });

  it('ignores a tap of another game or of an earlier moment', () => {
    const state = ready();
    const [food] = fitting(state);
    expect(advancePicnic(state, { ...command(state, { food }), id: 'other' })).toBeUndefined();
    expect(advancePicnic(state, { ...command(state, { food }), version: 0 })).toBeUndefined();
  });
});

describe('the hints and the question of the picnic', () => {
  const hint = (state: PicnicState, heard: Partial<PicnicCommand>) =>
    advancePicnic(state, command(state, { action: 'hint', ...heard }))!;

  it('models the offer: its start, then the one the parent picks or one that fits', () => {
    const state = ready();
    expect(hint(state, { hint: 'starter' })).toMatchObject({ hints: 1, model: 'narrator-offer-starter' });
    const whole = hint(state, { hint: 'whole' });
    expect(whole).toMatchObject({ hints: 2, phase: 'offer', busy: undefined });
    expect(fitting(state).map(food => gameClips.offer(food))).toContain(whole.model);
    const [picked] = unfitting(state);
    expect(hint(state, { hint: 'whole', food: picked }).model).toBe(`narrator-offer-${picked}`);
  });

  it('models where it is, and what they do', () => {
    const find = offered(ready());
    expect(hint(find, { hint: 'starter' }).model).toBe('narrator-on-starter');
    expect(hint(find, { hint: 'whole' }).model).toBe(`narrator-on-${currentRound(find).part}`);
    const tell = found(find);
    const { who, need } = currentRound(tell);
    expect(hint(tell, { hint: 'starter' }).model).toBe(`narrator-${who}-starter`);
    expect(hint(tell, { hint: 'whole' }).model).toBe(
      `narrator-${who}-${need === 'thirsty' ? 'drink' : 'eat'}`,
    );
  });

  it('counts a hint until its line is said, through a wrong answer', () => {
    const state = hint(ready(), { hint: 'starter' });
    const refused = settlePicnic(advancePicnic(state, command(state, { food: unfitting(state)[0] }))!)!;
    expect(refused).toMatchObject({ hints: 1, model: null });
    const find = offered(refused);
    expect(find.hints).toBe(0);
    const helped = hint(find, { hint: 'whole' });
    expect(advancePicnic(helped, command(helped, { part: otherPart(helped) }))!.hints).toBe(2);
    expect(found(helped).hints).toBe(0);
  });

  it('replays the question of the moment, whatever was said since', () => {
    const offer = ready();
    const { who, need } = currentRound(offer);
    const needClip = `${who === 'milo' ? 's3' : 'mouse'}-${need}`;
    expect(picnicQuestion(offer)).toBe(needClip);
    expect(picnicQuestion(hint(offer, { hint: 'starter' }))).toBe(needClip);
    const find = offered(offer);
    expect(picnicQuestion(find)).toBe(`narrator-where-${currentFood(find)}`);
    const tell = found(find);
    expect(picnicQuestion(tell)).toBe(who === 'milo' ? 'narrator-what' : 'narrator-what-mouse');
    expect(picnicQuestion(advancePicnic(tell, command(tell))!)).toBeUndefined();
  });
});

describe('what the picnic’s channel accepts', () => {
  it('takes every state of a game, and nothing that breaks its rules', () => {
    const offer = ready();
    const find = offered(offer);
    const tell = found(find);
    for (const state of [offer, find, tell]) {
      expect(isPicnicState(state)).toBe(true);
      expect(isPicnicState(JSON.parse(JSON.stringify(state)))).toBe(true);
    }
    const broken: unknown[] = [
      null,
      {},
      { ...offer, game: 'ladybird' },
      { ...offer, round: 4 },
      { ...offer, phase: 'eat' },
      { ...offer, busy: 'found' },
      { ...offer, items: offer.items.slice(1) },
      { ...offer, items: [...offer.items.slice(1), offer.items[1]] },
      { ...offer, items: ['water', 'milk', 'bread'] },
      { ...offer, plan: offer.plan.map(round => ({ ...round, who: 'milo' })) },
      { ...offer, plan: offer.plan.map(round => ({ ...round, part: 'head' })) },
      { ...offer, plan: offer.plan.map(round => ({ ...round, need: 'hungry' })) },
      { ...offer, taken: [fitting(offer)[0]] },
      { ...find, taken: [] },
      { ...find, taken: [unfitting(offer)[0]] },
      { ...find, phase: 'finished' },
      { ...find, said: 'belly' },
      { ...tell, hints: 3 },
    ];
    for (const state of broken) expect(isPicnicState(state)).toBe(false);
  });

  it('takes the parent’s taps only', () => {
    const state = ready();
    expect(isPicnicCommand(command(state, { food: 'bread' }))).toBe(true);
    expect(isPicnicCommand(command(state, { part: 'nose' }))).toBe(true);
    expect(isPicnicCommand(command(state, { action: 'hint', hint: 'whole' }))).toBe(true);
    expect(isPicnicCommand(command(state, { food: 'cake' as never }))).toBe(false);
    expect(isPicnicCommand(command(state, { part: 'belly' as never }))).toBe(false);
    expect(isPicnicCommand({ ...command(state), action: 'dance' })).toBe(false);
    expect(isPicnicCommand(null)).toBe(false);
  });
});

describe('the lines of the picnic', () => {
  it('has the text of every clip it plays', () => {
    for (const clip of picnicGameClips()) expect(narrationFor(clip).text, clip).toBeTruthy();
  });

  it('has its new lines in the corpora they are recorded from', () => {
    expect(narratorCorpus).toMatchObject(picnicGameLines.narrator);
    expect(mouseCorpus).toMatchObject(picnicGameLines.mouse);
    for (const clip of [...Object.keys(picnicGameLines.narrator), ...Object.keys(picnicGameLines.mouse)])
      expect(picnicGameClips()).toContain(clip);
  });

  it('shows the parent what the narrator asks and models', () => {
    for (const food of cafeFoods) {
      expect(whereLine(food)).toBe(narrationFor(gameClips.where(food)).text);
      expect(offerLine(food)).toBe(narrationFor(gameClips.offer(food)).text);
      for (const who of ['milo', 'mouse'] as const)
        expect(tellLine(who, food)).toBe(narrationFor(gameClips.tell(who, food)).text);
    }
    for (const who of ['milo', 'mouse'] as const)
      expect(whatLine(who)).toBe(narrationFor(gameClips.what(who)).text);
  });
});
