import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { mulberry32 } from '../../core/rng';

/**
 * Opt-in benchmark for P063-g (viewport culling).
 *
 * Local command:
 *
 *   PERF=1 npx vitest run renderPerf
 *
 * It builds a 1500-creature world, warms the terrain/wheat caches once, then
 * times `renderWorld` at zoom 2.5 twice: once with `setViewportCulling(false)`
 * (the pre-cull path) and once with it on. The median of each block is
 * compared; the assertion is D1's >= 30% reduction.
 *
 * Deliberately NOT part of `npx vitest run`: wall-time assertions depend on the
 * machine, and CI noise must never fail the suite. The quantised model lives in
 * viewportCull.test.ts, which runs everywhere.
 */

// The project has no @types/node: read the environment through globalThis so
// `tsc --noEmit` stays clean without adding a dependency.
const env = (globalThis as { process?: { env?: Record<string, string | undefined> } })
  .process?.env;

const RUNS = Number(env?.PERF_RUNS ?? 20);
const WORLD = 250; // 1500 world px
const TILES = WORLD * WORLD;
const CANVAS_W = 1280;
const CANVAS_H = 900;
const ZOOM = 2.5;
const CREATURES = 1500;
const FACTIONS = 4;

interface FakeCtx {
  clearRect: ReturnType<typeof vi.fn>;
  fillRect: ReturnType<typeof vi.fn>;
  drawImage: ReturnType<typeof vi.fn>;
  [key: string]: unknown;
}

function makeCtx(): FakeCtx {
  const noop = () => {};
  const gradient = { addColorStop: noop };
  return {
    imageSmoothingEnabled: false,
    globalAlpha: 1,
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    clearRect: vi.fn(),
    fillRect: vi.fn(),
    strokeRect: vi.fn(),
    drawImage: vi.fn(),
    beginPath: noop,
    closePath: noop,
    moveTo: noop,
    lineTo: noop,
    arc: noop,
    rect: noop,
    clip: noop,
    fill: noop,
    stroke: noop,
    save: noop,
    restore: noop,
    translate: noop,
    scale: noop,
    setTransform: noop,
    createRadialGradient: () => gradient,
    createLinearGradient: () => gradient,
    measureText: () => ({ width: 0 }),
    fillText: noop,
  } as unknown as FakeCtx;
}

beforeEach(() => {
  vi.resetModules();
  vi.stubGlobal('document', {
    createElement: () => {
      const ctx = makeCtx();
      return { width: 0, height: 0, getContext: () => ctx };
    },
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function median(values: number[]): number {
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 === 0 ? (s[mid - 1]! + s[mid]!) / 2 : s[mid]!;
}

function buildState() {
  const tiles = Array.from({ length: TILES }, () => ({
    t: 'GRASS' as const,
    food: 0,
    degradation: 0,
    fertile: false,
  }));
  const rand = mulberry32(1337);
  const entities = Array.from({ length: CREATURES }, (_, i) => ({
    id: i,
    x: rand() * WORLD,
    y: rand() * WORLD,
    faction: i % FACTIONS,
    state: 'WANDER' as const,
    carriedFood: 0,
  }));
  const settlements = Array.from({ length: 24 }, (_, i) => ({
    id: i,
    x: 20 + (i % 6) * 40,
    y: 20 + Math.floor(i / 6) * 40,
    faction: i % FACTIONS,
    pop: 5,
    createdAt: 0,
    kind: (i % 4 === 0 ? 'capital' : i % 4 === 1 ? 'mill' : i % 4 === 2 ? 'house' : 'outpost') as
      | 'capital'
      | 'mill'
      | 'house'
      | 'outpost',
    storedFood: 0,
  }));
  const factions = Array.from({ length: FACTIONS }, (_, i) => ({
    id: i,
    name: `f${i}`,
    color: '#44ccff',
    colorDark: '#116688',
    food: 100,
    tech: 0,
    pop: 100,
    relations: {},
    extinct: false,
    homeX: 100,
    homeY: 100,
  }));
  return { world: { W: WORLD, H: WORLD, tiles, age: 0, ageYears: 0, seed: 1 }, entities, settlements, factions };
}

describe.skipIf(env?.PERF !== '1')('render() wall time, culled vs unculled (P063-g)', () => {
  it('cuts median render time at zoom 2.5 by at least 30%', async () => {
    const canvas = await import('../canvas');
    const state = buildState() as unknown as Parameters<typeof canvas.renderWorld>[0];
    const ctx = makeCtx();
    const target = {
      canvas: { width: CANVAS_W, height: CANVAS_H },
      ctx,
    } as unknown as Parameters<typeof canvas.renderWorld>[1];
    const camera = {
      x: 500,
      y: 500,
      zoom: ZOOM,
      viewW: CANVAS_W,
      viewH: CANVAS_H,
      worldW: WORLD * 6,
      worldH: WORLD * 6,
      minZoom: CANVAS_W / (WORLD * 6),
      maxZoom: 2.5,
      dragging: false,
    } as unknown as Parameters<typeof canvas.renderWorld>[2];

    // Warm-up: builds the terrain + wheat caches so they are not part of any
    // timed frame (D4: buildTerrainCache is untouched and out of scope).
    canvas.setViewportCulling(true);
    canvas.renderWorld(state, target, camera, []);

    const block = (): number[] => {
      const times: number[] = [];
      for (let i = 0; i < RUNS; i++) {
        const t0 = performance.now();
        canvas.renderWorld(state, target, camera, []);
        times.push(performance.now() - t0);
      }
      return times;
    };

    // Interleaved blocks so drift (GC, JIT) hits both modes evenly.
    canvas.setViewportCulling(false);
    const unculledA = block();
    canvas.setViewportCulling(true);
    const culledA = block();
    canvas.setViewportCulling(false);
    const unculledB = block();
    canvas.setViewportCulling(true);
    const culledB = block();

    const unculled = median([...unculledA, ...unculledB]);
    const culled = median([...culledA, ...culledB]);
    const deltaPct = ((unculled - culled) / unculled) * 100;

    const aabb = canvas.getViewportWorldAABB(camera, target.canvas);
    const skipped = state.entities.filter(
      (e) => !canvas.entityVisible(e.x * 6, e.y * 6, canvas.ENTITY_HALF_PX, aabb),
    ).length;

    // eslint-disable-next-line no-console
    console.log(
      `[P063-g] zoom ${ZOOM} · ${CREATURES} creatures · ${RUNS * 2} runs/block\n` +
        `  unculled median: ${unculled.toFixed(3)} ms\n` +
        `  culled   median: ${culled.toFixed(3)} ms\n` +
        `  delta:           ${deltaPct.toFixed(1)} %\n` +
        `  skipped/frame:   ${skipped}/${CREATURES}`,
    );

    expect(culled).toBeLessThan(unculled * 0.7);
  });
});
