import { describe, it, expect } from 'vitest';
import {
  TERRAIN_TYPES,
  WALKABLE,
  isWalkable,
  isWalkableActive,
} from '../terrain';
import type { TerrainType } from '../../core/state';

describe('isWalkableActive', () => {
  it('accepts SAND', () => {
    expect(isWalkableActive('SAND')).toBe(true);
  });

  it('accepts GRASS', () => {
    expect(isWalkableActive('GRASS')).toBe(true);
  });

  it('accepts FOREST', () => {
    expect(isWalkableActive('FOREST')).toBe(true);
  });

  it('accepts MOUNTAIN', () => {
    expect(isWalkableActive('MOUNTAIN')).toBe(true);
  });

  it('rejects WATER', () => {
    expect(isWalkableActive('WATER')).toBe(false);
  });

  it('rejects SNOW', () => {
    expect(isWalkableActive('SNOW')).toBe(false);
  });

  it('rejects unknown terrain types (defensive default)', () => {
    expect(isWalkableActive('ICE' as unknown as TerrainType)).toBe(false);
  });

  it('agrees with WALKABLE for every TerrainType in TERRAIN_TYPES', () => {
    for (const t of TERRAIN_TYPES) {
      expect(isWalkableActive(t)).toBe(
        (WALKABLE as readonly string[]).includes(t),
      );
    }
  });
});

describe('isWalkable (legacy contract)', () => {
  // P063-a1 note: the prompt for this change expected `isWalkable` to
  // return `undefined` (a broken gate whose falsy result forced every
  // caller into its fallback branch). That is not the state of this
  // tree: `isWalkable` was introduced already correct in b6cada4 and
  // returns a real boolean. Asserting `undefined` is therefore
  // impossible, so these tests pin the behavior that actually exists
  // and guard the agreement between the two predicates instead.
  it('returns a real boolean and never undefined', () => {
    for (const t of TERRAIN_TYPES) {
      expect(typeof isWalkable(t)).toBe('boolean');
      expect(isWalkable(t)).not.toBeUndefined();
    }
  });

  it('returns true for GRASS and false for WATER', () => {
    expect(isWalkable('GRASS')).toBe(true);
    expect(isWalkable('WATER')).toBe(false);
  });

  it('agrees with isWalkableActive for every TerrainType in TERRAIN_TYPES', () => {
    for (const t of TERRAIN_TYPES) {
      expect(isWalkable(t)).toBe(isWalkableActive(t));
    }
  });
});
