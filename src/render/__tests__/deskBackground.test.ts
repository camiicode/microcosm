import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

/**
 * P063-h: the metal desk backdrop.
 *
 * `renderWorld` paints the desk in canvas coordinates before the camera
 * transform. Until the pixel-art image decodes it must fall back to a flat
 * fill, and once it decodes it must be drawn with "cover" semantics (scaled by
 * the larger ratio and centred) so it never leaves an uncovered strip and
 * never distorts.
 *
 * `Image` and `document` are stubbed; `vi.resetModules()` gives each test a
 * fresh copy of the module-level `deskImage` / `deskLoaded` state.
 */

const CANVAS_W = 320;
const CANVAS_H = 320;
const WORLD_W = 8;
const WORLD_H = 8;
const DESK_PREFIX = '/background/';

class FakeImage {
  static instances: FakeImage[] = [];

  width = 0;
  height = 0;
  naturalWidth = 0;
  naturalHeight = 0;
  complete = false;
  src = '';
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;

  constructor() {
    FakeImage.instances.push(this);
  }

  /** Simulate a completed decode at the given natural size. */
  decode(w: number, h: number): void {
    this.width = w;
    this.height = h;
    this.naturalWidth = w;
    this.naturalHeight = h;
    this.complete = true;
    this.onload?.();
  }
}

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

let created: { width: number; height: number; __ctx: FakeCtx; getContext: () => FakeCtx }[] = [];

beforeEach(() => {
  created = [];
  FakeImage.instances = [];
  vi.resetModules();
  vi.stubGlobal('Image', FakeImage as unknown as typeof Image);
  vi.stubGlobal('document', {
    createElement: (tag: string) => {
      if (tag !== 'canvas') throw new Error(`unexpected createElement: ${tag}`);
      const ctx = makeCtx();
      const el = {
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

async function harness() {
  const canvas = await import('../canvas');
  const world = {
    W: WORLD_W,
    H: WORLD_H,
    tiles: Array.from({ length: WORLD_W * WORLD_H }, () => ({
      t: 'GRASS' as const,
      food: 10,
      degradation: 0,
      fertile: true,
    })),
    age: 0,
    ageYears: 0,
    seed: 1,
  };
  const state = {
    world,
    settlements: [],
    entities: [],
    factions: [],
  } as unknown as Parameters<typeof canvas.renderWorld>[0];
  const ctx = makeCtx();
  const target = {
    canvas: { width: CANVAS_W, height: CANVAS_H },
    ctx,
  } as unknown as Parameters<typeof canvas.renderWorld>[1];
  const camera = {
    x: 0,
    y: 0,
    zoom: 2,
    viewW: CANVAS_W,
    viewH: CANVAS_H,
    worldW: WORLD_W * 6,
    worldH: WORLD_H * 6,
  } as unknown as Parameters<typeof canvas.renderWorld>[2];
  const render = (): void => canvas.renderWorld(state, target, camera, []);
  const deskImage = (): FakeImage | undefined =>
    FakeImage.instances.find((img) => img.src.startsWith(DESK_PREFIX));
  return { canvas, ctx, render, deskImage };
}

describe('desk background (P063-h)', () => {
  it('paints the flat fallback while the image has not loaded', async () => {
    const h = await harness();

    h.render();

    const fills = h.ctx.fillRect.mock.calls.filter(
      (c) => c[0] === 0 && c[1] === 0 && c[2] === CANVAS_W && c[3] === CANVAS_H,
    );
    expect(fills.length).toBe(1);
    // No Image was drawn: every drawImage argument is a cache canvas.
    for (const call of h.ctx.drawImage.mock.calls) {
      expect(call[0]).not.toBeInstanceOf(FakeImage);
    }
  });

  it('loads the desk image from /background/ exactly once via initSprites', async () => {
    const { canvas, deskImage } = await harness();

    canvas.initSprites();
    expect(FakeImage.instances.filter((i) => i.src.startsWith(DESK_PREFIX)).length).toBe(1);

    // Second call must not create another desk Image.
    canvas.initSprites();
    expect(FakeImage.instances.filter((i) => i.src.startsWith(DESK_PREFIX)).length).toBe(1);

    expect(deskImage()?.src).toBe('/background/background-1.jpg');
  });

  it('draws the decoded image with cover semantics (scaled + centred)', async () => {
    const h = await harness();
    h.canvas.initSprites();

    const img = h.deskImage();
    expect(img).toBeDefined();
    // Deliberately non-square (1024x512) so the centring maths is observable.
    img!.decode(1024, 512);

    h.render();

    const deskCall = h.ctx.drawImage.mock.calls.find((c) => c[0] === img);
    expect(deskCall).toBeDefined();

    const [, x, y, dw, dh] = deskCall as [unknown, number, number, number, number];
    const scale = Math.max(CANVAS_W / 1024, CANVAS_H / 512); // 0.625 -> 640x320
    expect(dw).toBe(1024 * scale);
    expect(dh).toBe(512 * scale);

    // Cover: never smaller than the viewport in either axis.
    expect(dw).toBeGreaterThanOrEqual(CANVAS_W);
    expect(dh).toBeGreaterThanOrEqual(CANVAS_H);
    // Centred: equal overflow on both sides.
    expect(x).toBe((CANVAS_W - dw) / 2);
    expect(y).toBe((CANVAS_H - dh) / 2);
    expect(x).toBeCloseTo(-160, 6);
    expect(y).toBeCloseTo(0, 6);
  });

  it('draws the desk before the terrain and wheat caches (it is the backdrop)', async () => {
    const h = await harness();
    h.canvas.initSprites();
    const img = h.deskImage()!;
    img.decode(1024, 1024);

    h.render();

    const order = h.ctx.drawImage.mock.calls.map((c) => c[0]);
    expect(order[0]).toBe(img);
    expect(order.length).toBe(3); // desk, terrain cache, wheat cache
    expect(order[1]).toBe(created[0]);
    expect(order[2]).toBe(created[1]);
  });

  it('switches from fallback to image without leaving the frame unpainted', async () => {
    const h = await harness();

    h.render(); // fallback fill
    const fillsBefore = h.ctx.fillRect.mock.calls.length;
    expect(fillsBefore).toBe(1);

    h.canvas.initSprites();
    h.deskImage()!.decode(1024, 1024);
    h.render();

    // Still exactly one full-canvas fill total: the later frame drew the image
    // instead of painting another flat background.
    const fillsAfter = h.ctx.fillRect.mock.calls.filter(
      (c) => c[0] === 0 && c[1] === 0 && c[2] === CANVAS_W && c[3] === CANVAS_H,
    ).length;
    expect(fillsAfter).toBe(1);
    expect(h.ctx.drawImage.mock.calls.some((c) => c[0] === h.deskImage())).toBe(true);
  });

  it('keeps loading the existing sprites (regression)', async () => {
    const { canvas } = await harness();

    canvas.initSprites();

    const spriteSrcs = FakeImage.instances
      .map((i) => i.src)
      .filter((s) => s.startsWith('/sprites/'));
    expect(spriteSrcs).toEqual([
      '/sprites/terrain/grass.png',
      '/sprites/terrain/sand.png',
      '/sprites/terrain/snow.png',
      '/sprites/terrain/stone.png',
      '/sprites/overlay/wheat.png',
      '/sprites/creatures/villager.png',
      '/sprites/structures/capital.png',
      '/sprites/structures/mill.png',
      '/sprites/structures/house.png',
    ]);
  });
});
