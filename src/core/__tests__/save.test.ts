import { beforeEach, afterEach, describe, it, expect, vi } from 'vitest';
import { saveGame, loadGame, clearSave } from '../save';
import { SAVE_KEY } from '../config';
import type { GameState, SaveRuntime } from '../state';

// Minimal localStorage shim for Node: vitest runs in a Node
// environment (vite.config.ts sets environment: 'node'), so no
// browser localStorage global exists. save.ts touches it
// directly, so we stub it rather than changing the source.
class MemoryStorage {
  private store = new Map<string, string>();
  getItem(key: string): string | null {
    return this.store.has(key) ? (this.store.get(key) as string) : null;
  }
  setItem(key: string, value: string): void {
    this.store.set(key, value);
  }
  removeItem(key: string): void {
    this.store.delete(key);
  }
  clear(): void {
    this.store.clear();
  }
  key(i: number): string | null {
    return Array.from(this.store.keys())[i] ?? null;
  }
  get length(): number {
    return this.store.size;
  }
}

const CORRUPT_KEY = SAVE_KEY + '_corrupt';

/** Hand-built world: 4x4 grass, no generateWorld() (heavyweight). */
function makeWorld() {
  return {
    W: 4,
    H: 4,
    seed: 42,
    age: 100,
    ageYears: 42,
    tiles: Array.from({ length: 16 }, () => ({
      t: 'GRASS' as const,
      food: 10,
      degradation: 0,
      fertile: true,
    })),
  };
}

/** A minimal GameState, typed strictly against GameState — no `any`. */
function makeState(): GameState {
  const entity: GameState['entities'][number] = {
    id: 1,
    x: 1,
    y: 1,
    tx: 2,
    ty: 2,
    homeX: 1,
    homeY: 1,
    faction: 1,
    hp: 30,
    maxHp: 30,    hunger: 50, age: 5, maxAgeYears: 70,
    state: 'WANDER',
    aiCd: 0,
    speed: 1.5,
    carriedFood: 0,
    lastBirthYear: 4,
    nextBirthYear: 7,
    childrenCount: 2,
    // Live pointer into the entity graph; must never survive the
    // save (it is stripped) and must revive as null on load.
    target: null,
  };
  // A self-reference proves serializeEntity drops `target`
  // outright: a circular pointer would throw on JSON.stringify.
  const selfTarget: GameState['entities'][number] = {
    ...entity,
    id: 2,
    x: 3,
    y: 3,
  };
  selfTarget.target = selfTarget;

  return {
    world: makeWorld(),
    entities: [entity, selfTarget],
    factions: [
      {
        id: 1,
        name: 'Primigenios',
        color: 'hsl(200,65%,55%)',
        colorDark: 'hsl(200,65%,30%)',
        food: 10,
        tech: 0,
        pop: 1,
        relations: { 2: -15 },
        extinct: false,
        homeX: 1,
        homeY: 1,
      },
    ],
    settlements: [
      {
        id: 1,
        x: 1,
        y: 1,
        faction: 1,
        pop: 1,
        createdAt: 0,
        kind: 'capital',
        storedFood: 0,
      },
    ],
    player: {
      research: 50,
      skills: { house: true, mill: false, scout: false, mitosis: 0, houseTier: 1, scoutTier: 0 },
      unlockedTools: new Set(['inspect', 't_grass']),
    },
    speedIndex: 1,
    nextEntityId: 3,
    nextFactionId: 2,
    activeTool: 'inspect',
  };
}

function makeRuntime(overrides: Partial<SaveRuntime> = {}): SaveRuntime {
  return {
    eraIndex: 0,
    simYear: 100,
    speedIndex: 1,
    cardDrawElapsedMs: 0,
    ...overrides,
  };
}

describe('save/load round-trip', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', new MemoryStorage());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('round-trips a minimal game state', () => {
    const ok = saveGame(makeState(), makeRuntime());
    expect(ok).toBe(true);

    const loaded = loadGame();
    expect(loaded).not.toBeNull();
    if (!loaded) return;

    const { state } = loaded;
    expect(state.world.seed).toBe(42);
    expect(state.world.age).toBe(100);
    expect(state.world.ageYears).toBe(42);
    expect(state.entities[0]?.lastBirthYear).toBe(4);
    expect(state.entities[0]?.nextBirthYear).toBe(7);
    expect(state.entities[0]?.childrenCount).toBe(2);
    expect(state.entities[1]?.lastBirthYear).toBe(4);
    expect(state.entities[1]?.nextBirthYear).toBe(7);
    expect(state.entities[1]?.childrenCount).toBe(2);
    expect(state.world.W).toBe(4);
    expect(state.world.H).toBe(4);
    expect(state.world.tiles).toHaveLength(16);
    expect(state.entities).toHaveLength(2);
    expect(state.factions).toHaveLength(1);
    expect(state.settlements).toHaveLength(1);
    expect(state.player.research).toBe(50);
    expect(state.player.unlockedTools).toBeInstanceOf(Set);
    expect(state.player.unlockedTools.size).toBe(2);
    expect(state.factions[0]?.relations[2]).toBe(-15);
    expect(state.settlements[0]?.kind).toBe('capital');
  });

  it('migrates older saves without reproduction fields or ageYears', () => {
    saveGame(makeState(), makeRuntime());
    const raw = localStorage.getItem(SAVE_KEY);
    expect(raw).not.toBeNull();
    if (!raw) return;

    const oldSave = JSON.parse(raw) as Record<string, unknown>;
    const oldWorld = oldSave.world as Record<string, unknown>;
    delete oldWorld.ageYears;
    const oldEntities = oldSave.entities as Array<Record<string, unknown>>;
    for (const entity of oldEntities) {
      delete entity.lastBirthYear;
      delete entity.nextBirthYear;
      delete entity.childrenCount;
    }
    localStorage.setItem(SAVE_KEY, JSON.stringify(oldSave));

    const loaded = loadGame();
    expect(loaded?.state.world.ageYears).toBe(0);
    expect(loaded?.state.entities[0]?.lastBirthYear).toBe(0);
    expect(loaded?.state.entities[0]?.nextBirthYear).toBe(0);
    expect(loaded?.state.entities[0]?.childrenCount).toBe(0);
  });

  it('restores entity.target as null even when the live entity points at itself', () => {
    // The second entity's target is itself — a circular reference
    // that only survives serialization because save.ts strips it.
    saveGame(makeState(), makeRuntime());

    const loaded = loadGame();
    expect(loaded).not.toBeNull();
    if (!loaded) return;

    for (const e of loaded.state.entities) {
      expect(e.target).toBeNull();
    }
  });

  it('restores unlockedTools as a Set with its entries', () => {
    saveGame(makeState(), makeRuntime());

    const loaded = loadGame();
    expect(loaded).not.toBeNull();
    if (!loaded) return;

    const tools = loaded.state.player.unlockedTools;
    expect(tools).toBeInstanceOf(Set);
    expect(tools.has('inspect')).toBe(true);
    expect(tools.has('t_grass')).toBe(true);
    expect(tools.size).toBe(2);
  });

  it('saves and loads the runtime section', () => {
    saveGame(makeState(), makeRuntime({ eraIndex: 3, simYear: 500, speedIndex: 2, cardDrawElapsedMs: 1234 }));

    const loaded = loadGame();
    expect(loaded).not.toBeNull();
    if (!loaded) return;

    expect(loaded.runtime).not.toBeNull();
    expect(loaded.runtime?.eraIndex).toBe(3);
    expect(loaded.runtime?.simYear).toBe(500);
    expect(loaded.runtime?.speedIndex).toBe(2);
    expect(loaded.runtime?.cardDrawElapsedMs).toBe(1234);
  });

  it('returns null when no save exists', () => {
    expect(localStorage.getItem(SAVE_KEY)).toBeNull();
    expect(loadGame()).toBeNull();
    // A missing save must not leave a corrupt-backup behind.
    expect(localStorage.getItem(CORRUPT_KEY)).toBeNull();
  });

  it('returns null and preserves the raw payload when the save is corrupt', () => {
    localStorage.setItem(SAVE_KEY, '{broken');

    expect(loadGame()).toBeNull();
    expect(localStorage.getItem(CORRUPT_KEY)).toBe('{broken');
  });

  it('rejects a well-formed JSON payload that is not save-shaped', () => {
    // Parses fine, but fails isSaveLike(): it is not a save file.
    const notASave = JSON.stringify({ hello: 'world', version: 1 });
    localStorage.setItem(SAVE_KEY, notASave);

    expect(loadGame()).toBeNull();
    expect(localStorage.getItem(CORRUPT_KEY)).toBe(notASave);
  });

  it('strips entity.target on write and preserves serialized fields verbatim', () => {
    saveGame(makeState(), makeRuntime());

    const raw = localStorage.getItem(SAVE_KEY);
    expect(raw).not.toBeNull();
    if (!raw) return;

    const parsed = JSON.parse(raw) as Record<string, unknown>;
    expect(parsed.version).toBe(1);

    const entities = parsed.entities as Array<Record<string, unknown>>;
    // target must never reach the wire — no key, not even null.
    for (const e of entities) {
      expect('target' in e).toBe(false);
    }
    expect(entities[0]?.seed).toBeUndefined();
    const world = parsed.world as Record<string, unknown>;
    expect(world.seed).toBe(42);

    // And the same payload loads back to an equivalent state.
    const loaded = loadGame();
    expect(loaded?.state.world.seed).toBe(42);
    expect(loaded?.state.entities).toHaveLength(entities.length);
  });

  it('clearSave removes the save so the next load starts fresh', () => {
    saveGame(makeState(), makeRuntime());
    expect(loadGame()).not.toBeNull();

    clearSave();

    expect(localStorage.getItem(SAVE_KEY)).toBeNull();
    expect(loadGame()).toBeNull();
  });
});
