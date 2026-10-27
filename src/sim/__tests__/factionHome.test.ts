import { describe, it, expect } from 'vitest';
import { spawnEntity } from '../entity';
import type { WorldState, Faction } from '../../core/state';

function makeWorld(): WorldState {
  const W = 50, H = 50;
  const tiles = [];
  for (let i = 0; i < W * H; i++) {
    tiles.push({ t: 'GRASS' as const, food: 10, degradation: 0, fertile: true });
  }
  return { W, H, tiles, age: 0, ageYears: 0, seed: 0 };
}

describe('faction home inheritance', () => {
  it('spawnEntity uses faction.homeX/Y as the entity home', () => {
    const world = makeWorld();
    const faction: Faction = {
      id: 1, name: 'F1', color: '', colorDark: '',
      food: 100, tech: 0, pop: 0, relations: {}, extinct: false,
      homeX: 25.5, homeY: 25.5,
    };
    const result = spawnEntity(world, 10, 10, 1, [], 1, [faction]);
    expect(result).toHaveLength(1);
    expect(result[0]?.homeX).toBe(25.5);
    expect(result[0]?.homeY).toBe(25.5);
  });
});
