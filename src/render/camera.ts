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
  /** Minimum allowed zoom (computed from fit-to-viewport ratio). */
  minZoom: number;
  /** Maximum allowed zoom. */
  maxZoom: number;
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
    minZoom: 1,
    maxZoom: 4,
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
  // Minimum zoom: fit the WHOLE world in the viewport.
  // Use the smaller ratio so the whole map is visible;
  // the axis with the larger view/world ratio keeps
  // letterbox, and clampCamera centers the world in that case.
  const minByW = cam.viewW / cam.worldW;
  const minByH = cam.viewH / cam.worldH;
  cam.minZoom = Math.min(minByW, minByH);
  // Max zoom: 2.5x pixel scale. Sprites are 6-8px and scale harshly
  // beyond about 2.5x with imageSmoothingEnabled = false, so this keeps
  // the zoom-in peak legible while still allowing close inspection.
  cam.maxZoom = Math.max(cam.minZoom, 2.5);
  // Clamp current zoom to the new bounds.
  if (cam.zoom < cam.minZoom) cam.zoom = cam.minZoom;
  if (cam.zoom > cam.maxZoom) cam.zoom = cam.maxZoom;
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

/** Zoom toward a screen position. screenX/screenY are
 *  relative to the canvas top-left. factor > 1 zooms in,
 *  factor < 1 zooms out. */
/**
 * Convert screen coordinates (relative to the canvas
 * top-left) into world pixel coordinates.
 */
export function screenToWorld(
  cam: Camera,
  sx: number,
  sy: number,
): { x: number; y: number } {
  return {
    x: cam.x + sx / cam.zoom,
    y: cam.y + sy / cam.zoom,
  };
}

export function zoomAt(
  cam: Camera,
  screenX: number,
  screenY: number,
  factor: number,
): void {
  // World point under the cursor before zoom.
  const wx = cam.x + screenX / cam.zoom;
  const wy = cam.y + screenY / cam.zoom;

  // Apply zoom with clamping.
  let newZoom = cam.zoom * factor;
  if (newZoom < cam.minZoom) newZoom = cam.minZoom;
  if (newZoom > cam.maxZoom) newZoom = cam.maxZoom;
  if (newZoom === cam.zoom) return;
  cam.zoom = newZoom;

  // Keep the world point under the cursor.
  cam.x = wx - screenX / cam.zoom;
  cam.y = wy - screenY / cam.zoom;

  clampCamera(cam);
}