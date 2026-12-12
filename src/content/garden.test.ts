import { describe as group, expect, it } from 'vitest';
import catalog from '../../public/audio/catalog.json';
import narratorCorpus from '../../scripts/narrator-corpus.json';
import gardenCorpus from '../../scripts/garden-corpus.json';
import mouseCorpus from '../../scripts/garden-mouse-corpus.json';
import {
  allMoves,
  cheerClip,
  describe,
  examples,
  isMoveTurn,
  knownMoves,
  makeMoveTurns,
  moveLevels,
  sayClip,
  sayText,
  speakingMoves,
} from './garden';
import { narrationFor } from './narration';
import { appleStory } from './gardenStory';
import {
  advanceMoves,
  currentMove,
  isMovesCommand,
  isMovesState,
  moveRounds,
  movesQuestion,
  newMoves,
  openMoves,
  settleMoves,
  type MovesState,
} from '../lib/liveMoves';
import { activityKey, activityState } from '../lib/progression';

// The narrator and the garden's clips arrive in one batch; until then their lines play
// without sound and these two checks wait.
const recorded = 'narratorVoice' in catalog;
// The « Je saute ! » lines and the two newest moves come in a second batch.
const secondBatch = 'garden-say-walk' in catalog.clips;
function seeded(seed: number) {
  let value = seed;
  return () => {
    value = (value * 16807) % 2147483647;
    return (value - 1) / 2147483646;
  };
}

group('garden listening game', () => {
  it('brings new moves at each level, until all seven are known', () => {
    expect(knownMoves('find')).toEqual(['walk', 'run', 'jump']);
    expect(knownMoves('give')).toEqual(['walk', 'run', 'jump', 'dance', 'sleep']);
    expect(new Set(knownMoves('mission'))).toEqual(new Set(allMoves));
    expect([moveLevels.find.cards, moveLevels.give.cards, moveLevels.mission.cards]).toEqual([2, 4, 4]);
  });

  it('shows one mover per turn, on every card, doing moves she knows', () => {
    for (const activity of ['find', 'give', 'mission'] as const)
      for (let seed = 1; seed < 30; seed++) {
        const turns = makeMoveTurns(activity, seeded(seed));
        const { cards, turns: count } = moveLevels[activity];
        expect(turns).toHaveLength(count);
        // Every known move is asked, Milo and the mouse take turns equally, and no move
        // comes twice in a row.
        expect(new Set(turns.map(turn => turn.move))).toEqual(new Set(knownMoves(activity)));
        expect(turns.filter(turn => turn.who === 'milo')).toHaveLength(count / 2);
        expect(turns.some((turn, i) => turn.move === turns[i - 1]?.move)).toBe(false);
        for (const turn of turns) {
          expect(isMoveTurn(turn)).toBe(true);
          expect(turn.choices).toHaveLength(cards);
          expect(new Set(turn.choices).size).toBe(cards);
          expect(turn.choices.every(move => knownMoves(activity).includes(move))).toBe(true);
        }
      }
  });

  it('does not resume turns saved by the earlier version', () => {
    const old = {
      id: 't',
      kind: 'describe',
      who: 'milo',
      move: 'jump',
      choices: [{ who: 'milo', move: 'jump' }],
    };
    expect(isMoveTurn(old)).toBe(false);
  });

  it('has each mover say every line in the first person, with the text on screen', () => {
    for (const move of allMoves)
      for (const who of ['milo', 'mouse'] as const) {
        const say = narrationFor(sayClip({ who, move }));
        expect(say.text).toBe(sayText({ who, move }));
        expect(say.text).toMatch(/^Je /);
        expect(narrationFor(cheerClip({ who, move })).text).toBe(`Oui ! ${say.text}`);
      }
    expect(examples(['walk', 'fall']).map(item => item.who)).toEqual(['milo', 'mouse']);
    expect(describe({ who: 'mouse', move: 'run' })).toBe('La souris court.');
  });

  it.runIf(secondBatch)('has every line recorded in its mover’s voice', () => {
    const clips = catalog.clips as unknown as Record<string, { voice: string; text: string }>;
    for (const [lines, voice] of [
      [gardenCorpus, catalog.voice.name],
      [mouseCorpus, catalog.mouseVoice.name],
    ] as const)
      for (const [clip, text] of Object.entries(lines)) {
        expect(clips[clip]?.voice, clip).toBe(voice);
        expect(clips[clip].text, clip).toBe(text);
      }
  });

  it('keeps the speaking game to the five moves with hints', () => {
    expect(speakingMoves).toEqual(['jump', 'dance', 'turn', 'run', 'sleep']);
  });

  it('stores its progress under the chapter’s own name', () => {
    expect(activityKey(3, 'find', 'understanding')).toBe('bouge:understanding:find');
    expect(activityState([], 3, 'find', 'understanding')).toBe('ready');
    expect(activityState([], 3, 'mission', 'speaking')).toBe('ready');
  });
});

group('« Que fait Milo ? »', () => {
  const tap = (
    state: MovesState,
    action: 'hint' | 'approve',
    move?: MovesState['plan'][number],
    hint?: 'starter' | 'whole',
  ) => advanceMoves(state, { id: state.id, version: state.version, action, commandId: 'c', move, hint });

  it('plans the five moves, each once, in an order of its own', () => {
    expect(moveRounds).toBe(5);
    const orders = new Set<string>();
    for (let seed = 1; seed < 30; seed++) {
      const game = newMoves('g', seeded(seed * 104729));
      expect(game.plan).toHaveLength(moveRounds);
      expect(new Set(game.plan)).toEqual(new Set(speakingMoves));
      expect(isMovesState(game)).toBe(true);
      orders.add(game.plan.join());
    }
    expect(orders.size).toBeGreaterThan(15);
    const game = newMoves('g', seeded(2));
    expect(isMovesState({ ...game, plan: game.plan.slice(0, 3) })).toBe(false);
    expect(isMovesState({ ...game, plan: [...game.plan.slice(0, 4), game.plan[0]] })).toBe(false);
    expect(isMovesState({ ...game, round: 5 })).toBe(true);
    expect(isMovesState({ ...game, round: 6 })).toBe(false);
  });

  it('replays the narrator’s question, not « À toi de parler ! » or a hint', () => {
    const opening = openMoves(newMoves('g', seeded(3)));
    expect(movesQuestion(opening)).toBeUndefined();
    const game = settleMoves(opening)!;
    expect(movesQuestion(game)).toBe('narrator-what');
    expect(movesQuestion(tap(game, 'hint')!)).toBe('narrator-what');
    expect(narrationFor('narrator-what').text).toBe('Que fait Milo ?');
  });

  it('gives the starter « Milo… », then the whole sentence', () => {
    const game = settleMoves(openMoves(newMoves('g', seeded(2))))!;
    const starter = tap(game, 'hint')!;
    expect(starter).toMatchObject({ hints: 1, model: 'narrator-milo-starter' });
    const whole = tap(starter, 'hint', 'dance')!;
    expect(whole).toMatchObject({ hints: 2, model: 'narrator-milo-dance' });
    expect(narrationFor('narrator-milo-dance').text).toBe('Milo danse.');
    // The parent can ask for either, in any order and again; the whole sentence is his
    // move's unless another is picked.
    const straight = tap(game, 'hint', undefined, 'whole')!;
    expect(straight).toMatchObject({ hints: 2, model: `narrator-milo-${currentMove(game)}` });
    expect(tap(straight, 'hint', undefined, 'starter')).toMatchObject({ model: 'narrator-milo-starter' });
    expect(tap(straight, 'hint', undefined, 'whole')).toMatchObject({ version: straight.version + 1 });
  });

  it('lets her try again after another move, and moves on after his', () => {
    const game = settleMoves(openMoves(newMoves('g', seeded(4))))!;
    const doing = currentMove(game);
    const other = game.plan.find(move => move !== doing)!;
    const wrong = tap(game, 'approve', other)!;
    expect(wrong).toMatchObject({ busy: 'wrong', said: other, round: 1 });
    const again = settleMoves(wrong)!;
    expect(again).toMatchObject({ busy: undefined, round: 1 });
    const right = tap(again, 'approve', doing)!;
    expect(right.busy).toBe('right');
    expect(settleMoves(right)).toMatchObject({ round: 2, busy: 'asking', hints: 0 });
  });

  it('finishes after five moves', () => {
    let game = settleMoves(openMoves(newMoves('g', seeded(6))))!;
    for (let round = 1; round <= moveRounds; round++) {
      game = settleMoves(tap(game, 'approve', currentMove(game))!)!;
      if (game.busy === 'asking') game = settleMoves(game)!;
    }
    expect(game.phase).toBe('finished');
  });

  it('accepts only valid commands', () => {
    expect(isMovesCommand({ id: 'g', commandId: 'c', version: 1, action: 'approve', move: 'run' })).toBe(
      true,
    );
    expect(isMovesCommand({ id: 'g', commandId: 'c', version: 1, action: 'approve', move: 'fly' })).toBe(
      false,
    );
  });
});

group('« La pomme est trop haute ! »', () => {
  it.runIf(recorded)('has a recording for every line, each in its speaker’s voice', () => {
    const clips = catalog.clips as unknown as Record<string, { voice: string }>;
    const voices = {
      'La conteuse': (catalog as { narratorVoice?: { name: string } }).narratorVoice?.name,
      Milo: catalog.voice.name,
      'La souris': catalog.mouseVoice.name,
    };
    for (const line of appleStory.pages.flatMap(page => page.lines)) {
      expect(line.audio, line.clip).toBe(line.clip);
      expect(narrationFor(line.clip).text).toBe(line.text);
      expect(clips[line.clip].voice, line.clip).toBe(voices[line.speaker]);
    }
  });
});

group('the narrator', () => {
  it.runIf(recorded)('has every line she models recorded in her own voice', () => {
    const voice = (catalog as { narratorVoice?: { name: string } }).narratorVoice?.name;
    expect(voice).toBeTruthy();
    expect(voice).not.toBe(catalog.voice.name);
    const clips = catalog.clips as unknown as Record<string, { voice: string; text: string }>;
    for (const [clip, text] of Object.entries(narratorCorpus)) {
      expect(clips[clip]?.voice, clip).toBe(voice);
      expect(clips[clip].text, clip).toBe(text);
    }
  });
});
