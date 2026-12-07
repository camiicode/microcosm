import { describe, it, expect } from 'vitest';
import { generateWorld } from '../generator';
import {
  GRID_W,
  GRID_H,
  TILE_SIZE,
  PETRI_DISH_RADIUS_FRACTION,
  ICE_BAND_TILES,
} from '../../core/config';

/**
 * Pins the visual acceptance criterion of P063-b3b4c: the ICE band must be
 * INSIDE the clip (so it is drawn at all) and must stay free of the glass
 * rings (so it is actually visible). The previous b3 attempt failed here:
 * corner sampling at R = 0.5 put ICE entirely outside the clip.
 */

const R = PETRI_DISH_RADIUS_FRACTION;
const AXIS = Math.min(GRID_W, GRID_H);
const BAND = ICE_BAND_TILES / AXIS;
const R_ICE = R - BAND;

/** World px at the Small preset: clip radius 1500, band inner edge 1488. */
const CLIP_PX = R * AXIS * TILE_SIZE;
const BAND_INNER_PX = R_ICE * AXIS * TILE_SIZE;

/** The glass eats 4 world px inward from the clip radius: white lineWidth 4
 *  centred on R covers R-2..R+2, cyan lineWidth 2 at R-3 covers R-4..R-2. */
const GLASS_INWARD_PX = 4;
/** Minimum visible band required by D2, in world px. */
const MIN_VISIBLE_PX = 6;

const EPS = 1e-9;

function centerDistance(x: number, y: number, w: number, h: number): number {
  return Math.hypot((x + 0.5) / w - 0.5, (y + 0.5) / h - 0.5);
}

/** World-px distance of a tile center from the dish center. */
function centerDistancePx(x: number, y: number, w: number, h: number): number {
  const px = TILE_SIZE;
  return Math.hypot(
    (x + 0.5) * px - (w * px) / 2,
    (y + 0.5) * px - (h * px) / 2,
  );
}

describe('petri edge: visible ICE band (P063-b3b4c)', () => {
  const world = generateWorld({ seed: 42 });

  const ice: { x: number; y: number; d: number; dPx: number }[] = [];
  for (let y = 0; y < world.H; y++) {
    for (let x = 0; x < world.W; x++) {
      if (world.tiles[y * world.W + x]?.t !== 'ICE') continue;
      ice.push({
        x,
        y,
        d: centerDistance(x, y, world.W, world.H),
        dPx: centerDistancePx(x, y, world.W, world.H),
      });
    }
  }

  it('keeps ICE inside the dish clip, not only outside it', () => {
    const inside = ice.filter((t) => t.d < R - EPS);
    expect(ice.length).toBeGreaterThan(0);
    expect(inside.length).toBeGreaterThan(0);
    // And those inside tiles are the band: at or beyond its inner edge.
    for (const t of inside) {
      expect(t.d).toBeGreaterThanOrEqual(R_ICE - EPS);
    }
  });

  it('leaves at least 6 world px of free band under the glass rings', () => {
    const freePx = CLIP_PX - BAND_INNER_PX - GLASS_INWARD_PX;
    expect(ICE_BAND_TILES).toBeGreaterThanOrEqual(2);
    expect(freePx).toBeGreaterThanOrEqual(MIN_VISIBLE_PX);
    // The band itself is the annulus [1488, 1500] px at the Small preset, and
    // the glass starts at 1496, so 1488..1496 is unobstructed.
    expect(BAND_INNER_PX).toBeCloseTo(1488, 6);
    expect(CLIP_PX).toBeCloseTo(1500, 6);
  });

  it('never puts an ICE tile center inside the free band', () => {
    // Free band = [R_ICE - MIN_VISIBLE_PX, R_ICE) in normalized units: the
    // strip worldgen must leave clear so the ring does not bleed inward.
    const freeBandInner = R_ICE - MIN_VISIBLE_PX / (AXIS * TILE_SIZE);
    for (const t of ice) {
      expect(t.d).toBeGreaterThanOrEqual(R_ICE - EPS);
      expect(t.d).toBeGreaterThan(freeBandInner);
    }
    // In world px: the nearest ICE center is never closer than 1488.
    const nearest = Math.min(...ice.map((t) => t.dPx));
    expect(nearest).toBeGreaterThanOrEqual(BAND_INNER_PX - EPS);
  });

  it('pins the ICE density of the inward-shifted band (0.227 +/- 0.02)', () => {
    const pct = ice.length / (world.W * world.H);
    const geometric = 1 - Math.PI * R_ICE * R_ICE;
    expect(pct).toBeGreaterThan(0.227 - 0.02);
    expect(pct).toBeLessThan(0.227 + 0.02);
    // The measured fraction follows the geometry of the shifted circle.
    expect(pct).toBeCloseTo(geometric, 1);
  });
});
