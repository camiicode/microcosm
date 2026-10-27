import { GRID_W, GRID_H } from '../core/config';
import { mulberry32 } from '../core/rng';
import { classifyTerrain, tileFood } from './terrain';
import { fbm } from './noise';
import type { Tile, WorldState } from '../core/state';

export interface GenerateOptions {
  seed: number;
  w?: number;
  h?: number;
  islandScale?: number;
}

export function generateWorld(options: GenerateOptions): WorldState {
  const { seed, w = GRID_W, h = GRID_H, islandScale = 1.0 } = options;
  const rand = mulberry32(seed);
  const tiles: Tile[] = new Array(w * h);

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const nx = x / w;
      const ny = y / h;
      const dc = Math.sqrt((nx - 0.5) ** 2 + (ny - 0.5) ** 2) * islandScale;
      // Island: highest in the center, water at the edges.
      // Push the height field high enough that the new classifyTerrain
      // thresholds produce GRASS and FOREST across the interior.
      const raw = Math.max(0, Math.min(1, fbm(x * 0.045, y * 0.045, seed, 4)));
      const falloff = Math.max(0, 1 - dc * 1.4);
      const height = (raw * 1.6 + 0.35) * falloff;
      const type = classifyTerrain(height);

      const fertilityNoise = Math.max(0, Math.min(1, fbm(x * 0.045, y * 0.045, seed + 7919, 4)));
      const isLand = type !== 'WATER' && type !== 'SAND' && type !== 'MOUNTAIN' && type !== 'SNOW';
      const fertile = isLand && fertilityNoise >= 0.30;

      tiles[y * w + x] = {
        t: type,
        food: fertile ? tileFood(type) * (0.5 + rand() * 0.5) : 0,
        degradation: 0,
        fertile,
      };
    }
  }

  return { W: w, H: h, tiles, age: 0, ageYears: 0, seed };
}
