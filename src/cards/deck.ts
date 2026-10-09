import { CARDS, type Card } from './definitions';

const drawn = new Set<string>();

/** Returns a random card not yet drawn in this run. Returns
 *  null when the deck is exhausted. */
export function drawCard(): Card | null {
  const remaining = CARDS.filter((c) => !drawn.has(c.id));
  if (remaining.length === 0) return null;
  const idx = Math.floor(Math.random() * remaining.length);
  const picked = remaining[idx];
  if (!picked) return null;
  drawn.add(picked.id);
  return picked;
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
