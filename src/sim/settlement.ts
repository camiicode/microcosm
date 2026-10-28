import type { WorldState, Entity, Faction, Settlement, Scout } from '../core/state';
import { getFactionHome } from './entity';
import { CAPITAL_FOUND_POP, SCOUT_MAX_PER_TIER } from '../core/config';

let nextSettlementId = 1;

export function allocateSettlementId(settlements: Settlement[]): number {
  const maxId = settlements.reduce((max, settlement) => Math.max(max, settlement.id), 0);
  nextSettlementId = Math.max(nextSettlementId, maxId + 1);
  return nextSettlementId++;
}

export interface SettlementConfig {
  /** Minimum population for a faction's first (capital) settlement.
   *  Not used by the automatic path since P057-f; the clustering
   *  founding that consumed it returns with the skill gate in
   *  P057-g. Kept so the skill code can pick it up unchanged. */
  minPop: number;
  /** Clustering cell size (tiles). Still used for pop recompute. */
  radius: number;
  /** Minimum distance between settlements (outpost spacing).
   *  Unused by the automatic path since P057-f (see minPop). */
  minSpacing: number;
  /** Minimum population for a non-capital outpost.
   *  Unused by the automatic path since P057-f (see minPop). */
  outpostMinPop: number;
  /** Global cap on simultaneous settlements. */
  maxSettlements: number;
}

/** Settlement model (P057-f): a faction's campfire upgrades to a
 *  Capital at CAPITAL_FOUND_POP living members. Clustering-based
 *  outpost founding and automatic mill founding are disabled here
 *  and return with the skill gate in P057-g. Pop recompute and
 *  extinction removal still run every tick. */export function stepSettlements(
  world: WorldState,
  entities: Entity[],
  factions: Faction[],
  settlements: Settlement[],
  cfg: SettlementConfig,
): number {
  let founded = 0;

  // Capital founding: at most one per faction, at its home tile,
  // and only while the global settlement cap has room.
  if (settlements.length < cfg.maxSettlements) {
    for (const f of factions) {
      if (f.extinct) continue;
      const hasCapital = settlements.some(
        (s) => s.faction === f.id && s.kind === 'capital',
      );
      if (hasCapital) continue;
      const pop = entities.filter(
        (e) => e.faction === f.id && e.hp > 0,
      ).length;
      if (pop < CAPITAL_FOUND_POP) continue;

      const home = getFactionHome(factions, settlements, f.id);
      const foundedYear = Math.floor(world.ageYears);
      settlements.push({
        id: allocateSettlementId(settlements),
        kind: 'capital',
        faction: f.id,
        x: home.x,
        y: home.y,
        pop: 0,
        storedFood: 0,
        createdAt: foundedYear,
      });
      console.log(`[capital] faction ${f.id} founded at year ${foundedYear}`);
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

  // Note: the old "settlements must not outnumber living clusters"
  // trim guard was removed with clustering founding in P057-f. It
  // could now delete player-built houses and the capital itself,
  // since settlements no longer come from clusters.

  return founded;
}

export function stepAIScouting(
  world: WorldState,
  _entities: Entity[],
  factions: Faction[],
  settlements: Settlement[],
  activeScouts: Scout[],
  playerSkills: { scoutTier?: number },
  minFood: number,
): number {
  const tier = playerSkills.scoutTier ?? 0;
  if (tier < 1) return 0;
  const maxPerTier = SCOUT_MAX_PER_TIER[tier] ?? 1;
  let sent = 0;
  for (const f of factions) {
    if (f.extinct) continue;
    if (f.food < minFood) continue;
    // Tier-gated: respect max scouts per tier.
    if (tier >= 2) {
      // Count scouts already sent by this faction.
      const factionScouts = activeScouts.filter((s) => s.faction === f.id).length;
      if (factionScouts >= maxPerTier) continue;
    } else {
      if (activeScouts.some((s) => s.faction === f.id)) continue;
    }
    // Must have a capital.
    const capital = settlements.find(
      (s) => s.faction === f.id && s.kind === 'capital',
    );
    if (!capital) continue;
    // Deduct food and spawn a scout at the capital.
    f.food -= minFood;
    activeScouts.push({
      faction: f.id,
      x: capital.x,
      y: capital.y,
      tx: null,
      ty: null,
      cx: capital.x,
      cy: capital.y,
      lifetime: 1,
      state: 'EXPLORING',
    });
    sent++;
    console.log(`[ai] faction ${f.id} sent a scout at year ${world.ageYears}`);
  }
  return sent;
}
