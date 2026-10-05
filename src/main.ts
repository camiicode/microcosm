import './styles/main.css';
import type { GameState } from './core/state';
import { TILE_SIZE, SIM_TICK_MS, AI_HUNGER_THRESHOLD, FOOD_REGEN_BASE } from './core/config';
import type { SimConfig } from './sim/tick';
import { generateWorld } from './world/generator';
import { startLoop } from './core/loop';
import { renderWorld, resizeCanvas, type RenderTarget } from './render/canvas';
import { mulberry32 } from './core/rng';
import { makeFaction } from './sim/faction';
import { spawnEntity } from './sim/entity';
import { updateTopbar, setActiveSpeed } from './ui/topbar';
import { stepSim, stepFoodRegen, stepAI } from './sim/tick';
import { stepSettlements } from './sim/settlement';

console.log('Microcosm boot OK');

// --- Locate the canvas --------------------------------------

const canvasEl = document.getElementById('world-canvas');
if (!(canvasEl instanceof HTMLCanvasElement)) {
  throw new Error('canvas#world-canvas not found in DOM');
}

const ctx2d = canvasEl.getContext('2d');
if (!ctx2d) {
  throw new Error('2D context unavailable');
}

const target: RenderTarget = { canvas: canvasEl, ctx: ctx2d };

// --- Build initial state (no entities yet) ------------------

/** Pick a seed that produces an island with enough land to be
 *  playable. Retries up to 30 times; falls back to the last
 *  candidate if all attempts fail. */
function pickPlayableSeed(): number {
  let bestSeed = 0;
  let bestLand = -1;
  const stats: number[] = [];
  for (let attempt = 0; attempt < 30; attempt++) {
    const candidate = Math.floor(Math.random() * 1_000_000);
    const test = generateWorld({ seed: candidate });
    let land = 0;
    for (const t of test.tiles) {
      if (t && t.t !== 'WATER') land++;
    }
    stats.push(land);
    if (land >= 1500 && land <= 8000) return candidate;
    if (land > bestLand) {
      bestLand = land;
      bestSeed = candidate;
    }
  }
  console.log('[worldgen] no ideal seed found; stats', stats);
  return bestSeed;
}

const state: GameState = {
  world: generateWorld({ seed: pickPlayableSeed() }),
  entities: [],
  factions: [],
  settlements: [],
  player: { research: 50, skills: {}, unlockedTools: new Set() },
  speedIndex: 1,
  nextEntityId: 1,
  nextFactionId: 1,
  activeTool: 'inspect',
};

let simYear = 0;

let speedIndex = 1;
let extinctionReported = false;

function currentSpeed(): number {
  const speeds = [0, 1, 3, 10];
  return speeds[speedIndex] ?? 1;
}

/** Hunger gained per simulation second. */
const HUNGER_RATE = 4;

/** HP lost per simulation second once hunger reaches 100. */
const STARVATION_DAMAGE = 8;

/** Food removed from a tile per second of eating. */
const EAT_RATE = 2.5;

/** Fraction of hunger restored per unit of food eaten. */
const EAT_HUNGER_RELIEF = 20;

/** Maximum food a tile can hold, by terrain type. */
function terrainFoodMax(type: string): number {
  if (type === 'GRASS') return 30;
  if (type === 'FOREST') return 50;
  if (type === 'SAND') return 0;
  if (type === 'MOUNTAIN') return 0;
  if (type === 'SNOW') return 0;
  return 0;
}

/** HP regenerated per simulated second when hunger is low. */
const HP_REGEN = 2;

/** Degradation per unit of food eaten from a tile. */
const DEGRADATION_PER_EATEN = 0.8;

/** Degradation at which a tile changes type. */
const DEGRADATION_MAX = 100;

/** Module-level simulation configuration, constructed once.
 *  Kept outside the step callback to avoid reallocating 60+ times/sec. */
const simCfg: SimConfig = {
  hungerRate: HUNGER_RATE,
  starvationDamage: STARVATION_DAMAGE,
  eatRate: EAT_RATE,
  eatHungerRelief: EAT_HUNGER_RELIEF,
  hpRegen: HP_REGEN,
  reproHungerMax: 30,
  reproHpMinFraction: 0.7,
  reproMinAge: 8,
  reproChancePerTick: 0.05,
  factionFoodPerEat: 0.2,
  factionFoodReproCost: 6,
  terrainFoodMax,
  foodRegenBase: FOOD_REGEN_BASE,
  baseSpeed: 1.5,
  seekFoodRadius: 4,
  wanderRadius: 6,
  degradationPerEaten: DEGRADATION_PER_EATEN,
  degradationMax: DEGRADATION_MAX,
};

const SETTLEMENT_CFG = {
  minPop: 4,
  radius: 5,
  minSpacing: 5,
};

// --- Spawn two factions ------------------------------------

const factionA = makeFaction('Primigenios', state.factions, state.nextFactionId++);
factionA.color = 'hsl(200, 65%, 55%)';
factionA.colorDark = 'hsl(200, 65%, 30%)';
const factionB = makeFaction('Simbiontes', state.factions, state.nextFactionId++);
factionB.color = 'hsl(40, 65%, 55%)';
factionB.colorDark = 'hsl(40, 65%, 30%)';

// --- Two walkable starting positions -------------------------
// Collect every walkable tile on the map, then pick two distinct ones (seed 42).

const walkables: Array<{ x: number; y: number }> = [];
for (let y = 0; y < state.world.H; y++) {
  for (let x = 0; x < state.world.W; x++) {
    const t = state.world.tiles[y * state.world.W + x];
    if (t && t.t !== 'WATER') walkables.push({ x, y });
  }
}
if (walkables.length === 0) {
  throw new Error('world has no walkable tiles; cannot spawn');
}

const pickRand = mulberry32(42);
const startA = walkables[Math.floor(pickRand() * walkables.length)] as { x: number; y: number };
let startB = startA;
for (let attempt = 0; attempt < 100; attempt++) {
  const candidate = walkables[Math.floor(pickRand() * walkables.length)] as { x: number; y: number };
  const dx = candidate.x - startA.x;
  const dy = candidate.y - startA.y;
  if (Math.hypot(dx, dy) > 8) {
    startB = candidate;
    break;
  }
}

console.log('Walkable tiles:', walkables.length, 'startA:', startA, 'startB:', startB);

state.entities = [];

function spawnCluster(
  cx: number,
  cy: number,
  factionId: number,
  count: number,
  seed: number,
): void {
  const rand = mulberry32(seed);
  let placed = 0;
  let tries = 0;
  while (placed < count && tries < count * 40) {
    tries++;
    const dx = Math.floor((rand() - 0.5) * 8);
    const dy = Math.floor((rand() - 0.5) * 8);
    const sx = cx + dx;
    const sy = cy + dy;
    if (sx < 0 || sy < 0 || sx >= state.world.W || sy >= state.world.H) continue;
    const tile = state.world.tiles[sy * state.world.W + sx];
    if (!tile || tile.t === 'WATER') continue;
    const created = spawnEntity(
      state.world,
      sx + 0.5,
      sy + 0.5,
      factionId,
      state.entities,
      state.nextEntityId,
      state.factions,
    );
    for (const e of created) state.entities.push(e);
    if (created.length > 0) placed++;
  }
}

spawnCluster(startA.x, startA.y, factionA.id, 30, 42);
spawnCluster(startB.x, startB.y, factionB.id, 30, 43);

console.log('Entities spawned:', state.entities.length);

let landCount = 0;
for (const t of state.world.tiles) {
  if (t && t.t !== 'WATER') landCount++;
}
console.log('Land tiles:', landCount, '/', state.world.W * state.world.H);

// --- Size the canvas to the world ---------------------------

resizeCanvas(target, state.world.W, state.world.H, TILE_SIZE);

// --- Render loop --------------------------------------------

setActiveSpeed(currentSpeed());

startLoop({
  step: () => {
    // Each fixed step advances the year by one real second of
    // simulation time. For now, one year = one second of real
    // time; era-based scaling comes later.
    simYear += SIM_TICK_MS / 1000;

    const dt = SIM_TICK_MS / 1000;

    // Reset the extinction guard if life returns via tools.
    if (state.entities.length > 0) {
      extinctionReported = false;
    }

    // ---- 0. Regenerate tile food toward its terrain max ----
    stepFoodRegen(state.world, simCfg, dt);

    // ---- 1. AI decisions and movement ----
    stepAI(
      state.world,
      state.entities,
      state.factions,
      {
        hungerThreshold: AI_HUNGER_THRESHOLD,
        fightRelation: -20,
        fleeRelation: -40,
        fightRadius: 2.5,
        fleeRadius: 6,
        wanderRadius: 6,
        seekFoodRadius: 4,
        baseSpeed: 1.5,
      },
      dt,
    );

    // ---- 2. Age every creature, unconditionally, before hunger/eat/repro ----
    for (const e of state.entities) {
      e.age += dt;
    }

    // ---- 3. Run the ported legacy step (hunger, hp, eat, repro, deaths) ----
    const newborns = stepSim(
      state.world,
      state.entities,
      state.factions,
      simCfg,
      dt,
    );

    for (const child of newborns) {
      child.id = state.nextEntityId++;
      state.entities.push(child);
    }

    // ---- 3. Remove dead creatures (before settlements, so corpses are not clustered) ----
    state.entities = state.entities.filter((e) => e.hp > 0);

    if (state.entities.length === 0 && !extinctionReported) {
      extinctionReported = true;
      console.log('[sim] all creatures extinct at year', Math.floor(simYear));
      speedIndex = 0;
      setActiveSpeed(currentSpeed());
    }

    // ---- 4. Settlements emerge, grow, or vanish ----
    const founded = stepSettlements(
      state.world,
      state.entities,
      state.factions,
      state.settlements,
      SETTLEMENT_CFG,
    );
    if (founded > 0) {
      console.log('[settlements] founded', founded, 'total', state.settlements.length);
    }
  },
  render: () => {
    updateTopbar(state, simYear);
    renderWorld(state, target);
  },
  getSpeedMultiplier: () => currentSpeed(),
});

document.querySelectorAll<HTMLButtonElement>('#topbar .speed-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const v = Number(btn.dataset.speed);
    speedIndex = v === 0 ? 0 : v === 1 ? 1 : v === 3 ? 2 : 3;
    setActiveSpeed(currentSpeed());
  });
});
