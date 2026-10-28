/** Input for the pure settlement food drain calculation.
 *  Does NOT include mutable state — the caller supplies values.
 */
export interface DrainInput {
  storedFood: number;
  drainRate: number;
  dt: number;
}

/** Result of the pure drain calculation.
 *  Does NOT mutate anything — the caller applies side effects.
 */
export interface DrainResult {
  newStoredFood: number;
  creditedToFaction: number;
  applied: boolean;
}

/** Pure function: calculate settlement food drain.
 *
 *  Replicates the logic currently inline in src/sim/tick.ts:
 *  - If storedFood <= 0, no drain occurs.
 *  - Otherwise, drain = storedFood * drainRate * dt.
 *  - newStoredFood = storedFood - drain.
 *  - creditedToFaction = drain.
 *
 *  Deterministic: same input → same output. No Math.random,
 *  no DOM, no side effects.
 *
 *  NOTE: Does NOT clamp to zero. Preserves the current linear
 *  formula exactly, including the latent negative-storedFood case
 *  when dt is large.
 */
export function drainStoredFood(input: DrainInput): DrainResult {
  if (input.storedFood <= 0) {
    return {
      newStoredFood: input.storedFood,
      creditedToFaction: 0,
      applied: false,
    };
  }

  const credited = input.storedFood * input.drainRate * input.dt;

  return {
    newStoredFood: input.storedFood - credited,
    creditedToFaction: credited,
    applied: true,
  };
}
