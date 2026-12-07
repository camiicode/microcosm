// P065 — the dealer's clock.
//
// Pure scheduling for the Deck of Decisions. Everything here works
// in milliseconds of REAL time and is driven by the render loop, not
// by the fixed simulation step, so the 15-minute cadence is the same
// at 1× and at 3×. Pausing the game stops the caller from ticking,
// which freezes the draw cadence, the invisible event timers and the
// 60 s choice window together.
//
// State is held as countdowns (ms remaining) so a pause costs
// nothing: the save layer converts them to absolute timestamps only
// when writing the slot.

/** Real time between two 3-card draws: 15 minutes. */
export const DRAW_INTERVAL_MS = 15 * 60 * 1000;

/** Real time the player has to choose one of the 3 cards. */
export const CHOICE_WINDOW_MS = 60 * 1000;

/** Upper bound of the invisible delay before a chosen card fires. */
export const MAX_INVISIBLE_DELAY_MS = 15 * 60 * 1000;

/** A chosen card waiting to fire. */
export interface PendingEvent {
  cardId: string;
  inMs: number;
}

export interface SchedulerState {
  /** Milliseconds until the next 3-card draw. 0 = due now. */
  drawInMs: number;
  /** Chosen cards whose world event has not fired yet, in choice order. */
  pending: PendingEvent[];
}

export interface SchedulerTick {
  /** True when the dealer wants to open the 3-card overlay. */
  drawDue: boolean;
  /** Pending events that reached their fire time this tick, oldest first. */
  eventsToFire: PendingEvent[];
  state: SchedulerState;
}

/** A brand-new run starts with a draw due immediately (t=0). */
export function createSchedulerState(): SchedulerState {
  return { drawInMs: 0, pending: [] };
}

/** Absolute time of the next draw, counted from the moment of choice. */
export function scheduleDraw(nowMs: number): number {
  return nowMs + DRAW_INTERVAL_MS;
}

/** Uniform integer delay in [0, 15] minutes. */
export function assignInvisibleDelay(rng: () => number = Math.random): number {
  // Clamped: a stream that can return exactly 1 must still stay in
  // the documented [0, 15] minute window.
  return Math.min(
    MAX_INVISIBLE_DELAY_MS,
    Math.floor(rng() * (MAX_INVISIBLE_DELAY_MS + 1)),
  );
}

/** Advance the clock by `dtMs` of real time.
 *
 *  Pure: the returned `state` is new and the input is untouched.
 *  While `isPaused` nothing advances and nothing is due. */
export function tickScheduler(
  state: SchedulerState,
  dtMs: number,
  isPaused: boolean,
): SchedulerTick {
  if (isPaused) {
    return {
      drawDue: false,
      eventsToFire: [],
      state: { drawInMs: state.drawInMs, pending: [...state.pending] },
    };
  }

  const step = Math.max(0, dtMs);
  const drawInMs = state.drawInMs - step;

  const eventsToFire: PendingEvent[] = [];
  const pending: PendingEvent[] = [];
  for (const event of state.pending) {
    const left = event.inMs - step;
    if (left <= 0) {
      eventsToFire.push({ cardId: event.cardId, inMs: event.inMs });
    } else {
      pending.push({ cardId: event.cardId, inMs: left });
    }
  }

  return {
    drawDue: drawInMs <= 0,
    eventsToFire,
    state: { drawInMs: Math.max(0, drawInMs), pending },
  };
}
