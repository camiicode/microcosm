import { describe, it, expect } from 'vitest';
import { generateWorld } from '../generator';

describe('T4: generator determinism', () => {
  it('same seed, default size → deep-equal worlds', () => {
    const w1 = generateWorld({ seed: 42 });
    const w2 = generateWorld({ seed: 42 });

    expect(w1.W).toBe(w2.W);
    expect(w1.H).toBe(w2.H);
    expect(w1.tiles.length).toBe(w2.tiles.length);
    expect(w1.tiles).toEqual(w2.tiles);
  });

  it('different seeds → tiles NOT deep-equal', () => {
    const w1 = generateWorld({ seed: 42 });
    const w2 = generateWorld({ seed: 43 });

    expect(w1.tiles).not.toEqual(w2.tiles);

    // Additionally assert at least one tile differs in t or food
    let foundDifference = false;
    for (let i = 0; i < w1.tiles.length; i++) {
      const t1 = w1.tiles[i];
      const t2 = w2.tiles[i];
      if (!t1 || !t2) continue;
      if (t1.t !== t2.t || t1.food !== t2.food) {
        foundDifference = true;
        break;
      }
    }
    expect(foundDifference).toBe(true);
  });

  it('custom size → deep-equal and correct dimensions', () => {
    const w1 = generateWorld({ seed: 7, w: 20, h: 20 });
    const w2 = generateWorld({ seed: 7, w: 20, h: 20 });

    expect(w1.W).toBe(20);
    expect(w1.H).toBe(20);
    expect(w1.tiles.length).toBe(400);
    expect(w1.tiles).toEqual(w2.tiles);
  });

  it('invariant: every tile is defined with valid fields for seeds [1, 42, 999]', () => {
    const seeds = [1, 42, 999];

    for (const seed of seeds) {
      const world = generateWorld({ seed });

      for (let i = 0; i < world.tiles.length; i++) {
        const tile = world.tiles[i];

        expect(tile).toBeDefined();
      if (!tile) continue;
      expect(typeof tile.t).toBe('string');
      expect(tile.food).toBeGreaterThanOrEqual(0);
      expect(tile.degradation).toBeGreaterThanOrEqual(0);
      expect(Number.isFinite(tile.food)).toBe(true);
      }
    }
  });

  it('fertility consistency: fertile tiles have food > 0, non-fertile have food === 0', () => {
    const world = generateWorld({ seed: 42 });

    for (const tile of world.tiles) {
      if (!tile) continue;
      if (tile.fertile) {
        expect(tile.food).toBeGreaterThan(0);
      } else {
        expect(tile.food).toBe(0);
      }
    }
  });
});
