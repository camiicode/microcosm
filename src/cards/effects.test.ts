import { describe, it, expect } from 'vitest';
import { applyCardEffect, type ApplyEffectResult } from './effects';
import type { CardEffect } from './definitions';
import type { Faction, Player } from '../core/state';
import { CARDS } from './definitions';

function makeFaction(overrides: Partial<Faction> = {}): Faction {
  return {
    id: 1,
    name: 'Test',
    color: '#ffffff',
    colorDark: '#000000',
    food: 100,
    tech: 0,
    pop: 10,
    relations: {},
    extinct: false,
    homeX: 0,
    homeY: 0,
    ...overrides,
  };
}

function makePlayer(overrides: Partial<Player> = {}): Player {
  return {
    research: 0,
    skills: {
      house: false,
      mill: false,
      scout: false,
      mitosis: 0,
      houseTier: 0,
      scoutTier: 0,
    },
    unlockedTools: new Set(),
    ...overrides,
  };
}

function foodEffect(amount: number): CardEffect {
  return { kind: 'food', amount };
}

function rpEffect(amount: number): CardEffect {
  return { kind: 'rp', amount };
}

function noopEffect(): CardEffect {
  return { kind: 'noop' };
}

describe('P061-a: applyCardEffect', () => {
  it('food effect returns applied true, foodDelta, and zero rpDelta', () => {
    const faction = makeFaction();
    const player = makePlayer();

    expect(
      applyCardEffect(foodEffect(20), faction, player),
    ).toEqual({
      applied: true,
      foodDelta: 20,
      rpDelta: 0,
      reason: null,
    });
  });

  it('rp effect with player returns rpDelta and zero foodDelta', () => {
    const faction = makeFaction();
    const player = makePlayer();

    expect(
      applyCardEffect(rpEffect(30), faction, player),
    ).toEqual({
      applied: true,
      foodDelta: 0,
      rpDelta: 30,
      reason: null,
    });
  });

  it('rp effect without player returns applied false and no-player reason', () => {
    const faction = makeFaction();

    expect(
      applyCardEffect(rpEffect(30), faction),
    ).toEqual({
      applied: false,
      foodDelta: 0,
      rpDelta: 0,
      reason: 'no-player',
    });
  });

  it('noop returns applied false, both deltas zero, and noop reason', () => {
    const faction = makeFaction();
    const player = makePlayer();

    const result = applyCardEffect(noopEffect(), faction, player);

    expect(result).toEqual({
      applied: false,
      foodDelta: 0,
      rpDelta: 0,
      reason: 'noop',
    });
  });

  it('does not mutate the faction or player passed in', () => {
    const faction = makeFaction({ food: 50, tech: 5, pop: 12 });
    const player = makePlayer({
      research: 3,
      skills: { house: true, mill: false, scout: false, mitosis: 1, houseTier: 1, scoutTier: 0 },
      unlockedTools: new Set(['survey']),
    });

    applyCardEffect(foodEffect(20), faction, player);
    applyCardEffect(rpEffect(30), faction, player);
    applyCardEffect(noopEffect(), faction, player);

    // Mutating these objects would be visible here.
    expect(faction).toEqual(
      makeFaction({ food: 50, tech: 5, pop: 12 }),
    );
    expect(player).toEqual(
      makePlayer({
        research: 3,
        skills: { house: true, mill: false, scout: false, mitosis: 1, houseTier: 1, scoutTier: 0 },
        unlockedTools: new Set(['survey']),
      }),
    );
    // The Set inside player should also be unchanged (same size and contents).
    expect(player.unlockedTools.size).toBe(1);
    expect(player.unlockedTools.has('survey')).toBe(true);
  });

  it('is deterministic: same input yields deep-equal output', () => {
    const faction = makeFaction();
    const player = makePlayer();

    const first = applyCardEffect(foodEffect(20), faction, player);
    const second = applyCardEffect(foodEffect(20), faction, player);

    expect(first).toEqual(second);
    expect(isApplyEffectResultEquivalent(first, second)).toBe(true);
  });

  it('CARDS data has a valid effect kind and a non-empty description on every option', () => {
    const validKinds = ['food', 'rp', 'noop'] as const;

    for (const card of CARDS) {
      // Each card must have exactly three options.
      expect(card.options).toHaveLength(3);

      for (const option of card.options) {
        expect(option.description).toBeTypeOf('string');
        expect(option.description.length).toBeGreaterThan(0);

        expect(option.effect).toBeDefined();
        expect(validKinds).toContain(option.effect.kind);

        if (option.effect.kind === 'food' || option.effect.kind === 'rp') {
          expect(option.effect.amount).toBeTypeOf('number');
          expect(option.effect.amount).not.toBeNaN();
        }
      }
    }
  });
});

/**
 * Like `toEqual`, but explicitly checks every field of `ApplyEffectResult`.
 * Kept as a second asserted invariant to make the determinism test harder to
 * pass by accident (e.g. via a custom comparator that ignores a field).
 */
function isApplyEffectResultEquivalent(a: ApplyEffectResult, b: ApplyEffectResult): boolean {
  return (
    a.applied === b.applied &&
    a.foodDelta === b.foodDelta &&
    a.rpDelta === b.rpDelta &&
    a.reason === b.reason
  );
}
