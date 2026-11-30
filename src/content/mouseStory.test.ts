import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { cheeseStory, unrecordedLines } from './mouseStory';

const audio = new URL('../../public/audio/', import.meta.url);
const read = (name: string) => JSON.parse(readFileSync(new URL(name, audio), 'utf8'));
const phrases: Record<string, string> = read('phrases.json');
const catalog = read('catalog.json');
const lines = cheeseStory.pages.flatMap(page => page.lines);

describe('the mouse and the cheese', () => {
  it('has Milo say exactly what his approved recordings say', () => {
    for (const line of lines.filter(spoken => spoken.speaker === 'Milo' && spoken.audio))
      expect(phrases[line.audio!], line.clip).toBe(line.text);
  });
  it('gives the mouse whole utterances in her own pinned voice, never Milo’s', () => {
    const mouseLines = lines.filter(spoken => spoken.speaker === 'La souris');
    expect(mouseLines.length).toBeGreaterThan(0);
    expect(catalog.mouseVoice.name).not.toBe(catalog.voice.name);
    expect(catalog.mouseVoice.referenceSha256).toMatch(/^[0-9a-f]{64}$/);
    expect(catalog.mouseVoice.referenceSha256).not.toBe(catalog.voice.referenceSha256);
    for (const line of mouseLines) {
      const clip = catalog.clips[line.clip];
      expect(line.audio, line.clip).toBe(line.clip);
      expect(clip.voice, line.clip).toBe(catalog.mouseVoice.name);
      expect(clip.generation, line.clip).toBe('whole-utterance');
      expect(clip.text, line.clip).toBe(line.text);
      // Her transcripts live in the catalog; phrases.json stays Milo's alone.
      expect(phrases[line.clip], line.clip).toBeUndefined();
      expect(clip.contentHash, line.clip).toBe(
        createHash('sha256')
          .update(readFileSync(new URL(clip.file, audio)))
          .digest('hex'),
      );
    }
  });
  it('lists the lines still to record, matching the corpus handed to the voice script', () => {
    const corpus = JSON.parse(
      readFileSync(new URL('../../scripts/mouse-story-corpus.json', import.meta.url), 'utf8'),
    );
    const waiting = unrecordedLines();
    for (const [clip, text] of Object.entries(waiting)) expect(corpus[clip], clip).toBe(text);
    // A recorded line may stay in the corpus only with the transcript that was recorded.
    for (const clip of Object.keys(corpus))
      if (!(clip in waiting)) expect(phrases[clip], clip).toBe(corpus[clip]);
  });
  it('uses the chapter phrases and turns on hunger, an offer and a drink', () => {
    const script = lines.map(spoken => spoken.text).join(' ');
    for (const phrase of [
      'J’ai faim.',
      'Tu veux',
      'Non, merci.',
      'Oui, s’il te plaît.',
      'Je bois.',
      'Je mange.',
    ])
      expect(script).toContain(phrase);
    // The mouse offers last, the line the child says in the speaking game.
    const offers = lines.filter(spoken => spoken.text.startsWith('Tu veux'));
    expect(offers.at(-1)).toMatchObject({ speaker: 'La souris', text: 'Tu veux du fromage ?' });
  });
  it('has the mouse say she is sharing before she offers Milo his half', () => {
    const share = cheeseStory.pages.find(page => page.scene === 'share')!;
    expect(share.lines.map(spoken => `${spoken.speaker}: ${spoken.text}`)).toEqual([
      'La souris: Je partage.',
      'La souris: Tu veux du fromage ?',
      'Milo: Oui, s’il te plaît.',
    ]);
  });
});
