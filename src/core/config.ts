import type { TerrainType } from './state';

export const CFG = {
  W: 100,
  H: 100,
  TILE: 6,
  MAX_ENTITIES: 700,
  AI_TICK: 0.4,
  FOOD_REGEN: 0.015,
  RESEARCH_PER_CREATURE: 0.02,
  SETTLEMENT_MIN_POP: 4,
  SETTLEMENT_RADIUS: 5,
} as const;

export const TERRAIN_COLOR = [
  '#1e3a5f', // WATER
  '#c9b56a', // SAND
  '#4f8a3a', // GRASS
  '#2d5a2d', // FOREST
  '#6a6a6a', // MOUNTAIN
  '#e8e8e8', // SNOW
] as const;

export const TERRAIN_NAME = [
  'Agua',
  'Arena',
  'Hierba',
  'Bosque',
  'Montaña',
  'Nieve',
] as const;

export const TERRAIN_FOOD = [0, 0.005, 0.03, 0.02, 0, 0] as const;
export const TERRAIN_SPEED = [0, 1, 1, 0.7, 0.4, 0.5] as const;

export const TERRAIN_TYPES: TerrainType[] = [
  'WATER',
  'SAND',
  'GRASS',
  'FOREST',
  'MOUNTAIN',
  'SNOW',
];

export const WALKABLE = (t: TerrainType): boolean => t !== 'WATER';

export const SPEEDS = [0, 1, 3, 10] as const;

export function indexWorld(x: number, y: number, W: number): number {
  return y * W + x;
}
