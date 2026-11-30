import { beforeEach, describe, expect, it, vi } from 'vitest';

const KEY = 'milo-progress-v1';
const COPY = 'milo-progress-v1-unreadable';
let saved: Map<string, string>;

async function openStore() {
  vi.resetModules();
  const store = await import('./store');
  await store.initializeStore();
  return store;
}
function copies(): string[] {
  return JSON.parse(saved.get(COPY)!).map((copy: { raw: string }) => copy.raw);
}
async function settle() {
  await new Promise(resolve => setTimeout(resolve, 0));
}

beforeEach(() => {
  saved = new Map();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => saved.get(key) ?? null,
    setItem: (key: string, value: string) => void saved.set(key, value),
  });
  vi.stubGlobal('window', { addEventListener: vi.fn(), dispatchEvent: vi.fn() });
});

describe('saved progress that cannot be read', () => {
  it('loads a valid save without a warning or a copy', async () => {
    saved.set(KEY, JSON.stringify({ profileId: 'p', events: [], lesson: 2 }));
    const store = await openStore();
    expect(store.getStore().lesson).toBe(2);
    expect(store.getPersistenceError()).toBe('');
    expect(saved.has(COPY)).toBe(false);
  });

  it('sets the unreadable save aside before a new event replaces it', async () => {
    saved.set(KEY, '{"profileId":"p","events":[{"id":"precious"');
    const store = await openStore();
    expect(copies()).toEqual(['{"profileId":"p","events":[{"id":"precious"']);
    expect(store.getPersistenceError()).toContain('unreadable copy');

    store.record({ kind: 'assessment', term: 'Bonjour !', level: 'prompted', note: '', lesson: 1 });
    await settle();
    expect(JSON.parse(saved.get(KEY)!).events).toHaveLength(1);
    expect(copies()[0]).toContain('precious');
    // Saving successfully must not hide that earlier records were not loaded.
    expect(store.getPersistenceError()).toContain('unreadable copy');
  });

  it('keeps earlier unreadable copies and does not repeat one', async () => {
    saved.set(KEY, 'first unreadable save');
    await openStore();
    await openStore();
    expect(copies()).toEqual(['first unreadable save']);
    saved.set(KEY, 'second unreadable save');
    await openStore();
    expect(copies()).toEqual(['first unreadable save', 'second unreadable save']);
  });

  it('treats a save of the wrong shape as unreadable', async () => {
    saved.set(KEY, JSON.stringify({ profileId: 'p', events: 'none', lesson: 1 }));
    const store = await openStore();
    expect(store.getStore().events).toEqual([]);
    expect(saved.has(COPY)).toBe(true);
  });
});
