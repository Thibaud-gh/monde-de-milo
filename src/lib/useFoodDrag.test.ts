import { describe, expect, it } from 'vitest';
import { releasedAs } from './useFoodDrag';

const start = { x: 100, y: 100, moved: false };

describe('telling a tap from a drag', () => {
  it('treats a finger lifted where it landed as a tap, even over the target', () => {
    expect(releasedAs(start, 100, 100, false)).toBe('tap');
    expect(releasedAs(start, 108, 108, true)).toBe('tap');
  });
  it('gives the food when it is released on the target', () => {
    expect(releasedAs(start, 100, 300, true)).toBe('give');
  });
  it('reports a drag released elsewhere as unfinished, not as an answer', () => {
    expect(releasedAs(start, 300, 100, false)).toBe('incomplete');
  });
  it('recognises a quick drag from the release position when no move was reported', () => {
    expect(releasedAs({ ...start, moved: false }, 100, 114, true)).toBe('give');
  });
  it('keeps a food that left its place a drag only where the game asks for it', () => {
    const wandered = { ...start, moved: true };
    expect(releasedAs(wandered, 101, 101, false, true)).toBe('incomplete');
    expect(releasedAs(wandered, 101, 101, false)).toBe('tap');
  });
});
