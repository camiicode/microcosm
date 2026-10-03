import type { ToolId } from '../core/state';

/** @internal The runtime id of a tool. */
export type ToolKey = ToolId;

export const TOOLS = [
  { id: 'inspect', name: 'Inspeccionar', icon: '🔍', radius: 0 },
  { id: 't_grass', name: 'Terraformar hierba', icon: '🌿', radius: 3, paint: 'GRASS' },
  { id: 't_water', name: 'Terraformar agua', icon: '💧', radius: 3, paint: 'WATER' },
  { id: 't_mountain', name: 'Terraformar roca', icon: '⛰️', radius: 3, paint: 'MOUNTAIN' },
  { id: 'spawn_life', name: 'Sembrar vida', icon: '🦠', radius: 1 },
  { id: 'fire', name: 'Fuego', icon: '🔥', radius: 2 },
  { id: 'rain', name: 'Lluvia fértil', icon: '🌧️', radius: 4 },
  { id: 'plague', name: 'Patógeno', icon: '☠️', radius: 3 },
] as const;
