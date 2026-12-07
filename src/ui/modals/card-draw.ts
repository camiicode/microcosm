// P065 — the 3-card draw overlay.
//
// The dealer exposes three cards and starts a 60 s bar. Picking one
// closes the overlay; letting the bar drain auto-picks a random card
// with a flash, a 200 ms shake and an AUTO badge. The timer lives
// here as a countdown driven by the caller (the render loop), so a
// paused game freezes it without any extra bookkeeping.

import type { WorldEventCard } from '../../cards/events';
import { CHOICE_WINDOW_MS } from '../../cards/scheduler';

const OVERLAY_ID = 'card-draw-overlay';

export interface CardDrawOptions {
  cards: readonly WorldEventCard[];
  /** Called once, with the card kept and whether it was auto-picked. */
  onPick: (cardId: string, auto: boolean) => void;
  /** Auto-pick stream; seeded in the game, injectable in tests. */
  rng?: () => number;
  /** When this returns true the 60 s bar does not advance. */
  isPaused?: () => boolean;
}

interface Session {
  options: CardDrawOptions;
  remainingMs: number;
  chosenId: string | null;
  timers: number[];
}

let session: Session | null = null;
let overlay: HTMLElement | null = null;
let barFill: HTMLElement | null = null;

export function isCardDrawOpen(): boolean {
  return session !== null;
}

/** Milliseconds left in the current choice window (0 when closed). */
export function cardDrawRemainingMs(): number {
  return session?.remainingMs ?? 0;
}

/** Cards currently offered (empty when closed). */
export function shownCards(): readonly WorldEventCard[] {
  return session?.options.cards ?? [];
}

export function closeCardDraw(): void {
  if (session) {
    for (const id of session.timers) window.clearTimeout(id);
  }
  session = null;
  barFill = null;
  overlay?.remove();
  overlay = null;
}

function clearBar(): void {
  if (!barFill || !session) return;
  const ratio = session.remainingMs / CHOICE_WINDOW_MS;
  barFill.style.width = `${Math.max(0, Math.min(1, ratio)) * 100}%`;
}

function finish(cardId: string, auto: boolean): void {
  if (!session) return;
  const onPick = session.options.onPick;
  closeCardDraw();
  onPick(cardId, auto);
}

/** Show the overlay. Replaces any overlay already open. */
export function openCardDraw(options: CardDrawOptions): void {
  closeCardDraw();

  const root = document.createElement('div');
  root.className = 'card-draw-overlay';
  root.id = OVERLAY_ID;

  const box = document.createElement('div');
  box.className = 'card-draw-box';

  const title = document.createElement('h2');
  title.className = 'card-draw-title';
  title.textContent = 'El repartidor impone tres cartas';

  const note = document.createElement('p');
  note.className = 'card-draw-note';
  note.textContent = 'Sesenta segundos para quedarse con una. Si no eliges, la placa elige por ti.';

  const bar = document.createElement('div');
  bar.className = 'card-choice-bar';
  const fill = document.createElement('div');
  fill.className = 'card-choice-bar-fill';
  bar.appendChild(fill);

  const grid = document.createElement('div');
  grid.className = 'card-draw-grid';

  for (const card of options.cards) {
    const el = document.createElement('div');
    el.className = `draw-card is-${card.polarity}`;
    el.dataset.cardId = card.id;

    const badge = document.createElement('span');
    badge.className = 'draw-card-auto';
    badge.textContent = 'AUTO';
    badge.hidden = true;

    const cardTitle = document.createElement('h3');
    cardTitle.className = 'draw-card-title';
    cardTitle.textContent = card.title;

    const body = document.createElement('p');
    body.className = 'draw-card-body';
    body.textContent = card.body;

    const hint = document.createElement('span');
    hint.className = 'draw-card-hint';
    hint.textContent =
      card.polarity === 'positive' ? 'el plato respira' : 'el plato se hiere';

    const btn = document.createElement('button');
    btn.className = 'draw-card-pick';
    btn.type = 'button';
    btn.dataset.action = 'pick';
    btn.dataset.cardId = card.id;
    btn.textContent = 'Elegir';
    btn.addEventListener('click', () => {
      if (!session || session.chosenId !== null) return;
      finish(card.id, false);
    });

    el.appendChild(badge);
    el.appendChild(cardTitle);
    el.appendChild(body);
    el.appendChild(hint);
    el.appendChild(btn);
    grid.appendChild(el);
  }

  box.appendChild(title);
  box.appendChild(note);
  box.appendChild(bar);
  box.appendChild(grid);
  root.appendChild(box);
  document.body.appendChild(root);

  overlay = root;
  barFill = fill;
  session = {
    options,
    remainingMs: CHOICE_WINDOW_MS,
    chosenId: null,
    timers: [],
  };
  clearBar();
}

function autoPick(): void {
  if (!session || session.chosenId !== null) return;
  const cards = session.options.cards;
  if (cards.length === 0) return;
  const rng = session.options.rng ?? Math.random;
  const index = Math.min(cards.length - 1, Math.floor(rng() * cards.length));
  const chosen = cards[index];
  if (!chosen) return;

  session.chosenId = chosen.id;

  const el = overlay?.querySelector<HTMLElement>(
    `.draw-card[data-card-id="${chosen.id}"]`,
  );
  if (el) {
    const badge = el.querySelector<HTMLElement>('.draw-card-auto');
    if (badge) badge.hidden = false;
    el.classList.add('is-flash');
    const shake = window.setTimeout(() => el.classList.add('is-shake'), 200);
    session.timers.push(shake);
  }
  const close = window.setTimeout(() => finish(chosen.id, true), 700);
  session.timers.push(close);
}

/** Advance the choice window by `dtMs` of real time. No-op when the
 *  overlay is closed, already auto-picking, or the game is paused. */
export function tickCardDraw(dtMs: number): void {
  if (!session) return;
  if (session.chosenId !== null) return;
  if (session.options.isPaused?.() === true) return;
  if (dtMs <= 0) return;

  session.remainingMs = Math.max(0, session.remainingMs - dtMs);
  clearBar();

  if (session.remainingMs <= 0) autoPick();
}
