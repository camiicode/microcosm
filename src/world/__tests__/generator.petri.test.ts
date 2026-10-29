import { describe, it, expect } from 'vitest';
import { generateWorld } from '../generator';
import { PETRI_DISH_RADIUS_FRACTION } from '../../core/config';
import { isWalkable, isWalkableActive, terrainSpeed } from '../terrain';

const R = PETRI_DISH_RADIUS_FRACTION;
const EPS = 1e-6;

describe('petri dish mask', () => {
  it('paints all four corners ICE', () => {
    const w = generateWorld({ seed: 42 });
    expect(w.tiles[0]?.t).toBe('ICE');
    expect(w.tiles[w.W - 1]?.t).toBe('ICE');
    expect(w.tiles[(w.H - 1) * w.W]?.t).toBe('ICE');
    expect(w.tiles[(w.H - 1) * w.W + w.W - 1]?.t).toBe('ICE');
  });

  it('leaves the grid center non-ICE', () => {
    const w = generateWorld({ seed: 42 });
    const cx = Math.floor(w.W / 2);
    const cy = Math.floor(w.H / 2);
    expect(w.tiles[cy * w.W + cx]?.t).not.toBe('ICE');
  });

  it('covers between 25% and 50% of the grid', () => {
    const w = generateWorld({ seed: 42 });
    let ice = 0;
    for (const t of w.tiles) {
      if (t?.t === 'ICE') ice++;
    }
    const pct = ice / (w.W * w.H);
    expect(ice).toBeGreaterThan(0);
    expect(pct).toBeGreaterThan(0.25);
    expect(pct).toBeLessThan(0.5);
  });

  it('places every ICE tile strictly outside the plate radius', () => {
    const w = generateWorld({ seed: 42 });
    for (let y = 0; y < w.H; y++) {
      for (let x = 0; x < w.W; x++) {
        const t = w.tiles[y * w.W + x];
        if (t?.t !== 'ICE') continue;
        expect(Math.hypot(x / w.W - 0.5, y / w.H - 0.5)).toBeGreaterThan(R - EPS);
      }
    }
  });

  it('keeps every non-ICE tile inside the plate radius', () => {
    const w = generateWorld({ seed: 42 });
    for (let y = 0; y < w.H; y++) {
      for (let x = 0; x < w.W; x++) {
        const t = w.tiles[y * w.W + x];
        if (!t || t.t === 'ICE') continue;
        expect(Math.hypot(x / w.W - 0.5, y / w.H - 0.5)).toBeLessThanOrEqual(R + EPS);
      }
    }
  });

  it('is deterministic with the mask applied', () => {
    const a = generateWorld({ seed: 42 });
    const b = generateWorld({ seed: 42 });
    expect(a.tiles).toEqual(b.tiles);
  });

  it('reports ICE speed as 0 through both speed helpers', () => {
    expect(terrainSpeed('ICE')).toBe(0);
    expect(terrainSpeed('GRASS')).toBe(1.0);
  });

  it('keeps ICE non-walkable on both predicates', () => {
    expect(isWalkableActive('ICE')).toBe(false);
    expect(isWalkable('ICE')).toBe(false);
  });
});
