import { tileSpeed, isWalkable } from '../world/terrain';
import { indexWorld } from '../world/grid';
import { HOME_RANGE, RESEARCH_PER_CREATURE } from '../core/config';
import { findNearestEntity, tileAt, spawnEntity } from './entity';
import type { Entity, Faction, WorldState } from '../core/state';

export function aiTick(
  e: Entity,
  dt: number,
  world: WorldState,
  entities: Entity[],
  factions: Faction[],
  player: { research: number },
): Entity[] {
  const me = factionById(e.faction, factions);
  if (!e.homeX && !e.homeY) {
    e.homeX = e.x;
    e.homeY = e.y;
  }
  if (!me) return [];

  e.hunger = Math.min(100, e.hunger + 4 * dt);
  e.age += dt;

  if (e.hunger >= 100) {
    e.hp -= 8 * dt;
    if (e.hp <= 0) return [];
  }

  // If the creature is currently outside its home range, homeward movement
  // takes priority this tick and the position is clamped to the ring.
  const distFromHome = Math.hypot(e.x - e.homeX, e.y - e.homeY);
  const alreadyOutside = distFromHome > HOME_RANGE;
  if (alreadyOutside) {
    // Move directly toward home this tick, as far as is walkable.
    const homeStep = Math.min(e.speed * dt, distFromHome);
    const nx = e.x + ((e.homeX - e.x) / distFromHome) * homeStep;
    const ny = e.y + ((e.homeY - e.y) / distFromHome) * homeStep;
    const ntx = Math.floor(nx);
    const nty = Math.floor(ny);
    if (ntx >= 0 && nty >= 0 && ntx < world.W && nty < world.H) {
      const nt = world.tiles[indexWorld(nty, ntx, world.W)];
      if (nt && isWalkable(nt.t)) {
        // Clamp the result strictly onto the home-range ring.
        const ddx = nx - e.homeX;
        const ddy = ny - e.homeY;
        const dd = Math.hypot(ddx, ddy);
        if (dd > HOME_RANGE) {
          const k = HOME_RANGE / dd;
          e.x = e.homeX + ddx * k;
          e.y = e.homeY + ddy * k;
        } else {
          e.x = nx;
          e.y = ny;
        }
      } else {
        // Can't move toward home this tick: clamp in place.
        const ddx = e.x - e.homeX;
        const ddy = e.y - e.homeY;
        const dd = Math.hypot(ddx, ddy);
        if (dd > HOME_RANGE) {
          const k = HOME_RANGE / dd;
          e.x = e.homeX + ddx * k;
          e.y = e.homeY + ddy * k;
        }
      }
    } else {
      // Walkable-world edge: clamp in place.
      const ddx = e.x - e.homeX;
      const ddy = e.y - e.homeY;
      const dd = Math.hypot(ddx, ddy);
      if (dd > HOME_RANGE) {
        const k = HOME_RANGE / dd;
        e.x = e.homeX + ddx * k;
        e.y = e.homeY + ddy * k;
      }
    }
    // Do not proceed to target-based movement this tick.
    return [];
  }

  const near = findNearestEntity(
    entities,
    e,
(o) => o.faction !== e.faction && relation(factions, e.faction, o.faction)! < -20,
  );

  // State transitions (descending priority).
  if (near && near.dist < 2.5) {
    e.state = 'FIGHT';
    e.target = near.entity;
  } else if (e.hunger > 55) {
    e.state = 'SEEK_FOOD';
    e.target = null;
  } else if (
    near &&
    near.dist < 6 &&
    relation(factions, e.faction, near.entity.faction)! < -40
  ) {
    e.state = 'FLEE';
    e.target = near.entity;
  } else {
    e.state = 'WANDER';
    e.target = null;
  }

  // Per-state behaviour.
  if (e.state === 'WANDER') {
    if (Math.random() < 0.2 || e.tx == null) {
      const p = randomWalkableNear(e.x, e.y, 6, world);
      e.tx = p.x;
      e.ty = p.y;
    }
  } else if (e.state === 'SEEK_FOOD') {
    const target = bestFoodNear(e, world);
    if (target) {
      e.tx = target.x;
      e.ty = target.y;
    }
  } else if (e.state === 'FIGHT' && e.target && e.target.hp > 0) {
    e.tx = e.target.x;
    e.ty = e.target.y;
    const d = Math.hypot(e.target.x - e.x, e.target.y - e.y);
    if (d < 0.9) {
      e.target.hp -= 6 * dt;
      const current = relation(factions, e.faction, e.target.faction);
      setRelation(factions, e.faction, e.target.faction, current === undefined ? 0 : current - 0.4);
    }
  } else if (e.state === 'FLEE' && e.target) {
    const dx = e.x - e.target.x;
    const dy = e.y - e.target.y;
    const dist = Math.hypot(dx, dy) || 1;
    e.tx = e.x + (dx / dist) * 6;
    e.ty = e.y + (dy / dist) * 6;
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
      const spd = t ? tileSpeed(t.t) : 1;
      const step = e.speed * spd * dt;
      const nx = e.x + (dx / d) * step;
      const ny = e.y + (dy / d) * step;
      const ntx = Math.floor(nx);
      const nty = Math.floor(ny);
      if (ntx >= 0 && nty >= 0 && ntx < world.W && nty < world.H) {
        const nt = world.tiles[indexWorld(nty, ntx, world.W)];
        if (nt && isWalkable(nt.t)) {
          // Hard clamp to home range: never step outside the ring,
          // regardless of the target.
      const ddx = nx - e.homeX;
      const ddy = ny - e.homeY;
      const dd = Math.hypot(ddx, ddy);
      if (dd > HOME_RANGE) {
        const k = HOME_RANGE / dd;
        e.x = e.homeX + ddx * k;
        e.y = e.homeY + ddy * k;
      } else {
        e.x = nx;
        e.y = ny;
      }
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

  // Eat from the current tile.
  const tile = tileAt(world, e.x, e.y);
  if (tile && tile.food > 0.05 && e.hunger > 15) {
    const eaten = Math.min(tile.food, 2.5);
    tile.food -= eaten;
    e.hunger = Math.max(0, e.hunger - eaten * 8);
    me.food += eaten * 0.2;
  }

  // Reproduction.
  const children: Entity[] = [];
  if (
    e.hunger < 30 &&
    e.hp > e.maxHp * 0.7 &&
    me.food > 8 &&
    Math.random() < 0.05
  ) {
    const p = randomWalkableNear(e.x, e.y, 1.5, world);
    const child = spawnEntity(world, p.x, p.y, e.faction, entities, entities.length + 1, factions);
    if (child.length > 0) {
      me.food -= 6;
      children.push(child[0]!);
    }
  }

  // Research points accrual.
  if (player) player.research += RESEARCH_PER_CREATURE * dt;

  return [];
}

// NOTE: movement is now folded into aiTick() so the home-range clamp
// can be applied at the single point where position is committed.
// This legacy moveEntity() is kept only as a no-op compatibility shim.
export function moveEntity(
  _e: Entity,
  _dt: number,
  _world: WorldState,
): void {
  // no-op
}

function randomWalkableNear(
  cx: number,
  cy: number,
  radius: number,
  world: WorldState,
): { x: number; y: number } {
  for (let i = 0; i < 10; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = Math.random() * radius;
    const x = Math.floor(cx + Math.cos(a) * r);
    const y = Math.floor(cy + Math.sin(a) * r);
    if (x < 0 || y < 0 || x >= world.W || y >= world.H) continue;
    const tile = tileAt(world, x + 0.5, y + 0.5);
    if (tile && isWalkable(tile.t)) return { x: x + 0.5, y: y + 0.5 };
  }
  return { x: cx, y: cy };
}

function bestFoodNear(
  e: Entity,
  world: WorldState,
): { x: number; y: number } | undefined {
  const cx = Math.floor(e.x);
  const cy = Math.floor(e.y);
  let best: { x: number; y: number } | undefined = undefined;
  let bestFood = 0;

  for (let dy = -4; dy <= 4; dy++) {
    for (let dx = -4; dx <= 4; dx++) {
      const ix = cx + dx;
      const iy = cy + dy;
      if (ix < 0 || iy < 0 || ix >= world.W || iy >= world.H) continue;
      const tile = tileAt(world, ix + 0.5, iy + 0.5);
      if (tile && tile.food > bestFood && tile.food > 0.1) {
        bestFood = tile.food;
        best = { x: ix + 0.5, y: iy + 0.5 };
      }
    }
  }

  return best;
}

function factionById(id: number, factions: Faction[]): Faction | undefined {
  return factions.find((f) => f.id === id);
}

function relation(factions: Faction[], a: number, b: number): number | undefined {
  const fa = factionById(a, factions);
  if (!fa) return undefined;
  return fa.relations[b];
}

function setRelation(
  factions: Faction[],
  a: number,
  b: number,
  v: number,
): void {
  const fa = factionById(a, factions);
  const fb = factionById(b, factions);
  if (!fa || !fb) return;
  v = Math.max(-100, Math.min(100, v));
  fa.relations[b] = v;
  fb.relations[a] = v;
}
