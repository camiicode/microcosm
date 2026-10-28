import { isWalkable } from "../world/terrain";
import { indexWorld } from "../world/grid";
import { GRID_W, GRID_H, AI_TICK, MAX_ENTITIES, CREATURE_MAX_AGE_YEARS, CREATURE_LIFESPAN_VARIANCE } from "../core/config";
import type { Entity, Faction, Settlement, Tile, WorldState } from "../core/state";

export interface NearestResult {
  entity: Entity;
  dist: number;
}

export function spawnEntity(
  world: WorldState,
  x: number,
  y: number,
  factionId: number,
  entities: Entity[],
  nextEntityId: number,
  factions: Faction[],
  settlements?: Settlement[],
): Entity[] {
  if (entities.length >= MAX_ENTITIES) return [];

  const ix = Math.floor(x);
  const iy = Math.floor(y);
  if (ix < 0 || iy < 0 || ix >= GRID_W || iy >= GRID_H) return [];

  const tile = world.tiles[indexWorld(iy, ix, world.W)];
  if (!tile || !isWalkable(tile.t)) return [];

  const faction = factionsById(factionId, factions);
  if (!faction || faction.extinct) return [];

  const home = getFactionHome(factions, settlements, factionId);
  const entity: Entity = {
    id: nextEntityId,
    x: ix + 0.5,
    y: iy + 0.5,
    tx: ix + 0.5,
    ty: iy + 0.5,
    homeX: home.x,
    homeY: home.y,
    faction: faction.id,
    hp: 30,
    maxHp: 30,
    hunger: 50,
    age: 0,
    maxAgeYears:
      CREATURE_MAX_AGE_YEARS
      + (Math.random() * 2 - 1) * CREATURE_LIFESPAN_VARIANCE,
    state: 'WANDER',
    aiCd: Math.random() * AI_TICK,
    target: null,
    speed: 1.5,
    carriedFood: 0,
    lastBirthYear: 0,
    nextBirthYear: 0,
    childrenCount: 0,
  };

  return [entity];
}

export function findNearestEntity(
  entities: Entity[],
  self: Entity,
  filter?: (other: Entity) => boolean,
): NearestResult | null {
  let best: Entity | null = null;
  let bestDist = Infinity;

  for (const other of entities) {
    if (other === self || other.hp <= 0) continue;
    if (filter && !filter(other)) continue;
    const dist = (other.x - self.x) ** 2 + (other.y - self.y) ** 2;
    if (dist < bestDist) {
      bestDist = dist;
      best = other;
    }
  }

  if (!best) return null;
  return { entity: best, dist: Math.sqrt(bestDist) };
}

export function tileAt(world: WorldState, x: number, y: number): Tile | null {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  if (ix < 0 || iy < 0 || ix >= world.W || iy >= world.H) return null;
  return world.tiles[indexWorld(iy, ix, world.W)] ?? null;
}

function factionsById(factionId: number, factions: Faction[]): Faction | undefined {
  return factions.find((f) => f.id === factionId);
}

export function getFactionHome(
  factions: Faction[],
  settlements: Settlement[] | undefined,
  factionId: number,
): { x: number; y: number } {
  const faction = factions.find((f) => f.id === factionId);
  if (!faction) return { x: 0, y: 0 };
  if (settlements) {
    const capital = settlements.find((s) => s.faction === factionId && s.kind === "capital");
    if (capital) return { x: capital.x, y: capital.y };
  }
  return { x: faction.homeX, y: faction.homeY };
}

