export type TerrainType = 'WATER' | 'SAND' | 'GRASS' | 'FOREST' | 'MOUNTAIN' | 'SNOW' | 'ICE';

export interface Tile {
  t: TerrainType;
  food: number;
  /** Cumulative grazing pressure. Rises each time a creature
   *  eats from this tile. At DEGRADATION_MAX, the tile changes
   *  type (grass → sand). Permanent; no recovery. */
  degradation: number;
  /** True if this tile is inside a food patch. Only fertile
   *  tiles start with food and only they regrow it. */
  fertile: boolean;
}

export interface WorldState {
  W: number;
  H: number;
  tiles: Tile[];
  age: number;
  /** Simulation years elapsed. */
  ageYears: number;
  /** Seed used to generate this world. */
  seed: number;
}

export interface Entity {
  id: number;
  x: number;
  y: number;
  tx: number | null;
  ty: number | null;
  faction: number;
  hp: number;
  maxHp: number;
  hunger: number;
  age: number;
  /** Personal death age in sim years. Rolled once at birth,
   *  stays constant for the creature's life. */
  maxAgeYears: number;
  /** Sim year of last successful birth, or 0 if none. Kept
   *  for stats; reproduction gating uses nextBirthYear. */
  lastBirthYear: number;
  /** Sim year at which this creature may give birth again.
   *  Rolled at birth (1-2 years later). 0 = never birthed. */
  nextBirthYear: number;
  /** Total children produced by this creature. */
  childrenCount: number;
  state: EntityState;
  aiCd: number;
  target: Entity | null;
  speed: number;
  /** X coordinate (in tiles) of this creature's birth position.
   *  Used as the center of its home range. */
  homeX: number;
  /** Y coordinate of the birth position. */
  homeY: number;
  /** Food this creature is currently carrying, in units. When
   *  it exceeds CARRY_CAPACITY the creature will walk to a mill
   *  to deposit it. Initialized to 0 at spawn. */
  carriedFood: number;
}

export type EntityState =
  | 'WANDER'
  | 'SEEK_FOOD'
  | 'FLEE'
  | 'FIGHT'
  | 'DEPOSIT'
  | 'HAULING';

export interface Faction {
  id: number;
  name: string;
  color: string;
  colorDark: string;
  food: number;
  tech: number;
  pop: number;
  relations: Record<number, number>;
  extinct: boolean;
  /** The faction's "home" — the center of its initial territory.
   *  Set when the faction is created. */
  homeX: number;
  homeY: number;
}

export interface Settlement {
  id: number;
  x: number;
  y: number;
  faction: number;
  pop: number;
  createdAt: number;
  /** 'capital' for the faction's primary settlement;
   *  'outpost' for secondary ones; 'mill' for grain mills that
   *  store deposited food. */
  kind: 'capital' | 'outpost' | 'mill' | 'house';
  /** Food deposited by villagers at this settlement. For
   *  capital and outpost kinds this stays 0; only mills use
   *  it. A separate field from faction.food so we can drain
   *  it at a controlled rate later. */
  storedFood: number;
}

export interface Scout {
  /** Current position in tiles. */
  x: number;
  y: number;
  /** Origin settlement center, in tiles. Used as the ring
   *  center. */
  cx: number;
  cy: number;
  /** Current wander target, or null if none. */
  tx: number | null;
  ty: number | null;
  /** Faction that sent the scout. */
  faction: number;
  /** Remaining lifetime in sim years. */
  lifetime: number;
  /** FSM state for the new scout AI (P059-b). */
  state: 'EXPLORING' | 'FOUNDING' | 'RETURNING';
}

export interface Player {
  research: number;
  /** Gated skills purchased with RP (P057-g1, P057-g2). */
  skills: {
    house: boolean; // @deprecated P059-a: kept for backwards compat; use houseTier
    mill: boolean;
    scout: boolean;
    /** Mitosis Optimization level: 0..3 (P057-g2). */
    mitosis: number;
    /** Vessel Volumetrics tier: 0 = locked, 1/2/3 = tier (P059-a). */
    houseTier: number;
    /** Chemotaxis Scanners scout tier: 0 = locked, 1/2/3 = tier (P059-b). */
    scoutTier: number;
  };
  unlockedTools: Set<string>;
}

export interface GameState {
  world: WorldState;
  entities: Entity[];
  factions: Faction[];
  settlements: Settlement[];
  player: Player;
  speedIndex: number;
  nextEntityId: number;
  nextFactionId: number;
  activeTool: ToolId;
  /** Host-owned overrides driven by skill passives and tools. */
  settlementMinPop?: number;
  researchPerCreature?: number;
}

export type ToolId =
  | 'inspect'
  | 't_grass'
  | 't_water'
  | 't_mountain'
  | 'spawn_life'
  | 'house'
  | 'fire'
  | 'rain'
  | 'plague';

export interface ToolDefinition {
  id: ToolId;
  name: string;
  icon: string;
  radius: number;
  paint?: TerrainType;
}

export interface ResearchSkill {
  id: string;
  name: string;
  desc: string;
  cost: number;
  requires: string[];
  unlocks?: ToolId[];
  passive?: 'speed' | 'social' | 'tech';
}

/** Deck of Decisions as persisted (P065): the shuffled card ids
 *  still available, the next draw and the pending world events.
 *  Timestamps are wall-clock milliseconds so a reload resumes the
 *  same cadence; the in-memory scheduler holds countdowns. */
export interface SaveCards {
  seed: number;
  remaining: string[];
  nextDrawAtMs: number;
  pending: { cardId: string; fireAtMs: number }[];
}

/** Runtime values that live outside GameState (module-level in
 *  main.ts) but must survive a save/load cycle. */
export interface SaveRuntime {
  eraIndex: number;
  simYear: number;
  speedIndex: number;
  /** Milliseconds elapsed in the current card-draw interval when
   *  the save was written, so a reload resumes the 5-minute
   *  timer instead of restarting it. */
  cardDrawElapsedMs: number;
  /** Present only in saves written from P065 on. */
  cards?: SaveCards;
}

/** An entity as serialized. The live `target` reference points
 *  into the entity graph (and can be circular), so it is omitted
 *  here and re-acquired by the AI on the first tick after load. */
export type SaveEntity = Omit<Entity, 'target'>;

/** Player as serialized: `unlockedTools` is a Set in memory. */
export interface SavePlayer {
  research: number;
  skills: {
    house: boolean;
    mill: boolean;
    scout: boolean;
    mitosis: number;
    houseTier: number;
  };
  unlockedTools: string[];
}

/** Everything persisted to localStorage under SAVE_KEY. */
export interface SaveFile {
  version: 1;
  world: WorldState;
  entities: SaveEntity[];
  factions: Faction[];
  settlements: Settlement[];
  player: SavePlayer;
  speedIndex: number;
  activeTool: ToolId;
  settlementMinPop?: number;
  researchPerCreature?: number;
  /** Absent only in saves written before this section existed. */
  runtime?: SaveRuntime;
}

export type SaveData =
  | {
      version: 1;
      world: WorldState;
      entities: Entity[];
      factions: Faction[];
      settlements: Settlement[];
      player: Player;
    }
  | null;
