// ============================================================
// Microcosm — Balance and configuration constants.
//
// Every tunable value in the game lives here. No magic numbers
// in src/world/, src/sim/, or src/render/ — if you need a
// number, add it to this file and cite the GDD section that
// justifies it. See docs/ARCHITECTURE.md §16 for the contract.
// ============================================================

// --- TIME ----------------------------------------------------
// (docs/GDD.md §8.2, §8.3, §8.4; docs/ARCHITECTURE.md §16.2)

export const SIM_TICK_MS = 100;
export const AI_TICK_STEPS = 4;
export const DILATION_FACTOR = 2;

/** Real seconds per simulation year, indexed by era (0..9).
 *  Realistic pacing: 1 minute per year at era 0, plus 15 seconds
 *  per era linearly (era 9 = 195 s/year). */
export const SECONDS_PER_YEAR: readonly number[] = [
  60, 75, 90, 105, 120, 135, 150, 165, 180, 195,
];

/** Player speed tiers available by default: pause, 1×, 2×, 3×.
 *  The 10× debug speed is appended at runtime when ?debug=1 is present
 *  in the URL (see main.ts). */
export const SPEEDS: readonly number[] = [0, 1, 2, 3];

// --- WORLD ---------------------------------------------------
// (docs/GDD.md §10.1, §14.1)

/** Grid width and height in tiles (MVP value; design target is
 *  500–1000 — see docs/GDD.md §10.1). */
export const GRID_W = 500;
export const GRID_H = 500;

export const TILE_SIZE = 6;

/** Fraction of the grid that is inside the petri dish (0..0.5).
 *  Cells outside `min(GRID_W, GRID_H) * this` from the grid center
 *  become ICE (cold glass boundary). Default 0.45 leaves a ~10%
 *  margin of metal desk visible at the edges of the grid. */
export const PETRI_DISH_RADIUS_FRACTION = 0.5;

/** Width of the frozen (ICE) band at the dish edge, as a fraction of the
 *  plate radius. The band is sampled by tile CENTER from
 *  `RADIUS_FRACTION - ICE_BAND_TILES / GRID_W` outward, so it is the ring
 *  that stays visible under the glass rings (P063-b3b4c).
 *
 *  Derivation: the glass occupies 4 world px measured inward from the clip
 *  radius (white 4 px stroke centred on R covers R-2..R+2, cyan 2 px stroke
 *  at R-3 covers R-4..R-2), and the band must leave at least 6 px of free
 *  world below the glass to read as a ring. At the Small preset
 *  (R = 250 tiles = 1500 px world) 0.008 of R is 2 tiles = 12 px, leaving
 *  8 px free (1488..1496 while the glass starts at 1496). Deriving it from
 *  the radius rather than hard-coding tiles keeps the same proportion when
 *  P064 presets change GRID_W. */
export const ICE_BAND_FRACTION = 0.008;

/** Converts ICE_BAND_FRACTION to whole tiles for the current grid. Floored at
 *  2 tiles so a smaller P064 preset can never round the band away. */
export const ICE_BAND_TILES = Math.max(
  2,
  Math.round(
    Math.min(GRID_W, GRID_H) * PETRI_DISH_RADIUS_FRACTION * ICE_BAND_FRACTION,
  ),
);

/** Width in world px of the glass sheen ring painted on the outer rim
 *  (P063-b3b4c). Clipped to this annulus so the reflection never veils the
 *  terrain. */
export const GLASS_REFLECTION_PX = 10;

/** Render tile size in logical pixels. */
/** Creatures required to found a settlement (docs/GDD.md §14.1). */
export const SETTLEMENT_MIN_POP = 4;

/** Clustering radius in tiles for settlement detection. */
export const SETTLEMENT_RADIUS = 5;

/** Global cap on simultaneous settlements (capital + outposts). */
export const MAX_SETTLEMENTS = 24;

/** Minimum distance between any two settlements. */
export const SETTLEMENT_MIN_SPACING = 20;

/** Minimum population for a non-capital outpost. */
export const SETTLEMENT_OUTPOST_MIN_POP = 6;

/** Living population at which a faction's campfire upgrades to
 *  a Capital settlement (P057-f). */
export const CAPITAL_FOUND_POP = 10;

/** Maximum distance (in tiles) a creature can wander from its birth position.
 *  Will become a soft limit once the "exploration" skill is unlockable. */
export const HOME_RANGE = 15;
export const HOME_POP_CAP = 15;
// --- HOUSE TIERS (P059-a: Vessel Volumetrics) ---------------
// Replaces the old single HOUSE_COST / HOUSE_POP_BONUS gating.
// houseTier 0 = locked, 1/2/3 = unlocked tier. Each tier unlocks
// more pop capacity per house built by the player.
export const HOUSE_TIER_COSTS = [0, 400, 800, 1500];
export const HOUSE_TIER_BONUSES = [0, 5, 10, 20];
export const HOUSE_BUILD_FOOD_COST = 20; // food spent per house

/** @deprecated P059-a: replaced by HOUSE_TIER_BONUSES / houseTier.
 *  Kept so existing references compile; new code must use the tier tables. */
export const HOUSE_POP_BONUS = 10;
/** @deprecated P059-a: replaced by HOUSE_BUILD_FOOD_COST / tier costs. */
export const HOUSE_COST = 20;
export const HOUSE_SIZE = 10; // --- SKILLS --------------------------------------------------
// (P057-g1: skill purchase costs in RP)

/** RP cost to unlock the House skill. */
export const SKILL_COST_HOUSE = 200;
/** RP cost to unlock the Mill skill. */
export const SKILL_COST_MILL = 150;
/** RP cost to unlock the Scout skill. */
export const SKILL_COST_SCOUT = 300;

export const MILL_HAUL_THRESHOLD = 50; // storedFood units to trigger hauler
export const SCOUT_TIER_COSTS = [0, 300, 600, 1200];
export const SCOUT_MAX_PER_TIER = [0, 1, 2, 3];
export const SCOUT_TIER2_SPEED_MULT = 1.5;
export const SCOUT_TIER2_RADIUS_MULT = 1.5;
export const SCOUT_TIER3_MILL_DISCOUNT = 0.8; // 20% off
export const SCOUT_TIER3_MAX = 3;

/** Mitosis Optimization skill costs (P057-g2). */
export const MITOSIS_COST_1 = 500;
export const MITOSIS_COST_2 = 700;
export const MITOSIS_COST_3 = 1000;

/** Maximum children per creature by mitosis level.
 *  P057-g2: replaces the old MAX_CHILDREN_PER_CREATURE gate in tick.ts. */
export const MAX_CHILDREN_LVL_0 = 3;
export const MAX_CHILDREN_LVL_1 = 5;
export const MAX_CHILDREN_LVL_2 = 8;
export const MAX_CHILDREN_LVL_3 = 10;

// --- AGING ---------------------------------------------------

/** Age (in sim years) at which creatures become sexually
 *  mature and can reproduce. */
export const REPRO_MIN_AGE_YEARS = 15;
/** Gestation cooldown after a birth, drawn uniformly in
 *  [MIN, MAX] sim years at the moment of birth. */
export const REPRO_COOLDOWN_MIN_YEARS = 1;
export const REPRO_COOLDOWN_MAX_YEARS = 2;
export const MAX_CHILDREN_PER_CREATURE = 3;
/** Probability that an eligible creature gives birth in one
 *  sim year. Converted to a per-tick chance inside stepSim. */
export const REPRO_CHANCE_PER_YEAR = 0.08;
/** Fixed faction-food cost of one birth, independent of the
 *  faction's population size. */
export const FOOD_COST_PER_CHILD = 6;
/** Player ADN awarded per successful birth. */
export const RP_PER_CHILD = 30;

/** Base maximum lifespan in sim years. */
export const CREATURE_MAX_AGE_YEARS = 60;

/** Random lifespan variance: the creature dies at a random
 *  point between [max - variance, max + variance]. */
export const CREATURE_LIFESPAN_VARIANCE = 10;

// --- AI ------------------------------------------------------
// (docs/GDD.md §13.2)

/** AI tick length in sim seconds (docs/GDD.md §13.2). */
export const AI_TICK = 0.4;

/** Hunger value at which a creature enters SEEK_FOOD. */
export const AI_HUNGER_THRESHOLD = 55;

/** Entity-id modulus for staggering AI re-evaluations across
 *  sim steps (docs/ARCHITECTURE.md §11.3). */
export const AI_STAGGER = 4;

// --- FACTION -------------------------------------------------
// (docs/GDD.md §12.3)

export const RELATION_MIN = -100;
export const RELATION_MAX = 100;

/** TBD — open question (docs/GDD.md §12.5, §29 #5).
 *  Placeholder value for Phase 3 balance. */
export const WAR_RELATION_THRESHOLD = -50;

// --- COMBAT --------------------------------------------------
// (docs/GDD.md §12.5)

/** TBD — open question (docs/GDD.md §29).
 *  Base damage per combat tick. Placeholder value. */
export const FIGHT_DAMAGE_BASE = 6;

// --- ECONOMY -------------------------------------------------
// (docs/GDD.md §15.2, §15.3)

/** Research Points generated per living creature per second. */
export const RESEARCH_PER_CREATURE = 0.02;

/** Research Points the player starts a run with. */
export const STARTING_RP = 0;

/** Cost in ADN per scout launch (one launch per faction). */
export const SCOUT_COST = 30;

/** Inner radius of the scout's search band, in tiles. */
export const SCOUT_MIN_RADIUS = 15;

/** Outer radius of the scout's search band, in tiles. */
export const SCOUT_MAX_RADIUS = 35;

/** Lifetime in sim years. At era 0 (60 s/year) that is 60
 *  real seconds at 1x. */
export const SCOUT_LIFETIME_YEARS = 1;

/** Scout speed in tiles per real second at 1x speed. Slower
 *  than a villager (1.5) — scouts move carefully. */
export const SCOUT_SPEED = 0.9;

/** Wander step length in tiles when picking a new target. */
export const SCOUT_WANDER_STEP_MIN = 3;
export const SCOUT_WANDER_STEP_MAX = 8;

/** Radius in tiles the scout checks around its position for
 *  a mill spot. */
export const SCOUT_SCAN_RADIUS = 4;

/** A tile is worth a mill if fertile and its food is at or
 *  above this value. Lowered from 3 so scouts actually stop on
 *  fed patches instead of walking past them. */
export const SCOUT_FOUND_FOOD = 1;

/** Food cost to found a mill. */
export const MILL_COST = 8;

/** A mill can only be founded this far (tiles) from any
 *  existing same-faction settlement. Raised from 12 to 20 so
 *  mills appear meaningfully remote from the capital instead
 *  of landing on top of it. */
export const SCOUT_FOUND_MIN_DISTANCE = 20;

/** Base tile food regeneration per second (docs/GDD.md §15.3).
 *  Tuned so a tile takes ~10 minutes to refill from 0 to cap,
 *  making food a real constraint at high populations. */
export const FOOD_REGEN_BASE = 0.05;

/** Population ceiling for the MVP (design target: 1500 at Z3). */
export const MAX_ENTITIES = 700;

// --- CARDS ---------------------------------------------------
// (docs/GDD.md §16.2)

/** Simulation years between periodic card draws, indexed by
 *  era (0..9). Canonical values for Normal difficulty; other
 *  modes apply a multiplier (docs/GDD.md §21). */
export const CARD_N_BY_ERA: readonly number[] = [
  60, 50, 40, 35, 30, 25, 20, 15, 12, 10,
];

/** Hard cap on card draw frequency, in real seconds. */
export const CARD_MIN_REAL_SECONDS = 30;

/** Real seconds between card draws (checked every tick). */
export const CARD_DRAW_INTERVAL_SECONDS = 300;

// --- RENDER --------------------------------------------------
// (docs/GDD.md §11.1, §24.1; docs/ARCHITECTURE.md §9.4)

/** Detail-mode creature cap at Z3 (docs/GDD.md §24.1). */
export const MAX_ENTITIES_Z3 = 1500;

/** Frames between aggregate ticks of a background dish. */
export const BACKGROUND_TICK_FRAMES = 60;

// --- SAVE ----------------------------------------------------
// (docs/GDD.md §24; docs/ARCHITECTURE.md §14)

export const SAVE_INTERVAL_MS = 15000;
export const SAVE_KEY = "microcosm_v1";

/** Ring-buffer cap for the event log (10 lines visible). */
export const MAX_LOG_ENTRIES = 200;

// --- OFFLINE -------------------------------------------------
// (docs/GDD.md §8.5)

/** Base offline progress cap in ms (24 hours). */
export const OFFLINE_CAP_MS = 86_400_000;

/** Offline simulation rate — no speed multiplier is applied. */
export const OFFLINE_RATE = 1;
