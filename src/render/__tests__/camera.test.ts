import { describe, it, expect } from 'vitest';
import {
  createCamera,
  setViewport,
  clampCamera,
  zoomAt,
} from '../camera';

describe('camera minZoom flip', () => {
  it('minZoom = min(minByW, minByH) when viewport taller than world width', () => {
    const cam = createCamera();
    setViewport(cam, 1400, 800, 960, 960);
    expect(cam.minZoom).toBeCloseTo(800 / 960, 5);
  });

  it('minZoom flips with orientation: viewport wider than tall', () => {
    const cam = createCamera();
    setViewport(cam, 800, 1400, 960, 960);
    expect(cam.minZoom).toBeCloseTo(800 / 960, 5);
  });

  it('maxZoom == 2.5 and maxZoom >= minZoom for these viewports', () => {
    const camA = createCamera();
    setViewport(camA, 1400, 800, 960, 960);
    expect(camA.maxZoom).toBe(2.5);

    const camB = createCamera();
    setViewport(camB, 800, 1400, 960, 960);
    expect(camB.maxZoom).toBe(2.5);
  });
});

describe('clampCamera at minZoom', () => {
  it('centers the world when zoom == minZoom', () => {
    const cam = createCamera();
    setViewport(cam, 1400, 800, 960, 960);
    cam.zoom = cam.minZoom;
    clampCamera(cam);

    const visibleW = cam.viewW / cam.zoom;
    const visibleH = cam.viewH / cam.zoom;
    expect(cam.x).toBeCloseTo((cam.worldW - visibleW) / 2, 5);
    expect(cam.y).toBeCloseTo((cam.worldH - visibleH) / 2, 5);
  });

  it('clamps at high zoom into valid world bounds', () => {
    const cam = createCamera();
    setViewport(cam, 800, 600, 1000, 1000);
    cam.zoom = 4;
    cam.x = -500;
    cam.y = -500;
    clampCamera(cam);

    const visibleW = cam.viewW / cam.zoom;
    const visibleH = cam.viewH / cam.zoom;
    expect(cam.x).toBeGreaterThanOrEqual(0);
    expect(cam.x).toBeLessThanOrEqual(cam.worldW - visibleW);
    expect(cam.y).toBeGreaterThanOrEqual(0);
    expect(cam.y).toBeLessThanOrEqual(cam.worldH - visibleH);
  });
});

describe('setViewport / zoomAt clamping', () => {
  it('clamps current zoom during setViewport when minZoom > current', () => {
    const cam = createCamera();
    cam.zoom = 0.5;
    setViewport(cam, 1400, 800, 960, 960);
    expect(cam.zoom).toBe(cam.minZoom);
  });

  it('zoomAt respects minZoom at the lower bound', () => {
    const cam = createCamera();
    setViewport(cam, 1400, 800, 960, 960);
    cam.zoom = cam.minZoom;
    zoomAt(cam, 100, 100, 0.5);
    expect(cam.zoom).toBe(cam.minZoom);
  });
});

describe('regression', () => {
  it('minZoom > 0 and finite, maxZoom >= minZoom for standard viewports', () => {
    const cam = createCamera();
    setViewport(cam, 1400, 800, 960, 960);

    expect(cam.minZoom).toBeGreaterThan(0);
    expect(Number.isFinite(cam.minZoom)).toBe(true);
    expect(cam.maxZoom).toBeGreaterThanOrEqual(cam.minZoom);

    setViewport(cam, 800, 1400, 960, 960);
    expect(cam.minZoom).toBeGreaterThan(0);
    expect(Number.isFinite(cam.minZoom)).toBe(true);
    expect(cam.maxZoom).toBeGreaterThanOrEqual(cam.minZoom);
  });
});
