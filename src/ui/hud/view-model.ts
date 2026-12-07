// P066 — pure view model for the sci-fi petri dish HUD.
//
// Everything here is a pure function over GameState (or plain arrays)
// so the HUD can be unit-tested without a DOM. The HUD itself only
// writes these values into the existing markup.

import type { BiomeKey } from './types';
import type { GameState, TerrainType } from '../../core/state';

export const BIOME_ORDER: readonly BiomeKey[] = [
  'forest',
  'grassland',
  'mountains',
  'water',
];

export const BIOME_LABEL: Record<BiomeKey, string> = {
  forest: 'Forest',
  grassland: 'Grassland',
  mountains: 'Mountains',
  water: 'Water',
};

/** Palette from docs/design/UI_SPEC.md (Biome Colors). */
export const BIOME_COLOR: Record<BiomeKey, string> = {
  forest: '#22c55e',
  grassland: '#eab308',
  mountains: '#94a3b8',
  water: '#0ea5e9',
};

/**
 * Collapse the seven world terrain types into the four biome buckets
 * the HUD displays, so the distribution always adds up to 100%.
 *  - Forest   -> FOREST
 *  - Grassland-> GRASS + SAND (arable lowlands)
 *  - Mountains-> MOUNTAIN + SNOW
 *  - Water    -> WATER + ICE (the frozen rim is still water)
 */
export function terrainBiome(type: TerrainType): BiomeKey {
  switch (type) {
    case 'FOREST':
      return 'forest';
    case 'GRASS':
    case 'SAND':
      return 'grassland';
    case 'MOUNTAIN':
    case 'SNOW':
      return 'mountains';
    case 'WATER':
    case 'ICE':
      return 'water';
  }
}

export interface BiomeSlice {
  key: BiomeKey;
  label: string;
  color: string;
  count: number;
  /** Percentage with one decimal. The four values sum to exactly 100.0. */
  percent: number;
}

/**
 * Round percentages to one decimal while forcing the total to 100.0.
 * Largest-remainder method: floor every value in tenths, then hand the
 * leftover tenths to the largest fractional parts. Pure and total:
 * a zero total yields all zeros instead of NaN.
 */
export function normalizePercents(
  counts: readonly number[],
  decimals = 1,
): number[] {
  const total = counts.reduce((sum, c) => sum + c, 0);
  if (total <= 0) return counts.map(() => 0);
  const factor = 10 ** decimals;
  const target = 100 * factor;
  const scaled = counts.map((c) => (c / total) * target);
  const base = scaled.map((v) => Math.floor(v));
  let remaining = target - base.reduce((sum, v) => sum + v, 0);
  const order = scaled
    .map((v, i) => ({ i, frac: v - Math.floor(v) }))
    .sort((a, b) => b.frac - a.frac || a.i - b.i);
  for (let k = 0; remaining > 0 && order.length > 0; k++, remaining--) {
    const index = order[k % order.length]!.i;
    base[index] = (base[index] ?? 0) + 1;
  }
  return base.map((v) => v / factor);
}

/** Biome breakdown of the whole island, in HUD order. */
export function computeBiomeDistribution(state: GameState): BiomeSlice[] {
  const counts: Record<BiomeKey, number> = {
    forest: 0,
    grassland: 0,
    mountains: 0,
    water: 0,
  };
  for (const tile of state.world.tiles) {
    if (!tile) continue;
    counts[terrainBiome(tile.t)] += 1;
  }
  const percents = normalizePercents(BIOME_ORDER.map((key) => counts[key]));
  return BIOME_ORDER.map((key, i) => ({
    key,
    label: BIOME_LABEL[key],
    color: BIOME_COLOR[key],
    count: counts[key],
    percent: percents[i] ?? 0,
  }));
}

/**
 * Compact population label for the top bar: 999 -> "999",
 * 1400 -> "1.4K", 1000000 -> "1M".
 */
export function formatPopulation(population: number): string {
  const value = Math.max(0, Math.floor(population));
  const strip = (s: string): string => s.replace(/\.0$/, '');
  if (value >= 999_950_000) {
    return `${strip((value / 1_000_000_000).toFixed(1))}B`;
  }
  if (value >= 999_950) {
    return `${strip((value / 1_000_000).toFixed(1))}M`;
  }
  if (value >= 1_000) {
    return `${strip((value / 1_000).toFixed(1))}K`;
  }
  return String(value);
}

export interface IslandCounters {
  habitats: number;
  settlements: number;
  explorers: number;
}

/**
 * Entity counters for the island card.
 *  - Habitats: player-built houses (kind === 'house')
 *  - Settlements: capitals, outposts and mills
 *  - Explorers: scouts currently out on the plate
 */
export function computeCounters(
  state: GameState,
  explorers = 0,
): IslandCounters {
  let habitats = 0;
  let settlements = 0;
  for (const s of state.settlements) {
    if (s.kind === 'house') habitats += 1;
    else settlements += 1;
  }
  return { habitats, settlements, explorers: Math.max(0, explorers) };
}

export interface DonutArc {
  key: BiomeKey;
  color: string;
  /** stroke-dasharray for a circle of the given circumference. */
  dasharray: string;
  dashoffset: number;
}

/**
 * Split a ring of `radius` into one stroked-arc description per biome.
 * The SVG draws each as a <circle> with the same radius; dasharray and
 * dashoffset carve its share out of the ring. A small gap keeps the
 * slices visually separated. Pure so the geometry is testable.
 */
export function buildDonutArcs(
  slices: readonly BiomeSlice[],
  radius: number,
  gapPx = 2,
): DonutArc[] {
  const circumference = 2 * Math.PI * radius;
  let cursor = 0;
  const arcs: DonutArc[] = [];
  for (const slice of slices) {
    if (slice.percent <= 0) continue;
    const span = (slice.percent / 100) * circumference;
    const visible = Math.max(0, span - gapPx);
    arcs.push({
      key: slice.key,
      color: slice.color,
      dasharray: `${visible.toFixed(2)} ${(circumference - visible).toFixed(2)}`,
      dashoffset: -cursor,
    });
    cursor += span;
  }
  return arcs;
}
