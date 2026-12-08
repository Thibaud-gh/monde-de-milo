import { describe, expect, it } from 'vitest';
import catalog from '../../public/audio/catalog.json';
import corpus from '../../scripts/ladybird-corpus.json';
import { parts } from './body';
import { chapters } from './chapters';
import { ladybirdStory } from './ladybirdStory';
import { narrationFor } from './narration';

// The story's lines are shown without sound until their clips are installed.
const recorded = 'ladybird-foot' in catalog.clips;
const lines = ladybirdStory.pages.flatMap(page => page.lines);

describe('« Sur mon nez ! »', () => {
  it('is the story of garden chapter 2', () => {
    const chapter = chapters.find(each => each.id === 'corps');
    expect(chapter?.story?.title).toBe(ladybirdStory.title);
    expect(ladybirdStory.pages.map(page => page.scene)).toEqual([
      'nap',
      'foot',
      'belly',
      'hand',
      'nose',
      'search',
      'mouse',
      'flower',
    ]);
  });

  it('names the chapter’s five parts, each as the ladybird lands on it', () => {
    const said = (scene: string) =>
      ladybirdStory.pages
        .find(page => page.scene === scene)!
        .lines.map(line => line.text)
        .join(' ');
    expect(said('foot')).toContain(`Sur ${parts.foot.mine}`);
    expect(said('belly')).toContain(`Sur ${parts.belly.mine}`);
    expect(said('hand')).toContain(`Sur ${parts.hand.mine}`);
    expect(said('nose')).toContain(`Sur ${parts.nose.mine}`);
    // The mouse says where it is now: his head, which he cannot see.
    expect(said('mouse')).toContain('Sur ta tête');
    // He asks where it is, then looks where it has been, in the order it went.
    expect(said('search')).toBe('Où est la coccinelle ? Mon pied ? Non. Mon ventre ? Non. Ma main ? Non.');
  });

  it('ends as the parent asked: he asks her to show him, she takes it, he thanks her', () => {
    const [arrives, asks, shows] = ladybirdStory.pages[6].lines;
    expect(arrives.speaker).toBe('La conteuse');
    expect([asks.speaker, asks.text]).toEqual(['Milo', 'Montre-moi la coccinelle !']);
    expect([shows.speaker, shows.text]).toEqual(['La souris', 'Ici ! Sur ta tête !']);
    const last = ladybirdStory.pages[7].lines.at(-1)!;
    expect([last.speaker, last.text]).toEqual(['Milo', 'Merci !']);
  });

  it('has each line written for the voice that says it', () => {
    const written: Record<string, Record<string, string>> = {
      'La conteuse': corpus.narrator,
      Milo: corpus.milo,
      'La souris': corpus.mouse,
    };
    // Two lines come from earlier games: « Je dors. » and « Merci ! ».
    const reused = ['garden-story-sleep', 'merci'];
    for (const line of lines) {
      expect(narrationFor(line.clip).text, line.clip).toBe(line.text);
      if (reused.includes(line.clip)) expect(line.speaker, line.clip).toBe('Milo');
      else expect(written[line.speaker][line.clip], line.clip).toBe(line.text);
    }
    // Three of Milo's lines are only in the speaking game « Où est la coccinelle ? ».
    const gameOnly = ['ladybird-head', 'ladybird-not-head', 'ladybird-not-nose'];
    const fresh = [
      ...Object.keys(corpus.narrator),
      ...Object.keys(corpus.milo).filter(clip => !gameOnly.includes(clip)),
      ...Object.keys(corpus.mouse),
    ];
    expect(new Set(lines.map(line => line.clip))).toEqual(new Set([...fresh, ...reused]));
  });

  it.runIf(recorded)('has every line recorded in its speaker’s voice', () => {
    const clips = catalog.clips as unknown as Record<string, { voice: string; text: string }>;
    const voices = {
      'La conteuse': (catalog as unknown as { narratorVoice: { name: string } }).narratorVoice.name,
      Milo: catalog.voice.name,
      'La souris': catalog.mouseVoice.name,
    };
    for (const line of lines) {
      expect(line.audio, line.clip).toBe(line.clip);
      expect(clips[line.clip].voice, line.clip).toBe(voices[line.speaker]);
      expect(clips[line.clip].text, line.clip).toBe(line.text);
    }
  });
});
