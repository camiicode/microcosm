// P065 — the dealer's clock.
import { describe, expect, it } from 'vitest';
import {
  DRAW_INTERVAL_MS,
  MAX_INVISIBLE_DELAY_MS,
  assignInvisibleDelay,
  createSchedulerState,
  scheduleDraw,
  tickScheduler,
} from '../scheduler';

describe('card scheduler', () => {
  it('schedules the next draw 15 real minutes out', () => {
    expect(DRAW_INTERVAL_MS).toBe(15 * 60 * 1000);
    expect(scheduleDraw(1_000)).toBe(1_000 + DRAW_INTERVAL_MS);
  });

  it('starts a run with a draw already due', () => {
    const tick = tickScheduler(createSchedulerState(), 0, false);
    expect(tick.drawDue).toBe(true);
  });

  it('assigns a uniform invisible delay in [0, 15] min', () => {
    expect(MAX_INVISIBLE_DELAY_MS).toBe(15 * 60 * 1000);
    expect(assignInvisibleDelay(() => 0)).toBe(0);
    expect(assignInvisibleDelay(() => 0.9999999)).toBe(MAX_INVISIBLE_DELAY_MS);

    const seen = new Set<number>();
    for (let i = 0; i <= 100; i++) {
      const delay = assignInvisibleDelay(() => i / 100);
      expect(delay).toBeGreaterThanOrEqual(0);
      expect(delay).toBeLessThanOrEqual(MAX_INVISIBLE_DELAY_MS);
      seen.add(delay);
    }
    expect(seen.size).toBe(101);
  });

  it('does nothing at all while paused', () => {
    const state = {
      drawInMs: 1_000,
      pending: [{ cardId: 'p01', inMs: 50 }],
    };
    const tick = tickScheduler(state, 120_000, true);

    expect(tick.drawDue).toBe(false);
    expect(tick.eventsToFire).toEqual([]);
    expect(tick.state).toEqual(state);
    // The input is pure: untouched by the paused tick.
    expect(state.drawInMs).toBe(1_000);
    expect(state.pending).toEqual([{ cardId: 'p01', inMs: 50 }]);
  });

  it('reports the draw at the 15-minute cadence', () => {
    const armed = { drawInMs: DRAW_INTERVAL_MS, pending: [] };

    const early = tickScheduler(armed, DRAW_INTERVAL_MS - 1, false);
    expect(early.drawDue).toBe(false);
    expect(early.state.drawInMs).toBe(1);

    const due = tickScheduler(early.state, 1, false);
    expect(due.drawDue).toBe(true);
    expect(due.state.drawInMs).toBe(0);
  });

  it('fires multiple pending events in order', () => {
    const state = {
      drawInMs: DRAW_INTERVAL_MS,
      pending: [
        { cardId: 'p01', inMs: 900 },
        { cardId: 'n05', inMs: 300 },
        { cardId: 'n20', inMs: 1_500 },
      ],
    };

    const first = tickScheduler(state, 1_000, false);
    expect(first.eventsToFire.map((event) => event.cardId)).toEqual(['p01', 'n05']);
    expect(first.state.pending).toEqual([{ cardId: 'n20', inMs: 500 }]);

    const second = tickScheduler(first.state, 500, false);
    expect(second.eventsToFire.map((event) => event.cardId)).toEqual(['n20']);
    expect(second.state.pending).toEqual([]);
  });

  it('leaves the draw due while the overlay is unresolved', () => {
    const tick = tickScheduler({ drawInMs: 0, pending: [] }, 5_000, false);
    expect(tick.drawDue).toBe(true);
    expect(tick.state.drawInMs).toBe(0);
  });
});
