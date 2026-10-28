import type { Card } from './definitions';
import type { Faction, Player } from '../core/state';
import { applyCardEffect } from './effects';

export interface SelectionResult {
  applied: boolean;
  foodDelta: number;
  rpDelta: number;
  discardedIds: string[];
  reason: string | null;
}

export function resolveCardChoice(
  cards: readonly Card[],
  cardId: string,
  optionIndex: number,
  faction: Faction,
  player: Player | undefined,
  drawnIds: ReadonlySet<string>,
): SelectionResult {
  const card = cards.find((c) => c.id === cardId);
  if (!card) {
    return {
      applied: false,
      foodDelta: 0,
      rpDelta: 0,
      discardedIds: [],
      reason: 'card-not-found',
    };
  }

  const option = card.options[optionIndex];
  if (!option) {
    return {
      applied: false,
      foodDelta: 0,
      rpDelta: 0,
      discardedIds: [],
      reason: 'option-not-found',
    };
  }

  const effectResult = applyCardEffect(option.effect, faction, player);

  const discardedIds: string[] = [];
  for (const c of cards) {
    if (!drawnIds.has(c.id)) {
      discardedIds.push(c.id);
    }
  }

  return {
    applied: effectResult.applied,
    foodDelta: effectResult.foodDelta,
    rpDelta: effectResult.rpDelta,
    discardedIds,
    reason: effectResult.reason,
  };
}
