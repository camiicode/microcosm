import {
  generateWorld,
} from './world';
import { WALKABLE } from './core/config';
import type { Tile } from './core/state';
import {
  spawnEntity,
  moveEntity,
  aiTick,
} from './sim';
import {
  updateFactions,
  makeFaction,
  setRelation,
} from './sim/faction';
import { updateSettlements } from './sim/settlement';
import { renderWorld } from './render';
import {
  renderSkills,
  updateSkills,
  renderTools,
  renderSpeedRow,
  updateTopbar,
  addLog,
} from './ui';
import type { ToolKey } from './data/tools';
import type { GameState } from './core/state';
import { saveGame, loadGame, clearSave } from './core/save';

const canvas = document.getElementById('world') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;

const input = {
  mouseDown: false,
};

const state: GameState = {
  world: generateWorld({ seed: 42 }),
  entities: [],
  factions: [],
  settlements: [],
  player: {
    research: 50,
    skills: { root: true },
    unlockedTools: new Set(['inspect', 't_grass']),
  },
  speedIndex: 1,
  nextEntityId: 1,
  nextFactionId: 1,
  activeTool: 'inspect',
  settlementMinPop: 4,
  researchPerCreature: 0.02,
};

function newGame(): void {
  const seed = Math.floor(Math.random() * 99999);
  state.world = generateWorld({ seed });

  state.entities = [];
  state.factions = [];
  state.settlements = [];
  state.nextEntityId = 1;
  state.nextFactionId = 1;

  state.player = {
    research: 50,
    skills: { root: true },
    unlockedTools: new Set(['inspect', 't_grass']),
  };
  state.activeTool = 'inspect';
  state.settlementMinPop = 4;
  state.researchPerCreature = 0.02;

  // Initial factions.
  const f1 = makeFaction('Primigenios', state.factions, state.nextFactionId++);
  const f2 = makeFaction('Simbiontes', state.factions, state.nextFactionId++);
  setRelation(state.factions, f1.id, f2.id, 20);

  // Spawn life across a few tiles.
  let spawned = 0;
  while (spawned < 8) {
    const x = Math.floor(Math.random() * state.world.W);
    const y = Math.floor(Math.random() * state.world.H);
    const tile = state.world.tiles[y * state.world.W + x];
    if (tile && WALKABLE(tile.t) && tile.t !== 'SAND') {
      const factionId = spawned < 4 ? f1.id : f2.id;
      const [entity] = spawnEntity(
        state.world,
        x + 0.5,
        y + 0.5,
        factionId,
        state.entities,
        state.nextEntityId++,
        state.factions,
      );
      if (entity) state.entities.push(entity);
      spawned++;
    }
  }

  updateTopbar(state);
  addLog('🧫 Nuevo mundo creado.', state);
  addLog(`Facciones iniciales: ${f1.name}, ${f2.name}.`, state);
  saveGame(state);
  renderWorld(state, { canvas, ctx });
  renderSkills(state);
  renderTools(state);
  renderSpeedRow(state);
}

function initFromSave(): boolean {
  const loaded = loadGame();
  if (!loaded) return false;

  state.world = loaded.world;
  state.entities = loaded.entities;
  state.factions = loaded.factions;
  state.settlements = loaded.settlements;
  state.player = loaded.player;
  state.speedIndex = 1;
  state.activeTool = 'inspect';
  state.settlementMinPop = loaded.settlementMinPop ?? 4;
  state.researchPerCreature = loaded.researchPerCreature ?? 0.02;
  return true;
}

function tileIndex(W: number, x: number, y: number): number {
  return y * W + x;
}

function terrainName(type: string): string {
  if (type === 'WATER') return 'Agua';
  if (type === 'SAND') return 'Arena';
  if (type === 'GRASS') return 'Hierba';
  if (type === 'FOREST') return 'Bosque';
  if (type === 'MOUNTAIN') return 'Montaña';
  return 'Nieve';
}

function getTile(world: GameState['world'], x: number, y: number): Tile | null {
  const idx = tileIndex(world.W, x, y);
  if (idx < 0 || idx >= world.tiles.length) return null;
  return world.tiles[idx] ?? null;
}

function applyTool(toolId: ToolKey, tx: number, ty: number): void {
  const tile = getTile(state.world, tx, ty);

  if (toolId === 'inspect') {
    if (tile) {
      addLog(`Tile (${tx},${ty}): ${terrainName(tile.t)} · comida ${tile.food.toFixed(1)}`, state);
    }
    return;
  }

  if (tile) {
    if (toolId === 't_grass') paintTiles(state, tx, ty, 3, 'GRASS');
    else if (toolId === 't_water') paintTiles(state, tx, ty, 3, 'WATER');
    else if (toolId === 't_mountain') paintTiles(state, tx, ty, 3, 'MOUNTAIN');
    else if (toolId === 'spawn_life') spawnLife(tx, ty);
    else if (toolId === 'fire') {
      fireAt(tx, ty, 2);
      paintTiles(state, tx, ty, 2, 'SAND');
    } else if (toolId === 'rain') rainAt(tx, ty, 4);
    else if (toolId === 'plague') plagueAt(tx, ty, 3);
  }

  renderWorld(state, { canvas, ctx });
}

function paintTiles(
  state: GameState,
  cx: number,
  cy: number,
  radius: number,
  paintType: 'WATER' | 'SAND' | 'GRASS' | 'FOREST' | 'MOUNTAIN' | 'SNOW',
): void {
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      if (Math.hypot(dx, dy) > radius) continue;
      const ix = cx + dx;
      const iy = cy + dy;
      if (ix < 0 || iy < 0 || ix >= state.world.W || iy >= state.world.H) continue;
      const t = getTile(state.world, ix, iy);
      if (t) {
        t.t = paintType;
        t.food = (paintType === 'WATER' ? 0 : paintType === 'SAND' ? 0.005 : paintType === 'GRASS' ? 0.03 : paintType === 'FOREST' ? 0.02 : 0) * 20;
      }
    }
  }
}

function spawnLife(x: number, y: number): void {
  const faction = state.factions.find((f) => !f.extinct);
  if (!faction) {
    const f = makeFaction('Primigenios', state.factions, state.nextFactionId++);
    state.factions.push(f);
    // Rebind for the rest of the function.
    // We use the id directly below.
  }

  let walkable = 0;
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const ix = x + dx;
      const iy = y + dy;
      if (ix < 0 || iy < 0 || ix >= state.world.W || iy >= state.world.H) continue;
      const t = getTile(state.world, ix, iy);
      if (t && WALKABLE(t.t)) walkable++;
    }
  }

  if (walkable >= 4) {
    const chosenFaction = state.factions.find((f) => !f.extinct);
    if (!chosenFaction) return;
    const [entity] = spawnEntity(
      state.world,
      x + 0.5,
      y + 0.5,
      chosenFaction.id,
      state.entities,
      state.nextEntityId++,
      state.factions,
    );
    if (entity) state.entities.push(entity);
  }
}

function fireAt(x: number, y: number, radius: number): void {
  for (const e of state.entities) {
    if (Math.hypot(e.x - x, e.y - y) <= radius) e.hp -= 25;
  }
  paintTiles(state, x, y, radius, 'SAND');
}

function rainAt(x: number, y: number, radius: number): void {
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      if (Math.hypot(dx, dy) > radius) continue;
      const ix = x + dx;
      const iy = y + dy;
      if (ix < 0 || iy < 0 || ix >= state.world.W || iy >= state.world.H) continue;
      const t = getTile(state.world, ix, iy);
      if (t && WALKABLE(t.t)) t.food = Math.min(100, t.food + 5);
    }
  }
}

function plagueAt(x: number, y: number, radius: number): void {
  for (const e of state.entities) {
    if (Math.hypot(e.x - x, e.y - y) <= radius) {
      e.hp -= 12;
      e.hunger = Math.min(100, e.hunger + 20);
    }
  }
}

function step(dt: number): void {
  // Food regen.
  const regen = (state.researchPerCreature ?? 0.02) * dt;
  for (const t of state.world.tiles) {
    const maxFood = (t.t === 'WATER' ? 0 : t.t === 'SAND' ? 0.005 : t.t === 'GRASS' ? 0.03 : t.t === 'FOREST' ? 0.02 : 0) * 60;
    if (t.food < maxFood) {
      t.food = Math.min(maxFood, t.food + regen * (1 + t.food * 0.05));
    }
  }

  // Entity life cycle (reproduction appends children for the next frame).
  const pendingChildren: typeof state.entities = [];
  for (const e of state.entities) {
    e.aiCd -= dt;
    if (e.aiCd <= 0) {
      e.aiCd = 0.4;
      const children = aiTick(e, 0.4, state.world, state.entities, state.factions, state.player);
      pendingChildren.push(...children);
    }
    moveEntity(e, dt, state.world);
  }
  state.entities.push(...pendingChildren);

  state.entities = state.entities.filter((e) => e.hp > 0);

  // Factions & settlements mutate state in place.
  updateFactions(state.entities, state.factions, dt);
  updateSettlements(state.world, state.entities, state.settlements);
  state.world.age += dt;
}

let lastTime = performance.now();

function tick(now: number): void {
  const realDt = Math.min((now - lastTime) / 1000, 0.1);
  lastTime = now;
  const speedValues = [0, 1, 3, 10];
  const dt = realDt * (speedValues[state.speedIndex] as number);
  if (dt > 0) step(dt);
  renderWorld(state, { canvas, ctx });
  requestAnimationFrame(tick);
}

// Input.
canvas.addEventListener('mousemove', (ev) => {
  const rect = canvas.getBoundingClientRect();
  const px = (ev.clientX - rect.left) * (canvas.width / rect.width);
  const py = (ev.clientY - rect.top) * (canvas.height / rect.height);
  const tx = Math.floor(px / 6);
  const ty = Math.floor(py / 6);
  if (input.mouseDown && state.activeTool !== 'inspect' && tx >= 0 && ty >= 0 && tx < state.world.W && ty < state.world.H) {
    applyTool(state.activeTool, tx, ty);
  }
});

canvas.addEventListener('mouseleave', () => {
  input.mouseDown = false;
});

canvas.addEventListener('mousedown', (ev) => {
  const rect = canvas.getBoundingClientRect();
  const px = (ev.clientX - rect.left) * (canvas.width / rect.width);
  const py = (ev.clientY - rect.top) * (canvas.height / rect.height);
  const tx = Math.floor(px / 6);
  const ty = Math.floor(py / 6);
  if (state.activeTool !== 'inspect' && tx >= 0 && ty >= 0 && tx < state.world.W && ty < state.world.H) {
    input.mouseDown = true;
    applyTool(state.activeTool, tx, ty);
  }
});

canvas.addEventListener('mouseup', () => {
  input.mouseDown = false;
});

document.getElementById('btn-new-world')!.addEventListener('click', () => {
  if (confirm('¿Crear un nuevo mundo? Se perderá el actual.')) newGame();
});

document.getElementById('btn-clear-save')!.addEventListener('click', () => {
  if (confirm('¿Borrar la partida guardada?')) {
    clearSave();
    location.reload();
  }
});

state.player.skills = { root: true };
state.player.unlockedTools = new Set(['inspect', 't_grass']);

// Bootstrap.
if (initFromSave()) {
  addLog('Partida cargada.', state);
} else {
  newGame();
}

// Ongoing loops.
setInterval(() => {
  updateTopbar(state);
  updateSkills(state);
}, 250);
setInterval(() => {
  renderWorld(state, { canvas, ctx });
}, 500);
setInterval(() => {
  saveGame(state);
}, 15000);
window.addEventListener('beforeunload', () => saveGame(state));

requestAnimationFrame(tick);
