export type TerrainType = 'WATER' | 'SAND' | 'GRASS' | 'FOREST' | 'MOUNTAIN' | 'SNOW';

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
  | 'DEPOSIT';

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
  kind: 'capital' | 'outpost' | 'mill';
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
}

export interface Player {
  research: number;
  skills: Record<string, boolean>;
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
