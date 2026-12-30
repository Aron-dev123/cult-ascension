// Landschaft, fester Teil und Wasser: Landmarken, Ruinen älterer Zeiten, Brückenköpfe, schwebende Steine
// an Kraftorten, Absperrungen, Wellen, Schaum, Spiegelungen, Glühwürmchen, Blütensaum und Kartenrahmen.
// Klinkt sich über renderer.layers ein (Muster: marvels.js). Liest den Zustand nur, ändert ihn nie.
// Was wo steht, folgt allein aus dem Seed (hash2): dieselbe Karte sieht immer gleich aus.
//
// FÜR wildlife.js, weather.js, birds.js, terrain.js:
//   land              gemeinsames Wissen je Bild: Wind, Regen, Schnee, Dürre, Alarme (Wunder), Ruhe-Schalter
//   stamp(…)          einmal gebackenes Bild mit beliebigem Kasten, Obergrenze im Vorrat
//   listen(r, fn)     hört state.fx mit, ohne die Zeichnung des Effekts zu ersetzen
//   placeMarks(T)     Landmarken einer Karte, ruft terrain.js auf, damit dort keine Bäume stehen
import { PALETTES, LIGHT, cultLight, tone, rgba } from './palette.js';
import { hash2 } from '../core/rng.js';
import { WORLD, TOWN_RADIUS } from '../core/config.js';
import { TAU, makeCanvas, P, poly, piece, shadow, noShadow, texture } from './paper.js';
import { kit, WORK, oval, rect, arch } from './works.js';
import { Store, figureSprite, folkFrame } from './figures.js';
import { glow } from './light.js';
import { hole, patternOf, HOLE_KIND } from './patterns.js';
import { drawFlame } from './structures.js';
import { netRoads, placeOf, roadCut, roadHealed, isFeast } from './view.js';

// ---------- Gemeinsames ----------
export const GOLD = '#ffcf4a';
export const land = { wind: 0.25, dir: 1, rain: 0, snow: 0, heat: 0, storm: 0, calm: false, alarms: [], now: 0, phase: 0, swell: 0, surf: 0 };
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const mod = (a, m) => ((a % m) + m) % m;

const store = new Store(3.6e6);
export const landMemory = () => store.px * 4;   // Bytes aller Bilder der Landschaft
let room = 3;                                 // so viele neue Bilder darf ein Spielbild noch backen
// Fertiges Bild; box = [x0, y0, x1, y1] in Welteinheiten um den Fußpunkt, draw(K, g, S) mit dem Bausatz aus works.js
export function stamp(id, ep, night, box, draw, { scale = 2.6, lit = false, color = GOLD, flip = false } = {}) {
  const key = `${id}|${ep}${night ? 1 : 0}${lit ? color : ''}${flip ? 'f' : ''}${scale}`; let e = store.get(key); if (e) return e;
  room--;
  const [x0, y0, x1, y1] = box, w = x1 - x0, h = y1 - y0, cv = makeCanvas(w * scale, h * scale), g = cv.getContext('2d'); g.setTransform(scale, 0, 0, scale, -x0 * scale, -y0 * scale);
  if (flip) g.scale(-1, 1);
  const K = kit(g, scale, ep, cultLight(color), { night, lit, dim: 0.56, warm: lit ? 0.14 : 0 }), pc = K.pc;
  if (night) K.pc = (p, c, o = {}) => pc(p, c, o.light || o.gilt || o.raw ? o : { ...o, light: tone(K.N(c), '#fffdf6', 0.24) });   // nachts bleibt die Schnittkante leise
  draw(K, g, scale);
  return store.set(key, { cv, x0, y0, w, h, put(c, x, y, k = 1) { c.drawImage(cv, x + x0 * k, y + y0 * k, w * k, h * k); } });
}
export const mayBake = () => room > 0;

// Effekte der Logik mithören; auch Weltereignisse ohne Ort kommen an
export function listen(renderer, fn) {
  const was = renderer.consumeFx;
  renderer.consumeFx = function (state) { for (const e of state.fx) fn(e, state); return was.call(this, state); };
}
export const inBox = (v, x, y, r) => x > v.x0 - r && x < v.x1 + r && y > v.y0 - r && y < v.y1 + r;
// Nächster lebender Anführer im Umkreis r oder null
export function leaderNear(state, x, y, r) { let best = null, d = r; for (const c of state.cults) { if (!c.alive || c.leader.dead > 0) continue; const q = Math.hypot(c.leader.x - x, c.leader.y - y); if (q < d) { d = q; best = c; } } return best; }
// Jüngster Alarm in Reichweite, auf Wunsch nur von einem bestimmten Wunder
export function alarmNear(x, y, age = 3, id = null) { for (let k = land.alarms.length - 1; k >= 0; k--) { const a = land.alarms[k]; if (land.now - a.at < age && (!id || a.id === id) && Math.hypot(a.x - x, a.y - y) < a.r) return a; } return null; }
// Obergrenzen gerecht verteilen: Die Dinge einer Karte ({ x, y, n }) stehen in fester Rangfolge und werden der Reihe nach zugelassen,
// solange höchstens drei von zehn möglichen Bildausschnitten über die Grenze kämen. So hängt die Auswahl nur vom Zoom ab, nie von der Kamera; beim Heranzoomen
// kommt etwas dazu, und nichts verschwindet. Gerechnet wird einmal je Zoomstufe, von weit nach nah.
const FAR = 0.45, STAGE = 1.12, CUT = 8, SPARE = 0.3;
export class Share {
  // Rangfolge: immer das Ding, das am weitesten von allen vorigen entfernt liegt, dann bleibt jede Auswahl gleichmäßig verteilt. rank geht vor
  constructor(list) {
    const n = list.length, X = Float64Array.from(list, (o) => o.x), Y = Float64Array.from(list, (o) => o.y), gap = Float64Array.from(list, (o) => 1e8 - (o.rank ?? 0) * 1e9), lead = Float64Array.from(list, (o) => (o.rank ?? 0) * 1e9); this.list = []; this.key = ''; this.next = 0;
    for (let c = 0, at = gap.indexOf(Math.max(...gap)); c < n; c++) { const x = X[at], y = Y[at]; this.list.push(list[at]); gap[at] = NaN; let top = -Infinity; for (let i = 0; i < n; i++) { const d = (X[i] - x) ** 2 + (Y[i] - y) ** 2 - lead[i]; if (d < gap[i]) gap[i] = d; if (gap[i] > top) { top = gap[i]; at = i; } } }
  }
  // Einmal je Bild, vor show
  frame({ view: v, zoom: z, dt }, limit) {
    const w = Math.round((v.x1 - v.x0 - 140) * z), h = Math.round((v.y1 - v.y0 - 140) * z), key = `${w}|${h}|${limit}`; this.dt = dt; this.q = Math.max(0, Math.floor(Math.log(z / FAR) / Math.log(STAGE) + 1e-6));
    if (key !== this.key) { this.key = key; this.next = 0; for (const o of this.list) o.from = Infinity; } while (this.next <= this.q) { const k = FAR * STAGE ** this.next; this.stage(w / k + 40, h / k + 40, limit, this.next++); }
    return this.list;
  }
  stage(w, h, limit, q) {
    const grid = (s) => { const n = s >= WORLD.size ? 1 : Math.ceil(((WORLD.size - s) / s) * CUT) + 1; return [n, n > 1 ? (WORLD.size - s) / (n - 1) : 1]; }, [nx, sx] = grid(w), [ny, sy] = grid(h), sum = new Uint16Array(nx * ny);
    for (const old of [true, false]) for (const o of this.list) {
      if (o.from < q !== old) continue; const n = o.n ?? 1, i0 = Math.max(0, Math.ceil((o.x - w) / sx)), i1 = Math.min(nx - 1, Math.floor(o.x / sx)), j0 = Math.max(0, Math.ceil((o.y - h) / sy)), j1 = Math.min(ny - 1, Math.floor(o.y / sy)); let bad = 0;
      if (!old) for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (sum[j * nx + i] + n > limit) bad++; if (bad > SPARE * (i1 - i0 + 1) * (j1 - j0 + 1)) continue; o.from = Math.min(o.from, q); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) sum[j * nx + i] += n;
    }
  }
  has(o) { return o.from <= this.q; }
  // Blendet beim Zoomen weich ein und aus: o.on = 0..1
  show(o, on = o.from <= this.q) { o.on = clamp01((o.on ?? 0) + (on ? this.dt : -this.dt) * 2.5); return o.on > 0; }
  // Herden und Schwärme: immer nur als Ganzes. Bleibt nach der Auswahl noch Platz, füllen ihn weitere, die dafür aber von außen ins Bild
  // kommen müssen, damit nie etwas mittendrin auftaucht. near(o): in der Nähe des Bildes, count(o): so viele sind gerade zu sehen
  groups(info, limit, near, count, must = () => false) {
    const out = []; let room = limit; this.frame(info, limit);
    for (const first of [true, false]) for (const o of this.list) {
      if ((this.has(o) || must(o)) !== first) continue; if (!near(o)) { o.fresh = true; continue; }
      const n = count(o), on = (first || o.fresh !== false || o.on > 0) && n <= room; o.fresh = false; if (on) room -= n; if (this.show(o, on)) out.push(o);
    }
    return out;
  }
}
export const topPart = (renderer, state, s) => renderer.territory.look(state, s, renderer.t).parts[0] ?? null;

const foot = (g, S, pal, x, y, rx, ry, a = 0.4) => { g.save(); g.translate(x, y); g.scale(1, ry / rx); shadow(g, S, 0, 0, rx * 0.3, pal.shade, a); g.fillStyle = rgba(pal.shade, a * 0.8); g.beginPath(); g.arc(0, 0, rx, 0, TAU); g.fill(); noShadow(g); g.restore(); };
const puff = (x, y, r, n, seed, ep) => P((p) => {
  if (ep === 'neu') { poly(p, Array.from({ length: 10 }, (_, k) => { const a = (k / 10) * TAU + seed, d = r * (0.92 + 0.12 * hash2(seed * 9 | 0, k, 1)); return [x + Math.cos(a) * d, y + Math.sin(a) * d * 0.9]; })); return; }
  if (ep === 'stamm') { const m = n * 2; poly(p, Array.from({ length: m }, (_, k) => { const a = (k / m) * TAU + seed, d = r * (k % 2 ? 0.86 : 1.04 + 0.08 * hash2(seed * 9 | 0, k, 1)); return [x + Math.cos(a) * d, y + Math.sin(a) * d * 0.92]; })); return; }
  for (let k = 0; k < n; k++) { const a = (k / n) * TAU + seed; p.moveTo(x + Math.cos(a) * r * 0.74 + r * 0.32, y + Math.sin(a) * r * 0.68); p.arc(x + Math.cos(a) * r * 0.74, y + Math.sin(a) * r * 0.68, r * 0.32, 0, TAU); } p.moveTo(x + r * 0.78, y); p.ellipse(x, y, r * 0.78, r * 0.72, 0, 0, TAU);
});

// ---------- Landmarken: Fußpunkt bei (0, 0) ----------
// Laubkrone aus gestapelten Bögen, hinten dunkel, vorn hell
function crown(K, list, cols) {
  list.forEach(([x, y, r, l], i) => {
    const col = cols[i % cols.length], c = l < 0 ? tone(col, K.pal.shade, -l) : tone(col, '#fffdf0', l), p = puff(x, y, r, 9, i * 1.7 + 0.3, K.ep); K.pc(p, c, { lift: 3, tex: K.tex(0.3) }); K.tint(p, x - r, y - r, x + r, y + r, [[0, '#fffdf0', 0.24], [0.55, '#fffdf0', 0], [1, K.pal.shade, 0.26]]);
    K.g.strokeStyle = rgba(K.pal.shade, 0.24); K.g.lineWidth = 0.7; K.g.beginPath(); for (let k = 0; k < 4; k++) { const a = i + k * 1.55, u = x + Math.cos(a) * r * 0.45, v = y + Math.sin(a) * r * 0.42; K.g.moveTo(u - 2.6, v + 1); K.g.quadraticCurveTo(u, v - 1.8, u + 2.6, v + 1); } K.g.stroke();
  });
}
const trunk = (K, w, h, lean = 0) => { const p = P((q) => { q.moveTo(-w * 2.1, 4); q.quadraticCurveTo(-w * 0.9, -2, -w * 0.72 + lean * 0.4, -h * 0.5); q.lineTo(-w * 0.62 + lean, -h); q.lineTo(w * 0.62 + lean, -h); q.lineTo(w * 0.74 + lean * 0.4, -h * 0.5); q.quadraticCurveTo(w, -2, w * 2.2, 5); q.lineTo(w * 1.1, 3.4); q.lineTo(w * 0.7, 7); q.lineTo(w * 0.1, 3.6); q.lineTo(-w * 0.8, 6.4); q.lineTo(-w * 1.1, 3); q.closePath(); }); K.pc(p, K.M.wood, { lift: 2, tex: K.tex(0.3) }); K.tint(p, -w, 0, w, 0, [[0, '#fffdf0', 0.3], [0.5, '#fffdf0', 0], [1, K.pal.shade, 0.4]]); K.g.save(); K.g.clip(p); K.g.strokeStyle = rgba(K.pal.shade, 0.35); K.g.lineWidth = 0.8; for (const u of [-0.45, -0.1, 0.3]) { K.g.beginPath(); K.g.moveTo(u * w * 2.6, 6); K.g.quadraticCurveTo(u * w, -h * 0.3, u * w + lean, -h); K.g.stroke(); } K.g.restore(); };

// Altes Gemäuer: ein Bauwerk der vorigen Epoche, unbeleuchtet, abgerissen, halb eingesunken und bewachsen
function relic(K, type, lv, { cut, sink = 0, tilt = 0, k = 0.92, weeds = 9, w = 40 }) {
  const { g, S, pal } = K, old = K.ep === 'neu' ? 'mittel' : 'stamm', B = [-70, -96, 74, 40], cv = makeCanvas((B[2] - B[0]) * S, (B[3] - B[1]) * S), q = cv.getContext('2d');
  foot(g, S, pal, 4, 4, w, w * 0.36, 0.42);
  q.setTransform(S, 0, 0, S, -B[0] * S, -B[1] * S); q.save(); q.translate(0, sink); q.rotate(tilt); q.scale(k, k); WORK[type][old](kit(q, S, old, cultLight(GOLD), { night: K.night, lit: false, dim: 0.56 }), lv); q.restore();
  const jag = P((p) => { p.moveTo(-90, -140); cut.forEach(([x, y], i) => { p.lineTo(x, y); const n = cut[i + 1]; if (n) for (let j = 1; j < 5; j++) p.lineTo(x + ((n[0] - x) * j) / 5 + (hash2(i, j, 3) - 0.5) * 3, y + ((n[1] - y) * j) / 5 + (j % 2 ? 2.2 : -2.2)); }); p.lineTo(90, -140); p.closePath(); });
  q.globalCompositeOperation = 'destination-out'; q.fill(jag); q.fillRect(-90, 9, 180, 60);
  // ausgebleicht, unten bemoost
  q.globalCompositeOperation = 'source-atop'; const m = q.createLinearGradient(0, -56, 0, 10); m.addColorStop(0, rgba(K.N(pal.paper), 0.26)); m.addColorStop(0.5, rgba(K.N(K.M.leaf), 0.1)); m.addColorStop(1, rgba(K.N(K.M.leaf), 0.62)); q.fillStyle = m; q.fillRect(-90, -140, 180, 220); q.strokeStyle = rgba(K.N(pal.core), 0.85); q.lineWidth = 2.4; q.lineJoin = 'round'; q.stroke(jag);
  shadow(g, S, 2.2, 3, 3.4, pal.shade, 0.4); g.drawImage(cv, B[0], B[1], B[2] - B[0], B[3] - B[1]); noShadow(g);
  for (let i = 0; i < weeds; i++) { const x = ((i + 0.5) / weeds - 0.5) * w * 1.9, y = 5 + Math.cos((x / w) * 1.4) * 5; for (const a of [-2.1, -1.57, -1.05]) K.leaf(x + (hash2(i, 2, 5) - 0.5) * 4, y, 6 + hash2(i, 3, 5) * 5, a + (hash2(i, 4, 5) - 0.5) * 0.4, i % 2 ? K.M.leaf : K.M.leaf2, 0.22); }
  for (let i = 0; i < 4; i++) K.rock(((i * 37) % 80) - 40, 9 + ((i * 13) % 7), 6 + (i % 3) * 2, 4 + (i % 2) * 2, i + 70, K.M.stone);
}

// Fenster ohne Kult: am Tag dunkel, nachts Lampenlicht
export const pane = (K, path) => { if (K.night) { K.g.fillStyle = LIGHT.flame; K.g.fill(path); } else K.win(path); };
const ART = {
  riesenbaum: { box: [-64, -132, 72, 26], draw(K, g, S) {
    const { M, ep, pal } = K, T = pal.trees; foot(g, S, pal, 14, 6, 48, 12, 0.3); trunk(K, 9, 62);
    for (const [x, y] of [[-24, -70], [26, -72]]) K.line([[x * 0.2, -46], [x * 0.7, y + 16], [x, y]], 4, M.wood);
    crown(K, [[-34, -74, 22, -0.24], [36, -76, 22, -0.26], [2, -78, 28, -0.2], [-24, -92, 23, -0.08], [26, -94, 23, -0.1], [-42, -84, 13, 0], [45, -88, 13, -0.02], [1, -104, 26, 0.02], [-14, -112, 15, 0.14], [14, -114, 13, 0.12], [-30, -98, 12, 0.18]], T);
    if (ep === 'stamm') { K.pc(P((p) => poly(p, [[-15, -40], [16, -42], [19, -37], [-18, -35]])), M.roof2, { lift: 2 }); for (const x of [-6.5, -2.5]) K.line([[x, 4], [x + 0.6, -38]], 0.9, M.sheet2); for (let y = 0; y > -38; y -= 5) K.line([[-6.6, y], [-2, y]], 0.8, M.sheet2); for (const [x, l] of [[-36, 20], [-22, 13], [33, 22], [44, 14]]) { K.line([[x, -62], [x + 1.4, -62 + l]], 0.7, M.leaf); K.leaf(x + 1.4, -62 + l, 5, 1.6, M.leaf2); } }
    if (ep === 'mittel') { K.win(P((p) => arch(p, 0, 2.4, 7, 13)), 0.6); K.pc(P((p) => { arch(p, -1, 3, 5.6, 11.4); }), M.roof2, { lift: 1 }); K.g.fillStyle = K.gold; K.g.fill(oval(0.6, -3, 0.8)); for (const [x, y] of [[-19, 10], [17, 11]]) K.bench(x, y, 13); for (const [x, y] of [[-27, -54], [30, -57]]) { K.line([[x, y - 8], [x, y - 3]], 0.6, M.wood); K.pc(P((p) => { p.moveTo(x - 4, y + 3); p.quadraticCurveTo(x - 4.6, y - 4, x, y - 5); p.quadraticCurveTo(x + 4.6, y - 4, x + 4, y + 3); p.closePath(); }), M.gold, { lift: 1.2 }); for (const v of [-1.6, 0.8]) K.line([[x - 3.6, y + v], [x + 3.6, y + v]], 0.5, M.roof2); } }
    if (ep === 'neu') { for (let k = 0; k <= 8; k++) { const a = Math.PI * (k / 8), x = Math.cos(a) * 34, y = 5 + Math.sin(a) * 9; K.line([[x, y], [x, y - 8]], 1.1, M.stone); } K.line(Array.from({ length: 17 }, (_, k) => { const a = Math.PI * (k / 16); return [Math.cos(a) * 34, -1 + Math.sin(a) * 9]; }), 0.9, M.stone); K.box(10, -40, 21, 14, 8, { front: M.roof2, top: M.roof, tex: 'wellpappe', cast: false }); pane(K, rect(5, -50, 5, 5)); K.pc(rect(12, -49.4, 5.4, 9.4), M.dark, { lift: 0.6 }); K.line([[1, 4], [2, -40]], 0.9, M.stone); }
  } },
  blitzbaum: { box: [-50, -84, 48, 16], draw(K, g, S) {
    const { M, pal } = K, T = pal.trees; foot(g, S, pal, 8, 4, 28, 8, 0.42); const char = '#3a2f36', half = (pts, c) => { const p = P((q) => poly(q, pts)); K.pc(p, c, { lift: 2, tex: K.tex(0.3) }); return p; };
    // zwei gespaltene Hälften, die Bruchkante gezackt und hell
    const zig = [[-1, 2], [3, -8], [-3, -14], [3, -23], [-2, -31], [4, -41]], R = zig.map(([x, y]) => [x + 4.6 - y * 0.16, y]);
    const l = half([[-15, 5], [-8, -12], [-12, -34], [-22, -58], [-14, -52], [-4, -47], ...[...zig].reverse()], M.wood), r = half([[17, 5], [11, -8], [15, -30], [26, -56], [20, -47], ...[...R].reverse()], tone(M.wood, char, 0.5));
    K.tint(l, -14, 0, 4, 0, [[0, '#fffdf0', 0.28], [1, pal.shade, 0.4]]); K.tint(r, 4, 0, 20, 0, [[0, pal.shade, 0.5], [1, pal.shade, 0.05]]);
    K.line(zig, 1.5, M.sheet); K.line(R, 1.1, tone(M.sheet, char, 0.35));
    for (const [a, b, c] of [[[-20, -54], [-30, -66], [-29, -76]], [[-14, -44], [-27, -48], [-35, -57]], [[24, -52], [31, -64], [38, -68]], [[17, -36], [29, -40], [36, -48]]]) K.line([a, b, c], 1.7, a[0] > 0 ? char : M.wood);
    crown(K, [[-30, -68, 11, -0.06], [-20, -62, 10, 0.08], [-35, -56, 8, 0.12]], T); for (const [x, y] of [[-8, 7], [10, 9], [20, 6]]) K.pc(P((p) => poly(p, [[x - 4, y], [x + 1, y - 2.4], [x + 5, y - 0.6], [x, y + 1.6]])), char, { lift: 0.9 });
  } },
  balance: { box: [-28, -42, 34, 14], draw(K, g, S) { foot(g, S, K.pal, 7, 4, 26, 8, 0.42); K.cast(-9, 9, 3, 46, 0.22); K.rock(0, 5, 36, 17, 3, K.M.stone); K.rock(-3, -9, 21, 15, 8, tone(K.M.stone, K.pal.rock, 0.5)); K.rock(1, -21, 13, 15, 5, K.M.stone); K.rock(20, 7, 11, 7, 12, K.M.stone); K.leaf(-15, 5, 9, -2.1, K.M.leaf); K.leaf(-14, 6, 8, -1.5, K.M.leaf2); K.leaf(12, 6, 8, -1, K.M.leaf); } },
  brocken: { box: [-34, -32, 36, 8], draw(K) { // schaukelt auf der Säule, Auflagepunkt (0, 0)
    const pts = [[-29, -11], [-22, -21], [-6, -27], [14, -25], [28, -15], [25, -6], [8, 1], [-8, 0.6], [-23, -4]], p = P((q) => poly(q, pts)); K.pc(p, tone(K.M.stone, K.pal.rock, 0.3), { lift: 2.6, tex: K.tex(0.35) }); K.g.save(); K.g.clip(p); K.g.fillStyle = rgba('#fffdf2', 0.36); K.g.fill(P((q) => poly(q, [[-29, -11], [-22, -21], [-6, -27], [14, -25], [2, -17], [-14, -12]]))); K.g.fillStyle = rgba(K.pal.shade, 0.26); K.g.fill(P((q) => poly(q, [[28, -15], [25, -6], [8, 1], [-8, 0.6], [6, -7], [16, -13]]))); K.g.restore();
    for (const [x, y, a] of [[-7, -27, -1.9], [-4, -27, -1.4], [9, -25.6, -1.6]]) K.leaf(x, y + 0.6, 5.6, a, K.M.leaf);
  } },
  // Stammeszeit: Sinterterrassen mit Dampfloch
  geysir: { box: [-34, -20, 38, 22], draw(K, g, S) { foot(g, S, K.pal, 3, 8, 32, 12, 0.4); for (const [x, y, rx, h, k] of [[0, 6, 30, 4, 0], [-3, 1, 21, 4, 1], [-1, -4, 13, 5, 2]]) { K.slab(x, y, rx, rx * 0.5, h, k % 2 ? '#e6ddcf' : '#f3ecdf', { seed: k + 4 }); K.pc(oval(x, y, rx * 0.8, rx * 0.36), tone(K.pal.water2, '#ffffff', 0.12 + k * 0.1), { lift: 0, edge: 0.7, dark: K.N(K.pal.water1) }); } g.fillStyle = K.N(K.pal.deep); g.fill(oval(-1, -4, 4.6, 2)); } },
  // Urtier: Gehäuse einer riesigen Papierschnecke, halb im Boden
  muschel: { box: [-44, -60, 48, 16], draw(K, g, S) {
    foot(g, S, K.pal, 6, 4, 40, 11, 0.42); const R = 32, n = 46, at = (i, k) => { const a = -0.5 - i * 0.34, d = R * Math.exp(-0.052 * i) * k; return [-1 + Math.cos(a) * d, -15 + Math.sin(a) * d]; };
    g.save(); g.beginPath(); g.rect(-80, -90, 160, 95); g.clip();
    for (let i = 0; i < n; i++) { const c = tone(i % 2 ? '#d9cbb6' : '#c2ae95', '#fffaf0', i / n * 0.35); K.pc(P((p) => { const a = at(i, 1.05), b = at(i + 1, 1.05), d = at(i + 1.12, 0.5), e = at(i - 0.12, 0.5), m = at(i + 0.5, 1.14); p.moveTo(...a); p.quadraticCurveTo(...m, ...b); p.lineTo(...d); p.lineTo(...e); p.closePath(); }), c, { lift: 1.2, edge: 0.5, tex: K.tex(0.3) }); }
    g.restore(); for (let i = 0; i < 8; i++) { const x = -30 + i * 7.6, y = 6 + Math.sin(i * 0.45) * 3; if (i % 3 === 1) K.rock(x, y + 1, 8, 5, i + 90, K.M.stone); else for (const a of [-2.1, -1.5, -1]) K.leaf(x, y, 6 + (i % 3) * 2, a, i % 2 ? K.M.leaf : K.M.leaf2, 0.24); }
  } },
  // Bogengang aus den Rippen eines Urtiers
  rippen: { box: [-50, -62, 56, 18], draw(K, g, S) {
    foot(g, S, K.pal, 6, 6, 46, 10, 0.34); const rib = (x, y, h, w, back) => { const s = back ? 1 : -1; return P((p) => { p.moveTo(x + s * w, y); p.bezierCurveTo(x + s * w * 1.36, y - h * 0.62, x + s * w * 0.7, y - h, x - s * 2, y - h - 1.4); p.lineTo(x - s * 1.4, y - h + 3); p.bezierCurveTo(x + s * w * 0.5, y - h + 4, x + s * w * 0.94, y - h * 0.56, x + s * w * 0.6, y); p.closePath(); }); };
    [[-30, 0, 26, 11], [-15, 1.6, 38, 13], [2, 3.2, 46, 14], [19, 5, 40, 13], [34, 7, 27, 11]].forEach(([x, y, h, w], i) => { K.pc(rib(x + 5, y - 7, h, w, true), tone('#cdbfa9', K.pal.shade, 0.24), { lift: 1.6 }); if (i) K.line([[x - 15, y - h + (i < 3 ? 8 : -5)], [x, y - h - 1]], 3.4, '#cdbfa9'); K.pc(rib(x, y + 5, h + 6, w, false), '#e6dcc9', { lift: 2.4, tex: K.tex(0.3) }); });
    for (const [x, a] of [[-42, -2], [-39, -1.4], [-6, -1.7], [12, -1.3], [44, -1.6], [47, -1]]) K.leaf(x, 11, 9, a, x % 2 ? K.M.leaf : K.M.leaf2);
  } },
  // Mittelalter: Windmühle mit sieben Segeln, daneben Sackstapel
  muehle: { box: [-32, -66, 38, 16], draw(K, g, S) { const { M } = K; foot(g, S, K.pal, 8, 5, 26, 8, 0.4); K.cast(-12, 12, 6, 54); K.cyl(0, 6, 15, 5, M.stone); const p = P((q) => { q.moveTo(-12.5, 3); q.lineTo(-9, -39); q.lineTo(9, -39); q.lineTo(12.5, 3); q.quadraticCurveTo(0, 8, -12.5, 3); q.closePath(); }); K.pc(p, M.wall, { lift: 2, tex: K.tex() }); K.tint(p, -12, 0, 12, 0, [[0, '#fffdf4', 0.34], [0.45, '#fffdf4', 0], [1, K.pal.shade, 0.34]]); K.cone(0, -38, 13, 17, M.roof, { n: 6 }); const w = P((q) => { arch(q, 0, 5, 7, 11); q.rect(-6, -18, 3.4, 4.4); q.rect(3, -27, 3, 4); }); pane(K, w); for (const [x, y] of [[-20, 9], [-15, 11], [-18, 5]]) K.pc(P((q) => { q.moveTo(x - 3.4, y); q.quadraticCurveTo(x - 4, y - 6, x - 1, y - 6.6); q.lineTo(x + 1, y - 6.6); q.quadraticCurveTo(x + 4, y - 6, x + 3.4, y); q.closePath(); }), '#d6c5a2', { lift: 1.2 }); } },
  segel: { box: [-31, -31, 31, 31], draw(K) { for (let k = 0; k < 7; k++) { const a = (k / 7) * TAU, c = Math.cos(a), s = Math.sin(a), at = (u, v) => [c * u - s * v, s * u + c * v]; K.line([at(2, 0), at(28.5, 0)], 1.1, K.M.wood); K.pc(P((p) => poly(p, [at(6, 0.6), at(28, 0.6), at(24, 8.6), at(9, 5)])), k % 2 ? '#fbf6ea' : '#e6dccb', { lift: 1, tex: K.tex(0.3) }); } K.pc(oval(0, 0, 3), K.M.wood, { lift: 0.8 }); K.pc(oval(0, 0, 1.3), K.M.gold, { lift: 0 }); } },
  steinring: { box: [-56, -52, 60, 26], draw(K) { relic(K, 'tempel', 1, { cut: [[-46, -4], [-30, -16], [-14, -30], [2, -22], [16, -6], [30, -14], [48, 2]], w: 42, k: 0.96 }); } },
  klangmast: { box: [-44, -72, 56, 20], draw(K) { relic(K, 'statue', 2, { cut: [[-60, -44], [-10, -58], [20, -66], [60, -40]], tilt: 0.42, sink: 2, w: 26, weeds: 6 }); } },
  // Neuzeit: Windrad, Plakatwand, dazu eingezäunte Reste des Mittelalters
  windkraft: { box: [-18, -78, 28, 12], draw(K, g, S) { const { M } = K; foot(g, S, K.pal, 6, 3, 15, 5, 0.42); K.cast(-2, 2, 2, 70, 0.3); K.box(-1, 5, 15, 4, 8, { front: M.stone, cast: false }); const p = P((q) => poly(q, [[-2.7, 1], [-1.2, -68], [1.2, -68], [2.7, 1]])); K.pc(p, '#f1f0ea', { lift: 1.4 }); K.tint(p, -2.7, 0, 2.7, 0, [[0, '#ffffff', 0.3], [1, K.pal.shade, 0.36]]); K.pc(rect(-3, -71, 8, 5), M.stone, { lift: 1 }); } },
  rotor: { box: [-33, -33, 33, 33], draw(K) { for (let k = 0; k < 3; k++) { const a = (k / 3) * TAU, c = Math.cos(a), s = Math.sin(a), at = (u, v) => [c * u - s * v, s * u + c * v]; K.pc(P((p) => { p.moveTo(...at(1, -1.3)); p.quadraticCurveTo(...at(9, -4), ...at(31, -0.5)); p.lineTo(...at(31, 0.6)); p.lineTo(...at(1, 1.3)); p.closePath(); }), '#f6f5f0', { lift: 1.3 }); } K.pc(oval(0, 0, 2.6), K.M.stone, { lift: 0.8 }); } },
  kuppel: { box: [-56, -58, 60, 26], draw(K, g, S) {
    relic(K, 'tempel', 1, { cut: [[-52, -2], [-30, -8], [-20, -26], [-6, -38], [6, -24], [16, -26], [26, 0], [52, 4]], w: 42, k: 0.96 });
    for (let k = 0; k < 7; k++) K.line([[-45 + k * 15, 15 + Math.sin((k / 6) * Math.PI) * 6], [-45 + k * 15, 5 + Math.sin((k / 6) * Math.PI) * 6]], 1.2, K.M.stone); K.g.setLineDash([4, 3]); K.line(Array.from({ length: 13 }, (_, k) => [-45 + k * 7.5, 7 + Math.sin((k / 12) * Math.PI) * 6 + (k % 2) * 1.6]), 1.1, '#c98f5a'); K.g.setLineDash([]);
    K.line([[33, 22], [33, 10]], 1.1, K.M.dark); K.pc(rect(27, 3, 12, 8), K.M.sheet, { lift: 1.2 }); for (const y of [5, 7, 9]) K.line([[28.6, y], [y === 9 ? 34 : 37, y]], 0.5, K.M.dark);
  } },
  sockel: { box: [-34, -44, 42, 20], draw(K, g, S) { relic(K, 'statue', 1, { cut: [[-50, -10], [-9, -12], [-3, -16], [4, -10], [50, -8]], w: 24, weeds: 6 }); g.save(); g.translate(17, 8); g.rotate(1.2); const c = K.N('#d9d5d3'); piece(g, S, P((p) => { p.moveTo(-6, 5); p.quadraticCurveTo(-4, -9, -3, -13); p.lineTo(3, -13); p.quadraticCurveTo(4.4, -8, 6, 5); p.closePath(); }), c, { lift: 1.6 }); piece(g, S, oval(0, -17, 3.6, 4), c, { lift: 1.2 }); g.restore(); for (const [x, y] of [[-20, 12], [30, 14]]) K.pc(P((p) => poly(p, [[x - 3.4, y], [x - 0.8, y - 9], [x + 0.8, y - 9], [x + 3.4, y]])), '#c98f5a', { lift: 1.2 }); } },
};
// Plakatwand: zeigt Farbe und Lochzeichen des größten Kults
const billboard = (ep, night, cult) => stamp(`plakat${cult ? patternOf(cult) : ''}`, ep, night, [-34, -52, 40, 12], (K, g, S) => {
  const { M, L } = K; foot(g, S, K.pal, 4, 3, 26, 5, 0.36); K.cast(-24, 24, 3, 44, 0.2); for (const x of [-19, 19]) K.line([[x, 4], [x, -16]], 2.2, M.stone); K.pc(rect(-29, -47, 58, 33), M.wood, { lift: 2.4 }); const p = rect(-26.6, -44.6, 53.2, 28.2);
  K.pc(p, cult ? L.deep : M.sheet2, { lift: 0.8, raw: !!cult && !night, light: cult ? L.warm : null }); g.save(); g.clip(p);
  if (cult) { g.fillStyle = tone(L.deep, L.dark, 0.35); g.fillRect(-26.6, -22, 53.2, 6); const h = new Path2D(), kind = HOLE_KIND[patternOf(cult)]; hole(h, kind, -13, -33, kind === 'welle' ? 3.4 : 5.4, kind === 'dreieck' ? -Math.PI / 2 : Math.PI / 2); for (let k = 0; k < 12; k++) hole(h, 'punkt', -13 + Math.cos((k / 12) * TAU) * 11, -33 + Math.sin((k / 12) * TAU) * 11, 1, 0); g.fillStyle = L.core; g.fill(h); g.fillStyle = L.core; for (const [y, w] of [[-40, 21], [-35, 17], [-30, 20]]) g.fillRect(2, y, w, 2.6); g.fillStyle = L.warm; g.fillRect(2, -20.4, 14, 2.4); }
  else { g.strokeStyle = rgba(K.pal.shade, 0.3); g.lineWidth = 1; for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(-26 + k * 12, -45); g.lineTo(-22 + k * 11, -16); g.stroke(); } }
  g.restore(); for (const x of [-14, 14]) { K.line([[x, -47], [x, -51], [x + 3, -50]], 1, M.dark); if (night) { g.save(); g.globalCompositeOperation = 'lighter'; glow(g, x + 3, -42, 15, LIGHT.lamp, 0.5); g.restore(); } }
}, { lit: !!cult, color: cult?.color ?? GOLD });

// Je Epoche: [Art, Anzahl, Bedarf]. Reihum verteilt, damit jede Gegend etwas Eigenes hat
const wild = { road: 44, town: [150, 900] };
const KINDS = {
  stamm: [['riesenbaum', 3, { ...wild, on: [5, 9] }], ['rippen', 3, wild], ['balance', 3, { ...wild, on: [6, 13] }], ['geysir', 3, { ...wild, on: [3, 7] }], ['blitzbaum', 3, { ...wild, on: [3, 8] }], ['muschel', 3, wild]],
  mittel: [['muehle', 4, { road: 40, town: [118, 240], on: [3, 8] }], ['steinring', 3, wild], ['riesenbaum', 3, { ...wild, on: [5, 9] }], ['klangmast', 3, wild], ['balance', 2, { ...wild, on: [6, 13] }], ['blitzbaum', 3, { ...wild, on: [3, 8] }]],
  neu: [['plakat', 4, { road: 28, far: 70, town: [120, 330], on: [3, 9] }], ['windkraft', 5, { ...wild, on: [3, 12] }], ['kuppel', 3, wild], ['riesenbaum', 2, { ...wild, on: [5, 9] }], ['sockel', 3, wild], ['blitzbaum', 2, { ...wild, on: [3, 8] }], ['balance', 1, { ...wild, on: [6, 13] }]],
};
const REACH = { riesenbaum: 50, blitzbaum: 27, balance: 27, geysir: 32, muschel: 38, rippen: 44, muehle: 28, steinring: 42, klangmast: 28, windkraft: 17, plakat: 30, kuppel: 44, sockel: 26 };
export function placeMarks(T) {
  const out = [], kinds = KINDS[T.epoch], S = T.seed + 5150, most = Math.max(...kinds.map((k) => k[1])); let n = 0;
  for (let q = 0; q < most; q++) for (const [kind, count, need] of kinds) {
    n++; if (q >= count) continue; const r = REACH[kind], near = q === 0 ? 0.42 : 0.86;   // die ersten stehen näher an der Kartenmitte, wo die Partie beginnt
    for (let i = 0; i < 90; i++) {
      const x = WORLD.size * (0.5 + (hash2(S, n, i * 2) - 0.5) * near), y = WORLD.size * (0.5 + (hash2(S, n, i * 2 + 1) - 0.5) * near), k = T.sheetAt(x, y), [lo, hi] = need.on ?? [3, 10]; if (k < lo || k > hi) continue;
      if ([[-r, 0], [r, 0], [0, -r * 0.6], [0, 9]].some(([u, v]) => { const j = T.sheetAt(x + u, y + v); return j < 3 || Math.abs(j - k) > 2; })) continue;
      let town = 1e9, R = 0; for (const s of T.settlements) { const d = Math.hypot(s.x - x, s.y - y) - TOWN_RADIUS[s.size] + 34; if (d < town) { town = d; R = TOWN_RADIUS[s.size]; } } if (town < need.town[0] || town > need.town[1]) continue;
      const d = T.roadDist(x, y); if (d < need.road + (kind === 'plakat' ? 0 : r * 0.4) || (need.far && d > need.far)) continue;
      if (T.shafts.some((s) => Math.hypot(s.x - x, s.y - y) < 116) || out.some((m) => Math.hypot(m.x - x, m.y - y) < (m.kind === kind ? 520 : 250))) continue;
      out.push({ kind, x: Math.round(x), y: Math.round(y), r, n, sway: 0 }); break;
    }
  }
  return out.sort((a, b) => a.y - b.y);
}

const RUIN = new Set(['steinring', 'klangmast', 'kuppel', 'sockel', 'muschel', 'rippen']);
const markArt = (m, ep, night, top, far) => (m.kind === 'plakat' ? billboard(ep, night, top) : stamp(m.kind, ep, night, ART[m.kind].box, ART[m.kind].draw, { scale: far ? 1 : 2.6 }));
const part = (id, ep, night) => stamp(id, ep, night, ART[id].box, ART[id].draw);
const steam = (night) => stamp('dampf', 'stamm', night, [-11, -9, 11, 9], (K) => { K.pc(puff(0, 0, 7.6, 7, 0.4, 'mittel'), '#fbfaf6', { lift: 1.4, edge: 0.5 }); });

// Was sich an einer Landmarke bewegt
const LIVE = {
  balance(c, m, o) { const hit = alarmNear(m.x, m.y, 2.5), by = leaderNear(o.state, m.x, m.y, 105); m.sway += ((hit ? 0.17 : by ? 0.085 : 0.014) - m.sway) * Math.min(1, o.dt * 1.6); c.save(); c.translate(m.x + 1, m.y - 35); c.rotate(Math.sin(o.t * (hit ? 5 : 1.9) + m.n) * m.sway); part('brocken', o.ep, o.n).put(c, 0, 0); c.restore(); },
  muehle(c, m, o) { m.turn = (m.turn ?? m.n) + o.dt * (0.12 + land.wind * 2.2); c.save(); c.translate(m.x - 1, m.y - 41); c.rotate(m.turn); part('segel', o.ep, o.n).put(c, 0, 0); c.restore(); },
  windkraft(c, m, o) { m.turn = (m.turn ?? m.n) + o.dt * (0.1 + land.wind * 3); c.save(); c.translate(m.x + 0.6, m.y - 68.5); c.rotate(m.turn); part('rotor', o.ep, o.n).put(c, 0, 0); c.restore(); if (o.night > 0.4 && Math.sin(o.t * 2.4 + m.n) > 0.4) { c.globalCompositeOperation = 'lighter'; glow(c, m.x + 1, m.y - 73, 9, LIGHT.ember, 0.8); c.globalCompositeOperation = 'source-over'; } },
  // schnauft vor sich hin; ein Wunder in der Nähe lässt ihn ausbrechen
  geysir(c, m, o) {
    const hit = alarmNear(m.x, m.y, 4); if (hit) m.boom = land.now; const wild = m.boom ? clamp01(1 - (land.now - m.boom) / 6) : 0, self = ((o.t + m.n * 7) % 17) < 3.4 ? 0.55 : 0, want = Math.max(wild, self), art = steam(o.n);
    // Druck und Steigweg laufen stetig weiter, sonst springt der Dampf, wenn der Ausbruch abklingt
    const k = (m.force = (m.force ?? want) + (want - (m.force ?? want)) * Math.min(1, o.dt * 3)); m.steam = (m.steam ?? m.n) + o.dt * (0.32 + k * 0.4);
    for (let i = 0; i < 9; i++) { const more = clamp01(5 + k * 5 - i); if (!more) break; const u = (m.steam + i * 0.618) % 1, h = 14 + k * 70; c.globalAlpha = more * Math.sin(u * Math.PI) ** 0.7 * 0.92; art.put(c, m.x - 1 + Math.sin(u * 5 + i * 2.1) * 4 + u * 18 * land.wind * land.dir, m.y - 6 - u * h, 0.35 + u * (0.75 + k * 0.5)); } c.globalAlpha = 1;
  },
  // glimmt nach einem Himmelsfeuer in der Gegend noch lange nach
  blitzbaum(c, m, o) { const a = alarmNear(m.x, m.y, 40, 'zorn'); if (a) m.hit = a.at; const hot = Math.max(land.storm * 0.6, m.hit ? clamp01((40 - land.now + m.hit) / 6) : 0); if (hot < 0.05) return; c.globalCompositeOperation = 'lighter'; glow(c, m.x + 3, m.y - 18, 24 + Math.sin(o.t * 6) * 3, LIGHT.ember, hot * 0.7); c.globalCompositeOperation = 'source-over'; const art = steam(true); for (let i = 0; i < 3; i++) { const u = (o.t * 0.22 + i / 3) % 1; c.globalAlpha = Math.sin(u * Math.PI) * 0.5 * hot; art.put(c, m.x + 4 + u * 14 * land.dir, m.y - 40 - u * 34, 0.4 + u * 0.6); } c.globalAlpha = 1; },
  riesenbaum(c, m, o) { if (o.night < 0.3 || o.ep === 'mittel') return; // Lichterkette in der Neuzeit, Lampions am Baumhaus der Stammeszeit
    c.globalCompositeOperation = 'lighter'; const n = o.ep === 'neu' ? 11 : 4; for (let i = 0; i < n; i++) { const a = (i / (n - 1)) * Math.PI, x = m.x + Math.cos(a) * 44, y = m.y - 74 + Math.sin(a) * 18 + (i % 2) * 3; glow(c, x, y, 7.5, i % 3 ? LIGHT.lamp : LIGHT.flame, (0.65 + 0.35 * Math.sin(o.t * 2 + i * 1.7)) * o.night); } c.globalCompositeOperation = 'source-over'; },
};
// Kommt ein Anführer an einer Ruine vorbei, leuchtet ihr altes Lochmuster noch einmal auf
function awake(c, m, o) {
  const by = leaderNear(o.state, m.x, m.y, 130); m.sway += ((by ? 1 : 0) - m.sway) * Math.min(1, o.dt * 1.2); if (m.sway < 0.03) return;
  const p = new Path2D(), n = 13; for (let i = 0; i < n; i++) { const a = o.t * 0.12 + (i / n) * TAU, k = clamp01(m.sway * n * 0.5 - (i % 6) * 0.5); if (k > 0) hole(p, i % 2 ? 'schlitz' : 'punkt', m.x + Math.cos(a) * (m.r + 13), m.y + 2 + Math.sin(a) * (m.r * 0.46 + 11), 2.1 * k, a); }
  c.globalAlpha = m.sway; c.lineWidth = 1.6; c.strokeStyle = 'rgba(42,35,66,0.7)'; c.stroke(p); c.fillStyle = LIGHT.core; c.fill(p); c.globalAlpha = m.sway * (0.2 + o.night * 0.5); c.globalCompositeOperation = 'lighter'; glow(c, m.x, m.y - 12, m.r + 14, '#9fd6e6', c.globalAlpha); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
}

// ---------- Brücken: Köpfe, Seile, Laternen ----------
const post = (ep, night, color) => stamp(`pfosten${color ? 1 : 0}`, ep, night, ep === 'neu' ? [-6, -44, 16, 6] : ep === 'mittel' ? [-10, -34, 16, 8] : [-6, -26, 14, 6], (K, g, S) => {
  const { M } = K, lampAt = (x, y, r) => { if (night || color) { shadow(g, S, 0, 0, 4, night ? LIGHT.lamp : '#ffffff', 0.9); g.fillStyle = color ? K.L.core : LIGHT.flame; g.fill(oval(x, y, r, r * 1.2)); noShadow(g); if (color) { g.lineWidth = 0.9; g.strokeStyle = K.L.deep; g.stroke(oval(x, y, r, r * 1.2)); } } else K.pc(oval(x, y, r, r * 1.2), M.sheet, { lift: 0.6 }); };
  if (ep === 'stamm') { K.cast(-1.6, 1.6, 2, 18, 0.3); K.line([[0, 2], [0, -17]], 3, M.wood); for (const y of [-6, -8.4, -13]) K.line([[-1.6, y], [1.6, y - 0.6]], 1, M.roof2); K.line([[0, -16], [5, -18]], 1.1, M.wood); lampAt(5.4, -14.6, 2.3); K.pc(oval(0, -18.4, 2.2, 1.5), M.roof2, { lift: 0.6 }); }
  else if (ep === 'mittel') { K.cast(-5, 5, 4, 24, 0.3); K.cyl(0, 4, 6.4, 19, M.wall, { top: null }); K.pc(P((p) => { for (const x of [-5.4, -1.5, 2.4]) p.rect(x, -20.6, 3, 4.4); p.rect(-6.6, -17.4, 13.2, 2.6); }), M.stone, { lift: 1 }); const w = P((p) => arch(p, 0.2, -3, 4.2, 7.6)); if (night || color) { g.fillStyle = color ? K.L.core : LIGHT.flame; g.fill(w); } else K.win(w); if (color) K.banner(0.2, -1.6, 0.1, 0.1); K.line([[0, -20], [0, -27]], 0.8, M.wood); K.pc(P((p) => poly(p, [[0.4, -27.6], [8, -25.2], [0.4, -22.6]])), color ? K.L.deep : M.sheet2, { lift: 0.8, raw: !!color && !night }); }
  else { K.cast(-2, 2, 3, 38, 0.28); K.box(-0.6, 4, 7, 4, 4, { front: M.stone, cast: false }); K.pc(P((p) => poly(p, [[-2, 1], [-1.2, -38], [1.2, -38], [2, 1]])), M.wall2, { lift: 1.4 }); lampAt(0, -39.6, 1.9); }
}, { lit: !!color, color: color ?? GOLD });

// Schmuck einer Brücke im Standbild: Seile zwischen den Pfosten, in der Neuzeit Schrägseile an zwei Pylonen
// Köpfe stehen vor dem Ortsplatz, nie darauf
function dress(c, r, [i, j], ep, pal, night, w, color, towns) {
  const inTown = (k) => towns.some((s) => Math.hypot(s.x - r.pts[k][0], s.y - r.pts[k][1]) < TOWN_RADIUS[s.size] + 44); while (i < j - 3 && inTown(i)) i++; while (j > i + 3 && inTown(j)) j--;
  const pts = r.pts, n = j - i, side = (k, d) => { const a = pts[Math.max(0, k - 1)], b = pts[Math.min(pts.length - 1, k + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, q = pts[Math.min(pts.length - 1, Math.max(0, k))]; return [q[0] - ((b[1] - a[1]) / l) * d, q[1] + ((b[0] - a[0]) / l) * d]; };
  const ink = night ? tone('#d9cdb6', pal.night, 0.4) : tone(ep === 'neu' ? '#eceef2' : '#c9b48f', pal.shade, 0.1), posts = [];
  c.lineCap = 'round';
  if (ep === 'neu') {
    const at = n > 7 ? [i + Math.round(n * 0.27), i + Math.round(n * 0.73)] : [i + (n >> 1)], reach = Math.max(2, Math.round(n * (n > 7 ? 0.25 : 0.5)));
    c.beginPath(); for (const k of at) for (const d of [-1, 1]) { const [x, y] = side(k, d * (w + 4)); posts.push([x, y]); for (let q = -reach; q <= reach; q++) { if (!q) continue; const e = side(k + q, d * (w + 1.6)); c.moveTo(x, y - 36 + Math.abs(q) * 2.4); c.lineTo(...e); } } c.strokeStyle = rgba(pal.shade, 0.4); c.lineWidth = 1.5; c.stroke(); c.strokeStyle = ink; c.lineWidth = 0.7; c.stroke();
  } else {
    const step = ep === 'stamm' ? 4 : n, ks = []; for (let k = i; k < j - 1; k += step) ks.push(k); ks.push(j);
    for (const d of [-1, 1]) { const line = ks.map((k) => side(k, d * (w + (ep === 'stamm' ? 3 : 5)))); line.forEach((q, k) => { if (ep === 'stamm' || k === 0 || k === line.length - 1) posts.push(q); });
      if (ep === 'stamm') { c.beginPath(); line.forEach(([x, y], k) => { if (!k) { c.moveTo(x, y - 12); return; } const [u, v] = line[k - 1]; c.quadraticCurveTo((x + u) / 2, (y + v) / 2 - 5, x, y - 12); }); c.strokeStyle = rgba(pal.shade, 0.45); c.lineWidth = 2; c.stroke(); c.strokeStyle = ink; c.lineWidth = 1; c.stroke(); } }
  }
  const art = post(ep, night, color); for (const [x, y] of posts.sort((a, b) => a[1] - b[1])) art.put(c, x, y);
}

// ---------- Kraftorte: Steine schweben im Kreis; steht ein Bauwerk darauf, schneller und mit Kultlicht ----------
const floater = (ep, night, v, color) => stamp(`schwebstein${v}`, ep, night, [-8, -11, 9, 7], (K, g) => { K.rock(0, 4.4, 8 + v, 12 - v, v + 31, tone(K.M.stone, K.pal.rock, 0.35)); g.fillStyle = color ? K.L.core : LIGHT.core; const p = new Path2D(); hole(p, ['schlitz', 'punkt', 'dreieck'][v], 0, -1, 1.2, Math.PI / 2); g.fill(p); }, { lit: !!color, color: color ?? GOLD });
function stones(c, state, info, spin) {
  state.kraftorte.forEach((o, i) => {
    if (!inBox(info.view, o.x, o.y, 70)) return; const b = state.buildings.find((q) => q.kraft && Math.hypot(q.x - o.x, q.y - o.y) <= 74 && !(q.done > state.time)), cult = b ? state.cults[b.cid] : null, rise = b?.type === 'thron' && cult?.rise, want = rise ? 1.5 : b ? 0.55 + b.level * 0.2 : 0.1, q = (spin[i] ??= { a: i, v: 0.1 }); q.v += (want - q.v) * Math.min(1, info.dt); q.a += q.v * info.dt;
    const n = info.level === 'weit' ? 5 : 7, dark = info.night > 0.5, k = info.level === 'weit' ? 1.5 : 1, lift = (rise ? 14 : b ? 8 : 4) * clamp01(q.v * 2);
    for (let s = 0; s < n; s++) {
      const a = q.a + (s / n) * TAU, x = o.x + Math.cos(a) * 58, y = o.y + Math.sin(a) * 39, up = 9 + lift + Math.sin(info.t * 1.3 + s * 2) * 2.4; if (b && Math.sin(a) < 0.1 && Math.hypot(b.x - o.x, b.y - o.y) < 34 && Math.abs(x - b.x) < 30) continue;
      c.fillStyle = rgba(info.pal.shade, 0.26); c.beginPath(); c.ellipse(x + 3, y + 2, 5, 2, 0, 0, TAU); c.fill();
      if (cult) { c.globalCompositeOperation = 'lighter'; glow(c, x, y - up, 13, cultLight(cult.color).paper, 0.4 + info.night * 0.4); c.globalCompositeOperation = 'source-over'; }
      floater(state.epoch, dark, s % 3, cult?.color ?? null).put(c, x, y - up, k);
    }
  });
}

// ---------- Wasser ----------
const ARC = 16;
// Wellenkamm je Epoche: gerissen, mit der Wellenschere, als Blaupausen-Zacke
const crest = (ep, night, v) => stamp(`kamm${v}`, ep, night, [-17, -7, 17, 5], (K, g) => {
  const l = 9 + v * 3, up = 2.6 + v * 0.7, p = P((q) => { if (ep === 'neu') { poly(q, [[-l, 1.4], [-l * 0.5, -up], [l * 0.5, -up], [l, 1.4], [l * 0.42, -up + 2], [-l * 0.42, -up + 2]]); return; } q.moveTo(-l, 1); if (ep === 'mittel') { q.quadraticCurveTo(-l * 0.6, -up * 1.5, -l * 0.18, -0.4); q.quadraticCurveTo(l * 0.24, -up * 1.6, l * 0.62, -0.6); q.quadraticCurveTo(l * 0.8, -1.8, l, 0.6); q.quadraticCurveTo(l * 0.4, 1.8, 0, 1.8); q.quadraticCurveTo(-l * 0.5, 1.6, -l, 1); } else { q.quadraticCurveTo(0, -up * 2, l, 1); q.quadraticCurveTo(0, -up * 2 + 3.6, -l, 1); } q.closePath(); });
  g.save(); g.translate(0.8, 1.5); g.fillStyle = rgba(K.pal.shade, 0.3); g.fill(p); g.restore(); g.fillStyle = K.N(tone(K.pal.water2, '#ffffff', 0.5)); g.fill(p);
});
// Schaumbogen am Ufer, in sechzehn Richtungen vorgedreht
const froth = (ep, night, dir) => stamp(`schaum${dir}`, ep, night, [-15, -15, 15, 15], (K, g) => { g.rotate((dir / ARC) * TAU); const n = ep === 'neu' ? 3 : 4, p = P((q) => { q.moveTo(-1.5, -11); for (let k = 0; k < n; k++) { const y0 = -11 + (k * 22) / n, y1 = y0 + 22 / n, m = (y0 + y1) / 2, d = 3.4 - Math.abs(m) * 0.16; if (ep === 'neu') { q.lineTo(d, y0 + 2); q.lineTo(d, y1 - 2); q.lineTo(0.4, y1); } else q.quadraticCurveTo(d + 2.6, m, 0.4, y1); } q.quadraticCurveTo(-1.8, 0, -1.5, -11); q.closePath(); }); g.fillStyle = rgba(K.pal.shade, 0.2); g.save(); g.translate(1, 1.4); g.fill(p); g.restore(); g.fillStyle = K.N(tone(K.pal.water2, '#ffffff', 0.72)); g.fill(p); });
const gleam = (color) => stamp('glanz', 'stamm', false, [-16, -4, 16, 4], (K, g) => { const L = cultLight(color), q = g.createRadialGradient(0, 0, 0, 0, 0, 15); q.addColorStop(0, rgba(L.core, 1)); q.addColorStop(0.45, rgba(L.warm, 0.85)); q.addColorStop(1, rgba(L.paper, 0)); g.fillStyle = q; g.beginPath(); g.moveTo(-15, 0); g.quadraticCurveTo(0, -3.4, 15, 0); g.quadraticCurveTo(0, 3.4, -15, 0); g.fill(); }, { lit: true, color });

class Water {
  constructor(T) {
    this.T = T; this.shine = new Map(); const shore = [];
    // Uferpunkte aus der Kante des Sandbogens: alle rund dreißig Einheiten einer, mit Richtung zum Wasser
    for (const { o } of T.sheets[2].polys) {
      let left = 12; const m = o.length / 2;
      for (let k = 0; k < m; k++) {
        const x = o[k * 2], y = o[k * 2 + 1], j = (k + 1) % m, dx = o[j * 2] - x, dy = o[j * 2 + 1] - y, l = Math.hypot(dx, dy); let d = left;
        while (d < l) { const X = x + (dx * d) / l, Y = y + (dy * d) / l; if (X > 40 && Y > 40 && X < WORLD.size - 40 && Y < WORLD.size - 40) { const a = Math.atan2(dx, -dy); shore.push({ x: X, y: Y, c: Math.cos(a), s: Math.sin(a), dir: mod(Math.round((a / TAU) * ARC), ARC), ph: hash2(T.seed + 71, X, Y) * TAU }); } d += 25 + hash2(T.seed + 70, k, 3) * 16; }
        left = d - l;
      }
    }
    const waves = [], g = 50, wet = (x, y) => T.sheetAt(x, y) <= 1;
    for (let v = 0; v < WORLD.size / g; v++) for (let u = 0; u < WORLD.size / g; u++) { const h = hash2(T.seed + 81, u, v); if (h > 0.62) continue; const x = (u + 0.15 + hash2(T.seed + 82, u, v) * 0.7) * g, y = (v + 0.15 + hash2(T.seed + 83, u, v) * 0.7) * g; if (x < 34 || y < 34 || x > WORLD.size - 34 || y > WORLD.size - 34 || !wet(x, y) || !wet(x - 22, y) || !wet(x + 22, y) || !wet(x, y - 10)) continue; waves.push({ x, y, v: Math.floor(h * 97) % 3, ph: hash2(T.seed + 84, u, v) }); }
    this.waves = new Share(waves); this.shore = new Share(shore);
  }
  // Wasserstellen rund um einen Ort, in denen sich sein Licht spiegelt
  mirror(s) {
    let list = this.shine.get(s.id); if (list) return list; list = []; const T = this.T, R = TOWN_RADIUS[s.size];
    for (let r = R + 26; r < R + 214; r += 13) for (let k = 0, n = Math.round(r / 7); k < n; k++) { const a = ((k + hash2(s.id, r, 5) * 0.8) / n) * TAU, x = s.x + Math.cos(a) * r, y = s.y + Math.sin(a) * r; if (T.sheetAt(x, y) <= 1 && T.sheetAt(x - 12, y) <= 1 && T.sheetAt(x + 12, y) <= 1 && T.roadDist(x, y) > 12 && hash2(s.id, r, k) < 0.55) list.push({ x, y, a, r, ph: hash2(s.id, k, r) * TAU }); }
    this.shine.set(s.id, list); return list;
  }
  draw(c, state, info, r) {
    const { view: v, t, epoch: ep, level } = info, n = info.night > 0.5, far = level === 'weit';
    if (!far && !info.lowFx) {
      const crests = [0, 1, 2].map((q) => crest(ep, n, q)), foams = (this.foams ??= [[], []])[n ? 1 : 0], push = land.calm ? 0 : 1; let left = 44, foam = 40;
      // Gebiete liegen über dem Wasser: dort keine Wellen
      const lids = (this.lids ??= []); lids.length = 0; for (const s of state.settlements) if (inBox(v, s.x, s.y, 170)) { const i = r.territory.look(state, s, r.t); if (i.parts.length) lids.push(s.x, s.y, (i.r + 4) ** 2); } const dry = (x, y) => { for (let k = 0; k < lids.length; k += 3) if ((lids[k] - x) ** 2 + (lids[k + 1] - y) ** 2 < lids[k + 2]) return true; return false; };
      const { waves, shore } = this;
      for (const w of waves.frame(info, left)) { if (left <= 0) break; if (!inBox(v, w.x, w.y, -52) || dry(w.x, w.y) || !waves.show(w)) continue; const u = (land.swell * push + w.ph) % 1; left--; c.globalAlpha = w.on * Math.sin(u * Math.PI) * (0.5 + land.wind * 0.35); crests[w.v].put(c, w.x + (u - 0.5) * 26 * land.dir, w.y + (u - 0.5) * 5, 0.75 + u * 0.3); }
      for (const w of shore.frame(info, foam)) { if (foam <= 0) break; if (!inBox(v, w.x, w.y, -56) || dry(w.x, w.y) || !shore.show(w)) continue; const u = Math.sin(land.surf * push + w.ph), d = 7.5 + u * 3.6; foam--; c.globalAlpha = w.on * (0.35 + (1 - u) * 0.24); (foams[w.dir] ??= froth(ep, n, w.dir)).put(c, w.x + w.c * d, w.y + w.s * d); }
      c.globalAlpha = 1;
    }
    // Kultlicht auf dem Wasser: am Tag ein Hauch, nachts ein Teppich aus Schlitzen
    if (info.lowFx && info.night < 0.3) return;
    c.globalCompositeOperation = 'lighter'; let left = 60;
    for (const s of state.settlements) {
      if (left <= 0 || !inBox(v, s.x, s.y, 200)) continue; const spots = this.mirror(s); if (!spots.length) continue; const { parts, r: edge } = r.territory.look(state, s, r.t); if (!parts.length) continue; let m = 18;
      for (const q of spots) { if (left <= 0 || m <= 0) break; const far = q.r - edge - 7; if (far < 0 || far > 74 || !inBox(v, q.x, q.y, -50)) continue; left--; m--; const near = 1 - far / 74; const p = parts.find((o) => mod(q.a - o.a0, TAU) < o.a1 - o.a0) ?? parts[0], a = (0.1 + info.night * 0.75) * (0.3 + 0.7 * near) * (0.4 + 0.6 * p.share) * (0.62 + 0.38 * Math.sin(t * 1.7 + q.ph)); if (a < 0.04) continue; c.globalAlpha = Math.min(1, a); gleam(state.cults[p.cid].color).put(c, q.x + Math.sin(t * 0.8 + q.ph) * 3, q.y, 0.6 + near * 0.6); }
    }
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  }
}

// ---------- Glühwürmchen: über Wiese und Wald, weichen aus, sammeln sich bei Festen ----------
// Die Schwärme der Feste sind selten und zählen für sich, sonst nähme ihnen auf großen Schirmen der Wald alles weg
const swarm = (T) => { const list = [], g = 46, n = WORLD.size / g; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const h = hash2(T.seed + 301, i, j); if (h > 0.5) continue; const x = (i + 0.2 + hash2(T.seed + 302, i, j) * 0.6) * g, y = (j + 0.2 + hash2(T.seed + 303, i, j) * 0.6) * g, k = T.sheetAt(x, y); if (k === 8 || k === 9 || (k === 3 && h < 0.1)) list.push({ x, y, h }); } return new Share(list); };
function fireflies(c, state, info, flies) {
  if (info.night < 0.35 || info.level === 'weit' || info.lowFx || land.rain > 0.4 || land.snow > 0.2) return; const { view: v, t } = info; let left = 34, party = 28; c.globalCompositeOperation = 'lighter';
  for (const o of flies.frame(info, 50)) {   // knapp die Hälfte ist gerade dunkel
    if (left <= 0) break; const { x, y, h } = o; if (!inBox(v, x, y, -50) || !flies.show(o)) continue;
    const a = h * 40, b = Math.sin(t * (0.9 + h) + a); if (b < -0.2) continue; left--; glow(c, x + Math.sin(t * 0.5 + a) * 13 + Math.sin(t * 1.3 + a * 2) * 4, y + Math.cos(t * 0.43 + a) * 9, 5.6, '#ffe88a', o.on * (b + 0.2) * 0.8 * info.night);
  }
  for (const s of state.settlements) if (party > 0 && isFeast(state, s) && inBox(v, s.x, s.y, 100)) for (let k = 0; k < 14; k++) { party--; const a = t * 0.2 * (k % 2 ? 1 : -1) + k * 1.9, r = TOWN_RADIUS[s.size] + 34 + (k % 4) * 8; glow(c, s.x + Math.cos(a) * r, s.y + Math.sin(a) * r * 0.9 - 6, 6.5, '#ffe88a', (0.5 + 0.5 * Math.sin(t * 2 + k * 2)) * info.night); }
  c.globalCompositeOperation = 'source-over';
}

// ---------- Weg zerschnitten: Warnlichter, Arbeiter flicken, sobald es geht ----------
const detour = (ep, night) => stamp('umleitung', ep, night, [-14, -24, 16, 6], (K, g) => { const { M } = K; K.cast(-1, 1, 2, 18, 0.3); if (ep === 'neu') { K.line([[0, 3], [0, -12]], 1.4, M.stone); K.pc(P((p) => poly(p, [[-10, -21], [7, -21], [12, -16.4], [7, -12], [-10, -12]])), '#d9a85a', { lift: 1.4 }); g.fillStyle = K.N(M.dark); g.fillRect(-7, -17.4, 11, 1.9); g.fill(P((p) => poly(p, [[3, -19.6], [8.6, -16.4], [3, -13.4]]))); } else { K.line([[-7, 3], [-7, -13]], 1.6, M.wood); K.line([[7, 3], [7, -13]], 1.6, M.wood); K.pc(rect(-10, -13.6, 20, 4.4), M.sheet, { lift: 1.2 }); g.fillStyle = K.N('#8b5a48'); for (let k = 0; k < 3; k++) g.fill(P((p) => poly(p, [[-8 + k * 6.4, -9.2], [-4.6 + k * 6.4, -13.6], [-2 + k * 6.4, -13.6], [-5.4 + k * 6.4, -9.2]]))); } });
function works(c, state, info, T) {
  if (info.level === 'weit') return; const ep = info.epoch, n = info.night > 0.5;
  for (const q of state.roads ?? []) {
    if (!q.cut || q.cutout) continue; const cut = roadCut(state, q), fresh = roadHealed(state, q) && state.time - q.cut < 14; if (!cut && !fresh) continue;
    const r = T.roads.byId.get(q.id); if (!r || !inBox(info.view, r.cutAt.x, r.cutAt.y, 40)) continue; const { x, y, rot } = r.cutAt, ux = Math.cos(rot), uy = Math.sin(rot), nx = -uy, ny = ux, w = T.roads.w + 12;
    if (cut) for (const d of [-1, 1]) {
      const X = x + ux * d * 21 + nx * w, Y = y + uy * d * 21 + ny * w; if (d > 0) detour(ep, n).put(c, x + ux * 26 - nx * w, y + uy * 26 - ny * w);
      if (ep === 'neu') { const on = Math.sin(info.t * 5 + (d > 0 ? Math.PI : 0)) > 0; c.fillStyle = on ? LIGHT.flame : '#a8742f'; c.strokeStyle = info.pal.shade; c.lineWidth = 1; c.beginPath(); c.arc(X, Y - 4, 2.6, 0, TAU); c.fill(); c.stroke(); if (on) { c.globalCompositeOperation = 'lighter'; glow(c, X, Y - 4, 15, LIGHT.flame, 0.7); c.globalCompositeOperation = 'source-over'; } }
      else { c.strokeStyle = info.pal.shade; c.lineWidth = 2; c.beginPath(); c.moveTo(X, Y + 3); c.lineTo(X, Y - 7); c.stroke(); c.globalCompositeOperation = 'lighter'; glow(c, X, Y - 10, 18, LIGHT.ember, 0.3 + info.night * 0.4); c.globalCompositeOperation = 'source-over'; drawFlame(c, '#ff8a3c', X, Y - 5, 0.75, info.t, d * 3 + r.id); }
    }
    if (fresh || q.cut - state.time < 25) for (const d of [-1, 1]) figureSprite(ep, 'arbeiter', 'hammer', folkFrame('hammer', info.t, d + 2), null, n, 3).put(c, x + ux * d * 6 + nx * d * 8, y + uy * d * 6 + ny * d * 8 - 5, 1, d > 0);
  }
}

// ---------- Blütensaum: Wo fest geglaubt wird, blüht das Land; wo Zweifel herrscht, liegt dürres Laub ----------
const bloomOf = (r, state, s) => { const i = r.territory.look(state, s, r.t), p = i.parts[0]; return p ? { r: i.r, rich: p.faith >= 60 ? Math.round((p.faith - 50) / 10 + p.share * 3 + (p.holy ? 3 : 0)) : 0, poor: p.faith <= 30 ? 3 : 0 } : null; };
const bloomArt = (ep, night, v, dry) => stamp(`saum${v}${dry ? 'd' : ''}`, ep, night, [-9, -13, 9, 6], (K) => {
  const { M } = K; if (dry) { for (const [x, a] of [[-3, 0.4], [2, 2.6], [0.6, 1.2]]) K.leaf(x, 1 + (v % 2), 6, a + v, ['#a58d6c', '#94806a'][v % 2], 0.3); return; }
  if (ep === 'neu') K.pc(P((p) => poly(p, [[-3.4, -1.6], [3.4, -1.6], [2.8, 3.6], [-2.8, 3.6]])), v % 2 ? M.stone : M.roof2, { lift: 1.2 });
  for (const [x, h] of v % 2 ? [[-2.6, 6], [2.4, 8]] : [[0, 9], [-3.6, 5], [3.4, 5.6]]) { K.line([[x * 0.5, 2], [x, -h + 2]], 0.7, M.leaf); const y = 1 - h, c = ['#fff3dc', '#f6d9cf', '#e9dcf0'][(v + (x > 0 ? 1 : 0)) % 3]; K.pc(P((p) => { for (let k = 0; k < 7; k++) { const a = (k / 7) * TAU; p.moveTo(x + Math.cos(a) * 1.7 + 1.2, y + Math.sin(a) * 1.5); p.arc(x + Math.cos(a) * 1.7, y + Math.sin(a) * 1.5, 1.2, 0, TAU); } }), c, { lift: 0.9, edge: 0.25 }); K.pc(oval(x, y, 0.9), M.gold, { lift: 0 }); }
});
function hem(c, state, info, r, T) {
  if (!info.lod) return; const n = info.night > 0.5;
  for (const s of state.settlements) {
    if (!inBox(info.view, s.x, s.y, 230)) continue; const b = bloomOf(r, state, s); if (!b || !(b.rich || b.poor)) continue; const list = []; const m = b.rich * 3 + b.poor * 6;
    for (let k = 0; k < m; k++) { const a = k * 2.39996 + s.id, d = b.r + 9 + hash2(s.id, k, 61) ** 1.6 * 26, x = s.x + Math.cos(a) * d, y = s.y + Math.sin(a) * d; if (T.sheetAt(x, y) < 3 || T.roadDist(x, y) < 13 || T.avoid.some((o) => Math.hypot(o.x - x, o.y - y) < o.r + 6) || T.marks.some((o) => Math.hypot(o.x - x, o.y - y) < o.r) || state.settlements.some((o) => o !== s && Math.hypot(o.x - x, o.y - y) < TOWN_RADIUS[o.size] + 62)) continue; list.push([x, y, k % 4]); }
    for (const [x, y, v] of list.sort((p, q) => p[1] - q[1])) if (inBox(info.view, x, y, 14)) bloomArt(info.epoch, n, v, !b.rich).put(c, x, y, 0.95);
  }
}

// ---------- Kartenrand: die Bögen liegen in einem verschraubten Leuchtkasten ----------
const FRAME = { stamm: ['#6a5243', '#8a705a'], mittel: ['#4b4258', '#6f6480'], neu: ['#7d828d', '#a4a9b3'] }, screw = (ep, night, v) => stamp(`schraube${v}`, ep, night, [-9, -9, 9, 9], (K, g) => { K.pc(oval(0, 0, 5.6), tone(FRAME[ep][1], '#ffffff', 0.35), { lift: 1.4, edge: 0.7 }); K.pc(oval(0, 0, 3.9), tone(FRAME[ep][1], '#ffffff', 0.15), { lift: 0 }); g.rotate(v * 0.8 + 0.4); g.fillStyle = K.N('#2a2436'); g.fillRect(-3.6, -0.75, 7.2, 1.5); });
function frame(c, info) {
  const { view: v, pal, epoch: ep } = info, W = WORLD.size, E = 24; if (v.x0 > E + 6 && v.y0 > E + 6 && v.x1 < W - E - 6 && v.y1 < W - E - 6) return; const n = info.night > 0.5, N = (h, k = 0.5) => (n ? tone(h, pal.night, k) : h);
  const ring = (d, e) => { const p = new Path2D(); p.rect(-e, -e, W + e * 2, W + e * 2); p.rect(d, d, W - d * 2, W - d * 2); return p; };
  // Lagenkanten der Bögen, dann der Kasten; nachts leuchtet die Fuge
  c.fillStyle = rgba(pal.shade, 0.3); c.fill(ring(E + 5, 0), 'evenodd'); c.fillStyle = n ? LIGHT.lamp : tone(pal.core, pal.edge, 0.2); c.fill(ring(E, 0), 'evenodd'); [pal.land0, pal.land2, pal.hill0].forEach((col, k) => { c.fillStyle = N(col); c.fill(ring(E - 1.6 - k * 2.8, 0), 'evenodd'); c.fillStyle = N(pal.core, 0.35); c.fill(ring(E - 3.6 - k * 2.8, 0), 'evenodd'); });
  const [col, hi] = FRAME[ep]; c.fillStyle = N(tone(col, pal.shade, 0.5)); c.fill(ring(16, 70), 'evenodd'); c.fillStyle = N(col); c.fill(ring(14.6, 70), 'evenodd'); c.fillStyle = texture(c, { stamm: 'faser', mittel: 'buetten', neu: 'raster' }[ep], 0.5); c.fill(ring(14.6, 70), 'evenodd'); c.fillStyle = N(hi); c.fill(ring(-1, 0), 'evenodd'); c.strokeStyle = N(hi); c.lineWidth = 1.2; c.strokeRect(14, 14, W - 28, W - 28); c.strokeStyle = N(tone(hi, '#ffffff', 0.3)); c.lineWidth = 2; c.strokeRect(-68, -68, W + 136, W + 136);
  c.fillStyle = '#191423'; c.fill((() => { const p = new Path2D(); p.rect(-9000, -9000, W + 18000, W + 18000); p.rect(-70, -70, W + 140, W + 140); return p; })(), 'evenodd');
  const put = (x, y, k) => { if (inBox(v, x, y, 12)) screw(ep, n, k % 4).put(c, x, y); }; for (let k = 0; k <= 20; k++) { const a = 7 + (k * (W - 14)) / 20; put(a, 7, k); put(a, W - 7, k + 1); if (k && k < 20) { put(7, a, k + 2); put(W - 7, a, k + 3); } }
}

// ---------- Einbau ----------
// renderer.kraftSpin(i) → Drehung der schwebenden Steine am Kraftort i in rad/s (für Prüfungen)
export function installScenery(renderer) {
  let T = null, water = null, flies = null, spin = {}, top = null, look = -1, nets = new Map(), blooms = new Map();
  renderer.kraftSpin = (i) => spin[i]?.v ?? 0;
  const fresh = () => { if (T === renderer.terrain) return; T = renderer.terrain; water = new Water(T); flies = null; spin = {}; top = null; look = -1; nets = new Map(); blooms = new Map(); store.clear(); land.alarms.length = 0; };
  listen(renderer, (e, state) => {
    const now = renderer.t ?? 0, at = placeOf(state, e); if (!at) return; const r = e.type === 'power' ? { zorn: 460, fuelle: 0, schleier: 150 }[e.id] ?? 270 : { death: 320, ruin: 260, destroy: 260, rise: 520, riseAct: 620, riseEnd: 520, schism: 200, scandal: 260, cut: 210, ascend: 260 }[e.type]; if (!r) return;
    land.alarms.push({ x: at.x, y: at.y, r, id: e.id ?? e.type, at: now }); if (land.alarms.length > 8) land.alarms.shift();
  });
  const mark = (m) => { const b = m.kind === 'plakat' ? [-34, -52, 40, 12] : ART[m.kind].box; renderer.invalidate(m.x + b[0], m.y + b[1], b[2] - b[0], b[3] - b[1]); };
  // Zweimal je Sekunde: Was hat sich so geändert, dass das Standbild neu gemalt werden muss?
  function watch(state, info) {
    if (info.t - look < 0.5 && info.t >= look) return; look = info.t;
    let best = null; for (const c of state.cults) if (c.alive && c.followers > (best?.followers ?? 0)) best = c; if (best !== top) { top = best; for (const m of T.marks) if (m.kind === 'plakat') mark(m); }
    for (const m of T.marks) { const gone = T.avoid.some((a) => Math.hypot(a.x - m.x, a.y - m.y) < a.r + m.r * 0.8); if (gone !== !!m.gone) { m.gone = gone; mark(m); } }
    const now = new Map(); for (const c of state.cults) for (const q of netRoads(state, c)) if (!now.has(q.id)) now.set(q.id, c.color);
    for (const r of T.roads.list) if (r.spans.length && now.get(r.id) !== nets.get(r.id)) for (const [i, j] of r.spans) { const xs = r.pts.slice(i, j + 1); const x0 = Math.min(...xs.map((p) => p[0])) - 26, y0 = Math.min(...xs.map((p) => p[1])) - 50; renderer.invalidate(x0, y0, Math.max(...xs.map((p) => p[0])) + 30 - x0, Math.max(...xs.map((p) => p[1])) + 26 - y0); } nets = now;
    if (info.lod) for (const s of state.settlements) { if (!inBox(info.view, s.x, s.y, 200)) continue; const b = bloomOf(renderer, state, s), sig = b ? `${b.rich}${b.poor}${b.rich || b.poor ? b.r | 0 : ''}` : ''; if (blooms.get(s.id) !== sig) { const seen = blooms.has(s.id); blooms.set(s.id, sig); if (seen || sig.slice(0, 2) !== '00') renderer.invalidate(s.x - 225, s.y - 225, 450, 450); } }
  }

  renderer.layers.still.push(function kulisse(c, state, info) {
    fresh(); const { view: v, epoch: ep } = info, n = info.night > 0.5, far = info.lod === 0, w = T.roads.w + 2;
    for (const r of T.roads.near(v.x0 - 60, v.y0 - 60, v.x1 + 60, v.y1 + 60)) for (const s of r.spans) dress(c, r, s, ep, info.pal, n, w, nets.get(r.id) ?? null, state.settlements);
    hem(c, state, info, renderer, T);
    for (const m of T.marks) if (!m.gone && inBox(v, m.x, m.y, 136)) markArt(m, ep, n, top, far).put(c, m.x, m.y);
    frame(c, info);
  });
  renderer.layers.ground.push(function wasser(c, state, info) {
    fresh(); room = 3; land.now = info.t; land.calm = document.body.classList.contains('ruhig'); watch(state, info);
    water.draw(c, state, info, renderer); stones(c, state, info, spin);
    const o = { state, t: land.calm ? 0 : info.t, dt: land.calm ? 0 : info.dt, ep: info.epoch, n: info.night > 0.5, night: info.night };
    for (const m of T.marks) { if (m.gone || !inBox(info.view, m.x, m.y, 60)) continue; LIVE[m.kind]?.(c, m, o); if (RUIN.has(m.kind)) awake(c, m, o); }
    works(c, state, info, T);
  });
  renderer.layers.live.push(function funkeln(c, state, info) { if (!land.calm) fireflies(c, state, info, (flies ??= swarm(T))); });
}
// Für den Musterbogen: Bilder und die Arten einer Epoche samt beweglicher Teile
export const MARK_ART = ART, kindsOf = (ep) => [...KINDS[ep].map((k) => k[0]), 'brocken', ...({ stamm: [], mittel: ['segel'], neu: ['rotor'] }[ep])];
