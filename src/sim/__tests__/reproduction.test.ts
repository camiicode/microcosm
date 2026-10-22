import { describe, it, expect } from 'vitest';
import { reproEligibility } from '../reproduction';
import type { Entity } from '../../core/state';

const cfg = { hungerMax: 45, hpMinFraction: 0.7, minAge: 8 };

function makeEntity(overrides: Partial<Entity> = {}): Entity {
  return {
    id: 1,
    x: 0,
    y: 0,
    tx: null,
    ty: null,
    homeX: 0,
    homeY: 0,
    faction: 1,
    hp: 30,
    maxHp: 30,
    hunger: 10,
    age: 100,
    state: 'WANDER',
    aiCd: 0,
    target: null,
    speed: 1,
    carriedFood: 0,
    maxAgeYears: 1000,
    ...overrides,
  };
}

describe('reproEligibility', () => {
  it('returns null for a fully eligible creature', () => {
    expect(reproEligibility(makeEntity(), cfg)).toBeNull();
  });

  it('returns "hunger" when hunger is too high', () => {
    expect(reproEligibility(makeEntity({ hunger: 50 }), cfg)).toBe('hunger');
  });

  it('returns "hp" when hp is too low', () => {
    expect(reproEligibility(makeEntity({ hp: 10 }), cfg)).toBe('hp');
  });

  it('returns "age" when age is too low', () => {
    expect(reproEligibility(makeEntity({ age: 3 }), cfg)).toBe('age');
  });

  it('returns "hunger" first when multiple checks fail', () => {
    const e = makeEntity({ hunger: 90, hp: 5, age: 1 });
    expect(reproEligibility(e, cfg)).toBe('hunger');
  });

  it('returns "hp" when hunger passes but hp fails', () => {
    const e = makeEntity({ hunger: 10, hp: 5, age: 100 });
    expect(reproEligibility(e, cfg)).toBe('hp');
  });

  it('returns "age" when hunger and hp pass but age fails', () => {
    const e = makeEntity({ hunger: 10, hp: 30, age: 3 });
    expect(reproEligibility(e, cfg)).toBe('age');
  });
});
