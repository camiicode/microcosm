import { describe, it, expect, vi, afterEach } from 'vitest';
import { stepAI } from '../tick';
import { stepScoutFSM } from '../scoutFSM';
import { HOME_RANGE } from '../../core/config';
import type {
  WorldState,
  Entity,
  Faction,
  Scout,
  Tile,
  TerrainType,
} from '../../core/state';

/** Tolerance for floating-point noise only (ring distance). */
const EPS = 1e-6;

function makeWorld(W = 100, H = 100, terrain: TerrainType = 'GRASS'): WorldState {
  const tiles: Tile[] = [];
  for (let i = 0; i < W * H; i++) {
    tiles.push({ t: terrain, food: 10, degradation: 0, fertile: true });
  }
  return { W, H, tiles, age: 0, ageYears: 0, seed: 0 };
}

function tileAt(world: WorldState, x: number, y: number): Tile {
  const t = world.tiles[y * world.W + x];
  if (!t) throw new Error(`no tile at ${x},${y}`);
  return t;
}

function makeFaction(id: number, hx: number, hy: number): Faction {
  return {
    id,
    name: 'F' + id,
    color: 'hsl(0,0%,50%)',
    colorDark: 'hsl(0,0%,30%)',
    food: 100,
    tech: 0,
    pop: 0,
    relations: {},
    extinct: false,
    homeX: hx,
    homeY: hy,
  };
}

function makeEntity(
  hx: number,
  hy: number,
  overrides: Partial<Entity> = {},
): Entity {
  return {
    id: 1,
    x: hx,
    y: hy,
    tx: null,
    ty: null,
    homeX: hx,
    homeY: hy,
    faction: 1,
    hp: 30,
    maxHp: 30,
    hunger: 20,
    age: 10,
    maxAgeYears: 1000,
    state: 'WANDER',
    aiCd: 0,
    target: null,
    speed: 1.5,
    carriedFood: 0,
    lastBirthYear: 0,
    nextBirthYear: 0,
    childrenCount: 0,
    ...overrides,
  };
}

const cfg = {
  hungerThreshold: 55,
  fightRelation: -20,
  fleeRelation: -40,
  fightRadius: 2.5,
  fleeRadius: 6,
  wanderRadius: 6,
  seekFoodRadius: 4,
  baseSpeed: 1.5,
  homeRange: HOME_RANGE,
  depositRadius: 1.5,
  carryThreshold: 5,
};

function distFromHome(e: Entity): number {
  return Math.hypot(e.x - e.homeX, e.y - e.homeY);
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('active path: walkability + home range', () => {
  it('moves toward a target that is inside the home range', () => {
    const world = makeWorld();
    const factions = [makeFaction(1, 50, 50)];
    const e = makeEntity(50, 50, { x: 53, y: 50, tx: 58, ty: 50 });

    stepAI(world, [e], factions, [], cfg, 1);

    expect(e.x).toBeGreaterThan(53);
    expect(e.x).toBeLessThanOrEqual(58);
    expect(e.y).toBe(50);
    expect(distFromHome(e)).toBeLessThanOrEqual(HOME_RANGE + EPS);
  });

  it('cannot step past the ring even when the target is outside it', () => {
    const world = makeWorld();
    const factions = [makeFaction(1, 50, 50)];
    const e = makeEntity(50, 50, { x: 64, y: 50, tx: 80, ty: 50 });

    for (let i = 0; i < 20; i++) {
      stepAI(world, [e], factions, [], cfg, 1);
      expect(distFromHome(e)).toBeLessThanOrEqual(HOME_RANGE + EPS);
    }

    // It kept trying to walk, but never escaped the ring.
    expect(distFromHome(e)).toBeLessThanOrEqual(HOME_RANGE + EPS);
  });

  it('pulls an entity that starts outside the ring back inside in one tick', () => {
    const world = makeWorld();
    const factions = [makeFaction(1, 50, 50)];
    const e = makeEntity(50, 50, { x: 70, y: 50 });

    expect(distFromHome(e)).toBeGreaterThan(HOME_RANGE);
    stepAI(world, [e], factions, [], cfg, 1);

    expect(distFromHome(e)).toBeLessThanOrEqual(HOME_RANGE + EPS);
  });

  it('a scout may leave the home range (not gated by isWalkableActive)', () => {
    const world = makeWorld();
    // No food anywhere keeps the scout in EXPLORING (founding needs
    // food >= SCOUT_FOUND_FOOD = 1).
    for (const t of world.tiles) t.food = 0;
    const factions = [makeFaction(1, 50, 50)];
    const scout: Scout = {
      x: 55,
      y: 50,
      cx: 50,
      cy: 50,
      tx: null,
      ty: null,
      faction: 1,
      lifetime: 100,
      state: 'EXPLORING',
    };
    const scouts = [scout];

    // Deterministic heading: Math.random() === 0 -> angle 0 -> +x.
    vi.spyOn(Math, 'random').mockReturnValue(0);

    let maxDist = 0;
    for (let i = 0; i < 30; i++) {
      stepScoutFSM(world, factions, [], scouts, 1, 1);
      maxDist = Math.max(maxDist, Math.hypot(scout.x - 50, scout.y - 50));
    }

    expect(maxDist).toBeGreaterThan(HOME_RANGE);
  });

  it('will not step onto a non-walkable tile', () => {
    const world = makeWorld();
    const factions = [makeFaction(1, 50, 50)];
    // Flood a 3-tile radius around the entity with WATER, keeping only
    // its own tile walkable.
    for (let dy = -3; dy <= 3; dy++) {
      for (let dx = -3; dx <= 3; dx++) {
        tileAt(world, 53 + dx, 50 + dy).t =
          dx === 0 && dy === 0 ? 'GRASS' : 'WATER';
      }
    }
    const e = makeEntity(50, 50, { x: 53, y: 50, tx: 58, ty: 50 });

    stepAI(world, [e], factions, [], cfg, 1);

    expect(Math.floor(e.x)).toBe(53);
    expect(Math.floor(e.y)).toBe(50);
    expect(tileAt(world, Math.floor(e.x), Math.floor(e.y)).t).toBe('GRASS');
  });
});
