import './styles/main.css';
import './styles/menu.css';
import './styles/hud.css';
import './styles/skill-tree.css';
import type { GameState } from './core/state';
import {
  TILE_SIZE, SIM_TICK_MS, AI_HUNGER_THRESHOLD, FOOD_REGEN_BASE, MAX_SETTLEMENTS,
  SETTLEMENT_MIN_SPACING, SETTLEMENT_OUTPOST_MIN_POP, MAX_ENTITIES, HOME_RANGE,
  REPRO_MIN_AGE_YEARS,
  STARTING_RP,
  SECONDS_PER_YEAR,
  HOME_POP_CAP,
  HOUSE_TIER_BONUSES, HOUSE_BUILD_FOOD_COST, SPEEDS,
  SAVE_INTERVAL_MS,
} from './core/config';
import type { Scout } from './core/state';
import type { SimConfig } from './sim/tick';
import { generateWorld } from './world/generator';
import { startLoop } from './core/loop';
import { renderWorld, resizeCanvasToViewport, initSprites, markTerrainDirty, type RenderTarget } from './render/canvas';
import { addLog } from './ui/log';
import { createCamera, setViewport, beginDrag, updateDrag, endDrag, zoomAt, clampCamera } from './render/camera';
import { mulberry32 } from './core/rng';
import { makeFaction } from './sim/faction';
import { spawnEntity } from './sim/entity';
import { setActiveSpeed } from './ui/topbar';
import { initModalSystem, registerModal, openModal } from './ui/modal';
import { initDock } from './ui/dock/dock';
import { initHud, updateHud } from './ui/hud/hud';
import { renderSkillTree } from './ui/modals/skill-tree';
import { renderSettlementDossier } from './ui/modals/settlementDossier';
import { stepScoutFSM } from './sim/scoutFSM';
import { screenToWorld } from './render/camera';
import { stepSim, stepFoodRegen, stepAI, logFactionStats } from './sim/tick';
import { allocateSettlementId, stepSettlements, stepAIScouting } from './sim/settlement';
import {
  createDeckState, drawThreeFrom, pickCard, restoreDeckState, type DeckState,
} from './cards/deck';
import { WORLD_EVENT_BY_ID, applyWorldEffect, type WorldEventCard } from './cards/events';
import {
  DRAW_INTERVAL_MS, assignInvisibleDelay, createSchedulerState, tickScheduler,
  type SchedulerState,
} from './cards/scheduler';
import { isCardDrawOpen, openCardDraw, tickCardDraw } from './ui/modals/card-draw';
import { hidePauseOverlay, showPauseOverlay } from './ui/modals/pause-overlay';
import type { SaveCards } from './core/state';
import {
  buildSaveFile, loadSlot, writeSlot, getSlotName, migrateLegacySave, setActiveSlot,
} from './core/save';
import { showMainMenu, type MainMenuHandlers } from './ui/menu/main-menu';
import { resolvePlateName } from './ui/menu/plate-name';

console.log('Microcosm boot OK');

// --- In-game route (P064) -----------------------------------
// Everything below runs only once the player has chosen a slot in
// the main menu, so no world is generated and no render loop starts
// until then. The menu itself lives outside this function.

function startGame(slot: number, mode: 'new' | 'load', plateName?: string): void {

setActiveSlot(slot);

// Try to load the chosen slot first. This must run before any world
// generation, so a valid save skips pickPlayableSeed() entirely.
const loadedSave = mode === 'load' ? loadSlot(slot) : null;

if (mode === 'load' && !loadedSave) {
  console.warn('[save] slot', slot, 'could not be loaded');
  window.alert('No se pudo cargar esa partida.');
  showMainMenu(menuHandlers);
  return;
}

/** Plate name stored in the slot metadata (P064-fix): a new game
 *  takes the name typed in the menu prompt, so overwriting a slot
 *  renames it; a loaded run keeps the stored name. */
const slotName = resolvePlateName(mode, plateName, getSlotName(slot), slot);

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

const camera = createCamera();

function fitCanvasToContainer(): void {
  const wrap = document.getElementById('canvas-wrap');
  if (!wrap) return;
  const rect = wrap.getBoundingClientRect();
  const viewW = Math.max(1, Math.floor(rect.width));
  const viewH = Math.max(1, Math.floor(rect.height));
  resizeCanvasToViewport(target, viewW, viewH);
  setViewport(
    camera, viewW, viewH,
    state.world.W * TILE_SIZE,
    state.world.H * TILE_SIZE,
  );
}

// --- Build the initial state (from save, or fresh world) -----

/** Pick a seed that produces an island with enough land and enough
 *  green terrain (GRASS or FOREST) to be playable. Retries up to 40
 *  times; falls back to the best green candidate if all attempts fail. */
function pickPlayableSeed(): number {
  let bestSeed = 0;
  let bestGreen = -1;
  const stats: Array<{ land: number; green: number }> = [];
  for (let attempt = 0; attempt < 40; attempt++) {
    const candidate = Math.floor(Math.random() * 1_000_000);
    const test = generateWorld({ seed: candidate });
    let land = 0;
    let green = 0;
    for (const t of test.tiles) {
      if (!t) continue;
      if (t.t === 'WATER') continue;
      land++;
      if (t.t === 'GRASS' || t.t === 'FOREST') green++;
    }
    stats.push({ land, green });
    const minGreen = 2000;
    if (land >= 6000 && land <= 32000 && green >= minGreen) {
      return candidate;
    }
    if (green > bestGreen) {
      bestGreen = green;
      bestSeed = candidate;
    }
  }
  console.log('[worldgen] no ideal seed; stats', stats);
  return bestSeed;
}

const state: GameState = loadedSave?.state ?? {
  world: generateWorld({ seed: pickPlayableSeed() }),
  entities: [],
  factions: [],
  settlements: [],
  player: {
    research: STARTING_RP,
    skills: { house: false, mill: false, scout: false, mitosis: 0, houseTier: 0, scoutTier: 0 },
    unlockedTools: new Set(),
  },
  speedIndex: 1,
  nextEntityId: 1,
  nextFactionId: 1,
  activeTool: 'inspect',
};

let simYear = 0;

/** Era index (0..9), matching SECONDS_PER_YEAR in config.ts. */
let eraIndex = 0;

/** Sim years at which each era starts. Placeholder threshold
 *  progression until real GDD triggers are implemented.
 *  Index N corresponds to the sim year when era N begins. */
const ERA_THRESHOLDS: readonly number[] = [
  0, 500, 1500, 3000, 5000, 8000, 12000, 17000, 23000, 30000,
];

let speedIndex = 1;
let extinctionReported = false;

/** Debug mode: enables the 10× speed button and possibly
 *  future dev tools. Enabled via the URL query string. */
const DEBUG = new URLSearchParams(window.location.search)
  .has('debug');

/** Speeds available to the player, including the optional debug 10×. */
const AVAILABLE_SPEEDS: readonly number[] = DEBUG
  ? [...SPEEDS, 10]
  : SPEEDS;

/** Active scouts emitted by the exploration button. */
const activeScouts: Scout[] = [];

function currentSpeed(): number {
  return AVAILABLE_SPEEDS[speedIndex] ?? 1;
}

/** Hunger gained per simulation second. */
const HUNGER_RATE = 4;

/** HP lost per simulation second once hunger reaches 100. */
const STARVATION_DAMAGE = 8;

/** Food removed from a tile per second of eating.
 *  Raised after observing that faction.food was the dominant
 *  reproduction blocker on long runs; faster eating throughput
 *  lets the faction accumulate reproduction food again. */
const EAT_RATE = 5.0;

/** Fraction of hunger restored per unit of food eaten.
 *  Raised alongside EAT_RATE so each grazing session both
 *  relieves hunger and pushes more faction food into the pool. */
const EAT_HUNGER_RELIEF = 25;

/** Maximum food a tile can hold, by terrain type.
 *  Only fertile tiles can hold food.
 *  Raised after observing that a single grazing session emptied a
 *  tile before the next creature could feed, which starved the
 *  interior food supply and forced creatures to the depleted ring. */
function terrainFoodMax(tile: { t: string; fertile: boolean }): number {
  if (!tile.fertile) return 0;
  if (tile.t === 'GRASS') return 50;
  if (tile.t === 'FOREST') return 80;
  return 0;
}

/** HP regenerated per simulated second when hunger is low. */
const HP_REGEN = 2;

/** Degradation per unit of food eaten from a tile. */
const DEGRADATION_PER_EATEN = 0.8;

/** Degradation at which a tile changes type. */
const DEGRADATION_MAX = 100;

/** Food a creature must carry before returning to deposit. */
const CARRY_THRESHOLD = 5;

/** Food per creature per second credited to the faction
 *  automatically. Prevents economy collapse when creatures
 *  are traveling. Tuned low — deposits should dominate. */
const PASSIVE_FACTION_INCOME = 0.02;

/** How far (in tiles) a creature must be from a settlement to
 *  count as "arrived" and deposit. */
const DEPOSIT_RADIUS = 1.5;

/** Fraction of a settlement's stored food that drains into
 *  the faction pool per second. 0.2 = 20% per second, so a
 *  stock of 100 reaches equilibrium around 30-50 under normal
 *  deposit rates — slow enough to accumulate, fast enough to
 *  feed the faction. Lowered from 1.0 so settlements can hold
 *  reserves and so faction food can reach MILL_COST. */
const SETTLEMENT_DRAIN_RATE = 0.2;

/** A carrying villager further than this distance (in tiles)
 *  from any same-faction settlement may found a mill.
 *  Lowered from 15 to 10 so creatures eating in the outer 5-tile
 *  ring of their HOME_RANGE (15) can actually found mills.
 *  15 == HOME_RANGE made founding unreachable. */
const MILL_DISTANCE_THRESHOLD = 10;

/** Food cost to found a mill. Lowered from 25 to 8 so the
 *  economy (faction food oscillates 5-15 with drain 0.2) can
 *  actually afford to found mills. */
const MILL_COST = 8;

/** Probability per tick that an eligible villager founds a
 *  mill. Raised from 0.001 to 0.005 for this diagnostic pass
 *  so the mechanic fires at a visible rate (~1 mill/sec at 10x
 *  with ~200 eligible creatures). Will be tuned down later. */
const MILL_CHANCE_PER_TICK = 0.005;

/** Minimum distance between two mills (or a mill and a
 *  settlement) to avoid clustering. */
const MILL_MIN_SPACING = 10;

/** Reproduction diagnostic accumulators, reset every 50 simulated years. */
const reproAccum = {
  eligible: 0,
  failedHunger: 0,
  failedHp: 0,
  failedFactionFood: 0,
  lastLogYear: -1,
};

/** Population-cap diagnostic: log once per 100 simulated years while at the ceiling. */
let capLastLogYear = -1;

/** Population/comida snapshot at t=30/60/120s. */
let popSnapYr = -1;


/** Module-level simulation configuration, constructed once.
 *  Kept outside the step callback to avoid reallocating 60+ times/sec. */
let lastCardDrawRealTime = performance.now();

// Restore the module-level runtime values that live outside
// GameState; save.ts carries them in a dedicated section.
if (loadedSave) {
  const rt = loadedSave.runtime;
  simYear = rt?.simYear ?? loadedSave.state.world.age;
  if (rt) {
    eraIndex = rt.eraIndex;
    speedIndex = rt.speedIndex;
    lastCardDrawRealTime = performance.now() - rt.cardDrawElapsedMs;
  } else {
    // Save predates the runtime section: derive the era from the year.
    for (let i = ERA_THRESHOLDS.length - 1; i >= 0; i--) {
      if (simYear >= ERA_THRESHOLDS[i]!) {
        eraIndex = i;
        break;
      }
    }
  }
  console.log('[save] loaded save: year', Math.floor(simYear), 'pop', loadedSave.state.entities.length);
}

// --- Deck of Decisions (P065) --------------------------------
// The 30 world events are shuffled once per run with the world seed.
// A chosen card leaves the deck for the rest of the run; the pending
// world events and the draw countdown are persisted with the save.
let deckState: DeckState = createDeckState(state.world.seed);
let cardScheduler: SchedulerState = createSchedulerState();
let cardRng = mulberry32(state.world.seed ^ 0x9e3779b9);

function restoreCardsFromSave(saved: SaveCards | undefined): void {
  if (!saved || !Array.isArray(saved.remaining) || typeof saved.seed !== 'number') return;
  deckState = restoreDeckState(saved.seed, saved.remaining);
  const now = Date.now();
  const pending: SchedulerState['pending'] = [];
  for (const event of saved.pending ?? []) {
    if (!WORLD_EVENT_BY_ID.has(event.cardId)) continue;
    pending.push({ cardId: event.cardId, inMs: Math.max(0, event.fireAtMs - now) });
  }
  cardScheduler = {
    drawInMs: Math.max(0, (saved.nextDrawAtMs ?? now) - now),
    pending,
  };
  cardRng = mulberry32(deckState.seed ^ 0x9e3779b9);
}

if (loadedSave) restoreCardsFromSave(loadedSave.runtime?.cards);

const simCfg: SimConfig = {
  hungerRate: HUNGER_RATE,
  starvationDamage: STARVATION_DAMAGE,
  eatRate: EAT_RATE,
  eatHungerRelief: EAT_HUNGER_RELIEF,
  hpRegen: HP_REGEN,
  reproHungerMax: 45,
  reproHpMinFraction: 0.7,
  secondsPerYear: SECONDS_PER_YEAR[eraIndex] ?? 2,
  popCapBase: HOME_POP_CAP,
  popCapPerHouse: HOUSE_TIER_BONUSES[state.player.skills.houseTier] ?? 5,
  reproMinAge: REPRO_MIN_AGE_YEARS,
  passiveFactionIncome: PASSIVE_FACTION_INCOME,
  settlementDrainRate: SETTLEMENT_DRAIN_RATE,
  millDistanceThreshold: MILL_DISTANCE_THRESHOLD,
  millCost: MILL_COST,
  millChancePerTick: MILL_CHANCE_PER_TICK,
  millMinSpacing: MILL_MIN_SPACING,
  terrainFoodMax,
  foodRegenBase: FOOD_REGEN_BASE,
  baseSpeed: 1.5,
  seekFoodRadius: 7,
  wanderRadius: 6,
  degradationPerEaten: DEGRADATION_PER_EATEN,
  degradationMax: DEGRADATION_MAX,
  onReproStats: (s) => {
    reproAccum.eligible += s.eligible;
    reproAccum.failedHunger += s.failedHunger;
    reproAccum.failedHp += s.failedHp;
    reproAccum.failedFactionFood += s.failedFactionFood;
  },
};

const SETTLEMENT_CFG = {
  minPop: 4,
  radius: 5,
  minSpacing: SETTLEMENT_MIN_SPACING,
  outpostMinPop: SETTLEMENT_OUTPOST_MIN_POP,
  maxSettlements: MAX_SETTLEMENTS,
};

// --- Fresh-start initialization ------------------------------
// Skipped entirely when a save was loaded: the world, factions,
// creatures and settlements all come from the save.

if (!loadedSave) {

// --- Spawn two factions ------------------------------------

const factionA = makeFaction('Primigenios', state.factions, state.nextFactionId++);
factionA.color = 'hsl(200, 65%, 55%)';
factionA.colorDark = 'hsl(200, 65%, 30%)';
factionA.food = 5;
const factionB = makeFaction('Simbiontes', state.factions, state.nextFactionId++);
factionB.color = 'hsl(40, 65%, 55%)';
factionB.colorDark = 'hsl(40, 65%, 30%)';
factionB.food = 5;

// --- Two walkable starting positions -------------------------
// Pick each faction's spawn in a different quadrant, biased toward local food density.

function pickSpawnInQuadrant(
  qx: 0 | 1,
  qy: 0 | 1,
  rng: () => number,
): { x: number; y: number } {
  const W = state.world.W;
  const H = state.world.H;
  const minX = qx === 0 ? 0 : Math.floor(W / 2);
  const maxX = qx === 0 ? Math.floor(W / 2) : W;
  const minY = qy === 0 ? 0 : Math.floor(H / 2);
  const maxY = qy === 0 ? Math.floor(H / 2) : H;

  let best: { x: number; y: number } | null = null;
  let bestScore = -1;
  for (let i = 0; i < 200; i++) {
    const x = minX + Math.floor(rng() * (maxX - minX));
    const y = minY + Math.floor(rng() * (maxY - minY));
    if (x < 0 || y < 0 || x >= W || y >= H) continue;
    const tile = state.world.tiles[y * W + x];
    if (!tile || tile.t === 'WATER') continue;
    let score = 0;
    for (let dy = -5; dy <= 5; dy++) {
      for (let dx = -5; dx <= 5; dx++) {
        const ix = x + dx;
        const iy = y + dy;
        if (ix < 0 || iy < 0 || ix >= W || iy >= H) continue;
        const t = state.world.tiles[iy * W + ix];
        if (t) score += t.food;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      best = { x, y };
    }
  }
  return best ?? { x: Math.floor(W / 2), y: Math.floor(H / 2) };
}

const pickRand = mulberry32(42);
const startA = pickSpawnInQuadrant(0, 0, pickRand); // top-left
const startB = pickSpawnInQuadrant(1, 1, pickRand); // bottom-right

console.log('startA:', startA, 'startB:', startB);

// Faction-level home anchors: all creatures of a faction share the same
// home, which matches the rendered home-range circle around a settlement.
factionA.homeX = startA.x + 0.5;
factionA.homeY = startA.y + 0.5;
factionB.homeX = startB.x + 0.5;
factionB.homeY = startB.y + 0.5;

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
      state.settlements,
    );
    for (const e of created) state.entities.push(e);
    if (created.length > 0) placed++;
  }
}

spawnCluster(startA.x, startA.y, factionA.id, 2, 42);
spawnCluster(startB.x, startB.y, factionB.id, 2, 43);

console.log('Entities spawned:', state.entities.length);

let landCount = 0;
for (const t of state.world.tiles) {
  if (t && t.t !== 'WATER') landCount++;
}
console.log('Land tiles:', landCount, '/', state.world.W * state.world.H);
}

// --- Size the canvas to the world ---------------------------

initSprites();
markTerrainDirty();

initModalSystem(state);
registerModal('dna', {
  title: 'Árbol de ADN',
  render: renderSkillTree,
});
registerModal('settlement', {
  title: 'Asentamiento',
  render: renderSettlementDossier,
  mode: 'panel',
  tickMs: 500,
});

// P066 — HUD: left dock + right sidebar/topbar binder.
initDock();
initHud();

// Defer the initial sizing to the first animation frame so the CSS
// from P062-c (`#world { position: fixed; inset: 0 }`) is applied
// before we measure #canvas-wrap. Without this, the canvas gets
// sized to a tiny strip (e.g. 1254x34) on boot.
requestAnimationFrame(() => fitCanvasToContainer());
window.addEventListener('resize', fitCanvasToContainer);

let pointerDownX = 0;
let pointerDownY = 0;

canvasEl.addEventListener('pointerdown', (ev) => {
  if (ev.button !== 0) return;
  const rect = canvasEl.getBoundingClientRect();
  pointerDownX = ev.clientX - rect.left;
  pointerDownY = ev.clientY - rect.top;
  beginDrag(camera, ev.clientX, ev.clientY);
  canvasEl.classList.add('dragging');
  canvasEl.setPointerCapture(ev.pointerId);
});
canvasEl.addEventListener('pointermove', (ev) => {
  if (!camera.dragging) return;
  updateDrag(camera, ev.clientX, ev.clientY);
});
canvasEl.addEventListener('pointerup', (ev) => {
  endDrag(camera);
  canvasEl.classList.remove('dragging');
  canvasEl.releasePointerCapture(ev.pointerId);
  const rect = canvasEl.getBoundingClientRect();
  const canvasX = ev.clientX - rect.left;
  const canvasY = ev.clientY - rect.top;
  const dx = canvasX - pointerDownX;
  const dy = canvasY - pointerDownY;
  if (Math.hypot(dx, dy) < 6) {
    handleCanvasClick(canvasX, canvasY, ev.clientX, ev.clientY);
  }
});
canvasEl.addEventListener('pointercancel', () => {
  endDrag(camera);
  canvasEl.classList.remove('dragging');
});

function showToast(message: string): void {
  const toast = document.createElement('div');
  toast.textContent = message;
  Object.assign(toast.style, {
    position: 'fixed',
    left: '50%',
    top: '16px',
    transform: 'translateX(-50%)',
    padding: '8px 12px',
    color: '#c8d4e8',
    background: '#131a2e',
    border: '1px solid #2a3a5e',
    borderRadius: '4px',
    zIndex: '2000',
  });
  document.body.appendChild(toast);
  window.setTimeout(() => toast.remove(), 2200);
}

function handleCanvasClick(
  canvasX: number,
  canvasY: number,
  clientX: number,
  clientY: number,
): void {
  const world = screenToWorld(camera, canvasX, canvasY);
  const wx = world.x / TILE_SIZE;
  const wy = world.y / TILE_SIZE;

  if (state.activeTool === 'house') {
    const tileX = Math.floor(wx);
    const tileY = Math.floor(wy);
    let owner: { faction: GameState['factions'][number]; distance: number } | null = null;
    for (const faction of state.factions) {
      if (faction.extinct) continue;
      let distance = Math.hypot(tileX - faction.homeX, tileY - faction.homeY);
      for (const settlement of state.settlements) {
        if (settlement.faction !== faction.id) continue;
        distance = Math.min(distance, Math.hypot(tileX - settlement.x, tileY - settlement.y));
      }
      if (distance <= HOME_RANGE && (!owner || distance < owner.distance)) {
        owner = { faction, distance };
      }
    }

    if (!owner) {
      showToast('No faction owns this tile');
      return;
    }
    if (owner.faction.food < HOUSE_BUILD_FOOD_COST) {
      showToast('Not enough food (needs 20)');
      return;
    }

    owner.faction.food -= HOUSE_BUILD_FOOD_COST;
    state.settlements.push({
      id: allocateSettlementId(state.settlements),
      kind: 'house',
      faction: owner.faction.id,
      x: tileX,
      y: tileY,
      pop: 0,
      storedFood: 0,
      createdAt: Math.floor(state.world.ageYears),
    });
    return;
  }

  // 1. Settlements first (top layer visually).
  for (const s of state.settlements) {
    const halfPx =
      s.kind === 'capital' ? 16
      : s.kind === 'mill' ? 10
      : s.kind === 'house' ? 5
      : 4;
    const halfTiles = halfPx / TILE_SIZE;
    const padding = 0.3;
    const dx = wx - s.x;
    const dy = wy - s.y;
    if (
      Math.abs(dx) <= halfTiles + padding &&
      Math.abs(dy) <= halfTiles + padding
    ) {
      openModal('settlement', { settlementId: s.id }, { x: clientX, y: clientY });
      return;
    }
  }


}

canvasEl.addEventListener('pointercancel', () => {
  endDrag(camera);
  canvasEl.classList.remove('dragging');
});

canvasEl.addEventListener('wheel', (ev: WheelEvent) => {
  ev.preventDefault();
  const rect = canvasEl.getBoundingClientRect();
  const sx = ev.clientX - rect.left;
  const sy = ev.clientY - rect.top;
  const factor = ev.deltaY < 0 ? 1.15 : 1 / 1.15;
  zoomAt(camera, sx, sy, factor);
}, { passive: false });

window.addEventListener('keydown', (ev: KeyboardEvent) => {
  if (ev.key === '0') {
    camera.zoom = 1;
    clampCamera(camera);
  }
});

// --- Deck of Decisions: real-time driver (P065) -------------
// The dealer's clock runs on wall-clock deltas, not on simulation
// steps, so the 15-minute cadence and the 60 s choice window are the
// same at 1× and at 3×. A paused game ticks nothing at all: the draw
// timer, the invisible event timers and the choice bar all freeze.

let lastRealtimeMs = performance.now();

function isPaused(): boolean {
  return currentSpeed() === 0;
}

/** Fire one chosen card's world event on the plate. */
function fireCard(cardId: string): void {
  const card = WORLD_EVENT_BY_ID.get(cardId);
  if (!card) return;
  const summary = applyWorldEffect(state, card.effect, cardRng);
  markTerrainDirty();
  addLog(
    `🌍 ${card.title}: ${summary}`,
    state,
    card.polarity === 'positive' ? 'info' : 'warn',
  );
  showToast(`${card.polarity === 'positive' ? '🌱' : '🩸'} ${card.title}`);
}

/** Dealer's turn: show the top three cards of the run deck. */
function drawDecision(): void {
  const cards: WorldEventCard[] = [];
  for (const id of drawThreeFrom(deckState)) {
    const card = WORLD_EVENT_BY_ID.get(id);
    if (card) cards.push(card);
  }
  if (cards.length === 0) {
    cardScheduler = { ...cardScheduler, drawInMs: DRAW_INTERVAL_MS };
    return;
  }
  openCardDraw({
    cards,
    rng: cardRng,
    isPaused,
    onPick: (cardId, auto) => {
      deckState = pickCard(deckState, cardId);
      cardScheduler = {
        // The 15-minute cadence restarts at the moment of choice, so
        // the next draw can arrive before this event has fired.
        drawInMs: DRAW_INTERVAL_MS,
        pending: [
          ...cardScheduler.pending,
          { cardId, inMs: assignInvisibleDelay(cardRng) },
        ],
      };
      const card = WORLD_EVENT_BY_ID.get(cardId);
      if (card) {
        addLog(`🃏 ${auto ? 'Elección automática' : 'Elección'}: ${card.title}`, state);
      }
    },
  });
}

function tickCardsRealtime(dtMs: number): void {
  if (isPaused()) return;
  const tick = tickScheduler(cardScheduler, dtMs, false);
  cardScheduler = tick.state;
  for (const event of tick.eventsToFire) fireCard(event.cardId);
  if (isCardDrawOpen()) {
    tickCardDraw(dtMs);
  } else if (tick.drawDue) {
    drawDecision();
  }
}

// --- Render loop --------------------------------------------

setActiveSpeed(currentSpeed());

startLoop({
  step: () => {
    try {
    const realSeconds = SIM_TICK_MS / 1000;
    const eraSecondsPerYear = SECONDS_PER_YEAR[eraIndex] ?? 2;
    simYear += realSeconds / eraSecondsPerYear;
    state.world.age = simYear;

    // Advance eras by year threshold (placeholder until real
    // GDD triggers such as fire or writing are implemented).
    for (let i = ERA_THRESHOLDS.length - 1; i >= 0; i--) {
      if (simYear >= ERA_THRESHOLDS[i]! && eraIndex < i) {
        eraIndex = i;
        console.log('[era] advanced to era', eraIndex, 'at year', Math.floor(simYear));
        break;
      }
    }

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
      state.settlements,
      {
        hungerThreshold: AI_HUNGER_THRESHOLD,
        fightRelation: -20,
        fleeRelation: -40,
        fightRadius: 2.5,
        fleeRadius: 6,
        wanderRadius: 6,
        seekFoodRadius: 7,
        baseSpeed: 1.5,
        homeRange: HOME_RANGE,
        depositRadius: DEPOSIT_RADIUS,
        carryThreshold: CARRY_THRESHOLD,
        millDistanceThreshold: MILL_DISTANCE_THRESHOLD,
        millCost: MILL_COST,
        millChancePerTick: MILL_CHANCE_PER_TICK,
        millMinSpacing: MILL_MIN_SPACING,
        playerSkills: state.player.skills,
      },
      dt,
      state,
    );

    // ---- 2. Aging is handled inside stepSim (in sim years). ----

    // ---- 2b. (removed — natural death is handled inside stepSim,
    // which runs after this age tick and fatals any creature that
    // has reached its personal lifespan. Keeping the check out of
    // main.ts avoids a double-zero and keeps the death path in one place.)

    // ---- 3. Run the ported legacy step (hunger, hp, eat, repro, deaths) ----
    const newborns = stepSim(
      state.world,
      state.entities,
      state.factions,
      simCfg,
      dt,
      state.settlements,
      state.player,
    );

    for (const child of newborns) {
      if (state.entities.length >= MAX_ENTITIES) break;
      child.id = state.nextEntityId++;
      state.entities.push(child);
    }

    const capYr = Math.floor(simYear);
    if (state.entities.length >= MAX_ENTITIES && capYr % 100 === 0 && capYr !== capLastLogYear) {
      capLastLogYear = capYr;
      console.log('[cap] population at ceiling', MAX_ENTITIES, 'year', capYr);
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

    // ---- 4b. Autonomous scout sending ----
    stepAIScouting(
      state.world,
      state.entities,
      state.factions,
      state.settlements,
      activeScouts,
      state.player.skills,
      100, // minFood — use config later
    );

    // ---- 5. Scout exploration (new FSM, P059-b) ----
    stepScoutFSM(state.world, state.factions, state.settlements, activeScouts, SIM_TICK_MS / 1000, state.player.skills.scoutTier);

    // ---- 5b. Scout exploration (OLD — disabled, keep for reference) ----
    /*
    for (let i = activeScouts.length - 1; i >= 0; i--) {
      const scout = activeScouts[i]!;
      if (!scout) continue;

      const dt = SIM_TICK_MS / 1000;

      // Wander target picking — biased to stay in the ring band.
      const distHome = Math.hypot(scout.x - scout.cx, scout.y - scout.cy);
      const hasTarget = scout.tx !== null && scout.ty !== null;
      const reached =
        hasTarget &&
        Math.hypot((scout.tx as number) - scout.x,
                   (scout.ty as number) - scout.y) < 0.2;

      if (!hasTarget || reached) {
        let tries = 0;
        while (tries < 12) {
          tries++;
          // Direction: outward, inward, or random depending on
          // where the scout is relative to the band.
          let baseAngle: number;
          if (distHome < SCOUT_MIN_RADIUS) {
            baseAngle = Math.atan2(
              scout.y - scout.cy, scout.x - scout.cx,
            );
          } else if (distHome > SCOUT_MAX_RADIUS) {
            baseAngle = Math.atan2(
              scout.cy - scout.y, scout.cx - scout.x,
            );
          } else {
            baseAngle = Math.random() * Math.PI * 2;
          }
          // Jitter so it doesn't look radial.
          const angle = baseAngle + (Math.random() - 0.5) * 1.4;
          const step = SCOUT_WANDER_STEP_MIN
            + Math.random() * (SCOUT_WANDER_STEP_MAX - SCOUT_WANDER_STEP_MIN);
          const nx = scout.x + Math.cos(angle) * step;
          const ny = scout.y + Math.sin(angle) * step;
          const ix = Math.floor(nx);
          const iy = Math.floor(ny);
          if (ix < 0 || iy < 0 || ix >= state.world.W || iy >= state.world.H) {
            continue;
          }
          const t = state.world.tiles[iy * state.world.W + ix];
          if (!t || t!.t === 'WATER') continue;
          scout.tx = nx;
          scout.ty = ny;
          break;
        }
      }

      // Move toward target.          if (scout.tx !== null && scout.ty !== null) {
        const dx = scout.tx! - scout.x;
        const dy = scout.ty! - scout.y;
        const d = Math.hypot(dx, dy);
        if (d > 0.01) {
          const s = SCOUT_SPEED * dt;
          const nx = scout.x + (dx / d) * s;
          const ny = scout.y + (dy / d) * s;
          const ix = Math.floor(nx);
          const iy = Math.floor(ny);
          if (ix >= 0 && iy >= 0 && ix < state.world.W && iy < state.world.H) {
            const t = state.world.tiles[iy * state.world.W + ix];
            if (t && t!.t !== 'WATER') {
              scout.x = nx;
              scout.y = ny;
            } else {
              scout.tx = null;
              scout.ty = null;
            }
          } else {
            scout.tx = null;
            scout.ty = null;
          }
        }
      }

      // Lifetime down. 60 s per sim year at era 0.
      scout.lifetime -= dt / 60;

      // Look for a mill spot: scan a small radius around the
      // scout.
      let founded = false;
      let tilesFound = 0;
      let reason: string | null = null;
      if (scout.lifetime > 0) {
        // Ask the pure decision function whether we should found a mill.
        const decision = decideScoutMillFounding({
          scout: { x: scout.x, y: scout.y, faction: scout.faction },
          settlements: state.settlements,
          tiles: state.world.tiles,
          worldW: state.world.W,
          worldH: state.world.H,
          factionFood: state.factions.find((f) => f.id === scout.faction)?.food ?? 0,
        });

        if (decision.shouldFoundMill && decision.targetTileX != null && decision.targetTileY != null) {
          const ix = decision.targetTileX;
          const iy = decision.targetTileY;

          // Spend the mill cost and create the settlement.
          const faction = state.factions.find((f) => f.id === scout.faction);
          if (faction && faction.food >= MILL_COST) {
            faction.food -= MILL_COST;
            const maxId = state.settlements.length === 0
              ? 0
              : Math.max(...state.settlements.map((s) => s.id));
            state.settlements.push({
              id: maxId + 1,
              x: ix + 0.5,
              y: iy + 0.5,
              faction: scout.faction,
              pop: 0,
              createdAt: state.world.age,
              kind: 'mill',
              storedFood: 0,
            });
            addLog(`🧭 Explorador encontró un buen sitio en (${ix}, ${iy}).`, state);
            founded = true;
          }
        }

        if (!founded) {
          reason = decision.reason ?? (tilesFound === 0 ? 'no fertile tile with food in scan radius' : 'unknown');
        }
      }

      // Despawn on found, lifetime over, or out of bounds.
      if (
        founded ||
        scout.lifetime <= 0 ||
        scout.x < 0 || scout.y < 0
        || scout.x >= state.world.W || scout.y >= state.world.H
      ) {
        if (!founded && scout.lifetime <= 0) {
          addLog(`🧭 Explorador regresó sin encontrar sitio (${reason ?? 'lifetime'}).`, state);
        }
        activeScouts.splice(i, 1);
      }
    }
*/

    // ---- 6. Reproduction diagnostic every 50 simulated years ----
    const yr = Math.floor(simYear);
    if (yr % 50 === 0 && yr !== reproAccum.lastLogYear) {
      reproAccum.lastLogYear = yr;
      console.log(
        `[repro] year=${yr} pop=${state.entities.length} eligible=${reproAccum.eligible} failedHunger=${reproAccum.failedHunger} failedHp=${reproAccum.failedHp} failedFactionFood=${reproAccum.failedFactionFood}`,
      );
      reproAccum.eligible = 0;
      reproAccum.failedHunger = 0;
      reproAccum.failedHp = 0;
      reproAccum.failedFactionFood = 0;
    }

    // ---- Per-faction diagnostic every 100 simulated years ----
    if (yr % 100 === 0 && yr !== (window as any).__lastFactionLogYear) {
      (window as any).__lastFactionLogYear = yr;
      logFactionStats(state.factions, state.entities, state.settlements);
    }

    // ---- Population/comida snapshot at t=30/60/120s ----
    const snapshotYr = Math.floor(simYear);
    if ([30, 60, 120, 180].includes(snapshotYr) && snapshotYr !== popSnapYr) {
      popSnapYr = snapshotYr;
      let foodSum = 0;
      for (const t of state.world.tiles) {
        if (t && t.t !== 'WATER') foodSum += t.food;
      }
      console.log(
        `[snapshot] year=${snapshotYr} pop=${state.entities.length} food=${foodSum.toFixed(0)}`,
      );
    }

    } catch (err) {
      console.error('[step] uncaught exception:', err);
    }
  },
  render: () => {
    renderWorld(state, target, camera, activeScouts);
    updateHud(state, activeScouts.length);

    const nowMs = performance.now();
    const realDt = Math.min(250, Math.max(0, nowMs - lastRealtimeMs));
    lastRealtimeMs = nowMs;
    tickCardsRealtime(realDt);

    if (isPaused()) showPauseOverlay();
    else hidePauseOverlay();
  },
  getSpeedMultiplier: () => currentSpeed(),
});

if (DEBUG) {
  const debugBtn = document.querySelector<HTMLButtonElement>(
    '#hud-speeds .hud-speed-btn[data-speed="10"]',
  );
  if (debugBtn) debugBtn.hidden = false;
}

document
  .querySelectorAll<HTMLButtonElement>('#hud-speeds .hud-speed-btn[data-speed]')
  .forEach((btn) => {
    btn.addEventListener('click', () => {
      const v = Number(btn.dataset.speed);
      const idx = AVAILABLE_SPEEDS.indexOf(v);
      speedIndex = idx >= 0 ? idx : 1;
      setActiveSpeed(currentSpeed());
    });
  });

document
  .querySelector<HTMLButtonElement>('#hud-speeds [data-action="pause"]')
  ?.addEventListener('click', () => {
    speedIndex = 0;
    setActiveSpeed(currentSpeed());
  });

document
  .querySelector<HTMLButtonElement>('#hud-speeds [data-action="play"]')
  ?.addEventListener('click', () => {
    // Play is a resume indicator: 1x when coming back from a pause.
    const normal = AVAILABLE_SPEEDS.indexOf(1);
    speedIndex = normal >= 0 ? normal : 1;
    setActiveSpeed(currentSpeed());
  });

// --- Autosave -------------------------------------------------
// Persist every SAVE_INTERVAL_MS and whenever the tab goes away
// so a reload resumes where the player left off.

/** Deck + pending events as absolute timestamps (P065). */
function cardsRuntime(): SaveCards {
  const now = Date.now();
  return {
    seed: deckState.seed,
    remaining: [...deckState.remaining],
    nextDrawAtMs: now + cardScheduler.drawInMs,
    pending: cardScheduler.pending.map((event) => ({
      cardId: event.cardId,
      fireAtMs: now + event.inMs,
    })),
  };
}

/** Persist the run into the active slot, metadata included. */
function saveNow(): boolean {
  const ok = writeSlot(slot, buildSaveFile(state, {
    eraIndex,
    simYear,
    speedIndex,
    cardDrawElapsedMs: performance.now() - lastCardDrawRealTime,
    cards: cardsRuntime(),
  }), {
    name: slotName,
    year: Math.floor(simYear),
    population: state.entities.length,
  });
  if (!ok) console.warn('[save] could not write slot', slot);
  return ok;
}

// Write once as soon as the game starts, so a freshly named slot has
// its metadata (and a loaded run refreshes its year/population).
saveNow();

setInterval(saveNow, SAVE_INTERVAL_MS);

window.addEventListener('beforeunload', () => {
  saveNow();
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    saveNow();
  }
});

// --- Pause bar: Guardar / Salir al menú -----------------------
// D1: "Guardar" exists only inside the game, never in the menu.

document.getElementById('btn-save-now')?.addEventListener('click', () => {
  showToast(saveNow() ? 'Partida guardada' : 'No se pudo guardar');
});

document.getElementById('btn-exit-menu')?.addEventListener('click', () => {
  saveNow();
  window.location.reload();
});
}

// --- Boot: legacy migration + main menu (P064) ----------------

migrateLegacySave();

const menuHandlers: MainMenuHandlers = {
  onStartGame: (slot, mode, name) => startGame(slot, mode, name),
};

showMainMenu(menuHandlers);
