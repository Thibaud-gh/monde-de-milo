import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import catalog from '../../public/audio/catalog.json';
import ladybirdCorpus from '../../scripts/ladybird-corpus.json';
import touchCorpus from '../../scripts/touch-corpus.json';
import touchMouseCorpus from '../../scripts/touch-mouse-corpus.json';
import { chapters } from './chapters';
import { hiccupStory, hiccupVoice } from './hiccupStory';
import { narrationFor } from './narration';
import { gestureById, meLine, orderLine } from './touch';

// The story's own lines are written in scripts/hiccup-corpus.json when they are recorded;
// until that file exists, the checks against it wait. Its lines may be kept by voice
// ({ narrator, milo, mouse }) or in one list.
const corpusFile = new URL('../../scripts/hiccup-corpus.json', import.meta.url);
const written = existsSync(corpusFile);
const corpus: Record<string, unknown> = written ? JSON.parse(readFileSync(corpusFile, 'utf8')) : {};
const hiccupLines: Record<string, string> = Object.values(corpus).every(value => typeof value === 'object')
  ? Object.assign({}, ...Object.values(corpus))
  : (corpus as Record<string, string>);
const recorded = 'mouse-hiccup-hic' in catalog.clips;
const lines = hiccupStory.pages.flatMap(page => page.lines);
const said = (scene: string) =>
  hiccupStory.pages.find(page => page.scene === scene)!.lines.map(line => [line.speaker, line.text]);

describe('« Hic ! »', () => {
  it('is the story of garden chapter 3', () => {
    const chapter = chapters.find(each => each.id === 'jacques');
    expect(chapter?.story).toEqual({ title: hiccupStory.title, teaser: 'La souris a le hoquet…' });
    expect(chapter?.summary).toBe('2 jeux · 1 histoire');
    expect(hiccupStory.pages.map(page => page.scene)).toEqual([
      'arrive',
      'arms',
      'nose',
      'head',
      'foot',
      'fall',
      'laugh',
      'thanks',
    ]);
  });

  it('tries three of the chapter’s orders on the mouse: she says what she does, and hiccups', () => {
    for (const [scene, id] of [
      ['arms', 'raise-arms'],
      ['nose', 'touch-nose'],
      ['head', 'lower-head'],
    ]) {
      const gesture = gestureById(id)!;
      expect(said(scene), scene).toEqual([
        ['Milo', orderLine(gesture)],
        ['La souris', meLine(gesture)],
        ['La souris', 'Hic !'],
      ]);
    }
  });

  it('solves it together: her turn to give the orders, his fall, her laugh', () => {
    expect(said('arrive')).toEqual([
      ['La conteuse', 'Dans le jardin, la souris arrive.'],
      ['La souris', 'Hic !'],
      ['La conteuse', 'Oh ! La souris a le hoquet.'],
    ]);
    expect(said('foot')).toEqual([
      ['La souris', 'À toi, Milo ! Touche ton pied !'],
      ['Milo', meLine(gestureById('touch-foot')!)],
    ]);
    expect(said('fall')).toEqual([
      ['La souris', orderLine(gestureById('raise-arms')!)],
      ['Milo', meLine(gestureById('raise-arms')!)],
      ['La conteuse', 'Oh ! Milo tombe.'],
    ]);
    expect(said('laugh')).toEqual([
      ['La souris', 'Ha ha ha !'],
      ['Milo', 'Hic ?'],
      ['La souris', 'Je n’ai plus le hoquet !'],
    ]);
    expect(said('thanks')).toEqual([['La souris', 'Merci, Milo !']]);
  });

  it('places its moves on the times of every clip it uses', () => {
    expect(new Set(Object.keys(hiccupVoice))).toEqual(new Set(lines.map(line => line.clip)));
  });

  // Lines reused from the chapter's games and from « Sur mon nez ! ».
  const reused: Record<string, Record<string, string>> = {
    'La conteuse': ladybirdCorpus.narrator,
    Milo: touchCorpus,
    'La souris': touchMouseCorpus,
  };
  it('reuses the games’ lines in the same voice', () => {
    const games = lines.filter(each => reused[each.speaker][each.clip] !== undefined);
    // Milo's five lines, the mouse's three « Je… » and her « Lève les bras ! », the
    // narrator's « Milo tombe. ».
    expect(games).toHaveLength(10);
    for (const line of games) expect(reused[line.speaker][line.clip], line.clip).toBe(line.text);
    // The narrator's and the mouse's clips are named after their voice.
    for (const line of lines) {
      if (line.speaker === 'La conteuse') expect(line.clip, line.clip).toMatch(/^narrator-/);
      else if (line.speaker === 'La souris') expect(line.clip, line.clip).toMatch(/^mouse-/);
      else expect(line.clip, line.clip).not.toMatch(/^(narrator|mouse)-/);
    }
  });

  it.runIf(written)('has each new line written for the voice that says it', () => {
    for (const line of lines) {
      const text = reused[line.speaker][line.clip] ?? hiccupLines[line.clip];
      expect(text, line.clip).toBe(line.text);
      expect(narrationFor(line.clip).text, line.clip).toBe(line.text);
    }
    const sections = corpus as Record<string, Record<string, string>>;
    if (sections.narrator && sections.milo && sections.mouse) {
      const own = { 'La conteuse': sections.narrator, Milo: sections.milo, 'La souris': sections.mouse };
      for (const line of lines.filter(each => reused[each.speaker][each.clip] === undefined))
        expect(own[line.speaker][line.clip], line.clip).toBe(line.text);
    }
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
