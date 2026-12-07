import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  getViewportWorldAABB,
  entityVisible,
  ENTITY_HALF_PX,
} from '../canvas';
import { HOME_RANGE } from '../../core/config';

/**
 * P063-g: viewport culling for the dynamic draw loops.
 *
 * The predicate is pure (no DOM), so the geometry is tested directly. The last
 * block proves the edge contract end to end against `renderWorld`: an entity
 * whose sprite box is only half inside the viewport must still be painted.
 */

const cam = (x: number, y: number, zoom: number) => ({
  x,
  y,
  zoom,
  viewW: 320,
  viewH: 320,
});

const CANVAS = { width: 320, height: 320 };

describe('getViewportWorldAABB', () => {
  it('maps the viewport to world pixels at zoom 1', () => {
    expect(getViewportWorldAABB(cam(100, 200, 1), CANVAS)).toEqual({
      minX: 100,
      minY: 200,
      maxX: 420,
      maxY: 520,
    });
  });

  it('shrinks the world window as the camera zooms in', () => {
    // Matches renderWorld's transform: screen = (world - camera) * zoom.
    expect(getViewportWorldAABB(cam(100, 200, 2.5), CANVAS)).toEqual({
      minX: 100,
      minY: 200,
      maxX: 100 + 320 / 2.5,
      maxY: 200 + 320 / 2.5,
    });
  });

  it('grows the world window at minZoom (fit-the-world zoom)', () => {
    const minZoom = 320 / 3000; // 3000 px world fitted into 320 screen px
    const aabb = getViewportWorldAABB(cam(0, 0, minZoom), CANVAS);
    expect(aabb.maxX - aabb.minX).toBeCloseTo(3000, 6);
    expect(aabb.maxY - aabb.minY).toBeCloseTo(3000, 6);
  });

  it('follows the camera at its pan extremes', () => {
    const atOrigin = getViewportWorldAABB(cam(0, 0, 1), CANVAS);
    expect(atOrigin.minX).toBe(0);
    expect(atOrigin.minY).toBe(0);
    // Bottom-right corner: camera clamped so the last pixel is the world edge.
    const atEnd = getViewportWorldAABB(cam(2680, 2680, 1), CANVAS);
    expect(atEnd.maxX).toBe(3000);
    expect(atEnd.maxY).toBe(3000);
  });

  it('collapses to a point for a zero-size viewport', () => {
    const aabb = getViewportWorldAABB(
      { x: 50, y: 60, zoom: 1, viewW: 0, viewH: 0 },
      { width: 0, height: 0 },
    );
    expect(aabb).toEqual({ minX: 50, minY: 60, maxX: 50, maxY: 60 });
  });

  it('does not blow up on a zero or negative zoom (would cull nothing)', () => {
    const aabb = getViewportWorldAABB(cam(0, 0, 0), CANVAS);
    expect(Number.isFinite(aabb.maxX)).toBe(true);
    expect(aabb.maxX).toBe(320);
  });

  it('falls back to the canvas size when the camera viewport is unset', () => {
    const aabb = getViewportWorldAABB(
      { x: 0, y: 0, zoom: 1, viewW: 0, viewH: 0 },
      { width: 800, height: 600 },
    );
    expect(aabb.maxX).toBe(800);
    expect(aabb.maxY).toBe(600);
  });
});

describe('entityVisible', () => {
  const aabb = { minX: 100, minY: 100, maxX: 200, maxY: 200 };

  it('keeps an entity fully inside', () => {
    expect(entityVisible(150, 150, 8, aabb)).toBe(true);
  });

  it('rejects an entity fully outside on each side', () => {
    expect(entityVisible(91, 150, 8, aabb)).toBe(false); // left
    expect(entityVisible(209, 150, 8, aabb)).toBe(false); // right
    expect(entityVisible(150, 91, 8, aabb)).toBe(false); // top
    expect(entityVisible(150, 209, 8, aabb)).toBe(false); // bottom
  });

  it('keeps an entity only half inside on each edge', () => {
    // Centre one pixel outside, box half-extent 8 -> 7 px of sprite visible.
    expect(entityVisible(99, 150, 8, aabb)).toBe(true); // left
    expect(entityVisible(201, 150, 8, aabb)).toBe(true); // right
    expect(entityVisible(150, 99, 8, aabb)).toBe(true); // top
    expect(entityVisible(150, 201, 8, aabb)).toBe(true); // bottom
  });

  it('keeps an entity exactly touching an edge (no pop at the boundary)', () => {
    expect(entityVisible(92, 150, 8, aabb)).toBe(true); // px + half === minX
    expect(entityVisible(208, 150, 8, aabb)).toBe(true); // px - half === maxX
    expect(entityVisible(150, 92, 8, aabb)).toBe(true); // py + half === minY
    expect(entityVisible(150, 208, 8, aabb)).toBe(true); // py - half === maxY
  });

  it('rejects one pixel beyond the touching case', () => {
    expect(entityVisible(91.9, 150, 8, aabb)).toBe(false);
    expect(entityVisible(208.1, 150, 8, aabb)).toBe(false);
  });

  it('agrees with the zoom extremes', () => {
    const wide = getViewportWorldAABB(cam(1000, 1000, 320 / 3000), CANVAS);
    const tight = getViewportWorldAABB(cam(1000, 1000, 2.5), CANVAS);
    const far = { x: 1400, y: 1400 };
    // Visible when the whole world fits, outside once zoomed to 2.5.
    expect(entityVisible(far.x, far.y, ENTITY_HALF_PX, wide)).toBe(true);
    expect(entityVisible(far.x, far.y, ENTITY_HALF_PX, tight)).toBe(false);
  });

  it('is never true for a degenerate point viewport that misses the entity', () => {
    const point = getViewportWorldAABB(
      { x: 0, y: 0, zoom: 1, viewW: 0, viewH: 0 },
      { width: 0, height: 0 },
    );
    expect(entityVisible(50, 50, 8, point)).toBe(false);
    expect(entityVisible(3, 3, 8, point)).toBe(true); // overlaps the point
  });
});

// --- End-to-end edge contract -------------------------------------------

interface FakeCtx {
  clearRect: ReturnType<typeof vi.fn>;
  fillRect: ReturnType<typeof vi.fn>;
  drawImage: ReturnType<typeof vi.fn>;
  [key: string]: unknown;
}

function makeCtx(recordArc = false): FakeCtx {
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
    arc: recordArc ? vi.fn() : noop,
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

const WORLD = 60; // 360 world px, canvas is 320 -> edges exist on all sides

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

interface Placed {
  x: number;
  y: number;
  wantDrawn: boolean;
}

describe('renderWorld honours the cull at the edges (P063-g D3)', () => {
  it('still paints entities whose box is only half inside the viewport', async () => {
    const canvas = await import('../canvas');
    const tiles = Array.from({ length: WORLD * WORLD }, () => ({
      t: 'GRASS' as const,
      food: 0,
      degradation: 0,
      fertile: false,
    }));
    const state = {
      world: { W: WORLD, H: WORLD, tiles, age: 0, ageYears: 0, seed: 1 },
      settlements: [],
      factions: [{ id: 0, color: '#fff', colorDark: '#000', homeX: 30, homeY: 30 }],
      entities: [],
    } as unknown as Parameters<typeof canvas.renderWorld>[0];

    // Camera at world origin, zoom 2 over a 320x320 canvas -> AABB [0,160]^2.
    // Zoom 2 is above LOD_TACTICAL_THRESHOLD, so this exercises the detail
    // loops (sprites/rects), not the tactical dots.
    const placed: Placed[] = [
      { x: 80, y: 80, wantDrawn: true }, // fully inside
      { x: -4, y: 80, wantDrawn: true }, // left, 4 px of sprite visible
      { x: 164, y: 80, wantDrawn: true }, // right, 4 px visible
      { x: 80, y: -4, wantDrawn: true }, // top
      { x: 80, y: 164, wantDrawn: true }, // bottom
      { x: -8, y: 80, wantDrawn: true }, // exact touch on the left edge
      { x: -20, y: 80, wantDrawn: false }, // fully off-screen left
      { x: 176, y: 80, wantDrawn: false }, // fully off-screen right
      { x: 80, y: 180, wantDrawn: false }, // fully off-screen bottom
    ];
    const entities = state.entities as unknown as Array<Record<string, unknown>>;
    for (const p of placed) {
      entities.push({
        id: state.entities.length,
        x: p.x / 6,
        y: p.y / 6,
        faction: 0,
        state: 'WANDER',
        carriedFood: 0,
      });
    }

    const ctx = makeCtx();
    const target = { canvas: { width: 320, height: 320 }, ctx } as unknown as Parameters<
      typeof canvas.renderWorld
    >[1];
    const camera = {
      x: 0,
      y: 0,
      zoom: 2,
      viewW: 320,
      viewH: 320,
      worldW: WORLD * 6,
      worldH: WORLD * 6,
      minZoom: 320 / (WORLD * 6),
      maxZoom: 2.5,
      dragging: false,
    } as unknown as Parameters<typeof canvas.renderWorld>[2];

    canvas.setViewportCulling(true);
    canvas.renderWorld(state, target, camera, []);

    // Sprites are not loaded under the test stub, so every creature is a 4x4
    // faction rect at (px-2, py-2) - that is the draw call we look for.
    const drawnCentres = ctx.fillRect.mock.calls
      .filter((c) => c[2] === 4 && c[3] === 4)
      .map((c) => [c[0] + 2, c[1] + 2]);

    for (const p of placed) {
      const hit = drawnCentres.some(
        ([dx, dy]) => Math.abs(dx - p.x) < 1e-6 && Math.abs(dy - p.y) < 1e-6,
      );
      expect({ at: [p.x, p.y], drawn: hit }).toEqual({
        at: [p.x, p.y],
        drawn: p.wantDrawn,
      });
    }
  });

  // Edge case the cull could get wrong: a settlement whose CENTRE is off-screen
  // still owns a home-range ring whose arc reaches into the viewport. Culling
  // the ring with the settlement sprite half-size would erase that arc, so the
  // ring loop culls by the ring radius instead. This test pins that difference.
  it('keeps the home-range ring of an off-screen settlement', async () => {
    const canvas = await import('../canvas');
    const tiles = Array.from({ length: WORLD * WORLD }, () => ({
      t: 'GRASS' as const,
      food: 0,
      degradation: 0,
      fertile: false,
    }));
    // Capital 40 world px left of the viewport, ring radius 15 tiles * 6 px.
    const state = {
      world: { W: WORLD, H: WORLD, tiles, age: 0, ageYears: 0, seed: 1 },
      settlements: [
        { id: 1, x: -40 / 6, y: 80 / 6, faction: 0, pop: 5, createdAt: 0, kind: 'capital', storedFood: 0 },
      ],
      factions: [{ id: 0, color: '#fff', colorDark: '#000', homeX: 30, homeY: 30 }],
      entities: [],
    } as unknown as Parameters<typeof canvas.renderWorld>[0];

    const ctx = makeCtx(true);
    const target = { canvas: { width: 320, height: 320 }, ctx } as unknown as Parameters<
      typeof canvas.renderWorld
    >[1];
    const camera = {
      x: 0,
      y: 0,
      zoom: 2,
      viewW: 320,
      viewH: 320,
      worldW: WORLD * 6,
      worldH: WORLD * 6,
      minZoom: 320 / (WORLD * 6),
      maxZoom: 2.5,
      dragging: false,
    } as unknown as Parameters<typeof canvas.renderWorld>[2];

    canvas.setViewportCulling(true);
    canvas.renderWorld(state, target, camera, []);

    const ringRadius = HOME_RANGE * 6; // 90 world px, arc reaches x = 50
    const arcs = (ctx.arc as ReturnType<typeof vi.fn>).mock.calls as number[][];
    const ring = arcs.find((c) => c[2] === ringRadius);
    expect(ring).toBeDefined();
    expect(ring![0]).toBeCloseTo(-40, 6);
    expect(ring![1]).toBeCloseTo(80, 6);

    // ...while the settlement sprite itself (16x16 capital square) is culled:
    // it is entirely outside [0, 160] once its ±8 half-extent is applied.
    const capitalSquare = ctx.fillRect.mock.calls.filter(
      (c) => c[0] === -40 - 8 && c[2] === 16,
    );
    expect(capitalSquare).toEqual([]);
  });
});
