import type { TerrainType } from '../core/state';

export const TERRAIN_TYPES = ['WATER', 'SAND', 'GRASS', 'FOREST', 'MOUNTAIN', 'SNOW', 'ICE'] as const;

/** Food capacity per terrain type. Index-aligned with TERRAIN_TYPES.
 *  P063-a2: this array previously held 7 values for 6 types (an
 *  unlabelled trailing 0). That trailing slot is ICE's entry, so the
 *  labels below are the only change needed to make it aligned. */
export const TERRAIN_FOOD = [
  0, // WATER
  0, // SAND
  12, // GRASS
  18, // FOREST
  4, // MOUNTAIN
  0, // SNOW
  0, // ICE
] as const;

/** Terrain fill colors (same palette as the archived prototype). */
export const TERRAIN_COLOR = [
  '#1e3a5f', // WATER
  '#c9b56a', // SAND
  '#4f8a3a', // GRASS
  '#2d5a2d', // FOREST
  '#6a6a6a', // MOUNTAIN
  '#e8e8e8', // SNOW
  '#cfe8f2', // ICE
] as const;


/** Whether a tile type is walkable (terrain content, not balance). */
export const WALKABLE: readonly TerrainType[] = [
  'SAND', 'GRASS', 'FOREST', 'MOUNTAIN',
];

/** Speed multiplier per terrain type (terrain content, not balance). */
export const TERRAIN_SPEED: readonly number[] = [
  0.6, // WATER
  1.0, // SAND
  1.0, // GRASS
  0.8, // FOREST
  0.5, // MOUNTAIN
  1.0, // SNOW
  0, // ICE
];

export function isWalkable(type: TerrainType): boolean {
  return (TERRAIN_TYPES as readonly string[]).indexOf(type) !== -1 && (WALKABLE as readonly string[]).indexOf(type) !== -1;
}

/**
 * Active-path walkability check, used by the active simulation
 * (`tick.ts`). Behaviorally identical to `isWalkable` today; it exists
 * so the active path names its intent explicitly and can diverge later
 * without touching the legacy predicate.
 *
 * P063-a1 note: `isWalkable` above is NOT broken — it has returned a
 * correct boolean since b6cada4. It stays untouched here because
 * `ai.ts` and `entity.ts` still import it (tracked as debt: remove
 * together with `ai.ts`).
 */
export function isWalkableActive(type: TerrainType): boolean {
  return WALKABLE.includes(type);
}

export function tileSpeed(type: TerrainType): number {
  const idx = (TERRAIN_TYPES as readonly string[]).indexOf(type);
  return idx >= 0 ? TERRAIN_SPEED[idx] ?? 1 : 1;
}

export function classifyTerrain(height: number): TerrainType {
  if (height < 0.20) return 'WATER';
  if (height < 0.24) return 'SAND';
  if (height < 0.55) return 'GRASS';
  if (height < 0.67) return 'FOREST';
  if (height < 0.78) return 'MOUNTAIN';
  return 'SNOW';
}

export function tileFood(type: TerrainType): number {
  const idx = (TERRAIN_TYPES as readonly string[]).indexOf(type);
  return idx >= 0 ? TERRAIN_FOOD[idx] ?? 0 : 0;
}

/** Movement speed multiplier by terrain type.
 *  Ported from legacy `TERRAIN_SPEED` table.
 *  Accepts a string because callers frequently have `tile.t` which is
 *  typed as TerrainType but compared in a string context. */
export function terrainSpeed(type: string): number {
  if (type === 'ICE') return 0;
  if (type === 'WATER') return 0;
  if (type === 'SAND') return 1.0;
  if (type === 'GRASS') return 1.0;
  if (type === 'FOREST') return 0.7;
  if (type === 'MOUNTAIN') return 0.4;
  if (type === 'SNOW') return 0.5;
  return 1.0;
}
