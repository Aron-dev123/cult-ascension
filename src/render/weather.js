// Wetter aus Papier: Wolkenbögen mit Schatten, Regen aus Schnittstreifen, Schnee aus Stanzkonfetti, Wind mit
// Schnipseln, Dürre und die Jahreszeit der Wälder. Reine Darstellung, folgt aber dem Spiel:
//   Wolfswinter (state.winter)        Schneefall, Schnee auf Boden und Bäumen. Kultgebiete bleiben frei: Glaube wärmt
//   Vorzeichen (state.forecast)       Wolfswinter: erste Flocken und Wind · Dürre: Hitze und Staub · Aufstand, Seuche: Sturmwind
//   Dürre (state.drought)                  Wiesen vergilben und reißen auf; Regenzauber oder Heilquelle machen dem ein Ende
//   Finsternis, lange Nacht           Windstille
//   Erhebung (rise.act ≥ 1)           Schnipsel wirbeln um den Thron
// Dazwischen wechselt das Wetter alle 75 Sekunden nach dem Seed; im Spätherbst fällt statt Regen etwas Schnee
// (nicht in der Stammeszeit, dort gehört Schnee dem Wolfswinter). Ergebnis steht in land (scenery.js).
import { hash2 } from '../core/rng.js';
import { WORLD } from '../core/config.js';
import { tone, rgba, WEAR } from './palette.js';
import { TAU, P, poly, shadow, noShadow, texture } from './paper.js';
import { land, stamp, inBox } from './scenery.js';
import { eclipseOn, longNight, risesOf } from './view.js';

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v), mod = (a, m) => ((a % m) + m) % m;
const SLOT = 75, WINTER = 240, YEAR = 28 * 60;   // eine Jahresrunde dauert etwa eine Partie

export const WEATHER = {
  klar: { wind: 0.2, cloud: 0.35 }, wolkig: { wind: 0.34, cloud: 0.8 }, wind: { wind: 0.78, cloud: 0.55 },
  regen: { wind: 0.4, cloud: 1, rain: 0.8 }, sturm: { wind: 1, cloud: 1, rain: 1, storm: 1 },
  flocken: { wind: 0.28, cloud: 0.8, snow: 0.6 }, winter: { wind: 0.34, cloud: 0.6, snow: 1 }, frost: { wind: 0.85, cloud: 0.7, snow: 0.3 }, duerre: { wind: 0.5, cloud: 0, heat: 1 }, still: { wind: 0.04, cloud: 0.3 },
};
// Wetterlage zu einem Zustand. Ältere Spielstände kennen drought und wet noch nicht.
export function weatherOf(state) {
  if (state.winter > state.time) return 'winter';
  if (eclipseOn(state) || longNight(state)) return 'still';
  if (state.wet > state.time) return 'regen';
  const f = state.forecast?.kind; if (f === 'wolfswinter') return 'frost'; if (f === 'duerre' || state.drought?.until > state.time) return 'duerre'; if (f === 'aufstand' || f === 'plague') return 'wind';
  const i = Math.floor(state.time / SLOT), h = hash2(state.seed + 606, i, 1); if (i < 1) return 'klar';
  if (h >= 0.75 && state.epoch !== 'stamm' && seasonOf(state) === 3) return 'flocken';
  return h < 0.4 ? 'klar' : h < 0.58 ? 'wolkig' : h < 0.75 ? 'wind' : h < 0.94 ? 'regen' : 'sturm';
}
const yearOf = (state) => 0.25 + (state.time / YEAR) * 4;                // 0 Frühling, 1 Sommer, 2 Herbst, 3 Spätherbst
export const seasonOf = (state) => Math.floor(yearOf(state) + 0.4) & 3;
// Schnee am Boden 0..1: wächst mit dem Wolfswinter, taut danach in einer halben Minute
const snowDepth = (state) => (state.winter > state.time ? clamp01((state.time - (state.winter - WINTER)) / 26 + 0.05) : state.winter > 0 ? clamp01(1 - (state.time - state.winter) / 30) : 0);
const dryDepth = (state, d = state.drought) => (d?.until > state.time ? clamp01((state.time - d.from) / 14 + 0.2) * clamp01((d.until - state.time) / 30) : 0);
const step = (v, n) => Math.round(v * n) / n;

// ---------- Wolken ----------
const CLOUD = [[[-58, 10, 26], [-28, -8, 34], [10, -14, 38], [46, 0, 30], [20, 14, 34], [-22, 16, 30]], [[-44, 4, 30], [-8, -10, 36], [34, 0, 32], [6, 14, 30]], [[-70, 6, 20], [-44, -4, 28], [-10, -12, 32], [24, -4, 34], [58, 8, 22], [2, 14, 28], [-36, 14, 24]]];
const cloudPath = (ep, v, k, dx = 0, dy = 0) => P((p) => { for (const [x, y, r] of CLOUD[v]) { const X = x * k + dx, Y = y * k * 0.8 + dy, R = r * k; if (ep === 'neu') { poly(p, Array.from({ length: 8 }, (_, q) => { const a = ((q + 0.5) / 8) * TAU; return [X + Math.cos(a) * R * 1.06, Y + Math.sin(a) * R * 0.74]; })); } else if (ep === 'stamm') { poly(p, Array.from({ length: 22 }, (_, q) => { const a = (q / 22) * TAU, d = 0.95 + hash2(v * 31 + x, q, 7) * 0.11; return [X + Math.cos(a) * R * d, Y + Math.sin(a) * R * 0.72 * d]; })); } else { p.moveTo(X + R, Y); p.ellipse(X, Y, R, R * 0.72, 0, 0, TAU); } } });
const cloudArt = (ep, night, v, dark) => stamp(`wolke${v}${dark ? 'r' : ''}`, ep, night, [-104, -74, 104, 50], (K, g, S) => {
  const base = dark ? '#a9b0bd' : '#f3f4f3', N = (h) => K.N(h, 0.62);
  g.strokeStyle = N('#d8d3cc'); g.lineWidth = 0.8; for (const x of [-26, 24]) { g.beginPath(); g.moveTo(x, -20); g.lineTo(x + 2, -74); g.stroke(); }   // hängt wie eine Kulisse an zwei Fäden
  [[1, tone(base, K.pal.shade, 0.26), 2, 3], [0.94, tone(base, K.pal.shade, 0.1), 0, 0], [0.72, base, -4, -5]].forEach(([k, c, dx, dy], i) => { const p = cloudPath(ep, v, k, dx, dy); shadow(g, S, 2, 3.4, 5, K.pal.shade, i ? 0.24 : 0); g.fillStyle = N(tone(c, '#ffffff', 0.6)); g.fill(p); noShadow(g); g.save(); g.clip(p); g.translate(0.9, 1.2); g.fillStyle = N(c); g.fill(p); g.fillStyle = texture(g, { stamm: 'faser', mittel: 'buetten', neu: 'raster' }[ep], 0.5); g.globalAlpha = 0.5; g.fill(p); g.restore(); });
}, { scale: 1.3 });
const cloudShade = (ep, v) => stamp(`wolkenschatten${v}`, ep, false, [-104, -60, 104, 60], (K, g) => { g.fillStyle = K.pal.shade; g.fill(cloudPath(ep, v, 1.02)); }, { scale: 0.6 });

class Clouds {
  constructor(seed) { this.list = Array.from({ length: 16 }, (_, k) => ({ x: hash2(seed + 41, k, 1) * (WORLD.size + 500), y: 80 + ((k * 0.618) % 1) * (WORLD.size - 160), v: k % 3, k: 0.8 + hash2(seed + 41, k, 3) * 0.6, s: 0.75 + hash2(seed + 41, k, 4) * 0.5, a: 0, on: 1 })); this.drift = 0; }
  move(state, info, cover) {
    this.drift += info.dt * land.dir * (3 + land.wind * 26); const L = state.cults.filter((c) => c.alive), soft = (d) => { const u = clamp01((d - 158) / 48); return u * u * (3 - 2 * u); }; let n = 4;   // höchstens vier zugleich; wird ein Platz frei, blendet die nächste ein
    this.list.forEach((c, i) => {
      c.px = mod(c.x + this.drift * c.s, WORLD.size + 500) - 250; const want = clamp01(cover * 16 - i) * clamp01((Math.min(c.px, WORLD.size - c.px) - 90) / 110); c.a += (want - c.a) * Math.min(1, info.dt * 0.8); c.see = inBox(info.view, c.px, c.y, 100); const near = c.see || inBox(info.view, c.px + 50, c.y + 92, 100); c.on = near ? c.on + ((c.a > 0.05 && n-- > 0 ? 1 : 0) - c.on) * Math.min(1, info.dt * 1.5) : 1; c.dim = 1; if (!c.see) return;
      // über Orten und Anführern wird das Papier dünn, damit nichts verdeckt ist
      const q = info.zoom < 0.45 ? 0.75 : 1; for (const s of state.settlements) c.dim = Math.min(c.dim, soft(Math.hypot(s.x - c.px, (s.y - c.y + 18) * 1.25) * q)); for (const o of L) c.dim = Math.min(c.dim, soft(Math.hypot(o.leader.x - c.px, (o.leader.y - c.y) * 1.25) * q));
    });
  }
  shade(c, info) { for (const o of this.list) { if (o.a * o.on < 0.05 || !inBox(info.view, o.px + 50, o.y + 92, 100)) continue; c.globalAlpha = 0.17 * o.a * o.on * (1 - info.night * 0.8) * (1 - info.dusk * 0.4); cloudShade(info.epoch, o.v).put(c, o.px + 50, o.y + 92, o.k); } c.globalAlpha = 1; }
  draw(c, info) { if (info.level === 'nah') return; for (const o of this.list) { if (o.a < 0.05 || !o.see) continue; const a = clamp01(o.a * 1.4) * o.on * o.dim * (info.level === 'weit' ? 0.7 : 0.88) * (1 - info.night * 0.35); if (a < 0.03) continue; c.globalAlpha = a; cloudArt(info.epoch, info.night > 0.5, o.v, land.rain > 0.35).put(c, o.px, o.y, o.k * (1.22 - 0.22 * o.dim)); } c.globalAlpha = 1; }
}

// ---------- Niederschlag und Wind: beim Schwenken an die Welt gebunden, im Sichtfeld umlaufend ----------
// Wege von Regen, Schnee und Schnipseln (r, s, w) und der Weg der Kamera (c) werden je Bild aufsummiert, in Bruchteilen des
// Sichtfelds: „Geschwindigkeit × Uhrzeit“ oder der Ort der Kamera ließen alles springen, sobald sich Wind oder Zoom ändern
const way = { rx: 0, ry: 0, sx: 0, sy: 0, wx: 0, wy: 0, cx: 0, cy: 0, at: null }, frac = (a) => a - Math.floor(a);
function pan(v) { const x = (v.x0 + v.x1) / 2, y = (v.y0 + v.y1) / 2; if (way.at) { way.cx += (x - way.at[0]) / (v.x1 - v.x0); way.cy += (y - way.at[1]) / (v.y1 - v.y0); } way.at = [x, y]; }
// Große Schirme brauchen mehr Tropfen und Flocken als das Handy, höchstens 160
const amount = (n, { view: v, zoom: z, lowFx }) => (lowFx ? 30 : Math.min(160, Math.round(n * Math.max(1, Math.sqrt((v.x1 - v.x0 - 140) * (v.y1 - v.y0 - 140) / 330000) * z))));
function rain(c, info) {
  const { view: v, t, zoom: z } = info, W = v.x1 - v.x0, H = v.y1 - v.y0, n = Math.round(amount(86, info) * land.rain), k = 1 / Math.max(0.5, z) ** 0.75, len = 17 * k, w = 1.3 * k, sl = land.dir * (0.12 + land.wind * 0.42), strip = new Path2D(), dark = new Path2D();
  way.rx += (info.dt * k * sl) / W; way.ry += (info.dt * k) / H;
  for (let i = 0; i < n; i++) {
    const vy = 330 + hash2(7, i, 1) * 130, x = v.x0 + frac(hash2(7, i, 2) + vy * way.rx - way.cx) * W, y = v.y0 + frac(hash2(7, i, 3) + vy * way.ry - way.cy) * H, l = len * (0.7 + hash2(7, i, 4) * 0.6), dx = l * sl;
    for (const [p, d] of [[dark, 1.1 * k], [strip, 0]]) { p.moveTo(x - w + d, y + d); p.lineTo(x + w + d, y + d); p.lineTo(x + w - dx + d, y - l + d); p.lineTo(x - w - dx + d, y - l + d); p.closePath(); }
  }
  c.globalAlpha = 0.42; c.fillStyle = info.pal.shade; c.fill(dark); c.globalAlpha = 0.95 - info.night * 0.4; c.fillStyle = tone(info.pal.water2, '#ffffff', 0.62); c.fill(strip);
  // Aufschlag: kleine Ringe am Boden
  if (info.level !== 'weit') { const ring = new Path2D(), m = Math.round(n * 0.3); for (let i = 0; i < m; i++) { const q = t * 1.7 + hash2(7, i, 5), s = Math.floor(q), u = q - s, x = v.x0 + frac(hash2(8, i, s) - way.cx) * W, y = v.y0 + frac(hash2(9, i, s) - way.cy) * H, r = (1 + u * 4.5) * k; ring.moveTo(x + r, y); ring.ellipse(x, y, r, r * 0.55, 0, 0, TAU); } c.globalAlpha = 0.4; c.strokeStyle = '#ffffff'; c.lineWidth = 0.9 * k; c.stroke(ring); }
  c.globalAlpha = 1;
}
function snow(c, info) {
  const { view: v, t, zoom: z } = info, W = v.x1 - v.x0, H = v.y1 - v.y0, n = amount(74, info), k = 1 / Math.max(0.5, z) ** 0.7, dots = new Path2D(), dark = new Path2D();
  way.sx += (info.dt * land.dir * land.wind * 60 * k) / W; way.sy += (info.dt * k) / H;
  // Setzt der Schnee ein oder hört er auf, wachsen und schrumpfen die Flocken, statt mitten in der Luft aufzutauchen
  for (let i = 0; i < n; i++) { const g = clamp01((land.snow * 1.25 - i / n) * 4); if (!g) break; const x = v.x0 + frac(hash2(17, i, 2) + way.sx + Math.sin(t * 0.8 + i) * 14 / W - way.cx) * W, y = v.y0 + frac(hash2(17, i, 3) + (26 + hash2(17, i, 1) * 26) * way.sy - way.cy) * H, r = (1.5 + hash2(17, i, 4) * 2) * k * g, f = r * (0.45 + 0.55 * Math.abs(Math.sin(t * 1.6 + i * 2))); dark.moveTo(x + f + k * 1.4, y + k * 2.2); dark.ellipse(x + k * 1.4, y + k * 2.2, f, r, 0, 0, TAU); dots.moveTo(x + f, y); dots.ellipse(x, y, f, r, 0, 0, TAU); }
  c.globalAlpha = 0.36; c.fillStyle = info.pal.shade; c.fill(dark); c.globalAlpha = 0.95 - info.night * 0.25; c.fillStyle = '#ffffff'; c.fill(dots); c.globalAlpha = 1;
}
const LEAVES = { 0: ['#f4ded4', '#fff6e2', '#c6d19c'], 1: ['#9cb08c', '#b9c49a', '#e9e2cf'], 2: ['#b3925f', '#a9805f', '#bba56c'], 3: ['#a58d6c', '#c9bba6', '#94806a'] };
// Taumelnder Schnipsel als Viereck oder Blatt in einem von drei Farbpfaden
function scrap(paths, dark, i, x, y, a, f, s, leaf) {
  const co = Math.cos(a), si = Math.sin(a), at = (u, w) => [x + co * u - si * w * f, y + si * u + co * w * f], p = paths[i % 3];
  if (leaf) { const [ax, ay] = at(-s, 0), [bx, by] = at(s, 0), [ux, uy] = at(0, -s * 0.9), [wx, wy] = at(0, s * 0.9); p.moveTo(ax, ay); p.quadraticCurveTo(ux, uy, bx, by); p.quadraticCurveTo(wx, wy, ax, ay); dark.moveTo(ax + 2, ay + 4); dark.quadraticCurveTo(ux + 2, uy + 4, bx + 2, by + 4); dark.quadraticCurveTo(wx + 2, wy + 4, ax + 2, ay + 4); }
  else { const h = s * (i % 4 === 0 ? 1.15 : 0.55), q = [at(-s, -h), at(s, -h), at(s, h), at(-s, h)]; q.forEach(([u, w], k) => (k ? p.lineTo(u, w) : p.moveTo(u, w))); p.closePath(); q.forEach(([u, w], k) => (k ? dark.lineTo(u + 2, w + 4) : dark.moveTo(u + 2, w + 4))); dark.closePath(); }
}
function wind(c, state, info) {
  const { view: v, t, zoom: z, epoch: ep } = info, n = clamp01((land.wind - 0.42) * 2.4) * (info.lowFx ? 8 : 20), rises = risesOf(state).filter((r) => r.act >= 1 && inBox(v, r.x, r.y, 60)); if (!n && !rises.length) return;
  const W = v.x1 - v.x0, H = v.y1 - v.y0, k = 1 / Math.max(0.5, z) ** 0.7, paths = [new Path2D(), new Path2D(), new Path2D()], dark = new Path2D(), leafy = ep !== 'neu', cols = land.heat > 0.4 ? ['#cda95e', '#b08a50', '#e0c99a'] : leafy ? LEAVES[seasonOf(state)] : WEAR.scrap;
  way.wx += (info.dt * land.dir * land.wind * k) / W; way.wy += (info.dt * 14) / H;
  for (let i = 0; i < n; i++) { const x = v.x0 + frac(hash2(27, i, 2) + (90 + hash2(27, i, 1) * 70) * way.wx - way.cx) * W, y = v.y0 + frac(hash2(27, i, 3) + way.wy + Math.sin(t * 1.3 + i * 2) * 22 / H - way.cy) * H; scrap(paths, dark, i, x, y, t * (1.2 + hash2(27, i, 4)) + i, 0.25 + 0.75 * Math.abs(Math.cos(t * 2.3 + i)), (3.8 + hash2(27, i, 5) * 3) * k * clamp01((n - i) / 3), leafy && i % 4 !== 1); }
  // Erhebung: die Schnipsel kreisen um den Thron
  for (const r of rises) for (let i = 0; i < 18; i++) { const u = (t * 0.09 * (1 + r.act * 0.4) + i / 18) % 1, a = t * (0.6 + r.act * 0.25) + i * 2.39996, d = 62 + (1 - u) * 96; scrap(paths, dark, i, r.x + Math.cos(a) * d, r.y - u * 74 + Math.sin(a) * d * 0.6, a * 2, 0.3 + 0.7 * Math.abs(Math.cos(t * 2 + i)), (3 + (i % 3)) * Math.sin(u * Math.PI) ** 0.5 * k, false); }
  c.globalAlpha = 0.28; c.fillStyle = info.pal.shade; c.fill(dark); c.globalAlpha = 1 - info.night * 0.35; paths.forEach((p, i) => { c.fillStyle = cols[i]; c.fill(p); }); c.globalAlpha = 1;
  // Papierfäden zeigen die Windrichtung
  if (land.wind > 0.6 && info.level !== 'weit' && !info.lowFx) { c.strokeStyle = '#ffffff'; c.lineCap = 'round'; for (let i = 0; i < 4; i++) { const q = t * 0.4 + i * 0.29, s = Math.floor(q), u = q - s, x = v.x0 + frac(hash2(28, i, s) - way.cx) * W + u * 90 * land.dir, y = v.y0 + frac(hash2(29, i, s) - way.cy) * H, l = 38 * k * land.dir; c.globalAlpha = Math.sin(u * Math.PI) * 0.5; c.lineWidth = 1.3 * k; c.beginPath(); c.moveTo(x - l, y); c.bezierCurveTo(x - l * 0.4, y - 7 * k, x, y + 6 * k, x + l * 0.6, y); c.quadraticCurveTo(x + l * 0.86, y - 5 * k, x + l * 0.66, y - 7 * k); c.stroke(); } c.globalAlpha = 1; }
}
// Staubteufel bei Hitze: gestapelte Papierringe, je Gegend einer
function dust(c, info, T) {
  if (land.heat < 0.3 || info.level === 'weit') return; const { view: v, t } = info, g = 520;
  for (let j = Math.floor(v.y0 / g); j <= v.y1 / g; j++) for (let i = Math.floor(v.x0 / g); i <= v.x1 / g; i++) {
    if (hash2(T.seed + 91, i, j) > 0.7) continue; const h = hash2(T.seed + 92, i, j), x = (i + 0.2 + h * 0.6) * g + Math.sin(t * 0.23 + h * 9) * 80, y = (j + 0.2 + hash2(T.seed + 93, i, j) * 0.6) * g + Math.cos(t * 0.19 + h * 7) * 50; if (!inBox(v, x, y, 20) || T.sheetAt(x, y) < 3) continue;
    c.globalAlpha = land.heat * 0.8; for (let q = 0; q < 6; q++) { const r = 4 + q * 2.6, X = x + Math.sin(t * 3 + q * 0.8) * (1 + q * 0.8), Y = y - q * 6.4; c.lineWidth = 3.4; c.strokeStyle = rgba(info.pal.shade, 0.25); c.beginPath(); c.ellipse(X + 1.4, Y + 1.8, r, r * 0.34, 0, t * 5 + q, t * 5 + q + 4.6); c.stroke(); c.lineWidth = 2.4; c.strokeStyle = q % 2 ? '#e6d3a4' : '#cdae74'; c.beginPath(); c.ellipse(X, Y, r, r * 0.34, 0, t * 5 + q, t * 5 + q + 4.6); c.stroke(); } c.globalAlpha = 1;
  }
}

// ---------- Einbau ----------
export function installWeather(renderer) {
  let T = null, clouds = null, cover = 0.3, was = -9;
  const fresh = (state) => { if (T === renderer.terrain) return true; T = renderer.terrain; clouds = new Clouds(T.seed); was = -9; land.wind = 0.2; land.rain = land.snow = land.heat = land.storm = 0; return false; };
  renderer.layers.ground.push(function himmel(c, state, info) {
    fresh(state); const kind = weatherOf(state), w = WEATHER[kind], jump = was < 0 || Math.abs(state.time - was) > 6, ease = (key, v) => { land[key] = jump ? v : land[key] + Math.max(-info.dt * v2, Math.min(info.dt * v2, v - land[key])); }, v2 = 0.3; was = state.time; land.kind = kind;
    const gust = land.calm ? 0 : Math.sin(info.t * 0.7) * Math.sin(info.t * 0.23) * 0.1; ease('wind', Math.max(0, w.wind)); ease('rain', w.rain ?? 0); ease('snow', w.snow ?? 0); ease('heat', w.heat ?? 0); ease('storm', w.storm ?? 0); land.wind = Math.max(0.02, land.wind + gust * info.dt); cover = jump ? w.cloud : cover + (w.cloud - cover) * Math.min(1, info.dt * 0.25);
    land.swell += info.dt * (0.05 + land.wind * 0.05); land.surf += info.dt * (0.7 + land.wind * 0.5);   // Wellen und Schaum ebenso aufsummiert
    const dir = hash2(state.seed + 607, Math.floor(state.time / (SLOT * 4)), 2) < 0.72 ? 1 : -1; land.dir = jump ? dir : land.dir + Math.max(-info.dt / 2, Math.min(info.dt / 2, dir - land.dir));   // dreht der Wind, dann in vier Sekunden
    const deep = Math.max(step(snowDepth(state), 4), kind === 'flocken' && !info.lowFx ? 0.25 : 0); land.year = yearOf(state); T.setSky({ year: step(land.year, 10), frost: deep, snow: deep, dry: step(dryDepth(state), 4), wet: w.rain && !info.lowFx ? 1 : 0 }); T.turn(info.view);
    if (info.lowFx) return; clouds.move(state, land.calm ? { ...info, dt: 0 } : info, cover); clouds.shade(c, info);
  });
  renderer.layers.sky.push(function wetter(c, state, info) {
    if (!T || land.calm) return; pan(info.view); if (land.heat > 0.3) dust(c, info, T); if (land.snow > 0.05) snow(c, info); if (land.rain > 0.05) rain(c, info); wind(c, state, info); if (!info.lowFx) clouds.draw(c, info);
  });
}
