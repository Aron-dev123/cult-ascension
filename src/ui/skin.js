// Papierhaut der Oberfläche: Passepartout oben und unten, Laschen, gestanzte Symbole,
// Papierkanten. Alles wird je Epoche und Breite einmal gezeichnet und als CSS-Bild gesetzt.
import { PALETTES, cultLight, rgba, tone } from '../render/palette.js';
import { TAU, makeCanvas, texture, shadow, noShadow, P, poly } from '../render/paper.js';
import { hole, patternOf, eachHole } from '../render/patterns.js';
import { buildingIcon } from '../render/structures.js';
import { HOUSE } from '../render/sprites.js';
import { treeSprites } from '../render/decor.js';
import { hash2 } from '../core/rng.js';

// Rahmenpapier je Epoche: vorn dunkel, nach innen heller
export const MAT = {
  stamm: { front: '#2b2036', mid: '#47324a', back: '#7a5058', tex: 'faser' },
  mittel: { front: '#1f2a4a', mid: '#33446b', back: '#7d6a45', tex: 'buetten' },
  neu: { front: '#22262f', mid: '#3a3f4b', back: '#a8794a', tex: 'wellpappe' },
};
const D = 2;

// Obere/untere Kante eines Bogens als Punktliste, je Epoche anders geschnitten
function edge(w, y, epoch, seed) {
  const pts = [];
  if (epoch === 'stamm') for (let x = -4; x <= w + 4; x += 5) pts.push([x, y + (hash2(seed, x, 1) - 0.5) * 3 + Math.sin(x * 0.03 + seed) * 2.4]);
  else if (epoch === 'mittel') for (let x = -4; x <= w + 4; x += 2) pts.push([x, y - Math.abs(Math.sin((x / 13) * Math.PI)) * 4]);
  else for (let x = -4; x <= w + 4; x += 1) pts.push([x, y - (Math.hypot(((x + 7) % 14) - 7, 0) < 2.6 ? Math.sqrt(6.8 - (((x + 7) % 14) - 7) ** 2) : 0)]);
  return pts;
}
const bg = (cv) => `url(${cv.toDataURL()})`;
function surface(w, h) { const c = makeCanvas(w * D, h * D), g = c.getContext('2d'); g.scale(D, D); return [c, g]; }

function matSheet(g, epoch, w, h, y, col, seed, up, lit) {
  const pts = edge(w, y, epoch, seed), M = MAT[epoch], path = P((p) => { pts.forEach((q, k) => (k ? p.lineTo(...q) : p.moveTo(...q))); p.lineTo(w + 6, up ? h + 6 : -6); p.lineTo(-6, up ? h + 6 : -6); p.closePath(); });
  shadow(g, D, 0, up ? -2.5 : 3.5, 6, '#120a22', 0.65); g.fillStyle = col; g.fill(path); noShadow(g);
  g.fillStyle = tone(col, lit, 0.62); g.fill(path); g.save(); g.clip(path); g.translate(0, up ? 1.5 : -1.5); g.fillStyle = col; g.fill(path); g.globalAlpha = 0.2; g.fillStyle = texture(g, M.tex, 0.5); g.fillRect(0, -4, w, h + 8); g.restore();
}

// ---------- Gestanzte Symbole ----------
const person = (p, x, y, s) => { p.moveTo(x + s * 0.34, y - s * 0.5); p.arc(x, y - s * 0.5, s * 0.34, 0, TAU); p.moveTo(x - s * 0.62, y + s * 0.95); p.quadraticCurveTo(x - s * 0.5, y - s * 0.06, x, y - s * 0.08); p.quadraticCurveTo(x + s * 0.5, y - s * 0.06, x + s * 0.62, y + s * 0.95); p.closePath(); };
const ICONS = {  // Fläche 32 × 32, Mitte (16, 16)
  ich(p) { person(p, 16, 18, 9); for (let k = -3; k <= 3; k++) { const a = -Math.PI / 2 + k * 0.5; hole(p, 'keil', 16 + Math.cos(a) * 12.4, 15 + Math.sin(a) * 12.4, 1.7, a); } },
  predigen(p) { p.moveTo(4, 12.5); p.lineTo(9, 12.5); p.lineTo(18, 6.5); p.lineTo(18, 25.5); p.lineTo(9, 19.5); p.lineTo(4, 19.5); p.closePath(); p.rect(7, 21.4, 3.8, 5.4); for (const k of [-1, 0, 1]) hole(p, 'keil', 16 + Math.cos(k * 0.5) * 10.4, 16 + Math.sin(k * 0.62) * 12, 2.1, k * 0.5); },
  bauen(p) { poly(p, [[16, 3], [29, 14], [3, 14]]); poly(p, [[6, 16], [12.4, 16], [12.4, 28], [6, 28]]); poly(p, [[19.6, 16], [26, 16], [26, 28], [19.6, 28]]); poly(p, [[14, 16], [18, 16], [18, 20], [14, 20]]); },
  wunder(p) { const n = 8; for (let k = 0; k < n; k++) { const a = (k / n) * TAU - Math.PI / 2, l = k % 2 ? 9 : 13.4, c = Math.cos(a), s = Math.sin(a); poly(p, [[16 + c * 4.6, 16 + s * 4.6], [16 + Math.cos(a + 0.3) * l * 0.62, 16 + Math.sin(a + 0.3) * l * 0.62], [16 + c * l, 16 + s * l], [16 + Math.cos(a - 0.3) * l * 0.62, 16 + Math.sin(a - 0.3) * l * 0.62]]); } p.moveTo(18.8, 16); p.arc(16, 16, 2.8, 0, TAU); },
  kulte(p) { person(p, 16, 13.4, 8.4); person(p, 6.6, 19.4, 6); person(p, 25.4, 19.4, 6); },
  anhaenger(p) { person(p, 11, 17, 9.4); person(p, 22.4, 19, 7.4); },
  opfer(p) { p.moveTo(4, 18); p.lineTo(28, 18); p.quadraticCurveTo(26, 28.5, 16, 28.5); p.quadraticCurveTo(6, 28.5, 4, 18); p.closePath(); p.moveTo(16, 2.6); p.quadraticCurveTo(24, 10, 16, 16); p.quadraticCurveTo(8, 10, 16, 2.6); p.closePath(); },
  einfluss(p) { p.moveTo(20, 16); p.arc(16, 16, 4, 0, TAU); for (let k = 0; k < 8; k++) { const a = (k / 8) * TAU; hole(p, 'punkt', 16 + Math.cos(a) * 8.4, 16 + Math.sin(a) * 8.4, 1.8, 0); hole(p, 'punkt', 16 + Math.cos(a + 0.39) * 13, 16 + Math.sin(a + 0.39) * 13, 1.3, 0); } },
  pause(p) { p.rect(9, 6, 5.4, 20); p.rect(17.6, 6, 5.4, 20); },
  tempo1(p) { poly(p, [[10, 6], [25, 16], [10, 26]]); },
  tempo2(p) { poly(p, [[4, 7], [15.4, 16], [4, 25]]); poly(p, [[17, 7], [28.4, 16], [17, 25]]); },
  tempo3(p) { for (const x of [2, 12, 22]) poly(p, [[x, 9], [x + 8.6, 16], [x, 23]]); },
  menue(p) { for (const y of [8, 14.4, 20.8]) { p.rect(5, y, 4, 3.8); p.rect(11.4, y, 15.6, 3.8); } },
  zu(p) { poly(p, [[8, 5.6], [16, 13.6], [24, 5.6], [26.4, 8], [18.4, 16], [26.4, 24], [24, 26.4], [16, 18.4], [8, 26.4], [5.6, 24], [13.6, 16], [5.6, 8]]); },
};
export function punch(name, L, size = 32, dark = '#0d0718') {
  const S = 3, c = makeCanvas(size * S, size * S), g = c.getContext('2d'), k = (size * S) / 32; g.setTransform(k, 0, 0, k, 0, 0);
  const p = P(ICONS[name]);
  shadow(g, k, 0, 0, 5, L.paper, 0.95); g.fillStyle = L.warm; g.fill(p); noShadow(g);
  g.save(); g.translate(-0.7, -0.9); g.fillStyle = dark; g.fill(p); g.restore();
  const q = g.createRadialGradient(16, 17, 1, 16, 16, 16); q.addColorStop(0, '#fffef6'); q.addColorStop(0.45, L.core); q.addColorStop(1, L.warm);
  g.fillStyle = q; g.fill(p);
  return c;
}

// Kultscheibe oben links: Lochkranz füllt sich bis zur nächsten Stufe, Funken in der Mitte
export function drawEmblem(cv, cult, k, lives) {
  const L = cultLight(cult.color), n = 24; cv.width = cv.height = 54 * 3;
  const g = cv.getContext('2d'); g.setTransform(3, 0, 0, 3, 81, 81);
  const plate = P((p) => { for (let i = 0; i <= 96; i++) { const a = (i / 96) * TAU, r = 25 - Math.abs(Math.sin(a * 12)) * 1.6; i ? p.lineTo(Math.cos(a) * r, Math.sin(a) * r) : p.moveTo(r, 0); } p.closePath(); });
  shadow(g, 3, 1, 2, 3, '#120a22', 0.7); g.fillStyle = L.dark; g.fill(plate); noShadow(g); g.fillStyle = L.warm; g.fill(plate); g.save(); g.clip(plate); g.translate(0.5, 0.8); g.fillStyle = tone(L.deep, L.dark, 0.62); g.fill(plate); g.restore();
  for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (i / n) * TAU, on = i < Math.round(k * n), p = new Path2D(); hole(p, 'keil', Math.cos(a) * 19.4, Math.sin(a) * 19.4, 1.5, a); if (on) { shadow(g, 3, 0, 0, 2.4, L.core, 1); g.fillStyle = '#fffdf0'; } else g.fillStyle = rgba('#170b20', 0.6); g.fill(p); noShadow(g); }
  g.fillStyle = L.cut; g.beginPath(); g.arc(0, 0, 14, 0, TAU); g.fill(); const q = g.createRadialGradient(0, 0, 1, 0, 0, 14); q.addColorStop(0, L.core); q.addColorStop(1, L.paper); g.fillStyle = q; g.beginPath(); g.arc(0.4, 0.6, 13.2, 0, TAU); g.fill();
  // Seelenfunken als Flammen
  for (let i = 0; i < Math.max(1, lives); i++) { const x = (i - (Math.max(1, lives) - 1) / 2) * 8.6; g.fillStyle = lives ? L.cut : rgba(L.cut, 0.25); g.beginPath(); g.moveTo(x, -8); g.quadraticCurveTo(x + 6.4, 0, x + 3.4, 4.8); g.quadraticCurveTo(x, 8.4, x - 3.4, 4.8); g.quadraticCurveTo(x - 6.4, 0, x, -8); g.fill(); if (lives) { g.fillStyle = L.core; g.beginPath(); g.moveTo(x, -1.4); g.quadraticCurveTo(x + 2.8, 2.4, x, 5); g.quadraticCurveTo(x - 2.8, 2.4, x, -1.4); g.fill(); } }
}

// Laschen und Hängeschilder
function tab(w, h, epoch, seed, L, on, up) {
  const [c, g] = surface(w, h), M = MAT[epoch], i = 3;
  const shape = (d) => P((p) => {
    const x0 = i + d, x1 = w - i - d, y0 = up ? i + d : -4, y1 = up ? h + 4 : h - i - d - 2;
    if (epoch === 'stamm') { const t = [], b = []; for (let k = 0; k <= 10; k++) { t.push([x0 + ((x1 - x0) * k) / 10, y0 + (up ? hash2(seed, k, 1) * 3 + Math.abs(k - 5) * 0.5 : 0)]); b.unshift([x0 + ((x1 - x0) * k) / 10, y1 - (up ? 0 : hash2(seed, k, 2) * 2.6)]); } poly(p, [...t, ...b]); }
    else if (epoch === 'mittel') { if (up) { p.moveTo(x0, y1); p.lineTo(x0, y0 + 10); p.quadraticCurveTo(x0 + 8, y0 + 8, x0 + 10, y0); p.lineTo(x1 - 10, y0); p.quadraticCurveTo(x1 - 8, y0 + 8, x1, y0 + 10); p.lineTo(x1, y1); } else { p.moveTo(x0, y0); p.lineTo(x1, y0); p.lineTo(x1, y1 - 4); p.lineTo(x1 - 5, y1); p.lineTo(x0 + 5, y1); p.lineTo(x0, y1 - 4); } p.closePath(); }
    else { p.moveTo(x0, y0); if (up) { p.lineTo(w / 2 - 7, y0); p.arc(w / 2, y0, 7 - d, Math.PI, 0, true); } p.lineTo(x1, y0); p.lineTo(x1, y1); p.lineTo(x0, y1); p.closePath(); }
  });
  const sheet = (d, col, lit) => { const s = shape(d); shadow(g, D, 0, 1.6, 3, '#120a22', 0.6); g.fillStyle = col; g.fill(s); noShadow(g); g.fillStyle = tone(col, lit, 0.55); g.fill(s); g.save(); g.clip(s); g.translate(0.6, up ? 1.3 : -0.9); g.fillStyle = col; g.fill(s); g.globalAlpha = on ? 0.45 : 0.16; g.fillStyle = texture(g, M.tex, 0.4); g.fillRect(0, 0, w, h); g.restore(); };
  sheet(0, on ? L.deep : M.back, L.core); sheet(2.4, on ? L.paper : tone(M.mid, M.front, 0.35), on ? L.core : L.warm);
  if (up) { // Lochreihe unter der Oberkante
    const p = new Path2D(); for (let x = 13; x <= w - 13; x += 6.2) hole(p, 'punkt', x, 11.4 + (epoch === 'stamm' ? Math.abs(x - w / 2) * 0.03 : 0), 0.95, 0); g.fillStyle = on ? '#ffffff' : L.warm; g.fill(p);
  }
  return c;
}

// Papierkante als clip-path: gerissen, mit Schere, als Fahrschein
function clip(epoch, seed) {
  const top = [], right = [], bottom = [], left = [], px = (v) => `${v.toFixed(1)}px`, far = (v) => `calc(100% - ${v.toFixed(1)}px)`, n = 26, m = 14;
  if (epoch === 'stamm') {
    for (let k = 0; k <= n; k++) { top.push(`${((k / n) * 100).toFixed(1)}% ${px(hash2(seed, k, 1) * 3.6)}`); bottom.unshift(`${((k / n) * 100).toFixed(1)}% ${far(hash2(seed, k, 2) * 3.6)}`); }
    for (let k = 1; k < m; k++) { right.push(`${far(hash2(seed, k, 3) * 2.4)} ${((k / m) * 100).toFixed(1)}%`); left.unshift(`${px(hash2(seed, k, 4) * 2.4)} ${((k / m) * 100).toFixed(1)}%`); }
  } else if (epoch === 'mittel') {
    // eingezogene Ecken
    const c = (cx, cy, a0) => Array.from({ length: 7 }, (_, k) => { const a = a0 - (k / 6) * Math.PI / 2, x = Math.cos(a) * 9, y = Math.sin(a) * 9; return `${cx ? far(-x) : px(x)} ${cy ? far(-y) : px(y)}`; });
    return `polygon(${[...c(0, 0, Math.PI / 2), ...c(1, 0, Math.PI), ...c(1, 1, Math.PI * 1.5), ...c(0, 1, Math.PI * 2)].join(',')})`;
  } else {
    const notch = (side) => Array.from({ length: 9 }, (_, k) => { const a = -Math.PI / 2 + (k / 8) * Math.PI, x = Math.cos(a) * 7, y = Math.sin(a) * 7; return side ? `${far(x)} calc(50% + ${y.toFixed(1)}px)` : `${px(x)} calc(50% - ${y.toFixed(1)}px)`; });
    return `polygon(0 0, 100% 0, ${notch(1).join(',')}, 100% 100%, 0 100%, ${notch(0).join(',')})`;
  }
  return `polygon(${[...top, ...right, ...bottom, ...left].join(',')})`;
}

// Bild je Epoche für die Auswahl: drei Bögen, Häuser, Lochlicht
function epochStrip(epoch, cult) {
  const w = 330, h = 78, [c, g] = surface(w, h), pal = PALETTES[epoch], L = cultLight(cult.color);
  const sky = g.createLinearGradient(0, 0, w, 0); sky.addColorStop(0, pal.deep); sky.addColorStop(0.5, pal.water1); sky.addColorStop(1, L.paper); g.fillStyle = sky; g.fillRect(0, 0, w, h);
  const holes = new Path2D(); eachHole(cult, 22, 120, (f, r, a, s, o) => hole(holes, f, 272 + Math.cos(a) * r, 58 + Math.sin(a) * r, s, a + o), 0.8); g.fillStyle = L.core; g.fill(holes);
  [[pal.land0, 34], [pal.land3, 50], [pal.hill0, 66]].forEach(([col, y], q) => { const pts = edge(w, y, epoch, q + 3).map(([x, v]) => [x, v + Math.sin(x * 0.012 + q * 2) * 9]); const s = P((p) => poly(p, [...pts, [w + 9, h + 9], [-9, h + 9]])); shadow(g, D, 1, -2, 5, pal.shade, 0.5); g.fillStyle = col; g.fill(s); noShadow(g); g.fillStyle = pal.core; g.fill(s); g.save(); g.clip(s); g.translate(0, 1.4); g.fillStyle = col; g.fill(s); g.fillStyle = texture(g, MAT[epoch].tex, 0.4); g.fillRect(0, 0, w, h); g.restore();
    if (q === 1) for (let k = 0; k < 3; k++) HOUSE[epoch](g, D, pal, { x: 214 + k * 36, y: 50 + (k % 2) * 5, r: 12, rot: 1, v: 0.3 + k * 0.2, k }, k === 1 ? null : L, false);
    if (q === 0) for (let k = 0; k < 4; k++) treeSprites(epoch)[k].put(g, 176 + k * 9, 44 + (k % 2) * 6, 0.62); });
  return c;
}

let current = '';
export function applySkin(epoch, cult) {
  const W = window.innerWidth, key = `${epoch}${W}${cult.color}${patternOf(cult)}`;
  if (key === current) return;
  current = key;
  const root = document.documentElement.style, L = cultLight(cult.color), M = MAT[epoch], pal = PALETTES[epoch], set = (k, v) => root.setProperty(k, v);
  // Passepartout oben und unten: drei Bögen, der hinterste fängt das Licht
  { const h = 84, [c, g] = surface(W, h); matSheet(g, epoch, W, h, 73, M.back, 3, false, L.core); matSheet(g, epoch, W, h, 65, M.mid, 5, false, L.warm); matSheet(g, epoch, W, h, 57, M.front, 8, false, L.warm); set('--top-bg', bg(c)); }
  { const h = 112, [c, g] = surface(W, h); matSheet(g, epoch, W, h, 31, M.back, 11, true, L.core); matSheet(g, epoch, W, h, 39, M.mid, 13, true, L.warm); matSheet(g, epoch, W, h, 47, M.front, 17, true, L.warm); set('--bar-bg', bg(c)); }
  const bw = Math.min(108, (W - 16 - 4 * 5) / 5);
  set('--tab', bg(tab(bw, 78, epoch, 4, L, false, true))); set('--tab-on', bg(tab(bw, 78, epoch, 4, L, true, true))); set('--tag', bg(tab(92, 38, epoch, 9, L, false, false)));
  for (const n of Object.keys(ICONS)) set(`--i-${n}`, bg(punch(n, L)));
  set('--i-zu', bg(darkIcon('zu', pal)));
  const tex = makeCanvas(256, 256), tg = tex.getContext('2d'); tg.fillStyle = texture(tg, M.tex, 1); tg.fillRect(0, 0, 256, 256); set('--tex', bg(tex));
  ['a', 'b', 'c'].forEach((k, i) => set(`--cut-${k}`, clip(epoch, 21 + i)));
  for (const t of ['altar', 'tempel', 'statue']) set(`--b-${t}`, `url(${buildingIcon(epoch, t, cult)})`);
  for (const e of ['stamm', 'mittel', 'neu']) if (!root.getPropertyValue(`--ep-${e}`)) set(`--ep-${e}`, bg(epochStrip(e, cult)));
  set('--front', M.front); set('--mid', M.mid); set('--back', M.back); set('--sheet', pal.paper); set('--sheet2', tone(pal.paper, pal.land2, 0.45)); set('--ink', pal.ink); set('--ink2', tone(pal.ink, pal.paper, 0.26));
  set('--core', L.core); set('--warm', L.warm); set('--lit', L.paper); set('--deep', L.deep); set('--dark', L.dark); set('--cut', L.cut);
}
function darkIcon(name, pal) { const c = makeCanvas(96, 96), g = c.getContext('2d'); g.scale(3, 3); const p = P(ICONS[name]); g.save(); g.translate(0.8, 1); g.fillStyle = '#ffffff'; g.fill(p); g.restore(); g.fillStyle = pal.ink; g.fill(p); return c; }
