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

  it('covers the geometrically expected fraction of the grid (1 - pi*R^2)', () => {
    const w = generateWorld({ seed: 42 });
    let ice = 0;
    for (const t of w.tiles) {
      if (t?.t === 'ICE') ice++;
    }
    const pct = ice / (w.W * w.H);
    expect(ice).toBeGreaterThan(0);
    // Derived from geometry, not a magic number: the fraction of the unit square
    // outside an inscribed circle of radius R is 1 - pi*R^2. At R=0.45 that is
    // ~0.364; at R=0.5 (the "Petri Dish Small" preset) it is ~0.215. The 0.01
    // tolerance absorbs tile-grid quantization (corners are sampled per tile).
    const expectedOutside = 1 - Math.PI * R * R;
    expect(pct).toBeGreaterThan(expectedOutside - 0.01);
    expect(pct).toBeLessThan(expectedOutside + 0.01);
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
