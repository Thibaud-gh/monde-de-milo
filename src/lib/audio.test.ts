import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('./menuMusic', () => ({ setMusicNarrating: vi.fn() }));
let instances: FakeAudio[];
class FakeAudio {
  src: string;
  onended: null | (() => void) = null;
  onerror: null | (() => void) = null;
  onplaying: null | (() => void) = null;
  resolve!: () => void;
  reject!: (error: Error) => void;
  pause = vi.fn();
  play = vi.fn(
    () =>
      new Promise<void>((resolve, reject) => {
        this.resolve = resolve;
        this.reject = reject;
      }),
  );
  constructor(src: string) {
    this.src = src;
    instances.push(this);
  }
}
beforeEach(() => {
  vi.resetModules();
  instances = [];
  vi.stubGlobal('Audio', FakeAudio);
});
afterEach(() => vi.unstubAllGlobals());
describe('responsive voice playback', () => {
  it('enables answering at playback start without waiting for the sentence to end', async () => {
    const { playAudio } = await import('./audio');
    const ready = vi.fn();
    const ended = vi.fn();
    playAudio('show-apple', 'Montre-moi la pomme !', ended, undefined, ready);
    expect(ready).not.toHaveBeenCalled();
    instances[0].onplaying?.();
    instances[0].resolve();
    await Promise.resolve();
    expect(ready).toHaveBeenCalledTimes(1);
    expect(ended).not.toHaveBeenCalled();
    instances[0].onended?.();
    expect(ended).toHaveBeenCalledTimes(1);
  });
  it('does not let a cancelled prompt enable objects for the next turn', async () => {
    const { playAudio } = await import('./audio');
    const staleReady = vi.fn();
    const nextReady = vi.fn();
    playAudio('show-apple', 'Apple', undefined, undefined, staleReady);
    const stalePlaying = instances[0].onplaying;
    playAudio('give-bread', 'Bread', undefined, undefined, nextReady);
    stalePlaying?.();
    instances[0].resolve();
    await Promise.resolve();
    expect(staleReady).not.toHaveBeenCalled();
    expect(nextReady).not.toHaveBeenCalled();
    instances[1].onplaying?.();
    expect(nextReady).toHaveBeenCalledTimes(1);
  });
  it('can carry the same audio player from one story page to the next', async () => {
    const { playAudio } = await import('./audio');
    const player = new Audio();
    const firstEnded = vi.fn();
    const nextEnded = vi.fn();
    playAudio('s2-story-1', 'First page', firstEnded, undefined, undefined, player);
    instances[0].onended?.();
    expect(firstEnded).toHaveBeenCalledTimes(1);
    playAudio('s2-story-2', 'Next page', nextEnded, undefined, undefined, player);
    expect(instances).toHaveLength(1);
    expect(instances[0].src).toContain('s2-story-2.mp3');
    instances[0].onended?.();
    expect(nextEnded).toHaveBeenCalledTimes(1);
  });
});
describe('clips kept in memory', () => {
  async function preloaded(id: string) {
    const fetched: string[] = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        fetched.push(url);
        return { ok: true, arrayBuffer: async () => new ArrayBuffer(8) };
      }),
    );
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:clip');
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    const audio = await import('./audio');
    const release = audio.holdAudio([id]);
    await vi.waitFor(() => expect(URL.createObjectURL).toHaveBeenCalled());
    return { audio, fetched, release };
  }
  afterEach(() => vi.restoreAllMocks());
  it('plays a held clip from memory instead of fetching it again', async () => {
    const { audio, fetched } = await preloaded('show-apple');
    expect(fetched[0]).toContain('show-apple.mp3');
    audio.playAudio('show-apple', 'Apple');
    expect(instances[0].src).toBe('blob:clip');
  });
  it('falls back to the file when the copy in memory will not play', async () => {
    const { audio } = await preloaded('show-apple');
    const ready = vi.fn();
    const failed = vi.fn();
    audio.playAudio('show-apple', 'Apple', undefined, failed, ready);
    const first = instances[0];
    const rejectFromMemory = first.reject;
    first.onerror?.();
    expect(first.src).toContain('show-apple.mp3');
    rejectFromMemory(new Error('aborted'));
    await Promise.resolve();
    expect(failed).not.toHaveBeenCalled();
    first.onplaying?.();
    expect(ready).toHaveBeenCalledTimes(1);
  });
  it('lets a clip go a little after its screen closes, unless another screen holds it', async () => {
    const { audio, release } = await preloaded('show-apple');
    vi.useFakeTimers();
    const releaseOther = audio.holdAudio(['show-apple']);
    release();
    vi.advanceTimersByTime(30_000);
    audio.playAudio('show-apple', 'Apple');
    expect(instances[0].src).toBe('blob:clip');
    releaseOther();
    vi.advanceTimersByTime(29_000);
    audio.playAudio('show-apple', 'Apple');
    expect(instances[1].src).toBe('blob:clip');
    audio.stopAudio();
    vi.advanceTimersByTime(1_000);
    audio.playAudio('show-apple', 'Apple');
    expect(instances[2].src).toContain('show-apple.mp3');
    vi.useRealTimers();
  });
});
