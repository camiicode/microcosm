import { CARDS, type Card } from './definitions';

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

/** Pick 3 distinct cards for a decision modal. */
export function drawThree(): Card[] {
  const out: Card[] = [];
  for (let i = 0; i < 3; i++) {
    const c = drawCard();
    if (c) out.push(c);
  }
  return out;
}

/** Reset the deck (for a new run). */
export function resetDeck(): void {
  drawn.clear();
}
