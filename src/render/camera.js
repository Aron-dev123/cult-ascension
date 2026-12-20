// Kamera: Weltkoordinaten ↔ Bildschirm (CSS-Pixel).
import { WORLD } from '../core/config.js';

export const ZOOM_MIN = 0.22;
export const ZOOM_MAX = 1.8;

export function makeCamera() {
  return { x: WORLD.size / 2, y: WORLD.size / 2, zoom: 0.8, w: 1, h: 1, follow: false };
}

export const toScreen = (cam, x, y) => [(x - cam.x) * cam.zoom + cam.w / 2, (y - cam.y) * cam.zoom + cam.h / 2];
export const toWorld = (cam, sx, sy) => [(sx - cam.w / 2) / cam.zoom + cam.x, (sy - cam.h / 2) / cam.zoom + cam.y];

export function clampCamera(cam) {
  const s = WORLD.size;
  cam.zoom = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, cam.zoom));
  const hw = cam.w / 2 / cam.zoom, hh = cam.h / 2 / cam.zoom;
  cam.x = hw * 2 >= s ? s / 2 : Math.max(hw, Math.min(s - hw, cam.x));
  cam.y = hh * 2 >= s ? s / 2 : Math.max(hh, Math.min(s - hh, cam.y));
}

// Zoomen so, dass der Weltpunkt unter (sx, sy) dort bleibt.
export function zoomAt(cam, sx, sy, factor) {
  const [wx, wy] = toWorld(cam, sx, sy);
  cam.zoom = Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, cam.zoom * factor));
  const [nx, ny] = toWorld(cam, sx, sy);
  cam.x += wx - nx;
  cam.y += wy - ny;
  clampCamera(cam);
}

export function visibleRect(cam, pad = 0) {
  const hw = cam.w / 2 / cam.zoom + pad, hh = cam.h / 2 / cam.zoom + pad;
  return { x0: cam.x - hw, y0: cam.y - hh, x1: cam.x + hw, y1: cam.y + hh };
}
