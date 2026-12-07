// @vitest-environment jsdom
//
// P065 — the 3-card overlay: three cards, a 60 s bar, manual pick,
// auto-pick with flash/shake/AUTO, and the freeze while paused.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  cardDrawRemainingMs,
  closeCardDraw,
  isCardDrawOpen,
  openCardDraw,
  tickCardDraw,
} from '../card-draw';
import { WORLD_EVENTS } from '../../../cards/events';
import { CHOICE_WINDOW_MS } from '../../../cards/scheduler';

const cards = WORLD_EVENTS.slice(0, 3);

function cardEl(id: string): HTMLElement {
  const el = document.querySelector<HTMLElement>(`.draw-card[data-card-id="${id}"]`);
  if (!el) throw new Error(`card not drawn: ${id}`);
  return el;
}

beforeEach(() => {
  document.body.innerHTML = '';
  closeCardDraw();
});

afterEach(() => {
  closeCardDraw();
  vi.useRealTimers();
});

describe('3-card draw overlay', () => {
  it('shows the three cards with their polarity', () => {
    openCardDraw({ cards, onPick: vi.fn() });

    expect(isCardDrawOpen()).toBe(true);
    expect(document.querySelectorAll('.draw-card')).toHaveLength(3);
    expect(cardEl(cards[0]!.id).classList.contains('is-positive')).toBe(true);
    expect(cardEl(cards[0]!.id).querySelector('.draw-card-hint')?.textContent)
      .toBe('el plato respira');
    expect(cardDrawRemainingMs()).toBe(CHOICE_WINDOW_MS);
  });

  it('keeps the card the player picks and closes', () => {
    const onPick = vi.fn();
    openCardDraw({ cards, onPick });

    cardEl(cards[1]!.id).querySelector<HTMLButtonElement>('.draw-card-pick')?.click();

    expect(onPick).toHaveBeenCalledTimes(1);
    expect(onPick).toHaveBeenCalledWith(cards[1]!.id, false);
    expect(isCardDrawOpen()).toBe(false);
    expect(document.getElementById('card-draw-overlay')).toBeNull();
  });

  it('auto-picks with flash, shake and an AUTO badge at 60 s', () => {
    vi.useFakeTimers();
    const onPick = vi.fn();
    openCardDraw({ cards, onPick, rng: () => 0 });

    tickCardDraw(CHOICE_WINDOW_MS - 1_000);
    expect(cardDrawRemainingMs()).toBe(1_000);
    expect(onPick).not.toHaveBeenCalled();

    tickCardDraw(1_000);
    const chosen = cardEl(cards[0]!.id);
    expect(chosen.classList.contains('is-flash')).toBe(true);
    const badge = chosen.querySelector<HTMLElement>('.draw-card-auto');
    expect(badge?.hidden).toBe(false);
    expect(badge?.textContent).toBe('AUTO');

    vi.advanceTimersByTime(200);
    expect(chosen.classList.contains('is-shake')).toBe(true);

    vi.advanceTimersByTime(500);
    expect(onPick).toHaveBeenCalledWith(cards[0]!.id, true);
    expect(isCardDrawOpen()).toBe(false);
  });

  it('freezes the 60 s bar while the game is paused', () => {
    let paused = true;
    const onPick = vi.fn();
    openCardDraw({ cards, onPick, isPaused: () => paused });

    tickCardDraw(120_000);
    expect(cardDrawRemainingMs()).toBe(CHOICE_WINDOW_MS);
    expect(onPick).not.toHaveBeenCalled();

    paused = false;
    tickCardDraw(1_000);
    expect(cardDrawRemainingMs()).toBe(CHOICE_WINDOW_MS - 1_000);
  });
});
