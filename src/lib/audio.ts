import { useEffect } from 'react';
import { opensDashboard } from './dashboardTap';
import { setMusicNarrating } from './menuMusic';
import catalog from '../../public/audio/catalog.json';
import { personal } from '../content/learner';
// The clips of the repository, and those that say the child's name where this build has them.
const clips: Record<string, { file: string; signature: string; contentHash?: string; voice?: string }> = {
  ...catalog.clips,
  ...personal?.clips,
};
// Play prepared voice clips only. Missing audio never falls back to system TTS.
let current: HTMLAudioElement | null = null;
let currentSource: AudioBufferSourceNode | null = null;
let generation = 0;

// Who is speaking, and how open their mouth is right now: the puppets (components/rig)
// move their mouths with their own voice.
export type Voice = 'milo' | 'mouse' | 'narrator';
const voiceNames: Record<string, Voice> = {
  [catalog.voice.name]: 'milo',
  [catalog.mouseVoice.name]: 'mouse',
  [catalog.narratorVoice.name]: 'narrator',
};
export function voiceOf(id: string): Voice | undefined {
  const name = clips[id]?.voice;
  return name ? voiceNames[name] : undefined;
}
let said: { voice: Voice; level: () => number } | null = null;
// 0 while `voice` is silent, up to 1 on its loudest syllables.
export function voiceLevel(voice: Voice) {
  if (said?.voice !== voice) return 0;
  const level = said.level();
  return level > 0.08 ? Math.min(1, level) ** 0.7 : 0;
}
// How loud a decoded clip is, sixty times a second, against its own loudest moment.
const envelopeRate = 60;
const envelopes = new WeakMap<AudioBuffer, Float32Array>();
function envelope(buffer: AudioBuffer) {
  let made = envelopes.get(buffer);
  if (made) return made;
  const samples = buffer.getChannelData(0);
  const hop = Math.max(1, Math.floor(buffer.sampleRate / envelopeRate));
  made = new Float32Array(Math.ceil(samples.length / hop));
  let peak = 0;
  for (let i = 0; i < made.length; i++) {
    // Two hops wide, so that the pitch of the voice does not show.
    const from = Math.max(0, (i - 1) * hop);
    const to = Math.min(samples.length, (i + 1) * hop);
    let sum = 0;
    for (let j = from; j < to; j++) sum += samples[j] * samples[j];
    made[i] = Math.sqrt(sum / Math.max(1, to - from));
    peak = Math.max(peak, made[i]);
  }
  if (peak > 0) for (let i = 0; i < made.length; i++) made[i] /= peak * 0.55;
  envelopes.set(buffer, made);
  return made;
}

// Voices play through Web Audio when they can: in WebKit (the iPad) the audio element
// takes about 0.1 s to start and reports the end about 0.4 s late, which left long
// silences between lines. Web Audio starts at once and ends on time. The audio element
// stays as the fallback, until a first tap has unlocked Web Audio or when a clip will
// not decode.
let voiceContext: AudioContext | null | undefined;
// The parent dashboard plays nothing. While it is open the page keeps away from the sound,
// so that the phone goes on playing whatever the parent is listening to.
let dashboardOpen = typeof location !== 'undefined' && location.hash.startsWith('#/parent');
// On the iPad and the iPhone, play voices even in silent mode, as the audio element does.
// Set before any AudioContext is made: one made earlier can stay silenced by the switch.
function askForSound(type: 'playback' | 'auto') {
  const session = (navigator as { audioSession?: { type: string } }).audioSession;
  if (session && session.type !== type) session.type = type;
}
function playEvenInSilentMode() {
  if (!dashboardOpen) askForSound('playback');
}
export function setDashboardOpen(open: boolean) {
  if (open === dashboardOpen) return;
  dashboardOpen = open;
  if (!open) {
    playEvenInSilentMode();
    return;
  }
  stopAudio();
  if (voiceContext) void voiceContext.close().catch(() => {});
  voiceContext = undefined;
  askForSound('auto');
}
function voice() {
  if (dashboardOpen) return null;
  if (voiceContext === undefined) {
    playEvenInSilentMode();
    try {
      voiceContext = typeof AudioContext === 'function' ? new AudioContext() : null;
    } catch {
      voiceContext = null;
    }
  }
  return voiceContext;
}
function unlockVoice(event: Event) {
  if (dashboardOpen || opensDashboard(event)) return;
  playEvenInSilentMode();
  const context = voice();
  if (context && context.state !== 'running') void context.resume().catch(() => {});
}
// After the phone is locked, another app has played sound, or a call, WebKit can leave the
// context saying it runs while it plays nothing. Coming back to the page, start a fresh
// one: until the next tap unlocks it, lines play through the audio element. The decoded
// clips stay, as they do not belong to a context.
function freshVoiceAfterAway() {
  if (document.hidden || !voiceContext) return;
  const old = voiceContext;
  voiceContext = undefined;
  const close = () => void old.close().catch(() => {});
  // A line still playing ends on the old one (its clock runs on), then that one is closed.
  const playing = currentSource;
  if (playing?.context === old) {
    const ended = playing.onended;
    playing.onended = event => {
      ended?.call(playing, event);
      close();
    };
  } else close();
}
if (typeof document !== 'undefined') {
  playEvenInSilentMode();
  document.addEventListener('pointerdown', unlockVoice, { capture: true, passive: true });
  document.addEventListener('keydown', unlockVoice, true);
  document.addEventListener('visibilitychange', freshVoiceAfterAway);
  // Only a page brought back whole from the browser's history: the first `pageshow` of a
  // load would throw away the context the first clips are being decoded with.
  window.addEventListener('pageshow', event => {
    if (event.persisted) freshVoiceAfterAway();
  });
}

function clipUrl(id: string) {
  const clip = clips[id];
  return `${import.meta.env.BASE_URL}audio/${clip?.file ?? `${id}.mp3`}?v=${(clip?.contentHash ?? clip?.signature)?.slice(0, 12) ?? 'missing'}`;
}

// A game or story keeps its own clips in memory while it is open, so a line starts
// without waiting for the network (or, in the iPad app, for the file to be read).
// When the last screen holding a clip closes, the clip is let go a little later.
// A decoded sound for Web Audio, or a blob URL for the audio element.
const inMemory = new Map<string, AudioBuffer | string>();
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
      .then(async bytes => {
        const asUrl = () => URL.createObjectURL(new Blob([bytes], { type: 'audio/mpeg' }));
        const context = voice();
        let kept: AudioBuffer | string;
        try {
          kept = context ? await context.decodeAudioData(bytes.slice(0)) : asUrl();
        } catch {
          // The context may have been replaced meanwhile (freshVoiceAfterAway): once more
          // with the new one, before settling for the audio element.
          const fresh = voice();
          kept =
            fresh && fresh !== context ? await fresh.decodeAudioData(bytes.slice(0)).catch(asUrl) : asUrl();
        }
        if (holders.get(id)) inMemory.set(id, kept);
        else if (typeof kept === 'string') URL.revokeObjectURL(kept);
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
  const kept = inMemory.get(id);
  if (!kept || holders.get(id)) return;
  // Never pull a clip from under the line that is playing it.
  if (current?.src === kept || currentSource?.buffer === kept) {
    setTimeout(() => forget(id), keepAfterClose);
    return;
  }
  inMemory.delete(id);
  if (typeof kept === 'string') URL.revokeObjectURL(kept);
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
  said = null;
  setMusicNarrating(false);
  if (currentSource) {
    currentSource.onended = null;
    try {
      currentSource.stop();
    } catch {
      /* Already stopped. */
    }
    // A context left behind when the page came back (freshVoiceAfterAway): close it now.
    const context = currentSource.context;
    if (context !== voiceContext && context instanceof AudioContext) void context.close().catch(() => {});
    currentSource = null;
  }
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
  const kept = inMemory.get(id);
  const context = voice();
  if (kept && typeof kept !== 'string' && context?.state === 'running') {
    const source = context.createBufferSource();
    source.buffer = kept;
    source.connect(context.destination);
    source.onended = () => {
      if (token !== generation) return;
      said = null;
      currentSource = null;
      setMusicNarrating(false);
      onEnd?.();
    };
    currentSource = source;
    setMusicNarrating(true);
    source.start();
    const voice = voiceOf(id);
    if (voice) {
      try {
        const loudness = envelope(kept);
        const startedAt = context.currentTime;
        said = {
          voice,
          level: () => loudness[Math.floor((context.currentTime - startedAt) * envelopeRate)] ?? 0,
        };
      } catch {
        // A mouth that does not move is not worth failing a line for.
      }
    }
    queueMicrotask(() => {
      if (token === generation) onStart?.();
    });
    return;
  }
  // Ask again for Web Audio, for the next line: an interrupted or locked context.
  if (context && context.state !== 'running') void context.resume().catch(() => {});
  const audio = player ?? new Audio();
  let fromMemory = typeof kept === 'string' ? kept : undefined;
  current = audio;
  setMusicNarrating(true);
  audio.onended = () => {
    if (token === generation) {
      said = null;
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
    // The audio element does not say how loud it is: the mouth opens and shuts at the
    // pace of syllables for as long as the clip plays.
    const voice = voiceOf(id);
    if (voice)
      said = {
        voice,
        level: () => {
          if (audio.paused || audio.ended) return 0;
          const at = audio.currentTime;
          return (0.3 + 0.7 * Math.abs(Math.sin(at * 9.5))) * (0.7 + 0.3 * Math.sin(at * 3.1 + 1));
        },
      };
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
    said = null;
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
