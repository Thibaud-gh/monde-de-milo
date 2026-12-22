import { describe, expect, it } from 'vitest';
import catalog from '../../public/audio/catalog.json';
import miloCorpus from '../../scripts/picnic-corpus.json';
import mouseCorpus from '../../scripts/picnic-mouse-corpus.json';
import { chapters } from './chapters';
import { narrationFor } from './narration';
import {
  doPicnics,
  isPicnicId,
  isPicnicTurn,
  knownPicnics,
  makePicnicTurns,
  onLine,
  onPicnics,
  picnicAskClip,
  picnicById,
  picnicCheerClip,
  picnicChoices,
  picnicExamples,
  picnicId,
  picnicLabel,
  picnicLevels,
  picnicMeLine,
  picnicOrderLine,
  picnicReplyClip,
  picnicTexts,
  picnicTitles,
  picnics,
  yesLine,
  type Picnic,
} from './picnic';
import { activityKey, activityState, picnicCheckpoint } from '../lib/progression';
import type { LearningEvent } from '../lib/model';

// The lines are shown without sound until their clips are installed.
const recorded = 'picnic-on-apple-head' in catalog.clips;
const chapter = chapters.findIndex(each => each.id === 'pique-nique');
function seeded(seed: number) {
  let value = seed;
  return () => {
    value = (value * 16807) % 2147483647;
    return (value - 1) / 2147483646;
  };
}
const seeds = [1, 2, 3, 5, 8, 13, 21, 34, 55, 89];
const count = <T>(list: T[]) => {
  const counts = new Map<T, number>();
  for (const each of list) counts.set(each, (counts.get(each) ?? 0) + 1);
  return counts;
};
const shown = (ids: string[]) => ids.map(id => picnicById(id)!);
const ons = (list: Picnic[]) => list.filter(each => each.kind === 'on');
const dos = (list: Picnic[]) => list.filter(each => each.kind === 'do');

describe('the language of garden chapter 4', () => {
  it('has sixteen foods on a part and eighteen things done with a food or a drink', () => {
    expect(onPicnics).toHaveLength(16);
    expect(doPicnics).toHaveLength(18);
    expect(new Set(picnics.map(picnicId)).size).toBe(34);
    expect(picnicId(onPicnics[0])).toBe('on-apple-head');
    expect(doPicnics.map(picnicId).slice(-3)).toEqual(['eat-cheese', 'drink-milk', 'drink-water']);
    expect(isPicnicId('raise-bread')).toBe(true);
    // The drinks are only drunk, and nothing rests on a tummy.
    for (const id of ['raise-milk', 'eat-water', 'drink-apple', 'on-milk-head', 'on-apple-belly', 7])
      expect(isPicnicId(id), String(id)).toBe(false);
  });

  it('says its lines with the café’s articles and the garden’s verbs', () => {
    expect(onLine('apple', 'head')).toBe('J’ai une pomme sur la tête !');
    expect(onLine('banana', 'nose')).toBe('J’ai une banane sur le nez !');
    expect(onLine('bread', 'hand')).toBe('J’ai du pain sur la main !');
    expect(onLine('cheese', 'foot')).toBe('J’ai du fromage sur le pied !');
    expect(yesLine('nose')).toBe('Oui ! Sur le nez !');
    expect([picnicOrderLine('touch', 'apple'), picnicMeLine('touch', 'apple')]).toEqual([
      'Touche la pomme !',
      'Je touche la pomme !',
    ]);
    expect([picnicOrderLine('raise', 'bread'), picnicMeLine('raise', 'bread')]).toEqual([
      'Lève le pain !',
      'Je lève le pain !',
    ]);
    expect([picnicOrderLine('lower', 'cheese'), picnicMeLine('lower', 'cheese')]).toEqual([
      'Baisse le fromage !',
      'Je baisse le fromage !',
    ]);
    expect([picnicOrderLine('eat', 'banana'), picnicMeLine('eat', 'banana')]).toEqual([
      'Mange la banane !',
      'Je mange la banane !',
    ]);
    expect([picnicOrderLine('drink', 'water'), picnicMeLine('drink', 'milk')]).toEqual([
      'Bois l’eau !',
      'Je bois le lait !',
    ]);
  });

  it('writes the recording corpora, one for each voice, with nothing else in them', () => {
    expect(miloCorpus).toEqual(picnicTexts('milo'));
    expect(mouseCorpus).toEqual(picnicTexts('mouse'));
    expect(Object.keys(miloCorpus)).toHaveLength(56);
    for (const clip of Object.keys(mouseCorpus)) expect(clip.startsWith('mouse-picnic-'), clip).toBe(true);
    for (const [clip, text] of Object.entries({ ...miloCorpus, ...mouseCorpus }))
      expect(narrationFor(clip).text, clip).toBe(text);
  });

  it('plays the line of the one who speaks, and the answer of the one shown', () => {
    // What they have: the one shown says it, and cheers.
    expect(picnicAskClip('milo', 'on-apple-head')).toBe('picnic-on-apple-head');
    expect(picnicAskClip('mouse', 'on-apple-head')).toBe('mouse-picnic-on-apple-head');
    expect(picnicCheerClip('mouse', 'on-apple-head')).toBe('mouse-picnic-yes-head');
    expect(picnicReplyClip('mouse', 'on-apple-head')).toBeUndefined();
    // An order: the other one gives it, and the one shown says what they do.
    expect(picnicAskClip('mouse', 'raise-bread')).toBe('picnic-order-raise-bread');
    expect(picnicAskClip('milo', 'drink-milk')).toBe('mouse-picnic-order-drink-milk');
    expect(picnicCheerClip('mouse', 'raise-bread')).toBe('mouse-picnic-me-raise-bread');
    expect(picnicReplyClip('milo', 'drink-milk')).toBe('picnic-me-drink-milk');
    expect(picnicLabel('milo', 'on-cheese-foot')).toBe('Milo : J’ai du fromage sur le pied !');
    expect(picnicLabel('mouse', 'eat-cheese')).toBe('La souris : Je mange le fromage !');
    // Every clip a turn can play is one of the corpora's.
    for (const picnic of picnics)
      for (const who of ['milo', 'mouse'] as const)
        for (const clip of [picnicAskClip(who, picnicId(picnic)), picnicCheerClip(who, picnicId(picnic))])
          expect(clip in miloCorpus || clip in mouseCorpus, clip).toBe(true);
  });
});

describe('« Sur la tête ! »', () => {
  it('opens its stages with a few examples: each food on a part, then each verb', () => {
    expect(picnicTitles).toEqual({
      find: 'Une pomme sur le nez !',
      give: 'Lève la pomme !',
      mission: 'Le grand pique-nique',
    });
    expect(picnicLevels.find.fresh).toEqual([
      'on-apple-head',
      'on-banana-nose',
      'on-bread-hand',
      'on-cheese-foot',
    ]);
    expect(picnicLevels.give.fresh).toEqual([
      'touch-apple',
      'raise-banana',
      'eat-cheese',
      'lower-bread',
      'drink-milk',
    ]);
    expect(picnicLevels.mission.fresh).toEqual([]);
    expect(picnicExamples('mission')).toEqual([...picnicLevels.find.fresh, ...picnicLevels.give.fresh]);
    expect(knownPicnics('find')).toHaveLength(16);
    expect(knownPicnics('give')).toHaveLength(18);
    expect(knownPicnics('mission')).toHaveLength(34);
  });

  it('asks, at stage 1, eight different foods on a part: each food and each part twice', () => {
    for (const seed of seeds) {
      const turns = makePicnicTurns('find', seeded(seed));
      const targets = shown(turns.map(turn => turn.target));
      expect(turns).toHaveLength(8);
      expect(new Set(turns.map(turn => turn.target)).size).toBe(8);
      expect(ons(targets)).toHaveLength(8);
      expect([...count(ons(targets).map(each => each.food)).values()]).toEqual([2, 2, 2, 2]);
      expect([...count(targets.map(each => each.kind === 'on' && each.part)).values()]).toEqual([2, 2, 2, 2]);
      // The one shown says it: no order. They are shown in turn.
      expect(turns.every(turn => turn.order === undefined)).toBe(true);
      expect(turns.map(turn => turn.who).slice(0, 4)).toEqual(['mouse', 'milo', 'mouse', 'milo']);
    }
  });

  it('asks, at stage 2, ten different orders: each verb twice, never twice in a row', () => {
    for (const seed of seeds) {
      const turns = makePicnicTurns('give', seeded(seed));
      const targets = dos(shown(turns.map(turn => turn.target)));
      expect(targets).toHaveLength(10);
      expect(new Set(turns.map(turn => turn.target)).size).toBe(10);
      const verbs = targets.map(each => each.verb);
      expect([...count(verbs).values()]).toEqual([2, 2, 2, 2, 2]);
      expect(verbs.some((verb, i) => verb === verbs[i - 1])).toBe(false);
      // Both drinks, and each food twice.
      expect(turns.map(turn => turn.target).filter(id => id.startsWith('drink-'))).toHaveLength(2);
      expect([
        ...count(targets.filter(each => each.verb !== 'drink').map(each => each.food)).values(),
      ]).toEqual([2, 2, 2, 2]);
      expect(turns.every(turn => turn.order === true)).toBe(true);
    }
  });

  it('mixes, at stage 3, five of each kind', () => {
    for (const seed of seeds) {
      const turns = makePicnicTurns('mission', seeded(seed));
      const targets = shown(turns.map(turn => turn.target));
      expect(turns).toHaveLength(10);
      expect(ons(targets)).toHaveLength(5);
      expect(dos(targets)).toHaveLength(5);
      expect(new Set(turns.map(turn => turn.target)).size).toBe(10);
      for (const turn of turns)
        expect(turn.order).toBe(picnicById(turn.target)!.kind === 'do' ? true : undefined);
    }
  });

  it('shows four cards that cross two words, so that neither alone gives the answer', () => {
    for (const seed of seeds)
      for (const activity of ['find', 'give', 'mission'] as const)
        for (const turn of makePicnicTurns(activity, seeded(seed))) {
          const target = picnicById(turn.target)!;
          const cards = shown(turn.choices);
          expect(new Set(turn.choices).size, turn.target).toBe(4);
          expect(turn.choices).toContain(turn.target);
          expect(isPicnicTurn(turn), turn.target).toBe(true);
          if (target.kind === 'on') {
            // Two foods on two parts.
            expect(new Set(ons(cards).map(each => each.food)).size).toBe(2);
            expect(new Set(cards.map(each => each.kind === 'on' && each.part)).size).toBe(2);
            expect(ons(cards)).toHaveLength(4);
          } else if (target.verb === 'drink') {
            // The two drinks, and two foods eaten.
            expect(turn.choices.filter(id => id.startsWith('drink-'))).toHaveLength(2);
            expect(turn.choices.filter(id => id.startsWith('eat-'))).toHaveLength(2);
          } else {
            // Two verbs with two foods; « Lève… » comes with « Baisse… ».
            const verbs = new Set(dos(cards).map(each => each.verb));
            expect(verbs.size).toBe(2);
            expect(new Set(dos(cards).map(each => each.food)).size).toBe(2);
            if (target.verb === 'raise') expect(turn.choices).toContain(`lower-${target.food}`);
            if (target.verb === 'lower') expect(turn.choices).toContain(`raise-${target.food}`);
            expect(verbs.has('drink')).toBe(false);
          }
        }
    expect(picnicChoices(picnicById('drink-water')!, seeded(4))).toContain('drink-milk');
  });

  it('is the garden’s fourth chapter, with its two games and its story', () => {
    expect(chapters[chapter]).toMatchObject({
      theme: 'garden',
      title: 'Le pique-nique',
      available: true,
      listening: { title: 'Sur la tête !', stageTitles: picnicTitles },
    });
    expect(chapters[chapter].speaking?.title).toBe('Le pique-nique');
    expect(chapters[chapter].story?.title).toBe('Où est le fromage ?');
    expect(activityKey(chapter, 'find', 'understanding')).toBe('pique-nique:understanding:find');
    expect(activityState([], chapter, 'find', 'understanding')).toBe('ready');
    expect(activityState([], chapter, 'give', 'understanding')).toBe('locked');
  });

  it('resumes a stage from its saved turns, unless they are not turns of that stage', () => {
    const turns = makePicnicTurns('find', seeded(3));
    const saved = (picnicTurns: unknown): LearningEvent[] => [
      {
        id: 'e',
        profileId: 'p',
        ownerId: null,
        createdAt: '2026-12-09T10:00:00Z',
        synced: false,
        payload: {
          kind: 'engagement',
          contentId: 'pique-nique:understanding:find',
          sessionId: 's',
          event: 'activity_checkpoint',
          completedTurns: 2,
          picnicTurns: picnicTurns as typeof turns,
        },
      },
    ];
    expect(picnicCheckpoint(saved(turns), chapter, 'find')).toEqual({ trials: turns, completedTurns: 2 });
    expect(activityState(saved(turns), chapter, 'find', 'understanding')).toBe('resume');
    // An order at stage 1, a card of the other kind, an order flag on a food on a part, or
    // a turn of another game.
    const orders = makePicnicTurns('give', seeded(3));
    expect(picnicCheckpoint(saved(orders), chapter, 'find')).toBeUndefined();
    const mixed = turns.map(turn => ({ ...turn, choices: [turn.target, 'eat-apple'] }));
    expect(picnicCheckpoint(saved(mixed), chapter, 'find')).toBeUndefined();
    const flagged = turns.map(turn => ({ ...turn, order: true }));
    expect(picnicCheckpoint(saved(flagged), chapter, 'find')).toBeUndefined();
    expect(
      picnicCheckpoint(
        saved([{ id: 't', who: 'milo', target: 'touch-nose', choices: ['touch-nose'] }]),
        chapter,
        'find',
      ),
    ).toBeUndefined();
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
});
