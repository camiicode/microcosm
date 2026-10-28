import { describe, it, expect } from 'vitest';
import { stepAI, makeChild } from '../tick';
import type { WorldState, Entity, Faction } from '../../core/state';

function makeWorld(): WorldState {
  const W = 100, H = 100;
  const tiles = [];
  for (let i = 0; i < W * H; i++) {
    tiles.push({ t: 'GRASS' as const, food: 10, degradation: 0, fertile: true });
  }
  return { W, H, tiles, age: 0, ageYears: 0, seed: 0 };
}

function makeFaction(id: number, hx: number, hy: number): Faction {
  return {
    id, name: 'F' + id, color: 'hsl(0,0%,50%)',
    colorDark: 'hsl(0,0%,30%)', food: 100, tech: 0, pop: 0,
    relations: {}, extinct: false,
    homeX: hx, homeY: hy,
  };
}

function makeEntity(hx: number, hy: number, overrides: Partial<Entity> = {}): Entity {
  return {
    id: 1, x: hx, y: hy, tx: null, ty: null,
    homeX: hx, homeY: hy,
    faction: 1, hp: 30, maxHp: 30, hunger: 20, age: 10, maxAgeYears: 1000,
    state: 'WANDER', aiCd: 0, target: null, speed: 1.5,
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
  homeRange: 15,
  depositRadius: 1.5,
  carryThreshold: 5,
};

const EPS = 0.001; // strict: only floating-point noise allowed

describe('home range hard clamp (strict)', () => {
  it('a creature at the edge cannot step past it', () => {
    const world = makeWorld();
    const factions = [makeFaction(1, 50, 50)];
    const e = makeEntity(50, 50, { x: 65, y: 50, tx: 100, ty: 50 });
    stepAI(world, [e], factions, [], cfg, 0.1, undefined as any);
    const dist = Math.hypot(e.x - 50, e.y - 50);
    expect(dist).toBeLessThanOrEqual(15 + EPS);
  });

  it('500 ticks of WANDER never exceed the range', () => {
    const world = makeWorld();
    const factions = [makeFaction(1, 50, 50)];
    const e = makeEntity(50, 50);
    for (let i = 0; i < 500; i++) {
      stepAI(world, [e], factions, [], cfg, 0.1, undefined as any);
        expect(Math.hypot(e.x - 50, e.y - 50)).toBeLessThanOrEqual(15 + EPS);
    }
  });

  it('500 ticks of SEEK_FOOD never exceed the range', () => {
    const world = makeWorld();
    const factions = [makeFaction(1, 50, 50)];
    const e = makeEntity(50, 50, { hunger: 90 });
    for (let i = 0; i < 500; i++) {
      e.hunger = 90; // force SEEK_FOOD every tick
      stepAI(world, [e], factions, [], cfg, 0.1, undefined as any);
        expect(Math.hypot(e.x - 50, e.y - 50)).toBeLessThanOrEqual(15 + EPS);
    }
  });  it('500 ticks of FIGHT/FLEE still respect the range', () => {
    const world = makeWorld();
    const factions = [
      makeFaction(1, 50, 50),
      makeFaction(2, 80, 80),
    ];
    const enemy = makeEntity(80, 80, { id: 2, faction: 2, x: 60, y: 60 });
    const e = makeEntity(50, 50, { id: 1, faction: 1 });
    for (let i = 0; i < 500; i++) {
      enemy.x = e.x + 3;
      enemy.y = e.y + 3;
      enemy.homeX = enemy.x;
      enemy.homeY = enemy.y;
      stepAI(world, [e, enemy], factions, [], cfg, 0.1, undefined as any);
        expect(Math.hypot(e.x - 50, e.y - 50)).toBeLessThanOrEqual(15 + EPS);
    }
  });

  it('a creature placed far outside returns inside within 200 ticks', () => {
    const world = makeWorld();
    const factions = [makeFaction(1, 50, 50)];
    const e = makeEntity(50, 50, { x: 100, y: 50 });
    let returned = false;
    for (let i = 0; i < 200; i++) {
      stepAI(world, [e], factions, [], cfg, 0.1, undefined as any);
      const dist = Math.hypot(e.x - 50, e.y - 50);
      if (dist <= 15 + EPS) { returned = true; break; }
    }
    expect(returned).toBe(true);
  });

  it('a newborn is clamped to the home ring at birth', () => {
    const world = makeWorld();
    const factions = [makeFaction(1, 50, 50)];
    const parent = makeEntity(50, 50, { x: 65, y: 50 });
    for (let i = 0; i < 100; i++) {
      const child = makeChild(world, parent, factions);
      expect(child).not.toBeNull();
      if (!child) continue;
      const dist = Math.hypot(child.x - 50, child.y - 50);
      expect(dist).toBeLessThanOrEqual(15 + 0.001);
    }
  });

  it('SEEK_FOOD prefers interior tiles over edge tiles', () => {
    const world = makeWorld();
    const factions = [makeFaction(1, 50, 50)];
    // Put equal food at the center and at the edge.
    const center = world.tiles[50 * world.W + 50];
    if (center) center.food = 10;
    const edge = world.tiles[50 * world.W + 64];
    if (edge) edge.food = 10;
    const e = makeEntity(52, 50, { hunger: 90 });
    stepAI(world, [e], factions, [], cfg, 0.1, undefined as any);
    // After the step, the target should be closer to home than
    // the edge tile at x=64.
    const targetHomeDist = e.tx !== null
      ? Math.hypot((e.tx as number) - 50, (e.ty as number) - 50)
      : 0;
    expect(targetHomeDist).toBeLessThan(10);
  });
});

