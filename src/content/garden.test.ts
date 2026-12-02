import { describe as group, expect, it } from 'vitest';
import catalog from '../../public/audio/catalog.json';
import narratorCorpus from '../../scripts/narrator-corpus.json';
import { allMoves, chosenRight, describe, makeMoveTurns, promptClip, promptText } from './garden';
import { narrationFor } from './narration';
import { nightStory } from './gardenStory';
import {
  advanceMoves,
  currentMove,
  isMovesCommand,
  isMovesState,
  moveRounds,
  newMoves,
  openMoves,
  settleMoves,
  type MovesState,
} from '../lib/liveMoves';
import { activityKey, activityState } from '../lib/progression';

// The narrator and the garden's clips arrive in one batch; until then their lines play
// without sound and these two checks wait.
const recorded = 'narratorVoice' in catalog;

function seeded(seed: number) {
  let value = seed;
  return () => {
    value = (value * 16807) % 2147483647;
    return (value - 1) / 2147483646;
  };
}

group('garden listening game', () => {
  it('gives orders with two pictures in stage 1, covering every move', () => {
    const turns = makeMoveTurns('find', seeded(3));
    expect(turns).toHaveLength(6);
    expect(new Set(turns.map(turn => turn.move))).toEqual(new Set(allMoves));
    for (const turn of turns) {
      expect(turn.kind).toBe('command');
      expect(turn.choices).toHaveLength(2);
      expect(turn.choices.filter(choice => chosenRight(turn, choice))).toHaveLength(1);
    }
  });

  it('needs both who and what in stage 2', () => {
    for (let seed = 1; seed < 40; seed++) {
      const turns = makeMoveTurns('give', seeded(seed));
      expect(turns.filter(turn => turn.who === 'milo')).toHaveLength(3);
      for (const turn of turns) {
        expect(turn.choices).toHaveLength(4);
        // The right mover appears doing another move, and the right move is done by the other one.
        expect(turn.choices.some(choice => choice.who === turn.who && choice.move !== turn.move)).toBe(true);
        expect(turn.choices.some(choice => choice.who !== turn.who && choice.move === turn.move)).toBe(true);
        expect(turn.choices.filter(choice => chosenRight(turn, choice))).toHaveLength(1);
      }
    }
  });

  it('mixes orders and sentences in stage 3', () => {
    const turns = makeMoveTurns('mission', seeded(9));
    expect(turns.filter(turn => turn.kind === 'command')).toHaveLength(4);
    expect(turns.filter(turn => turn.kind === 'describe')).toHaveLength(4);
  });

  it('says every prompt in the narrator’s voice, with the text on screen', () => {
    for (const activity of ['find', 'give', 'mission'] as const)
      for (const turn of makeMoveTurns(activity, seeded(5))) {
        expect(promptClip(turn)).toMatch(/^narrator-/);
        expect(narrationFor(promptClip(turn)).text).toBe(promptText(turn));
      }
    expect(describe({ who: 'mouse', move: 'run' })).toBe('La souris court.');
  });

  it('stores its progress under the chapter’s own name', () => {
    expect(activityKey(3, 'find', 'understanding')).toBe('bouge:understanding:find');
    expect(activityState([], 3, 'find', 'understanding')).toBe('ready');
    expect(activityState([], 3, 'mission', 'speaking')).toBe('ready');
  });
});

group('« Que fait Milo ? »', () => {
  const tap = (state: MovesState, action: 'hint' | 'approve', move?: MovesState['plan'][number]) =>
    advanceMoves(state, { id: state.id, version: state.version, action, commandId: 'c', move });

  it('plans three different moves', () => {
    const game = newMoves('g', seeded(2));
    expect(new Set(game.plan).size).toBe(moveRounds);
    expect(isMovesState(game)).toBe(true);
  });

  it('gives the starter « Milo… », then the whole sentence', () => {
    const game = settleMoves(openMoves(newMoves('g', seeded(2))))!;
    const starter = tap(game, 'hint')!;
    expect(starter).toMatchObject({ hints: 1, model: 'narrator-milo-starter' });
    expect(tap(starter, 'hint')).toBeUndefined();
    const whole = tap(starter, 'hint', 'dance')!;
    expect(whole).toMatchObject({ hints: 2, model: 'narrator-milo-dance' });
    expect(narrationFor('narrator-milo-dance').text).toBe('Milo danse.');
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

  it('finishes after three moves', () => {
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

group('« Dors, petite souris ! »', () => {
  it.runIf(recorded)('has a recording for every line, each in its speaker’s voice', () => {
    const clips = catalog.clips as unknown as Record<string, { voice: string }>;
    const voices = {
      'La conteuse': (catalog as { narratorVoice?: { name: string } }).narratorVoice?.name,
      Milo: catalog.voice.name,
      'La souris': catalog.mouseVoice.name,
    };
    for (const line of nightStory.pages.flatMap(page => page.lines)) {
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
