import type { WorldState, Faction, Settlement, Scout } from '../core/state';
import { SCOUT_FOUND_FOOD, SCOUT_TIER2_SPEED_MULT, SCOUT_TIER2_RADIUS_MULT, SCOUT_TIER3_MILL_DISCOUNT, MILL_COST } from '../core/config';
import { allocateSettlementId } from './settlement';

/** In-memory pheromone map: factionId:tileKey -> concentration.
 *  Scavenged each tick; scouts deposit and follow gradients. */
const pheromoneMap = new Map<string, number>();

export const optimalRoutes = new Map<number, { x: number; y: number }[]>();

export function stepScoutFSM(
  world: WorldState,
  factions: Faction[],
  settlements: Settlement[],
  activeScouts: Scout[],
  dt: number,
  tier: number,
): void {
  // Clear and rebuild pheromone map each tick (simple decay model).
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  factions;
  pheromoneMap.clear();

  const speedMult = tier >= 2 ? SCOUT_TIER2_SPEED_MULT : 1;
  const radiusMult = tier >= 2 ? SCOUT_TIER2_RADIUS_MULT : 1;
  const depositAmount = tier >= 2 ? 2 : 1;
  const millDiscount = tier >= 3 ? SCOUT_TIER3_MILL_DISCOUNT : 1;

  for (let i = activeScouts.length - 1; i >= 0; i--) {
    const s = activeScouts[i];
    if (!s) continue;

    const tx = Math.floor(s.x);
    const ty = Math.floor(s.y);

    if (s.state === 'EXPLORING') {
      // Deposit pheromone at current tile.
      const key = `${tx},${ty}`;
      pheromoneMap.set(key, (pheromoneMap.get(key) ?? 0) + depositAmount);

      // Check for pheromone gradient in a small radius.
      let bestAngle = Math.random() * Math.PI * 2;
      let bestConc = 0;
      const scanR = tier >= 3 ? 4 : Math.floor(1 + radiusMult);
      for (let dy = -scanR; dy <= scanR; dy++) {
        for (let dx = -scanR; dx <= scanR; dx++) {
          if (dx === 0 && dy === 0) continue;
          const pk = `${tx + dx},${ty + dy}`;
          const conc = pheromoneMap.get(pk) ?? 0;
          if (conc > bestConc) {
            bestConc = conc;
            bestAngle = Math.atan2(dy, dx);
          }
        }
      }

      // Move: pheromone-biased random walk.
      const angle = bestConc > 0 ? bestAngle : Math.random() * Math.PI * 2;
      const step = 1.5 * speedMult * dt;
      s.x += Math.cos(angle) * step;
      s.y += Math.sin(angle) * step;

      // Check tile for mill spot.
      if (tx >= 0 && ty >= 0 && tx < world.W && ty < world.H) {
        const tile = world.tiles[ty * world.W + tx];
        if (tile && tile.food >= SCOUT_FOUND_FOOD) {
          s.state = 'FOUNDING';
          s.tx = tx;
          s.ty = ty;
        }
      }
    } else if (s.state === 'FOUNDING') {
      if (s.tx === null || s.ty === null) { s.state = 'EXPLORING'; continue; }
      const dx = s.tx - s.x;
      const dy = s.ty - s.y;
      const d = Math.hypot(dx, dy);
      if (d < 1.5) {
        // Charge mill cost (with tier 3 discount).
        const cost = Math.round(MILL_COST * millDiscount);
        const faction = factions.find((f) => f.id === s.faction);
        if (faction && faction.food >= cost) {
          faction.food -= cost;
        }

        settlements.push({
          id: allocateSettlementId(settlements),
          kind: 'mill',
          faction: s.faction,
          x: s.tx,
          y: s.ty,
          pop: 0,
          storedFood: 0,
          createdAt: Math.floor(world.ageYears),
        } as Settlement);

        // Store optimal route for tier 3.
        if (tier >= 3) {
          const route: { x: number; y: number }[] = [];
          const capital = settlements.find((c) => c.faction === s.faction && c.kind === 'capital');
          if (capital) {
            for (let i = 0; i <= 10; i++) {
              route.push({
                x: s.x + ((capital.x - s.x) * i) / 10,
                y: s.y + ((capital.y - s.y) * i) / 10,
              });
            }
          }
          optimalRoutes.set(s.faction, route);
        }

        s.state = 'RETURNING';
        const capital = settlements.find(
          (c) => c.faction === s.faction && c.kind === 'capital',
        );
        if (capital) { s.tx = capital.x; s.ty = capital.y; }
      } else {
        s.x += (dx / d) * 3 * speedMult * dt;
        s.y += (dy / d) * 3 * speedMult * dt;
      }
    } else if (s.state === 'RETURNING') {
      if (s.tx === null || s.ty === null) { activeScouts.splice(i, 1); continue; }
      const dx = s.tx - s.x;
      const dy = s.ty - s.y;
      const d = Math.hypot(dx, dy);
      if (d < 1.5) {
        activeScouts.splice(i, 1);
      } else {
        s.x += (dx / d) * 3 * speedMult * dt;
        s.y += (dy / d) * 3 * speedMult * dt;
      }
    }
  }
}
