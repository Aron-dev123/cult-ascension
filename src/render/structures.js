// Heiligtümer auf der Karte: backt die Bauwerke aus works.js je Zustand einmal, zeigt Bauphase,
// Ruine und Thron und bewegt Lochscheiben, Flammen, Fahnen, Seiten und Lichtschlitze als fertige Kopien.
import { TOWN_RADIUS } from '../core/config.js';
import { PALETTES, LIGHT, cultLight, tone, rgba } from './palette.js';
import { hash2 } from '../core/rng.js';
import { TAU, bake, makeCanvas, piece, P, poly, shadow, noShadow } from './paper.js';
import { hole, patternOf, eachHole, HOLE_KIND as HOLE } from './patterns.js';
import { Store, figureSprite, folkFrame, variantOf } from './figures.js';
import { discipleSlots } from '../core/disciples.js';
import { kit, WORK, throne, throneStep, FOOTPRINT, HEIGHT, STUFF, oval } from './works.js';
import { glow } from './light.js';
import { land } from './scenery.js';
import { levelOf } from './view.js';

export { FOOTPRINT, HEIGHT, throneStep };
const SCALE = [1, 2, 3.4], cache = new Store(4e6), parts = new Store(1.2e6);
let budget = 2;
export const resetWorks = () => { budget = 2; };
export function clearBuildingCache() { cache.clear(); parts.clear(); }
export const buildingMemory = () => (cache.px + parts.px) * 4;

// Bild mit beliebigem Kasten; gy = Fußlinie, um die beim Aufklappen gestaucht wird
function bakeBox(x0, y0, x1, y1, S, draw) {
  const w = x1 - x0, h = y1 - y0, cv = makeCanvas(w * S, h * S), g = cv.getContext('2d'); g.setTransform(S, 0, 0, S, -x0 * S, -y0 * S); draw(g, S, cv);
  return { cv, x0, y0, w, h, put(c, x, y, k = 1, sy = 1, gy = 8) { c.drawImage(cv, x + x0 * k, y + (gy + (y0 - gy) * sy) * k, w * k, h * k * sy); } };
}
const paint = (K, type, lv, st) => (type === 'thron' ? throne(K, st) : (WORK[type] ?? WORK.altar)[K.ep](K, lv));

// Lage der beweglichen Teile, einmal je Bauwerk durch einen Probelauf ermittelt
const plans = new Map();
export function geometry(ep, type, lv, st = 0) {
  const key = `${ep}${type}${lv}${st}`; let q = plans.get(key);
  if (!q) { const g = makeCanvas(2, 2).getContext('2d'); plans.set(key, (q = paint(kit(g, 1, ep, cultLight('#ffcf4a'), {}), type, lv, st) ?? {})); }
  return q;
}

// Bauphase: null = fertig, sonst Fortschritt 0..1
export const siteProgress = (state, b) => (b.done != null && state.time < b.done ? Math.max(0, Math.min(0.999, (state.time - (b.born ?? b.done - 12)) / Math.max(0.1, b.done - (b.born ?? b.done - 12)))) : null);
const risen = (state, b, p) => (b.type !== 'thron' ? 0 : throneStep(p ?? (state.cults[b.cid]?.rise && (state.cults[b.cid].rise.bid ?? b.id) === b.id ? state.cults[b.cid].rise.p : null)));
// Kennung für das Standbild: ändert sie sich, muss das Rechteck um das Gebäude neu gemalt werden
export const buildingSig = (state, b) => `${b.type}${b.level}|${b.cid}|${b.x}|${b.y}|${siteProgress(state, b) === null ? 1 : 0}|${risen(state, b)}|${b.was ?? ''}`;
// Auf Kraftorten schwebt ein Bauwerk eine Papierlage höher
const liftOf = (b) => (b.kraft && b.type !== 'thron' ? 6 : 0);

// mode: voll = fertig beleuchtet, roh = nur der aufgestellte Teil ohne Licht, bau = flacher Bogen, ruine
function art(ep, cult, type, lv, { kraft = false, lod = 1, night = false, mode = 'voll', st = 0 } = {}) {
  const own = mode === 'voll', key = `${ep}${type}${lv}${st}${kraft ? 1 : 0}${own ? cult.color : ''}${mode}${lod}${night ? 1 : 0}`, hit = cache.get(key);
  if (hit) return hit;
  const L = cultLight(cult?.color ?? '#ffcf4a'), r = FOOTPRINT[type] ?? 24, H = HEIGHT[type] ?? 60, wide = r + 17, box = [-wide, -H, wide + 6, r * 0.72 + (mode === 'ruine' ? 29 : 17)];   // vor der Ruine liegt noch ein Bruchstück
  return cache.set(key, bakeBox(...box, SCALE[lod], (g, S) => {
    const K = kit(g, S, ep, L, { night, lit: own, dim: own ? 0.38 : 0.5, moon: 0.3, warm: own ? 0.08 : 0 }), lv0 = type === 'thron' ? 0 : lv;
    if (own) { if (kraft && type !== 'thron') rays(g, S, r); if (type !== 'thron') K.ground(r, lv0); paint(K, type, lv, st); }
    else if (mode === 'roh') paint(K, type, lv, st);
    else if (mode === 'bau') site(K, r);
    else ruin(K, g, S, type, lv, r, H, box);
  }));
}
function rays(g, S, r) {
  const p = new Path2D(); for (let k = 0; k < 28; k++) { const a = (k / 28) * TAU; hole(p, 'keil', Math.cos(a) * (r + 11), 3 + Math.sin(a) * (r * 0.72 + 10), k % 2 ? 1.5 : 2.3, a); }
  g.fillStyle = rgba('#2a2342', 0.6); g.save(); g.translate(-0.5, -0.7); g.fill(p); g.restore(); shadow(g, S, 0, 0, 4, LIGHT.core, 0.95); g.fillStyle = LIGHT.core; g.fill(p); noShadow(g);
}

// Bauplatz: Bogen mit Falzlinien, Bleistiftriss, Heftklammern
function site(K, r) {
  const { g, M, pal } = K, ry = 0.72, at = (a, d) => [Math.cos(a) * d, 3 + Math.sin(a) * d * ry], N = 7;
  K.ground(r, 0); K.pc(P((p) => poly(p, Array.from({ length: N }, (_, k) => at((k / N) * TAU + 0.2, r * 0.84)))), M.sheet2, { lift: 1.2, tex: K.tex(0.3) });
  g.strokeStyle = rgba(pal.shade, 0.6); g.lineWidth = 0.7; g.setLineDash([2.4, 1.8]); g.beginPath(); for (let k = 0; k < N; k++) { const a = (k / N) * TAU + 0.2; g.moveTo(...at(a, r * 0.42)); g.lineTo(...at(a + TAU / N, r * 0.42)); g.moveTo(...at(a, r * 0.42)); g.lineTo(...at(a, r * 0.84)); } g.stroke(); g.setLineDash([]);
  g.lineWidth = 0.5; g.strokeStyle = rgba('#5b6b8a', 0.8); g.beginPath(); g.ellipse(0, 3, r * 0.6, r * 0.6 * ry, 0, 0.3, 5.4); g.moveTo(-r * 0.95, 3); g.lineTo(r * 0.95, 1.6); g.stroke();
  for (const a of [0.7, 2.5, 3.9, 5.6]) { const [x, y] = at(a, r * 0.92); K.line([[x - 1.8, y + 0.6], [x + 1.8, y - 0.6]], 0.8, '#b9bcc6'); }
  const [x, y] = at(0.9, r * 0.9), u = Math.min(11, r * 0.45); K.line([[x - u, y - u * 0.3], [x, y]], 2, M.gold); K.line([[x, y], [x + 2.4, y + 0.8]], 1, M.dark);
}

// Ruine: verkohlter Rand, abgerissene Lagen, ein Bruchstück daneben, Klebestreifen
function ruin(K, g, S, type, lv, r, H, box) {
  const { M, pal, ep } = K, dark = K.N('#2b2228'); K.ground(r, 0);
  const char = P((p) => { const n = 26; for (let k = 0; k <= n; k++) { const a = (k / n) * TAU, d = r * (0.72 + hash2(9, k % n, 4) * 0.36); p.lineTo(Math.cos(a) * d + 1, 4 + Math.sin(a) * d * 0.68); } p.closePath(); });
  shadow(g, S, 0, 0, 4, '#2b2228', 0.7); g.fillStyle = rgba(dark, 0.5); g.fill(char); noShadow(g);
  const w = (box[2] - box[0]) * S, h = (box[3] - box[1]) * S, tall = Math.min(H * 0.5, 13 + r * 0.22), jag = (y0, amp, up) => P((p) => { p.moveTo(-90, up ? -140 : 70); for (let k = 0; k <= 26; k++) { const x = -52 + k * 4; p.lineTo(x, y0 + Math.sin(k * 0.9) * amp + (k % 2 ? 2.6 : -2.6) + hash2(3, k, 8) * 4); } p.lineTo(90, up ? -140 : 70); p.closePath(); });
  const part = (cut) => { const c = makeCanvas(w, h), q = c.getContext('2d'); q.setTransform(S, 0, 0, S, -box[0] * S, -box[1] * S); paint(kit(q, S, ep, K.L, { night: K.night, lit: false, moon: 0.3 }), type, lv, 0); q.globalCompositeOperation = 'source-atop'; q.fillStyle = rgba(dark, 0.26); q.fillRect(-150, -150, 300, 300); q.lineJoin = 'round'; q.strokeStyle = rgba(dark, 0.6); q.lineWidth = 7; q.stroke(cut); q.strokeStyle = dark; q.lineWidth = 2.6; q.stroke(cut); q.globalCompositeOperation = 'destination-in'; q.fillStyle = '#000'; q.fill(cut); return c; };
  const put = (c) => g.drawImage(c, box[0], box[1], box[2] - box[0], box[3] - box[1]);
  put(part(jag(8 - tall, 4, false)));
  g.save(); g.beginPath(); g.rect(-r - 14, 2 - r * 0.3, r * 2 + 30, r * 0.72 + 26 + r * 0.3); g.clip(); g.translate(r * 0.42, r * 0.5 + 6); g.rotate(1.15); g.scale(0.62, 0.62); g.translate(0, H * 0.42); put(part(jag(-H * 0.36, 3, true))); g.restore();
  for (const [x, y, a, l] of [[-r * 0.4, 3, -0.4, 13], [r * 0.16, 9, 0.35, 11], [-r * 0.1, -tall * 0.42, 0.9, 9]]) { g.save(); g.translate(x, y); g.rotate(a); const t = P((p) => { p.moveTo(-l / 2, -2); for (let k = 0; k <= 4; k++) p.lineTo(-l / 2 + (k % 2 ? 0.9 : 0), -2 + k); p.lineTo(l / 2, 2); for (let k = 0; k <= 4; k++) p.lineTo(l / 2 - (k % 2 ? 0.9 : 0), 2 - k); p.closePath(); }); g.fillStyle = rgba(pal.shade, 0.25); g.save(); g.translate(0.4, 0.7); g.fill(t); g.restore(); g.fillStyle = rgba(K.N('#efe2bd'), 0.86); g.fill(t); g.restore(); }
  for (let k = 0; k < 9; k++) { const a = hash2(5, k, 1) * TAU, d = r * (0.5 + hash2(5, k, 2) * 0.62); K.pc(P((p) => { for (let i = 0; i < 4; i++) p.lineTo(Math.cos(a) * d + Math.cos(i * 1.57 + k) * (1.6 + hash2(k, i, 3) * 1.6), 6 + Math.sin(a) * d * 0.7 + Math.sin(i * 1.57 + k) * (1.2 + hash2(k, i, 4))); p.closePath(); }), k % 3 ? M.wall2 : '#4a3f42', { lift: 0.9, edge: 0.25 }); }
}
export const ruinSprite = (epoch, type, lod = 1, night = false, level = 0) => art(epoch, null, type, level, { lod, night, mode: 'ruine' });
// Ruine aus state.scars: { type, level, x, y }; alpha zum Ausblenden
export function drawRuin(ctx, epoch, scar, lod, night = 0, alpha = 1) {
  const t = WORK[scar.type] || scar.type === 'thron' ? scar.type : 'altar', put = (dark, a) => { ctx.globalAlpha = a; ruinSprite(epoch, t, lod, dark, scar.level).put(ctx, scar.x, scar.y); };
  if (night < 1) put(false, alpha); if (night > 0) put(true, alpha * night); ctx.globalAlpha = 1;
}

// Fester Teil. o.p = Fortschritt der Erhebung (Thron), o.lazy = darf bei knappem Zeitbudget eine andere
// Auflösung zeigen und false melden (Aufrufer malt dann im nächsten Bild neu)
export function drawBuildingBody(ctx, state, b, lod, night, o = {}) {
  const c = state.cults[b.cid], st = risen(state, b, o.p), open = siteProgress(state, b) !== null, a0 = ctx.globalAlpha; let ok = true;
  const lay = (n) => {
    const q = { kraft: b.kraft, night: n, st, mode: open ? 'bau' : 'voll' }, key = (l) => `${state.epoch}${b.type}${b.level}${st}${b.kraft ? 1 : 0}${open ? '' : c.color}${q.mode}${l}${n ? 1 : 0}`;
    let use = lod; if (!cache.map.has(key(lod))) { if (o.lazy && budget <= 0) { const f = [2, 1, 0].find((l) => cache.map.has(key(l))); if (f !== undefined) { use = f; ok = false; } } else budget--; }
    art(state.epoch, c, b.type, b.level, { ...q, lod: use }).put(ctx, b.x, b.y - (open ? 0 : liftOf(b)));
  };
  const up = liftOf(b); if (up && !open) { const r = (FOOTPRINT[b.type] ?? 24) + 5; for (const [k, a] of [[1.12, 0.16], [0.94, 0.26]]) { ctx.fillStyle = rgba('#1c1430', a); ctx.beginPath(); ctx.ellipse(b.x + 3, b.y + 13, r * k, r * 0.62 * k, 0, 0, TAU); ctx.fill(); } }
  if (night < 1) lay(false);
  if (night > 0) { ctx.globalAlpha = a0 * night; lay(true); ctx.globalAlpha = a0; }
  if (b.was != null && state.cults[b.was] && !open) rags(ctx, b, state.cults[b.was].color, night);
  return ok;
}

// Erobert: Fetzen der alten Kultfarbe hängen noch am Sockel, bis das Bauwerk ausgebaut wird
function rags(ctx, b, color, night) {
  const L = cultLight(color), r = (FOOTPRINT[b.type] ?? 24) * 0.92, y = b.y - liftOf(b);
  for (let k = 0; k < 4; k++) {
    const a = 0.5 + k * 0.72, x = b.x + Math.cos(a) * r, v = y + 5 + Math.sin(a) * r * 0.56, w = 3.6 + hash2(b.id, k, 21) * 2.4, h = 7 + hash2(b.id, k, 22) * 5;
    const p = P((q) => poly(q, [[x - w, v - h * 0.4], [x + w, v - h * 0.5], [x + w * 0.7, v + h * 0.5], [x + w * 0.2, v + h * 0.2], [x - w * 0.2, v + h * 0.75], [x - w * 0.7, v + h * 0.35]]));
    ctx.save(); ctx.translate(1, 1.5); ctx.fillStyle = rgba('#2a2342', 0.4); ctx.fill(p); ctx.restore(); ctx.fillStyle = tone(L.deep, '#1c1838', 0.5 * night); ctx.fill(p); ctx.strokeStyle = tone(L.paper, '#1c1838', 0.4 * night); ctx.lineWidth = 0.7; ctx.stroke(p);
  }
}

// ---------- Bewegliche Teile ----------
const once = (key, make) => parts.get(key) ?? parts.set(key, make());
// Drehscheibe mit eigenem Licht und Goldrand
function wheelArt(c, r, inner = 0) {
  return once(`w${c.color}${patternOf(c)}${c.sigil.rot}${r}${inner}`, () => bake(r + 3, r + 3, r < 11 ? 5 : 3.4, (g, S) => {
    const L = cultLight(c.color); if (!inner) { shadow(g, S, 0.8, 1.3, 1.6, '#2a2342', 0.6); g.fillStyle = L.cut; g.beginPath(); g.arc(0, 0, r + 0.5, 0, TAU); g.fill(); noShadow(g); g.fillStyle = L.core; g.beginPath(); g.arc(0, 0, r - 0.4, 0, TAU); g.fill(); }
    const kind = HOLE[patternOf(c)], big = inner ? 1 : r > 13 ? 2 : r > 8.6 ? 1.5 : 1, h = new Path2D(), ring = (n, d, s) => { for (let k = 0; k < n; k++) { const a = (k / n) * TAU + c.sigil.rot; hole(h, kind, Math.cos(a) * d * r, Math.sin(a) * d * r, s * r * (kind === 'welle' ? 0.6 : kind === 'punkt' ? 1.15 : 1), a); } };
    if (big === 1) ring(7, 0.62, 0.13); else if (big === 1.5) { ring(9, 0.72, 0.095); ring(5, 0.4, 0.07); } else { ring(13, 0.8, 0.066); ring(9, 0.57, 0.056); } hole(h, 'punkt', 0, 0, r * (inner ? 0.24 : 0.17), 0);
    const col = inner ? tone(L.deep, L.dark, 0.35) : L.paper, face = new Path2D(), m = inner ? 22 : 60; for (let k = 0; k <= m; k++) { const a = (k / m) * TAU, d = r * (inner ? (k % 2 ? 0.86 : 1) : 1); face.lineTo(Math.cos(a) * d, Math.sin(a) * d); } face.closePath();
    g.fillStyle = tone(col, '#fffdf0', 0.5); g.fill(face); g.save(); g.clip(face); g.translate(0.4, 0.6); g.fillStyle = col; g.fill(face); g.restore(); const q = g.createLinearGradient(-r, -r, r, r); q.addColorStop(0, rgba('#fffdf0', 0.3)); q.addColorStop(0.5, rgba('#fffdf0', 0)); q.addColorStop(1, rgba(L.cut, 0.35)); g.fillStyle = q; g.fill(face);
    g.fillStyle = L.cut; g.save(); g.translate(-0.3, -0.4); g.fill(h); g.restore(); g.fillStyle = L.core; g.fill(h);
    if (!inner) { g.lineWidth = 0.9; g.strokeStyle = '#d9a63c'; g.beginPath(); g.arc(0, 0, r - 0.2, 0, TAU); g.stroke(); }
  }));
}
function flameArt(color, q) {
  return once(`f${color}${q}`, () => bake(8, 11, 5, (g) => { const L = cultLight(color), r = [6, 4.3, 2.4][q]; g.translate(0, 9); const p = P((o) => { o.moveTo(0, 0); o.bezierCurveTo(-r * 1.5, -r * 0.1, -r * 1.05, -r * 1.35, -r * 0.35, -r * 1.75); o.quadraticCurveTo(-r * 0.3, -r * 1.25, r * 0.05, -r * 1.2); o.quadraticCurveTo(r * 0.2, -r * 2.1, r * 0.42, -r * 2.75); o.bezierCurveTo(r * 0.55, -r * 1.7, r * 1.6, -r * 0.6, 0, 0); o.closePath(); }); piece(g, 5, p, [L.deep, L.paper, L.core][q], { lift: q ? 0 : 0.8, shade: L.cut, edge: 0.3 }); }));
}
export function drawFlame(ctx, color, x, y, k, t, seed = 0) {
  for (let q = 0; q < 3; q++) { const s = Math.sin(t * (6 + q) + seed + q * 1.9), v = 1 + Math.sin(t * (9 + q * 2) + seed * 2 + q) * 0.09; ctx.save(); ctx.translate(x, y); ctx.transform(k * (2 - v), 0, s * 0.1 * k, k * v, 0, 0); flameArt(color, q).put(ctx, 0, -9); ctx.restore(); }
}
const flagArt = (c) => once(`g${c.color}${patternOf(c)}`, () => bake(11, 6, 5, (g) => { const L = cultLight(c.color), p = P((o) => poly(o, [[-9.4, -4], [9.6, -2.2], [5.6, 0], [9.6, 2.2], [-9.4, 4]])); piece(g, 5, p, L.deep, { lift: 0.8, shade: L.cut, light: L.warm, edge: 0.4 }); const h = new Path2D(); for (const x of [-6, -1.4, 3]) hole(h, HOLE[patternOf(c)], x, 0, patternOf(c) === 2 ? 0.8 : 1.15, 0); g.fillStyle = L.core; g.fill(h); }));
const pageArt = (ep, h) => once(`p${ep}${h}`, () => bake(12, h, 5, (g) => { const w = 9.6, p = P((o) => { o.moveTo(0, -h * 0.12); o.quadraticCurveTo(w * 0.5, -h * 0.34, w, -h * 0.12); o.lineTo(w, -h); o.quadraticCurveTo(w * 0.5, -h * 1.2, 0, -h); o.closePath(); }); g.translate(0, h * 0.6); piece(g, 5, p, '#fffaf0', { lift: 0, shade: PALETTES[ep].shade, edge: 0.4 }); g.fillStyle = rgba(PALETTES[ep].shade, 0.35); for (let k = 0; k < 4; k++) g.fillRect(1.4, -h * (0.88 - k * 0.17), w * 0.72, 0.6); }));
const slitArt = (color) => once(`s${color}`, () => bake(23, 10, 4, (g) => { const L = cultLight(color), q = g.createLinearGradient(-22, 0, 22, 0); q.addColorStop(0, rgba(L.core, 0.95)); q.addColorStop(0.3, rgba(L.warm, 0.7)); q.addColorStop(1, rgba(L.paper, 0)); g.fillStyle = q; g.beginPath(); g.moveTo(-22, -1); g.lineTo(22, -9); g.lineTo(22, 9); g.lineTo(-22, 1); g.fill(); }));
export const sheetArt = (c) => once(`l${c.color}${patternOf(c)}`, () => bake(7, 7, 5, (g) => { const L = cultLight(c.color); piece(g, 5, P((o) => poly(o, [[-4, -5], [4, -5], [4, 5], [-4, 5]])), '#fffaf0', { lift: 0.9, shade: '#2a2342', light: '#d9a63c', edge: 0.5 }); const h = new Path2D(); eachHole(c, 0, 4, (f, r, a, s, o) => hole(h, f, Math.cos(a) * r, Math.sin(a) * r, s, a + o), 0.24); g.fillStyle = L.deep; g.fill(h); }));
const clipArt = () => once('klammer', () => bake(5, 5, 5, (g) => { g.strokeStyle = '#c4c7d0'; g.lineWidth = 0.8; g.beginPath(); g.arc(-1.2, -2.4, 1.6, Math.PI * 0.9, Math.PI * 2.1); g.moveTo(2.8, -2); g.arc(1.2, -2.4, 1.6, 0, Math.PI, true); g.stroke(); piece(g, 5, P((o) => poly(o, [[-3, 3], [-2.2, -1.6], [2.2, -1.6], [3, 3]])), '#4a4652', { lift: 0.7, edge: 0.3 }); }));

// night ist freiwillig (für die Bauphase bei Nacht), zoom auch: Ohne ihn gilt der Maßstab der Fläche. In der Fernsicht (STYLE.md 12) bleiben nur
// Lochscheibe, Lichtschlitz und Flamme; bei „Weniger Bewegung“ steht die Zierde still, niemand geht ein und aus, keine Seite hängt halb umgeblättert
export function drawBuildingLive(ctx, state, b, t, night = 0, zoom = ctx.getTransform().a / Math.min(2, globalThis.devicePixelRatio || 1)) {
  const near = levelOf(zoom) !== 'weit', { calm } = land; if (calm) t = 0;
  const c = state.cults[b.cid], ep = state.epoch, st = risen(state, b), sp = siteProgress(state, b), { x } = b, y = b.y - (sp === null ? liftOf(b) : 0);
  if (sp !== null) { // Aufklappen in drei Schritten, jeweils mit kleinem Überschwung
    const s = Math.floor(sp * 3), u = Math.min(1, (sp * 3 - s) / 0.24), e = 1 + 2.2 * (u - 1) ** 3 + 1.2 * (u - 1) ** 2, k = [0.04, 0.38, 0.7][s] + [0.34, 0.32, 0.22][s] * e, H = -(HEIGHT[b.type] ?? 60) * 0.62 * k;
    const lod = ctx.getTransform().a > 2.2 ? 2 : 1; art(ep, c, b.type, b.level, { lod, night: night > 0.5, mode: 'roh', st }).put(ctx, x, y, 1, k); const r = FOOTPRINT[b.type] ?? 24; for (const [d, h] of [[-0.55, 0.5], [0.5, 0.62], [-0.05, 1]]) clipArt().put(ctx, x + d * r, y + 8 + H * h, r > 28 ? 0.7 : 0.5); return;
  }
  const q = geometry(ep, b.type, b.type === 'thron' ? 0 : b.level, st);
  if (near && b.type === 'speicher') stock(ctx, c, b, y, night); else if (near && b.type === 'schule') seats(ctx, state, c, b, y, night);
  if (near && !calm && b.type !== 'thron') guests(ctx, state, c, b, y, t, night);
  // Der Lichtschlitz der Warte sucht den nächsten Rivalen; ist keiner in der Nähe, kreist er
  if (q.sweep) { const f = foeNear(state, b), a = f ? Math.atan2((f.y - y) / 0.46, f.x - x) + Math.sin(t * 1.3 + b.id) * 0.09 : t * 0.8 + b.id; ctx.save(); ctx.translate(x + q.sweep[0], y + q.sweep[1]); ctx.scale(1, 0.46); ctx.rotate(a); const k = f ? 2.1 : 1.05 + b.level * 0.12; ctx.globalAlpha = f ? 0.95 : (Math.sin(a) < 0 ? 0.3 : 0.85) * (0.75 + night * 0.25);
    if (f) { ctx.fillStyle = rgba(cultLight(c.color).cut, 0.4 - night * 0.2); ctx.beginPath(); ctx.moveTo(4, -2.6); ctx.lineTo(90, -20); ctx.lineTo(90, 20); ctx.lineTo(4, 2.6); ctx.fill(); }
    slitArt(c.color).put(ctx, 23 * k, 0, k); ctx.restore(); ctx.globalAlpha = 1; }
  if (q.wheel) { const [u, v, r, s] = q.wheel, put = (e, a, k = 1) => { ctx.save(); ctx.translate(x + u, y + v); ctx.scale(1, s); ctx.rotate(a); e.put(ctx, 0, 0, k); ctx.restore(); }; put(wheelArt(c, r), t * 0.3 + b.id); if (q.double) put(wheelArt(c, Math.round(r * 0.6), 1), -t * 0.5); }
  if (q.flame) drawFlame(ctx, c.color, x + q.flame[0], y + q.flame[1], q.flame[2], t, b.id);
  if (!near) return;
  if (q.flags) q.flags.forEach(([u, v, k, d], i) => { const w = Math.sin(t * 2.6 + i * 1.4 + b.id); ctx.save(); ctx.translate(x + u, y + v); ctx.transform(d * k * (0.9 + w * 0.08), w * 0.12 * k, 0, k, 0, 0); flagArt(c).put(ctx, 9.4, 0); ctx.restore(); });
  if (q.page && !calm) { const [u, v, , h] = q.page, f = Math.min(1, ((t * 0.28 + b.id * 0.37) % 1) / 0.4); if (f < 1) { ctx.save(); ctx.translate(x + u, y + v); const a = f * Math.PI, sx = Math.cos(a); ctx.transform(Math.abs(sx) < 0.04 ? 0.04 : sx, -Math.sin(a) * 0.3, 0, 1, 0, 0); pageArt(ep, h).put(ctx, 0, -h * 0.6); ctx.restore(); } }
  if (q.sheets) for (let k = 0; k < 6; k++) { const a = t * 0.35 + (k / 6) * TAU, u = Math.cos(a) * q.sheets[2]; if (Math.sin(a) < 0 && Math.abs(u) < 13) continue; ctx.save(); ctx.translate(x + u, y + q.sheets[1] + Math.sin(a) * 8 + Math.sin(t * 1.7 + k) * 1.6); ctx.rotate(Math.sin(t + k * 2) * 0.3); sheetArt(c).put(ctx, 0, 0, 0.9); ctx.restore(); }
}

const foeNear = (state, b) => { let best = null, bd = 820; for (const c of state.cults) { if (!c || c.id === b.cid || !c.alive || !c.leader || c.leader.dead > 0) continue; const d = Math.hypot(c.leader.x - b.x, c.leader.y - b.y); if (d < bd) { bd = d; best = c.leader; } } return best; };
// Speicher: je 60 Opfergaben liegt ein Paket mehr davor, höchstens zehn
const crate = (c, k, night) => once(`k${c.color}${k}${night ? 1 : 0}`, () => bake(7, 7, 5, (g) => { const L = cultLight(c.color), N = (h) => (night ? tone(h, '#1c1838', 0.45) : h), p = k ? P((o) => { o.moveTo(-4.6, 4.4); o.quadraticCurveTo(-5.4, -2.6, -1.6, -3.6); o.lineTo(-2.2, -5.6); o.lineTo(2.2, -5.6); o.lineTo(1.6, -3.6); o.quadraticCurveTo(5.4, -2.6, 4.6, 4.4); o.closePath(); }) : P((o) => o.rect(-4.6, -3.8, 9.2, 8.2)); piece(g, 5, p, N(k ? '#e4cf9f' : '#c9a777'), { lift: 0.9, shade: '#2a2342', edge: 0.5, light: '#fff6e2' }); g.fillStyle = N(L.deep); if (k) g.fillRect(-2.4, -4.4, 4.8, 1.5); else { g.fillRect(-0.9, -3.8, 1.8, 8.2); g.fillRect(-4.6, -0.6, 9.2, 1.6); } }));
function stock(ctx, c, b, y, night) {
  const n = Math.min(10, Math.floor((c.offerings || 0) / 60)), r = FOOTPRINT.speicher;
  for (let k = 0; k < n; k++) { const row = k < 5 ? 0 : k < 8 ? 1 : 2, i = row ? (row === 1 ? k - 5 : k - 8) : k; crate(c, k % 3 === 1 ? 1 : 0, night > 0.5).put(ctx, b.x - r * 0.1 + (i - [2, 1, 0.5][row]) * 9.4, y + r * 0.78 - row * 6.6, 0.95); }
}
// Schule: je Platz ein Hocker, besetzt sind so viele, wie du Jünger hast
function seats(ctx, state, c, b, y, night) {
  if (!c.disciples || !state.buildings) return; const n = Math.max(c.disciples.length, discipleSlots(state, c)), w = 11;
  for (let k = 0; k < n; k++) { const x = b.x + (k - (n - 1) / 2) * w, v = y + 30; ctx.fillStyle = rgba('#1c1430', 0.3); ctx.beginPath(); ctx.ellipse(x + 1, v + 1, 4.8, 2.2, 0, 0, TAU); ctx.fill(); ctx.fillStyle = night > 0.5 ? '#5b4f5e' : '#b08a62'; ctx.beginPath(); ctx.ellipse(x, v - 1.4, 4.2, 2, 0, 0, TAU); ctx.fill(); if (k < c.disciples.length) figureSprite(state.epoch, variantOf(k * 7 + 3), 'sit', 0, c.color, night > 0.5, 3.4).put(ctx, x, v - 6, 0.86, k % 2 === 1); }
}
// Besucher gehen ein und aus: mehr, je stärker der Glaube im nächsten Ort ist
function guests(ctx, state, c, b, y, t, night) {
  if (!state.settlements?.length) return;
  let s = null, bd = 300; for (const o of state.settlements) { const d = Math.hypot(o.x - b.x, o.y - b.y); if (d < bd && (o.f?.[b.cid] || 0) >= 1) { bd = d; s = o; } } if (!s) return;
  const r = FOOTPRINT[b.type] ?? 24, n = Math.min(4, Math.round(((s.faith[b.cid] ?? 0) / 25) * (night > 0.5 ? 0.5 : 1))), way = Math.atan2(s.y - b.y, s.x - b.x);
  // Der Weg führt vorn herum zur Tür: Liegt der Ort hinter dem Bau, kommen sie von der Seite, nie über das Dach; los geht es vor dem Zählring des Orts
  const vorn = Math.sin(way) > 0.25, far = Math.max(r + 10, Math.min(r + 40, bd - TOWN_RADIUS[s.size] - 32));
  for (let k = 0; k < n; k++) {
    const cyc = (t * 0.075 + hash2(b.id, k, 31)) % 1, inn = cyc < 0.4 ? cyc / 0.4 : cyc < 0.55 ? 1 : cyc < 0.95 ? 1 - (cyc - 0.55) / 0.4 : 0, stay = cyc >= 0.4 && cyc < 0.55;
    if (stay || inn === 0) continue; const a = (vorn ? way : Math.cos(way) < 0 ? 2.9 : 0.24) + (hash2(b.id, k, 32) - 0.5) * (vorn ? 1.1 : 0.4), x0 = b.x + Math.cos(a) * far, y0 = y + Math.max(r * 0.5 + 9, 12 + Math.sin(a) * far * 0.8), x1 = b.x + (k - 1.5) * 4, y1 = y + r * 0.5 + 7, x = x0 + (x1 - x0) * inn, v = y0 + (y1 - y0) * inn, left = cyc < 0.4 ? x1 < x0 : x1 > x0;
    ctx.globalAlpha = Math.min(1, (inn < 0.5 ? inn : 1 - inn) * 9); figureSprite(state.epoch, variantOf(b.id * 11 + k * 5), 'walk', folkFrame('walk', t, k * 3), c.color, night > 0.5, 3.2).put(ctx, x, v - 5, 0.9, left);
  }
  ctx.globalAlpha = 1;
}

// Lichtkegel der Säulen: geworfene Lochschablone des Kults
function beam(cult) {
  const L = cultLight(cult.color);
  return once(`b${cult.color}${patternOf(cult)}`, () => bake(84, 44, 2, (g) => {
    g.translate(-80, 0); const cone = P((p) => { p.moveTo(8, -4); p.quadraticCurveTo(70, -17, 138, -34); p.quadraticCurveTo(156, 0, 138, 34); p.quadraticCurveTo(70, 17, 8, 4); p.closePath(); });
    const q = g.createLinearGradient(0, 0, 150, 0); q.addColorStop(0, rgba(L.core, 0.9)); q.addColorStop(0.16, rgba(L.warm, 0.72)); q.addColorStop(0.55, rgba(L.paper, 0.5)); q.addColorStop(1, rgba(L.paper, 0.04)); g.fillStyle = q; g.fill(cone); g.clip(cone); g.globalCompositeOperation = 'destination-out'; const cut = new Path2D();
    for (let r = 34, k = 1; r < 150; r += 20 * k, k *= 1.1) for (let i = -2; i <= 2; i++) hole(cut, HOLE[patternOf(cult)], r, i * r * 0.115, r * 0.036, 0);
    g.globalAlpha = 0.72; g.fillStyle = '#000'; g.fill(cut);
  }));
}
export function drawBeam(ctx, state, b, night) {
  if (siteProgress(state, b) !== null) return;
  // zeigt vom nächsten Ort weg, damit der Kegel keine Häuser überstrahlt
  let near = null, nd = 1e9; for (const s of state.settlements) { const d = Math.hypot(s.x - b.x, s.y - b.y); if (d < nd) { nd = d; near = s; } }
  const c = state.cults[b.cid], a = (near ? Math.atan2(b.y - near.y, b.x - near.x) : 0) + (hash2(b.id, 3, 3) - 0.5) * 0.7, [hx, hy] = geometry(state.epoch, 'statue', b.level).head, k = 0.92 + b.level * 0.12;
  ctx.save(); ctx.translate(b.x + hx, b.y + hy); ctx.rotate(a); ctx.globalAlpha = 0.5 + night * 0.28; beam(c).put(ctx, 80 * k, 0, k); ctx.restore(); ctx.globalAlpha = 1;
}

// Nächtlicher Lichthof eines Heiligtums, liegt im Standbild
export function drawBuildingGlow(ctx, state, b, night) {
  if (siteProgress(state, b) !== null) return;
  const h = geometry(state.epoch, b.type, b.type === 'thron' ? 0 : b.level, risen(state, b)).head ?? [0, -6];
  ctx.globalCompositeOperation = 'lighter'; glow(ctx, b.x + h[0], b.y + h[1], ((FOOTPRINT[b.type] ?? 24) + 30) * (1 + b.level * 0.1), cultLight(state.cults[b.cid].color).deep, night * 0.3); ctx.globalCompositeOperation = 'source-over';
}

// Bild eines Gebäudes für die Oberfläche (Baumenü): im beleuchteten Fenster, passend eingerahmt
export function buildingIcon(epoch, type, cult, size = 64, level = 0) {
  const L = cultLight(cult.color), S = 2, cv = makeCanvas(size * S, size * S), g = cv.getContext('2d'); g.scale(S, S);
  const bg = g.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size * 0.72); bg.addColorStop(0, L.warm); bg.addColorStop(0.7, L.paper); bg.addColorStop(1, L.deep); g.fillStyle = bg; g.fillRect(0, 0, size, size);
  const holes = new Path2D(); eachHole(cult, 24, size * 0.8, (f, r, a, s, o) => hole(holes, f, size / 2 + Math.cos(a) * r, size / 2 + Math.sin(a) * r, s, a + o), 0.62); g.fillStyle = L.core; g.fill(holes);
  const st = { epoch, time: 0, settlements: [], cults: Object.assign([], { [cult.id]: cult }) }, b = { id: 5, cid: cult.id, type, x: 0, y: 0, level, kraft: false }, r = FOOTPRINT[type] + 14, H = HEIGHT[type], q = makeCanvas(r * 4, (H + r) * 2), z = q.getContext('2d');
  z.setTransform(2, 0, 0, 2, r * 2, H * 2); drawBuildingBody(z, st, b, 2, 0, { p: type === 'thron' ? 40 : undefined }); drawBuildingLive(z, st, b, 1);
  const d = z.getImageData(0, 0, q.width, q.height).data; let x0 = q.width, x1 = 0, y0 = q.height, y1 = 0; for (let j = 0; j < q.height; j += 2) for (let i = 0; i < q.width; i += 2) if (d[(j * q.width + i) * 4 + 3] > 150) { x0 = Math.min(x0, i); x1 = Math.max(x1, i); y0 = Math.min(y0, j); y1 = Math.max(y1, j); }
  const k = (size * 0.9) / Math.max(x1 - x0, y1 - y0, 1); g.imageSmoothingQuality = 'high'; g.drawImage(q, x0, y0, x1 - x0, y1 - y0, size / 2 - ((x1 - x0) * k) / 2, size / 2 - ((y1 - y0) * k) / 2, (x1 - x0) * k, (y1 - y0) * k);
  return cv.toDataURL();
}
export { STUFF, oval };
