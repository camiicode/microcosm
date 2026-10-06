import type { Tile, TerrainType } from '../core/state';
import { markTerrainDirty } from '../render/canvas';

export interface DegradationConfig {
  /** Degradation added per unit of food eaten from a tile. */
  perEaten: number;
  /** Threshold at which the tile changes type. */
  maxDegradation: number;
}

/** Which terrain each type degrades to when over-grazed.
 *  `null` means "cannot degrade further". */
export const DEGRADES_TO: Record<string, TerrainType | null> = {
  WATER: null,
  SAND: null,
  GRASS: 'SAND',
  FOREST: 'GRASS',
  JUNGLE: 'GRASS',
  MOUNTAIN: null,
  SNOW: null,
  TUNDRA: 'SAND',
  SWAMP: 'GRASS',
  DESERT: null,
  VOLCANO: null,
  LAKE: 'SAND',
  RIVER: null,
  FERTILE_SOIL: 'GRASS',
  WASTELAND: null,
};

/** Called every time a creature eats from a tile. Accumulates
 *  grazing pressure. When the pressure hits the threshold,
 *  the tile degrades one step and its pressure resets.
 *
 *  Pure: only mutates the tile object it is passed. */
export function degradeTile(
  tile: Tile,
  eaten: number,
  cfg: DegradationConfig,
): void {
  if (eaten <= 0) return;
  const next = DEGRADES_TO[tile.t];
  if (next === null || next === undefined) return; // already barren

  tile.degradation += eaten * cfg.perEaten;
  if (tile.degradation >= cfg.maxDegradation) {
    tile.t = next;
    tile.food = 0;
    tile.degradation = 0;
    markTerrainDirty();
  }
}

