import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createHold, holdDelay } from './hold';

describe('telling a hold from a tap', () => {
  let held: number;
  let pressing: boolean[];
  let hold: ReturnType<typeof createHold>;
  beforeEach(() => {
    vi.useFakeTimers();
    held = 0;
    pressing = [];
    hold = createHold({ onHold: () => held++, onPressing: value => pressing.push(value) });
  });
  afterEach(() => vi.useRealTimers());

  it('takes presses lifted at 150 and 250 ms for taps, and one held 350 ms for a hold', () => {
    for (const ms of [150, 250]) {
      hold.down(50, 50);
      vi.advanceTimersByTime(ms);
      hold.up();
      expect(hold.click()).toBe(true);
    }
    expect(held).toBe(0);
    hold.down(50, 50);
    vi.advanceTimersByTime(350);
    expect(held).toBe(1);
    hold.up();
    expect(hold.click()).toBe(false);
  });
  it('lets a short press through as a tap', () => {
    hold.down(50, 50);
    vi.advanceTimersByTime(holdDelay - 1);
    hold.up();
    expect(hold.click()).toBe(true);
    vi.advanceTimersByTime(holdDelay * 2);
    expect(held).toBe(0);
    expect(pressing).toEqual([true, false]);
  });
  it('acts at the delay with the finger still down, and swallows the click after the lift', () => {
    hold.down(50, 50);
    vi.advanceTimersByTime(holdDelay);
    expect(held).toBe(1);
    expect(pressing).toEqual([true, false]);
    vi.advanceTimersByTime(2000);
    hold.up();
    expect(hold.click()).toBe(false);
    expect(held).toBe(1);
  });
  it('lets the next tap through once the held click has been swallowed', () => {
    hold.down(50, 50);
    vi.advanceTimersByTime(holdDelay);
    hold.up();
    hold.click();
    hold.down(50, 50);
    hold.up();
    expect(hold.click()).toBe(true);
    expect(held).toBe(1);
  });
  it('does not swallow a later click when none followed the lift', () => {
    hold.down(50, 50);
    vi.advanceTimersByTime(holdDelay);
    hold.up();
    vi.advanceTimersByTime(1000);
    expect(hold.click()).toBe(true);
  });
  it('sends nothing when the finger moves more than a few pixels', () => {
    hold.down(50, 50);
    hold.move(54, 56);
    vi.advanceTimersByTime(100);
    hold.move(50, 62);
    vi.advanceTimersByTime(holdDelay);
    hold.up();
    expect(held).toBe(0);
    expect(hold.click()).toBe(false);
  });
  it('keeps a hold whose finger trembles a little', () => {
    hold.down(50, 50);
    hold.move(56, 57);
    vi.advanceTimersByTime(holdDelay);
    expect(held).toBe(1);
  });
  it('sends nothing when the browser takes the touch for a scroll', () => {
    hold.down(50, 50);
    vi.advanceTimersByTime(holdDelay / 2);
    hold.cancel();
    vi.advanceTimersByTime(holdDelay);
    expect(held).toBe(0);
    expect(pressing).toEqual([true, false]);
  });
  it('stops when the button is disabled mid-press', () => {
    hold.down(50, 50);
    vi.advanceTimersByTime(holdDelay / 2);
    hold.dispose();
    vi.advanceTimersByTime(holdDelay);
    expect(held).toBe(0);
    expect(hold.click()).toBe(true);
  });
});
