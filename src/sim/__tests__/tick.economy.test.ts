import { describe, it, expect } from 'vitest';
import { stepSim, type SimConfig } from '../tick';
import type { Entity, Faction, Settlement, WorldState } from '../../core/state';

const baseSimCfg: SimConfig = {
  secondsPerYear: 60,
  popCapBase: 100,
  popCapPerHouse: 10,
  hungerRate: 0,
  starvationDamage: 8,
  eatRate: 0,
  eatHungerRelief: 0,
  hpRegen: 0,
  reproHungerMax: 45,
  reproHpMinFraction: 0.7,
  reproMinAge: 15,
  passiveFactionIncome: 0.5,
  settlementDrainRate: 0.2,
  millDistanceThreshold: 10,
  millCost: 8,
  millChancePerTick: 0,
  millMinSpacing: 10,
  terrainFoodMax: () => 50,
  foodRegenBase: 0,
  baseSpeed: 1.5,
  seekFoodRadius: 4,
  wanderRadius: 6,
  degradationPerEaten: 0,
  degradationMax: 100,
};

function makeWorld(): WorldState {
  const tiles = Array.from({ length: 100 }, () => ({
    t: 'GRASS' as const,
    food: 10,
    degradation: 0,
    fertile: true,
  }));
  return { W: 10, H: 10, tiles, age: 0, ageYears: 0, seed: 0 };
}

function makeFaction(id: number, food = 100, extinct = false): Faction {
  return {
    id,
    name: 'F' + id,
    color: '#fff',
    colorDark: '#000',
    food,
    tech: 0,
    pop: 0,
    relations: {},
    extinct,
    homeX: 5,
    homeY: 5,
  };
}

function makeEntity(overrides: Partial<Entity> = {}): Entity {
  return {
    id: 1,
    x: 0,
    y: 0,
    tx: null,
    ty: null,
    homeX: 0,
    homeY: 0,
    faction: 1,
    hp: 30,
    maxHp: 30,
    hunger: 50,
    age: 10,
    state: 'WANDER',
    aiCd: 0,
    target: null,
    speed: 1.5,
    carriedFood: 0,
    maxAgeYears: 1000,
    lastBirthYear: 0,
    nextBirthYear: 0,
    childrenCount: 0,
    ...overrides,
  };
}

function makeSettlement(
  id: number,
  faction: number,
  storedFood: number,
  x = 5,
  y = 5,
): Settlement {
  return {
    id,
    x,
    y,
    faction,
    pop: 0,
    createdAt: 0,
    kind: 'mill',
    storedFood,
  };
}

describe('T5: stepSim economy', () => {
  // ---- Starvation ----

  it('starvation drains hp: hunger=100, hp=10, dt=2 → hp=0', () => {
    const world = makeWorld();
    const entity = makeEntity({ hunger: 100, hp: 10, maxHp: 30, maxAgeYears: 999 });
    const factions = [makeFaction(1)];
    const cfg = { ...baseSimCfg, passiveFactionIncome: 0, settlementDrainRate: 0 };

    stepSim(world, [entity], factions, cfg, 2);

    expect(entity.hp).toBe(0);
  });

  it('starvation clamps hp to zero, does not go negative: hp=5, dt=10 → hp=0 (not -75)', () => {
    const world = makeWorld();
    const entity = makeEntity({ hunger: 100, hp: 5, maxHp: 30 });
    const factions = [makeFaction(1)];
    const cfg = { ...baseSimCfg, passiveFactionIncome: 0, settlementDrainRate: 0 };

    stepSim(world, [entity], factions, cfg, 10);

    expect(entity.hp).toBe(0);
  });

  it('removal is caller\'s job (documents behavior): hp=8, dt=1 → hp=0, entity still in array', () => {
    // NOTE: ROADMAP says "starvation → death → removal". stepSim only marks hp=0;
    // removal is the caller's responsibility. Documented here.
    const world = makeWorld();
    const entity = makeEntity({ hunger: 100, hp: 8, maxHp: 30 });
    const entities = [entity];
    const factions = [makeFaction(1)];
    const cfg = { ...baseSimCfg, passiveFactionIncome: 0, settlementDrainRate: 0 };

    const newborns = stepSim(world, entities, factions, cfg, 1);

    expect(entity.hp).toBe(0);
    expect(entities).toHaveLength(1); // ← still present, NOT removed
    expect(newborns).toHaveLength(0);
  });

  // ---- Passive income ----

  it('counts only living entities: 3 alive + 1 dead → faction food += 3*0.5', () => {
    const world = makeWorld();
    const entities = [
      makeEntity({ id: 1, faction: 1, hp: 30 }),
      makeEntity({ id: 2, faction: 1, hp: 30 }),
      makeEntity({ id: 3, faction: 1, hp: 30 }),
      makeEntity({ id: 4, faction: 1, hp: 0 }),   // dead
      makeEntity({ id: 5, faction: 2, hp: 30 }),
    ];
    const factions = [makeFaction(1), makeFaction(2)];
    const cfg = { ...baseSimCfg, settlementDrainRate: 0 };
    stepSim(world, entities, factions, cfg, 1);
    expect(factions[0]!.food).toBeCloseTo(100 + 3 * 0.5, 5);
    expect(factions[1]!.food).toBeCloseTo(100 + 1 * 0.5, 5);
  });

  it('extinct faction receives nothing', () => {
    const world = makeWorld();
    const entities = [
      makeEntity({ id: 1, faction: 1, hp: 30 }),
      makeEntity({ id: 2, faction: 1, hp: 30 }),
    ];
    const factions = [makeFaction(1, 100, /* extinct */ true)];
    const cfg = { ...baseSimCfg, settlementDrainRate: 0 };
    stepSim(world, entities, factions, cfg, 1);
    expect(factions[0]!.food).toBe(100);
  });

  it('zero living entities, no income', () => {
    const world = makeWorld();
    const entities = [
      makeEntity({ id: 1, faction: 1, hp: 0 }),
      makeEntity({ id: 2, faction: 1, hp: 0 }),
    ];
    const factions = [makeFaction(1)];
    const cfg = { ...baseSimCfg, settlementDrainRate: 0 };
    stepSim(world, entities, factions, cfg, 1);
    expect(factions[0]!.food).toBe(100);
  });

  // ---- Settlement drain ----

  it('drain credits faction: storedFood=50, drainRate=0.2, dt=1 → storedFood=40, faction +10', () => {
    const world = makeWorld();
    const factions = [makeFaction(1)];
    const settlements = [makeSettlement(1, 1, 50)];
    const cfg = { ...baseSimCfg, passiveFactionIncome: 0 };
    stepSim(world, [], factions, cfg, 1, settlements);
    expect(settlements[0]!.storedFood).toBeCloseTo(40, 5);
    expect(factions[0]!.food).toBeCloseTo(110, 5);
  });

  it('empty settlement skipped: storedFood=0 → no change', () => {
    const world = makeWorld();
    const factions = [makeFaction(1)];
    const settlements = [makeSettlement(1, 1, 0)];
    const cfg = { ...baseSimCfg, passiveFactionIncome: 0 };
    stepSim(world, [], factions, cfg, 1, settlements);
    expect(settlements[0]!.storedFood).toBe(0);
    expect(factions[0]!.food).toBe(100);
  });

  it('multiple settlements accumulate: two @ 50 each → faction +20', () => {
    const world = makeWorld();
    const factions = [makeFaction(1)];
    const settlements = [makeSettlement(1, 1, 50), makeSettlement(2, 1, 50)];
    const cfg = { ...baseSimCfg, passiveFactionIncome: 0 };
    stepSim(world, [], factions, cfg, 1, settlements);
    expect(settlements[0]!.storedFood).toBeCloseTo(40, 5);
    expect(settlements[1]!.storedFood).toBeCloseTo(40, 5);
    expect(factions[0]!.food).toBeCloseTo(120, 5);
  });
});
