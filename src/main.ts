import './styles/main.css';
import type { GameState } from './core/state';
import { TILE_SIZE, SIM_TICK_MS } from './core/config';
import { generateWorld } from './world/generator';
import { startLoop } from './core/loop';
import { renderWorld, resizeCanvas, type RenderTarget } from './render/canvas';
import { mulberry32 } from './core/rng';
import { makeFaction } from './sim/faction';
import { spawnEntity } from './sim/entity';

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

startLoop({
  step: () => {
    // P006 wander — placeholder until the AI tick is wired.
    for (const e of state.entities) {
      const hasTarget = e.tx !== null && e.ty !== null;
      const reached =
        hasTarget &&
        Math.hypot((e.tx as number) - e.x, (e.ty as number) - e.y) < 0.1;

      if (!hasTarget || reached) {
        // Pick a new target: walkable tile within 3 tiles.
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

      if (e.tx !== null && e.ty !== null) {
        const dx = e.tx - e.x;
        const dy = e.ty - e.y;
        const d = Math.hypot(dx, dy);
        if (d > 0.01) {
          const step = e.speed * (SIM_TICK_MS / 1000); // tiles per fixed tick
          e.x += (dx / d) * step;
          e.y += (dy / d) * step;
        }
      }
    }
  },
  render: () => {
    renderWorld(state, target);
  },
});
