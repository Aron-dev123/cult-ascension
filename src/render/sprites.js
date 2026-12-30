// Orte, Menschen und Kraftorte auf der Karte. Häuser und Plätze zeichnet villages.js, Menschen people.js und figures.js,
// Anführer leaders.js, Schilder labels.js, Zeichen am Ort marks.js; hier liegen Vorrat, Tag- und Nachtfassung und Verteilung.
import { TOWN_RADIUS } from '../core/config.js';
import { hash2 } from '../core/rng.js';
import { LIGHT, tone } from './palette.js';
import { TAU, bake, P, poly, shadow, noShadow } from './paper.js';
import { hole } from './patterns.js';
import { glow } from './light.js';
import { Store, nightTone, figureSprite, clearFigures, figureMemory, pace } from './figures.js';
import { drawPeople, drawWanderer, figure } from './people.js';
import { HOUSE, settle, covered, lifeSig, clearLayouts, drawVillage } from './villages.js';
import { leaderArt, drawLeader, drawDisciple, HALO, clearLeaders, leaderMemory } from './leaders.js';
import { resetWorks, buildingMemory } from './structures.js';
import { clearTags } from './labels.js';
import { clearProps } from './props.js';

export { nightTone, HOUSE, leaderArt, drawLeader, drawDisciple, HALO, figureSprite, drawPeople, drawWanderer, figure };
const SCALE = [1, 2, 3.4];

// ---------- Orte ----------
const towns = new Store(4e6);
// Speicher aller Figuren und Bauwerke in Bytes (Anzeige für den Prüfstand)
export const objectMemory = () => towns.px * 4 + figureMemory() + buildingMemory() + leaderMemory();
let bakes = 0;
export function clearLayoutCache() { towns.clear(); clearTags(); clearProps(); clearLayouts(); clearFigures(); clearLeaders(); }
export const resetBakes = () => { bakes = 0; resetWorks(); pace.frame(); };

function townSprite(state, s, info, lod, night) {
  // plot.key steht für Lage, Grundriss, Wahrzeichen und Zahl der Häuser; im Streit zählt auch, wohin die Sektoren zeigen
  const plot = settle(state, s), key = `${state.epoch}${s.id}:${lod}:${night ? 1 : 0}`, sig = `${info.parts.map((p) => `${p.cid},${p.share},${Math.round(p.faith / 25)}${p.grade ? '' : '!'}`).join('|')}${info.parts.length > 1 ? `@${Math.round(info.parts[0].a0 * 20)}` : ''}|${s.holy ?? '-'}|${plot.key}|${Object.values(covered(state, s)).join(';')}|${lifeSig(state, s, night, lod)}`;
  const hit = towns.get(key);
  if (hit && hit.sig === sig) { hit.stale = false; return hit; }
  if (bakes >= (lod ? 1 : 2) && !pace.full) { if (hit) hit.stale = true; return hit; }
  bakes++;
  if (hit) { towns.map.delete(key); towns.px -= hit.cv.width * hit.cv.height; }
  const half = plot.reach, sp = bake(half, half, SCALE[lod], (ctx, S) => drawVillage(ctx, S, state, s, info, night, lod));
  sp.sig = sig; return towns.set(key, sp);
}

export function drawSettlement(ctx, state, s, info, lod, night) {
  // false = noch nicht gebacken, der Aufrufer versucht es im nächsten Bild wieder
  let ok = true;
  if (night < 1) { const a = townSprite(state, s, info, lod, false); if (a) a.put(ctx, s.x, s.y); else ok = false; if (a?.stale) ok = false; }
  if (night > 0) { ctx.globalAlpha = night; const a = townSprite(state, s, info, lod, true); if (a) a.put(ctx, s.x, s.y); else ok = false; if (a?.stale) ok = false; ctx.globalAlpha = 1; }
  return ok;
}

// ---------- Kraftort: Schacht durch alle Bögen bis zur Lampe ----------
const shafts = new Map();
export function drawKraftort(ctx, k, pal, i, night) {
  const key = pal.deep + (i % 3) + (night > 0.5 ? 1 : 0);
  let sp = shafts.get(key);
  if (!sp) {
    const N = night > 0.5, c = (h) => (N ? nightTone(pal, h, 0.5) : h);
    sp = bake(52, 52, 3, (g, S) => {
      const cols = [pal.land2, pal.hill0, pal.hill1, pal.hill2, pal.water1, pal.water2];
      // Strahlenschlitze rings um den Schacht
      const rays = new Path2D(); for (let k = 0; k < 16; k++) hole(rays, 'keil', Math.cos((k / 16) * TAU + i) * 40.5, Math.sin((k / 16) * TAU + i) * 40.5, k % 2 ? 2 : 3, (k / 16) * TAU + i);
      g.save(); g.translate(-0.7, -1); g.fillStyle = pal.shade; g.fill(rays); g.restore(); shadow(g, S, 0, 0, 5, LIGHT.lamp, 1); g.fillStyle = LIGHT.core; g.fill(rays); noShadow(g);
      const star = (r, q) => P((p) => { const n = 7, pts = []; for (let k = 0; k < n * 2; k++) { const a = (k / (n * 2)) * TAU + i, d = r * (k % 2 ? 0.8 : 1.06) * (0.965 + hash2(i + q, k, 6) * 0.07); pts.push([Math.cos(a) * d, Math.sin(a) * d]); } poly(p, pts); });
      cols.forEach((col, q) => {
        const r = 33 - q * 4.1, out = q ? star(r + 4.1, q - 1) : star(r + 3.4, 0), inn = star(r, q);
        g.save(); if (q) g.clip(out);
        g.fillStyle = q ? c(col) : c(pal.core); g.fill(out); if (!q) { g.fillStyle = c(col); g.fill(star(r + 2.2, 0)); }
        g.clip(inn); g.fillStyle = q === cols.length - 1 ? LIGHT.core : c(cols[q + 1]); g.fill(inn);
        // Schatten der Schnittkante fällt nach unten in den Schacht
        shadow(g, S, 2.6, 3.8, 4.4, pal.shade, 0.85); const rim = new Path2D(); rim.rect(-70, -70, 140, 140); rim.addPath(inn); g.fillStyle = pal.shade; g.fill(rim, 'evenodd'); noShadow(g); g.restore();
        g.strokeStyle = c(tone(col, pal.core, 0.6)); g.lineWidth = 0.7; g.stroke(inn);
      });
      const heart = star(10.5, 6), l = g.createRadialGradient(0, 0, 0, 0, 0, 12); l.addColorStop(0, '#ffffff'); l.addColorStop(1, LIGHT.lamp); shadow(g, S, 0, 0, 6, LIGHT.core, 1); g.fillStyle = l; g.fill(heart); noShadow(g);
    });
    shafts.set(key, sp);
  }
  sp.put(ctx, k.x, k.y);
  if (night > 0) { ctx.globalCompositeOperation = 'lighter'; glow(ctx, k.x, k.y, 92, LIGHT.lamp, night * 0.75); ctx.globalCompositeOperation = 'source-over'; }
}
export function shineKraftort(ctx, k, t, i, night) {
  const pulse = 0.8 + Math.sin(t * 1.6 + i) * 0.2;
  ctx.globalCompositeOperation = 'lighter'; glow(ctx, k.x, k.y, 34 * (0.9 + pulse * 0.2), LIGHT.lamp, (0.6 + night * 0.4) * pulse); ctx.globalCompositeOperation = 'source-over';
}
