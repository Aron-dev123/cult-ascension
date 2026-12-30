// Dauerhafte Zeichen auf der Karte: was an einem Ort gerade gilt (Nachtfeuer, Fest, volle Speicher, Schleier,
// Aufstand) und der Fundort. Je Bild gezeichnet, aber nur fertige Bildchen und wenige Pfade.
import { SETTLEMENT_RADIUS } from './sprites.js';
import { LIGHT, PLIGHT, cultLight, rgba } from './palette.js';
import { TAU } from './paper.js';
import { glow } from './light.js';
import { gauze } from './particles.js';
import { hole } from './patterns.js';
import { plenty, placard, treasure, pennant, logs, blaze, bird, lampion, GOLD } from './props.js';
import { hash2 } from '../core/rng.js';
import { settle } from './villages.js';
import { land } from './scenery.js';
import { veilOf, isFeast, isLit, isRiot, hasBounty } from './view.js';
import { EVENTS } from '../core/config.js';

// Winkel von k aus n Zeichen: rechts unten herum nach links, oben bleibt Platz fürs Ortsschild
const LOW = (k, n) => -0.42 + (k / (n - 1)) * (Math.PI + 0.84);

export function drawMarks(ctx, state, towns, look, pal, night, t, z) {
  const far = z < 0.45, q = Math.max(1, 0.55 / z), dark = night > 0.5;   // in der Fernsicht größer, aber weniger
  if (z > 1.15 && !dark) for (const s of towns) hens(ctx, state, s, land.calm ? 0 : t);
  for (const s of towns) {
    const R = SETTLEMENT_RADIUS[s.size], veil = veilOf(state, s), top = look(s).parts[0], L = cultLight(top ? state.cults[top.cid].color : GOLD);
    const lay = far ? null : settle(state, s), rim = lay?.rim, at = land.calm ? 0 : t;   // nah und mittel weichen Körbe und Feuer Feldern und Vorstadt aus
    if (hasBounty(state, s)) for (let k = far ? 1 : 0; k < (rim?.length > 1 ? rim.length : 5); k += far ? 2 : 1) { const a = rim?.length > 1 ? rim[k] : LOW(k, 5), hop = Math.max(0, Math.sin(t * 2.2 + k * 1.6)) * 1.6; plenty(state.epoch, dark).put(ctx, s.x + Math.cos(a) * (R + 28 * q), s.y + Math.sin(a) * (R + 26 * q) - hop, (far ? 1.35 : 1.15) * q); }
    if (isLit(state, s)) for (let k = 0; k < (far ? 2 : rim.length > 1 ? Math.min(4, rim.length) : 4); k++) { const a = rim?.length > 1 ? rim[k] : LOW(far ? k + 1 : k, 4); fire(ctx, s.x + Math.cos(a) * (R + 27), s.y + Math.sin(a) * (R + 27), q, t, k, night); }
    // Weit: Wimpelkette um den Ort, sonst Girlanden von Dach zu Dach
    if (isFeast(state, s)) { if (far) bunting(ctx, s, R + 23, L, pal, t); else festoon(ctx, s, lay.ropes, L, at, night, Math.max(1, 0.8 / z)); }
    if (s.plague > 0 && !far) smoke(ctx, s, lay.riot.toepfe, at, dark);
    if (veil !== null && state.cults[veil]) gauze(ctx, s.x, s.y + 2, R + 17, state.cults[veil].color, pal, 1, 0.82 - night * 0.15);
    if (isRiot(state, s)) {
      const sign = (x, y, k, m) => { ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 5 + k * 2) * 0.13); placard(state.epoch, k).put(ctx, 0, -22 * m - Math.abs(Math.sin(t * 5 + k)) * 2, m); ctx.restore(); };
      if (far) for (let k = 0; k < 5; k += 2) { const a = LOW(k, 5); sign(s.x + Math.cos(a) * (R + 15), s.y + Math.sin(a) * (R + 9) + 4, k, q); }
      else { for (const [k, o] of lay.riot.fackeln.entries()) flare(ctx, s.x + o.x, s.y + o.y - 11, t, k, night); lay.riot.tafeln.forEach((o, k) => sign(s.x + o.x, s.y + o.y, k, Math.max(0.62, 0.55 / z))); }
    }
  }
}
// Hühner, in der Neuzeit Tauben: trippeln alle paar Sekunden ein Stück weiter und picken. Nur in der Nahsicht, nachts schlafen sie
function hens(ctx, state, s, t) {
  for (const p of settle(state, s).town.props) if (p.kind === 'huehner') for (let k = 0; k < 3; k++) {
    const seed = s.id * 31 + k, u = t * 0.32 + k * 0.37 + p.v, n = Math.floor(u), at = (i) => [p.x + (hash2(seed, i, 1) - 0.5) * p.w * 1.7, p.y + (k - 1) * 2.2 + (hash2(seed, i, 2) - 0.5) * 1.6], [x0, y0] = at(n), [x1, y1] = at(n + 1), go = Math.min(1, (u - n) / 0.22), peck = go >= 1 && Math.sin(t * 6 + seed) > 0.2 ? 1 : 0;
    ctx.save(); ctx.translate(s.x + x0 + (x1 - x0) * go, s.y + y0 + (y1 - y0) * go - (go < 1 ? Math.abs(Math.sin(go * 9.4)) * 0.8 : 0)); if (x1 < x0) ctx.scale(-1, 1); bird(state.epoch, seed, peck, false).put(ctx, 0, 0, 0.92); ctx.restore();
  }
}
// Lagerfeuer: Scheite und zwei Flammenbögen, die gegeneinander wiegen
function fire(ctx, x, y, q, t, k, night) {
  const f = 1 + Math.sin(t * 9 + k * 2) * 0.1;
  ctx.globalCompositeOperation = 'lighter'; glow(ctx, x, y, 44 * f * q, LIGHT.ember, 0.2 + night * 0.5); ctx.globalCompositeOperation = 'source-over';
  logs().put(ctx, x, y + 5 * q, q);
  for (let n = 0; n < 2; n++) { ctx.save(); ctx.translate(x, y + 5 * q); ctx.transform(q * (2 - f), 0, Math.sin(t * (7 + n * 3) + k) * 0.14 * q, q * f, 0, 0); blaze(n).put(ctx, 0, -12); ctx.restore(); }
}
// Fackel: zwei kleine Flammenbögen auf der Stange aus dem Ortsstempel
function flare(ctx, x, y, t, k, night) {
  const f = 1 + Math.sin(t * 11 + k * 2) * 0.12; ctx.globalCompositeOperation = 'lighter'; glow(ctx, x, y - 3, 19 * f, LIGHT.ember, 0.25 + night * 0.55); ctx.globalCompositeOperation = 'source-over';
  for (let n = 0; n < 2; n++) { ctx.save(); ctx.translate(x, y); ctx.transform(0.36 * (2 - f), 0, Math.sin(t * (7 + n * 3) + k) * 0.07, 0.36 * f, 0, 0); blaze(n).put(ctx, 0, -12); ctx.restore(); }
}
// Rauchfähnchen über den Räuchertöpfen: ein Papierband, das sich nach oben schlängelt und dünner wird
function smoke(ctx, s, pots, t, dark) {
  const p = new Path2D(); pots.forEach((o, k) => { const up = [], dn = []; for (let i = 0; i <= 12; i++) { const u = i / 12, x = s.x + o.x + Math.sin(u * 7 - t * 1.7 + k * 2) * (0.6 + u * 3) + u * u * 9 * land.wind * land.dir, y = s.y + o.y - 3 - u * 23, w = 0.7 + Math.sin(u * Math.PI) * 1.9; up.push([x - w, y]); dn.unshift([x + w, y - 0.6]); } [...up, ...dn].forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); });
  ctx.save(); ctx.lineJoin = 'round'; ctx.globalAlpha = dark ? 0.6 : 0.86; ctx.lineWidth = 1.1; ctx.strokeStyle = PLIGHT.smokeEdge; ctx.stroke(p); ctx.fillStyle = PLIGHT.smoke; ctx.fill(p); ctx.restore();
}
// Girlanden: Seil, Wimpel in drei Tönen und Lampions, die nachts leuchten; q macht sie aus der Ferne größer
function festoon(ctx, s, ropes, L, t, night, q) {
  const cord = new Path2D(), flags = [new Path2D(), new Path2D(), new Path2D()], all = new Path2D(), lamps = [];
  ropes.forEach(([a, b], r) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), sag = 5 + l * 0.12 + Math.sin(t * 1.3 + r) * 0.8, mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2 + sag, at = (u) => [s.x + (1 - u) ** 2 * a[0] + 2 * u * (1 - u) * mx + u * u * b[0], s.y + (1 - u) ** 2 * a[1] + 2 * u * (1 - u) * my + u * u * b[1]], n = Math.max(3, Math.round(l / (5.4 * q)));
    cord.moveTo(...at(0)); cord.quadraticCurveTo(s.x + mx, s.y + my, ...at(1));
    for (let k = 0; k < n; k++) { const [x, y] = at((k + 0.5) / n); if (k === n >> 1 || (n > 9 && k % 5 === 1)) { lamps.push([x, y]); continue; } const p = new Path2D(), sw = Math.sin(t * 2.6 + k * 1.3 + r) * 0.9; p.moveTo(x - 2.3 * q, y); p.lineTo(x + 2.3 * q, y); p.lineTo(x + sw, y + 5.8 * q); p.closePath(); flags[(k + r) % 3].addPath(p); all.addPath(p); }
  });
  ctx.save(); ctx.lineJoin = 'round'; ctx.strokeStyle = L.cut; ctx.lineWidth = 1.7; ctx.stroke(all); ctx.lineWidth = 1.5; ctx.stroke(cord); ['#fffaf0', L.deep, L.warm].forEach((c, k) => { ctx.fillStyle = c; ctx.fill(flags[k]); }); ctx.strokeStyle = '#fffaf0'; ctx.lineWidth = 0.7; ctx.stroke(cord); ctx.restore();
  if (night > 0.02) { ctx.globalCompositeOperation = 'lighter'; for (const [x, y] of lamps) glow(ctx, x, y + 3.4 * q, 15 * q, L.warm, 0.75 * night); ctx.globalCompositeOperation = 'source-over'; } for (const [x, y] of lamps) lampion(L).put(ctx, x + Math.sin(t * 1.6 + x) * 0.5, y + 3.4 * q, q);
}
// Wimpelkette: drei Töne im Wechsel, jeder mit dunkler Schnittkante, damit sie auf dem eigenen Licht steht
function bunting(ctx, s, r, L, pal, t) {
  const n = 21, flags = [new Path2D(), new Path2D(), new Path2D()], cord = new Path2D(), all = new Path2D(); cord.arc(s.x, s.y, r, 0, TAU);
  for (let k = 0; k < n; k++) { const a = (k / n) * TAU, w = (TAU / n) * 0.42, tip = r + 17 + Math.sin(t * 2.4 + k * 1.3) * 2.4, sw = Math.sin(t * 1.9 + k) * 0.03, p = new Path2D(); p.moveTo(s.x + Math.cos(a - w) * r, s.y + Math.sin(a - w) * r); p.lineTo(s.x + Math.cos(a + sw) * tip, s.y + Math.sin(a + sw) * tip); p.lineTo(s.x + Math.cos(a + w) * r, s.y + Math.sin(a + w) * r); p.closePath(); flags[k % 3].addPath(p); all.addPath(p); }
  ctx.save(); ctx.lineJoin = 'round'; ctx.translate(1.6, 2.6); ctx.fillStyle = rgba(pal.shade, 0.4); ctx.fill(all); ctx.translate(-1.6, -2.6); ctx.strokeStyle = L.cut; ctx.lineWidth = 2.6; ctx.stroke(all); ctx.stroke(cord);
  ['#fffaf0', L.deep, L.warm].forEach((c, k) => { ctx.fillStyle = c; ctx.fill(flags[k]); }); ctx.strokeStyle = '#fffaf0'; ctx.lineWidth = 1.1; ctx.stroke(cord); ctx.restore();
}

// Fundort: aufgeschnittener Boden mit Beute, hoher goldener Wimpel, ringsum ein Kranz, der mit der Zeit erlischt.
// In der Fernsicht wächst alles mit, damit er nie untergeht.
export function drawSpot(ctx, state, v, pal, night, t, z) {
  const p = state.spot; if (!p) return;
  const q = Math.max(1, 0.62 / z), m = 70 * q; if (p.x < v.x0 - m || p.x > v.x1 + m || p.y < v.y0 - m || p.y > v.y1 + m) return;
  const left = Math.max(0, Math.min(1, (p.until - state.time) / EVENTS.spotTime)), n = 28, on = Math.ceil(left * n), r = 40, lit = new Path2D(), out = new Path2D(), L = cultLight(GOLD), pop = 1 + 0.03 * Math.sin(t * 3), sway = Math.sin(t * 2.6);
  ctx.save(); ctx.translate(p.x, p.y); ctx.scale(q, q);
  ctx.globalCompositeOperation = 'lighter'; glow(ctx, 0, 2, 62 * pop, GOLD, 0.34 + night * 0.3); ctx.globalCompositeOperation = 'source-over';
  for (let k = 0; k < n; k++) { const a = -Math.PI / 2 + (k / n) * TAU; hole(k < on ? lit : out, 'keil', Math.cos(a) * r, 8 + Math.sin(a) * r * 0.72, k < on ? 2.3 : 1.4, Math.atan2(Math.sin(a) * 0.72, Math.cos(a))); }
  ctx.fillStyle = rgba(pal.shade, 0.55); ctx.fill(out); ctx.lineWidth = 2; ctx.strokeStyle = L.cut; ctx.stroke(lit); ctx.fillStyle = L.core; ctx.fill(lit);
  // Stange steht hinter der Beute, der Wimpel ragt darüber hinaus
  ctx.lineCap = 'round'; for (const [c, w] of [[L.cut, 3.6], ['#c9a87c', 1.9]]) { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(-14, 8); ctx.lineTo(-14, -50); ctx.stroke(); }
  treasure(state.epoch, p.kind, night > 0.5).put(ctx, 0, 0, pop);
  ctx.transform(0.96 + sway * 0.04, sway * 0.1, 0, 1, -13, -42); pennant(p.kind).put(ctx, 15, 0); ctx.restore();
}
