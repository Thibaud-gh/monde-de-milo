import { describe, expect, it } from 'vitest';
import catalog from '../../public/audio/catalog.json';
import { cafeExamples, exampleClip, exampleKey, exampleLabel, type CafeExample } from './cafeExamples';
import { chapters } from './chapters';
import { narrationFor } from './narration';
import { weekOneFoods } from './week1';

const clips = catalog.clips as unknown as Record<string, { voice: string; text: string }>;
const all = Object.values(cafeExamples).flatMap(({ intro, review }) => [
  ...Object.values(intro).flat(),
  ...review,
]);
const foodsOf = (list: CafeExample[]) => new Set(list.map(example => example.food));

describe('the café’s example cards', () => {
  it('are for the three café chapters', () => {
    expect(Object.keys(cafeExamples)).toEqual(chapters.slice(0, 3).map(chapter => chapter.id));
  });

  it('say lines already recorded in Milo’s voice', () => {
    for (const example of all) {
      const clip = exampleClip(example);
      expect(clips[clip]?.voice, clip).toBe(catalog.voice.name);
      expect(narrationFor(clip).text, clip).toBe(clips[clip].text);
      expect(exampleLabel(example)).toBeTruthy();
    }
  });

  it('open levels 1 and 2 with what they bring, and level 3 with nothing', () => {
    const { 'bonjour-milo': first, 'jai-faim': second, 'je-voudrais': third } = cafeExamples;
    // Chapter 1: the four foods named, then « Montre-moi »; then « Donne-moi ».
    expect(foodsOf(first.intro.find.filter(example => example.kind === 'food'))).toEqual(
      new Set(weekOneFoods),
    );
    expect(first.intro.find.at(-1)?.kind).toBe('show');
    expect(first.intro.give.map(example => example.kind)).toEqual(['give']);
    // Chapter 2: « J’ai… », « Je voudrais… », both together as the level says them;
    // then milk and cheese.
    expect(second.intro.find.map(example => example.kind)).toEqual(['have', 'want', 'have-want']);
    expect(second.intro.give.map(example => [example.kind, example.food])).toEqual([
      ['food', 'milk'],
      ['food', 'cheese'],
    ]);
    // Chapter 3: hungry and thirsty, then eating and drinking.
    expect(third.intro.find.map(example => 'scene' in example && example.scene)).toEqual([
      'hungry',
      'thirsty',
    ]);
    expect(third.intro.give.map(example => 'scene' in example && example.scene)).toEqual([
      'eating',
      'drinking',
    ]);
    for (const { intro, review } of Object.values(cafeExamples)) {
      expect(intro.mission).toEqual([]);
      expect(review.length).toBeGreaterThan(0);
    }
  });

  it('go through the whole chapter again from level 3', () => {
    const kinds = (list: CafeExample[]) => new Set(list.map(example => example.kind));
    expect(kinds(cafeExamples['bonjour-milo'].review)).toEqual(new Set(['show', 'give']));
    expect(foodsOf(cafeExamples['bonjour-milo'].review)).toEqual(new Set(weekOneFoods));
    expect(kinds(cafeExamples['jai-faim'].review)).toEqual(new Set(['have-want', 'food', 'have-give']));
    expect(cafeExamples['je-voudrais'].review.map(example => 'scene' in example && example.scene)).toEqual([
      'hungry',
      'thirsty',
      'eating',
      'drinking',
    ]);
  });

  it('give every card of a level its own key', () => {
    for (const { intro, review } of Object.values(cafeExamples))
      for (const list of [...Object.values(intro), review])
        expect(new Set(list.map(exampleKey)).size).toBe(list.length);
  });
});
