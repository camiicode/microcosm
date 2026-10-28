import type { WorldState, Faction, Settlement, Scout } from '../core/state';
import { SCOUT_FOUND_FOOD } from '../core/config';
import { allocateSettlementId } from './settlement';

export function stepScoutFSM(
  world: WorldState,
  factions: Faction[],
  settlements: Settlement[],
  activeScouts: Scout[],
  dt: number,
): void {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  factions;
  for (let i = activeScouts.length - 1; i >= 0; i--) {
    const s = activeScouts[i];
    if (!s) continue;

    if (s.state === 'EXPLORING') {
      s.x += (Math.random() - 0.5) * 2 * dt;
      s.y += (Math.random() - 0.5) * 2 * dt;
      const tx = Math.floor(s.x);
      const ty = Math.floor(s.y);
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
        s.state = 'RETURNING';
        const capital = settlements.find(
          (c) => c.faction === s.faction && c.kind === 'capital',
        );
        if (capital) { s.tx = capital.x; s.ty = capital.y; }
      } else {
        s.x += (dx / d) * 3 * dt;
        s.y += (dy / d) * 3 * dt;
      }
    } else if (s.state === 'RETURNING') {
      if (s.tx === null || s.ty === null) { activeScouts.splice(i, 1); continue; }
      const dx = s.tx - s.x;
      const dy = s.ty - s.y;
      const d = Math.hypot(dx, dy);
      if (d < 1.5) {
        activeScouts.splice(i, 1);
      } else {
        s.x += (dx / d) * 3 * dt;
        s.y += (dy / d) * 3 * dt;
      }
    }
  }
}
