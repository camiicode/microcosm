import type { GameState, Scout } from "../core/state";
import { TERRAIN_COLOR } from "../world/terrain";
import { HOME_RANGE, TILE_SIZE } from "../core/config";
import { terrainFoodMax } from "../sim/tick";
import type { Camera } from "./camera";

interface SpriteRegistry {
  grass: HTMLImageElement | null;
  sand: HTMLImageElement | null;
  snow: HTMLImageElement | null;
  stone: HTMLImageElement | null;
  wheat: HTMLImageElement | null;
  villager: HTMLImageElement | null;
  capital: HTMLImageElement | null;
  mill: HTMLImageElement | null;
  house: HTMLImageElement | null;
}

const sprites: SpriteRegistry = {
  grass: null,
  sand: null,
  snow: null,
  stone: null,
  wheat: null,
  villager: null,
  capital: null,
  mill: null,
  house: null,
};

function loadSprite(url: string): HTMLImageElement | null {
  const img = new Image();
  img.src = url;
  img.onload = () => {
    markTerrainDirty();
  };
  img.onerror = () => {
    console.warn("[sprite] failed to load", url);
  };
  return img;
}

export function initSprites(): void {
  sprites.grass = loadSprite("/sprites/terrain/grass.png");
  sprites.sand = loadSprite("/sprites/terrain/sand.png");
  sprites.snow = loadSprite("/sprites/terrain/snow.png");
  sprites.stone = loadSprite("/sprites/terrain/stone.png");
  sprites.wheat = loadSprite("/sprites/overlay/wheat.png");
  sprites.villager = loadSprite("/sprites/creatures/villager.png");
  sprites.capital = loadSprite("/sprites/structures/capital.png");
  sprites.mill = loadSprite("/sprites/structures/mill.png");
  sprites.house = loadSprite("/sprites/structures/house.png");
}

function spriteReady(img: HTMLImageElement | null): img is HTMLImageElement {
  return img !== null && img.complete && img.naturalWidth > 0;
}

function terrainSpriteFor(type: string): HTMLImageElement | null {
  if (type === "GRASS") return sprites.grass;
  if (type === "SAND") return sprites.sand;
  if (type === "SNOW") return sprites.snow;
  if (type === "MOUNTAIN") return sprites.stone;
  return null;
}

const TERRAIN_INDEX = (t: string): number => {
  if (t === "WATER") return 0;
  if (t === "SAND") return 1;
  if (t === "GRASS") return 2;
  if (t === "FOREST") return 3;
  if (t === "MOUNTAIN") return 4;
  return 5;
};

let terrainCache: HTMLCanvasElement | null = null;
let terrainCacheCtx: CanvasRenderingContext2D | null = null;
let terrainDirty = true;

let wheatCache: HTMLCanvasElement | null = null;
let wheatCacheCtx: CanvasRenderingContext2D | null = null;
let wheatFrameCounter = 0;

/** Call this when the terrain changes (terraform, degrade,
 *  worldgen). The next render pass rebuilds the cache. */
export function markTerrainDirty(): void {
  terrainDirty = true;
  markWheatDirty();
}

/** Called when tile.fertile or tile.t changes, so the wheat
 *  cache is rebuilt. Also called by markTerrainDirty. */
export function markWheatDirty(): void {
  wheatFrameCounter = 999; // force immediate rebuild
}

function buildTerrainCache(world: import("../core/state").WorldState): void {
  if (!terrainCache) {
    terrainCache = document.createElement("canvas");
    terrainCacheCtx = terrainCache.getContext("2d");
  }
  const tile = TILE_SIZE;
  const cw = world.W * tile;
  const ch = world.H * tile;
  if (terrainCache.width !== cw || terrainCache.height !== ch) {
    terrainCache.width = cw;
    terrainCache.height = ch;
  }
  const c = terrainCacheCtx;
  if (!c) return;
  c.imageSmoothingEnabled = false;
  c.clearRect(0, 0, cw, ch);
  const tiles = world.tiles;
  for (let y = 0; y < world.H; y++) {
    for (let x = 0; x < world.W; x++) {
      const t = tiles[y * world.W + x];
      if (!t) continue;
      const fallbackColor = TERRAIN_COLOR[TERRAIN_INDEX(t.t)] ?? "#000";
      drawTerrainTile(c, t.t, x * tile, y * tile, tile, fallbackColor);
    }
  }
  terrainDirty = false;
}

export interface RenderTarget {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
}

export function resizeCanvasToViewport(
  target: RenderTarget,
  viewW: number,
  viewH: number,
): void {
  target.canvas.width = viewW;
  target.canvas.height = viewH;
}

function drawTerrainTile(
  ctx: CanvasRenderingContext2D,
  tileType: string,
  px: number,
  py: number,
  size: number,
  fallbackColor: string,
): void {
  const sprite = terrainSpriteFor(tileType);
  if (spriteReady(sprite)) {
    ctx.drawImage(sprite, px, py, size, size);
  } else {
    ctx.fillStyle = fallbackColor;
    ctx.fillRect(px, py, size, size);
  }
}

export function renderWorld(
  state: GameState,
  target: RenderTarget,
  camera: Camera,
  activeScouts: readonly Scout[],
): void {
  const { ctx } = target;

  ctx.imageSmoothingEnabled = false;
  ctx.save();
  ctx.translate(-camera.x * camera.zoom, -camera.y * camera.zoom);
  ctx.scale(camera.zoom, camera.zoom);

  if (terrainDirty || !terrainCache) {
    buildTerrainCache(state.world);
  }
  if (terrainCache) {
    ctx.drawImage(terrainCache, 0, 0);
  }

  // Food overlay — wheat cache, rebuilt every 6 frames.
  wheatFrameCounter += 1;
  if (wheatFrameCounter >= 6) {
    wheatFrameCounter = 0;
    buildWheatCache(state.world);
  }
  if (wheatCache) {
    ctx.drawImage(wheatCache, 0, 0);
  }

  // Home range hint — faint ring around each settlement,
  // scaled by kind: capitals full range, outposts 60%,
  // mills a small deposit zone (25%). Decorative: drawn
  // below entities so it never overlays the villagers.
  ctx.strokeStyle = "rgba(255, 255, 255, 0.5)";
  ctx.lineWidth = 1;
  for (const s of state.settlements) {
    const cx = s.x * 6;
    const cy = s.y * 6;
    let radiusTiles: number;
    if (s.kind === "capital") {
      radiusTiles = HOME_RANGE; // 15
    } else if (s.kind === "outpost") {
      radiusTiles = HOME_RANGE * 0.6; // 9
    } else if (s.kind === "house") {
      radiusTiles = 5;
    } else {
      radiusTiles = HOME_RANGE * 0.25; // ~3.75 for mills
    }
    const r = radiusTiles * 6;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Entities.
  for (const e of state.entities) {
    const faction = factionsById(e.faction, state.factions);
    if (!faction) continue;
    const px = e.x * 6;
    const py = e.y * 6;
    if (spriteReady(sprites.villager)) {
      ctx.drawImage(sprites.villager, px - 3, py - 3, 8, 8);
    } else {
      ctx.fillStyle = faction.color;
      ctx.fillRect(px - 2, py - 2, 4, 4);
    }
    if (e.state === "FIGHT") {
      ctx.fillStyle = "#ff4444";
      ctx.fillRect(px - 1, py - 4, 2, 1);
    } else if (e.state === "SEEK_FOOD") {
      ctx.fillStyle = "#ffdd44";
      ctx.fillRect(px - 1, py - 4, 2, 1);
    }
    if (e.state === "DEPOSIT" && e.carriedFood > 0) {
      const fill = Math.min(1, e.carriedFood / 5);
      ctx.fillStyle = `rgba(244, 211, 94, ${0.6 + 0.4 * fill})`;
      ctx.fillRect(px - 2, py - 7, 4, 3);
      // dark outline so it contrasts on any terrain
      ctx.strokeStyle = "rgba(0, 0, 0, 0.6)";
      ctx.lineWidth = 1;
      ctx.strokeRect(px - 2.5, py - 7.5, 5, 4);
    }
  }

  // Scouts — exploration indicator, drawn above settlements.
  ctx.fillStyle = "#fbbf24";
  ctx.strokeStyle = "#000";
  ctx.lineWidth = 1;
  for (const scout of activeScouts) {
    const px = scout.x * TILE_SIZE;
    const py = scout.y * TILE_SIZE;
    ctx.beginPath();
    ctx.arc(px, py, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Settlements — interactive layer, drawn above entities.
  // Capital and mill now use sprites when loaded; outposts keep
  // the colored square. Dark halo is only on the fallback square.
  const TILE = TILE_SIZE;
  for (const s of state.settlements) {
    const faction = factionsById(s.faction, state.factions);
    if (!faction) continue;
    if (s.kind === "capital") {
      if (spriteReady(sprites.capital)) {
        ctx.drawImage(
          sprites.capital,
          s.x * TILE - 16,
          s.y * TILE - 16,
          32,
          32,
        );
      } else {
        const size = 16;
        const half = size / 2;
        const px = s.x * TILE - half;
        const py = s.y * TILE - half;
        // dark contrast halo (fallback only)
        ctx.strokeStyle = "rgba(0, 0, 0, 0.6)";
        ctx.lineWidth = 3;
        ctx.strokeRect(px - 1.5, py - 1.5, size + 3, size + 3);
        // faction fill
        ctx.fillStyle = faction.colorDark;
        ctx.fillRect(px, py, size, size);
        // faction-colored inner stroke (inset by 0.5px)
        ctx.strokeStyle = faction.color;
        ctx.lineWidth = 2;
        ctx.strokeRect(px + 0.5, py + 0.5, size - 1, size - 1);
      }
    } else if (s.kind === "mill") {
      if (spriteReady(sprites.mill)) {
        ctx.drawImage(sprites.mill, s.x * TILE - 10, s.y * TILE - 10, 20, 20);
      } else {
        const size = 10;
        const half = size / 2;
        const px = s.x * TILE - half;
        const py = s.y * TILE - half;
        // dark contrast halo (fallback only)
        ctx.strokeStyle = "rgba(0, 0, 0, 0.6)";
        ctx.lineWidth = 3;
        ctx.strokeRect(px - 1.5, py - 1.5, size + 3, size + 3);
        // brown fill
        ctx.fillStyle = "rgb(139, 90, 43)";
        ctx.fillRect(px, py, size, size);
        // faction-colored inner stroke (inset by 0.5px)
        ctx.strokeStyle = faction.color;
        ctx.lineWidth = 1;
        ctx.strokeRect(px + 0.5, py + 0.5, size - 1, size - 1);
      }
    } else if (s.kind === "house") {
      if (spriteReady(sprites.house)) {
        ctx.drawImage(sprites.house, s.x * TILE - 5, s.y * TILE - 5, 10, 10);
      } else {
        const size = 10;
        const half = size / 2;
        const px = s.x * TILE - half;
        const py = s.y * TILE - half;
        // dark contrast halo (fallback only)
        ctx.strokeStyle = "rgba(0, 0, 0, 0.6)";
        ctx.lineWidth = 3;
        ctx.strokeRect(px - 1.5, py - 1.5, size + 3, size + 3);
        // faction fill (lighter shade)
        ctx.fillStyle = faction.color;
        ctx.globalAlpha = 0.85;
        ctx.fillRect(px, py, size, size);
        ctx.globalAlpha = 1;
        // faction-colored inner stroke (inset by 0.5px)
        ctx.strokeStyle = faction.color;
        ctx.lineWidth = 1;
        ctx.strokeRect(px + 0.5, py + 0.5, size - 1, size - 1);
      }
    } else {
      // Outpost: keep existing 8x8 colored square, no sprite yet.
      const size = 8;
      const half = size / 2;
      const px = s.x * TILE - half;
      const py = s.y * TILE - half;
      // dark contrast halo
      ctx.strokeStyle = "rgba(0, 0, 0, 0.6)";
      ctx.lineWidth = 3;
      ctx.strokeRect(px - 1.5, py - 1.5, size + 3, size + 3);
      // faction fill
      ctx.fillStyle = faction.colorDark;
      ctx.fillRect(px, py, size, size);
      // faction-colored inner stroke (inset by 0.5px)
      ctx.strokeStyle = faction.color;
      ctx.lineWidth = 1;
      ctx.strokeRect(px + 0.5, py + 0.5, size - 1, size - 1);
    }
  }

  ctx.restore();
}

function buildWheatCache(world: import("../core/state").WorldState): void {
  if (!wheatCache) {
    wheatCache = document.createElement("canvas");
    wheatCacheCtx = wheatCache.getContext("2d");
  }
  const tile = TILE_SIZE;
  const cw = world.W * tile;
  const ch = world.H * tile;
  if (wheatCache.width !== cw || wheatCache.height !== ch) {
    wheatCache.width = cw;
    wheatCache.height = ch;
  }
  const c = wheatCacheCtx;
  if (!c) return;
  c.imageSmoothingEnabled = false;
  c.clearRect(0, 0, cw, ch);
  const tiles = world.tiles;
  for (let y = 0; y < world.H; y++) {
    for (let x = 0; x < world.W; x++) {
      const t = tiles[y * world.W + x];
      if (!t) continue;
      if (!t.fertile || t.food <= 1) continue;
      const cap = terrainFoodMax(t);
      const alpha = cap > 0 ? Math.min(1, t.food / cap) : 0;
      c.globalAlpha = alpha;
      if (spriteReady(sprites.wheat)) {
        c.drawImage(sprites.wheat, x * tile, y * tile, tile, tile);
      } else {
        c.fillStyle = "rgb(255, 0, 255)";
        c.fillRect(x * tile, y * tile, tile, tile);
      }
    }
  }
  c.globalAlpha = 1;
}

function factionsById(
  id: number,
  factions: GameState["factions"],
): { color: string; colorDark: string } | undefined {
  const f = factions.find((ff) => ff.id === id);
  return f ? { color: f.color, colorDark: f.colorDark } : undefined;
}
