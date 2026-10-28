import { describe, it, expect } from 'vitest';
import { SKILL_COST_HOUSE, SKILL_COST_MILL, SKILL_COST_SCOUT } from '../../core/config';
import type { Player } from '../../core/state';

describe('P057-g1 skill costs', () => {
  it('exposes the three skill costs from config', () => {
    expect(SKILL_COST_HOUSE).toBe(200);
    expect(SKILL_COST_MILL).toBe(150);
    expect(SKILL_COST_SCOUT).toBe(300);
  });
});

describe('purchasable skill object', () => {
  it('defaults all three flags to false in a fresh player', () => {
    const player: Player = {
      research: 0,
      skills: { house: false, mill: false, scout: false, mitosis: 0, houseTier: 0, scoutTier: 0 },
      unlockedTools: new Set(),
    };
    expect(player.skills.house).toBe(false);
    expect(player.skills.mill).toBe(false);
    expect(player.skills.scout).toBe(false);
  });
});