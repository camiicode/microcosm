import type {
  Entity, Faction, GameState, SaveEntity, SaveFile, SaveRuntime,
  Settlement, Tile, ToolId, WorldState,
} from './state';
import { SAVE_KEY } from './config';

/** Key under which an unreadable save is preserved for later
 *  inspection instead of being silently overwritten. */
const CORRUPT_SAVE_KEY = SAVE_KEY + '_corrupt';

// --- SLOTS (P064) --------------------------------------------
// The single `microcosm_v1` key is replaced by a fixed set of named
// slots plus an "active slot" pointer. The serialized Save payload
// itself is unchanged: each slot stores { version, meta, save }.

/** Number of save slots offered by the main menu. */
export const SLOT_COUNT = 5;

/** Prefix of the per-slot storage key: `microcosm:slot:0` .. `:4`. */
export const SLOT_KEY_PREFIX = 'microcosm:slot:';

/** Storage key holding the last-played slot index (0..SLOT_COUNT-1). */
export const ACTIVE_SLOT_KEY = 'microcosm:activeSlot';

/** Reserved for a future player profile; written by nothing yet. */
export const PROFILE_KEY = 'microcosm:profile';

/** Metadata shown in the slot list. `slot` is the index, `name` the
 *  player-chosen plate name, `year`/`population` a snapshot of the
 *  run taken when the slot was last written. */
export interface SlotMeta {
  slot: number;
  name: string;
  year: number;
  population: number;
  updatedAt: string;
}

/** What callers provide when writing a slot; the rest is derived. */
export interface SlotMetaInput {
  name: string;
  year: number;
  population: number;
}

/** A decoded slot: metadata plus the raw Save payload (null for a
 *  slot that was created (named) but never written yet). */
export interface SlotRecord {
  meta: SlotMeta;
  save: SaveFile | null;
}

/** A world as stored inside a slot: the tile grid is replaced by a
 *  compact run-length encoded string (see encodeTiles). */
type StoredWorld = Omit<WorldState, 'tiles'> & {
  tiles?: Tile[];
  tilesB64?: string;
};

type StoredSave = Omit<SaveFile, 'world'> & { world: StoredWorld };

/** On-disk shape of one slot. */
interface StoredSlot {
  version: 1;
  meta: SlotMeta;
  save: StoredSave | null;
}

/** Valid slot index → storage key, or null when out of range. */
function slotKey(slot: number): string | null {
  if (!Number.isInteger(slot) || slot < 0 || slot >= SLOT_COUNT) return null;
  return SLOT_KEY_PREFIX + slot;
}

// --- Compact tile encoding (P064) ---------------------------
// A raw SaveFile is ~14 MB for the 500×500 grid (250k tiles × ~55
// bytes of JSON), so one slot already fills most of the browser
// quota and 5 slots are impossible. The logical SaveFile shape is
// unchanged; only what sits in localStorage is encoded:
//   terrain id (3 bits) + fertile flag (1 bit) | food*2 | degradation
// into a 3-byte triple, run-length encoded (count, triple), base64.
// Food is stored at 0.5 resolution (cap is 80) and degradation as a
// whole number (cap is 100): neither is gameplay-visible.

const TERRAIN_CODES: readonly Tile['t'][] = [
  'WATER', 'SAND', 'GRASS', 'FOREST', 'MOUNTAIN', 'SNOW', 'ICE',
];

function bytesToBase64(bytes: number[]): string {
  let binary = '';
  const CHUNK = 8192;
  for (let i = 0; i < bytes.length; i += CHUNK) {
    binary += String.fromCharCode(...bytes.slice(i, i + CHUNK));
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
  return out;
}

/** Run-length encode a tile grid into a base64 string. */
export function encodeTiles(tiles: Tile[]): string {
  const bytes: number[] = [];
  let prevA = -1;
  let prevB = -1;
  let prevC = -1;
  let run = 0;

  const flush = (): void => {
    let left = run;
    while (left > 0) {
      const n = Math.min(255, left);
      bytes.push(n, prevA, prevB, prevC);
      left -= n;
    }
    run = 0;
  };

  for (const tile of tiles) {
    const terrainIdx = TERRAIN_CODES.indexOf(tile.t);
    const a = (terrainIdx < 0 ? 0 : terrainIdx) | (tile.fertile ? 0x80 : 0);
    const b = Math.max(0, Math.min(255, Math.round((tile.food ?? 0) * 2)));
    const c = Math.max(0, Math.min(255, Math.round(tile.degradation ?? 0)));
    if (a === prevA && b === prevB && c === prevC) {
      run++;
      continue;
    }
    if (run > 0) flush();
    prevA = a;
    prevB = b;
    prevC = c;
    run = 1;
  }
  if (run > 0) flush();
  return bytesToBase64(bytes);
}

/** Decode a grid written by encodeTiles back to exactly `count`
 *  tiles. Short input is padded with water so a truncated payload
 *  can never produce a ragged grid. */
export function decodeTiles(b64: string, count: number): Tile[] {
  const bytes = base64ToBytes(b64);
  const tiles: Tile[] = [];
  for (let i = 0; i + 3 < bytes.length && tiles.length < count; i += 4) {
    const n = bytes[i] ?? 0;
    const a = bytes[i + 1] ?? 0;
    const b = bytes[i + 2] ?? 0;
    const c = bytes[i + 3] ?? 0;
    const t = TERRAIN_CODES[a & 0x7f] ?? 'WATER';
    const fertile = (a & 0x80) !== 0;
    for (let k = 0; k < n && tiles.length < count; k++) {
      tiles.push({ t, food: b / 2, degradation: c, fertile });
    }
  }
  while (tiles.length < count) {
    tiles.push({ t: 'WATER', food: 0, degradation: 0, fertile: false });
  }
  return tiles;
}

function packSave(save: SaveFile): StoredSave {
  const { tiles, ...worldRest } = save.world;
  return { ...save, world: { ...worldRest, tilesB64: encodeTiles(tiles) } };
}

/** Accept both the compact slot form and a raw tile array (payloads
 *  written before the encoding existed). */
function unpackSave(stored: StoredSave): SaveFile | null {
  const world = stored.world;
  if (!world || typeof world !== 'object') return null;
  const count = (world.W ?? 0) * (world.H ?? 0);
  let tiles: Tile[] | null = null;
  if (Array.isArray(world.tiles)) {
    tiles = world.tiles;
  } else if (typeof world.tilesB64 === 'string' && count > 0) {
    tiles = decodeTiles(world.tilesB64, count);
  }
  if (!tiles) return null;
  const { tilesB64, ...worldRest } = world;
  void tilesB64;
  return { ...stored, world: { ...worldRest, tiles } } as SaveFile;
}

function isSlotMeta(value: unknown): value is SlotMeta {
  if (!value || typeof value !== 'object') return false;
  const m = value as Partial<SlotMeta>;
  return (
    typeof m.slot === 'number'
    && typeof m.name === 'string'
    && typeof m.year === 'number'
    && typeof m.population === 'number'
    && typeof m.updatedAt === 'string'
  );
}

/** Move an unreadable slot payload aside so it is never silently
 *  overwritten, and so the slot reads as empty. */
function quarantineSlot(slot: number, raw: string): void {
  try {
    localStorage.setItem(`${SLOT_KEY_PREFIX}${slot}:corrupt-${Date.now()}`, raw);
    localStorage.removeItem(SLOT_KEY_PREFIX + slot);
  } catch {
    // Best-effort: the slot is still reported as empty.
  }
}

/** The sections loadGame requires; every other field is optional
 *  and falls back to a default. */
interface ValidatedSave {
  world: WorldState;
  entities: SaveEntity[];
  factions: Faction[];
  settlements: Settlement[];
  player: {
    research: number;
    skills?: {
      house?: boolean;
      mill?: boolean;
      scout?: boolean;
      mitosis?: number;
      houseTier?: number;
      scoutTier?: number;
    };
    unlockedTools?: string[];
  };
  speedIndex?: number;
  activeTool?: ToolId;
  settlementMinPop?: number;
  researchPerCreature?: number;
  runtime?: SaveRuntime;
}

function isSaveLike(data: unknown): data is ValidatedSave {
  if (!data || typeof data !== 'object') return false;
  const d = data as Partial<SaveFile>;
  const world = d.world;
  return (
    !!world
    && typeof world.W === 'number'
    && typeof world.H === 'number'
    && Array.isArray(world.tiles)
    && typeof world.age === 'number'
    && Array.isArray(d.entities)
    && d.entities.every((e) => !!e && typeof e === 'object' && typeof e.id === 'number')
    && Array.isArray(d.factions)
    && Array.isArray(d.settlements)
    && !!d.player
    && typeof d.player.research === 'number'
  );
}

/** Serialize one entity, omitting its live `target` reference:
 *  a pointer into the entity graph that can be circular and that
 *  the AI re-acquires on the first tick after load. */
function serializeEntity(e: Entity): SaveEntity {
  return {
    id: e.id,
    x: e.x,
    y: e.y,
    tx: e.tx,
    ty: e.ty,
    faction: e.faction,
    hp: e.hp,
    maxHp: e.maxHp,
    hunger: e.hunger,
    age: e.age,
    maxAgeYears: e.maxAgeYears,
    lastBirthYear: e.lastBirthYear,
    nextBirthYear: e.nextBirthYear,
    childrenCount: e.childrenCount,
    state: e.state,
    aiCd: e.aiCd,
    speed: e.speed,
    homeX: e.homeX,
    homeY: e.homeY,
    carriedFood: e.carriedFood,
  };
}

/** Build the serialized Save payload for a live game. Shared by the
 *  legacy `saveGame()` and by the slot writer, so both paths persist
 *  exactly the same shape. */
export function buildSaveFile(state: GameState, runtime: SaveRuntime): SaveFile {
  return {
    version: 1,
    world: state.world,
    entities: state.entities.map(serializeEntity),
    factions: state.factions,
    settlements: state.settlements,
    player: {
      research: state.player.research,
      skills: state.player.skills,
      unlockedTools: [...state.player.unlockedTools],
    },
    speedIndex: runtime.speedIndex,
    activeTool: state.activeTool,
    settlementMinPop: state.settlementMinPop,
    researchPerCreature: state.researchPerCreature,
    runtime,
  };
}

export function saveGame(state: GameState, runtime: SaveRuntime): boolean {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(buildSaveFile(state, runtime)));
    return true;
  } catch (err) {
    console.warn('[save] could not write save:', err);
    return false;
  }
}

/** The result of a successful load: the game state plus the
 *  module-level runtime values stored alongside it. */
export interface LoadedGame {
  state: GameState;
  /** Null only for a save written before the runtime section
   *  existed; main.ts then derives what it can. */
  runtime: SaveRuntime | null;
}

/** Turn a parsed Save payload into a playable game, or null when it
 *  is not save-shaped. Shared by the legacy key and the slots. */
function hydrateSave(data: unknown): LoadedGame | null {
  if (!isSaveLike(data)) return null;
  return {
    state: {
      world: { ...data.world, ageYears: data.world.ageYears ?? 0 },
      entities: data.entities.map((e) => ({
        ...e,
        target: null,
        lastBirthYear: e.lastBirthYear ?? 0,
        nextBirthYear: e.nextBirthYear ?? 0,
        childrenCount: e.childrenCount ?? 0,
      })),
      factions: data.factions,
      settlements: data.settlements,
      player: {
        research: data.player.research,
        skills: {
          house: data.player.skills?.house ?? false,
          mill: data.player.skills?.mill ?? false,
          scout: data.player.skills?.scout ?? false,
          mitosis: data.player.skills?.mitosis ?? 0,
          // P059-a migration: old saves only had house: boolean.
          // Tier 1 = had house skill, 0 = did not.
          houseTier: data.player.skills?.houseTier ?? (data.player.skills?.house ? 1 : 0),
          scoutTier: data.player.skills?.scoutTier ?? 0,
        },
        unlockedTools: new Set(data.player.unlockedTools ?? []),
      },
      speedIndex: data.speedIndex ?? 1,
      nextEntityId: data.entities.reduce((max, e) => (e.id > max ? e.id : max), 0) + 1,
      nextFactionId: data.factions.reduce((max, f) => (f.id > max ? f.id : max), 0) + 1,
      activeTool: data.activeTool ?? 'inspect',
      settlementMinPop: data.settlementMinPop,
      researchPerCreature: data.researchPerCreature,
    },
    runtime: data.runtime ?? null,
  };
}

export function loadGame(): LoadedGame | null {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const loaded = hydrateSave(JSON.parse(raw) as unknown);
    if (!loaded) throw new Error('save payload is malformed');
    return loaded;
  } catch (err) {
    console.warn('[save] could not load; starting fresh:', err);
    if (raw !== null) {
      try {
        localStorage.setItem(CORRUPT_SAVE_KEY, raw);
      } catch {
        // Backup is best-effort; a fresh game still starts.
      }
    }
    return null;
  }
}

export function clearSave(): void {
  localStorage.removeItem(SAVE_KEY);
}

// --- Slot API (P064) -----------------------------------------

/** Read one slot without hydrating the game. Returns null when the
 *  slot is empty; a corrupt slot is quarantined and also reported
 *  as empty. */
export function readSlot(slot: number): SlotRecord | null {
  const key = slotKey(slot);
  if (!key) return null;
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredSlot>;
    if (!parsed || typeof parsed !== 'object' || !isSlotMeta(parsed.meta)) {
      quarantineSlot(slot, raw);
      return null;
    }
    if (!parsed.save || typeof parsed.save !== 'object') {
      return { meta: parsed.meta, save: null };
    }
    const save = unpackSave(parsed.save as StoredSave);
    if (!save) {
      quarantineSlot(slot, raw);
      return null;
    }
    return { meta: parsed.meta, save };
  } catch {
    if (raw !== null) quarantineSlot(slot, raw);
    return null;
  }
}

/** All SLOT_COUNT slots in order; null marks an empty (or corrupt)
 *  slot. */
export function listSlots(): (SlotMeta | null)[] {
  const out: (SlotMeta | null)[] = [];
  for (let slot = 0; slot < SLOT_COUNT; slot++) {
    out.push(readSlot(slot)?.meta ?? null);
  }
  return out;
}

/** Write a slot's metadata and payload. `save` may be null for a
 *  freshly created slot (named, not played yet). Returns false when
 *  the index is invalid or storage rejects the write. */
export function writeSlot(
  slot: number,
  save: SaveFile | null,
  meta: SlotMetaInput,
): boolean {
  const key = slotKey(slot);
  if (!key) return false;
  const name = meta.name.trim() || `Placa ${slot + 1}`;
  const payload: StoredSlot = {
    version: 1,
    meta: {
      slot,
      name,
      year: Math.max(0, Math.floor(meta.year)),
      population: Math.max(0, Math.floor(meta.population)),
      updatedAt: new Date().toISOString(),
    },
    save: save ? packSave(save) : null,
  };
  try {
    localStorage.setItem(key, JSON.stringify(payload));
    return true;
  } catch (err) {
    console.warn('[save] could not write slot', slot, err);
    return false;
  }
}

/** Remove one slot. Clears the active pointer when it pointed here. */
export function deleteSlot(slot: number): void {
  const key = slotKey(slot);
  if (!key) return;
  try {
    localStorage.removeItem(key);
    if (getActiveSlot() === slot) {
      localStorage.removeItem(ACTIVE_SLOT_KEY);
    }
  } catch (err) {
    console.warn('[save] could not delete slot', slot, err);
  }
}

/** The last-played slot index, or null when there is none. */
export function getActiveSlot(): number | null {
  try {
    const raw = localStorage.getItem(ACTIVE_SLOT_KEY);
    if (raw === null) return null;
    const n = Number(raw);
    return Number.isInteger(n) && n >= 0 && n < SLOT_COUNT ? n : null;
  } catch {
    return null;
  }
}

/** Point "Continuar" at a slot. Returns false for an invalid index. */
export function setActiveSlot(slot: number): boolean {
  if (slotKey(slot) === null) return false;
  try {
    localStorage.setItem(ACTIVE_SLOT_KEY, String(slot));
    return true;
  } catch (err) {
    console.warn('[save] could not set active slot', slot, err);
    return false;
  }
}

/** Hydrate one slot into a playable game. Null when the slot is
 *  empty or unreadable (unreadable slots are quarantined). */
export function loadSlot(slot: number): LoadedGame | null {
  const record = readSlot(slot);
  if (!record || !record.save) return null;
  return hydrateSave(record.save);
}

/** Name stored for a slot, or null. */
export function getSlotName(slot: number): string | null {
  return readSlot(slot)?.meta.name ?? null;
}

/** P054/P056 wrote one global `microcosm_v1` key. On first boot with
 *  no slot in use, move it to slot 0 as "Placa 1" and make it the
 *  active slot. A malformed legacy payload is quarantined next to
 *  the old key suffix instead of being lost.
 *
 *  Returns true when a migration actually happened. */
export function migrateLegacySave(): boolean {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(SAVE_KEY);
  } catch {
    return false;
  }
  if (!raw) return false;

  // Never clobber an existing slot: if any slot has data, the legacy
  // key is stale and is left where it is.
  const slotsInUse = listSlots().some((meta) => meta !== null);
  if (slotsInUse) return false;

  let data: unknown = null;
  try {
    data = JSON.parse(raw) as unknown;
  } catch {
    data = null;
  }

  if (!isSaveLike(data)) {
    try {
      localStorage.setItem(`${SAVE_KEY}:corrupt-${Date.now()}`, raw);
      localStorage.removeItem(SAVE_KEY);
    } catch {
      // Best-effort.
    }
    return false;
  }

  const year = Math.floor(data.runtime?.simYear ?? data.world.age ?? 0);
  const population = data.entities.length;
  const ok = writeSlot(0, data as unknown as SaveFile, {
    name: 'Placa 1',
    year,
    population,
  });
  if (!ok) return false;

  setActiveSlot(0);
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    // Best-effort: the slot already holds the run.
  }
  return true;
}
