import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

/**
 * Integration tests for the P063-e wheat-cache dirty flag.
 *
 * `renderWorld` needs a canvas 2D context and `document.createElement('canvas')`
 * for its two caches. Under the node test environment we stub both with
 * recording fakes so the rebuild cadence can be counted exactly:
 *
 *   - `created[0]` is the terrain cache, `created[1]` is the wheat cache
 *     (terrain is built before wheat on every first render).
 *   - One `clearRect` on a cache context == one rebuild of that cache.
 *
 * `vi.resetModules()` before each test gives every case a pristine copy of the
 * module-level `wheatDirty` / `wheatFrameCounter` state.
 */

const WORLD_W = 8;
const WORLD_H = 8;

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

interface FakeCanvas {
  width: number;
  height: number;
  __ctx: FakeCtx;
  getContext: () => FakeCtx;
}

let created: FakeCanvas[] = [];

beforeEach(() => {
  created = [];
  vi.resetModules();
  vi.stubGlobal('document', {
    createElement: (tag: string): FakeCanvas => {
      if (tag !== 'canvas') throw new Error(`unexpected createElement: ${tag}`);
      const ctx = makeCtx();
      const el: FakeCanvas = {
        width: 0,
        height: 0,
        __ctx: ctx,
        getContext: () => ctx,
      };
      created.push(el);
      return el;
    },
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function makeWorld() {
  const tiles = [];
  for (let i = 0; i < WORLD_W * WORLD_H; i++) {
    tiles.push({ t: 'GRASS' as const, food: 10, degradation: 0, fertile: true });
  }
  return { W: WORLD_W, H: WORLD_H, tiles, age: 0, ageYears: 0, seed: 1 };
}

async function harness(zoom = 2) {
  const canvas = await import('../canvas');
  const world = makeWorld();
  const state = {
    world,
    settlements: [],
    entities: [],
    factions: [],
  } as unknown as Parameters<typeof canvas.renderWorld>[0];
  const ctx = makeCtx();
  const target = {
    canvas: { width: 320, height: 320 },
    ctx,
  } as unknown as Parameters<typeof canvas.renderWorld>[1];
  (target.canvas as unknown as { width: number }).width = 320;
  const camera = {
    x: 0,
    y: 0,
    zoom,
    viewW: 320,
    viewH: 320,
    worldW: WORLD_W * 6,
    worldH: WORLD_H * 6,
    minZoom: 0.5,
    maxZoom: 4,
    dragging: false,
  } as unknown as Parameters<typeof canvas.renderWorld>[2];

  const render = (): void => canvas.renderWorld(state, target, camera, []);

  const terrainBuilds = (): number =>
    created.length > 0 ? created[0]!.__ctx.clearRect.mock.calls.length : 0;
  const wheatBuilds = (): number =>
    created.length > 1 ? created[1]!.__ctx.clearRect.mock.calls.length : 0;

  return { canvas, world, state, ctx, render, terrainBuilds, wheatBuilds };
}

describe('wheat cache dirty flag (renderWorld)', () => {
  it('builds both caches on the first render', async () => {
    const h = await harness();

    expect(h.terrainBuilds()).toBe(0);
    expect(h.wheatBuilds()).toBe(0);

    h.render();

    expect(created.length).toBe(2); // terrain cache then wheat cache
    expect(h.terrainBuilds()).toBe(1);
    expect(h.wheatBuilds()).toBe(1);
  });

  it('does not rebuild on the next frame while nothing is dirty', async () => {
    const h = await harness();
    h.render();
    h.render();

    expect(h.terrainBuilds()).toBe(1);
    expect(h.wheatBuilds()).toBe(1);
  });

  it('markWheatDirty forces a rebuild on the very next frame', async () => {
    const h = await harness();
    h.render();
    expect(h.wheatBuilds()).toBe(1);

    h.canvas.markWheatDirty();
    h.render();

    expect(h.wheatBuilds()).toBe(2);
  });

  it('dirty is cleared after the rebuild, so the following frame is clean', async () => {
    const h = await harness();
    h.render();

    h.canvas.markWheatDirty();
    h.render(); // rebuild #2 (dirty consumed)
    expect(h.wheatBuilds()).toBe(2);

    h.render(); // no rebuild
    h.render(); // no rebuild
    expect(h.wheatBuilds()).toBe(2);
  });

  it('two markWheatDirty calls before a frame produce exactly one rebuild', async () => {
    const h = await harness();
    h.render();

    h.canvas.markWheatDirty();
    h.canvas.markWheatDirty();
    h.render();

    expect(h.wheatBuilds()).toBe(2);
  });

  it('markWheatDirty before the first render does not double-build', async () => {
    const h = await harness();

    h.canvas.markWheatDirty();
    h.render();

    expect(h.wheatBuilds()).toBe(1);
    expect(created.length).toBe(2);
  });

  it('rebuilds on the 24-frame fallback when nothing marks it dirty', async () => {
    const h = await harness();
    h.render(); // frame 1: initial build
    expect(h.wheatBuilds()).toBe(1);

    // Frames 2..24: counters 1..23, still below the fallback.
    for (let i = 0; i < 23; i++) h.render();
    expect(h.wheatBuilds()).toBe(1);

    // Frame 25: counter reaches 24 -> rebuild.
    h.render();
    expect(h.wheatBuilds()).toBe(2);
  });

  it('terrain dirty and wheat dirty both rebuild in the same frame', async () => {
    const h = await harness();
    h.render();

    h.canvas.markTerrainDirty();
    h.render();

    expect(h.terrainBuilds()).toBe(2);
    expect(h.wheatBuilds()).toBe(2);
  });

  it('markTerrainDirty marks wheat dirty (it delegates to markWheatDirty)', async () => {
    const h = await harness();
    h.render();

    h.canvas.markTerrainDirty();
    h.render();

    expect(h.wheatBuilds()).toBe(2);
  });

  it('a food change without markWheatDirty waits for the fallback (no per-tick rebuild)', async () => {
    const h = await harness();
    h.render();

    // Simulate stepFoodRegen / eating: mutates tile.food every tick, but the
    // render gate must NOT rebuild on every frame (that was the crash).
    for (let frame = 0; frame < 10; frame++) {
      h.world.tiles[0]!.food -= 0.01;
      h.render();
    }

    expect(h.wheatBuilds()).toBe(1);
  });

  it('draws terrain cache before the wheat overlay', async () => {
    const h = await harness();
    h.render();

    const calls = h.ctx.drawImage.mock.calls;
    expect(calls.length).toBe(2);
    expect(calls[0]![0]).toBe(created[0]); // terrain first
    expect(calls[1]![0]).toBe(created[1]); // wheat on top
  });

  it('tactical LOD rebuilds the wheat cache on demand too', async () => {
    const h = await harness(0.8); // below LOD_TACTICAL_THRESHOLD
    h.render();
    expect(h.wheatBuilds()).toBe(1);

    h.canvas.markWheatDirty();
    h.render();

    expect(h.wheatBuilds()).toBe(2);
    // And the wheat overlay is still drawn on the tactical path.
    expect(h.ctx.drawImage.mock.calls.some((c) => c[0] === created[1])).toBe(true);
  });
});
