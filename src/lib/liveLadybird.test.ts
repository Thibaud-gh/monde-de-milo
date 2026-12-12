import { describe, expect, it } from 'vitest';
import catalog from '../../public/audio/catalog.json';
import { allParts, parts, type Part } from '../content/body';
import { chapters } from '../content/chapters';
import {
  answer,
  answerClip,
  foundClip,
  ladybirdGameClips,
  ladybirdGameLines,
  lineTimes,
  notClip,
  starterClip,
  whereClip,
} from '../content/ladybirdGame';
import { narrationFor } from '../content/narration';
import {
  advanceLadybird,
  currentPart,
  isLadybirdCommand,
  isLadybirdState,
  ladybirdQuestion,
  ladybirdRounds,
  ladybirdsFound,
  newLadybird,
  openLadybird,
  settleLadybird,
  type LadybirdState,
} from './liveLadybird';
import { activityKey, activityState } from './progression';

function seeded(seed: number) {
  let value = seed;
  return () => {
    value = (value * 16807) % 2147483647;
    return (value - 1) / 2147483646;
  };
}
const tap = (state: LadybirdState, action: 'hint' | 'approve', part?: Part, hint?: 'starter' | 'whole') =>
  advanceLadybird(state, { id: state.id, version: state.version, action, commandId: 'c', part, hint });
// A game once its first ladybird has landed and Milo has asked.
const started = (seed: number) => settleLadybird(openLadybird(newLadybird('g', seeded(seed))))!;

describe('« Où est la coccinelle ? »', () => {
  it('is the speaking game of garden chapter 2, stored under the chapter’s name', () => {
    const index = chapters.findIndex(chapter => chapter.id === 'corps');
    expect(chapters[index].speaking?.title).toBe('Où est la coccinelle ?');
    expect(chapters[index].summary).toBe('2 jeux · 1 histoire');
    expect(activityKey(index, 'mission', 'speaking')).toBe('corps:speaking:mission');
    expect(activityState([], index, 'mission', 'speaking')).toBe('ready');
  });

  it('lands five ladybirds, one on each part, in an order of its own', () => {
    expect(ladybirdRounds).toBe(5);
    const firsts = new Set<Part>();
    const orders = new Set<string>();
    for (let seed = 1; seed < 40; seed++) {
      // Seeds far apart: the first draw of small seeds is always close to 0.
      const game = newLadybird('g', seeded(seed * 104729));
      expect(isLadybirdState(game)).toBe(true);
      expect(game.plan).toHaveLength(ladybirdRounds);
      expect(new Set(game.plan)).toEqual(new Set(allParts));
      firsts.add(game.plan[0]);
      orders.add(game.plan.join());
    }
    expect(firsts).toEqual(new Set(allParts));
    expect(orders.size).toBeGreaterThan(20);
  });

  it('opens with the first ladybird, then waits for her answer', () => {
    const opening = openLadybird(newLadybird('g', seeded(3)));
    expect(opening).toMatchObject({ busy: 'opening', round: 1 });
    // Nothing the parent taps counts while the iPad is still playing.
    expect(tap(opening, 'approve', currentPart(opening))).toBeUndefined();
    const game = settleLadybird(opening)!;
    expect(game).toMatchObject({ busy: undefined, round: 1 });
    expect(ladybirdsFound(game)).toBe(0);
  });

  it('gives the starter « Sur… », then the whole answer', () => {
    const game = started(2);
    const starter = tap(game, 'hint')!;
    expect(starter).toMatchObject({ hints: 1, model: 'narrator-on-starter' });
    expect(narrationFor(starter.model!).text).toBe('Sur…');
    const whole = tap(starter, 'hint', 'nose')!;
    expect(whole).toMatchObject({ hints: 2, model: 'narrator-on-nose' });
    expect(narrationFor('narrator-on-nose').text).toBe('Sur le nez !');
    // Either can be asked for, in any order and again; the whole answer is where the
    // ladybird is unless the parent picks another part.
    const straight = tap(game, 'hint', undefined, 'whole')!;
    expect(straight).toMatchObject({ hints: 2, model: `narrator-on-${currentPart(game)}` });
    expect(tap(straight, 'hint', undefined, 'starter')).toMatchObject({ model: starterClip });
    expect(tap(straight, 'hint', undefined, 'whole')).toMatchObject({ version: straight.version + 1 });
  });

  it('lets her try again after another part, and moves on once she finds it', () => {
    const game = started(4);
    const where = currentPart(game);
    const other = allParts.find(part => part !== where)!;
    const wrong = tap(game, 'approve', other)!;
    expect(wrong).toMatchObject({ busy: 'wrong', said: other, round: 1 });
    const again = settleLadybird(wrong)!;
    expect(again).toMatchObject({ busy: undefined, round: 1, said: other });
    expect(ladybirdsFound(again)).toBe(0);
    const hinted = tap(again, 'hint', undefined, 'whole')!;
    const right = tap(hinted, 'approve', where)!;
    expect(right).toMatchObject({ busy: 'right', said: null });
    const next = settleLadybird(right)!;
    expect(next).toMatchObject({ round: 2, busy: 'asking', hints: 0, model: null });
    expect(ladybirdsFound(next)).toBe(1);
  });

  it('ends with five ladybirds on the flower', () => {
    let game = started(6);
    for (let round = 1; round <= ladybirdRounds; round++) {
      game = settleLadybird(tap(game, 'approve', currentPart(game))!)!;
      if (game.busy === 'asking') game = settleLadybird(game)!;
    }
    expect(game.phase).toBe('finished');
    expect(ladybirdsFound(game)).toBe(ladybirdRounds);
    expect(isLadybirdState(game)).toBe(true);
    expect(tap(game, 'approve', game.plan[4])).toBeUndefined();
  });

  it('replays his question while it waits for her answer, whatever was said last', () => {
    const opening = openLadybird(newLadybird('g', seeded(5)));
    expect(ladybirdQuestion(opening)).toBeUndefined();
    const game = settleLadybird(opening)!;
    expect(ladybirdQuestion(game)).toBe(whereClip);
    const hinted = tap(game, 'hint')!;
    expect(ladybirdQuestion(hinted)).toBe(whereClip);
    const other = allParts.find(part => part !== currentPart(game))!;
    const wrong = tap(game, 'approve', other)!;
    expect(ladybirdQuestion(wrong)).toBeUndefined();
    expect(ladybirdQuestion(settleLadybird(wrong)!)).toBe(whereClip);
  });

  it('ignores a command for another game or an older state', () => {
    const game = started(8);
    const command = { id: game.id, version: game.version, action: 'approve' as const, commandId: 'c' };
    expect(advanceLadybird(game, { ...command, id: 'other', part: currentPart(game) })).toBeUndefined();
    expect(advanceLadybird(game, { ...command, version: 0, part: currentPart(game) })).toBeUndefined();
    // A tap without a part says nothing.
    expect(advanceLadybird(game, command)).toBeUndefined();
  });

  it('accepts only valid states and commands', () => {
    const command = { id: 'g', commandId: 'c', version: 1, action: 'approve', part: 'foot' };
    expect(isLadybirdCommand(command)).toBe(true);
    expect(isLadybirdCommand({ ...command, part: 'tail' })).toBe(false);
    expect(isLadybirdCommand({ ...command, action: 'dance' })).toBe(false);
    expect(isLadybirdCommand({ ...command, hint: 'whole' })).toBe(true);
    expect(isLadybirdCommand({ ...command, hint: 'all' })).toBe(false);
    const game = newLadybird('g', seeded(1));
    expect(isLadybirdState({ ...game, plan: ['foot', 'tail', 'nose', 'head', 'hand'] })).toBe(false);
    // Three ladybirds, as the game had before, or one part twice.
    expect(isLadybirdState({ ...game, plan: game.plan.slice(0, 3) })).toBe(false);
    expect(isLadybirdState({ ...game, plan: [...game.plan.slice(0, 4), game.plan[0]] })).toBe(false);
    expect(isLadybirdState({ ...game, round: 5 })).toBe(true);
    expect(isLadybirdState({ ...game, round: 6 })).toBe(false);
    expect(isLadybirdState({ ...game, game: 'moves' })).toBe(false);
  });
});

describe('the lines of « Où est la coccinelle ? »', () => {
  it('has her answer with « le » and « la », and Milo’s with « mon » and « ma »', () => {
    for (const part of allParts) {
      expect(answer(part)).toBe(`Sur ${parts[part].name} !`);
      expect(narrationFor(answerClip(part)).text).toBe(answer(part));
      expect(ladybirdGameLines.milo[foundClip(part) as keyof typeof ladybirdGameLines.milo]).toContain(
        `Sur ${parts[part].mine} !`,
      );
      const mine = parts[part].mine;
      expect(ladybirdGameLines.milo[notClip(part) as keyof typeof ladybirdGameLines.milo]).toBe(
        `${mine[0].toUpperCase()}${mine.slice(1)} ? Non.`,
      );
    }
    expect(narrationFor(whereClip).text).toBe('Où est la coccinelle ?');
  });

  it('can show every line it says, and times each of Milo’s lines', () => {
    for (const clip of ladybirdGameClips()) expect(narrationFor(clip).text, clip).toBeTruthy();
    for (const part of allParts) {
      const found = lineTimes.found[part];
      const not = lineTimes.not[part];
      expect(found.word).toBeLessThan(found.seconds);
      expect(not.word).toBeLessThan(not.no);
      expect(not.no).toBeLessThan(not.seconds);
    }
  });

  // Fails until the game's new lines (`ladybirdGameLines`) are recorded and in the catalog:
  // it is the check that every clip the game plays is there, in the right voice.
  it('has every clip it plays recorded in its speaker’s voice, saying its line', () => {
    const clips = catalog.clips as unknown as Record<string, { voice: string; text: string }>;
    const voices = { milo: catalog.voice.name, narrator: catalog.narratorVoice.name };
    const problems: string[] = [];
    const lines = { ...ladybirdGameLines, narrator: { ...ladybirdGameLines.narrator } } as Record<
      'milo' | 'narrator',
      Record<string, string>
    >;
    lines.narrator['narrator-your-turn'] = 'À toi de parler !';
    for (const speaker of ['milo', 'narrator'] as const)
      for (const [clip, text] of Object.entries(lines[speaker])) {
        const recorded = clips[clip];
        if (!recorded) problems.push(`${clip}: not recorded`);
        else if (recorded.voice !== voices[speaker]) problems.push(`${clip}: in the voice ${recorded.voice}`);
        else if (recorded.text !== text) problems.push(`${clip}: says « ${recorded.text} », not « ${text} »`);
      }
    expect(new Set(Object.values(lines).flatMap(Object.keys))).toEqual(new Set(ladybirdGameClips()));
    expect(problems).toEqual([]);
  });
});
