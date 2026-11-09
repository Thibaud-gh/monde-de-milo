import { request, understandingPrompt } from './session2';
import { hasNamedRecordings, narrationFor } from './narration';
import { describe, expect, it } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { foods, phrase, story, storyForLearner } from './week1';
import type { Food } from './week1';
const audio = new URL('../../public/audio/', import.meta.url);
const phrases = JSON.parse(readFileSync(new URL('phrases.json', audio), 'utf8'));
describe('prepared French voice content', () => {
  it('covers both instructions for every food, with the same transcript as the game', () => {
    for (const food of Object.keys(foods) as Food[]) for (const action of ['show', 'give'] as const) {
      expect(phrases[`${action}-${food}`]).toBe(phrase(action, food));
    }
  });
  it('covers all six story captions without imposing a quiz', () => {
    expect(story.pages).toHaveLength(6);
    for (const page of story.pages) expect(phrases[page.audio]).toBe(page.text);
  });
  it('keeps narration accurate when a different child creates an account', () => {
    const alternate = storyForLearner('Alex');
    expect(alternate.pages.at(-1)?.text).not.toContain('Prénom');
    for (const page of alternate.pages) expect(phrases[page.audio]).toBe(page.text);
    expect(story.pages.map(page => page.scene)).toEqual(['search', 'table', 'shelf', 'basket', 'found', 'goodbye']);
  });
  it('uses personal greetings and goodbyes without repeating Prénom on every turn', () => {
    const ids = ['bonjour', 'merci', 'bravo', 'encore', 'showHint', 'giveHint', 'fini',
      ...Array.from({ length: 6 }, (_, index) => `story-${index + 1}`),
      ...Object.keys(foods).flatMap(food => [`show-${food}`, `give-${food}`])];
    for (const id of ids) {
      const named = narrationFor(id, 'Prénom');
      const generic = narrationFor(id, 'Alex');
      expect(named.audio).toBe(['bonjour', 'fini', 'story-1', 'story-6'].includes(id) ? `named-${id}` : generic.audio);
      expect(phrases[named.audio]).toBe(named.text);
      expect(generic.text).not.toMatch(/Prénom|Prénom/);
      expect(phrases[generic.audio]).toBe(generic.text);
    }
    expect(narrationFor('show-apple', 'Prénom').text).toBe('Montre-moi la pomme !');
    expect(narrationFor('merci', 'Prénom').text).toBe('Merci !');
    expect(narrationFor('story-5', 'Prénom').text).not.toContain('Prénom');
    expect(hasNamedRecordings('Prénom')).toBe(true);
    expect(hasNamedRecordings('Prénom'.normalize('NFD'))).toBe(true);
    expect(hasNamedRecordings('Prénomn')).toBe(false);
  });
  it('bundles every declared clip as a nonempty MP3', () => {
    for (const id of Object.keys(phrases)) {
      const file = new URL(`${id}.mp3`, audio);
      expect(existsSync(fileURLToPath(file)), id).toBe(true);
      expect(readFileSync(file).length, id).toBeGreaterThan(1000);
    }
  });
});

// Understanding uses a request plus an action; the response remains a gesture.
describe('Session 2 understanding requests', () => {
  it('names every food and differentiates show from give without asking for speech', () => {
    for (const food of Object.keys(foods) as Food[]) {
      expect(understandingPrompt({ food, action: 'show' })).toBe(`${request(food)} Montre-moi !`);
      expect(understandingPrompt({ food, action: 'give' })).toBe(`${request(food)} Donne-moi !`);
    }
  });
});
