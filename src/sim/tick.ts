import type { WorldState, Entity, Faction } from '../core/state';

export interface SimConfig {
  hungerRate: number;
  starvationDamage: number;
  eatRate: number;
  eatHungerRelief: number;
  hpRegen: number;
  reproHungerMax: number;
  reproHpMinFraction: number;
  reproMinAge: number;
  reproChancePerTick: number;
  factionFoodPerEat: number;
  factionFoodReproCost: number;
  terrainFoodMax: (type: string) => number;
}

export function terrainMaxFood(type: string): number {
  if (type === 'GRASS') return 30;
  if (type === 'FOREST') return 50;
  if (type === 'SAND') return 5;
  if (type === 'MOUNTAIN') return 0;
  if (type === 'SNOW') return 0;
  return 0;
}

export function stepFoodRegen(world: WorldState, cfg: SimConfig, dt: number): void {
  const { tiles } = world;
  for (let i = 0; i < tiles.length; i++) {
    const t = tiles[i];
    if (!t) continue;
    if (t.t === 'WATER') continue;
    const maxFood = cfg.terrainFoodMax(t.t);
    if (t.food >= maxFood) continue;
    const r = 1.5 * dt * (1 - t.food / maxFood);
    t.food = Math.min(maxFood, t.food + r);
  }
}

export function stepEntities(
  state: { world: WorldState; entities: Entity[]; factions: Faction[] },
  cfg: SimConfig,
  dt: number,
): Array<Entity> {
  const { world, entities, factions } = state;
  const newborns: Entity[] = [];
  const toRemove: Entity[] = [];

  for (const e of entities) {
    // Age first, unconditionally, every tick.
    e.age += dt;

    // Hunger rises.
    e.hunger = Math.min(100, e.hunger + cfg.hungerRate * dt);

    // HP regen when hunger is low.
    if (e.hunger < 50 && e.hp < e.maxHp) {
      e.hp = Math.min(e.maxHp, e.hp + cfg.hpRegen * dt);
    }

    // Starvation.
    if (e.hunger >= 100) {
      e.hp -= cfg.starvationDamage * dt;
      if (e.hp <= 0) {
        toRemove.push(e);
        continue;
      }
    }

    // Eat.
    if (e.hunger > 10) {
      const tx = Math.floor(e.x);
      const ty = Math.floor(e.y);
      const tile = world.tiles[ty * world.W + tx] ?? null;
      if (tile && tile.food > 0.05) {
        const eaten = Math.min(tile.food, cfg.eatRate * dt);
        tile.food -= eaten;
        e.hunger = Math.max(0, e.hunger - eaten * cfg.eatHungerRelief);
        const faction = factions.find((f) => f.id === e.faction);
        if (faction) faction.food += eaten * cfg.factionFoodPerEat;
      }
    }

    // Reproduction.
    const me = factions.find((f) => f.id === e.faction);
    if (me && e.hunger < cfg.reproHungerMax && e.hp > e.maxHp * cfg.reproHpMinFraction
        && me.food > cfg.factionFoodReproCost && Math.random() < cfg.reproChancePerTick) {
      const child = makeChild(world, e, factions);
      if (child) {
        newborns.push(child);
        me.food -= cfg.factionFoodReproCost;
      }
    }
  }

  // Return the newborns so the caller can append them.
  return newborns;
}

export function makeChild(
  world: WorldState,
  parent: Entity,
  factions: Faction[],
): Entity | null {
  // Shuffle to a nearby walkable tile within radius 1.5, like legacy.
  const pos = randomWalkableNear(world, parent.x, parent.y, 1.5);
  if (!pos) return null;
  const faction = factions.find((f) => f.id === parent.faction);
  if (!faction || faction.extinct) return null;
  return {
    id: 0, // caller assigns id
    x: pos.x,
    y: pos.y,
    tx: pos.x,
    ty: pos.y,
    faction: parent.faction,
    hp: 30,
    maxHp: 30,
    hunger: 20,
    age: 0,
    state: 'WANDER',
    aiCd: 0,
    target: null,
    speed: 1.5,
  };
}

export function randomWalkableNear(
  world: WorldState,
  cx: number,
  cy: number,
  radius: number,
): { x: number; y: number } | null {
  for (let i = 0; i < 10; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = Math.random() * radius;
    const x = Math.floor(cx + Math.cos(a) * r);
    const y = Math.floor(cy + Math.sin(a) * r);
    if (x < 0 || y < 0 || x >= world.W || y >= world.H) continue;
    const t = world.tiles[y * world.W + x];
    if (!t) continue;
    if (t.t === 'WATER') continue;
    return { x: x + 0.5, y: y + 0.5 };
  }
  return { x: cx, y: cy };
}
