import { describe, it, expect } from 'vitest';
import { TERRAIN_INDEX } from '../canvas';
import { TERRAIN_TYPES, TERRAIN_COLOR } from '../../world/terrain';

describe('TERRAIN_INDEX', () => {
  it('maps every known TerrainType to its correct index', () => {
    // The contract: index(t) === TERRAIN_TYPES.indexOf(t)
    for (const t of TERRAIN_TYPES) {
      expect(TERRAIN_INDEX(t)).toBe(TERRAIN_TYPES.indexOf(t));
    }
  });

  it('maps ICE to index 6 (cold glass blue, not snow white)', () => {
    expect(TERRAIN_INDEX('ICE')).toBe(6);
    expect(TERRAIN_COLOR[TERRAIN_INDEX('ICE')]).toBe('#cfe8f2');
  });

  it('regression: existing types keep their indices', () => {
    expect(TERRAIN_INDEX('WATER')).toBe(0);
    expect(TERRAIN_INDEX('SAND')).toBe(1);
    expect(TERRAIN_INDEX('GRASS')).toBe(2);
    expect(TERRAIN_INDEX('FOREST')).toBe(3);
    expect(TERRAIN_INDEX('MOUNTAIN')).toBe(4);
    expect(TERRAIN_INDEX('SNOW')).toBe(5);
  });

  it('unknown types fall back to 5 (SNOW, documented legacy behavior)', () => {
    expect(TERRAIN_INDEX('LAVA')).toBe(5);
  });
});
