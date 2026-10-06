import type { WorldState, Entity, Faction } from '../core/state';
import { indexWorld } from '../world/grid';
import { isWalkable, terrainSpeed } from '../world/terrain';
import { degradeTile } from '../world/degradation';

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
  terrainFoodMax: (tile: { t: string; fertile: boolean }) => number;
  foodRegenBase: number;
  baseSpeed: number;
  seekFoodRadius: number;  wanderRadius: number;
  degradationPerEaten: number;
  degradationMax: number;
  /** Optional diagnostic callback, called with per-tick
   *  eligibility counts. Called only if defined. */
  onReproStats?: (s: {
    eligible: number;
    failedHunger: number;
    failedHp: number;
    failedFactionFood: number;
  }) => void;
}

export interface AIConfig {
  hungerThreshold: number;
  fightRelation: number;
  fleeRelation: number;
  fightRadius: number;
  fleeRadius: number;
  wanderRadius: number;
  seekFoodRadius: number;
  baseSpeed: number;
  homeRange: number;
}

export function terrainFoodMax(tile: { t: string; fertile: boolean }): number {
  if (!tile.fertile) return 0;
  if (tile.t === 'GRASS') return 30;
  if (tile.t === 'FOREST') return 50;
  return 0;
}

export function stepFoodRegen(world: WorldState, cfg: SimConfig, dt: number): void {
  const { tiles } = world;
  for (let i = 0; i < tiles.length; i++) {
    const t = tiles[i];
    if (!t) continue;
    if (!t.fertile) continue;
    const maxFood = cfg.terrainFoodMax(t);
    if (t.food >= maxFood) continue;
    const r = cfg.foodRegenBase * dt * (1 - t.food / maxFood);
    t.food = Math.min(maxFood, t.food + r);
  }
}

export function stepSim(
  world: WorldState,
  entities: Entity[],
  factions: Faction[],
  cfg: SimConfig,
  dt: number,
): Array<Entity> {
  const newborns: Entity[] = [];

  let eligible = 0;
  let failedHunger = 0;
  let failedHp = 0;
  let failedFactionFood = 0;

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
        e.hp = 0;
      }
      continue;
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
        degradeTile(tile, eaten, {
          perEaten: cfg.degradationPerEaten,
          maxDegradation: cfg.degradationMax,
        });
      }
    }

    // Reproduction.
    const me2 = factions.find((f) => f.id === e.faction);
    if (!me2) continue;

    if (e.hunger >= cfg.reproHungerMax) { failedHunger++; continue; }
    if (e.hp <= e.maxHp * cfg.reproHpMinFraction) { failedHp++; continue; }
    if (me2.food <= cfg.factionFoodReproCost) { failedFactionFood++; continue; }
    eligible++;
    if (Math.random() < cfg.reproChancePerTick) {
      const child = makeChild(world, e, factions);
      if (child) {
        newborns.push(child);
        me2.food -= cfg.factionFoodReproCost;
      }
    }
  }

  if (cfg.onReproStats) {
    cfg.onReproStats({ eligible, failedHunger, failedHp, failedFactionFood });
  }

  return newborns;
}

export function makeChild(
  world: WorldState,
  parent: Entity,
  factions: Faction[],
): Entity | null {
  const pos = randomWalkableNear(world, parent.x, parent.y, 1.5);
  if (!pos) return null;
  const faction = factions.find((f) => f.id === parent.faction);
  if (!faction || faction.extinct) return null;
  return {
    id: 0,
    x: pos.x,
    y: pos.y,
    tx: pos.x,
    ty: pos.y,
    homeX: parent.homeX,
    homeY: parent.homeY,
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
    if (!isWalkable(t.t)) continue;
    return { x: x + 0.5, y: y + 0.5 };
  }
  return { x: cx, y: cy };
}

export function stepAI(
  world: WorldState,
  entities: Entity[],
  factions: Faction[],
  cfg: AIConfig,
  dt: number,
): void {
  for (const e of entities) {
    const me = factions.find((f) => f.id === e.faction);
    if (!me) continue;

    let nearest: { entity: Entity; dist: number } | null = null;
    let nearestDist = Infinity;
    for (const o of entities) {
      if (o === e || o.hp <= 0) continue;
      if (o.faction === e.faction) continue;
      const rel = me.relations[o.faction] ?? 0;
      if (rel >= cfg.fightRelation) continue;
      const d = (o.x - e.x) ** 2 + (o.y - e.y) ** 2;
      if (d < nearestDist) {
        nearestDist = d;
        nearest = { entity: o, dist: Math.sqrt(d) };
      }
    }

    // State transitions (priority descending).
    if (nearest && nearest.dist < cfg.fightRadius) {
      e.state = 'FIGHT';
      e.target = nearest.entity;
    } else if (e.hunger > cfg.hungerThreshold) {
      e.state = 'SEEK_FOOD';
      e.target = null;
    } else if (nearest && nearest.dist < cfg.fleeRadius) {
      const rel = me.relations[nearest.entity.faction] ?? 0;
      if (rel < cfg.fleeRelation) {
        e.state = 'FLEE';
        e.target = nearest.entity;
      } else {
        e.state = 'WANDER';
        e.target = null;
      }
    } else {
      e.state = 'WANDER';
      e.target = null;
    }

    // Per-state target selection.
    if (e.state === 'WANDER') {
      const noTarget = e.tx === null || e.ty === null;
      const reached = !noTarget &&
        Math.hypot((e.tx as number) - e.x, (e.ty as number) - e.y) < 0.1;
      if (noTarget || reached) {
        const p = randomWalkableNear(world, e.x, e.y, cfg.wanderRadius);
        if (p) {
          e.tx = p.x;
          e.ty = p.y;
        }
      }
    } else if (e.state === 'SEEK_FOOD') {
      const cx = Math.floor(e.x);
      const cy = Math.floor(e.y);
      let bestX = -1;
      let bestY = -1;
      let bestFood = 0.1;
      const R = cfg.seekFoodRadius;
      for (let dy = -R; dy <= R; dy++) {
        for (let dx = -R; dx <= R; dx++) {
          const ix = cx + dx;
          const iy = cy + dy;
          if (ix < 0 || iy < 0 || ix >= world.W || iy >= world.H) continue;
          const t = world.tiles[indexWorld(iy, ix, world.W)];
          if (!t) continue;
          if (t.food > bestFood) {
            bestFood = t.food;
            bestX = ix;
            bestY = iy;
          }
        }
      }
      if (bestX >= 0 && bestY >= 0) {
        e.tx = bestX + 0.5;
        e.ty = bestY + 0.5;
      } else {
        const p = randomWalkableNear(world, e.x, e.y, cfg.wanderRadius);
        if (p) {
          e.tx = p.x;
          e.ty = p.y;
        }
      }
    } else if (e.state === 'FIGHT' && e.target && e.target.hp > 0) {
      e.tx = e.target.x;
      e.ty = e.target.y;
      const d = Math.hypot(e.target.x - e.x, e.target.y - e.y);
      if (d < 0.9) {
        e.target.hp -= 6 * dt;
      }
    } else if (e.state === 'FLEE' && e.target) {
      const dx = e.x - e.target.x;
      const dy = e.y - e.target.y;
      const d = Math.hypot(dx, dy) || 1;
      e.tx = e.x + (dx / d) * 6;
      e.ty = e.y + (dy / d) * 6;
    }

    // Move toward target (if any).
    if (e.tx !== null && e.ty !== null) {
      const dx = e.tx - e.x;
      const dy = e.ty - e.y;
      const d = Math.hypot(dx, dy);
      if (d > 0.05) {
        const tx = Math.floor(e.x);
        const ty = Math.floor(e.y);
        const t = world.tiles[indexWorld(ty, tx, world.W)];
        const spd = t ? terrainSpeed(t.t) : 1;
        const step = cfg.baseSpeed * spd * dt;
        const nx = e.x + (dx / d) * step;
        const ny = e.y + (dy / d) * step;
        const ntx = Math.floor(nx);
        const nty = Math.floor(ny);
        if (ntx >= 0 && nty >= 0 && ntx < world.W && nty < world.H) {
          const nt = world.tiles[indexWorld(nty, ntx, world.W)];
          if (nt && isWalkable(nt.t)) {
            e.x = nx;
            e.y = ny;
          } else {
            e.tx = null;
            e.ty = null;
          }
        } else {
          e.x = e.tx;
          e.y = e.ty;
        }
      }
    }
  }
}
