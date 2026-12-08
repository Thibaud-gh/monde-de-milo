import { afterEach, describe, expect, it, vi } from 'vitest';

async function load() {
  vi.resetModules();
  return import('./platform');
}
afterEach(() => vi.unstubAllGlobals());

describe('which app this is', () => {
  it('is the parent’s browser tab by default', async () => {
    vi.stubGlobal('window', {});
    vi.stubGlobal('navigator', {});
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
    const { homeScreenApp, childApp } = await load();
    expect(homeScreenApp).toBe(false);
    expect(childApp).toBe(false);
  });
  it('is the child’s app when opened from the iPad home screen', async () => {
    vi.stubGlobal('window', {});
    vi.stubGlobal('navigator', { standalone: true });
    const { homeScreenApp, childApp } = await load();
    expect(homeScreenApp).toBe(true);
    expect(childApp).toBe(true);
  });
  it('is the child’s app when installed in standalone display mode', async () => {
    vi.stubGlobal('window', {});
    vi.stubGlobal('navigator', {});
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: query === '(display-mode: standalone)' }));
    const { childApp } = await load();
    expect(childApp).toBe(true);
  });
});
