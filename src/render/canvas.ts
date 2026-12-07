import type { GameState, Scout } from "../core/state";
import { TERRAIN_COLOR } from "../world/terrain";
import {
  HOME_RANGE,
  HOUSE_SIZE,
  TILE_SIZE,
  PETRI_DISH_RADIUS_FRACTION,
  ICE_BAND_TILES,
  GLASS_REFLECTION_PX,
} from "../core/config";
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
  loadDeskBackground();
}

/** Pixel-art desk backdrop (P063-h). Module-level so it survives frames;
 *  loaded once from initSprites. */
let deskImage: HTMLImageElement | null = null;
let deskLoaded = false;

/** Lazy-load the metal desk background. Idempotent: only the first call
 *  creates an Image. Until it resolves, renderWorld paints a flat fill so
 *  the frame is never left un-painted. */
function loadDeskBackground(): void {
  if (deskLoaded) return;
  deskLoaded = true;
  const img = new Image();
  img.src = "/background/background-1.jpg";
  img.onload = () => {
    deskImage = img;
  };
  img.onerror = () => {
    console.warn("[desk] failed to load background image");
  };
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

export const TERRAIN_INDEX = (t: string): number => {
  if (t === "WATER") return 0;
  if (t === "SAND") return 1;
  if (t === "GRASS") return 2;
  if (t === "FOREST") return 3;
  if (t === "MOUNTAIN") return 4;
  if (t === "ICE") return 6;
  return 5;
};

/**
 * True if the axis-aligned pixel rect of tile (tx, ty) intersects the dish
 * circle that renderWorld clips to, so buildTerrainCache can skip tiles whose
 * pixels would be discarded anyway (P063-f-real).
 *
 * Exact rect-circle intersection: clamp the dish centre into the tile rect and
 * compare that nearest point against the radius. Sampling only the four corners
 * plus the centre would be subtly wrong - a circle can cross a tile edge to
 * edge while missing all five points - and clamping costs no more.
 */
export function isTileVisibleInDish(
  tx: number,
  ty: number,
  worldW: number,
  worldH: number,
  tileSize: number,
  radiusFraction: number,
): boolean {
  const cx = (worldW * tileSize) / 2;
  const cy = (worldH * tileSize) / 2;
  const r = Math.min(worldW, worldH) * tileSize * radiusFraction;
  const r2 = r * r;
  const px0 = tx * tileSize;
  const py0 = ty * tileSize;
  const px1 = px0 + tileSize;
  const py1 = py0 + tileSize;
  const nx = Math.max(px0, Math.min(cx, px1));
  const ny = Math.max(py0, Math.min(cy, py1));
  const dx = nx - cx;
  const dy = ny - cy;
  return dx * dx + dy * dy <= r2;
}

/** World-space AABB of what the camera can currently see. */
export interface WorldAABB {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

/**
 * Viewport rectangle in WORLD pixels, derived from the camera transform that
 * renderWorld applies (`translate(-x*zoom)` then `scale(zoom)`): a world point
 * w lands on screen at (w - camera.x) * zoom, so the visible world range is
 * [camera.x, camera.x + viewW / zoom] (P063-g).
 *
 * Pure: no DOM reads. `canvas` is only a fallback for a camera whose viewport
 * has not been set yet (first frame / off-screen canvas), and a degenerate
 * viewport collapses the box to a point instead of throwing.
 */
export function getViewportWorldAABB(
  camera: { x: number; y: number; zoom: number; viewW: number; viewH: number },
  canvas: { width: number; height: number },
): WorldAABB {
  const viewW = camera.viewW > 0 ? camera.viewW : canvas.width;
  const viewH = camera.viewH > 0 ? camera.viewH : canvas.height;
  // Guard against a zero/negative zoom: dividing by it would give Infinity and
  // every entity would be "visible", defeating the cull. 1 is the identity.
  const zoom = camera.zoom > 0 ? camera.zoom : 1;
  return {
    minX: camera.x,
    minY: camera.y,
    maxX: camera.x + viewW / zoom,
    maxY: camera.y + viewH / zoom,
  };
}

/**
 * True when a square of half-extent `half` centred on (px, py) - both in WORLD
 * pixels - touches the viewport AABB. Touching counts as visible (`>=`/`<=`),
 * so a sprite that is exactly half off-screen is still drawn and nothing pops
 * at the edges (D3).
 */
export function entityVisible(
  px: number,
  py: number,
  half: number,
  aabb: WorldAABB,
): boolean {
  return (
    px + half >= aabb.minX &&
    px - half <= aabb.maxX &&
    py + half >= aabb.minY &&
    py - half <= aabb.maxY
  );
}

/** Largest world-space half-extent each dynamic draw loop can paint, so the
 *  cull never clips a partially visible mark (P063-g D3).
 *  - creature: 8x8 sprite drawn at (px-3, py-3) plus the 4x3 carried-food
 *    marker 7 px above the centre -> 8 covers both.
 *  - scout: filled circle of radius 3.
 *  - settlement: by kind, matching the fillRect/drawImage extents below
 *    (capital ±8, mill ±10, house 0..+10, outpost ±4 plus a 3 px halo). */
export const ENTITY_HALF_PX = 8;
export const SCOUT_HALF_PX = 3;
export const SETTLEMENT_HALF_PX = {
  capital: 8,
  mill: 10,
  house: 10,
  outpost: 6,
} as const;

/** Feature flag for the dynamic-loop viewport cull. Exported so the opt-in
 *  renderPerf benchmark can time the culled and unculled paths in one process
 *  (D1). Game code never flips it. */
export let viewportCulling = true;

export function setViewportCulling(on: boolean): void {
  viewportCulling = on;
}

let terrainCache: HTMLCanvasElement | null = null;
let terrainCacheCtx: CanvasRenderingContext2D | null = null;
let terrainDirty = true;

/** Read-only handle to the offscreen terrain cache, used by the HUD
 *  minimap (P066). Null until the first frame has built it. Never
 *  mutate the returned canvas. */
export function getTerrainCache(): HTMLCanvasElement | null {
  return terrainCache;
}

let wheatCache: HTMLCanvasElement | null = null;
let wheatCacheCtx: CanvasRenderingContext2D | null = null;
let wheatFrameCounter = 0;

/** Set to true whenever the wheat cache must be rebuilt (worldgen, terrain
 *  degradation, sprite load). Cleared after buildWheatCache runs. Replaces the
 *  old "rebuild every 6 frames" heuristic with a dirty-flag (P063-e). */
let wheatDirty = true;

/** Frames between forced wheat rebuilds when nothing marked the cache dirty.
 *  24 frames is ~0.4 s at 60 FPS: fast enough that food regrowth still looks
 *  live, but 4x fewer full-grid scans than the old 6-frame cadence. */
export const WHEAT_FALLBACK_FRAMES = 24;

/** Pure scheduling predicate for the wheat cache. `framesSinceRebuild` is the
 *  counter AFTER this frame increment. Dirty frames rebuild immediately (so
 *  worldgen / degradation / sprite load are never stale); the frame fallback
 *  bounds the cost of the continuous food drift from regrowth and eating,
 *  which deliberately does NOT call markWheatDirty. */
export function shouldRebuildWheat(
  dirty: boolean,
  framesSinceRebuild: number,
): boolean {
  return dirty || framesSinceRebuild >= WHEAT_FALLBACK_FRAMES;
}

/** Call this when the terrain changes (terraform, degrade,
 *  worldgen). The next render pass rebuilds the cache. */
export function markTerrainDirty(): void {
  terrainDirty = true;
  markWheatDirty();
}

/** Called when tile.fertile or tile.t changes, so the wheat
 *  cache is rebuilt. Also called by markTerrainDirty. Only structural
 *  changes belong here: food quantities drift every tick (regrowth,
 *  eating) and are picked up by the WHEAT_FALLBACK_FRAMES cadence. */
export function markWheatDirty(): void {
  wheatDirty = true;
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
      // Skip tiles wholly outside the dish clip: renderWorld discards those
      // pixels anyway, so drawing them is wasted work (P063-f-real).
      const inDish = isTileVisibleInDish(
        x,
        y,
        world.W,
        world.H,
        tile,
        PETRI_DISH_RADIUS_FRACTION,
      );
      if (!inDish) continue;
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

export const LOD_TACTICAL_THRESHOLD = 1.5;

export type LodLevel = "detail" | "tactical";

export function computeLodLevel(zoom: number): LodLevel {
  return zoom >= LOD_TACTICAL_THRESHOLD ? "detail" : "tactical";
}

export function renderWorld(
  state: GameState,
  target: RenderTarget,
  camera: Camera,
  activeScouts: readonly Scout[],
): void {
  const { ctx } = target;

  // Clear the previous frame so old scales do not bleed through on zoom changes.
  ctx.clearRect(0, 0, target.canvas.width, target.canvas.height);

  // Metal desk background (P063-h): a preloaded photographic image drawn in
  // canvas coords, so the desk does not move with the camera. "cover"
  // semantics: scale by the larger ratio and centre, so the image fills the
  // viewport without distortion. Falls back to a flat fill until it loads.
  // The desk asset is photographic (1024x1024 JPEG), not pixel art, so it is
  // scaled with smoothing on. Set explicitly here because canvas state persists
  // across frames and the terrain path below disables smoothing: without this
  // line the desk would be sampled differently on the first frame than on the
  // rest.
  ctx.imageSmoothingEnabled = true;
  if (deskImage && deskImage.width > 0 && deskImage.height > 0) {
    const scale = Math.max(
      target.canvas.width / deskImage.width,
      target.canvas.height / deskImage.height,
    );
    const dw = deskImage.width * scale;
    const dh = deskImage.height * scale;
    ctx.drawImage(
      deskImage,
      (target.canvas.width - dw) / 2,
      (target.canvas.height - dh) / 2,
      dw,
      dh,
    );
  } else {
    ctx.fillStyle = "#2b2b2b";
    ctx.fillRect(0, 0, target.canvas.width, target.canvas.height);
  }

  ctx.imageSmoothingEnabled = false;
  ctx.save();
  ctx.translate(-camera.x * camera.zoom, -camera.y * camera.zoom);
  ctx.scale(camera.zoom, camera.zoom);

  // Viewport AABB in world pixels (P063-g). Computed once per frame from the
  // camera transform and applied to every dynamic draw loop below; the LOD
  // branch is untouched and still runs after the cull sizes are chosen.
  const viewportAABB = getViewportWorldAABB(camera, target.canvas);

  // Petri dish geometry, in world coordinates (so it moves with the camera).
  const dishCx = (state.world.W * TILE_SIZE) / 2;
  const dishCy = (state.world.H * TILE_SIZE) / 2;
  const dishRadius =
    Math.min(state.world.W, state.world.H) *
    TILE_SIZE *
    PETRI_DISH_RADIUS_FRACTION;

  // Agar medium: radial gradient from a lighter core to a darker rim,
  // confined to the dish circle.
  const agarGrad = ctx.createRadialGradient(
    dishCx,
    dishCy,
    40,
    dishCx,
    dishCy,
    dishRadius,
  );
  agarGrad.addColorStop(0, "#1f5e7a");
  agarGrad.addColorStop(1, "#0d2a3d");
  ctx.beginPath();
  ctx.arc(dishCx, dishCy, dishRadius, 0, Math.PI * 2);
  ctx.fillStyle = agarGrad;
  ctx.fill();

  // Clip everything below to the dish so ICE outside the plate and any
  // future out-of-bounds draw cannot leak onto the metal desk.
  ctx.beginPath();
  ctx.arc(dishCx, dishCy, dishRadius, 0, Math.PI * 2);
  ctx.clip();

  if (terrainDirty || !terrainCache) {
    buildTerrainCache(state.world);
  }
  if (terrainCache) {
    ctx.drawImage(terrainCache, 0, 0);
  }

  // Wheat overlay. Rebuilds only when the cache is dirty (worldgen, terrain
  // degrade, sprite load) or every WHEAT_FALLBACK_FRAMES frames to pick up the
  // food regrowth/eating drift that happens every tick (P063-e).
  wheatFrameCounter += 1;
  if (shouldRebuildWheat(wheatDirty, wheatFrameCounter)) {
    wheatFrameCounter = 0;
    buildWheatCache(state.world);
    wheatDirty = false;
  }
  if (wheatCache) {
    ctx.drawImage(wheatCache, 0, 0);
  }

  // Agar medium rim (P063-b3b4c): the radial gradient painted above is 100%
  // hidden under the opaque terrainCache, so the agar only exists visually if
  // it is painted a second time on top of the terrain. It is confined to the
  // ICE band annulus [R - band, R] - the same ring worldgen freezes - so it
  // reads as medium meeting glass, and it is translucent so the pale ICE
  // underneath still shows through instead of being covered.
  const iceBandPx = ICE_BAND_TILES * TILE_SIZE;
  const bandInner = Math.max(0, dishRadius - iceBandPx);
  if (bandInner < dishRadius) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(dishCx, dishCy, dishRadius, 0, Math.PI * 2);
    ctx.arc(dishCx, dishCy, bandInner, 0, Math.PI * 2, true);
    ctx.clip();
    const agarRim = ctx.createRadialGradient(
      dishCx,
      dishCy,
      bandInner,
      dishCx,
      dishCy,
      dishRadius,
    );
    // Kept light on purpose: the band must still read as pale ICE (D1), so the
    // medium only tints it towards teal as it approaches the glass.
    agarRim.addColorStop(0, "rgba(64, 150, 170, 0.28)");
    agarRim.addColorStop(1, "rgba(20, 70, 92, 0.55)");
    // Fill the whole dish disc; the annulus clip keeps it to the band. Path
    // fill (not fillRect) on purpose: fillRect is the desk-background signal
    // that deskBackground.test.ts counts per frame.
    ctx.beginPath();
    ctx.arc(dishCx, dishCy, dishRadius, 0, Math.PI * 2);
    ctx.fillStyle = agarRim;
    ctx.fill();
    ctx.restore();
  }

  // Double glass ring: outer white highlight + inner cold-blue refraction.
  // Drawn after the terrain cache so it sits on top of the ICE rim, and
  // before the LOD branch because the tactical path returns early.
  ctx.beginPath();
  ctx.arc(dishCx, dishCy, dishRadius, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(dishCx, dishCy, dishRadius - 3, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(180, 230, 255, 0.45)";
  ctx.lineWidth = 2;
  ctx.stroke();

  // Glass reflection (P063-b4/c): a low-alpha diagonal sheen across the outer
  // rim, top-left -> bottom-right, so the edge reads as glass instead of as a
  // flat outline. Clipped to a GLASS_REFLECTION_PX annulus so it never veils
  // the terrain or the ICE band.
  if (dishRadius > GLASS_REFLECTION_PX) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(dishCx, dishCy, dishRadius, 0, Math.PI * 2);
    ctx.arc(
      dishCx,
      dishCy,
      dishRadius - GLASS_REFLECTION_PX,
      0,
      Math.PI * 2,
      true,
    );
    ctx.clip();
    const sheen = ctx.createLinearGradient(
      dishCx - dishRadius,
      dishCy - dishRadius,
      dishCx + dishRadius,
      dishCy + dishRadius,
    );
    sheen.addColorStop(0, "rgba(255, 255, 255, 0.3)");
    sheen.addColorStop(0.35, "rgba(255, 255, 255, 0.06)");
    sheen.addColorStop(0.65, "rgba(255, 255, 255, 0)");
    sheen.addColorStop(1, "rgba(255, 255, 255, 0.16)");
    ctx.beginPath();
    ctx.arc(dishCx, dishCy, dishRadius, 0, Math.PI * 2);
    ctx.fillStyle = sheen;
    ctx.fill();
    ctx.restore();
  }

  const lod = computeLodLevel(camera.zoom);
  if (lod === "tactical") {
    renderWorldTactical(state, ctx, camera, activeScouts, viewportAABB);
    ctx.restore();
    return;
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
    // Culled by the ring radius, not the settlement sprite: a ring whose
    // centre is off-screen can still have a visible arc.
    if (viewportCulling && !entityVisible(cx, cy, r, viewportAABB)) continue;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Entities.
  for (const e of state.entities) {
    const px = e.x * 6;
    const py = e.y * 6;
    // Visibility first: it is the cheapest test in the loop, and it skips the
    // per-entity faction lookup below for everything off-screen (P063-g).
    if (viewportCulling && !entityVisible(px, py, ENTITY_HALF_PX, viewportAABB))
      continue;
    const faction = factionsById(e.faction, state.factions);
    if (!faction) continue;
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
    if (viewportCulling && !entityVisible(px, py, SCOUT_HALF_PX, viewportAABB))
      continue;
    ctx.beginPath();
    ctx.arc(px, py, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // Starting campfire — drawn at each faction's home position
  // when no settlement exists there yet. Placeholder: 12x12 warm
  // orange square with a 2px black border (P057-g2). This gives
  // the player a visible anchor for their faction's home range.
  for (const f of state.factions) {
    if (f.extinct) continue;
    const hasSettlement = state.settlements.some((s) => s.faction === f.id);
    if (hasSettlement) continue;
    const px = f.homeX * TILE_SIZE - 6;
    const py = f.homeY * TILE_SIZE - 6;
    // 12x12 pad plus its 2 px border -> half-extent 7, rounded up to 8.
    if (viewportCulling && !entityVisible(px + 6, py + 6, 8, viewportAABB))
      continue;
    ctx.fillStyle = "#d97a2b";
    ctx.fillRect(px, py, 12, 12);
    ctx.strokeStyle = "#000";
    ctx.lineWidth = 2;
    ctx.strokeRect(px + 1, py + 1, 10, 10);
  }

  // Settlements — interactive layer, drawn above entities.
  // Capital and mill now use sprites when loaded; outposts keep
  // the colored square. Dark halo is only on the fallback square.
  const TILE = TILE_SIZE;
  for (const s of state.settlements) {
    const half = SETTLEMENT_HALF_PX[s.kind];
    if (viewportCulling && !entityVisible(s.x * TILE, s.y * TILE, half, viewportAABB))
      continue;
    const faction = factionsById(s.faction, state.factions);
    if (!faction) continue;
    if (s.kind === "capital") {
      // 16x16 faction-colored square with a 2px black border,
      // larger than the 10x10 house so the capital reads first.
      const size = 16;
      const px = s.x * TILE - size / 2;
      const py = s.y * TILE - size / 2;
      ctx.fillStyle = faction.color;
      ctx.fillRect(px, py, size, size);
      ctx.strokeStyle = "#000";
      ctx.lineWidth = 2;
      ctx.strokeRect(px + 1, py + 1, size - 2, size - 2);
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
      const px = s.x * TILE;
      const py = s.y * TILE;
      ctx.fillStyle = faction.color;
      ctx.fillRect(px, py, HOUSE_SIZE, HOUSE_SIZE);
      ctx.strokeStyle = "#000";
      ctx.lineWidth = 1;
      ctx.strokeRect(px + 0.5, py + 0.5, HOUSE_SIZE - 1, HOUSE_SIZE - 1);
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

/** Tactical LOD renderer: called when camera.zoom < LOD_TACTICAL_THRESHOLD.
 * Draws in WORLD coordinates (the ctx transform from renderWorld is still
 * active), so visual sizes are divided by camera.zoom to stay consistent
 * in screen pixels.
 *
 * - settlements → 2×2 screen-px squares, faction.color
 * - entities    → 1×1 screen-px dots,   faction.color
 * - scouts      → 1×1 screen-px dots,   #fbbf24
 * - home-range rings, campfire, entity state markers → OMITTED
 */
function renderWorldTactical(
  state: GameState,
  ctx: CanvasRenderingContext2D,
  camera: Camera,
  activeScouts: readonly Scout[],
  viewportAABB: WorldAABB,
): void {
  const inv = 4 / camera.zoom;

  // Settlements: 2×2 screen-px squares.
  for (const s of state.settlements) {
    const px = s.x * TILE_SIZE;
    const py = s.y * TILE_SIZE;
    const half = inv;
    if (viewportCulling && !entityVisible(px, py, half, viewportAABB)) continue;
    const faction = factionsById(s.faction, state.factions);
    if (!faction) continue;
    ctx.fillStyle = faction.color;
    ctx.fillRect(px - half, py - half, 2 * inv, 2 * inv);
  }

  // Entities: 1×1 screen-px dots.
  for (const e of state.entities) {
    const px = e.x * TILE_SIZE;
    const py = e.y * TILE_SIZE;
    if (viewportCulling && !entityVisible(px, py, inv / 2, viewportAABB))
      continue;
    const faction = factionsById(e.faction, state.factions);
    if (!faction) continue;
    ctx.fillStyle = faction.color;
    ctx.fillRect(px - inv / 2, py - inv / 2, inv, inv);
  }

  // Scouts: 1×1 screen-px dots, fixed yellow.
  ctx.fillStyle = "#fbbf24";
  for (const scout of activeScouts) {
    const px = scout.x * TILE_SIZE;
    const py = scout.y * TILE_SIZE;
    if (viewportCulling && !entityVisible(px, py, inv / 2, viewportAABB))
      continue;
    ctx.fillRect(px - inv / 2, py - inv / 2, inv, inv);
  }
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
