import './styles/main.css';
import type { GameState } from './core/state';
import { TILE_SIZE } from './core/config';
import { generateWorld } from './world/generator';
import { startLoop } from './core/loop';
import { renderWorld, resizeCanvas, type RenderTarget } from './render/canvas';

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

// --- Size the canvas to the world ---------------------------

resizeCanvas(target, state.world.W, state.world.H, TILE_SIZE);

// --- Render loop --------------------------------------------

startLoop(() => {
  renderWorld(state, target);
});
