import type { Entity } from '../core/state';

/** Configuration for reproduction eligibility. Values are
 *  passed in by the caller; this module has no config import
 *  so it stays testable without touching global state. */
export interface ReproConfig {
  hungerMax: number;
  hpMinFraction: number;
  minAge: number;
}

/** Returns null if the entity is eligible to reproduce, or a
 *  string naming the first check it fails. */
export function reproEligibility(
  e: Entity,
  cfg: ReproConfig,
): 'hunger' | 'hp' | 'age' | null {
  if (e.hunger > cfg.hungerMax) return 'hunger';
  if (e.hp < e.maxHp * cfg.hpMinFraction) return 'hp';
  if (e.age < cfg.minAge) return 'age';
  return null;
}
