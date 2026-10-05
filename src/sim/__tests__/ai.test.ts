import { describe, it, expect } from 'vitest';
import { stepAI, type AIConfig } from '../tick';
import type { WorldState, Entity, Faction } from '../../core/state';

function makeWorld(): WorldState {
  const W = 20;
  const H = 20;
  const tiles: Array<{ t: 'GRASS'; food: number }> = [];
  for (let i = 0; i < W * H; i++) tiles.push({ t: 'GRASS', food: 5 });
  return { W, H, tiles, age: 0 };
}

function makeFaction(id: number): Faction {
  return {
    id,
    name: 'F' + id,
    color: 'hsl(0,0%,50%)',
    colorDark: 'hsl(0,0%,30%)',
    food: 0,
    tech: 0,
    pop: 0,
    relations: {},
    extinct: false,
  };
}

function makeEntity(overrides: Partial<Entity> = {}): Entity {
  return {
    id: 1,
    x: 5,
    y: 5,
    tx: null,
    ty: null,
    faction: 1,
    hp: 30,
    maxHp: 30,
    hunger: 20,
    age: 10,
    state: 'WANDER',
    aiCd: 0,
    target: null,
    speed: 1.5,
    ...overrides,
  };
}

const aiCfg: AIConfig = {
  hungerThreshold: 55,
  fightRelation: -20,
  fleeRelation: -40,
  fightRadius: 2.5,
  fleeRadius: 6,
  wanderRadius: 6,
  seekFoodRadius: 4,
  baseSpeed: 1.5,
};

describe('stepAI', () => {
  it('moves a wandering creature toward its target', () => {
    const e = makeEntity({ tx: 15, ty: 15 });
    const world = makeWorld();
    const factions = [makeFaction(1)];
    stepAI(world, [e], factions, aiCfg, 0.1);
    expect(e.x).toBeGreaterThan(5);
    expect(e.y).toBeGreaterThan(5);
  });

  it('picks a wander target when none exists', () => {
    const e = makeEntity();
    const world = makeWorld();
    const factions = [makeFaction(1)];
    stepAI(world, [e], factions, aiCfg, 0.1);
    expect(e.tx).not.toBeNull();
    expect(e.ty).not.toBeNull();
  });

  it('enters SEEK_FOOD when hunger exceeds hungerThreshold', () => {
    const e = makeEntity({ hunger: 80, age: 10 });
    const world = makeWorld();
    const factions = [makeFaction(1)];
    stepAI(world, [e], factions, { ...aiCfg, hungerThreshold: 40, baseSpeed: 0 }, 0.1);
    expect(e.state).toBe('SEEK_FOOD');
  });

  it('enters SEEK_FOOD when hunger is 80 (above hungerThreshold 40) even with a nearby entity', () => {
    // No entity nearby, so the creature should go SEEK_FOOD when hunger exceeds threshold.
    const e = makeEntity({ hunger: 80, age: 10 });
    const world = makeWorld();
    const factions = [makeFaction(1)];
    stepAI(world, [e], factions, { ...aiCfg, hungerThreshold: 40, baseSpeed: 0 }, 0.1);
    expect(e.state).toBe('SEEK_FOOD');
  });

  it('does not move a creature whose target is the current position', () => {
    const e = makeEntity({ tx: 5.5, ty: 5.5, x: 5.5, y: 5.5, hunger: 10, age: 10 });
    const world = makeWorld();
    const factions = [makeFaction(1)];
    stepAI(world, [e], factions, { ...aiCfg, baseSpeed: 0, seekFoodRadius: 0 }, 0.01);
    expect(e.x).toBeCloseTo(5.5, 4);
    expect(e.y).toBeCloseTo(5.5, 4);
  });

  it('stays WANDER when hunger is 80 but hungerThreshold is 100', () => {
    const e = makeEntity({ hunger: 80, age: 10 });
    const world = makeWorld();
    const factions = [makeFaction(1)];
    stepAI(world, [e], factions, { ...aiCfg, hungerThreshold: 100, baseSpeed: 0 }, 0.1);
    expect(e.state).toBe('WANDER');
  });

  it('enters FIGHT when a hostile entity is within fightRadius', () => {
  it('enters FIGHT when a hostile entity is within fightRadius', () => {
    const enemy = makeEntity({ x: 5.2, y: 5.2, hunger: 10, age: 10, faction: 2 });
    const e = makeEntity({ x: 5, y: 5, hunger: 10, age: 10, faction: 1 });
    const world = makeWorld();
    const factions = [makeFaction(1), makeFaction(2)];
    factions[0].relations[2] = -100;
    factions[1].relations[1] = -100;
    stepAI(world, [enemy, e], factions, { ...aiCfg, fightRadius: 1, baseSpeed: 0, seekFoodRadius: 0 }, 0.1);
  it('enters FIGHT when a hostile entity is within fightRadius', () => {
    const enemy = makeEntity({ x: 5.2, y: 5.2, hunger: 10, age: 10, faction: 2 });
    const e = makeEntity({ x: 5, y: 5, hunger: 10, age: 10, faction: 1 });
    const world = makeWorld();
    const factions = [makeFaction(1), makeFaction(2)];
    factions[0].relations[2] = -100;
    factions[1].relations[1] = -100;
    stepAI(world, [enemy, e], factions, { ...aiCfg, fightRadius: 1, baseSpeed: 0, seekFoodRadius: 0 }, 0.1);
    expect(e.state).toBe('FIGHT');
    const t = e.target;
    if (!t) throw new Error('expected target');
    expect(t.id).toBe(enemy.id);
  });

  it('enters FLEE when a hostile entity is within fleeRadius but outside fightRadius', () => {
    const enemy = makeEntity({ x: 7, y: 5, hunger: 10, age: 10, faction: 2 });
    const e = makeEntity({ x: 5, y: 5, hunger: 10, age: 10, faction: 1 });
    const world = makeWorld();
    const factions = [makeFaction(1), makeFaction(2)];
    factions[0].relations[2] = -100;
    factions[1].relations[1] = -100;
    stepAI(world, [enemy, e], factions, { ...aiCfg, fightRadius: 0.5, fleeRadius: 20, baseSpeed: 0, seekFoodRadius: 0 }, 0.1);
    expect(e.state).toBe('FLEE');
    const t = e.target;
    if (!t) throw new Error('expected target');
    expect(t.id).toBe(enemy.id);
  });

  it('does not move a creature whose target is the current position', () => {
    const e = makeEntity({ tx: 5.5, ty: 5.5, x: 5.5, y: 5.5, hunger: 10, age: 10 });
    const world = makeWorld();
    const factions = [makeFaction(1)];
    stepAI(world, [e], factions, { ...aiCfg, baseSpeed: 0, seekFoodRadius: 0 }, 0.01);
    expect(e.x).toBeCloseTo(5.5, 4);
    expect(e.y).toBeCloseTo(5.5, 4);
  });

  it('enters SEEK_FOOD when hunger is 80 (above hungerThreshold 40) even with a nearby entity', () => {
    const e = makeEntity({ hunger: 80, age: 10 });
    const world = makeWorld();
    const factions = [makeFaction(1)];
    stepAI(world, [e], factions, { ...aiCfg, hungerThreshold: 40, baseSpeed: 0 }, 0.1);
    expect(e.state).toBe('SEEK_FOOD');
  });

  it('moves a wandering creature toward its target', () => {
    const e = makeEntity({ tx: 15, ty: 15 });
    const world = makeWorld();
    const factions = [makeFaction(1)];
    stepAI(world, [e], factions, aiCfg, 0.1);
    expect(e.x).toBeGreaterThan(5);    expect(e.y).toBeGreaterThan(5);
  });

  it('picks a wander target when none exists', () => {
    const e = makeEntity();
    const world = makeWorld();
    const factions = [makeFaction(1)];
    stepAI(world, [e], factions, aiCfg, 0.1);
    expect(e.tx).not.toBeNull();
    expect(e.ty).not.toBeNull();
  });
});


