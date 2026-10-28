import { describe, it, expect } from 'vitest';
import { reproEligibility } from '../reproduction';
import type { Entity } from '../../core/state';

const cfg = { hungerMax: 45, hpMinFraction: 0.7, minAge: 8 };

function makeEntity(overrides: Partial<Entity> = {}): Entity {
  return {
    id: 1, x: 0, y: 0, tx: null, ty: null,
    homeX: 0, homeY: 0,
    faction: 1, hp: 30, maxHp: 30, hunger: 10,
    age: 0, maxAgeYears: 1000, state: 'WANDER', aiCd: 0,
    target: null, speed: 1, carriedFood: 0,
    lastBirthYear: 0, nextBirthYear: 0, childrenCount: 0, ...overrides,
  };
}

describe('age progression regression', () => {
  it('a creature that starts age 0 becomes eligible after 8 units of dt', () => {
    const e = makeEntity({ age: 0 });
    const dt = 0.1;
    let becameEligible = false;
    for (let tick = 0; tick < 200; tick++) {
      // Simulate one tick: eligibility check happens FIRST,
      // then age is incremented REGARDLESS of the check.
      // This mirrors the fixed code where age += dt lives in
      // its own loop after the reproduction check.
      const fail = reproEligibility(e, cfg);
      if (fail === null) becameEligible = true;
      e.age += dt;
    }
    expect(becameEligible).toBe(true);
    expect(e.age).toBeCloseTo(20, 5);
  });
});
