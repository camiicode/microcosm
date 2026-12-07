// P065 — the per-run Deck of Decisions.
import { describe, expect, it } from 'vitest';
import {
  DECK_SIZE,
  createDeckState,
  drawThreeFrom,
  pickCard,
  removeCard,
  restoreDeckState,
  shuffleDeck,
} from '../deck';
import { WORLD_EVENTS } from '../events';

describe('deck of decisions', () => {
  it('holds 30 events, 10 positive and 20 negative', () => {
    expect(DECK_SIZE).toBe(30);
    expect(WORLD_EVENTS).toHaveLength(30);
    expect(WORLD_EVENTS.filter((card) => card.polarity === 'positive')).toHaveLength(10);
    expect(WORLD_EVENTS.filter((card) => card.polarity === 'negative')).toHaveLength(20);
    expect(new Set(WORLD_EVENTS.map((card) => card.id)).size).toBe(30);
  });

  it('shuffles deterministically by seed', () => {
    const a = shuffleDeck(1234);
    const b = shuffleDeck(1234);
    expect(a).toEqual(b);
    expect(a).toHaveLength(30);
    expect(new Set(a).size).toBe(30);
    expect(a).not.toEqual(shuffleDeck(4321));
    expect([...a].sort()).toEqual([...b].sort());
  });

  it('draws three distinct cards without consuming them', () => {
    const deck = createDeckState(7);
    const hand = drawThreeFrom(deck);

    expect(hand).toHaveLength(3);
    expect(new Set(hand).size).toBe(3);
    expect(deck.remaining).toHaveLength(30);
    expect(hand).toEqual(deck.remaining.slice(0, 3));
  });

  it('removes the picked card and never offers it again', () => {
    let deck = createDeckState(11);
    const first = drawThreeFrom(deck)[0];
    expect(first).toBeDefined();

    deck = pickCard(deck, first as string);
    expect(deck.remaining).not.toContain(first);
    expect(deck.remaining).toHaveLength(29);

    // Whatever is offered next, the picked card is not in it.
    for (let round = 0; round < 8; round++) {
      const hand = drawThreeFrom(deck);
      expect(hand).not.toContain(first);
      const kept = hand[0];
      if (kept) deck = pickCard(deck, kept);
    }
    expect(deck.remaining).not.toContain(first);
  });

  it('cannot pick a card twice (remove is idempotent)', () => {
    const once = pickCard(createDeckState(3), 'p01');
    const twice = pickCard(once, 'p01');
    expect(twice.remaining).toEqual(once.remaining);
    expect(twice.remaining).not.toContain('p01');
    expect(removeCard(once, 'nope')).toEqual(once);
  });

  it('survives a save/load round trip', () => {
    let deck = createDeckState(99);
    const hand = drawThreeFrom(deck);
    deck = pickCard(deck, hand[0] as string);

    const persisted = JSON.parse(JSON.stringify(deck)) as typeof deck;
    const restored = restoreDeckState(persisted.seed, persisted.remaining);

    expect(restored).toEqual(deck);
    expect(drawThreeFrom(restored)).toEqual(drawThreeFrom(deck));
  });

  it('drops ids this build no longer knows when restoring', () => {
    const restored = restoreDeckState(1, ['p01', 'ghost', 'n20']);
    expect(restored.remaining).toEqual(['p01', 'n20']);
  });
});
