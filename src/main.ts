import './styles/main.css';
import type { GameState } from './core/state';
import { TILE_SIZE, SIM_TICK_MS, AI_HUNGER_THRESHOLD, FOOD_REGEN_BASE } from './core/config';
import { generateWorld } from './world/generator';
import { startLoop } from './core/loop';
import { renderWorld, resizeCanvas, type RenderTarget } from './render/canvas';
import { mulberry32 } from './core/rng';
import { makeFaction } from './sim/faction';
import { spawnEntity } from './sim/entity';
import { updateTopbar, setActiveSpeed } from './ui/topbar';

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

const state: GameState = {
  world: generateWorld({ seed: 12345 }),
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
  if (type === 'SAND') return 5;
  if (type === 'MOUNTAIN') return 0;
  if (type === 'SNOW') return 0;
  return 0;
}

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

    // ---- 0. Regenerate tile food toward its terrain max ----
    {
      const dt = SIM_TICK_MS / 1000;
      const { W, H, tiles } = state.world;
      for (let i = 0; i < W * H; i++) {
        const t = tiles[i];
        if (!t) continue;
        if (t.t === 'WATER') continue;
        const maxFood = terrainFoodMax(t.t);
        if (t.food >= maxFood) continue;
        const regen = FOOD_REGEN_BASE * dt * (1 - t.food / maxFood);
        t.food = Math.min(maxFood, t.food + regen);
      }
    }

    const dt = SIM_TICK_MS / 1000;

    for (const e of state.entities) {
      // ---- 1. Hunger rises every tick ----
      e.hunger = Math.min(100, e.hunger + HUNGER_RATE * dt);

      // ---- 2. Starvation: HP drains when hunger is maxed ----
      if (e.hunger >= 100) {
        e.hp -= STARVATION_DAMAGE * dt;
        if (e.hp <= 0) continue; // will be filtered below
      }

      // ---- 3. Decide state ----
      if (e.hunger > AI_HUNGER_THRESHOLD) {
        e.state = 'SEEK_FOOD';
      } else if (e.state === 'SEEK_FOOD') {
        e.state = 'WANDER';
      }

      // ---- 4. Movement: SEEK_FOOD picks a food tile; WANDER keeps the old logic ----
      if (e.state === 'SEEK_FOOD') {
        const cx = Math.floor(e.x);
        const cy = Math.floor(e.y);
        let bestX = -1;
        let bestY = -1;
        let bestScore = -Infinity;
        for (let dy = -4; dy <= 4; dy++) {
          for (let dx = -4; dx <= 4; dx++) {
            const ix = cx + dx;
            const iy = cy + dy;
            if (ix < 0 || iy < 0 || ix >= state.world.W || iy >= state.world.H) continue;
            const t = state.world.tiles[iy * state.world.W + ix];
            if (!t || t.t === 'WATER') continue;
            if (t.food <= 0.1) continue;
            // Per-creature score: base food minus distance penalty,
            // plus a deterministic per-(creature,tile) tiebreak so
            // two creatures standing on the same tile pick
            // different targets.
            const dist = Math.hypot(dx, dy);
            const tiebreak = ((e.id * 2654435761) ^ (ix * 73856093) ^ (iy * 19349663)) >>> 0;
            const tieValue = (tiebreak % 1000) / 1000; // [0,1)
            const score = t.food - dist * 2 + tieValue * 0.5;
            if (score > bestScore) {
              bestScore = score;
              bestX = ix;
              bestY = iy;
            }
          }
        }
        if (bestX >= 0 && bestY >= 0) {
          e.tx = bestX + 0.5;
          e.ty = bestY + 0.5;
        }
      } else {
        // Wander (unchanged from P007a-fix).
        const hasTarget = e.tx !== null && e.ty !== null;
        const reached =
          hasTarget &&
          Math.hypot((e.tx as number) - e.x, (e.ty as number) - e.y) < 0.1;
        if (!hasTarget || reached) {
          const rand = mulberry32((e.id * 7919) ^ Math.floor(e.x * 100));
          let tries = 0;
          while (tries < 8) {
            const dx = Math.floor((rand() - 0.5) * 6);
            const dy = Math.floor((rand() - 0.5) * 6);
            const nx = Math.floor(e.x) + dx;
            const ny = Math.floor(e.y) + dy;
            if (nx < 0 || ny < 0 || nx >= state.world.W || ny >= state.world.H) {
              tries++;
              continue;
            }
            const t = state.world.tiles[ny * state.world.W + nx];
            if (t && t.t !== 'WATER') {
              e.tx = nx + 0.5;
              e.ty = ny + 0.5;
              break;
            }
            tries++;
          }
        }
      }

      // ---- 5. Move toward target ----
      if (e.tx !== null && e.ty !== null) {
        const dx = e.tx - e.x;
        const dy = e.ty - e.y;
        const d = Math.hypot(dx, dy);
        if (d > 0.01) {
          const spd = e.speed * (SIM_TICK_MS / 1000);
          e.x += (dx / d) * spd;
          e.y += (dy / d) * spd;
        }
      }

      // ---- 6. Eat if standing on a food tile ----
      if (e.state === 'SEEK_FOOD' && e.hunger > 10) {
        const tx = Math.floor(e.x);
        const ty = Math.floor(e.y);
        const tile = state.world.tiles[ty * state.world.W + tx];
        if (tile && tile.food > 0.05) {
          const eaten = Math.min(tile.food, EAT_RATE * dt);
          tile.food -= eaten;
          e.hunger = Math.max(0, e.hunger - eaten * EAT_HUNGER_RELIEF);
          if (e.hunger <= 10) e.state = 'WANDER';
        }
      }
    }

    // ---- 7. Remove dead creatures ----
    state.entities = state.entities.filter((e) => e.hp > 0);

    if (state.entities.length === 0) {
      console.warn('All creatures died. Reload to restart.');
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
