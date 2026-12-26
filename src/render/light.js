// Tag und Nacht, weiche Lichtflecke, Randabdunklung. Reine Darstellung.
import { LIGHT, hexToRgb, mix, rgba } from './palette.js';
import { makeCanvas } from './paper.js';

export const DAY_LENGTH = 360;  // Spielsekunden je Tag
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

// Phase 0 = Morgen, 0.25 Mittag, 0.5 Abend, 0.75 Mitternacht
export const dayState = (time) => lightAt((time / DAY_LENGTH) % 1);
export function lightAt(phase) {
  const s = Math.sin(phase * Math.PI * 2);
  const night = clamp01((-s - 0.15) / 0.6);
  const dusk = clamp01(1 - Math.abs(s) / 0.4) * (1 - night);
  return { phase, night, dusk };
}

// Weicher Lichtfleck je Farbe, einmal vorgerendert
const glowCache = new Map();
function glowSprite(color) {
  let c = glowCache.get(color);
  if (!c) {
    c = makeCanvas(96, 96);
    const g = c.getContext('2d'), [r, gr, b] = hexToRgb(color), [cr, cg, cb] = mix(hexToRgb(LIGHT.core), [r, gr, b], 0.3);
    const grad = g.createRadialGradient(48, 48, 0, 48, 48, 48);
    grad.addColorStop(0, `rgba(${cr | 0},${cg | 0},${cb | 0},0.75)`);
    grad.addColorStop(0.28, `rgba(${r},${gr},${b},0.36)`);
    grad.addColorStop(0.6, `rgba(${r},${gr},${b},0.1)`);
    grad.addColorStop(1, `rgba(${r},${gr},${b},0)`);
    g.fillStyle = grad; g.fillRect(0, 0, 96, 96);
    glowCache.set(color, c);
  }
  return c;
}
const bloomCache = new Map();
export function bloom(ctx, x, y, r, L, a) {
  if (a <= 0.01) return;
  let c = bloomCache.get(L.color);
  if (!c) {
    c = makeCanvas(96, 96);
    const g = c.getContext('2d'), q = g.createRadialGradient(48, 48, 0, 48, 48, 48);
    q.addColorStop(0, rgba(L.core, 0.9)); q.addColorStop(0.25, rgba(L.warm, 0.5)); q.addColorStop(0.6, rgba(L.paper, 0.16)); q.addColorStop(1, rgba(L.deep, 0));
    g.fillStyle = q; g.fillRect(0, 0, 96, 96); bloomCache.set(L.color, c);
  }
  ctx.globalAlpha = Math.min(1, a); ctx.drawImage(c, x - r, y - r, r * 2, r * 2); ctx.globalAlpha = 1;
}
export function glow(ctx, x, y, r, color, a) {
  if (a <= 0.01) return;
  ctx.globalAlpha = Math.min(1, a);
  ctx.drawImage(glowSprite(color), x - r, y - r, r * 2, r * 2);
  ctx.globalAlpha = 1;
}
