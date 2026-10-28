import { describe, it, expect, beforeEach } from 'vitest';
import {
  drawCardPure,
  drawCard,
  drawThree,
  resetDeck,
} from './deck';
import { CARDS } from './definitions';

describe('T3: card draw', () => {
  describe('drawCardPure', () => {
    it('draws CARDS[0] when rng always returns 0 and deck is empty', () => {
      const emptySet = new Set<string>();
      const rng = () => 0;

      const result = drawCardPure(emptySet, rng);

      const firstCard = CARDS[0];
      if (!firstCard) throw new Error('CARDS[0] missing');
      expect(result.card).toBe(firstCard);
      expect(result.nextDrawn).toContain(firstCard.id);
      expect(result.reason).toBeNull();
    });

    it('returns null with reason=empty-deck when all cards are already drawn', () => {
      const allIds = new Set(CARDS.map((c) => c.id));
      const rng = () => 0;

      const result = drawCardPure(allIds, rng);

      expect(result.card).toBeNull();
      expect(result.reason).toBe('empty-deck');
      expect(result.nextDrawn).toEqual(allIds);
    });

    it('is deterministic with seeded rng', () => {
      const emptySet = new Set<string>();
      // Always return 0.5 → idx = floor(0.5 * remaining.length)
      const rng = () => 0.5;

      const first = drawCardPure(emptySet, rng);
      const second = drawCardPure(emptySet, rng);

      expect(first).toEqual(second);
    });

    it('does not mutate the input Set', () => {
      const drawn = new Set<string>();
      const rng = () => 0;

      drawCardPure(drawn, rng);

      expect(drawn.size).toBe(0);
    });

    it('is deterministic: same input+rng produces same output twice', () => {
      const drawn = new Set<string>();
      const rng = () => 0.37;

      const first = drawCardPure(drawn, rng);
      const second = drawCardPure(drawn, rng);

      expect(first).toEqual(second);
    });

    it('accumulates drawn IDs across calls', () => {
      const drawn = new Set<string>();
      const rng = () => 0;

      const first = drawCardPure(drawn, rng);
      const second = drawCardPure(first.nextDrawn, rng);

      expect(first.card).not.toBeNull();
      expect(second.card).not.toBeNull();
      expect(first.card?.id).not.toBe(second.card?.id);
      expect(second.nextDrawn).toContain(first.card?.id);
    });
  });

  describe('drawCard (wrapper)', () => {
    beforeEach(() => {
      resetDeck();
    });

    it('returns a non-null card when CARDS is non-empty', () => {
      const card = drawCard();

      expect(card).toBeDefined();
      expect(card).not.toBeNull();
      expect(card!.id).toBeDefined();
    });

    it('returns null after drawing CARDS.length cards (deck exhaustion)', () => {
      // Draw all cards
      for (let i = 0; i < CARDS.length; i++) {
        drawCard();
      }

      const exhausted = drawCard();

      expect(exhausted).toBeNull();
    });

    it('returns Card | null type (compile-time check via usage)', () => {
      const card = drawCard();

      // Type guard: card is Card | null
      if (card !== null) {
        expect(card.id).toBeDefined();
        expect(card.title).toBeDefined();
        expect(card.body).toBeDefined();
        expect(card.options).toHaveLength(3);
      }
    });
  });

  describe('drawThree', () => {
    beforeEach(() => {
      resetDeck();
    });

    it('returns an array of up to 3 cards', () => {
      const cards = drawThree();

      expect(Array.isArray(cards)).toBe(true);
      expect(cards.length).toBeLessThanOrEqual(3);
      expect(cards.length).toBeGreaterThan(0);
    });

    it('returns distinct cards', () => {
      const cards = drawThree();

      const ids = cards.map((c) => c.id);
      const uniqueIds = new Set(ids);

      expect(ids.length).toBe(uniqueIds.size);
    });
  });

  describe('resetDeck', () => {
    beforeEach(() => {
      resetDeck();
    });

    it('allows drawing after reset', () => {
      // Draw one card
      drawCard();

      // Reset
      resetDeck();

      // Should be able to draw again
      const card = drawCard();

      expect(card).not.toBeNull();
    });
  });
});
