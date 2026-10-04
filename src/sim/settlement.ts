import { SETTLEMENT_RADIUS, SETTLEMENT_MIN_POP } from '../core/config';
import type { Entity, Settlement, WorldState } from '../core/state';

export function createSettlement(
  x: number,
  y: number,
  factionId: number,
  pop: number,
  worldAge: number,
  settlements: Settlement[],
): Settlement | null {
  const exists = settlements.some(
    (s) => s.faction === factionId && Math.hypot(s.x - x, s.y - y) < 5,
  );
  if (exists) return null;

  const settlement: Settlement = {
    id: settlements.reduce((m, s) => Math.max(m, s.id), 0) + 1,
    x,
    y,
    faction: factionId,
    pop,
    createdAt: worldAge,
  };

  return settlement;
}

export function updateSettlements(
  world: WorldState,
  entities: Entity[],
  settlements: Settlement[],
): Settlement[] {
  const spawnTick = Math.random() < 0.6;

  if (spawnTick) {
    const groups = new Map<string, Entity[]>();

    for (const e of entities) {
      const key = `${e.faction}:${Math.floor(e.x / SETTLEMENT_RADIUS)},${Math.floor(e.y / SETTLEMENT_RADIUS)}`;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(e);
    }

    for (const list of groups.values()) {
      if (list.length < SETTLEMENT_MIN_POP) continue;

      const entity = list[0];
      if (!entity) continue;
      const cx = list.reduce((sum, e) => sum + e.x, 0) / list.length;
      const cy = list.reduce((sum, e) => sum + e.y, 0) / list.length;

      const settlement = createSettlement(
        cx,
        cy,
        entity.faction,
        list.length,
        world.age,
        settlements,
      );
      if (settlement) {
        settlements.push(settlement);
      }
    }
  }

  for (const s of settlements) {
    s.pop = entities.filter(
      (e) =>
        e.faction === s.faction && Math.hypot(e.x - s.x, e.y - s.y) < 5,
    ).length;
  }

  return settlements.filter((s) => s.pop > 0);
}
