import { describe, expect, it } from 'vitest';
import type { GameState, TerrainType } from '../../../core/state';
import {
  BIOME_ORDER,
  buildDonutArcs,
  computeBiomeDistribution,
  computeCounters,
  formatPopulation,
  normalizePercents,
  terrainBiome,
} from '../view-model';

function makeState(
  terrain: TerrainType[],
  settlements: Array<{ kind: 'capital' | 'outpost' | 'mill' | 'house' }> = [],
): GameState {
  const tiles = terrain.map((t) => ({
    t,
    food: 0,
    degradation: 0,
    fertile: false,
  }));
  return {
    world: {
      W: terrain.length,
      H: 1,
      tiles,
      age: 0,
      ageYears: 0,
      seed: 1,
    },
    entities: [],
    factions: [],
    settlements: settlements.map((s, i) => ({
      id: i + 1,
      x: 0,
      y: 0,
      faction: 1,
      pop: 0,
      createdAt: 0,
      kind: s.kind,
      storedFood: 0,
    })),
    player: {
      research: 0,
      skills: {
        house: false,
        mill: false,
        scout: false,
        mitosis: 0,
        houseTier: 0,
        scoutTier: 0,
      },
      unlockedTools: new Set(),
    },
    speedIndex: 1,
    nextEntityId: 1,
    nextFactionId: 1,
    activeTool: 'inspect',
  };
}

describe('terrainBiome', () => {
  it('maps every terrain type into one of the four HUD buckets', () => {
    expect(terrainBiome('FOREST')).toBe('forest');
    expect(terrainBiome('GRASS')).toBe('grassland');
    expect(terrainBiome('SAND')).toBe('grassland');
    expect(terrainBiome('MOUNTAIN')).toBe('mountains');
    expect(terrainBiome('SNOW')).toBe('mountains');
    expect(terrainBiome('WATER')).toBe('water');
    expect(terrainBiome('ICE')).toBe('water');
  });
});

describe('normalizePercents', () => {
  it('rounds to one decimal and always sums to 100.0', () => {
    const percent = normalizePercents([1, 1, 1]);
    expect(percent.reduce((a, b) => a + b, 0)).toBeCloseTo(100, 6);
    expect(percent).toEqual([33.4, 33.3, 33.3]);
  });

  it('returns zeros instead of NaN for an empty world', () => {
    expect(normalizePercents([0, 0, 0, 0])).toEqual([0, 0, 0, 0]);
  });
});

describe('computeBiomeDistribution', () => {
  it('covers all seven terrain types and sums to 100', () => {
    const state = makeState([
      'WATER', 'ICE', 'GRASS', 'SAND', 'FOREST', 'MOUNTAIN', 'SNOW',
    ]);
    const slices = computeBiomeDistribution(state);
    expect(slices.map((s) => s.key)).toEqual([...BIOME_ORDER]);
    expect(slices.map((s) => s.count)).toEqual([1, 2, 2, 2]);
    expect(slices.reduce((sum, s) => sum + s.percent, 0)).toBeCloseTo(100, 6);
  });
});

describe('formatPopulation', () => {
  it('formats raw, thousands and millions', () => {
    expect(formatPopulation(0)).toBe('0');
    expect(formatPopulation(999)).toBe('999');
    expect(formatPopulation(1400)).toBe('1.4K');
    expect(formatPopulation(2000)).toBe('2K');
    expect(formatPopulation(1_000_000)).toBe('1M');
  });
});

describe('computeCounters', () => {
  it('separates houses from settlements and passes explorers through', () => {
    const state = makeState(
      ['GRASS'],
      [{ kind: 'capital' }, { kind: 'house' }, { kind: 'house' }, { kind: 'mill' }],
    );
    expect(computeCounters(state, 3)).toEqual({
      habitats: 2,
      settlements: 2,
      explorers: 3,
    });
  });
});

describe('buildDonutArcs', () => {
  it('produces one arc per non-empty biome with shrinking gaps', () => {
    const slices = computeBiomeDistribution(
      makeState(['WATER', 'WATER', 'GRASS', 'FOREST']),
    );
    const arcs = buildDonutArcs(slices, 48, 2);
    expect(arcs).toHaveLength(slices.filter((s) => s.percent > 0).length);
    for (const arc of arcs) {
      const [visible, rest] = arc.dasharray.split(' ').map(Number);
      expect(visible).toBeGreaterThanOrEqual(0);
      // dasharray is rounded to two decimals, so allow half a hundredth.
      expect((visible ?? 0) + (rest ?? 0)).toBeCloseTo(2 * Math.PI * 48, 1);
    }
  });

  it('skips zero-percent slices', () => {
    const arcs = buildDonutArcs(
      [
        {
          key: 'forest',
          label: 'Forest',
          color: '#000',
          count: 10,
          percent: 100,
        },
        {
          key: 'water',
          label: 'Water',
          color: '#000',
          count: 0,
          percent: 0,
        },
      ],
      48,
    );
    expect(arcs).toHaveLength(1);
  });
});
