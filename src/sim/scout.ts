import type { Scout, Settlement, Tile } from '../core/state';
import {
  SCOUT_FOUND_FOOD,
  SCOUT_FOUND_MIN_DISTANCE,
  MILL_COST,
  SCOUT_SCAN_RADIUS,
} from '../core/config';

/** Input for the pure scout mill-founding decision.
 *  Does NOT include mutable world state — the caller supplies
 *  the values the current logic inspects.
 */
export interface ScoutMillInput {
  scout: Readonly<Pick<Scout, 'x' | 'y' | 'faction'>>;
  settlements: ReadonlyArray<Readonly<Pick<Settlement, 'x' | 'y' | 'faction'>>>;
  tiles: ReadonlyArray<Tile>;
  worldW: number;
  worldH: number;
  factionFood: number;
}

/** Result of the pure scout mill-founding decision.
 *  Does NOT mutate anything — the caller applies side effects.
 */
export interface ScoutMillDecision {
  /** Whether the scout should found a mill at the chosen tile. */
  shouldFoundMill: boolean;
  /** Tile x coordinate (integer, from scan grid) if shouldFoundMill. */
  targetTileX: number | null;
  /** Tile y coordinate (integer, from scan grid) if shouldFoundMill. */
  targetTileY: number | null;
  /** Human-readable reason when shouldFoundMill is false. */
  reason: string | null;
}

/** Pure function: decide whether a scout should found a mill.
 *
 *  Replicates the logic currently inline in src/main.ts:
 *  1. Reject if too close (< SCOUT_FOUND_MIN_DISTANCE) to any
 *     same-faction settlement.
 *  2. Scan a SCOUT_SCAN_RADIUS box around the scout's current
 *     tile for a fertile tile with food >= SCOUT_FOUND_FOOD.
 *  3. Reject if the faction cannot afford MILL_COST.
 *  4. Otherwise accept the first qualifying tile found.
 *
 *  Deterministic: same input → same output. No Math.random,
 *  no DOM, no side effects.
 */
export function decideScoutMillFounding(
  input: ScoutMillInput,
): ScoutMillDecision {
  const { scout, settlements, tiles, worldW, worldH, factionFood } = input;

  // Step 1: nearest same-faction settlement distance.
  let nearestDist = Infinity;
  for (const s of settlements) {
    if (s.faction !== scout.faction) continue;
    const d = Math.hypot(s.x - scout.x, s.y - scout.y);
    if (d < nearestDist) nearestDist = d;
  }

  if (nearestDist < SCOUT_FOUND_MIN_DISTANCE) {
    return {
      shouldFoundMill: false,
      targetTileX: null,
      targetTileY: null,
      reason: `too close to settlement (${nearestDist.toFixed(1)} < ${SCOUT_FOUND_MIN_DISTANCE})`,
    };
  }

  // Step 2: scan radius around the scout's current tile.
  const scx = Math.floor(scout.x);
  const scy = Math.floor(scout.y);

  for (let dy = -SCOUT_SCAN_RADIUS; dy <= SCOUT_SCAN_RADIUS; dy++) {
    for (let dx = -SCOUT_SCAN_RADIUS; dx <= SCOUT_SCAN_RADIUS; dx++) {
      const ix = scx + dx;
      const iy = scy + dy;

      if (ix < 0 || iy < 0 || ix >= worldW || iy >= worldH) continue;

      const tile = tiles[iy * worldW + ix];
      if (!tile) continue;
      if (!tile.fertile) continue;
      if (tile.food < SCOUT_FOUND_FOOD) continue;

      // Step 3: faction must be able to afford the mill.
      if (factionFood < MILL_COST) {
        return {
          shouldFoundMill: false,
          targetTileX: null,
          targetTileY: null,
          reason: `faction food ${factionFood.toFixed(1)} < MILL_COST ${MILL_COST}`,
        };
      }

      // Step 4: accept this tile.
      return {
        shouldFoundMill: true,
        targetTileX: ix,
        targetTileY: iy,
        reason: null,
      };
    }
  }

  // No qualifying tile found in scan radius.
  return {
    shouldFoundMill: false,
    targetTileX: null,
    targetTileY: null,
    reason: 'no fertile tile with food in scan radius',
  };
}
