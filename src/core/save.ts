import type {
  Entity, Faction, GameState, SaveEntity, SaveFile, SaveRuntime,
  Settlement, ToolId, WorldState,
} from './state';
import { SAVE_KEY } from './config';

/** Key under which an unreadable save is preserved for later
 *  inspection instead of being silently overwritten. */
const CORRUPT_SAVE_KEY = SAVE_KEY + '_corrupt';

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

export function saveGame(state: GameState, runtime: SaveRuntime): boolean {
  try {
    const data: SaveFile = {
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
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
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

export function loadGame(): LoadedGame | null {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const data: unknown = JSON.parse(raw);
    if (!isSaveLike(data)) throw new Error('save payload is malformed');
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
