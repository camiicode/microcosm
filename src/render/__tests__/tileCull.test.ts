import { describe, it, expect } from 'vitest';
import { isTileVisibleInDish } from '../canvas';
import { PETRI_DISH_RADIUS_FRACTION, GRID_W, GRID_H, TILE_SIZE } from '../../core/config';

/**
 * P063-f-real: `buildTerrainCache` skips tiles whose pixels the dish clip in
 * `renderWorld` would discard. The predicate must be conservative in exactly
 * one direction — never cull a tile that has even one pixel inside the circle —
 * otherwise the plate would develop transparent bites at the rim.
 *
 * Production preset is 500x500 tiles at 6 px with R = 0.5.
 */

const W = 500;
const H = 500;
const T = 6;
const R = 0.5;

function culledCount(worldW: number, worldH: number, tile: number, radiusFraction: number): number {
  let culled = 0;
  for (let y = 0; y < worldH; y++) {
    for (let x = 0; x < worldW; x++) {
      if (!isTileVisibleInDish(x, y, worldW, worldH, tile, radiusFraction)) culled++;
    }
  }
  return culled;
}

describe('isTileVisibleInDish', () => {
  it('culls the four corners of the grid at R=0.5', () => {
    expect(isTileVisibleInDish(0, 0, W, H, T, R)).toBe(false);
    expect(isTileVisibleInDish(W - 1, 0, W, H, T, R)).toBe(false);
    expect(isTileVisibleInDish(0, H - 1, W, H, T, R)).toBe(false);
    expect(isTileVisibleInDish(W - 1, H - 1, W, H, T, R)).toBe(false);
  });

  it('keeps the centre tile', () => {
    expect(isTileVisibleInDish(250, 250, W, H, T, R)).toBe(true);
    expect(isTileVisibleInDish(249, 249, W, H, T, R)).toBe(true);
  });

  it('keeps edge-centre tiles (the dish touches the grid edges at R=0.5)', () => {
    expect(isTileVisibleInDish(250, 0, W, H, T, R)).toBe(true);
    expect(isTileVisibleInDish(250, H - 1, W, H, T, R)).toBe(true);
    expect(isTileVisibleInDish(0, 250, W, H, T, R)).toBe(true);
    expect(isTileVisibleInDish(W - 1, 250, W, H, T, R)).toBe(true);
  });

  it('culls roughly the 1 - pi/4 shell of the grid', () => {
    const culled = culledCount(W, H, T, R);
    const expected = (1 - Math.PI / 4) * W * H; // ~53,650 at R=0.5
    expect(culled).toBeGreaterThan(expected * 0.95);
    expect(culled).toBeLessThan(expected * 1.05);
  });

  it('culls strictly more as the radius shrinks', () => {
    const at05 = culledCount(W, H, T, R);
    const at03 = culledCount(W, H, T, 0.3);
    expect(at03).toBeGreaterThan(at05);
    // and a wider dish culls not just more but the full outside area
    expect(at05).toBeGreaterThan(0);
  });

  it('never culls a tile that still has a corner inside the circle', () => {
    const cx = (W * T) / 2;
    const cy = (H * T) / 2;
    const r = Math.min(W, H) * T * R;
    let checked = 0;
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        if (isTileVisibleInDish(x, y, W, H, T, R)) continue;
        checked++;
        // A culled tile is wholly outside the closed disc: every corner is out.
        for (const [px, py] of [
          [x * T, y * T],
          [x * T + T, y * T],
          [x * T, y * T + T],
          [x * T + T, y * T + T],
        ] as const) {
          const dx = px - cx;
          const dy = py - cy;
          expect(dx * dx + dy * dy).toBeGreaterThan(r * r);
        }
      }
    }
    // The check above must actually have run over the shell.
    expect(checked).toBeGreaterThan(50_000);
  });

  it('is symmetric under a 180-degree rotation of the grid', () => {
    for (let y = 0; y < H; y += 7) {
      for (let x = 0; x < W; x += 7) {
        expect(isTileVisibleInDish(x, y, W, H, T, R)).toBe(
          isTileVisibleInDish(W - 1 - x, H - 1 - y, W, H, T, R),
        );
      }
    }
  });

  it('is pure: repeated calls with the same arguments agree', () => {
    const samples = [
      [0, 0],
      [250, 250],
      [250, 0],
      [100, 400],
    ] as const;
    for (const [x, y] of samples) {
      const first = isTileVisibleInDish(x, y, W, H, T, R);
      for (let i = 0; i < 10; i++) {
        expect(isTileVisibleInDish(x, y, W, H, T, R)).toBe(first);
      }
    }
  });

  it('keeps the whole grid when the radius covers it (R=1.0)', () => {
    // r = min(500,500)*6*1.0 = 3000 px; the grid corner is sqrt(1500^2+1500^2)
    // = 2121 px from the centre, so even (0,0) is inside.
    expect(isTileVisibleInDish(0, 0, W, H, T, 1.0)).toBe(true);
    expect(culledCount(W, H, T, 1.0)).toBe(0);
  });

  it('uses the min dimension for the radius on a non-square grid', () => {
    const w = 100;
    const h = 60;
    // r = min(100,60)*6*0.5 = 180 px, centre (300, 180).
    expect(isTileVisibleInDish(50, 30, w, h, T, R)).toBe(true); // centre tile
    expect(isTileVisibleInDish(0, 30, w, h, T, R)).toBe(false); // 294 px left of centre
    expect(isTileVisibleInDish(0, 0, w, h, T, R)).toBe(false);
  });

  it('matches the production preset constants', () => {
    expect(GRID_W).toBe(500);
    expect(GRID_H).toBe(500);
    expect(TILE_SIZE).toBe(6);
    expect(PETRI_DISH_RADIUS_FRACTION).toBe(0.5);
  });
});
