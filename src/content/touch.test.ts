import { describe, expect, it } from 'vitest';
import catalog from '../../public/audio/catalog.json';
import miloCorpus from '../../scripts/touch-corpus.json';
import mouseCorpus from '../../scripts/touch-mouse-corpus.json';
import allNarratorLines from '../../scripts/narrator-corpus.json';
import { chapters } from './chapters';
import { jacquesGameClips } from './jacquesGame';
import { narrationFor } from './narration';
import {
  afterGesture,
  gestureById,
  gestureIds,
  isTouchTurn,
  knownGestures,
  liftDown,
  liftUp,
  makeTouchTurns,
  meLine,
  oppositeOf,
  orderLine,
  touchAskClip,
  touchCheerClip,
  touchLabel,
  touchLevels,
  touchTitles,
} from './touch';
import { activityKey, activityState, touchCheckpoint } from '../lib/progression';
import type { LearningEvent } from '../lib/model';

// The lines are shown without sound until their clips are installed.
const recorded = 'touch-me-touch-nose' in catalog.clips;
const chapter = chapters.findIndex(each => each.id === 'jacques');
// The narrator's lines for this chapter, kept in her shared corpus.
const narratorCorpus = Object.fromEntries(
  Object.entries(allNarratorLines).filter(([clip]) =>
    ['narrator-jacques-', 'narrator-verb-', 'narrator-part-'].some(prefix => clip.startsWith(prefix)),
  ),
);
const corpora: Record<string, string> = { ...miloCorpus, ...mouseCorpus, ...narratorCorpus };
function seeded(seed: number) {
  let value = seed;
  return () => {
    value = (value * 16807) % 2147483647;
    return (value - 1) / 2147483646;
  };
}
const activities = ['find', 'give', 'mission'] as const;

describe('« Écoute bien ! »', () => {
  it('brings the four touches, then up and down, then mixes all thirteen', () => {
    expect(touchLevels.find.fresh).toEqual(['touch-head', 'touch-nose', 'touch-belly', 'touch-foot']);
    expect(touchLevels.give.fresh).toEqual([
      'raise-arms',
      'lower-arms',
      'raise-head',
      'lower-head',
      'raise-hand',
      'lower-hand',
    ]);
    expect(touchLevels.mission.fresh).toEqual([]);
    expect(knownGestures('mission')).toEqual(gestureIds);
    expect(gestureIds).toHaveLength(13);
    expect(activities.map(activity => touchLevels[activity].cards)).toEqual([2, 4, 4]);
    expect(activities.map(activity => touchLevels[activity].turns)).toEqual([6, 6, 8]);
    expect(touchTitles).toEqual({
      find: 'Touche ton nez !',
      give: 'Lève les bras !',
      mission: 'Tout le monde bouge !',
    });
  });

  it('asks every new gesture, on cards from what she knows, the opposite always among them', () => {
    for (const activity of activities)
      for (let seed = 1; seed < 40; seed++) {
        const turns = makeTouchTurns(activity, seeded(seed * 7919));
        const { cards, turns: count, fresh } = touchLevels[activity];
        expect(turns).toHaveLength(count);
        for (const id of fresh) expect(turns.map(turn => turn.target)).toContain(id);
        expect(turns.some((turn, i) => turn.target === turns[i - 1]?.target)).toBe(false);
        for (const turn of turns) {
          expect(isTouchTurn(turn)).toBe(true);
          expect(turn.choices).toHaveLength(cards);
          expect(new Set(turn.choices).size).toBe(cards);
          expect(turn.choices.every(id => knownGestures(activity).includes(id))).toBe(true);
          const opposite = oppositeOf(turn.target);
          if (opposite) expect(turn.choices).toContain(opposite);
        }
        if (activity === 'mission') {
          expect(new Set(turns.map(turn => turn.target)).size).toBe(count);
          // Half the turns are Milo's orders to the mouse, whose cards show her.
          const orders = turns.filter(turn => turn.order);
          expect(orders).toHaveLength(count / 2);
          expect(orders.every(turn => turn.who === 'mouse')).toBe(true);
          const said = turns.filter(turn => !turn.order);
          expect(said.filter(turn => turn.who === 'milo')).toHaveLength(count / 4);
        } else {
          expect(turns.some(turn => turn.order)).toBe(false);
          expect(turns.filter(turn => turn.who === 'milo')).toHaveLength(count / 2);
        }
      }
  });

  it('pairs each up with its down, and nothing else', () => {
    expect(oppositeOf('raise-arms')).toBe('lower-arms');
    expect(oppositeOf('lower-hand')).toBe('raise-hand');
    expect(oppositeOf('touch-nose')).toBeUndefined();
    expect(oppositeOf('jump')).toBeUndefined();
  });

  it('says each turn with a clip the chapter names, in the voice of the one who says it', () => {
    for (const id of gestureIds) {
      const gesture = gestureById(id)!;
      const milo = touchAskClip({ who: 'milo', target: id });
      const mouse = touchAskClip({ who: 'mouse', target: id });
      const order = touchAskClip({ who: 'mouse', target: id, order: true });
      expect(milo in miloCorpus).toBe(true);
      expect(mouse in mouseCorpus).toBe(true);
      expect(order in miloCorpus).toBe(true);
      expect(narrationFor(milo).text).toBe(meLine(gesture));
      expect(narrationFor(mouse).text).toBe(meLine(gesture));
      expect(narrationFor(order).text).toBe(orderLine(gesture));
      // After Milo's order, the mouse says what she does.
      expect(touchCheerClip({ who: 'mouse', target: id, order: true })).toBe(mouse);
    }
    expect(touchCheerClip({ who: 'milo', target: 'jump' })).toBe('bravo');
    expect(touchCheerClip({ who: 'mouse', target: 'jump' })).toBe('mouse-youpi');
    expect(narrationFor('bravo').text).toBeTruthy();
    expect(narrationFor('mouse-youpi').text).toBeTruthy();
    expect(touchLabel('mouse', 'touch-nose')).toBe('La souris : Je touche mon nez !');
  });

  it('plays in « Jacques a dit » only clips the chapter names, with their texts', () => {
    const clips = jacquesGameClips();
    expect(new Set(clips).size).toBe(clips.length);
    for (const clip of clips) {
      expect(clip in corpora || clip === 'narrator-your-turn', clip).toBe(true);
      expect(narrationFor(clip).text, clip).toBe(corpora[clip] ?? narrationFor(clip).text);
    }
    // Every line written for the chapter is used by one of its two games.
    const listening = gestureIds.flatMap(id => [
      touchAskClip({ who: 'milo', target: id }),
      touchAskClip({ who: 'mouse', target: id }),
      touchAskClip({ who: 'mouse', target: id, order: true }),
    ]);
    for (const clip of Object.keys(corpora)) expect([...clips, ...listening], clip).toContain(clip);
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
    for (const [clip, text] of Object.entries(narratorCorpus)) expect(clips[clip]?.text, clip).toBe(text);
  });

  it('is open with its two games, and stores its progress under the chapter’s own name', () => {
    expect(chapters[chapter].available).toBe(true);
    expect(chapters[chapter].summary).toBe('2 jeux');
    expect(chapters[chapter].story).toBeUndefined();
    expect(chapters[chapter].listening?.title).toBe('Écoute bien !');
    expect(activityKey(chapter, 'find', 'understanding')).toBe('jacques:understanding:find');
    expect(activityState([], chapter, 'find', 'understanding')).toBe('ready');
    expect(activityState([], chapter, 'give', 'understanding')).toBe('locked');
  });

  it('resumes a level from its saved turns, unless they are not touch turns of that level', () => {
    const turns = makeTouchTurns('find', seeded(3));
    const saved = (touchTurns: unknown): LearningEvent[] => [
      {
        id: 'e',
        profileId: 'p',
        ownerId: null,
        createdAt: '2026-12-08T10:00:00Z',
        synced: false,
        payload: {
          kind: 'engagement',
          contentId: 'jacques:understanding:find',
          sessionId: 's',
          event: 'activity_checkpoint',
          completedTurns: 2,
          touchTurns: touchTurns as typeof turns,
        },
      },
    ];
    expect(touchCheckpoint(saved(turns), chapter, 'find')).toEqual({ trials: turns, completedTurns: 2 });
    expect(activityState(saved(turns), chapter, 'find', 'understanding')).toBe('resume');
    const later = turns.map(turn => ({ ...turn, choices: [turn.target, 'raise-arms'] }));
    expect(touchCheckpoint(saved(later), chapter, 'find')).toBeUndefined();
    expect(
      touchCheckpoint(saved([{ id: 't', who: 'milo', move: 'jump', choices: ['jump'] }]), chapter, 'find'),
    ).toBeUndefined();
    // An order is only ever given to the mouse.
    expect(isTouchTurn({ ...turns[0], who: 'milo', order: true })).toBe(false);
    expect(isTouchTurn({ ...turns[0], who: 'mouse', order: true })).toBe(true);
  });
});

describe('what Milo and the mouse hold up', () => {
  it('keeps what is raised until it is lowered', () => {
    expect(liftUp([], 'arms')).toEqual(['arms']);
    expect(liftUp(['arms'], 'head')).toEqual(['arms', 'head']);
    expect(liftDown(['arms', 'head'], 'arms')).toEqual(['head']);
    // The hand is already up with both arms; lowering it leaves the other one up.
    expect(liftUp(['arms'], 'hand')).toEqual(['arms']);
    expect(liftDown(['arms'], 'hand')).toEqual(['other']);
    expect(liftUp(['other'], 'hand')).toEqual(['arms']);
    expect(liftDown(['other'], 'arms')).toEqual([]);
    expect(liftUp(['hand', 'head'], 'arms')).toEqual(['head', 'arms']);
    // Lowering what is not up changes nothing.
    expect(liftDown([], 'head')).toEqual([]);
  });

  it('brings the arms down for a touch, and everything for a jump, a dance or a turn', () => {
    expect(afterGesture(['arms', 'head'], 'touch-nose')).toEqual(['head']);
    for (const id of ['jump', 'dance', 'turn']) expect(afterGesture(['arms', 'head'], id)).toEqual([]);
    expect(afterGesture([], 'raise-head')).toEqual(['head']);
    expect(afterGesture(['head'], 'lower-head')).toEqual([]);
  });
});
