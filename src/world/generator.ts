import { GRID_W, GRID_H, PETRI_DISH_RADIUS_FRACTION } from "../core/config";
import { mulberry32 } from "../core/rng";
import { classifyTerrain, tileFood } from "./terrain";
import { fbm } from "./noise";
import type { Tile, WorldState } from "../core/state";

export interface GenerateOptions {
  seed: number;
  w?: number;
  h?: number;
  islandScale?: number;
}

export function generateWorld(options: GenerateOptions): WorldState {
  const { seed, w = GRID_W, h = GRID_H, islandScale = 1.25 } = options;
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

      // Petri dish mask: force ICE outside the circular plate boundary.
      // The mask uses normalized coordinates (nx, ny) so it scales with w/h.
      const dx = nx - 0.5;
      const dy = ny - 0.5;
      const distFromCenter = Math.sqrt(dx * dx + dy * dy);
      const isOutsidePlate = distFromCenter > PETRI_DISH_RADIUS_FRACTION;
      const finalType: typeof type = isOutsidePlate ? "ICE" : type;

      const fertilityNoise = Math.max(
        0,
        Math.min(1, fbm(x * 0.045, y * 0.045, seed + 7919, 4)),
      );
      const isLand =
        finalType !== "WATER" &&
        finalType !== "SAND" &&
        finalType !== "MOUNTAIN" &&
        finalType !== "SNOW" &&
        finalType !== "ICE";
      const fertile = isLand && fertilityNoise >= 0.3;

      tiles[y * w + x] = {
        t: finalType,
        food: fertile ? tileFood(finalType) * (0.5 + rand() * 0.5) : 0,
        degradation: 0,
        fertile,
      };
    }
  }

  return { W: w, H: h, tiles, age: 0, ageYears: 0, seed };
}
