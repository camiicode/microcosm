// P066 — live island minimap.
//
// The map is a 200x200 snapshot of the terrain. When the renderer's
// offscreen terrain cache exists it is scaled down directly (cheapest
// and pixel-accurate); otherwise a pure downsample of the tile grid is
// used, which is also what the unit tests exercise.

import type { TerrainType, WorldState } from '../../core/state';

export const MINIMAP_SIZE = 200;
export const MINIMAP_REFRESH_MS = 1000;

const TERRAIN_RGB: Record<TerrainType, readonly [number, number, number]> = {
  WATER: [14, 45, 68],
  SAND: [214, 196, 132],
  GRASS: [74, 140, 66],
  FOREST: [31, 86, 48],
  MOUNTAIN: [110, 110, 110],
  SNOW: [226, 232, 240],
  ICE: [190, 225, 235],
};

/** Neutral colour for a missing tile or a gap in the grid. */
const EMPTY_RGB: readonly [number, number, number] = [0, 12, 24];

let lastDrawMs = Number.NEGATIVE_INFINITY;

/** Forget the throttle so the next update draws immediately. */
export function resetMinimapThrottle(): void {
  lastDrawMs = Number.NEGATIVE_INFINITY;
}

/** True when `intervalMs` elapsed since the last accepted draw. */
export function shouldRefreshMinimap(
  nowMs: number,
  lastMs: number,
  intervalMs = MINIMAP_REFRESH_MS,
): boolean {
  return nowMs - lastMs >= intervalMs;
}

/**
 * Nearest-tile downsample of the world grid to `size` x `size` RGBA
 * pixels. Pure: reads only the tile array, no canvas or DOM access, so
 * it is used both as the minimap fallback and by its unit test.
 */
export function downsampleTerrain(
  tiles: readonly ({ t: TerrainType } | null | undefined)[],
  worldW: number,
  worldH: number,
  size = MINIMAP_SIZE,
): Uint8ClampedArray {
  const out = new Uint8ClampedArray(size * size * 4);
  if (worldW <= 0 || worldH <= 0) {
    return out;
  }
  for (let py = 0; py < size; py++) {
    const ty = Math.min(worldH - 1, Math.floor((py / size) * worldH));
    for (let px = 0; px < size; px++) {
      const tx = Math.min(worldW - 1, Math.floor((px / size) * worldW));
      const tile = tiles[ty * worldW + tx];
      const rgb = tile ? TERRAIN_RGB[tile.t] : EMPTY_RGB;
      const offset = (py * size + px) * 4;
      out[offset] = rgb[0];
      out[offset + 1] = rgb[1];
      out[offset + 2] = rgb[2];
      out[offset + 3] = 255;
    }
  }
  return out;
}

/**
 * Repaint the minimap canvas, at most once per MINIMAP_REFRESH_MS.
 * `source` is the renderer's offscreen terrain cache (or null).
 * Returns true when this call actually painted.
 */
export function updateMinimap(
  canvas: HTMLCanvasElement,
  source: CanvasImageSource | null,
  world: WorldState,
  nowMs: number,
): boolean {
  if (!shouldRefreshMinimap(nowMs, lastDrawMs)) return false;
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;
  lastDrawMs = nowMs;

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (source) {
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
    return true;
  }
  const image = ctx.createImageData(canvas.width, canvas.height);
  image.data.set(
    downsampleTerrain(world.tiles, world.W, world.H, canvas.width),
  );
  ctx.putImageData(image, 0, 0);
  return true;
}
