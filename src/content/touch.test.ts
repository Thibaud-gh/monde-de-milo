import { describe, expect, it } from 'vitest';
import catalog from '../../public/audio/catalog.json';
import miloCorpus from '../../scripts/touch-corpus.json';
import mouseCorpus from '../../scripts/touch-mouse-corpus.json';
import allNarratorLines from '../../scripts/narrator-corpus.json';
import { chapters } from './chapters';
import { jacquesGameClips, reminderWords } from './jacquesGame';
import { narrationFor } from './narration';
import {
  afterGesture,
  bodyGestures,
  gestureById,
  gestureId,
  gestureIds,
  isTouchTurn,
  jacquesTouches,
  kindOf,
  knownGestures,
  liftDown,
  liftUp,
  makeTouchTurns,
  meLine,
  oppositeOf,
  orderLine,
  touchAskClip,
  touchCheerClip,
  touchClips,
  touchLabel,
  touchLevels,
  touchTexts,
  touchTitles,
  verbs,
} from './touch';
import { activityKey, activityState, touchCheckpoint } from '../lib/progression';
import type { LearningEvent } from '../lib/model';

// The lines are shown without sound until their clips are installed.
const recorded = 'touch-me-touch-nose' in catalog.clips;
const allRecorded = 'mouse-touch-order-pull-tongue' in catalog.clips;
const chapter = chapters.findIndex(each => each.id === 'jacques');
// The narrator's lines for this chapter, kept in her shared corpus.
const narratorCorpus = Object.fromEntries(
  Object.entries(allNarratorLines).filter(([clip]) =>
    ['narrator-jacques-', 'narrator-verb-', 'narrator-part-'].some(prefix => clip.startsWith(prefix)),
  ),
);
const corpora: Record<string, string> = { ...miloCorpus, ...mouseCorpus, ...narratorCorpus };
const texts = touchTexts();
const bodyIds = bodyGestures.map(gestureId);
function seeded(seed: number) {
  let value = seed;
  return () => {
    value = (value * 16807) % 2147483647;
    return (value - 1) / 2147483646;
  };
}
const activities = ['find', 'give', 'mission'] as const;

// The fifteen gestures of the listening game's cards, which the five touches of « Jacques a
// dit » alone leave as they were.
const cardIds = [
  'touch-head',
  'touch-nose',
  'touch-belly',
  'touch-foot',
  'raise-arms',
  'lower-arms',
  'raise-head',
  'lower-head',
  'raise-hand',
  'lower-hand',
  'open-eyes',
  'close-eyes',
  'open-mouth',
  'close-mouth',
  'pull-tongue',
];
const newTouches = ['touch-arms', 'touch-hand', 'touch-eyes', 'touch-mouth', 'touch-tongue'];

describe('the language of garden chapter 3', () => {
  it('has twenty-six gestures: the nine touches, up and down, the face, then the six moves of chapter 1', () => {
    expect(gestureIds).toEqual([
      'touch-head',
      'touch-nose',
      'touch-belly',
      'touch-foot',
      'touch-arms',
      'touch-hand',
      'touch-eyes',
      'touch-mouth',
      'touch-tongue',
      'raise-arms',
      'lower-arms',
      'raise-head',
      'lower-head',
      'raise-hand',
      'lower-hand',
      'open-eyes',
      'close-eyes',
      'open-mouth',
      'close-mouth',
      'pull-tongue',
      'jump',
      'dance',
      'turn',
      'run',
      'sleep',
      'walk',
    ]);
    expect(gestureIds.map(kindOf).filter(kind => kind === 'touch')).toHaveLength(9);
    expect(gestureIds.map(kindOf).filter(kind => kind === 'lift')).toHaveLength(6);
    expect(gestureIds.map(kindOf).filter(kind => kind === 'face')).toHaveLength(5);
    expect(gestureIds.map(kindOf).filter(kind => kind === 'move')).toHaveLength(6);
  });

  it('lists each kind together, so that the dashboard prints each heading once', () => {
    const kinds = gestureIds.map(kindOf);
    const runs = kinds.filter((kind, i) => kind !== kinds[i - 1]);
    expect(runs).toEqual(['touch', 'lift', 'face', 'move']);
  });

  it('touches the other five body words in « Jacques a dit » only', () => {
    expect(jacquesTouches.map(gestureId)).toEqual(newTouches);
    const say = (id: string) => [orderLine(gestureById(id)!), meLine(gestureById(id)!)];
    expect(say('touch-arms')).toEqual(['Touche tes bras !', 'Je touche mes bras !']);
    expect(say('touch-hand')).toEqual(['Touche ta main !', 'Je touche ma main !']);
    expect(say('touch-eyes')).toEqual(['Touche tes yeux !', 'Je touche mes yeux !']);
    expect(say('touch-mouth')).toEqual(['Touche ta bouche !', 'Je touche ma bouche !']);
    expect(say('touch-tongue')).toEqual(['Touche ta langue !', 'Je touche ma langue !']);
    for (const id of newTouches) {
      const gesture = gestureById(id)!;
      expect(kindOf(id), id).toBe('touch');
      expect(touchClips.miloMe(gesture)).toBe(`touch-me-${id}`);
      expect(touchClips.mouseMe(gesture)).toBe(`mouse-touch-me-${id}`);
      expect(touchClips.jacques(gesture)).toBe(`narrator-jacques-${id}`);
      expect(texts[`touch-me-${id}`]).toBe(meLine(gesture));
      expect(texts[`mouse-touch-me-${id}`]).toBe(meLine(gesture));
      expect(texts[`narrator-jacques-${id}`]).toBe(`Jacques a dit : t${orderLine(gesture).slice(1)}`);
      // In the corpora, to be recorded; never an order of the listening game.
      expect(miloCorpus, id).toHaveProperty([`touch-me-${id}`], meLine(gesture));
      expect(mouseCorpus, id).toHaveProperty([`mouse-touch-me-${id}`], meLine(gesture));
      expect(narratorCorpus, id).toHaveProperty([`narrator-jacques-${id}`], texts[`narrator-jacques-${id}`]);
      expect(texts).not.toHaveProperty([touchClips.miloOrder(gesture)]);
      expect(texts).not.toHaveProperty([touchClips.mouseOrder(gesture)]);
      expect(jacquesGameClips()).toEqual(
        expect.arrayContaining([`touch-me-${id}`, `mouse-touch-me-${id}`, `narrator-jacques-${id}`]),
      );
    }
    expect(texts['narrator-jacques-touch-eyes']).toBe('Jacques a dit : touche tes yeux !');
  });

  it('says each one as an order and as « Je… », « J’ouvre » elided', () => {
    const say = (id: string) => [orderLine(gestureById(id)!), meLine(gestureById(id)!)];
    expect(say('open-eyes')).toEqual(['Ouvre les yeux !', 'J’ouvre les yeux !']);
    expect(say('close-eyes')).toEqual(['Ferme les yeux !', 'Je ferme les yeux !']);
    expect(say('open-mouth')).toEqual(['Ouvre la bouche !', 'J’ouvre la bouche !']);
    expect(say('close-mouth')).toEqual(['Ferme la bouche !', 'Je ferme la bouche !']);
    expect(say('pull-tongue')).toEqual(['Tire la langue !', 'Je tire la langue !']);
    expect(say('run')).toEqual(['Cours !', 'Je cours !']);
    expect(say('sleep')).toEqual(['Dors !', 'Je dors !']);
    expect(say('walk')).toEqual(['Marche !', 'Je marche !']);
    expect(say('touch-nose')).toEqual(['Touche ton nez !', 'Je touche mon nez !']);
  });

  it('names its clips as the corpora do, with the same texts', () => {
    const gesture = gestureById('pull-tongue')!;
    expect(touchClips.miloOrder(gesture)).toBe('touch-order-pull-tongue');
    expect(touchClips.mouseOrder(gesture)).toBe('mouse-touch-order-pull-tongue');
    expect(touchClips.miloMe(gesture)).toBe('touch-me-pull-tongue');
    expect(touchClips.mouseMe(gesture)).toBe('mouse-touch-me-pull-tongue');
    expect(touchClips.jacques(gesture)).toBe('narrator-jacques-pull-tongue');
    expect(texts['narrator-verb-open']).toBe('Ouvre !');
    expect(texts['narrator-part-tongue']).toBe('la langue');
    // Every line already in a corpus says what the chapter writes.
    for (const [clip, text] of Object.entries(corpora))
      if (clip in texts) expect(text, clip).toBe(texts[clip]);
    // A line not in a corpus yet is shown with its text.
    for (const [clip, text] of Object.entries(texts))
      expect(narrationFor(clip).text, clip).toBe(corpora[clip] ?? text);
  });
});

describe('« Écoute bien ! »', () => {
  it('shows the same fifteen gestures as before « Jacques a dit » touched every body word', () => {
    expect(bodyIds).toEqual(cardIds);
    for (const activity of activities) {
      expect(knownGestures(activity).some(id => newTouches.includes(id))).toBe(false);
      for (let seed = 1; seed < 20; seed++)
        for (const turn of makeTouchTurns(activity, seeded(seed * 104729)))
          expect([turn.target, ...turn.choices].every(id => cardIds.includes(id))).toBe(true);
    }
  });

  it('brings ten gestures, then the five of the face, then mixes all fifteen', () => {
    expect(touchLevels.find.fresh).toEqual(bodyIds.slice(0, 10));
    expect(touchLevels.give.fresh).toEqual([
      'open-eyes',
      'close-eyes',
      'open-mouth',
      'close-mouth',
      'pull-tongue',
    ]);
    expect(touchLevels.mission.fresh).toEqual([]);
    expect(knownGestures('find')).toEqual(bodyIds.slice(0, 10));
    expect(knownGestures('give')).toEqual(bodyIds);
    expect(knownGestures('mission')).toEqual(bodyIds);
    expect(activities.map(activity => touchLevels[activity].cards)).toEqual([4, 4, 4]);
    expect(activities.map(activity => touchLevels[activity].turns)).toEqual([10, 8, 10]);
    expect(touchTitles).toEqual({
      find: 'Touche ton nez !',
      give: 'Tire la langue !',
      mission: 'Tout le monde bouge !',
    });
  });

  it('has Milo and the mouse give each other orders, in turn, on cards that show the one told', () => {
    for (const activity of activities)
      for (let seed = 1; seed < 40; seed++) {
        const turns = makeTouchTurns(activity, seeded(seed * 7919));
        const { cards, turns: count, fresh } = touchLevels[activity];
        expect(turns).toHaveLength(count);
        for (const id of fresh) expect(turns.map(turn => turn.target)).toContain(id);
        expect(turns.some((turn, i) => turn.target === turns[i - 1]?.target)).toBe(false);
        // Milo tells the mouse first, then she tells him.
        expect(turns.map(turn => turn.who)).toEqual(turns.map((_, i) => (i % 2 === 0 ? 'mouse' : 'milo')));
        for (const turn of turns) {
          expect(isTouchTurn(turn)).toBe(true);
          expect(turn.order).toBe(true);
          expect(turn.choices).toHaveLength(cards);
          expect(new Set(turn.choices).size).toBe(cards);
          expect(turn.choices.every(id => knownGestures(activity).includes(id))).toBe(true);
          expect(turn.choices.some(id => kindOf(id) === 'move')).toBe(false);
          const opposite = oppositeOf(turn.target);
          if (opposite && knownGestures(activity).includes(opposite))
            expect(turn.choices).toContain(opposite);
        }
        if (activity === 'mission') expect(new Set(turns.map(turn => turn.target)).size).toBe(count);
      }
  });

  it('pairs up with down, and open with close', () => {
    expect(oppositeOf('raise-arms')).toBe('lower-arms');
    expect(oppositeOf('lower-hand')).toBe('raise-hand');
    expect(oppositeOf('open-eyes')).toBe('close-eyes');
    expect(oppositeOf('close-mouth')).toBe('open-mouth');
    expect(oppositeOf('pull-tongue')).toBeUndefined();
    expect(oppositeOf('touch-nose')).toBeUndefined();
    expect(oppositeOf('jump')).toBeUndefined();
  });

  it('has the other one give the order, and the one told say what they do', () => {
    for (const id of bodyIds) {
      const gesture = gestureById(id)!;
      // The mouse is shown: Milo gives the order; then she says what she does.
      expect(touchAskClip({ who: 'mouse', target: id, order: true })).toBe(touchClips.miloOrder(gesture));
      expect(touchCheerClip({ who: 'mouse', target: id, order: true })).toBe(touchClips.mouseMe(gesture));
      expect(touchAskClip({ who: 'milo', target: id, order: true })).toBe(touchClips.mouseOrder(gesture));
      expect(touchCheerClip({ who: 'milo', target: id, order: true })).toBe(touchClips.miloMe(gesture));
      expect(narrationFor(touchAskClip({ who: 'milo', target: id, order: true })).text).toBe(
        orderLine(gesture),
      );
      expect(narrationFor(touchCheerClip({ who: 'milo', target: id })).text).toBe(meLine(gesture));
    }
    expect(touchLabel('mouse', 'touch-nose')).toBe('La souris : Je touche mon nez !');
  });

  it('is open with its two games and its story, and stores its progress under the chapter’s own name', () => {
    expect(chapters[chapter].available).toBe(true);
    expect(chapters[chapter].summary).toBe('2 jeux · 1 histoire');
    expect(chapters[chapter].story?.title).toBe('Hic !');
    expect(chapters[chapter].listening?.title).toBe('Écoute bien !');
    expect(activityKey(chapter, 'find', 'understanding')).toBe('jacques:understanding:find');
    expect(activityState([], chapter, 'find', 'understanding')).toBe('ready');
    expect(activityState([], chapter, 'give', 'understanding')).toBe('locked');
  });

  it('resumes a level from its saved turns, unless they are not order turns of that level', () => {
    const turns = makeTouchTurns('find', seeded(3));
    const saved = (touchTurns: unknown): LearningEvent[] => [
      {
        id: 'e',
        profileId: 'p',
        ownerId: null,
        createdAt: '2026-12-09T10:00:00Z',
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
    // A gesture of the next level, a turn of the first version (no order), or of another game.
    const later = turns.map(turn => ({ ...turn, choices: [turn.target, 'open-eyes'] }));
    expect(touchCheckpoint(saved(later), chapter, 'find')).toBeUndefined();
    const first = turns.map(turn => ({ ...turn, order: undefined }));
    expect(touchCheckpoint(saved(first), chapter, 'find')).toBeUndefined();
    expect(
      touchCheckpoint(saved([{ id: 't', who: 'milo', move: 'jump', choices: ['jump'] }]), chapter, 'find'),
    ).toBeUndefined();
  });

  it.runIf(recorded)('has the first lines recorded in their speaker’s voice', () => {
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

  it.runIf(allRecorded)('has every clip the two games play recorded, with its text', () => {
    const clips = catalog.clips as unknown as Record<string, { text: string }>;
    for (const [clip, text] of Object.entries(texts)) expect(clips[clip]?.text, clip).toBe(text);
  });
});

describe('« Jacques a dit »', () => {
  it('plays only clips the chapter names', () => {
    const clips = jacquesGameClips();
    expect(new Set(clips).size).toBe(clips.length);
    for (const clip of clips) expect(clip in texts || clip === 'narrator-your-turn', clip).toBe(true);
    expect(reminderWords.verbs).toEqual(Object.keys(verbs));
    expect(reminderWords.verbs).toHaveLength(12);
    expect(reminderWords.parts).toHaveLength(9);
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

  it('brings the arms down for a touch, keeps them for the face, and drops all for a move', () => {
    expect(afterGesture(['arms', 'head'], 'touch-nose')).toEqual(['head']);
    for (const id of newTouches) {
      expect(afterGesture(['arms', 'head'], id), id).toEqual(['head']);
      expect(afterGesture(['other', 'hand'], id), id).toEqual([]);
    }
    for (const id of ['open-eyes', 'close-mouth', 'pull-tongue'])
      expect(afterGesture(['arms', 'head'], id)).toEqual(['arms', 'head']);
    for (const id of ['jump', 'dance', 'turn', 'run', 'sleep', 'walk'])
      expect(afterGesture(['arms', 'head'], id)).toEqual([]);
    expect(afterGesture([], 'raise-head')).toEqual(['head']);
    expect(afterGesture(['head'], 'lower-head')).toEqual([]);
  });
});
