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

// Clips are kept in memory once fetched, so a line starts without waiting for the
// network (or, in the iPad app, for the file to be opened and read).
const inMemory = new Map<string, string>();
const loading = new Set<string>();
let queue: string[] = [];
let active = 0;
const atOnce = 3;
function canPreload() {
  return typeof fetch === 'function' && typeof URL.createObjectURL === 'function';
}
function pump() {
  while (active < atOnce && queue.length) {
    const id = queue.shift()!;
    if (inMemory.has(id) || loading.has(id)) continue;
    active++;
    loading.add(id);
    fetch(clipUrl(id))
      .then(response => {
        if (!response.ok) throw new Error(`${response.status}`);
        return response.arrayBuffer();
      })
      .then(bytes => inMemory.set(id, URL.createObjectURL(new Blob([bytes], { type: 'audio/mpeg' }))))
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
// Fetch these clips ahead of the ones already waiting: the screen that opens asks
// for its own lines first.
export function preloadAudio(ids: readonly string[]) {
  if (!canPreload()) return;
  const wanted = ids.filter(id => clips[id] && !inMemory.has(id) && !loading.has(id));
  queue = [...new Set(wanted), ...queue.filter(id => !wanted.includes(id))];
  pump();
}
// Fetch every clip, behind anything a screen asked for.
export function preloadAllAudio() {
  if (!canPreload()) return;
  const waiting = new Set(queue);
  queue = [...queue, ...Object.keys(clips).filter(id => !inMemory.has(id) && !waiting.has(id))];
  pump();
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
