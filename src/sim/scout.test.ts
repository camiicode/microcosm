import { describe, it, expect } from 'vitest';
import {
  decideScoutMillFounding,
  type ScoutMillInput,
} from './scout';
import type { Tile } from '../core/state';

/** Create a basic fertile tile with the given food amount. */
function fertileTile(food: number): Tile {
  return {
    t: 'GRASS',
    food,
    degradation: 0,
    fertile: true,
  };
}

/** Create a non-fertile tile. */
function infertileTile(): Tile {
  return {
    t: 'GRASS',
    food: 0,
    degradation: 0,
    fertile: false,
  };
}

/** Build a 50x50 world filled with the given tile. */
function makeWorld(tile: Tile): { tiles: Tile[]; W: number; H: number } {
  const W = 50;
  const H = 50;
  return {
    tiles: Array.from({ length: W * H }, () => tile),
    W,
    H,
  };
}

/** Minimal scout input subset for the pure function. */
function makeScout(x: number, y: number, faction: number): ScoutMillInput['scout'] {
  return { x, y, faction };
}

/** Minimal settlement input subset for the pure function. */
function makeSettlement(x: number, y: number, faction: number): ScoutMillInput['settlements'][number] {
  return { x, y, faction };
}

describe('T2: scout mill founding', () => {
  // Positive: scout in valid position + mill affordable → shouldFoundMill === true
  it('founds a mill when scout is far from settlements and tile is fertile with enough food', () => {
    const world = makeWorld(fertileTile(5));
    const scout = makeScout(25, 25, 1);
    const input: ScoutMillInput = {
      scout,
      settlements: [], // no settlements at all → distance is Infinity
      tiles: world.tiles,
      worldW: world.W,
      worldH: world.H,
      factionFood: 100, // plenty of food
    };

    const decision = decideScoutMillFounding(input);

    expect(decision.shouldFoundMill).toBe(true);
    // The scout is at (25, 25), scan radius is 4.
    // The scan loops dy from -4 to +4, then dx from -4 to +4.
    // First tile checked is (scx-4, scy-4) = (21, 21), which is fertile → accepted.
    expect(decision.targetTileX).toBe(21);
    expect(decision.targetTileY).toBe(21);
    expect(decision.reason).toBeNull();
  });

  // Negative — resource gate: insufficient stored resources → shouldFoundMill === false
  it('rejects when faction cannot afford the mill cost', () => {
    const world = makeWorld(fertileTile(5));
    const scout = makeScout(25, 25, 1);
    const input: ScoutMillInput = {
      scout,
      settlements: [],
      tiles: world.tiles,
      worldW: world.W,
      worldH: world.H,
      factionFood: 5, // less than MILL_COST (8)
    };

    const decision = decideScoutMillFounding(input);

    expect(decision.shouldFoundMill).toBe(false);
    expect(decision.targetTileX).toBeNull();
    expect(decision.targetTileY).toBeNull();
    expect(decision.reason).toContain('MILL_COST');
  });

  // Negative — proximity gate: mill already nearby → shouldFoundMill === false
  it('rejects when too close to a same-faction settlement', () => {
    const world = makeWorld(fertileTile(5));
    const scout = makeScout(25, 25, 1);
    // A settlement at distance 5 from the scout (well under SCOUT_FOUND_MIN_DISTANCE = 20)
    const settlements = [makeSettlement(25, 20, 1)];
    const input: ScoutMillInput = {
      scout,
      settlements,
      tiles: world.tiles,
      worldW: world.W,
      worldH: world.H,
      factionFood: 100,
    };

    const decision = decideScoutMillFounding(input);

    expect(decision.shouldFoundMill).toBe(false);
    expect(decision.targetTileX).toBeNull();
    expect(decision.targetTileY).toBeNull();
    expect(decision.reason).toContain('too close to settlement');
  });

  // Negative — proximity gate: different faction settlement doesn't block
  it('allows founding when near a different-faction settlement', () => {
    const world = makeWorld(fertileTile(5));
    const scout = makeScout(25, 25, 1);
    // A settlement of faction 2 at distance 5 — should NOT block faction 1 scout
    const settlements = [makeSettlement(25, 20, 2)];
    const input: ScoutMillInput = {
      scout,
      settlements,
      tiles: world.tiles,
      worldW: world.W,
      worldH: world.H,
      factionFood: 100,
    };

    const decision = decideScoutMillFounding(input);

    expect(decision.shouldFoundMill).toBe(true);
    // First qualifying tile in scan order: (21, 21)
    expect(decision.targetTileX).toBe(21);
    expect(decision.targetTileY).toBe(21);
  });

  // Edge case: exactly at the minimum distance threshold
  it('allows founding when exactly at SCOUT_FOUND_MIN_DISTANCE from a settlement', () => {
    const world = makeWorld(fertileTile(5));
    const scout = makeScout(25, 25, 1);
    // A settlement at exactly 20 tiles away (SCOUT_FOUND_MIN_DISTANCE)
    const settlements = [makeSettlement(25, 5, 1)]; // distance = 20
    const input: ScoutMillInput = {
      scout,
      settlements,
      tiles: world.tiles,
      worldW: world.W,
      worldH: world.H,
      factionFood: 100,
    };

    const decision = decideScoutMillFounding(input);

    // At exactly 20 tiles, the check is `nearestDist < SCOUT_FOUND_MIN_DISTANCE`
    // so 20 is NOT less than 20 → should allow
    expect(decision.shouldFoundMill).toBe(true);
  });

  // Edge case: just under the minimum distance threshold
  it('rejects when just under SCOUT_FOUND_MIN_DISTANCE from a settlement', () => {
    const world = makeWorld(fertileTile(5));
    const scout = makeScout(25, 25, 1);
    // A settlement at 19.9 tiles away
    const settlements = [makeSettlement(25, 5.1, 1)]; // distance ≈ 19.9
    const input: ScoutMillInput = {
      scout,
      settlements,
      tiles: world.tiles,
      worldW: world.W,
      worldH: world.H,
      factionFood: 100,
    };

    const decision = decideScoutMillFounding(input);

    expect(decision.shouldFoundMill).toBe(false);
    expect(decision.reason).toContain('too close to settlement');
  });

  // Negative — no fertile tile in scan radius
  it('rejects when no fertile tile with enough food exists in scan radius', () => {
    const world = makeWorld(infertileTile());
    const scout = makeScout(25, 25, 1);
    const input: ScoutMillInput = {
      scout,
      settlements: [],
      tiles: world.tiles,
      worldW: world.W,
      worldH: world.H,
      factionFood: 100,
    };

    const decision = decideScoutMillFounding(input);

    expect(decision.shouldFoundMill).toBe(false);
    expect(decision.targetTileX).toBeNull();
    expect(decision.targetTileY).toBeNull();
    expect(decision.reason).toContain('no fertile tile with food in scan radius');
  });

  // Negative — fertile tile but food below threshold
  it('rejects when fertile tile has food below SCOUT_FOUND_FOOD', () => {
    const world = makeWorld(fertileTile(0)); // food = 0, below SCOUT_FOUND_FOOD (1)
    const scout = makeScout(25, 25, 1);
    const input: ScoutMillInput = {
      scout,
      settlements: [],
      tiles: world.tiles,
      worldW: world.W,
      worldH: world.H,
      factionFood: 100,
    };

    const decision = decideScoutMillFounding(input);

    expect(decision.shouldFoundMill).toBe(false);
    expect(decision.reason).toContain('no fertile tile with food in scan radius');
  });

  // Determinism: call twice with same input → deep-equal outputs
  it('is deterministic: same input produces same output', () => {
    const world = makeWorld(fertileTile(5));
    const scout = makeScout(25, 25, 1);
    const input: ScoutMillInput = {
      scout,
      settlements: [],
      tiles: world.tiles,
      worldW: world.W,
      worldH: world.H,
      factionFood: 100,
    };

    const first = decideScoutMillFounding(input);
    const second = decideScoutMillFounding(input);

    expect(first).toEqual(second);
  });

  // Clamp edge cases: scout at map border → target stays within bounds
  it('handles scout at map origin (0, 0)', () => {
    const world = makeWorld(fertileTile(5));
    const scout = makeScout(0, 0, 1);
    const input: ScoutMillInput = {
      scout,
      settlements: [],
      tiles: world.tiles,
      worldW: world.W,
      worldH: world.H,
      factionFood: 100,
    };

    const decision = decideScoutMillFounding(input);

    expect(decision.shouldFoundMill).toBe(true);
    // Target should be within bounds: at (0, 0) since that's the scout position
    // and the tile there is fertile with enough food
    expect(decision.targetTileX).toBeGreaterThanOrEqual(0);
    expect(decision.targetTileY).toBeGreaterThanOrEqual(0);
    expect(decision.targetTileX).toBeLessThan(world.W);
    expect(decision.targetTileY).toBeLessThan(world.H);
  });

  // Clamp edge cases: scout at map border (max edge)
  it('handles scout at map max edge', () => {
    const world = makeWorld(fertileTile(5));
    const scout = makeScout(49, 49, 1); // max index for 50x50 world
    const input: ScoutMillInput = {
      scout,
      settlements: [],
      tiles: world.tiles,
      worldW: world.W,
      worldH: world.H,
      factionFood: 100,
    };

    const decision = decideScoutMillFounding(input);

    expect(decision.shouldFoundMill).toBe(true);
    // Target should be clamped to valid range
    expect(decision.targetTileX).toBeLessThan(world.W);
    expect(decision.targetTileY).toBeLessThan(world.H);
  });

  // Edge case: scout with negative coordinates (should not crash)
  it('handles scout with negative coordinates gracefully', () => {
    const world = makeWorld(fertileTile(5));
    const scout = makeScout(-5, -5, 1);
    const input: ScoutMillInput = {
      scout,
      settlements: [],
      tiles: world.tiles,
      worldW: world.W,
      worldH: world.H,
      factionFood: 100,
    };

    const decision = decideScoutMillFounding(input);

    // The scan starts at scx=-5, scy=-5 with radius 4.
    // Tiles checked: (-9,-9) to (-1,-1) — all negative indices, all skipped.
    // No fertile tile is found in the scan radius.
    expect(decision.shouldFoundMill).toBe(false);
    expect(decision.reason).toContain('no fertile tile with food in scan radius');
  });

  // Edge case: scout just inside the map border → finds tile at edge
  it('handles scout at (0, 0) and finds the tile there', () => {
    const world = makeWorld(fertileTile(5));
    const scout = makeScout(0, 0, 1);
    const input: ScoutMillInput = {
      scout,
      settlements: [],
      tiles: world.tiles,
      worldW: world.W,
      worldH: world.H,
      factionFood: 100,
    };

    const decision = decideScoutMillFounding(input);

    expect(decision.shouldFoundMill).toBe(true);
    // Scan from scx=0, scy=0 with radius 4.
    // First tile checked: (0-4, 0-4) = (-4, -4) — out of bounds, skipped.
    // Eventually reaches (0, 0) which is valid → accepted.
    // The scan will find (0, 0) after skipping all negative-index tiles.
    expect(decision.targetTileX).toBe(0);
    expect(decision.targetTileY).toBe(0);
  });

  // Edge case: scout at map max edge (49, 49) → finds tile at edge
  it('handles scout at map max edge', () => {
    const world = makeWorld(fertileTile(5));
    const scout = makeScout(49, 49, 1); // max index for 50x50 world
    const input: ScoutMillInput = {
      scout,
      settlements: [],
      tiles: world.tiles,
      worldW: world.W,
      worldH: world.H,
      factionFood: 100,
    };

    const decision = decideScoutMillFounding(input);

    expect(decision.shouldFoundMill).toBe(true);
    // First tile checked: (49-4, 49-4) = (45, 45), which is valid → accepted.
    expect(decision.targetTileX).toBe(45);
    expect(decision.targetTileY).toBe(45);
    expect(decision.targetTileX).toBeLessThan(world.W);
    expect(decision.targetTileY).toBeLessThan(world.H);
  });

  // Ensures the pure function never mutates its inputs
  it('does not mutate the input settlements array', () => {
    const world = makeWorld(fertileTile(5));
    const scout = makeScout(25, 25, 1);
    const settlements = [makeSettlement(100, 100, 1)]; // far away
    const input: ScoutMillInput = {
      scout,
      settlements,
      tiles: world.tiles,
      worldW: world.W,
      worldH: world.H,
      factionFood: 100,
    };

    decideScoutMillFounding(input);

    // The settlements array should be unchanged
    expect(input.settlements).toHaveLength(1);
    expect(input.settlements[0]).toEqual({ x: 100, y: 100, faction: 1 });
  });

  // Ensures the pure function never mutates the tiles array
  it('does not mutate the input tiles array', () => {
    const world = makeWorld(fertileTile(5));
    const centerIdx = 25 * 50 + 25;
    const originalTile = world.tiles[centerIdx];
    if (!originalTile) throw new Error('world tile missing');
    const originalFood = originalTile.food;
    const scout = makeScout(25, 25, 1);
    const input: ScoutMillInput = {
      scout,
      settlements: [],
      tiles: world.tiles,
      worldW: world.W,
      worldH: world.H,
      factionFood: 100,
    };

    decideScoutMillFounding(input);

    // The tiles array should be unchanged
    const afterTile = input.tiles[centerIdx];
    expect(afterTile).toBeDefined();
    expect(afterTile!.food).toBe(originalFood);
  });
});
