/** Camera state for the world view. */
export interface Camera {
  /** Top-left of the visible viewport, in world pixels. */
  x: number;
  y: number;
  /** Viewport size in screen pixels. */
  viewW: number;
  viewH: number;
  /** World size in pixels (world.width * tileSize). */
  worldW: number;
  worldH: number;
  /** Pixels per world pixel. 1 = 1:1. */
  zoom: number;
  /** Whether the user is currently dragging. */
  dragging: boolean;
  dragStartX: number;
  dragStartY: number;
  dragStartCamX: number;
  dragStartCamY: number;
}

export function createCamera(): Camera {
  return {
    x: 0, y: 0,
    viewW: 0, viewH: 0,
    worldW: 0, worldH: 0,
    zoom: 1,
    dragging: false,
    dragStartX: 0, dragStartY: 0,
    dragStartCamX: 0, dragStartCamY: 0,
  };
}

export function setViewport(
  cam: Camera, w: number, h: number,
  worldW: number, worldH: number,
): void {
  cam.viewW = w;
  cam.viewH = h;
  cam.worldW = worldW;
  cam.worldH = worldH;
  clampCamera(cam);
}

export function clampCamera(cam: Camera): void {
  const visibleW = cam.viewW / cam.zoom;
  const visibleH = cam.viewH / cam.zoom;
  if (visibleW >= cam.worldW) {
    cam.x = (cam.worldW - visibleW) / 2;
  } else {
    cam.x = Math.max(0, Math.min(cam.worldW - visibleW, cam.x));
  }
  if (visibleH >= cam.worldH) {
    cam.y = (cam.worldH - visibleH) / 2;
  } else {
    cam.y = Math.max(0, Math.min(cam.worldH - visibleH, cam.y));
  }
}

export function beginDrag(cam: Camera, sx: number, sy: number): void {
  cam.dragging = true;
  cam.dragStartX = sx;
  cam.dragStartY = sy;
  cam.dragStartCamX = cam.x;
  cam.dragStartCamY = cam.y;
}

export function updateDrag(cam: Camera, sx: number, sy: number): void {
  if (!cam.dragging) return;
  const dx = (sx - cam.dragStartX) / cam.zoom;
  const dy = (sy - cam.dragStartY) / cam.zoom;
  cam.x = cam.dragStartCamX - dx;
  cam.y = cam.dragStartCamY - dy;
  clampCamera(cam);
}

export function endDrag(cam: Camera): void {
  cam.dragging = false;
}