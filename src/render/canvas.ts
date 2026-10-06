import type { GameState } from "../core/state";
import { TERRAIN_COLOR } from "../world/terrain";
import { HOME_RANGE } from "../core/config";

const TERRAIN_INDEX = (t: string): number => {
  if (t === "WATER") return 0;
  if (t === "SAND") return 1;
  if (t === "GRASS") return 2;
  if (t === "FOREST") return 3;
  if (t === "MOUNTAIN") return 4;
  return 5;
};

export interface RenderTarget {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
}

export function resizeCanvas(
  target: RenderTarget,
  W: number,
  H: number,
  tile: number,
): void {
  target.canvas.width = W * tile;
  target.canvas.height = H * tile;
}

export function renderWorld(state: GameState, target: RenderTarget): void {
  const { W, H, tiles } = state.world;
  const { ctx } = target;

  // Terrain tiles.
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const tile = tiles[y * W + x] ?? null;
      if (!tile) continue;
      ctx.fillStyle = TERRAIN_COLOR[TERRAIN_INDEX(tile.t)] as string;
      ctx.fillRect(x * 6, y * 6, 6, 6);
    }
  }

  // Food glow on grass/forest.
  ctx.globalAlpha = 0.85;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const tile = tiles[y * W + x] ?? null;
      if (!tile) continue;
      if (tile.fertile && tile.food > 0.5) {
        const a = Math.min(1, tile.food / 30);
        ctx.fillStyle = `rgba(255,0,255,${a})`;
        ctx.fillRect(x * 6 + 1, y * 6 + 1, 5, 5);
      }
    }
  }
  ctx.globalAlpha = 1;

  // Home range hint — very faint ring around each settlement.
  ctx.strokeStyle = "rgba(255, 255, 255, 0.5)";
  ctx.lineWidth = 1;
  for (const s of state.settlements) {
    const cx = s.x * 6;
    const cy = s.y * 6;
    const r = HOME_RANGE * 6;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Settlements.
  for (const s of state.settlements) {
    const faction = factionsById(s.faction, state.factions);
    if (!faction) continue;
    const size = s.kind === "capital" ? 14 : 6;
    const half = size / 2;
    const px = s.x * 6 - half;
    const py = s.y * 6 - half;
    ctx.fillStyle = faction.colorDark;
    ctx.fillRect(px, py, size, size);
    ctx.strokeStyle = faction.color;
    ctx.lineWidth = s.kind === "capital" ? 2 : 1;
    ctx.strokeRect(px + 0.5, py + 0.5, size - 1, size - 1);
  }

  // Entities.
  for (const e of state.entities) {
    const faction = factionsById(e.faction, state.factions);
    if (!faction) continue;
    const px = e.x * 6;
    const py = e.y * 6;
    ctx.fillStyle = faction.color;
    ctx.fillRect(px - 2, py - 2, 4, 4);
    if (e.state === "FIGHT") {
      ctx.fillStyle = "#ff4444";
      ctx.fillRect(px - 1, py - 4, 2, 1);
    } else if (e.state === "SEEK_FOOD") {
      ctx.fillStyle = "#ffdd44";
      ctx.fillRect(px - 1, py - 4, 2, 1);
    }
  }
}

function factionsById(
  id: number,
  factions: GameState["factions"],
): { color: string; colorDark: string } | undefined {
  const f = factions.find((ff) => ff.id === id);
  return f ? { color: f.color, colorDark: f.colorDark } : undefined;
}
