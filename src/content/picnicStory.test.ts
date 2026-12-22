import { describe, expect, it } from 'vitest';
import catalog from '../../public/audio/catalog.json';
import corpus from '../../scripts/picnic-story-corpus.json';
import { chapters } from './chapters';
import { narrationFor } from './narration';
import { picnicStory, picnicStoryVoice } from './picnicStory';
import { gestureById, meLine, orderLine } from './touch';

const lines = picnicStory.pages.flatMap(page => page.lines);
const said = (scene: string) =>
  picnicStory.pages.find(page => page.scene === scene)!.lines.map(line => [line.speaker, line.text]);
const clips = catalog.clips as unknown as Record<string, { voice: string; text: string }>;
const own = Object.values(corpus).flatMap(section => Object.keys(section));
const recorded = own.every(clip => clip in clips);
const chapter = chapters.find(each => each.id === 'pique-nique');

describe('« Où est le fromage ? »', () => {
  it('goes from the picnic to the theft, two searches, a clue, a chase and a shared meal', () => {
    expect(picnicStory.pages.map(page => page.scene)).toEqual([
      'picnic',
      'dance',
      'gone',
      'mouth',
      'arms',
      'apple',
      'chase',
      'flower',
      'share',
    ]);
  });

  it('is the story of garden chapter 4', () => {
    expect(chapter?.story).toEqual({ title: picnicStory.title, teaser: 'Qui a pris le fromage ?' });
    expect(chapter?.summary).toBe('2 jeux · 1 histoire');
  });

  it('searches the mouse with two of the orders of « Jacques a dit »', () => {
    for (const [scene, id] of [
      ['mouth', 'open-mouth'],
      ['arms', 'raise-arms'],
    ]) {
      const gesture = gestureById(id)!;
      expect(said(scene), scene).toEqual([
        ['Milo', orderLine(gesture)],
        ['La souris', meLine(gesture)],
      ]);
    }
  });

  it('places its moves on the times of every clip it uses', () => {
    expect(new Set(Object.keys(picnicStoryVoice))).toEqual(new Set(lines.map(line => line.clip)));
    for (const [clip, voice] of Object.entries(picnicStoryVoice)) {
      expect(voice.length, clip).toBeGreaterThan(0);
      for (const time of [voice.then, ...(voice.foods ?? [])].filter(each => each !== undefined)) {
        expect(time, clip).toBeGreaterThan(voice.at);
        expect(time, clip).toBeLessThan(voice.at + voice.length);
      }
    }
    // Two sentences, or a sentence after « Oh ! »: the second one's start is known.
    for (const line of lines.filter(each => /[!?] ./.test(each.text.replace(/ ([!?])/g, '$1'))))
      if (line.text !== 'Miam, miam !') expect(picnicStoryVoice[line.clip].then, line.clip).toBeDefined();
  });

  it('gives Milo the time to put down each food on its name', () => {
    const [bread, cheese, apple] = picnicStoryVoice['picnic-story-have'].foods!;
    expect(cheese - bread).toBeGreaterThan(0.4);
    expect(apple - cheese).toBeGreaterThan(0.4);
  });

  it('names each clip after the voice that says it', () => {
    for (const line of lines) {
      if (line.speaker === 'La conteuse') expect(line.clip, line.clip).toMatch(/^narrator-/);
      else if (line.speaker === 'La souris') expect(line.clip, line.clip).toMatch(/^mouse-/);
      else expect(line.clip, line.clip).not.toMatch(/^(narrator|mouse)-/);
    }
  });

  it('says every recorded line in its speaker’s voice, and has only seven lines of its own', () => {
    const voices = {
      'La conteuse': (catalog as unknown as { narratorVoice: { name: string } }).narratorVoice.name,
      Milo: catalog.voice.name,
      'La souris': catalog.mouseVoice.name,
    };
    expect(lines).toHaveLength(15);
    for (const line of lines.filter(each => recorded || !own.includes(each.clip))) {
      expect(line.audio, line.clip).toBe(line.clip);
      expect(clips[line.clip].voice, line.clip).toBe(voices[line.speaker]);
      expect(clips[line.clip].text, line.clip).toBe(line.text);
    }
  });

  it('has each new line written for the voice that says it', () => {
    const sections: Record<string, Record<string, string>> = {
      'La conteuse': corpus.narrator,
      Milo: corpus.milo,
      'La souris': corpus.mouse,
    };
    for (const line of lines.filter(each => own.includes(each.clip))) {
      expect(sections[line.speaker][line.clip], line.clip).toBe(line.text);
      expect(narrationFor(line.clip).text, line.clip).toBe(line.text);
    }
  });
});
