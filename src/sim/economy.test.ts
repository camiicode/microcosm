import { describe, it, expect } from 'vitest';
import { drainStoredFood, type DrainInput } from './economy';

describe('T3: economy drain', () => {
  it('calculates drain correctly: storedFood=10, drainRate=0.2, dt=1 → newStoredFood=8, credited=2', () => {
    const input: DrainInput = { storedFood: 10, drainRate: 0.2, dt: 1 };
    const result = drainStoredFood(input);

    expect(result.newStoredFood).toBe(8);
    expect(result.creditedToFaction).toBe(2);
    expect(result.applied).toBe(true);
  });

  it('returns applied=false when storedFood=0', () => {
    const input: DrainInput = { storedFood: 0, drainRate: 0.2, dt: 1 };
    const result = drainStoredFood(input);

    expect(result.applied).toBe(false);
    expect(result.newStoredFood).toBe(0);
    expect(result.creditedToFaction).toBe(0);
  });

  it('returns applied=false when storedFood is negative (guard)', () => {
    const input: DrainInput = { storedFood: -5, drainRate: 0.2, dt: 1 };
    const result = drainStoredFood(input);

    expect(result.applied).toBe(false);
    expect(result.newStoredFood).toBe(-5);
    expect(result.creditedToFaction).toBe(0);
  });

  it('returns zero drain when dt=0', () => {
    const input: DrainInput = { storedFood: 10, drainRate: 0.2, dt: 0 };
    const result = drainStoredFood(input);

    expect(result.newStoredFood).toBe(10);
    expect(result.creditedToFaction).toBe(0);
    expect(result.applied).toBe(true);
  });

  it('does not mutate the input object', () => {
    const input: DrainInput = { storedFood: 10, drainRate: 0.2, dt: 1 };
    const before = { ...input };

    drainStoredFood(input);

    expect(input).toEqual(before);
  });

  // Documents current behavior; clamp deferred
  it('allows negative storedFood when dt is large (linear formula, no clamp)', () => {
    const input: DrainInput = { storedFood: 10, drainRate: 0.2, dt: 10 };
    const result = drainStoredFood(input);

    // 10 * 0.2 * 10 = 20 drained, so 10 - 20 = -10
    expect(result.newStoredFood).toBe(-10);
    expect(result.creditedToFaction).toBe(20);
    expect(result.applied).toBe(true);
  });

  it('is deterministic: same input produces same output', () => {
    const input: DrainInput = { storedFood: 10, drainRate: 0.2, dt: 1 };

    const first = drainStoredFood(input);
    const second = drainStoredFood(input);

    expect(first).toEqual(second);
  });
});
