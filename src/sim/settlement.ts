import type { WorldState, Entity, Faction, Settlement } from '../core/state';

let nextSettlementId = 1;

export function allocateSettlementId(settlements: Settlement[]): number {
  const maxId = settlements.reduce((max, settlement) => Math.max(max, settlement.id), 0);
  nextSettlementId = Math.max(nextSettlementId, maxId + 1);
  return nextSettlementId++;
}

export interface SettlementConfig {
  /** Minimum population for a faction's first (capital) settlement. */
  minPop: number;
  /** Clustering cell size (tiles). */
  radius: number;
  /** Minimum distance between settlements (outpost spacing). */
  minSpacing: number;
  /** Minimum population for a non-capital outpost. */
  outpostMinPop: number;
  /** Global cap on simultaneous settlements (capital + outposts). */
  maxSettlements: number;
}

/** Consolidated settlement model: each faction gets at most one capital,
 *  then a small number of outposts. Enforces a global settlement cap. */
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
  const foundedCapitalsThisTick = new Set<number>();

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

  // Emergence pass: only when under the global settlement cap.
  if (settlements.length < cfg.maxSettlements) {
    for (const list of groups.values()) {
      if (settlements.length >= cfg.maxSettlements) break;

      if (list.length < cfg.minPop) continue;
      const first = list[0];
      if (!first) continue;
      const factionId = first.faction;

      const hasCapital = settlements.some(
        (s) => s.faction === factionId && s.kind === 'capital',
      );
      const kind: 'capital' | 'outpost' | 'house' = hasCapital ? 'outpost' : 'capital';
      const requiredPop = kind === 'capital' ? cfg.minPop : cfg.outpostMinPop;
      if (list.length < requiredPop) continue;

      if (kind === 'capital' && foundedCapitalsThisTick.has(factionId)) {
        continue;
      }

      let sumX = 0;
      let sumY = 0;
      for (const e of list) {
        sumX += e.x;
        sumY += e.y;
      }
      const cx = sumX / list.length;
      const cy = sumY / list.length;

      const minDist = kind === 'capital' ? cfg.minSpacing * 1.5 : cfg.minSpacing;
      const exists = settlements.some(
        (s) => Math.hypot(s.x - cx, s.y - cy) < minDist,
      );
      if (exists) continue;

      if (kind === 'capital') {
        foundedCapitalsThisTick.add(factionId);
      }

      settlements.push({
        id: allocateSettlementId(settlements),
        x: cx,
        y: cy,
        faction: factionId,
        pop: list.length,
        createdAt: world.age,
        kind,
        storedFood: 0,
      });
      founded++;
    }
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

  // Remove a settlement only when the faction that owns it
  // has no living members anywhere. Local pop may be 0 for a
  // while while creatures disperse outside the settlement radius,
  // but the settlement persists until total faction extinction,
  // which prevents the visible found/remove/found flicker.
  //
  // Capital hard-lock: a capital is never removed while its faction
  // has any living creature, even if local pop is 0. The capital is
  // the faction's permanent anchor.
  for (let i = settlements.length - 1; i >= 0; i--) {
    const s = settlements[i];
    if (!s) continue;
    if (s.pop > 0) continue;
    const factionAlive = entities.some(
      (e) => e.faction === s.faction && e.hp > 0,
    );
    if (s.kind === 'capital' && factionAlive) {
      // Capital persists even at pop 0 while the faction lives.
      continue;
    }
    if (!factionAlive) {
      console.log(
        '[removal] settlement', s.kind, '#' + s.id,
        'faction', s.faction, 'at', Math.floor(s.x), Math.floor(s.y),
      );
      settlements.splice(i, 1);
    }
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
