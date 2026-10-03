import type { TerrainType } from '../core/state';
import { TERRAIN_FOOD, TERRAIN_TYPES } from '../core/config';

export function classifyTerrain(height: number): TerrainType {
  if (height < 0.3) return 'WATER';
  if (height < 0.36) return 'SAND';
  if (height < 0.56) return 'GRASS';
  if (height < 0.68) return 'FOREST';
  if (height < 0.8) return 'MOUNTAIN';
  return 'SNOW';
}

export function tileFood(type: TerrainType): number {
  const idx = TERRAIN_TYPES.indexOf(type);
  return idx >= 0 ? TERRAIN_FOOD[idx] ?? 0 : 0;
}
