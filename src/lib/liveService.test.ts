import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { cafeFoods } from '../content/cafe';
import { narrationFor } from '../content/narration';
import {
  isOddity,
  matchesNeed,
  oddities,
  serviceOffer,
  serviceScenes,
  type Need,
  type Oddity,
} from '../content/session3';
import type { Food } from '../content/week1';
import type { CafeAction } from './liveCafe';
import {
  advanceService,
  customers,
  isServiceCommand,
  isServiceState,
  newService,
  oddChance,
  openService,
  pickOffer,
  serviceQuestion,
  settleService,
  type ServiceAnswer,
  type ServiceState,
} from './liveService';

const never = () => 0.99;
const always = () => 0;
function tap(
  state: ServiceState,
  action: CafeAction,
  choice: { food?: Food; need?: Need; answer?: ServiceAnswer; hint?: 'starter' | 'whole' } = {},
  random = never,
) {
  return advanceService(
    state,
    { id: state.id, version: state.version, action, commandId: 'tap', ...choice },
    random,
  );
}
// Play the reaction to its end, as the iPad does.
function settled(state: ServiceState) {
  let current = state;
  while (current.busy) current = settleService(current)!;
  return current;
}
function partTwo(need: Need | null = null): ServiceState {
  return { ...newService('visit'), part: 2, phase: 'need', need };
}

describe('part one: the child serves', () => {
  it('opens with Milo handing over his apron before the first customer', () => {
    const opening = openService(newService('visit'));
    expect(opening).toMatchObject({ busy: 'opening', version: 1, round: 1 });
    expect(isServiceState(opening)).toBe(true);
    expect(tap(opening, 'approve', { food: 'bread' })).toBeUndefined();
    expect(settleService(opening)).toMatchObject({ phase: 'offer', need: 'hungry', version: 2 });
    expect(settleService(opening)!.busy).toBeUndefined();
  });

  it('has Milo refuse the wrong kind and accept the right one', () => {
    const start = newService('visit');
    expect(tap(start, 'approve')).toBeUndefined();
    const refused = tap(start, 'approve', { food: 'water' })!;
    expect(refused).toMatchObject({ busy: 'refusing', food: 'water', declined: ['water'], round: 1 });
    expect(tap(refused, 'approve', { food: 'bread' })).toBeUndefined();
    const again = settled(refused);
    expect(again).toMatchObject({ phase: 'offer', food: null, declined: ['water'], round: 1 });
    const accepted = tap(again, 'helped', { food: 'bread' })!;
    expect(accepted).toMatchObject({ busy: 'accepting', food: 'bread' });
    expect(settled(accepted)).toMatchObject({ round: 2, need: 'thirsty', food: null, declined: [] });
  });

  it('has the mouse refuse everything except cheese', () => {
    const mouse = { ...newService('visit'), round: 3, need: customers[2].need };
    for (const food of cafeFoods)
      expect(tap(mouse, 'approve', { food })!.busy).toBe(food === 'cheese' ? 'accepting' : 'refusing');
  });

  it('gives a starter, then the whole offer once a food is chosen', () => {
    const start = newService('visit');
    const starter = tap(start, 'hint')!;
    expect(starter).toMatchObject({ hints: 1, model: 'narrator-offer-starter' });
    expect(tap(starter, 'hint')).toBeUndefined();
    const whole = tap(starter, 'hint', { food: 'apple' })!;
    expect(whole).toMatchObject({ hints: 2, model: 'narrator-offer-apple', phase: 'offer' });
    // Either hint can be played again, in any order.
    expect(tap(whole, 'hint', { food: 'apple', hint: 'whole' })).toMatchObject({
      model: 'narrator-offer-apple',
    });
    expect(tap(whole, 'hint', { hint: 'starter' })).toMatchObject({
      hints: 1,
      model: 'narrator-offer-starter',
    });
    expect(tap(start, 'hint', { hint: 'whole' })).toBeUndefined();
    expect(tap(start, 'hint', { food: 'milk', hint: 'whole' })).toMatchObject({
      model: 'narrator-offer-milk',
    });
    expect(tap(whole, 'approve', { food: 'apple' })).toMatchObject({ hints: 0, model: null });
  });

  it('swaps the roles after the third customer', () => {
    const last = { ...newService('visit'), round: 3, need: customers[2].need };
    const swapping = settleService(tap(last, 'approve', { food: 'cheese' })!)!;
    expect(swapping).toMatchObject({ part: 2, round: 1, phase: 'need', need: null, busy: 'swapping' });
    expect(isServiceState(swapping)).toBe(true);
    expect(settled(swapping).busy).toBeUndefined();
  });
});

describe('part two: the child orders', () => {
  it('brings the right kind for what she says she needs', () => {
    for (const need of ['hungry', 'thirsty'] as const) {
      const offered = tap(partTwo(), 'approve', { need })!;
      expect(offered).toMatchObject({ phase: 'answer', need, busy: 'offering' });
      expect(matchesNeed(need, offered.food as Food)).toBe(true);
    }
    expect(tap(partTwo(), 'approve')).toBeUndefined();
  });

  it('brings something else of the same kind when she says no', () => {
    let state = settled(tap(partTwo(), 'approve', { need: 'thirsty' })!);
    const seen = [state.food];
    for (let refusal = 0; refusal < 4; refusal++) {
      const refused = tap(state, 'approve', { answer: 'no' })!;
      expect(refused.busy).toBe('refusing');
      expect(refused.food).not.toBe(state.food);
      expect(matchesNeed('thirsty', refused.food as Food)).toBe(true);
      state = settled(refused);
      expect(state).toMatchObject({ phase: 'answer', round: 1 });
      seen.push(state.food);
    }
    expect(new Set(seen)).toEqual(new Set(['water', 'milk']));
  });

  it('serves on yes, then counts the snack once she says what she is doing', () => {
    const offered = settled(tap(partTwo(), 'approve', { need: 'hungry' })!);
    expect(tap(offered, 'approve')).toBeUndefined();
    const served = tap(offered, 'approve', { answer: 'yes' })!;
    expect(served).toMatchObject({ phase: 'action', busy: 'serving', food: offered.food });
    const praised = tap(settled(served), 'continue')!;
    expect(praised.busy).toBe('praising');
    expect(settled(praised)).toMatchObject({ round: 2, phase: 'need', need: null, food: null });
    const last = settled(tap({ ...settled(served), round: 3 }, 'approve')!);
    expect(last.phase).toBe('finished');
    expect(isServiceState(last)).toBe(true);
    expect(tap(last, 'approve')).toBeUndefined();
  });

  it('models her line whenever the parent asks', () => {
    const need = tap(partTwo(), 'hint')!;
    expect(need.model).toBe('narrator-have-starter');
    expect(tap(need, 'hint', { need: 'thirsty' })!.model).toBe('narrator-thirsty');
    const offered = settled(tap(partTwo(), 'approve', { need: 'hungry' })!);
    expect(tap(offered, 'hint')).toMatchObject({ model: 'narrator-answer-starter', hints: 1 });
    expect(tap(offered, 'hint', { answer: 'no', hint: 'whole' })).toMatchObject({
      model: 'narrator-no',
      hints: 2,
    });
    expect(tap(offered, 'hint', { hint: 'whole' })).toBeUndefined();
    const served = settled(tap(offered, 'approve', { answer: 'yes' })!);
    expect(tap(served, 'hint')).toMatchObject({
      model: 'narrator-action-starter',
      hints: 1,
      phase: 'action',
    });
    expect(tap(served, 'hint', { hint: 'whole' })).toMatchObject({ model: 'narrator-eating', hints: 2 });
  });

  it('sometimes brings something odd, which is tasted, thrown away and not counted', () => {
    const offered = settled(tap(partTwo(), 'approve', { need: 'hungry' }, always)!);
    expect(offered.food).toBe('shoe');
    const refused = settled(tap(offered, 'approve', { answer: 'no' }, always)!);
    expect(isOddity(refused.food!)).toBe(false);

    const served = settled(tap(offered, 'approve', { answer: 'yes' })!);
    expect(served).toMatchObject({ phase: 'action', food: 'shoe' });
    const tasted = tap(served, 'approve', {}, always)!;
    expect(tasted).toMatchObject({ busy: 'rejecting', declined: ['shoe'], round: 1 });
    const next = settled(tasted);
    expect(next).toMatchObject({ phase: 'answer', round: 1 });
    expect(matchesNeed('hungry', next.food as Food)).toBe(true);
  });

  it('keeps the odd thing to the right kind and to about one offer in seven', () => {
    expect(pickOffer('thirsty', [], always)).toBe('sock-juice');
    expect(pickOffer('hungry', [], () => oddChance)).not.toBe('shoe');
    for (const item of Object.keys(oddities) as Oddity[])
      expect(pickOffer(oddities[item].need, [], always)).toBe(item);
  });
});

describe('the sound button', () => {
  it('replays what she is answering, as first said, not a hint or a refusal', () => {
    const opening = openService(newService('visit'));
    expect(serviceQuestion(opening)).toBeUndefined();
    const first = settleService(opening)!;
    expect(serviceQuestion(first)).toBe('s3-hungry');
    expect(serviceQuestion(tap(first, 'hint')!)).toBe('s3-hungry');
    const refused = tap(first, 'approve', { food: 'water' })!;
    expect(serviceQuestion(refused)).toBeUndefined();
    expect(serviceQuestion(settled(refused))).toBe('s3-hungry');
    const mouse = { ...newService('visit'), round: 3, need: customers[2].need };
    expect(serviceQuestion(mouse)).toBe('mouse-hungry');
    expect(serviceQuestion(partTwo())).toBe('s3-ask-need');
    const offered = settled(tap(partTwo(), 'approve', { need: 'hungry' })!);
    expect(serviceQuestion(offered)).toBe(`s3-offer-${offered.food}`);
    const served = settled(tap(offered, 'approve', { answer: 'yes' })!);
    expect(serviceQuestion(served)).toBe('s3-ask-doing');
    for (const clip of [
      's3-hungry',
      'mouse-hungry',
      's3-ask-need',
      `s3-offer-${offered.food}`,
      's3-ask-doing',
    ])
      expect(narrationFor(clip).text, clip).toBeTruthy();
  });
});

describe('messages on the live channel', () => {
  it('ignores a double tap, a stale tap and another visit', () => {
    const start = newService('visit');
    const stale = {
      id: 'visit',
      version: 0,
      action: 'approve' as const,
      commandId: 'tap',
      food: 'bread' as const,
    };
    const accepted = advanceService(start, stale)!;
    expect(advanceService(accepted, stale)).toBeUndefined();
    expect(advanceService(settled(accepted), stale)).toBeUndefined();
    expect(advanceService({ ...start, id: 'other' }, stale)).toBeUndefined();
  });

  it('rejects anything that is not a well-formed state or command', () => {
    const start = newService('visit');
    expect(isServiceState(start)).toBe(true);
    expect(isServiceState({ ...start, game: undefined })).toBe(false);
    expect(isServiceState({ ...start, food: 'pizza' })).toBe(false);
    expect(isServiceState({ ...start, part: 2 })).toBe(false);
    expect(isServiceState({ ...partTwo(), phase: 'answer', food: 'sock-juice' })).toBe(true);
    const command = { id: 'visit', version: 0, action: 'approve', commandId: 'tap' };
    expect(isServiceCommand({ ...command, need: 'thirsty', answer: 'no', food: 'milk' })).toBe(true);
    expect(isServiceCommand({ ...command, food: 'shoe' })).toBe(false);
    expect(isServiceCommand({ ...command, answer: 'maybe' })).toBe(false);
    expect(isServiceCommand({ ...command, action: 'restart' })).toBe(false);
  });
});

describe('recorded lines', () => {
  const audio = new URL('../../public/audio/', import.meta.url);
  const catalog = JSON.parse(readFileSync(new URL('catalog.json', audio), 'utf8'));

  it('has Milo ask each question, model each answer and offer each food and odd thing', () => {
    expect(narrationFor('s3-offer-starter').text).toBe('Tu veux… ?');
    expect(narrationFor('s3-serve-turn').text).toBe('À toi de servir !');
    expect(narrationFor('s3-swap').text).toBe('On échange !');
    expect(narrationFor('s3-ask-need').text).toBe('Tu as faim ou tu as soif ?');
    expect(narrationFor('s3-ask-doing').text).toBe('Que fais-tu ?');
    expect(narrationFor('s3-berk').text).toBe('Berk !');
    for (const item of [...cafeFoods, ...(Object.keys(oddities) as Oddity[])])
      expect(narrationFor(`s3-offer-${item}`).text).toBe(serviceOffer(item));
    for (const need of ['hungry', 'thirsty'] as const)
      expect(narrationFor(`s3-${need}`).text).toBe(serviceScenes[need].text);
  });

  it('has the mouse’s lines in her own voice', () => {
    const lines = {
      'mouse-hungry': 'J’ai faim.',
      'mouse-no': 'Non, merci.',
      'mouse-request-cheese': 'Je voudrais du fromage.',
      'mouse-yes': 'Oui, s’il te plaît.',
      'mouse-eating': 'Je mange.',
    };
    for (const [id, text] of Object.entries(lines)) {
      const clip = catalog.clips[id];
      expect(clip?.text, id).toBe(text);
      expect(clip.voice, id).toBe(catalog.mouseVoice.name);
      expect(existsSync(fileURLToPath(new URL(clip.file, audio))), id).toBe(true);
    }
  });
});
