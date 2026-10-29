import type { WorldState, Entity, Faction, Settlement, Player, GameState } from '../core/state';
import { addLog } from '../ui/log';
import { getFactionHome } from './entity';
import { indexWorld } from '../world/grid';
import { isWalkableActive, terrainSpeed } from '../world/terrain';
import { degradeTile } from '../world/degradation';
import {
  HOME_RANGE,
  CREATURE_MAX_AGE_YEARS,
  CREATURE_LIFESPAN_VARIANCE,
  REPRO_COOLDOWN_MIN_YEARS,
  REPRO_COOLDOWN_MAX_YEARS,
  REPRO_CHANCE_PER_YEAR,
  FOOD_COST_PER_CHILD,
  RP_PER_CHILD,
  MAX_CHILDREN_LVL_0,
  MAX_CHILDREN_LVL_1,
  MAX_CHILDREN_LVL_2,
  MAX_CHILDREN_LVL_3,
  MILL_HAUL_THRESHOLD,
  HOUSE_TIER_BONUSES,
} from '../core/config';
import { drainStoredFood } from './economy';

/** Return the max children per creature for the given skill set.
 *  P057-g2: replaces the hardcoded MAX_CHILDREN_PER_CREATURE gate.
 *  Defaults to level 0 when skills or mitosis is absent. */
export function getMaxChildren(
  skills?: { mitosis?: number },
): number {
  const lvl = skills?.mitosis ?? 0;
  if (lvl === 0) return MAX_CHILDREN_LVL_0;
  if (lvl === 1) return MAX_CHILDREN_LVL_1;
  if (lvl === 2) return MAX_CHILDREN_LVL_2;
  return MAX_CHILDREN_LVL_3;
}

export interface SimConfig {
  secondsPerYear: number;
  popCapBase: number;
  popCapPerHouse: number;
  hungerRate: number;
  starvationDamage: number;
  eatRate: number;
  eatHungerRelief: number;
  hpRegen: number;
  reproHungerMax: number;
  reproHpMinFraction: number;
  reproMinAge: number;
  passiveFactionIncome: number;
  settlementDrainRate: number;
  millDistanceThreshold: number;
  millCost: number;
  millChancePerTick: number;
  millMinSpacing: number;
  terrainFoodMax: (tile: { t: string; fertile: boolean }) => number;
  foodRegenBase: number;
  baseSpeed: number;
  seekFoodRadius: number;
  wanderRadius: number;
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
  /** Player skill flags for bed-cap and mill gating (P057-g1, P059-a).
   *  Omitted in tests so house/mill logic still works without a player. */
  playerSkills?: { house?: boolean; mill?: boolean; scout?: boolean; houseTier?: number };
}

/** Diagnostic override for the mill skill gate (P057-g1).
 *  When true, villagers found mills regardless of whether the
 *  Mill skill has been purchased. Leave false in normal play. */
const FORCE_MILL_FOUNDING = false;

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
  depositRadius: number;
  carryThreshold: number;
  // Mill founding params (optional — only stepSim/stepAI in main.ts
  // pass them; test configs omit them so mills never spawn in tests).
  millDistanceThreshold?: number;
  millCost?: number;
  millChancePerTick?: number;
  millMinSpacing?: number;
  /** The player's skill flags, passed from main.ts so villager
   *  mill founding can be gated on the Mill skill (P057-g1). */
  playerSkills?: { house?: boolean; mill?: boolean; scout?: boolean; houseTier?: number };
}

export function logFactionStats(
  factions: Faction[],
  entities: Entity[],
  settlements: Settlement[],
): void {
  for (const f of factions) {
    const members = entities.filter(
      (e) => e.faction === f.id && e.hp > 0,
    );
    const alive = members.length;
    let foodSum = 0;
    let avgHunger = 0;
    let avgAge = 0;
    if (alive > 0) {
      for (const e of members) {
        foodSum += e.hunger;
        avgAge += e.age;
      }
      avgHunger = foodSum / alive;
      avgAge /= alive;
    }
    const home = getFactionHome(factions, settlements, f.id);
    const homeStr = home
      ? `home=(${home.x.toFixed(1)},${home.y.toFixed(1)})`
      : 'no-home';
    const extinct = f.extinct ? ' EXTINCT' : '';
    const pop = alive === 0 ? 'extinct' : `${alive}`;
    let carrying = 0;
    let totalCarried = 0;
    for (const e of entities) {
      if (e.faction === f.id && e.carriedFood > 0) {
        carrying++;
        totalCarried += e.carriedFood;
      }
    }
    console.log(
      `[faction] id=${f.id} name=${f.name} ${homeStr} pop=${pop} food=${f.food.toFixed(1)} avgHunger=${avgHunger.toFixed(1)} avgAge=${avgAge.toFixed(1)} carrying=${carrying} carried=${totalCarried.toFixed(1)}${extinct}`,
    );
    const ownSettlements = settlements.filter(
      (s) => s.faction === f.id,
    );
    if (ownSettlements.length > 0) {
      const parts = ownSettlements.map(
        (s) =>
          `${s.kind}#${s.id}@(${Math.floor(s.x)},${Math.floor(s.y)}) pop=${s.pop} food=${s.storedFood.toFixed(1)}`,
      );
      console.log('[settlements]', 'faction=' + f.id, parts.join(' | '));
    }
  }
}

export function terrainFoodMax(tile: { t: string; fertile: boolean }): number {
  if (!tile.fertile) return 0;
  if (tile.t === 'GRASS') return 50;
  if (tile.t === 'FOREST') return 80;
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
  settlements?: Settlement[],
  /** Player whose ADN is credited per birth; omitted in tests. */
  player?: Player,
): Array<Entity> {
  const newborns: Entity[] = [];
  world.ageYears += dt / cfg.secondsPerYear;
  const simYear = world.ageYears;
  // Birth chance scaled from a yearly probability to this tick.
  const chanceThisTick = REPRO_CHANCE_PER_YEAR * (dt / cfg.secondsPerYear);

  let eligible = 0;
  let failedHunger = 0;
  let failedHp = 0;
  let failedFactionFood = 0;

  for (const e of entities) {
    const dtYears = dt / cfg.secondsPerYear;

    // Age first, unconditionally, every tick.
    e.age += dtYears;

    // Hunger rises.
    e.hunger = Math.min(100, e.hunger + cfg.hungerRate * dt);

    // Natural death: a creature reaches its personal max age.
    // Checked before eating and reproduction so an animal that
    // dies this tick consumes nothing and leaves no offspring.
    if (e.age >= e.maxAgeYears) {
      e.hp = 0;
      continue;
    }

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
        e.carriedFood += eaten;
        degradeTile(tile, eaten, {
          perEaten: cfg.degradationPerEaten,
          maxDegradation: cfg.degradationMax,
        });
      }
    }

    // Reproduction.
    const me2 = factions.find((f) => f.id === e.faction);
    if (!me2) continue;

    // Housing cap: reproduction is blocked once the faction has
    // reached the population ceiling implied by its houses.
    const factionPop = entities.filter(
      (o) => o.faction === e.faction && o.hp > 0,
    ).length;
    const houses = settlements
      ? settlements.filter(
          (s) => s.faction === e.faction && s.kind === 'house',
        ).length
      : 0;
    const maxPop = cfg.popCapBase + houses * cfg.popCapPerHouse;
    if (factionPop >= maxPop) continue;

    // Strict bed cap (P057-g2): no birth if the faction has no
    // free beds. Beds = 15 (campfire or capital) + houses * bonus.
    // Bonus comes from the player's Vessel Volumetrics tier (P059-a).
    // Mills contribute 0 until P058.
    if (settlements) {
      const houseCount = settlements.filter(
        (s) => s.faction === e.faction && s.kind === 'house',
      ).length;
      const tier = cfg.playerSkills?.houseTier ?? 0;
      const bonus = HOUSE_TIER_BONUSES[tier] ?? 5;
      const maxBeds = 15 + houseCount * bonus;
      if (factionPop >= maxBeds) continue;
    }

    // Minimum reproductive age (centralizes eligibility; the simConfig
    // value is now actually consumed by the live gate).
    if (e.age < cfg.reproMinAge) continue;
    // Biological limits (P057-e, P057-g2 mitosis).
    if (e.childrenCount >= getMaxChildren(player?.skills)) continue;
    if (simYear < e.nextBirthYear) continue;
    if (e.hunger >= cfg.reproHungerMax) { failedHunger++; continue; }
    if (e.hp <= e.maxHp * cfg.reproHpMinFraction) { failedHp++; continue; }
    if (me2.food <= FOOD_COST_PER_CHILD) { failedFactionFood++; continue; }
    eligible++;
    if (Math.random() < chanceThisTick) {
      const child = makeChild(world, e, factions, settlements);
      if (child) {
        newborns.push(child);
        me2.food -= FOOD_COST_PER_CHILD;
        e.childrenCount += 1;
        e.lastBirthYear = simYear;
        // Gestation cooldown: next birth 1-2 sim years from now.
        e.nextBirthYear = simYear
          + REPRO_COOLDOWN_MIN_YEARS
          + Math.random() * (REPRO_COOLDOWN_MAX_YEARS - REPRO_COOLDOWN_MIN_YEARS);
        if (player) player.research += RP_PER_CHILD;
      }
    }
  }

  // Passive faction income: each living creature contributes a small
  // amount of food to its faction per second. This is separate from
  // the deposit mechanic and prevents a death spiral when creatures
  // spend most of their time traveling.
  for (const f of factions) {
    if (f.extinct) continue;
    let alive = 0;
    for (const e of entities) {
      if (e.faction === f.id && e.hp > 0) alive++;
    }
    if (alive > 0) {
      f.food += alive * cfg.passiveFactionIncome * dt;
    }
  }

  // Each settlement drains a small fraction of its stored food into
  // its faction's pool per tick. This makes settlement location matter:
  // remote outposts feed the faction slowly, capitals feed it faster
  // (they have more deposit traffic stocking them).
  if (settlements) {
    for (const s of settlements) {
      if (s.storedFood <= 0) continue;
      const faction = factions.find((f) => f.id === s.faction);
      if (!faction) continue;
      const r = drainStoredFood({ storedFood: s.storedFood, drainRate: cfg.settlementDrainRate, dt });
      if (r.applied) {
        s.storedFood = r.newStoredFood;
        faction.food += r.creditedToFaction;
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
  settlements?: Settlement[],
): Entity | null {
  const pos = randomWalkableNear(world, parent.x, parent.y, 1.5);
  if (!pos) return null;
  const faction = factions.find((f) => f.id === parent.faction);
  if (!faction || faction.extinct) return null;
  const home = getFactionHome(factions, settlements, parent.faction);
  // A child born near a parent at the ring edge would land outside
  // the ring. Clamp the birth position to the home range so no
  // entity is ever created outside it.
  const ddx = pos.x - home.x;
  const ddy = pos.y - home.y;
  const dd = Math.hypot(ddx, ddy);
  let birthX = pos.x;
  let birthY = pos.y;
  if (dd > HOME_RANGE) {
    const k = HOME_RANGE / dd;
    birthX = home.x + ddx * k;
    birthY = home.y + ddy * k;
  }
  return {
    id: 0,
    x: birthX,
    y: birthY,
    tx: birthX,
    ty: birthY,
    homeX: home.x,
    homeY: home.y,
    faction: parent.faction,
    hp: 30,
    maxHp: 30,
    hunger: 20,
    age: 0,
    maxAgeYears:
      CREATURE_MAX_AGE_YEARS
      + (Math.random() * 2 - 1) * CREATURE_LIFESPAN_VARIANCE,
    state: 'WANDER',
    aiCd: 0,
    target: null,
    speed: 1.5,
    carriedFood: 0,
    lastBirthYear: 0,
    nextBirthYear: 0,
    childrenCount: 0,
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
    if (!isWalkableActive(t.t)) continue;
    return { x: x + 0.5, y: y + 0.5 };
  }
  return { x: cx, y: cy };
}

export function stepAI(
  world: WorldState,
  entities: Entity[],
  factions: Faction[],
  settlements: Settlement[],
  cfg: AIConfig,
  dt: number,
  state?: GameState,
): void {
  for (const e of entities) {
    const me = factions.find((f) => f.id === e.faction);
    if (!me) continue;

    // If the creature is currently outside its home range, homeward
    // movement takes priority this tick and the position is clamped to
    // the ring. The creature skips target selection and reproduction
    // this tick (it is focused on getting home).
    const distFromHome = Math.hypot(e.x - e.homeX, e.y - e.homeY);
    if (distFromHome > HOME_RANGE) {
      const homeStep = Math.min(cfg.baseSpeed * dt, distFromHome);
      const nx = e.x + ((e.homeX - e.x) / distFromHome) * homeStep;
      const ny = e.y + ((e.homeY - e.y) / distFromHome) * homeStep;
      const ntx = Math.floor(nx);
      const nty = Math.floor(ny);
      if (ntx >= 0 && nty >= 0 && ntx < world.W && nty < world.H) {
        const nt = world.tiles[indexWorld(nty, ntx, world.W)];
        if (nt && isWalkableActive(nt.t)) {
          const clamped = clampToRing(e, nx, ny);
          e.x = clamped.x;
          e.y = clamped.y;
        } else {
          clampInPlace(e);
        }
      } else {
        clampInPlace(e);
      }
      continue;
    }

    // P058-a: Reassign home to nearest mill if it is closer.
    // Find the nearest mill belonging to this faction.
    let nearestMill: Settlement | null = null;
    let nearestMillDist = Infinity;
    for (const s of settlements) {
      if (s.kind !== 'mill') continue;
      if (s.faction !== e.faction) continue;
      const d = Math.hypot(s.x - e.x, s.y - e.y);
      if (d < nearestMillDist) {
        nearestMillDist = d;
        nearestMill = s;
      }
    }
    // If a mill exists and is closer than current home (and within 5 tiles), reassign.
    if (nearestMill && nearestMillDist < distFromHome && nearestMillDist <= 5) {
      e.homeX = nearestMill.x;
      e.homeY = nearestMill.y;
      console.log(`[ai] creature ${e.id} reassigned home to mill ${nearestMill.id}`);
    }

    // P058-b: Hauler role — transport food from mill to capital.
    if (e.state === 'HAULING') {
      // Already hauling: keep current target (capital).
    } else {
      // Check if this creature should become a hauler.
      const assignedMill = settlements.find(
        (s) => s.kind === 'mill' && s.faction === e.faction
          && Math.abs(s.x - e.homeX) < 0.01 && Math.abs(s.y - e.homeY) < 0.01
          && s.storedFood >= MILL_HAUL_THRESHOLD,
      );
      if (assignedMill) {
        e.state = 'HAULING';
        // Find the capital of this faction.
        const capital = settlements.find(
          (s) => s.kind === 'capital' && s.faction === e.faction,
        );
        if (capital) {
          e.tx = capital.x;
          e.ty = capital.y;
        }
      }
    }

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
    } else if (e.carriedFood >= cfg.carryThreshold
             && e.hunger < cfg.hungerThreshold) {
      e.state = 'DEPOSIT';
      // Mill founding attempt: this creature just switched to
      // DEPOSIT while standing on its last food tile. If it is far
      // from any same-faction settlement, found a mill here.
      // Gated on the Mill skill (P057-g1).
      const millSkillOwned = cfg.playerSkills?.mill === true || FORCE_MILL_FOUNDING;
      if (
        millSkillOwned
        && cfg.millDistanceThreshold != null &&
        cfg.millCost != null &&
        cfg.millChancePerTick != null &&
        cfg.millMinSpacing != null
      ) {
        let nearestSettlement = Infinity;
        for (const s of settlements) {
          if (s.faction !== e.faction) continue;
          const d = Math.hypot(s.x - e.x, s.y - e.y);
          if (d < nearestSettlement) nearestSettlement = d;
        }
        const faction = factions.find((f) => f.id === e.faction);
        if (
          faction &&
          nearestSettlement > cfg.millDistanceThreshold &&
          faction.food >= cfg.millCost &&
          Math.random() < cfg.millChancePerTick
        ) {
          let tooClose = false;
          for (const s of settlements) {
            if (Math.hypot(s.x - e.x, s.y - e.y) < cfg.millMinSpacing) {
              tooClose = true;
              break;
            }
          }
          if (!tooClose) {
            const maxId = settlements.length === 0
              ? 0
              : Math.max(...settlements.map((s) => s.id));
            settlements.push({
              id: maxId + 1,
              x: e.x,
              y: e.y,
              faction: e.faction,
              pop: 0,
              createdAt: world.age,
              kind: 'mill',
              storedFood: 0,
            });
            faction.food -= cfg.millCost;
          }
        }
      }
      e.target = null;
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
    } else if (e.state === 'HAULING') {
      // Keep hauling toward the capital.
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
        // Try up to 4 candidates and pick the one closest to home.
        // This keeps the creature circulating through the full home
        // area instead of drifting to the ring boundary.
        let bestX = 0;
        let bestY = 0;
        let bestScore = Infinity;
        let found = false;
        for (let attempt = 0; attempt < 4; attempt++) {
          const p = randomWalkableNear(world, e.x, e.y, cfg.wanderRadius);
          if (!p) continue;
          const homeDist = Math.hypot(p.x - e.homeX, p.y - e.homeY);
          if (homeDist < bestScore) {
            bestScore = homeDist;
            bestX = p.x;
            bestY = p.y;
            found = true;
          }
        }
        if (found) {
          e.tx = bestX;
          e.ty = bestY;
        }
      }
    } else if (e.state === 'SEEK_FOOD') {
      const cx = Math.floor(e.x);
      const cy = Math.floor(e.y);
      let bestX = -1;
      let bestY = -1;
      let bestScore = -Infinity;
      // Seek food across the full home range, not just the
      // default seekFoodRadius (7 tiles). Using Math.max ensures
      // that creatures whose home range is larger than the base
      // radius can still find food anywhere they are allowed to
      // be. A distance^2 ring cutoff stops the scan at the home
      // boundary so creatures do not plan hunger moves outside the
      // ring.
      const R = Math.max(cfg.seekFoodRadius, HOME_RANGE);
      const ringLimit2 = HOME_RANGE * HOME_RANGE;
      for (let dy = -R; dy <= R; dy++) {
        for (let dx = -R; dx <= R; dx++) {
          const ix = cx + dx;
          const iy = cy + dy;
          if (ix < 0 || iy < 0 || ix >= world.W || iy >= world.H) continue;
          const t = world.tiles[indexWorld(iy, ix, world.W)];
          if (!t) continue;
          // Ring cutoff: skip tiles outside the home range.
          const d2 = dx * dx + dy * dy;
          if (d2 > ringLimit2) continue;
          const dist = Math.hypot(dx, dy);
          const homeDist = Math.hypot(ix - e.homeX, iy - e.homeY);
          const tiebreak = ((e.id * 2654435761) ^ (ix * 73856093) ^ (iy * 19349663)) >>> 0;
          const tieValue = (tiebreak % 1000) / 1000;
          const score = t.food - dist * 2 - homeDist * 0.4 + tieValue * 0.5;
          if (score > bestScore) {
            bestScore = score;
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
    } else if (e.state === 'DEPOSIT') {
      // Walk to nearest same-faction settlement (including mills).
      let closest: { x: number; y: number; dist: number } | null = null;
      for (const s of settlements) {
        if (s.faction !== e.faction) continue;
        const d = Math.hypot(s.x - e.x, s.y - e.y);
        if (!closest || d < closest.dist) {
          closest = { x: s.x, y: s.y, dist: d };
        }
      }
      if (closest && closest.dist > cfg.depositRadius) {
        e.tx = closest.x;
        e.ty = closest.y;
      } else if (closest) {
        // Arrived: deposit into the settlement's storedFood.
        const target = settlements.find(
          (s) => s.faction === e.faction
            && Math.abs(s.x - closest.x) < 0.01
            && Math.abs(s.y - closest.y) < 0.01,
        );
        if (target) {
          target.storedFood += e.carriedFood;
        } else {
          // fallback if the settlement object lookup fails
          const faction = factions.find((f) => f.id === e.faction);
          if (faction) faction.food += e.carriedFood;
        }
        e.carriedFood = 0;
        e.state = 'WANDER';
        e.tx = null;
        e.ty = null;
      } else {
        // No settlement of this faction exists; credit the faction.
        const faction = factions.find((f) => f.id === e.faction);
        if (faction) faction.food += e.carriedFood;
        e.carriedFood = 0;
        e.state = 'WANDER';
      }
    }

    // Move toward target (if any).
    if (e.tx !== null && e.ty !== null) {
      const dx = e.tx - e.x;
      const dy = e.ty - e.y;
      const d = Math.hypot(dx, dy);
      
      // HAULING: check if we've reached the capital before moving.
      if (e.state === 'HAULING') {
        if (d < 1.5) {
          // Arrived at capital: transfer mill's stored food to faction.
          const mill = settlements.find(
            (s) => s.kind === 'mill' && s.faction === e.faction
              && Math.abs(s.x - e.homeX) < 0.01 && Math.abs(s.y - e.homeY) < 0.01,
          );
          if (mill) {
            const faction = factions.find((f) => f.id === e.faction);
            if (faction) {
              const transferred = mill.storedFood;
              faction.food += transferred;
              mill.storedFood = 0;
              if (state) {
                addLog(
                  `🐜 Un transportador entregó ${transferred.toFixed(1)} de comida a la capital.`,
                  state,
                );
              }
            }
          }
          e.state = 'WANDER';
          e.tx = null;
          e.ty = null;
        }
      }

      // Only move if we still have a target (state might have changed above).
      if (e.tx !== null && e.ty !== null && d > 0.05) {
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
          if (nt && isWalkableActive(nt.t)) {
            const clamped = clampToRing(e, nx, ny);
            e.x = clamped.x;
            e.y = clamped.y;
          } else {
            e.tx = null;
            e.ty = null;
          }
        } else {
          e.x = e.tx!;
          e.y = e.ty!;
          clampInPlace(e);
        }
      }
    }
    clampInPlace(e);
  }
}

function clampToRing(e: Entity, nx: number, ny: number): { x: number; y: number } {
  const ddx = nx - e.homeX;
  const ddy = ny - e.homeY;
  const dd = Math.hypot(ddx, ddy);
  if (dd <= HOME_RANGE) return { x: nx, y: ny };
  const k = HOME_RANGE / dd;
  return { x: e.homeX + ddx * k, y: e.homeY + ddy * k };
}

function clampInPlace(e: Entity): void {
  const ddx = e.x - e.homeX;
  const ddy = e.y - e.homeY;
  const dd = Math.hypot(ddx, ddy);
  if (dd > HOME_RANGE) {
    const k = HOME_RANGE / dd;
    e.x = e.homeX + ddx * k;
    e.y = e.homeY + ddy * k;
  }
}

