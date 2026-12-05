import { describe, expect, it } from 'vitest';
import catalog from '../../public/audio/catalog.json';
import miloCorpus from '../../scripts/body-corpus.json';
import mouseCorpus from '../../scripts/body-mouse-corpus.json';
import {
  allParts,
  askClip,
  foundClip,
  isPartTurn,
  knownParts,
  makePartTurns,
  partLabel,
  partLevels,
  partLines,
  parts,
  showClip,
} from './body';
import { takeTurns } from './cardTurns';
import { chapters } from './chapters';
import { narrationFor } from './narration';
import { activityKey, activityState, partCheckpoint } from '../lib/progression';
import type { LearningEvent } from '../lib/model';

// The lines are shown without sound until their clips are installed.
const recorded = 'body-ask-head' in catalog.clips;
const chapter = chapters.findIndex(each => each.id === 'corps');
function seeded(seed: number) {
  let value = seed;
  return () => {
    value = (value * 16807) % 2147483647;
    return (value - 1) / 2147483646;
  };
}

describe('« Où est mon nez ? »', () => {
  it('brings three parts, then two, then mixes all five', () => {
    expect(knownParts('find')).toEqual(['head', 'hand', 'foot']);
    expect(knownParts('give')).toEqual(['head', 'hand', 'foot', 'nose', 'belly']);
    expect(partLevels.mission.fresh).toEqual([]);
    expect(new Set(knownParts('mission'))).toEqual(new Set(allParts));
    expect([partLevels.find.cards, partLevels.give.cards, partLevels.mission.cards]).toEqual([2, 4, 4]);
  });

  it('asks every part she knows, on cards that all show the one who speaks', () => {
    for (const activity of ['find', 'give', 'mission'] as const)
      for (let seed = 1; seed < 30; seed++) {
        const turns = makePartTurns(activity, seeded(seed));
        const { cards, turns: count } = partLevels[activity];
        expect(turns).toHaveLength(count);
        expect(new Set(turns.map(turn => turn.target))).toEqual(new Set(knownParts(activity)));
        expect(turns.filter(turn => turn.who === 'milo')).toHaveLength(count / 2);
        expect(turns.some((turn, i) => turn.target === turns[i - 1]?.target)).toBe(false);
        for (const turn of turns) {
          expect(isPartTurn(turn)).toBe(true);
          expect(turn.choices).toHaveLength(cards);
          expect(new Set(turn.choices).size).toBe(cards);
          expect(turn.choices.every(part => knownParts(activity).includes(part))).toBe(true);
        }
      }
  });

  it('has Milo and the mouse say each part with « mon » or « ma »', () => {
    for (const part of allParts)
      for (const who of ['milo', 'mouse'] as const) {
        const { mine, name } = parts[part];
        expect(mine).toBe(name.replace(/^le /, 'mon ').replace(/^la /, 'ma '));
        expect(narrationFor(askClip({ who, part })).text).toBe(`Où est ${mine} ?`);
        expect(narrationFor(showClip({ who, part })).text).toBe(`C’est ${mine} !`);
        expect(narrationFor(foundClip({ who, part })).text).toBe(`Oui ! C’est ${mine} !`);
        expect(partLines.ask(part)).toBe(`Où est ${mine} ?`);
      }
    expect(Object.keys(miloCorpus)).toHaveLength(15);
    expect(Object.keys(mouseCorpus)).toHaveLength(15);
    expect(partLabel('mouse', 'nose')).toBe('La souris : le nez');
    expect(takeTurns(['head', 'hand', 'foot']).map(each => each.who)).toEqual(['milo', 'mouse', 'milo']);
  });

  it.runIf(recorded)('has every line recorded in its speaker’s voice', () => {
    const clips = catalog.clips as unknown as Record<string, { voice: string; text: string }>;
    for (const [lines, voice] of [
      [miloCorpus, catalog.voice.name],
      [mouseCorpus, catalog.mouseVoice.name],
    ] as const)
      for (const [clip, text] of Object.entries(lines)) {
        expect(clips[clip]?.voice, clip).toBe(voice);
        expect(clips[clip].text, clip).toBe(text);
      }
  });

  it('is open, and stores its progress under the chapter’s own name', () => {
    expect(chapters[chapter].available).toBe(true);
    expect(activityKey(chapter, 'find', 'understanding')).toBe('corps:understanding:find');
    expect(activityState([], chapter, 'find', 'understanding')).toBe('ready');
    expect(activityState([], chapter, 'give', 'understanding')).toBe('locked');
  });

  it('resumes a level from its saved turns, unless they are not body turns', () => {
    const turns = makePartTurns('find', seeded(3));
    const saved = (partTurns: unknown): LearningEvent[] => [
      {
        id: 'e',
        profileId: 'p',
        ownerId: null,
        createdAt: '2026-12-05T10:00:00Z',
        synced: false,
        payload: {
          kind: 'engagement',
          contentId: 'corps:understanding:find',
          sessionId: 's',
          event: 'activity_checkpoint',
          completedTurns: 2,
          partTurns: partTurns as typeof turns,
        },
      },
    ];
    expect(partCheckpoint(saved(turns), chapter, 'find')).toEqual({ trials: turns, completedTurns: 2 });
    expect(activityState(saved(turns), chapter, 'find', 'understanding')).toBe('resume');
    // A part from the next level, or a turn of another game, is not resumed.
    const later = turns.map(turn => ({ ...turn, choices: [turn.target, 'nose'] }));
    expect(partCheckpoint(saved(later), chapter, 'find')).toBeUndefined();
    expect(
      partCheckpoint(saved([{ id: 't', who: 'milo', move: 'jump', choices: ['jump'] }]), chapter, 'find'),
    ).toBeUndefined();
  });
});
