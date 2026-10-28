import type { CardEffect } from './definitions';
import type { Player, Faction } from '../core/state';

export interface ApplyEffectResult {
  applied: boolean;
  foodDelta: number;
  rpDelta: number;
  reason: string | null;
}

/**
 * Pure function: returns only deltas, never mutates `faction` or `player`.
 *
 * `rp` effects require an active `player`. When `player` is undefined the
 * effect is considered not applied and returns `reason: 'no-player'`.
 */
export function applyCardEffect(
  effect: CardEffect,
  faction: Faction,
  player?: Player,
): ApplyEffectResult {
  // `faction` is accepted for future gating/caps but unused by the current
  // pure-additive semantics required by P061-a.
  void faction;

  if (effect.kind === 'food') {
    return { applied: true, foodDelta: effect.amount, rpDelta: 0, reason: null };
  }

  if (effect.kind === 'rp') {
    if (player === undefined) {
      return { applied: false, foodDelta: 0, rpDelta: 0, reason: 'no-player' };
    }
    return { applied: true, foodDelta: 0, rpDelta: effect.amount, reason: null };
  }

  // { kind: 'noop' }
  return { applied: false, foodDelta: 0, rpDelta: 0, reason: 'noop' };
}
