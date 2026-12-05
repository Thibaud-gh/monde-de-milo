import { useEffect } from 'react';
import { setMusicNarrating } from './menuMusic';
import catalog from '../../public/audio/catalog.json';
const clips: Record<string, { file: string; signature: string; contentHash?: string }> = catalog.clips;
// Play prepared voice clips only. Missing audio never falls back to system TTS.
let current: HTMLAudioElement | null = null;
let generation = 0;

function clipUrl(id: string) {
  const clip = clips[id];
  return `${import.meta.env.BASE_URL}audio/${clip?.file ?? `${id}.mp3`}?v=${(clip?.contentHash ?? clip?.signature)?.slice(0, 12) ?? 'missing'}`;
}

// A game or story keeps its own clips in memory while it is open, so a line starts
// without waiting for the network (or, in the iPad app, for the file to be read).
// When the last screen holding a clip closes, the clip is let go a little later.
const inMemory = new Map<string, string>();
const loading = new Set<string>();
const holders = new Map<string, number>();
let queue: string[] = [];
let active = 0;
const atOnce = 3;
const keepAfterClose = 30_000;
function canPreload() {
  return typeof fetch === 'function' && typeof URL.createObjectURL === 'function';
}
function pump() {
  while (active < atOnce && queue.length) {
    const id = queue.shift()!;
    if (inMemory.has(id) || loading.has(id) || !holders.get(id)) continue;
    active++;
    loading.add(id);
    fetch(clipUrl(id))
      .then(response => {
        if (!response.ok) throw new Error(`${response.status}`);
        return response.arrayBuffer();
      })
      .then(bytes => {
        if (holders.get(id)) inMemory.set(id, URL.createObjectURL(new Blob([bytes], { type: 'audio/mpeg' })));
      })
      .catch(() => {
        // Not fatal: playAudio falls back to the file itself.
      })
      .finally(() => {
        loading.delete(id);
        active--;
        pump();
      });
  }
}
function forget(id: string) {
  const url = inMemory.get(id);
  if (!url || holders.get(id)) return;
  // Never pull a clip from under the line that is playing it.
  if (current?.src === url) {
    setTimeout(() => forget(id), keepAfterClose);
    return;
  }
  inMemory.delete(id);
  URL.revokeObjectURL(url);
}
// Keep these clips in memory until the returned function is called. They are fetched
// ahead of clips other screens asked for earlier.
export function holdAudio(ids: readonly string[]) {
  const held = [...new Set(ids)].filter(id => clips[id]);
  if (!canPreload()) return () => {};
  for (const id of held) holders.set(id, (holders.get(id) ?? 0) + 1);
  const wanted = held.filter(id => !inMemory.has(id) && !loading.has(id));
  queue = [...wanted, ...queue.filter(id => !wanted.includes(id))];
  pump();
  let released = false;
  return () => {
    if (released) return;
    released = true;
    for (const id of held) {
      const left = (holders.get(id) ?? 1) - 1;
      if (left > 0) holders.set(id, left);
      else holders.delete(id);
    }
    setTimeout(() => held.forEach(forget), keepAfterClose);
  };
}
// A screen's clips, held while it is open. Pass every clip the screen can play.
export function useHeldAudio(ids: readonly string[]) {
  const key = ids.join('\n');
  useEffect(() => holdAudio(key ? key.split('\n') : []), [key]);
}

export function stopAudio() {
  generation++;
  setMusicNarrating(false);
  if (current) {
    current.pause();
    current.onended = null;
    current.onerror = null;
    current.onplaying = null;
    current = null;
  }
}
export function playAudio(
  id: string,
  caption: string,
  onEnd?: () => void,
  onError?: () => void,
  onStart?: () => void,
  player?: HTMLAudioElement,
) {
  stopAudio();
  const token = generation;
  const audio = player ?? new Audio();
  let fromMemory = inMemory.get(id);
  current = audio;
  setMusicNarrating(true);
  audio.onended = () => {
    if (token === generation) {
      current = null;
      setMusicNarrating(false);
      onEnd?.();
    }
  };
  let failed = false;
  let started = false;
  const reportStarted = () => {
    if (token !== generation || failed || started) return;
    started = true;
    onStart?.();
  };
  audio.onplaying = reportStarted;
  // Errors from an earlier attempt (the copy in memory) must not stop the retry.
  let attempt = 0;
  const start = (src: string) => {
    const mine = ++attempt;
    const fail = () => {
      if (mine === attempt) reportError();
    };
    audio.src = src;
    audio.onerror = fail;
    void audio.play().then(reportStarted).catch(fail);
  };
  const reportError = () => {
    if (token !== generation || failed) return;
    if (fromMemory && !started) {
      // The copy in memory would not play: forget it and play the file instead.
      inMemory.delete(id);
      URL.revokeObjectURL(fromMemory);
      fromMemory = undefined;
      start(clipUrl(id));
      return;
    }
    failed = true;
    audio.onended = null;
    audio.onplaying = null;
    audio.pause();
    current = null;
    setMusicNarrating(false);
    console.warn(`Audio could not play: ${caption}`);
    onError?.();
  };
  start(fromMemory ?? clipUrl(id));
}
