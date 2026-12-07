import { CARDS, type Card } from './definitions';
import { WORLD_EVENTS } from './events';
import { mulberry32 } from '../core/rng';

const drawn = new Set<string>();

/** Result of a pure card draw operation.
 *  Does NOT mutate anything — the caller applies side effects.
 */
export interface DrawResult {
  card: Card | null;
  nextDrawn: Set<string>;
  reason: string | null;
}

/** Pure function: draw a card without side effects.
 *
 *  Takes a ReadonlySet of already-drawn card IDs and an RNG function.
 *  Returns the drawn card (or null if deck exhausted), the new set
 *  of drawn IDs, and a reason if no card was drawn.
 *
 *  Deterministic given the same drawn set and RNG function.
 */
export function drawCardPure(
  drawn: ReadonlySet<string>,
  rng: () => number,
): DrawResult {
  const remaining = CARDS.filter((c) => !drawn.has(c.id));
  if (remaining.length === 0) {
    return { card: null, nextDrawn: new Set(drawn), reason: 'empty-deck' };
  }
  const idx = Math.floor(rng() * remaining.length);
  const picked = remaining[idx];
  if (!picked) {
    return { card: null, nextDrawn: new Set(drawn), reason: 'empty-deck' };
  }
  const next = new Set(drawn);
  next.add(picked.id);
  return { card: picked, nextDrawn: next, reason: null };
}

/** Returns a random card not yet drawn in this run. Returns
 *  null when the deck is exhausted. */
export function drawCard(): Card | null {
  const r = drawCardPure(drawn, Math.random);
  if (!r.card) return null;
  drawn.clear();
  for (const id of r.nextDrawn) drawn.add(id);
  return r.card;
}

/** Pick 3 distinct cards for a decision modal.
 *
 *  The returned cards are NOT added to the global drawn set — they are
 *  committed only when the player resolves the modal via markDrawn().
 *  This keeps resolveCardChoice's discardedIds accurate (the shown cards
 *  are not yet in drawnIds when the modal opens).
 */
export function drawThree(): Card[] {
  const out: Card[] = [];
  const provisional = new Set<string>();
  for (let i = 0; i < 3; i++) {
    const remaining = CARDS.filter((c) => !drawn.has(c.id) && !provisional.has(c.id));
    if (remaining.length === 0) break;
    const idx = Math.floor(Math.random() * remaining.length);
    const picked = remaining[idx];
    if (!picked) break;
    provisional.add(picked.id);
    out.push(picked);
  }
  return out;
}

/** Mark the given card ids as drawn (for a decision modal).
 *  Idempotent: ids already in the drawn set are no-ops. */
export function markDrawn(ids: readonly string[]): void {
  for (const id of ids) drawn.add(id);
}

/** Current set of already-drawn card ids (for pure decision logic). */
export function getDrawnIds(): ReadonlySet<string> {
  return drawn;
}

/** Reset the deck (for a new run). */
export function resetDeck(): void {
  drawn.clear();
}

// --- P065: the per-run Deck of Decisions ---------------------
// The 30 world events (src/cards/events.ts) are shuffled once per run
// by the world seed. A chosen card leaves the deck for the rest of
// the run; the two it was offered with stay in, and the deck is never
// reshuffled. The state is a plain object so it can be saved and
// restored verbatim.

/** Size of the Deck of Decisions. */
export const DECK_SIZE = 30;

export interface DeckState {
  /** Seed used to shuffle this run's deck (the world seed). */
  seed: number;
  /** Card ids still available, in shuffled order. */
  remaining: string[];
}

/** Deterministic shuffle of every card id for `seed`. */
export function shuffleDeck(seed: number): string[] {
  const rng = mulberry32(seed);
  const ids = WORLD_EVENTS.map((card) => card.id);
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const a = ids[i];
    const b = ids[j];
    if (a === undefined || b === undefined) continue;
    ids[i] = b;
    ids[j] = a;
  }
  return ids;
}

/** A fresh, fully shuffled deck for a run. */
export function createDeckState(seed: number): DeckState {
  return { seed, remaining: shuffleDeck(seed) };
}

/** Rebuild a deck from a save: keeps the stored order and drops ids
 *  the build no longer knows. */
export function restoreDeckState(seed: number, remaining: readonly string[]): DeckState {
  const known = new Set(WORLD_EVENTS.map((card) => card.id));
  return { seed, remaining: remaining.filter((id) => known.has(id)) };
}

/** The top 3 cards of the shuffled deck (fewer when it runs out).
 *  Does NOT consume them: only the chosen card is removed, in
 *  `pickCard`. */
export function drawThreeFrom(deck: DeckState): string[] {
  return deck.remaining.slice(0, 3);
}

/** Remove one card from the deck. Ids not present are a no-op, so a
 *  card can never be picked twice. */
export function removeCard(deck: DeckState, cardId: string): DeckState {
  return {
    seed: deck.seed,
    remaining: deck.remaining.filter((id) => id !== cardId),
  };
}

/** The player (or the auto-pick) keeps one of the offered cards: it
 *  leaves the deck for the rest of the run. */
export function pickCard(deck: DeckState, cardId: string): DeckState {
  return removeCard(deck, cardId);
}
