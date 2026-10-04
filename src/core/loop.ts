// Fixed-timestep loop with an accumulator.
// See docs/ARCHITECTURE.md §9 for the rationale.
//
// The simulation advances in fixed SIM_TICK_MS steps; the
// render pass runs once per animation frame with the current
// interpolation factor (unused for now, reserved for future
// smooth rendering).

import { SIM_TICK_MS } from './config';

/** Clamp on a single frame's delta, to avoid a huge catch-up
 *  after a backgrounded tab. See §9.3. */
const MAX_FRAME_DELTA_MS = 1600;

/** Upper bound on sim steps per frame. See §9.3. */
const MAX_STEPS_PER_FRAME = 50;

export interface LoopCallbacks {
  step: () => void;
  render: (alpha: number) => void;
  getSpeedMultiplier: () => number;
}

export function startLoop(callbacks: LoopCallbacks): () => void {
  let lastTime = performance.now();
  let accumulator = 0;
  let animId = 0;

  const frame = (now: number): void => {
    const delta = Math.min(now - lastTime, MAX_FRAME_DELTA_MS);
    lastTime = now;
    accumulator += delta * callbacks.getSpeedMultiplier();

    let steps = 0;
    while (accumulator >= SIM_TICK_MS && steps < MAX_STEPS_PER_FRAME) {
      callbacks.step();
      accumulator -= SIM_TICK_MS;
      steps++;
    }
    if (steps === MAX_STEPS_PER_FRAME) {
      accumulator = 0;
    }

    const alpha = accumulator / SIM_TICK_MS;
    callbacks.render(alpha);
    animId = requestAnimationFrame(frame);
  };

  animId = requestAnimationFrame(frame);
  return () => {
    if (animId) cancelAnimationFrame(animId);
  };
}
