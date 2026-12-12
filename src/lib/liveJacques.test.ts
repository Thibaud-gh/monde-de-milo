import { describe, expect, it } from 'vitest';
import { chapters } from '../content/chapters';
import { caughtClip, jacquesTimes, meClip, oopsClip, other, paceOf } from '../content/jacquesGame';
import { gestureIds } from '../content/touch';
import {
  advanceJacques,
  isJacquesCommand,
  isJacquesState,
  newJacques,
  openJacques,
  saidLine,
  settleJacques,
  type JacquesCommand,
  type JacquesState,
} from './liveJacques';
import { activityKey, activityState } from './progression';

const chapter = chapters.findIndex(each => each.id === 'jacques');
const command = (state: JacquesState, extra: Partial<JacquesCommand>): JacquesCommand => ({
  id: state.id,
  version: state.version,
  action: 'approve',
  commandId: 'c',
  ...extra,
});
// An order, then the iPad's word that the reaction is over.
const order = (state: JacquesState, gesture: string, jacques = true) =>
  settleJacques(advanceJacques(state, command(state, { gesture, jacques }))!)!;
const started = (random = () => 0.2) => settleJacques(openJacques(newJacques('g', random)))!;

describe('« Jacques a dit »', () => {
  it('is the speaking game of garden chapter 3, stored under the chapter’s name', () => {
    expect(chapters[chapter].speaking?.title).toBe('Jacques a dit');
    expect(activityKey(chapter, 'mission', 'speaking')).toBe('jacques:speaking:mission');
    expect(activityState([], chapter, 'mission', 'speaking')).toBe('ready');
  });

  it('starts with nothing raised, the first one caught being the one who does not speak first', () => {
    for (const [random, first] of [
      [() => 0.2, 'milo'],
      [() => 0.8, 'mouse'],
    ] as const) {
      const game = newJacques('g', random);
      expect(isJacquesState(game)).toBe(true);
      expect(game.speaker).toBe(first);
      expect(game.slip).toBe(other(first));
      expect(game.raised).toEqual({ milo: [], mouse: [] });
      const opened = openJacques(game);
      expect(opened.busy).toBe('opening');
      expect(advanceJacques(opened, command(opened, { gesture: 'jump' }))).toBeUndefined();
      expect(settleJacques(opened)).toMatchObject({ busy: undefined, orders: 0, version: 2 });
    }
  });

  it('has both move with « Jacques a dit », one of them speaking, in turn', () => {
    let game = started();
    const playing = advanceJacques(game, command(game, { gesture: 'raise-arms', jacques: true }))!;
    expect(playing.busy).toBe('both');
    expect(playing.order).toEqual({ gesture: 'raise-arms', jacques: true, by: 'milo' });
    expect(isJacquesState(playing)).toBe(true);
    // Not twice: the iPad is playing.
    expect(advanceJacques(playing, command(playing, { gesture: 'jump' }))).toBeUndefined();
    game = settleJacques(playing)!;
    expect(game.orders).toBe(1);
    expect(game.speaker).toBe('mouse');
    expect(game.raised).toEqual({ milo: ['arms'], mouse: ['arms'] });
    // An order without `jacques` is one with « Jacques a dit ».
    const next = advanceJacques(game, command(game, { gesture: 'raise-head' }))!;
    expect(next.order).toEqual({ gesture: 'raise-head', jacques: true, by: 'mouse' });
    game = settleJacques(next)!;
    expect(game.speaker).toBe('milo');
    expect(game.raised.milo).toEqual(['arms', 'head']);
  });

  it('catches one of them without it, each in turn, and changes nothing they hold up', () => {
    let game = order(started(), 'raise-arms');
    const slipping = advanceJacques(game, command(game, { gesture: 'touch-nose', jacques: false }))!;
    expect(slipping.busy).toBe('slip');
    expect(slipping.order).toEqual({ gesture: 'touch-nose', jacques: false, by: 'mouse' });
    game = settleJacques(slipping)!;
    expect(game.orders).toBe(2);
    expect(game.raised).toEqual({ milo: ['arms'], mouse: ['arms'] });
    expect(game.slip).toBe('milo');
    // The speaker is not moved on by a slip.
    expect(game.speaker).toBe('mouse');
    const again = advanceJacques(game, command(game, { gesture: 'jump', jacques: false }))!;
    expect(again.order?.by).toBe('milo');
    game = settleJacques(again)!;
    expect(game.slip).toBe('mouse');
    // Milo and the mouse are both caught, as many times as she likes: there is no end.
    for (let i = 0; i < 20; i++) game = order(game, gestureIds[i % gestureIds.length], i % 3 !== 0);
    expect(game.orders).toBe(23);
    expect(game.phase).toBe('watch');
  });

  it('lowers what is up, and a « Baisse… » with nothing up leaves nothing up', () => {
    let game = order(started(), 'lower-head');
    expect(game.raised).toEqual({ milo: [], mouse: [] });
    game = order(game, 'raise-arms');
    game = order(game, 'lower-hand');
    expect(game.raised.milo).toEqual(['other']);
    game = order(game, 'raise-hand');
    expect(game.raised.milo).toEqual(['arms']);
    game = order(game, 'touch-belly');
    expect(game.raised).toEqual({ milo: [], mouse: [] });
  });

  it('takes the twenty-six orders, the face keeping what is up and a move bringing it down', () => {
    expect(gestureIds).toHaveLength(26);
    let game = order(started(), 'raise-arms');
    for (const face of ['open-eyes', 'close-eyes', 'open-mouth', 'close-mouth', 'pull-tongue']) {
      game = order(game, face);
      expect(game.raised.milo).toEqual(['arms']);
    }
    for (const move of ['run', 'sleep', 'walk']) {
      game = order(order(game, 'raise-hand'), move);
      expect(game.raised).toEqual({ milo: [], mouse: [] });
      expect(isJacquesCommand(command(game, { gesture: move, jacques: false }))).toBe(true);
    }
    expect(saidLine('walk', true)).toBe('Jacques a dit : marche !');
    expect(saidLine('open-eyes', false)).toBe('Ouvre les yeux !');
    expect(paceOf('pull-tongue')).toBe('face');
    expect(paceOf('sleep')).toBe('sleep');
  });

  it('takes the touches of every body word, which bring the arms down and keep the head up', () => {
    for (const id of ['touch-arms', 'touch-hand', 'touch-eyes', 'touch-mouth', 'touch-tongue']) {
      let game = order(order(started(), 'raise-arms'), 'raise-head');
      expect(isJacquesCommand(command(game, { gesture: id }))).toBe(true);
      const playing = advanceJacques(game, command(game, { gesture: id }))!;
      expect(isJacquesState(playing)).toBe(true);
      expect(paceOf(id)).toBe('touch');
      game = settleJacques(playing)!;
      expect(game.raised).toEqual({ milo: ['head'], mouse: ['head'] });
      // Caught: nothing changes.
      const caught = order(order(game, 'raise-hand'), id, false);
      expect(caught.raised.milo).toEqual(['head', 'hand']);
      const hinted = advanceJacques(game, command(game, { action: 'hint', hint: 'whole', gesture: id }))!;
      expect(hinted.model).toBe(`narrator-jacques-${id}`);
    }
    expect(saidLine('touch-tongue', true)).toBe('Jacques a dit : touche ta langue !');
    expect(saidLine('touch-arms', false)).toBe('Touche tes bras !');
  });

  it('gives the narrator’s hints: « Jacques a dit… », then the order the parent picks', () => {
    const game = started();
    const starter = advanceJacques(game, command(game, { action: 'hint' }))!;
    expect(starter).toMatchObject({ hints: 1, model: 'narrator-jacques-starter', busy: undefined });
    // The whole sentence needs the order to say.
    expect(advanceJacques(starter, command(starter, { action: 'hint' }))).toBeUndefined();
    const whole = advanceJacques(starter, command(starter, { action: 'hint', gesture: 'touch-nose' }))!;
    expect(whole).toMatchObject({ hints: 2, model: 'narrator-jacques-touch-nose' });
    const direct = advanceJacques(game, command(game, { action: 'hint', hint: 'whole', gesture: 'jump' }))!;
    expect(direct.model).toBe('narrator-jacques-jump');
    // The next order clears the hints once it is played.
    const after = order(whole, 'touch-nose');
    expect(after).toMatchObject({ hints: 0, model: null });
  });

  it('ignores commands for another game or an older version', () => {
    const game = started();
    expect(advanceJacques(game, { ...command(game, { gesture: 'jump' }), id: 'other' })).toBeUndefined();
    expect(advanceJacques(game, { ...command(game, { gesture: 'jump' }), version: 0 })).toBeUndefined();
    expect(advanceJacques(game, command(game, {}))).toBeUndefined();
    expect(settleJacques(game)).toBeUndefined();
  });

  it('checks what comes over the channel', () => {
    const game = started();
    expect(isJacquesState(game)).toBe(true);
    expect(isJacquesState({ ...game, raised: { milo: ['tail'], mouse: [] } })).toBe(false);
    expect(isJacquesState({ ...game, busy: 'both' })).toBe(false);
    expect(isJacquesState({ ...game, order: { gesture: 'fly', jacques: true, by: 'milo' } })).toBe(false);
    expect(isJacquesState({ ...game, game: 'ladybird' })).toBe(false);
    expect(isJacquesCommand(command(game, { gesture: 'jump', jacques: false }))).toBe(true);
    expect(isJacquesCommand(command(game, { gesture: 'fly' }))).toBe(false);
    expect(isJacquesCommand({ ...command(game, {}), jacques: 'yes' })).toBe(false);
  });

  it('writes what she said, and gives the lines to the right voice', () => {
    expect(saidLine('touch-nose', true)).toBe('Jacques a dit : touche ton nez !');
    expect(saidLine('touch-nose', false)).toBe('Touche ton nez !');
    expect(meClip('milo', 'jump')).toBe('touch-me-jump');
    expect(meClip('mouse', 'jump')).toBe('mouse-touch-me-jump');
    expect([caughtClip('milo'), caughtClip('mouse')]).toEqual(['touch-caught', 'mouse-touch-caught']);
    expect([oopsClip('milo'), oopsClip('mouse')]).toEqual(['touch-oops', 'mouse-touch-oops']);
    for (const id of gestureIds) {
      const pace = paceOf(id);
      expect(jacquesTimes.lead[pace]).toBeLessThan(jacquesTimes.gesture[pace]);
      expect(jacquesTimes.slip[pace]).toBeLessThanOrEqual(jacquesTimes.gesture[pace]);
    }
  });
});
