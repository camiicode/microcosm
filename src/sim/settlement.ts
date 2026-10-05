import type { WorldState, Entity, Faction, Settlement } from '../core/state';

let nextSettlementId = 1;

export interface SettlementConfig {
  /** Minimum population in a cluster to found a settlement. */
  minPop: number;
  /** Clustering cell size (tiles). */
  radius: number;
  /** Minimum distance between two settlements of the same faction. */
  minSpacing: number;
}

/** Pure port of the legacy updateSettlements.

 *  Mutates the `settlements` array in place: appends new ones,
 *  recomputes pop for existing ones, removes empty ones.
 *  Returns the number of settlements founded this tick (for
 *  logging / events later).
 */
export function stepSettlements(
  world: WorldState,
  entities: Entity[],
  _factions: Faction[],
  settlements: Settlement[],
  cfg: SettlementConfig,
): number {
  if (entities.length === 0) {
    // Still need to recompute pops and remove empties.
  }

  let founded = 0;
  const foundedFactions = new Set<number>();

  // Count distinct living clusters by (faction, cell).
  const clusterCount = new Set<string>();
  for (const e of entities) {
    if (e.hp <= 0) continue;
    const cellX = Math.floor(e.x / cfg.radius);
    const cellY = Math.floor(e.y / cfg.radius);
    clusterCount.add(e.faction + ':' + cellX + ',' + cellY);
  }

  // Clustering pass: bucket by (faction, cellX, cellY).
  const groups = new Map<string, Entity[]>();
  for (const e of entities) {
    if (e.hp <= 0) continue;
    const cellX = Math.floor(e.x / cfg.radius);
    const cellY = Math.floor(e.y / cfg.radius);
    const key = e.faction + ':' + cellX + ',' + cellY;
    const list = groups.get(key);
    if (list) list.push(e);
    else groups.set(key, [e]);
  }

  // Emergence pass.
  for (const list of groups.values()) {
    if (list.length < cfg.minPop) continue;
    const first = list[0];
    if (!first) continue;
    const factionId = first.faction;
    let sumX = 0;
    let sumY = 0;
    for (const e of list) {
      sumX += e.x;
      sumY += e.y;
    }
    const cx = sumX / list.length;
    const cy = sumY / list.length;

    if (foundedFactions.has(factionId)) continue;

    const exists = settlements.some((s) =>
      Math.hypot(s.x - cx, s.y - cy) < cfg.minSpacing,
    );
    if (exists) continue;

    foundedFactions.add(factionId);
    settlements.push({
      id: nextSettlementId++,
      x: cx,
      y: cy,
      faction: factionId,
      pop: list.length,
      createdAt: world.age,
    });
    founded++;
  }

  // Pop recompute pass.
  for (const s of settlements) {
    let count = 0;
    for (const e of entities) {
      if (e.faction !== s.faction) continue;
      if (Math.hypot(e.x - s.x, e.y - s.y) < cfg.radius * 1.5) count++;
    }
    s.pop = count;
  }

  // Remove empty settlements (mutate array in place).
  for (let i = settlements.length - 1; i >= 0; i--) {
    const s = settlements[i];
    if (!s) continue;
    if (s.pop <= 0) settlements.splice(i, 1);
  }

  // Do not let settlements outnumber living clusters.
  // This is the guard that prevents corpse-cluster / over-founding
  // blowups when population is low or after clusters disperse.
  if (settlements.length > clusterCount.size && clusterCount.size > 0) {
    const keepCount = clusterCount.size;
    settlements.sort((a, b) => {
      if (b.pop !== a.pop) return b.pop - a.pop;
      return a.createdAt - b.createdAt;
    });
    settlements.splice(keepCount);
  }

  return founded;
}
