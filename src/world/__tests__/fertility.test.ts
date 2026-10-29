import { describe, it, expect } from 'vitest';
import { generateWorld } from '../generator';
import { isWalkableActive } from '../terrain';

describe('fertility patches', () => {
  it('produces 15-40% fertile tiles on walkable land', () => {
    for (let seed = 1; seed <= 10; seed++) {
      const w = generateWorld({ seed });
      let walkable = 0;
      let fertile = 0;
      for (const t of w.tiles) {
        if (!t || !isWalkableActive(t.t)) continue;
        walkable++;
        if (t.fertile) fertile++;
      }
      const pct = fertile / walkable;
      expect(pct).toBeGreaterThan(0.15);
      expect(pct).toBeLessThan(0.40);
    }
  });

  it('fertile tiles start with food; non-fertile start at 0', () => {
    const w = generateWorld({ seed: 1 });
    for (const t of w.tiles) {
      if (!t) continue;
      if (t.fertile) {
        expect(t.food).toBeGreaterThan(0);
      } else {
        expect(t.food).toBe(0);
      }
    }
  });

  it('fertile tiles are clustered, not speckled', () => {
    const w = generateWorld({ seed: 1 });
    let walkable = 0;
    let fertile = 0;
    for (const t of w.tiles) {
      if (!t || t.t === 'WATER') continue;
      walkable++;
      if (t.fertile) fertile++;
    }
    const globalRate = fertile / walkable;

    let adjFertile = 0;
    let adjTotal = 0;
    for (let y = 1; y < w.H - 1; y++) {
      for (let x = 1; x < w.W - 1; x++) {
        const t = w.tiles[y * w.W + x];
        if (!t || !t.fertile) continue;
        const right = w.tiles[y * w.W + (x + 1)];
        const down = w.tiles[(y + 1) * w.W + x];
        if (right) { adjTotal++; if (right.fertile) adjFertile++; }
        if (down) { adjTotal++; if (down.fertile) adjFertile++; }
      }
    }
    const adjacencyRate = adjTotal ? adjFertile / adjTotal : 0;

    // If speckled randomly, adjacencyRate ≈ globalRate.
    // Clustering makes it significantly higher.
    expect(adjacencyRate).toBeGreaterThan(globalRate * 2);
  });

  it('fertile tiles never appear on water, sand, mountain or snow', () => {
    const w = generateWorld({ seed: 1 });
    for (const t of w.tiles) {
      if (!t) continue;
      if (t.fertile) {
        expect(t.t).not.toBe('WATER');
        expect(t.t).not.toBe('SAND');
        expect(t.t).not.toBe('MOUNTAIN');
        expect(t.t).not.toBe('SNOW');
      }
    }
  });
});
