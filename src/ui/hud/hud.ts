// P066 — sci-fi petri dish HUD binder.
//
// Owns the DOM writes for the top-center resource pill, the island
// overview card, the biome legend and the donut. The static markup
// lives in index.html; this module only fills and re-styles values.
// All figures come from the live simulation state.

import type { GameState } from '../../core/state';
import { getTerrainCache } from '../../render/canvas';
import { updateMinimap } from './minimap';
import {
  buildDonutArcs,
  computeBiomeDistribution,
  computeCounters,
  formatPopulation,
  type BiomeSlice,
  type IslandCounters,
} from './view-model';

const SVG_NS = 'http://www.w3.org/2000/svg';
const DONUT_RADIUS = 48;

/** Last values written, so the DOM is only touched on change. */
let lastDna = '';
let lastPop = '';
let lastOverview = '';

function setText(id: string, value: string, previous: string): string {
  if (value === previous) return previous;
  const el = document.getElementById(id);
  if (el) el.textContent = value;
  return value;
}

function createBiomeRow(slice: BiomeSlice, compact: boolean): HTMLLIElement {
  const row = document.createElement('li');
  row.className = compact ? 'hud-biome hud-biome--compact' : 'hud-biome';

  const dot = document.createElement('span');
  dot.className = 'hud-biome-dot';
  dot.style.backgroundColor = slice.color;

  const label = document.createElement('span');
  label.className = 'hud-biome-label';
  label.textContent = slice.label;

  const value = document.createElement('span');
  value.className = 'hud-biome-value';
  value.textContent = `${slice.percent.toFixed(1)}%`;

  row.append(dot, label, value);
  return row;
}

function renderBiomeLists(slices: readonly BiomeSlice[]): void {
  const full = document.getElementById('hud-biomes');
  if (full) {
    full.replaceChildren(...slices.map((s) => createBiomeRow(s, false)));
  }
  const compact = document.getElementById('hud-biomes-2');
  if (compact) {
    compact.replaceChildren(...slices.map((s) => createBiomeRow(s, true)));
  }
}

function renderCounters(counters: IslandCounters): void {
  const list = document.getElementById('hud-counters');
  if (!list) return;
  const rows: Array<[string, string, number]> = [
    ['⌂', 'Habitats', counters.habitats],
    ['◈', 'Settlements', counters.settlements],
    ['⌖', 'Explorers', counters.explorers],
  ];
  list.replaceChildren(
    ...rows.map(([icon, label, value]) => {
      const item = document.createElement('li');
      item.className = 'hud-counter';

      const glyph = document.createElement('span');
      glyph.className = 'hud-counter-icon';
      glyph.setAttribute('aria-hidden', 'true');
      glyph.textContent = icon;

      const amount = document.createElement('span');
      amount.className = 'hud-counter-value';
      amount.textContent = String(value);

      const name = document.createElement('span');
      name.className = 'hud-counter-label';
      name.textContent = label;

      item.append(glyph, amount, name);
      return item;
    }),
  );
}

function renderDonut(slices: readonly BiomeSlice[]): void {
  const donut = document.getElementById('hud-donut');
  if (!(donut instanceof SVGElement)) return;
  const arcs = buildDonutArcs(slices, DONUT_RADIUS);
  donut.replaceChildren(
    ...arcs.map((arc) => {
      const circle = document.createElementNS(SVG_NS, 'circle');
      circle.setAttribute('cx', '60');
      circle.setAttribute('cy', '60');
      circle.setAttribute('r', String(DONUT_RADIUS));
      circle.setAttribute('fill', 'none');
      circle.setAttribute('stroke', arc.color);
      circle.setAttribute('stroke-width', '16');
      circle.setAttribute('stroke-dasharray', arc.dasharray);
      circle.setAttribute('stroke-dashoffset', arc.dashoffset.toFixed(2));
      circle.setAttribute('transform', 'rotate(-90 60 60)');
      return circle;
    }),
  );
}

/** Bind once at boot. The markup is static, so there is nothing to
 *  build yet; updateHud fills it on the first frame. */
export function initHud(): void {
  lastDna = '';
  lastPop = '';
  lastOverview = '';
}

/**
 * Push the current simulation values into the HUD. Cheap when nothing
 * changed: DNA/population are compared as strings and the overview
 * block is keyed by a signature of its figures.
 */
export function updateHud(state: GameState, explorers = 0): void {
  lastDna = setText('hud-dna', String(Math.floor(state.player.research)), lastDna);
  lastPop = setText('hud-pop', formatPopulation(state.entities.length), lastPop);

  const slices = computeBiomeDistribution(state);
  const counters = computeCounters(state, explorers);
  const signature = [
    ...slices.map((s) => `${s.count}:${s.percent}`),
    counters.habitats,
    counters.settlements,
    counters.explorers,
  ].join('|');

  if (signature !== lastOverview) {
    lastOverview = signature;
    renderBiomeLists(slices);
    renderCounters(counters);
    renderDonut(slices);
  }

  const map = document.getElementById('hud-minimap');
  if (map instanceof HTMLCanvasElement) {
    updateMinimap(map, getTerrainCache(), state.world, performance.now());
  }
}
