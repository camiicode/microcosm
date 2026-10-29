import { describe, it, expect } from 'vitest';
import {
  TERRAIN_TYPES,
  TERRAIN_COLOR,
  TERRAIN_SPEED,
  TERRAIN_FOOD,
  WALKABLE,
  isWalkable,
  isWalkableActive,
  tileSpeed,
  tileFood,
} from '../terrain';

describe('ICE terrain type', () => {
  it('is part of TERRAIN_TYPES', () => {
    expect((TERRAIN_TYPES as readonly string[]).includes('ICE')).toBe(true);
    expect(TERRAIN_TYPES.indexOf('ICE')).toBe(6);
    expect(TERRAIN_TYPES.length).toBe(7);
  });

  it('has the cold glass color', () => {
    expect(TERRAIN_COLOR[TERRAIN_TYPES.indexOf('ICE')]).toBe('#cfe8f2');
  });

  it('has speed 0 in the speed table', () => {
    expect(TERRAIN_SPEED[TERRAIN_TYPES.indexOf('ICE')]).toBe(0);
  });

  it('has food 0 in the food table', () => {
    expect(TERRAIN_FOOD[TERRAIN_TYPES.indexOf('ICE')]).toBe(0);
  });

  it('is absent from WALKABLE', () => {
    expect((WALKABLE as readonly string[]).includes('ICE')).toBe(false);
  });

  it('is rejected by the active predicate', () => {
    expect(isWalkableActive('ICE')).toBe(false);
  });

  it('is rejected by the legacy predicate too (both agree)', () => {
    expect(isWalkable('ICE')).toBe(false);
    expect(isWalkable('ICE')).toBe(isWalkableActive('ICE'));
  });

  it('resolves to speed 0 through tileSpeed', () => {
    expect(tileSpeed('ICE')).toBe(0);
  });

  it('resolves to food 0 through tileFood', () => {
    expect(tileFood('ICE')).toBe(0);
  });

  it('keeps every aligned array the same length as TERRAIN_TYPES', () => {
    expect(TERRAIN_COLOR.length).toBe(TERRAIN_TYPES.length);
    expect(TERRAIN_SPEED.length).toBe(TERRAIN_TYPES.length);
    expect(TERRAIN_FOOD.length).toBe(TERRAIN_TYPES.length);
  });

  it('did not shift the index alignment of existing types', () => {
    // Order of the pre-existing types is unchanged (ICE is last).
    expect(TERRAIN_TYPES.indexOf('GRASS')).toBe(2);
    expect(TERRAIN_TYPES.indexOf('SNOW')).toBe(5);
    // Predicates.
    expect(isWalkableActive('GRASS')).toBe(true);
    expect(isWalkableActive('WATER')).toBe(false);
    // Table lookups: if any array had shifted, these would move.
    expect(tileSpeed('GRASS')).toBe(1.0);
    expect(tileFood('GRASS')).toBe(12);
    expect(tileFood('FOREST')).toBe(18);
    expect(tileSpeed('MOUNTAIN')).toBe(0.5);
    expect(TERRAIN_COLOR[2]).toBe('#4f8a3a');
  });
});
