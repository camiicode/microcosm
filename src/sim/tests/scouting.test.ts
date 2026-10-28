import { describe, it, expect } from 'vitest';
import { stepAIScouting } from '../settlement';
import type { WorldState, Faction, Settlement, Scout } from '../../core/state';

function makeWorld(): WorldState {
  const W = 50, H = 50;
  const tiles: Array<{ t: 'GRASS'; food: number; degradation: number; fertile: boolean }> = [];
  for (let i = 0; i < W * H; i++) tiles.push({ t: 'GRASS', food: 5, degradation: 0, fertile: true });
  return { W, H, tiles, age: 0, ageYears: 0, seed: 0 };
}

function makeFaction(id: number): Faction {
  return {
    id,
    name: 'F' + id,
    color: 'hsl(0,0%,50%)',
    colorDark: 'hsl(0,0%,30%)',
    food: 500,
    tech: 0,
    pop: 0,
    relations: {},
    extinct: false,
    homeX: 0,
    homeY: 0,
  };
}

function makeCapital(factionId: number): Settlement {
  return {
    id: 1,
    x: 25,
    y: 25,
    faction: factionId,
    pop: 10,
    createdAt: 0,
    kind: 'capital',
    storedFood: 0,
  };
}

describe('stepAIScouting', () => {
  it('returns 0 when scoutTier is 0', () => {
    const world = makeWorld();
    const factions = [makeFaction(1)];
    const settlements = [makeCapital(1)];
    const activeScouts: Scout[] = [];
    const result = stepAIScouting(
      world,
      [],
      factions,
      settlements,
      activeScouts,
      { scoutTier: 0 },
      100,
    );
    expect(result).toBe(0);
    expect(activeScouts).toHaveLength(0);
  });

  it('returns 1 when scoutTier is 1 and faction has enough food', () => {
    const world = makeWorld();
    const factions = [makeFaction(1)];
    factions[0]!.food = 200;
    const settlements = [makeCapital(1)];
    const activeScouts: Scout[] = [];
    const result = stepAIScouting(
      world,
      [],
      factions,
      settlements,
      activeScouts,
      { scoutTier: 1 },
      100,
    );
    expect(result).toBe(1);
    expect(activeScouts).toHaveLength(1);
    expect(activeScouts[0]!.faction).toBe(1);
    expect(activeScouts[0]!.state).toBe('EXPLORING');
  });

  it('returns 0 when scoutTier is 1 but an active scout already exists', () => {
    const world = makeWorld();
    const factions = [makeFaction(1)];
    factions[0]!.food = 200;
    const settlements = [makeCapital(1)];
    const activeScouts: Scout[] = [
      {
        faction: 1,
        x: 25,
        y: 25,
        tx: null,
        ty: null,
        cx: 25,
        cy: 25,
        lifetime: 1,
        state: 'EXPLORING',
      },
    ];
    const result = stepAIScouting(
      world,
      [],
      factions,
      settlements,
      activeScouts,
      { scoutTier: 1 },
      100,
    );
    expect(result).toBe(0);
    expect(activeScouts).toHaveLength(1);
  });
});
