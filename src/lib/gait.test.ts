import { describe, expect, it } from 'vitest';
import { flight, footHeight, gaitCss, gaits, groundSeconds, legPose } from './gait';

// The two legs are half a cycle apart.
const moments = Array.from({ length: 200 }, (_, i) => i / 200);
const down = (gait: (typeof gaits)['walk'], t: number) =>
  [legPose(gait, t).onGround, legPose(gait, t + 0.5).onGround].filter(Boolean).length;

describe('walking and running from the side', () => {
  it('keeps a foot on the ground through the whole walk, and both at each step', () => {
    const feet = moments.map(t => down(gaits.walk, t));
    expect(Math.min(...feet)).toBe(1);
    expect(Math.max(...feet)).toBe(2);
  });

  it('never has both feet down in the run, and leaves the ground between steps', () => {
    const feet = moments.map(t => down(gaits.run, t));
    expect(Math.max(...feet)).toBe(1);
    expect(feet.filter(count => count === 0).length).toBeGreaterThan(moments.length / 5);
  });

  it('rests a foot exactly on the ground while it carries the body, and lifts it after', () => {
    for (const gait of Object.values(gaits))
      for (const t of moments) {
        const height = footHeight(gait, t);
        if (legPose(gait, t).onGround) expect(Math.abs(height)).toBeLessThan(0.01);
        else expect(height).toBeGreaterThan(-0.01);
      }
  });

  it('lifts the body between two running steps only, and never in the walk', () => {
    for (const t of moments) {
      expect(flight(gaits.walk, t)).toBe(0);
      if (down(gaits.run, t)) expect(flight(gaits.run, t)).toBe(0);
      else expect(flight(gaits.run, t)).toBeGreaterThanOrEqual(0);
    }
    expect(Math.max(...moments.map(t => flight(gaits.run, t)))).toBeGreaterThan(0.95);
  });

  it('carries the running foot much higher, and takes quicker steps', () => {
    const highest = (gait: (typeof gaits)['walk']) => Math.max(...moments.map(t => footHeight(gait, t)));
    expect(highest(gaits.run)).toBeGreaterThan(3 * highest(gaits.walk));
    expect(gaits.run.seconds).toBeLessThan(gaits.walk.seconds / 2);
  });

  it('slides the grass under the feet faster for the run', () => {
    expect(groundSeconds(gaits.run, 46, 340)).toBeLessThan(groundSeconds(gaits.walk, 46, 340) / 3);
  });

  it('matches the stylesheet the app loads', async () => {
    await expect(gaitCss()).toMatchFileSnapshot('../garden-gait.css');
  });
});
