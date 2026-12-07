import { beforeEach, afterEach, describe, it, expect, vi } from 'vitest';
import {
  SLOT_COUNT,
  SLOT_KEY_PREFIX,
  ACTIVE_SLOT_KEY,
  buildSaveFile,
  deleteSlot,
  getActiveSlot,
  getSlotName,
  listSlots,
  loadSlot,
  migrateLegacySave,
  readSlot,
  setActiveSlot,
  writeSlot,
} from '../../../core/save';
import { SAVE_KEY } from '../../../core/config';
import type { GameState, SaveRuntime } from '../../../core/state';

// Node environment (vite.config.ts sets environment: 'node'), so the
// browser localStorage global is stubbed the same way save.test.ts
// does it.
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
  keys(): string[] {
    return Array.from(this.store.keys());
  }
}

function makeWorld() {
  return {
    W: 4,
    H: 4,
    seed: 7,
    age: 120,
    ageYears: 12,
    tiles: Array.from({ length: 16 }, () => ({
      t: 'GRASS' as const,
      food: 5,
      degradation: 0,
      fertile: true,
    })),
  };
}

function makeState(): GameState {
  return {
    world: makeWorld(),
    entities: [
      {
        id: 1, x: 1, y: 1, tx: null, ty: null, homeX: 1, homeY: 1, faction: 1,
        hp: 10, maxHp: 10, hunger: 0, age: 2, maxAgeYears: 60,
        lastBirthYear: 0, nextBirthYear: 0, childrenCount: 0,
        state: 'WANDER', aiCd: 0, target: null, speed: 1.5, carriedFood: 0,
      },
    ],
    factions: [],
    settlements: [],
    player: {
      research: 0,
      skills: { house: false, mill: false, scout: false, mitosis: 0, houseTier: 0, scoutTier: 0 },
      unlockedTools: new Set<string>(),
    },
    speedIndex: 1,
    nextEntityId: 2,
    nextFactionId: 1,
    activeTool: 'inspect',
  };
}

const RUNTIME: SaveRuntime = {
  eraIndex: 0,
  simYear: 120,
  speedIndex: 1,
  cardDrawElapsedMs: 0,
};

function makeSaveFile() {
  return buildSaveFile(makeState(), RUNTIME);
}

describe('save slots', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', new MemoryStorage());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('starts with SLOT_COUNT empty slots and no active slot', () => {
    expect(SLOT_COUNT).toBe(5);
    const slots = listSlots();
    expect(slots).toHaveLength(SLOT_COUNT);
    expect(slots.every((meta) => meta === null)).toBe(true);
    expect(getActiveSlot()).toBeNull();
  });

  it('writes and reads a slot with its metadata', () => {
    const ok = writeSlot(2, makeSaveFile(), { name: '  Colonia  ', year: 12.6, population: 41.9 });
    expect(ok).toBe(true);

    const record = readSlot(2);
    expect(record).not.toBeNull();
    expect(record?.meta.slot).toBe(2);
    expect(record?.meta.name).toBe('Colonia');
    expect(record?.meta.year).toBe(12);
    expect(record?.meta.population).toBe(41);
    expect(typeof record?.meta.updatedAt).toBe('string');
    expect(record?.save).not.toBeNull();

    expect(listSlots()[2]?.name).toBe('Colonia');
    expect(getSlotName(2)).toBe('Colonia');
  });

  it('replaces the metadata name when a slot is overwritten (P064-fix)', () => {
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date('2026-01-01T00:00:00.000Z'));
      writeSlot(0, makeSaveFile(), { name: 'A', year: 10, population: 3 });
      const firstUpdatedAt = readSlot(0)?.meta.updatedAt as string;

      vi.setSystemTime(new Date('2026-01-01T00:00:05.000Z'));
      const second = makeSaveFile();
      second.world = { ...second.world, ageYears: 22 };
      writeSlot(0, second, { name: 'B', year: 22, population: 17 });

      const meta = listSlots()[0];
      expect(meta?.name).toBe('B');
      expect(meta?.year).toBe(22);
      expect(meta?.population).toBe(17);
      // The timestamp always moves forward on a rewrite.
      expect(Date.parse(meta?.updatedAt as string))
        .toBeGreaterThan(Date.parse(firstUpdatedAt));
      expect(meta?.updatedAt).toBe('2026-01-01T00:00:05.000Z');
      // The payload is the newer one too.
      expect(readSlot(0)?.save?.world.ageYears).toBe(22);
    } finally {
      vi.useRealTimers();
    }
  });

  it('stores a named slot with no payload (not played yet)', () => {
    writeSlot(0, null, { name: 'Placa 1', year: 0, population: 0 });

    expect(listSlots()[0]?.name).toBe('Placa 1');
    expect(readSlot(0)?.save).toBeNull();
    expect(loadSlot(0)).toBeNull();
  });

  it('round-trips a slot payload into a playable game', () => {
    writeSlot(1, makeSaveFile(), { name: 'Norte', year: 120, population: 1 });

    const loaded = loadSlot(1);
    expect(loaded).not.toBeNull();
    expect(loaded?.state.world.seed).toBe(7);
    expect(loaded?.state.entities).toHaveLength(1);
    expect(loaded?.runtime?.simYear).toBe(120);
  });

  it('falls back to a generated name when the name is blank', () => {
    writeSlot(3, null, { name: '   ', year: 0, population: 0 });
    expect(readSlot(3)?.meta.name).toBe('Placa 4');
  });

  it('ignores out-of-range slot indices', () => {
    expect(writeSlot(-1, null, { name: 'x', year: 0, population: 0 })).toBe(false);
    expect(writeSlot(SLOT_COUNT, null, { name: 'x', year: 0, population: 0 })).toBe(false);
    expect(readSlot(SLOT_COUNT)).toBeNull();
    expect(setActiveSlot(9)).toBe(false);
    expect(getActiveSlot()).toBeNull();
  });

  it('deletes a slot and clears the active pointer when it pointed there', () => {
    writeSlot(0, makeSaveFile(), { name: 'Uno', year: 1, population: 1 });
    writeSlot(1, makeSaveFile(), { name: 'Dos', year: 2, population: 2 });
    setActiveSlot(1);

    deleteSlot(1);
    expect(readSlot(1)).toBeNull();
    expect(getActiveSlot()).toBeNull();
    // Deleting a slot that is not active leaves the pointer alone.
    setActiveSlot(0);
    deleteSlot(1);
    expect(getActiveSlot()).toBe(0);
  });

  it('quarantines a corrupt slot and reports it as empty', () => {
    localStorage.setItem(SLOT_KEY_PREFIX + '2', '{broken');
    localStorage.setItem(ACTIVE_SLOT_KEY, '2');

    expect(readSlot(2)).toBeNull();
    expect(listSlots()[2]).toBeNull();
    expect(localStorage.getItem(SLOT_KEY_PREFIX + '2')).toBeNull();

    const storage = localStorage as unknown as MemoryStorage;
    const quarantined = storage.keys().filter((k) => k.startsWith(`${SLOT_KEY_PREFIX}2:corrupt-`));
    expect(quarantined).toHaveLength(1);
    expect(localStorage.getItem(quarantined[0] as string)).toBe('{broken');
  });

  it('quarantines a payload whose metadata is malformed', () => {
    localStorage.setItem(SLOT_KEY_PREFIX + '4', JSON.stringify({ version: 1, meta: { name: 'x' }, save: null }));
    expect(readSlot(4)).toBeNull();
  });
});

describe('compact slot encoding', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', new MemoryStorage());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('round-trips terrain, fertility and food through the encoding', () => {
    const state = makeState();
    state.world = {
      ...makeWorld(),
      tiles: Array.from({ length: 16 }, (_, i) => ({
        t: (i < 8 ? 'WATER' : 'FOREST') as 'WATER' | 'FOREST',
        food: i < 8 ? 0 : 12,
        degradation: 0,
        fertile: i >= 8,
      })),
    };
    writeSlot(0, buildSaveFile(state, RUNTIME), { name: 'Encoded', year: 1, population: 1 });

    const tiles = readSlot(0)?.save?.world.tiles;
    expect(tiles).toHaveLength(16);
    expect(tiles?.[0]?.t).toBe('WATER');
    expect(tiles?.[0]?.fertile).toBe(false);
    expect(tiles?.[7]?.t).toBe('WATER');
    expect(tiles?.[8]?.t).toBe('FOREST');
    expect(tiles?.[8]?.fertile).toBe(true);
    expect(tiles?.[8]?.food).toBe(12);
  });

  it('stores a flat world in far fewer bytes than the raw JSON tiles', () => {
    const flat = Array.from({ length: 10_000 }, () => ({
      t: 'WATER' as const, food: 0, degradation: 0, fertile: false,
    }));
    const state = makeState();
    state.world = { ...makeWorld(), W: 100, H: 100, tiles: flat };

    writeSlot(0, buildSaveFile(state, RUNTIME), { name: 'Plano', year: 0, population: 0 });

    const raw = localStorage.getItem(SLOT_KEY_PREFIX + '0') as string;
    const rawJsonTiles = JSON.stringify(flat).length;
    expect(raw.length).toBeLessThan(rawJsonTiles / 20);
  });

  it('still reads a slot written with a raw tile array', () => {
    const legacySlot = {
      version: 1,
      meta: { slot: 0, name: 'Viejo', year: 1, population: 1, updatedAt: new Date().toISOString() },
      save: buildSaveFile(makeState(), RUNTIME),
    };
    localStorage.setItem(SLOT_KEY_PREFIX + '0', JSON.stringify(legacySlot));

    const loaded = loadSlot(0);
    expect(loaded?.state.world.tiles).toHaveLength(16);
    expect(loaded?.state.world.seed).toBe(7);
  });
});

describe('legacy save migration', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', new MemoryStorage());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('moves microcosm_v1 into slot 0 as "Placa 1" and activates it', () => {
    localStorage.setItem(SAVE_KEY, JSON.stringify(makeSaveFile()));

    expect(migrateLegacySave()).toBe(true);

    const record = readSlot(0);
    expect(record?.meta.name).toBe('Placa 1');
    expect(record?.meta.year).toBe(120);
    expect(record?.meta.population).toBe(1);
    expect(loadSlot(0)?.state.world.seed).toBe(7);
    expect(getActiveSlot()).toBe(0);
    expect(localStorage.getItem(SAVE_KEY)).toBeNull();
  });

  it('does nothing when no legacy key exists', () => {
    expect(migrateLegacySave()).toBe(false);
    expect(listSlots().every((meta) => meta === null)).toBe(true);
  });

  it('does nothing when a slot already has data', () => {
    writeSlot(1, null, { name: 'Mía', year: 3, population: 4 });
    localStorage.setItem(SAVE_KEY, JSON.stringify(makeSaveFile()));

    expect(migrateLegacySave()).toBe(false);
    expect(readSlot(0)).toBeNull();
    expect(readSlot(1)?.meta.name).toBe('Mía');
    // The stale legacy payload is left in place, not deleted.
    expect(localStorage.getItem(SAVE_KEY)).not.toBeNull();
  });

  it('quarantines a corrupt legacy payload instead of losing it', () => {
    localStorage.setItem(SAVE_KEY, '{nope');

    expect(migrateLegacySave()).toBe(false);
    expect(listSlots().every((meta) => meta === null)).toBe(true);
    expect(localStorage.getItem(SAVE_KEY)).toBeNull();

    const storage = localStorage as unknown as MemoryStorage;
    const quarantined = storage.keys().filter((k) => k.startsWith(`${SAVE_KEY}:corrupt-`));
    expect(quarantined).toHaveLength(1);
    expect(localStorage.getItem(quarantined[0] as string)).toBe('{nope');
  });

  it('only migrates once', () => {
    localStorage.setItem(SAVE_KEY, JSON.stringify(makeSaveFile()));
    expect(migrateLegacySave()).toBe(true);
    expect(migrateLegacySave()).toBe(false);
  });
});
