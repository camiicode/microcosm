import { describe, it, expect } from 'vitest';
import { stepSettlements } from '../settlement';
import type { WorldState, Entity, Faction, Settlement } from '../../core/state';

const cfg = {
  minPop: 4,
  radius: 5,
  minSpacing: 20,
  outpostMinPop: 6,
  maxSettlements: 24,
};

function makeWorld(): WorldState {
  const W = 100, H = 100;
  const tiles: WorldState['tiles'] = [];
  for (let i = 0; i < W * H; i++) {
    tiles.push({ t: 'GRASS', food: 10, degradation: 0, fertile: true });
  }
  return { W, H, tiles, age: 0, ageYears: 0, seed: 0 };
}

function makeFaction(id: number): Faction {
  return {
    id, name: 'F' + id, color: '', colorDark: '',
    food: 100, tech: 0, pop: 0, relations: {},
    extinct: false, homeX: 0, homeY: 0,
  };
}

function makeEntity(id: number, x: number, y: number, faction: number): Entity {
  return {
    id, x, y, tx: null, ty: null, homeX: 10, homeY: 10,
    faction, hp: 30, maxHp: 30, hunger: 20, age: 10, maxAgeYears: 1000,
    state: 'WANDER', aiCd: 0, target: null, speed: 1.5,
    carriedFood: 0,
    lastBirthYear: 0,
    nextBirthYear: 0,
    childrenCount: 0,
  };
}

describe('settlement persistence', () => {
  it('keeps a settlement when local pop drops to 0 but the faction lives', () => {
    const world = makeWorld();
    const factions = [makeFaction(1)];
    const settlements: Settlement[] = [
      { id: 1, x: 10, y: 10, faction: 1, pop: 4, createdAt: 0, kind: 'capital', storedFood: 0 },
    ];
    // One entity alive, but far from the settlement so local pop = 0.
    const entities: Entity[] = [makeEntity(1, 90, 90, 1)];
    stepSettlements(world, entities, factions, settlements, cfg);
    expect(settlements).toHaveLength(1);
    expect(settlements[0]?.id).toBe(1);
  });

  it('removes a settlement when the faction has no living members', () => {
    const world = makeWorld();
    const factions = [makeFaction(1)];
    const settlements: Settlement[] = [
      { id: 1, x: 10, y: 10, faction: 1, pop: 4, createdAt: 0, kind: 'capital', storedFood: 0 },
    ];
    const entities: Entity[] = [];
    stepSettlements(world, entities, factions, settlements, cfg);
    expect(settlements).toHaveLength(0);
  });
});
