import { describe, it, expect, vi } from 'vitest';
import { stepSim, type SimConfig } from '../tick';
import { REPRO_COOLDOWN_YEARS, MAX_CHILDREN_PER_CREATURE } from '../../core/config';
import { reproEligibility } from '../reproduction';
import type { Entity } from '../../core/state';

const cfg = { hungerMax: 45, hpMinFraction: 0.7, minAge: 8 };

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
    hunger: 10,
    age: 100,
    state: 'WANDER',
    aiCd: 0,
    target: null,
    speed: 1,
    carriedFood: 0,
    maxAgeYears: 1000,
    lastBirthYear: 0,
    childrenCount: 0,
    ...overrides,
  };
}

const simCfg: SimConfig = {
  secondsPerYear: 60,
  popCapBase: 100,
  popCapPerHouse: 10,
  hungerRate: 0,
  starvationDamage: 0,
  eatRate: 0,
  eatHungerRelief: 0,
  hpRegen: 0,
  reproHungerMax: 45,
  reproHpMinFraction: 0.7,
  reproMinAge: 15,
  reproChancePerTick: 1,
  factionFoodReproCost: 1,
  passiveFactionIncome: 0,
  settlementDrainRate: 0,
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

function makeWorld(): import('../../core/state').WorldState {
  const tiles = Array.from({ length: 100 }, () => ({
    t: 'GRASS' as const, food: 10, degradation: 0, fertile: true,
  }));
  return { W: 10, H: 10, tiles, age: 0, ageYears: 0, seed: 0 };
}

function makeFaction(): import('../../core/state').Faction {
  return {
    id: 1, name: 'test', color: '#fff', colorDark: '#000', food: 100,
    tech: 0, pop: 0, relations: {}, extinct: false, homeX: 5, homeY: 5,
  };
}

describe('reproEligibility', () => {
  it('returns null for a fully eligible creature', () => {
    expect(reproEligibility(makeEntity(), cfg)).toBeNull();
  });

  it('returns "hunger" when hunger is too high', () => {
    expect(reproEligibility(makeEntity({ hunger: 50 }), cfg)).toBe('hunger');
  });

  it('returns "hp" when hp is too low', () => {
    expect(reproEligibility(makeEntity({ hp: 10 }), cfg)).toBe('hp');
  });

  it('returns "age" when age is too low', () => {
    expect(reproEligibility(makeEntity({ age: 3 }), cfg)).toBe('age');
  });

  it('returns "hunger" first when multiple checks fail', () => {
    const e = makeEntity({ hunger: 90, hp: 5, age: 1 });
    expect(reproEligibility(e, cfg)).toBe('hunger');
  });

  it('returns "hp" when hunger passes but hp fails', () => {
    const e = makeEntity({ hunger: 10, hp: 5, age: 100 });
    expect(reproEligibility(e, cfg)).toBe('hp');
  });

  it('returns "age" when hunger and hp pass but age fails', () => {
    const e = makeEntity({ hunger: 10, hp: 30, age: 3 });
    expect(reproEligibility(e, cfg)).toBe('age');
  });

  it('a creature cannot reproduce twice in the same sim year', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    try {
      const world = makeWorld();
      const faction = makeFaction();
      const parent = makeEntity({ age: 20, hunger: 0, childrenCount: 0 });
      const entities = [parent];
      const firstBirths = stepSim(world, entities, [faction], simCfg, 0.1);
      expect(firstBirths).toHaveLength(1);
      expect(parent.childrenCount).toBe(1);
      entities.push(...firstBirths);

      const secondBirths = stepSim(world, entities, [faction], simCfg, 0.1);
      expect(secondBirths).toHaveLength(0);
      expect(parent.childrenCount).toBe(1);
    } finally {
      vi.restoreAllMocks();
    }
  });

  it('a creature stops reproducing after 3 children', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    try {
      const world = makeWorld();
      const faction = makeFaction();
      const parent = makeEntity({ age: 20, hunger: 0, childrenCount: MAX_CHILDREN_PER_CREATURE });
      const newborns = stepSim(world, [parent], [faction], simCfg, 0.1);
      expect(newborns).toHaveLength(0);
      expect(parent.childrenCount).toBe(MAX_CHILDREN_PER_CREATURE);
      expect(REPRO_COOLDOWN_YEARS).toBe(1);
    } finally {
      vi.restoreAllMocks();
    }
  });
});
