import { describe, it, expect } from 'vitest';
import { resolveCardChoice } from './selection';
import type { Card, CardEffect } from './definitions';
import type { Faction, Player } from '../core/state';

function makeCard(
  id: string,
  optionEffects: CardEffect[],
): Card {
  return {
    id,
    title: `Card ${id}`,
    body: 'Body text.',
    options: optionEffects.map((effect, i) => ({
      label: `Option ${i + 1}`,
      description: `Description ${i + 1}.`,
      effect,
    })) as [Card['options'][0], Card['options'][1], Card['options'][2]],
  };
}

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

describe('P061-b: resolveCardChoice', () => {
  it('valid card + valid option returns applied true, correct deltas, and 3 discarded ids', () => {
    const cards = [
      makeCard('a', [foodEffect(20), noopEffect(), rpEffect(30)]),
      makeCard('b', [noopEffect(), noopEffect(), noopEffect()]),
      makeCard('c', [noopEffect(), noopEffect(), noopEffect()]),
    ];
    const faction = makeFaction();
    const player = makePlayer();
    const drawnIds = new Set<string>();

    const result = resolveCardChoice(cards, 'a', 0, faction, player, drawnIds);

    expect(result).toEqual({
      applied: true,
      foodDelta: 20,
      rpDelta: 0,
      discardedIds: ['a', 'b', 'c'],
      reason: null,
    });
  });

  it('card not found returns applied false, card-not-found reason, and no discarded ids', () => {
    const cards = [makeCard('a', [foodEffect(20), noopEffect(), noopEffect()])];
    const faction = makeFaction();
    const player = makePlayer();
    const drawnIds = new Set<string>();

    const result = resolveCardChoice(cards, 'missing', 0, faction, player, drawnIds);

    expect(result).toEqual({
      applied: false,
      foodDelta: 0,
      rpDelta: 0,
      discardedIds: [],
      reason: 'card-not-found',
    });
  });

  it('option index out of range returns applied false, option-not-found reason, and no deltas', () => {
    const cards = [makeCard('a', [foodEffect(20), noopEffect(), noopEffect()])];
    const faction = makeFaction();
    const player = makePlayer();
    const drawnIds = new Set<string>();

    const result = resolveCardChoice(cards, 'a', 99, faction, player, drawnIds);

    expect(result).toEqual({
      applied: false,
      foodDelta: 0,
      rpDelta: 0,
      discardedIds: [],
      reason: 'option-not-found',
    });
  });

  it('noop option still discards all 3 shown cards', () => {
    const cards = [
      makeCard('a', [noopEffect(), noopEffect(), noopEffect()]),
      makeCard('b', [noopEffect(), noopEffect(), noopEffect()]),
      makeCard('c', [noopEffect(), noopEffect(), noopEffect()]),
    ];
    const faction = makeFaction();
    const player = makePlayer();
    const drawnIds = new Set<string>();

    const result = resolveCardChoice(cards, 'a', 0, faction, player, drawnIds);

    expect(result.applied).toBe(false);
    expect(result.reason).toBe('noop');
    expect(result.foodDelta).toBe(0);
    expect(result.rpDelta).toBe(0);
    expect(result.discardedIds).toEqual(['a', 'b', 'c']);
  });

  it('card already in drawnIds is excluded from discardedIds (idempotent)', () => {
    const cards = [
      makeCard('a', [foodEffect(20), noopEffect(), noopEffect()]),
      makeCard('b', [noopEffect(), noopEffect(), noopEffect()]),
      makeCard('c', [noopEffect(), noopEffect(), noopEffect()]),
    ];
    const faction = makeFaction();
    const player = makePlayer();
    const drawnIds = new Set<string>([ 'b' ]);

    const result = resolveCardChoice(cards, 'a', 0, faction, player, drawnIds);

    expect(result.discardedIds).toEqual(['a', 'c']);
  });

  it('rp effect without player returns applied false and no-player reason, with deltas 0', () => {
    const cards = [
      makeCard('a', [rpEffect(30), noopEffect(), noopEffect()]),
      makeCard('b', [noopEffect(), noopEffect(), noopEffect()]),
      makeCard('c', [noopEffect(), noopEffect(), noopEffect()]),
    ];
    const faction = makeFaction();
    const drawnIds = new Set<string>();

    const result = resolveCardChoice(cards, 'a', 0, faction, undefined, drawnIds);

    expect(result).toEqual({
      applied: false,
      foodDelta: 0,
      rpDelta: 0,
      discardedIds: ['a', 'b', 'c'],
      reason: 'no-player',
    });
  });

  it('does not mutate cards, faction, player, or drawnIds', () => {
    const cards = [
      makeCard('a', [foodEffect(20), noopEffect(), rpEffect(30)]),
      makeCard('b', [noopEffect(), noopEffect(), noopEffect()]),
      makeCard('c', [noopEffect(), noopEffect(), noopEffect()]),
    ];
    const faction = makeFaction({ food: 50, tech: 5, pop: 12 });
    const player = makePlayer({
      research: 7,
      skills: {
        house: true,
        mill: false,
        scout: false,
        mitosis: 1,
        houseTier: 1,
        scoutTier: 0,
      },
      unlockedTools: new Set(['survey']),
    });
    const drawnIds = new Set<string>(['x']);

    const beforeCards = cards.map((c) => ({ ...c, options: c.options.map((o) => ({ ...o })) }));
    const beforeFaction = { ...faction };
    const beforePlayer = {
      research: player.research,
      skills: { ...player.skills },
      unlockedTools: new Set(player.unlockedTools),
    };
    const beforeDrawnIds = new Set(drawnIds);

    resolveCardChoice(cards, 'a', 0, faction, player, drawnIds);

    expect(cards).toEqual(beforeCards);
    expect(faction).toEqual(beforeFaction);
    expect(player.research).toBe(beforePlayer.research);
    expect(player.skills).toEqual(beforePlayer.skills);
    expect(player.unlockedTools).toEqual(beforePlayer.unlockedTools);
    expect(drawnIds).toEqual(beforeDrawnIds);
  });
});
