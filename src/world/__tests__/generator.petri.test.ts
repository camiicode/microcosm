import { describe, it, expect } from 'vitest';
import { generateWorld } from '../generator';
import {
  GRID_W,
  GRID_H,
  PETRI_DISH_RADIUS_FRACTION,
  ICE_BAND_TILES,
} from '../../core/config';
import { isWalkable, isWalkableActive, terrainSpeed } from '../terrain';

const R = PETRI_DISH_RADIUS_FRACTION;
/** The ICE mask is sampled at the tile CENTER and starts this far inward from
 *  the clip radius (P063-b3b4c), so a pale band survives under the glass. */
const BAND = ICE_BAND_TILES / Math.min(GRID_W, GRID_H);
const R_ICE = R - BAND;
const EPS = 1e-6;

/** Distance of the tile center from the grid center, in normalized units. */
function centerDistance(x: number, y: number, w: number, h: number): number {
  return Math.hypot((x + 0.5) / w - 0.5, (y + 0.5) / h - 0.5);
}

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

  it('covers the geometrically expected fraction of the grid (1 - pi*R_ICE^2)', () => {
    const w = generateWorld({ seed: 42 });
    let ice = 0;
    for (const t of w.tiles) {
      if (t?.t === 'ICE') ice++;
    }
    const pct = ice / (w.W * w.H);
    expect(ice).toBeGreaterThan(0);
    // Derived from geometry, not a magic number: the fraction of the unit
    // square outside a circle of radius R_ICE is 1 - pi*R_ICE^2. Because the
    // mask now starts ICE_BAND_TILES inward from the clip radius (P063-b3b4c),
    // the circle is smaller: at R = 0.5 and a 2-tile band that is
    // 1 - pi*0.496^2 ~ 0.227 instead of the old 0.215. The 0.02 tolerance
    // absorbs tile-grid quantization: sampling tile CENTERS can only make the
    // band one tile wider or narrower, which is ~0.0026 of the area per tile.
    const expectedOutside = 1 - Math.PI * R_ICE * R_ICE;
    expect(expectedOutside).toBeCloseTo(0.227, 2);
    expect(pct).toBeGreaterThan(expectedOutside - 0.02);
    expect(pct).toBeLessThan(expectedOutside + 0.02);
  });

  it('places every ICE tile center at or beyond the inner edge of the band', () => {
    const w = generateWorld({ seed: 42 });
    for (let y = 0; y < w.H; y++) {
      for (let x = 0; x < w.W; x++) {
        const t = w.tiles[y * w.W + x];
        if (t?.t !== 'ICE') continue;
        expect(centerDistance(x, y, w.W, w.H)).toBeGreaterThan(R_ICE - EPS);
      }
    }
  });

  it('keeps every non-ICE tile center inside the inner edge of the band', () => {
    const w = generateWorld({ seed: 42 });
    for (let y = 0; y < w.H; y++) {
      for (let x = 0; x < w.W; x++) {
        const t = w.tiles[y * w.W + x];
        if (!t || t.t === 'ICE') continue;
        expect(centerDistance(x, y, w.W, w.H)).toBeLessThan(R_ICE + EPS);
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
