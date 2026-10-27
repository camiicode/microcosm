import { describe, it, expect } from 'vitest';
import { spawnEntity } from '../entity';
import type { WorldState, Faction } from '../../core/state';

function makeWorld(): WorldState {
  const W = 10;
  const H = 10;
  const tiles = [];
  for (let i = 0; i < W * H; i++) {
    tiles.push({ t: 'GRASS' as const, food: 10, degradation: 0, fertile: true });
  }
  return { W, H, tiles, age: 0, ageYears: 0, seed: 0 };
}

function makeFaction(id: number): Faction {
  return {
    id,
    name: 'Test' + id,
    color: 'hsl(0,0%,50%)',
    colorDark: 'hsl(0,0%,30%)',
    food: 0,
    tech: 0,
    pop: 0,
    relations: {},
    extinct: false,
    homeX: 0,
    homeY: 0,
  };
}

describe('spawnEntity', () => {
  it('returns a new entity when the tile is walkable', () => {
    const world = makeWorld();
    const faction = makeFaction(1);
    const result = spawnEntity(world, 5, 5, 1, [], 1, [faction]);
    expect(result).toHaveLength(1);
    expect(result[0]?.x).toBe(5.5);
    expect(result[0]?.y).toBe(5.5);
    expect(result[0]?.faction).toBe(1);
  });

  it('returns empty array on a WATER tile', () => {
    const world = makeWorld();
    if (world.tiles[0]) world.tiles[0].t = 'WATER' as const;
    const faction = makeFaction(1);
    const result = spawnEntity(world, 0, 0, 1, [], 1, [faction]);
    expect(result).toHaveLength(0);
  });

  it('returns empty array on an out-of-bounds position', () => {
    const world = makeWorld();
    const faction = makeFaction(1);
    const result = spawnEntity(world, -1, -1, 1, [], 1, [faction]);
    expect(result).toHaveLength(0);
  });

  it('returns empty array when the faction does not exist', () => {
    const world = makeWorld();
    const result = spawnEntity(world, 5, 5, 99, [], 1, []);
    expect(result).toHaveLength(0);
  });
});
