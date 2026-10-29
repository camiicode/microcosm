import { describe, it, expect } from 'vitest';
import { shouldRebuildWheat, WHEAT_FALLBACK_FRAMES } from '../canvas';

/**
 * These tests cover the wheat-cache scheduling decision in isolation.
 * `shouldRebuildWheat` is the single predicate `renderWorld` uses to decide
 * whether to rebuild the wheat overlay, so exhaustive coverage here is
 * equivalent to covering the render gate without a DOM (P063-e).
 */

describe('WHEAT_FALLBACK_FRAMES', () => {
  it('is 24 frames (P063-e: 4x fewer rebuilds than the old 6-frame cadence)', () => {
    expect(WHEAT_FALLBACK_FRAMES).toBe(24);
  });

  it('is a finite positive integer', () => {
    expect(Number.isInteger(WHEAT_FALLBACK_FRAMES)).toBe(true);
    expect(WHEAT_FALLBACK_FRAMES).toBeGreaterThan(0);
  });
});

describe('shouldRebuildWheat', () => {
  it('rebuilds immediately when dirty, regardless of the frame counter', () => {
    for (const frames of [0, 1, 5, 23, 24, 25, 1000]) {
      expect(shouldRebuildWheat(true, frames)).toBe(true);
    }
  });

  it('does not rebuild while clean and below the fallback', () => {
    for (const frames of [0, 1, 2, 10, 22, 23]) {
      expect(shouldRebuildWheat(false, frames)).toBe(false);
    }
  });

  it('rebuilds at the fallback boundary (inclusive)', () => {
    expect(shouldRebuildWheat(false, WHEAT_FALLBACK_FRAMES - 1)).toBe(false);
    expect(shouldRebuildWheat(false, WHEAT_FALLBACK_FRAMES)).toBe(true);
  });

  it('keeps rebuilding past the fallback (counter can overshoot before a reset)', () => {
    for (const frames of [25, 48, 999]) {
      expect(shouldRebuildWheat(false, frames)).toBe(true);
    }
  });

  it('is monotonic in the frame counter: once it fires, every later frame fires', () => {
    let previous = false;
    for (let frames = 0; frames <= 60; frames++) {
      const current = shouldRebuildWheat(false, frames);
      if (previous) expect(current).toBe(true);
      previous = current;
    }
  });

  it('treats a negative counter as clean and below the fallback (defensive)', () => {
    expect(shouldRebuildWheat(false, -1)).toBe(false);
    expect(shouldRebuildWheat(true, -1)).toBe(true);
  });

  it('dirty is a hard override even at the fallback boundary', () => {
    expect(shouldRebuildWheat(true, WHEAT_FALLBACK_FRAMES)).toBe(true);
    expect(shouldRebuildWheat(false, WHEAT_FALLBACK_FRAMES)).toBe(true);
  });

  it('is pure: repeated calls with the same input agree', () => {
    for (const [dirty, frames] of [
      [true, 0],
      [false, 23],
      [false, 24],
    ] as const) {
      expect(shouldRebuildWheat(dirty, frames)).toBe(shouldRebuildWheat(dirty, frames));
    }
  });

  it('models the exact cadence renderWorld produces over 100 frames', () => {
    // Mirrors the render gate: increment, test, and on rebuild reset the
    // counter and clear the dirty flag.
    let counter = 0;
    let dirty = true; // initial module value: first frame always builds
    const rebuildFrames: number[] = [];
    for (let frame = 1; frame <= 100; frame++) {
      counter += 1;
      if (shouldRebuildWheat(dirty, counter)) {
        rebuildFrames.push(frame);
        counter = 0;
        dirty = false;
      }
    }
    // Frame 1 = initial build; afterwards exactly one rebuild per 24 frames.
    expect(rebuildFrames).toEqual([1, 25, 49, 73, 97]);
  });

  it('models a mid-run dirty request: rebuild lands on the very next frame', () => {
    let counter = 0;
    let dirty = true;
    const rebuildFrames: number[] = [];
    for (let frame = 1; frame <= 40; frame++) {
      if (frame === 10) dirty = true; // e.g. markWheatDirty() between frames
      counter += 1;
      if (shouldRebuildWheat(dirty, counter)) {
        rebuildFrames.push(frame);
        counter = 0;
        dirty = false;
      }
    }
    // Frame 1 initial, frame 10 dirty, frame 25 dirty-cleared counter hits 24
    // (15 frames after frame 10), i.e. 10 + 24 = 34.
    expect(rebuildFrames).toEqual([1, 10, 34]);
  });

  it('drops the rebuild rate from 10/s to ~2.5/s at 60 FPS', () => {
    let counter = 0;
    let dirty = true;
    let rebuilds = 0;
    for (let frame = 1; frame <= 600; frame++) {
      counter += 1;
      if (shouldRebuildWheat(dirty, counter)) {
        rebuilds += 1;
        counter = 0;
        dirty = false;
      }
    }
    // 600 frames = 10 s. Old cadence: every 6 frames = 100 rebuilds.
    expect(rebuilds).toBe(25); // frame 1 + one every 24 frames (1 + 24k <= 600)
    expect(rebuilds).toBeLessThan(100 / 3);
  });
});
