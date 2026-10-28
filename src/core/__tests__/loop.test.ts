import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { startLoop } from '../loop';
import { SIM_TICK_MS } from '../config';

type FrameCb = (now: number) => void;

let frameCb: FrameCb | null = null;
let rafId = 0;
let mockNow = 0;

beforeEach(() => {
  frameCb = null;
  rafId = 0;
  mockNow = 0;
  vi.spyOn(performance, 'now').mockReturnValue(mockNow);
  vi.stubGlobal('requestAnimationFrame', (cb: FrameCb): number => {
    frameCb = cb;
    rafId += 1;
    return rafId;
  });
  vi.stubGlobal('cancelAnimationFrame', () => {
    frameCb = null;
  });
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function tick(advanceMs: number): void {
  mockNow += advanceMs;
  const cb = frameCb;
  if (!cb) throw new Error('requestAnimationFrame was not scheduled');
  cb(mockNow);
}

describe('T5-b: loop continues after step throws (P052-fix3 contract)', () => {
  it('a throwing step wrapped in try/catch does not stop later ticks', () => {
    let stepCalls = 0;
    let throwOnce = true;
    const errors: unknown[] = [];

    startLoop({
      step: () => {
        try {
          stepCalls += 1;
          if (throwOnce) {
            throwOnce = false;
            throw new Error('boom');
          }
        } catch (err) {
          errors.push(err);
        }
      },
      render: () => {},
      getSpeedMultiplier: () => 1,
    });

    // First frame: triggers 1 step that throws (caught).
    tick(SIM_TICK_MS);
    expect(stepCalls).toBe(1);
    expect(errors).toHaveLength(1);

    // Second frame: triggers another step that does NOT throw.
    tick(SIM_TICK_MS);
    expect(stepCalls).toBe(2);
    expect(errors).toHaveLength(1);
  });

  it('render is called once per frame even when step throws', () => {
    let renderCalls = 0;
    startLoop({
      step: () => {
        try { throw new Error('boom'); } catch { /* swallow */ }
      },
      render: () => { renderCalls += 1; },
      getSpeedMultiplier: () => 1,
    });
    tick(SIM_TICK_MS);
    expect(renderCalls).toBe(1);
    tick(SIM_TICK_MS);
    expect(renderCalls).toBe(2);
  });

  it('multiple SIM_TICK_MS worth of delta runs multiple steps in one frame', () => {
    let stepCalls = 0;
    startLoop({
      step: () => { stepCalls += 1; },
      render: () => {},
      getSpeedMultiplier: () => 1,
    });
    // Advance by 2 SIM_TICK_MS: the while-loop should run 2 steps.
    tick(SIM_TICK_MS * 2);
    expect(stepCalls).toBe(2);
  });
});
