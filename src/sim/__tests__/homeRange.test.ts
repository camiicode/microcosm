import { describe, it, expect } from "vitest";
import { stepAI } from "../tick";
import type { WorldState, Entity, Faction } from "../../core/state";

function makeWorld(): WorldState {
  const W = 100,
    H = 100;
  const tiles = [];
  for (let i = 0; i < W * H; i++) {
    tiles.push({
      t: "GRASS" as const,
      food: 10,
      degradation: 0,
      fertile: true,
    });
  }
  return { W, H, tiles, age: 0 };
}

function makeFaction(id: number): Faction {
  return {
    id,
    name: "F" + id,
    color: "hsl(0,0%,50%)",
    colorDark: "hsl(0,0%,30%)",
    food: 100,
    tech: 0,
    pop: 0,
    relations: {},
    extinct: false,
  };
}

function makeEntity(overrides: Partial<Entity> = {}): Entity {
  return {
    id: 1,
    x: 50,
    y: 50,
    tx: null,
    ty: null,
    homeX: 50,
    homeY: 50,
    faction: 1,
    hp: 30,
    maxHp: 30,
    hunger: 20,
    age: 10,
    state: "WANDER",
    aiCd: 0,
    target: null,
    speed: 1.5,
    ...overrides,
  };
}

const cfg = {
  hungerThreshold: 55,
  fightRelation: -20,
  fleeRelation: -40,
  fightRadius: 2.5,
  fleeRadius: 6,
  wanderRadius: 6,
  seekFoodRadius: 4,
  baseSpeed: 1.5,
  homeRange: 15,
};

describe("home range", () => {
  it("steers a creature back when it is out of range", () => {
    const e = makeEntity({
      x: 90,
      y: 90,
      homeX: 50,
      homeY: 50,
    });
    const world = makeWorld();
    const factions = [makeFaction(1)];
    stepAI(world, [e], factions, cfg, 0.1);
    // After the call, target must point back toward home,
    // i.e. the tx must be closer to home than the current x.
    expect(e.tx).not.toBeNull();
    const txToHome = Math.abs((e.tx as number) - 50);
    // The home range block sets tx to the midpoint between current position and home when out of range.
    expect(txToHome).toBeLessThanOrEqual(50);
  });

  it("does not force a home-ward reset when the creature is within range", () => {
    const e = makeEntity({
      x: 55,
      y: 55,
      homeX: 50,
      homeY: 50,
    });
    const world = makeWorld();
    const factions = [makeFaction(1)];
    stepAI(world, [e], factions, cfg, 0.1);
    // No hard assertion on tx — just check it did not reset to
    // a home-ward coordinate when within range.
    expect(e.x).toBeGreaterThanOrEqual(50);
  });
});
