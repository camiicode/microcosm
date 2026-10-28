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
