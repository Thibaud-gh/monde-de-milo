import { createHash } from 'node:crypto';
import { request, understandingPrompt, snackStory } from './session2';
import { personal } from './learner';
import { hasNamedRecordings, narrationFor } from './narration';
import { describe, expect, it } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { weekOneFoods, phrase, story, storyForLearner } from './week1';
const audio = new URL('../../public/audio/', import.meta.url);
const phrases = JSON.parse(readFileSync(new URL('phrases.json', audio), 'utf8'));
describe('prepared French voice content', () => {
  it('covers both instructions for every food, with the same transcript as the game', () => {
    for (const food of weekOneFoods)
      for (const action of ['show', 'give'] as const) {
        expect(phrases[`${action}-${food}`]).toBe(phrase(action, food));
      }
  });
  it('covers all six story captions without imposing a quiz', () => {
    expect(story.pages).toHaveLength(6);
    // Where this build has a personal pack, its named lines are transcribed there.
    for (const page of story.pages)
      expect(phrases[page.audio] ?? personal?.clips[page.audio]?.text).toBe(page.text);
  });
  it('says no name when this build holds no named clips', () => {
    const unnamed = storyForLearner('Alex');
    for (const page of unnamed.pages) {
      expect(page.audio).not.toMatch(/^named-/);
      expect(page.text).not.toContain('Alex');
      expect(phrases[page.audio]).toBe(page.text);
    }
    expect(unnamed.pages.map(page => page.scene)).toEqual([
      'search',
      'table',
      'shelf',
      'basket',
      'found',
      'goodbye',
    ]);
    // Whatever this build holds, another child never hears its clips.
    expect(hasNamedRecordings('Alex')).toBe(false);
    expect(narrationFor('bonjour', 'Alex').audio).toBe('bonjour-generic');
    expect(narrationFor('bonjour', 'Zoé', null).audio).toBe('bonjour-generic');
    expect(narrationFor('bonjour', '', null).audio).toBe('bonjour-generic');
  });
  it('uses the named greetings and goodbyes of a personal pack, and no other named line', () => {
    const clip = (id: string, text: string) => ({ file: `${id}.mp3`, text, signature: id });
    // A made-up pack, as public/audio/personal.json would hold for a child called Zoé.
    const pack = {
      firstName: 'Zoé',
      clips: {
        'named-bonjour': clip('named-bonjour', 'Bonjour, Zoé ! Viens jouer avec Milo !'),
        'named-fini': clip('named-fini', 'Merci pour ton aide, Zoé ! À bientôt !'),
        'named-story-1': clip('named-story-1', 'Bonjour, Zoé ! Je cherche ma pomme.'),
        'named-story-6': clip('named-story-6', 'Au revoir, Zoé ! À bientôt !'),
        // Recorded but never chosen: repeating the name on every turn is tiring.
        'named-merci': clip('named-merci', 'Merci, Zoé !'),
        'named-story-5': clip('named-story-5', 'Ah ! Ma pomme ! Merci, Zoé !'),
      },
    };
    const ids = [
      'bonjour',
      'merci',
      'bravo',
      'encore',
      'showHint',
      'giveHint',
      'fini',
      ...Array.from({ length: 6 }, (_, index) => `story-${index + 1}`),
      ...weekOneFoods.flatMap(food => [`show-${food}`, `give-${food}`]),
    ];
    for (const id of ids) {
      const named = narrationFor(id, 'Zoé', pack);
      const generic = narrationFor(id, 'Alex', pack);
      const greeting = ['bonjour', 'fini', 'story-1', 'story-6'].includes(id);
      expect(named.audio).toBe(greeting ? `named-${id}` : generic.audio);
      if (greeting) expect(named.text).toBe(pack.clips[`named-${id}` as keyof typeof pack.clips].text);
      else expect(named.text).not.toContain('Zoé');
      expect(generic.text).not.toContain('Zoé');
      expect(phrases[generic.audio]).toBe(generic.text);
    }
    expect(narrationFor('show-apple', 'Zoé', pack).text).toBe('Montre-moi la pomme !');
    expect(narrationFor('merci', 'Zoé', pack).text).toBe('Merci !');
    // The name as a parent may type it: without its accent, or with the accent apart.
    expect(hasNamedRecordings('Zoe', pack)).toBe(true);
    expect(hasNamedRecordings('zoé'.normalize('NFD'), pack)).toBe(true);
    expect(hasNamedRecordings('Zoély', pack)).toBe(false);
    expect(hasNamedRecordings('', { ...pack, firstName: '' })).toBe(false);
    // A greeting the pack has no clip for falls back to the unnamed line.
    const partial = { firstName: 'Zoé', clips: { 'named-bonjour': pack.clips['named-bonjour'] } };
    expect(narrationFor('fini', 'Zoé', partial).audio).toBe('fini');
  });
  it('keeps the child’s own name and named clips out of the repository', () => {
    const tracked = ['catalog.json', 'phrases.json'].map(file => readFileSync(new URL(file, audio), 'utf8'));
    for (const text of tracked) expect(text).not.toMatch(/"named-|named-[\w-]+\.mp3/);
    const ignored = readFileSync(new URL('../../.gitignore', import.meta.url), 'utf8');
    expect(ignored).toContain('public/audio/personal.json');
    expect(ignored).toContain('public/audio/named-*.mp3');
  });
  it('bundles every declared clip as a nonempty MP3', () => {
    for (const id of Object.keys(phrases)) {
      const file = new URL(`${id}.mp3`, audio);
      expect(existsSync(fileURLToPath(file)), id).toBe(true);
      expect(readFileSync(file).length, id).toBeGreaterThan(1000);
    }
    for (const clip of Object.values(personal?.clips ?? {})) {
      const file = new URL(clip.file, audio);
      expect(existsSync(fileURLToPath(file)), clip.file).toBe(true);
      expect(readFileSync(file).length, clip.file).toBeGreaterThan(1000);
    }
  });
});

// Understanding uses a request plus an action; the response remains a gesture.
describe('Session 2 understanding requests', () => {
  it('names every food and differentiates show from give without asking for speech', () => {
    for (const food of weekOneFoods) {
      expect(understandingPrompt({ food, action: 'show' })).toBe(`${request(food)} Montre-moi !`);
      expect(understandingPrompt({ food, action: 'give' })).toBe(`${request(food)} Donne-moi !`);
    }
  });
});

describe('approved Milo recordings for both sessions', () => {
  it('covers every Session 2 request, story caption and speaking scaffold', () => {
    for (const food of weekOneFoods) {
      for (const action of ['show', 'give'] as const) {
        expect(narrationFor(`s2-${action}-${food}`).text).toBe(understandingPrompt({ food, action }));
      }
      expect(narrationFor(`s2-request-${food}`).text).toBe(request(food));
    }
    snackStory.forEach(page => expect(narrationFor(page.audio).text).toBe(page.text));
    expect(narrationFor('s2-question').text).toBe('Tu voudrais quoi ?');
    expect(narrationFor('s2-starter').text).toBe('Je voudrais…');
    expect(narrationFor('s2-fini').text).toBe('Quel bon goûter ! À bientôt !');
  });
  it('versions all clips with their actual bytes and keeps one pinned voice and transcript', () => {
    const catalog = JSON.parse(readFileSync(new URL('catalog.json', audio), 'utf8'));
    expect(catalog.provider).toBe('voxcpm2');
    expect(catalog.voice.referenceSha256).toBe(
      '4a32b269d96766276246d3240917f59f916602ceaa9f4146da7ba5cd552e6e3e',
    );
    for (const [id, text] of Object.entries(phrases)) {
      const clip = catalog.clips[id];
      expect(clip.text, id).toBe(text);
      expect(clip.voice, id).toBe(catalog.voice.name);
      expect(clip.generation, id).toBe('whole-utterance');
      expect(clip.contentHash, id).toBe(
        createHash('sha256')
          .update(readFileSync(new URL(clip.file, audio)))
          .digest('hex'),
      );
    }
  });
});
