import { describe, it, expect } from 'vitest';
import { stepSettlements } from '../settlement';
import {
  SETTLEMENT_MIN_SPACING,
  SETTLEMENT_OUTPOST_MIN_POP,
  MAX_SETTLEMENTS,
  CAPITAL_FOUND_POP,
} from '../../core/config';
import type { WorldState, Entity, Faction, Settlement } from '../../core/state';

const cfg = {
  minPop: 4,
  radius: 5,
  minSpacing: SETTLEMENT_MIN_SPACING,
  outpostMinPop: SETTLEMENT_OUTPOST_MIN_POP,
  maxSettlements: MAX_SETTLEMENTS,
};

function makeWorld(): WorldState {
  const W = 50, H = 50;
  const tiles: Array<{ t: 'GRASS'; food: number; degradation: number; fertile: boolean }> = [];
  for (let i = 0; i < W * H; i++) tiles.push({ t: 'GRASS', food: 5, degradation: 0, fertile: true });
  return { W, H, tiles, age: 0, ageYears: 0, seed: 0 };
}function makeFaction(id: number, homeX = 0, homeY = 0): Faction {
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
    homeX,
    homeY,
  };
}function makeEntity(id: number, x: number, y: number, faction: number): Entity {
    return {
      id, x, y, tx: null, ty: null, faction,
      homeX: x, homeY: y,
      hp: 30, maxHp: 30, hunger: 20, age: 10, maxAgeYears: 1000,
      state: 'WANDER', aiCd: 0, target: null, speed: 1.5,
      carriedFood: 0,
      lastBirthYear: 0,
      nextBirthYear: 0,
      childrenCount: 0,
    };
  }

describe('stepSettlements', () => {
  it('faction founds a capital when population reaches 10', () => {
    const world = makeWorld();
    const entities: Entity[] = [];
    for (let i = 0; i < CAPITAL_FOUND_POP; i++) {
      entities.push(makeEntity(i + 1, 10 + (i % 4) * 0.5, 10 + Math.floor(i / 4) * 0.5, 1));
    }
    const factions = [makeFaction(1)];
    const settlements: Settlement[] = [];
    const founded = stepSettlements(world, entities, factions, settlements, cfg);
    expect(founded).toBe(1);
    expect(settlements).toHaveLength(1);
    expect(settlements[0]?.kind).toBe('capital');
    expect(settlements[0]?.faction).toBe(1);
  });

  it('does not found a capital below CAPITAL_FOUND_POP', () => {
    const world = makeWorld();
    const entities = [
      makeEntity(1, 10, 10, 1),
      makeEntity(2, 10.5, 10, 1),
      makeEntity(3, 10, 10.5, 1),
      makeEntity(4, 10.5, 10.5, 1),
    ];
    const factions = [makeFaction(1)];
    const settlements: Settlement[] = [];
    const founded = stepSettlements(world, entities, factions, settlements, cfg);
    expect(founded).toBe(0);
    expect(settlements).toHaveLength(0);
  });

  it('does not found a settlement for 3 creatures', () => {
    const world = makeWorld();
    const entities = [
      makeEntity(1, 10, 10, 1),
      makeEntity(2, 10.5, 10, 1),
      makeEntity(3, 10, 10.5, 1),
    ];
    const factions = [makeFaction(1)];
    const settlements: Settlement[] = [];
    const founded = stepSettlements(world, entities, factions, settlements, cfg);
    expect(founded).toBe(0);
    expect(settlements).toHaveLength(0);
  });

  // TODO(P057-g): clustering/outpost founding returns with the
  // skill gate; re-enable this case when it lands.
  it.skip('mills auto-found — moved to P057-g skill', () => {
    const world = makeWorld();
    const entities = [
      makeEntity(1, 10, 10, 1),
      makeEntity(2, 10.5, 10, 1),
      makeEntity(3, 10, 10.5, 1),
      makeEntity(4, 10.5, 10.5, 1),
      makeEntity(5, 11, 10, 1),
      makeEntity(6, 11, 11, 1),
      makeEntity(7, 10, 11, 1),
      makeEntity(8, 11.5, 10.5, 1),
    ];
    const factions = [makeFaction(1)];
    const settlements: Settlement[] = [];
    stepSettlements(world, entities, factions, settlements, cfg);
    expect(settlements).toHaveLength(1);
  });

  it('removes a settlement when its pop reaches 0', () => {
    const world = makeWorld();
    const entities: Entity[] = [];
    const factions = [makeFaction(1)];
    const settlements: Settlement[] = [
      { id: 1, x: 10, y: 10, faction: 1, pop: 5, createdAt: 0, kind: 'capital', storedFood: 0 },
    ];
    stepSettlements(world, entities, factions, settlements, cfg);
    expect(settlements).toHaveLength(0);
  });

  it('recomputes pop for an existing settlement', () => {
    const world = makeWorld();
    const entities = [
      makeEntity(1, 10, 10, 1),
      makeEntity(2, 11, 10, 1),
      makeEntity(3, 10, 11, 1),
    ];
    const factions = [makeFaction(1)];
    const settlements: Settlement[] = [
      { id: 1, x: 10, y: 10, faction: 1, pop: 0, createdAt: 0, kind: 'capital', storedFood: 0 },
    ];
    stepSettlements(world, entities, factions, settlements, cfg);
    expect(settlements).toHaveLength(1);
    expect(settlements[0]?.pop).toBe(3);
  });

  it('an existing settlement never changes position', () => {
    const world = makeWorld();
    const factions = [makeFaction(1)];
    // Put the capital at 10,10 and 3 faction-1 entities on top of
    // it so stepSettlements sees a live cluster, recomputes pop,
    // and keeps the capital at its founding tile.
    const capital: Settlement = {
      id: 1, x: 10, y: 10, faction: 1, pop: 5, createdAt: 0, kind: 'capital', storedFood: 0,
    };
    const settlements: Settlement[] = [capital];
    const entities: Entity[] = [
      makeEntity(101, 10, 10, 1),
      makeEntity(102, 10.5, 10, 1),
      makeEntity(103, 10, 10.5, 1),
    ];
    const beforeX = capital.x;
    const beforeY = capital.y;
    stepSettlements(world, entities, factions, settlements, cfg);
    const after = settlements.find((s) => s.id === 1);
    expect(after).toBeDefined();
    expect(after?.x).toBe(beforeX);
    expect(after?.y).toBe(beforeY);
  });
});
