// Eingabe: Tippen, Ziehen, Pinch-Zoom, Mausrad, Tastatur.
import { zoomAt, clampCamera, ZOOM_MIN, ZOOM_MAX } from '../render/camera.js';

const TAP_MOVE = 10;   // Pixel, ab denen ein Tippen als Ziehen gilt
const TAP_TIME = 450;  // ms

export function attachInput(canvas, cam, handlers) {
  const pointers = new Map();
  let pinch = null;
  let tapCandidate = null;
  const keys = new Set();

  canvas.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 1) {
      tapCandidate = { x: e.clientX, y: e.clientY, t: performance.now() };
    } else {
      tapCandidate = null;
      pinch = pinchState();
    }
    handlers.onInteract?.();
  });

  canvas.addEventListener('pointermove', (e) => {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.x = e.clientX; p.y = e.clientY;
    if (pointers.size >= 2 && pinch) {
      const now = pinchState();
      zoomAt(cam, now.cx, now.cy, now.d / pinch.d);
      cam.x -= (now.cx - pinch.cx) / cam.zoom;
      cam.y -= (now.cy - pinch.cy) / cam.zoom;
      clampCamera(cam);
      pinch = now;
      cam.follow = false;
      return;
    }
    if (tapCandidate && Math.hypot(e.clientX - tapCandidate.x, e.clientY - tapCandidate.y) < TAP_MOVE) return;
    tapCandidate = null;
    cam.x -= dx / cam.zoom;
    cam.y -= dy / cam.zoom;
    cam.follow = false;
    clampCamera(cam);
  });

  const end = (e) => {
    if (!pointers.has(e.pointerId)) return;
    pointers.delete(e.pointerId);
    pinch = pointers.size >= 2 ? pinchState() : null;
    if (tapCandidate && pointers.size === 0 && performance.now() - tapCandidate.t < TAP_TIME) {
      handlers.onTap?.(e.clientX, e.clientY, e.timeStamp);
    }
    if (pointers.size === 0) tapCandidate = null;
  };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', (e) => { tapCandidate = null; end(e); });

  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    zoomAt(cam, e.clientX, e.clientY, Math.exp(-e.deltaY * 0.0015));
    cam.follow = false;
  }, { passive: false });

  // iOS: Seitenzoom per Geste unterbinden
  for (const ev of ['gesturestart', 'gesturechange', 'dblclick']) {
    document.addEventListener(ev, (e) => e.preventDefault(), { passive: false });
  }

  window.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' && e.target.type !== 'range') return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === '+' || e.key === '=') { cam.zoom = Math.min(ZOOM_MAX, cam.zoom * 1.15); return; }
    if (e.key === '-') { cam.zoom = Math.max(ZOOM_MIN, cam.zoom / 1.15); return; }
    keys.add(e.key.toLowerCase());
    handlers.onKey?.(e.key.toLowerCase(), e);
  });
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  window.addEventListener('blur', () => keys.clear());

  function pinchState() {
    const [a, b] = [...pointers.values()];
    return { d: Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)), cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2 };
  }

  // Tastatur-Kamerafahrt, pro Bild aufgerufen
  return function updateKeys(dt) {
    const sp = 700 / cam.zoom * dt;
    let mx = 0, my = 0;
    if (keys.has('arrowleft') || keys.has('a')) mx -= 1;
    if (keys.has('arrowright') || keys.has('d')) mx += 1;
    if (keys.has('arrowup') || keys.has('w')) my -= 1;
    if (keys.has('arrowdown') || keys.has('s')) my += 1;
    if (mx || my) { cam.x += mx * sp; cam.y += my * sp; cam.follow = false; clampCamera(cam); }
  };
}
