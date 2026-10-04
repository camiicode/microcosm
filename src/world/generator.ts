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
  const { seed, w = GRID_W, h = GRID_H, islandScale = 2 } = options;
  const rand = mulberry32(seed);
  const tiles: Tile[] = new Array(w * h);

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const nx = x / w;
      const ny = y / h;
      const dc = Math.sqrt((nx - 0.5) ** 2 + (ny - 0.5) ** 2) * islandScale;
      const height = fbm(x * 0.06, y * 0.06, seed, 5) - Math.pow(dc, 2.2) * 0.9;
      const type = classifyTerrain(height);

      tiles[y * w + x] = {
        t: type,
        food: tileFood(type) * (0.5 + rand() * 0.5),
      };
    }
  }

  return { W: w, H: h, tiles, age: 0 };
}
