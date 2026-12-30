// Papierhaut der Oberfläche: Passepartout oben und unten (im Querformat links), Laschen,
// Papierkanten. Alles wird je Epoche und Breite einmal gezeichnet und als CSS-Bild gesetzt.
import { PALETTES, cultLight, tone } from '../render/palette.js';
import { makeCanvas, texture, shadow, noShadow, P, poly } from '../render/paper.js';
import { hole, eachHole } from '../render/patterns.js';
import * as structures from '../render/structures.js';
import { HOUSE, treeSprites } from './papertown.js';
import { imageClass } from './figure.js';
import { win } from './icons.js';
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

// Kopfleiste einer Karte: nur die Oberkante ist geschnitten, damit an den Seiten nichts Helles durchblitzt
function head(epoch) {
  if (epoch === 'stamm') return `polygon(${Array.from({ length: 27 }, (_, k) => `${((k / 26) * 100).toFixed(1)}% ${(hash2(21, k, 1) * 3.6).toFixed(1)}px`).join(',')}, 100% 100%, 0 100%)`;
  if (epoch === 'mittel') return `polygon(${[0, 1].flatMap((right) => Array.from({ length: 7 }, (_, k) => { const a = ((right ? 6 - k : k) / 6) * Math.PI / 2, x = Math.sin(a) * 9.5, y = Math.cos(a) * 9.5; return right ? `calc(100% - ${x.toFixed(1)}px) ${y.toFixed(1)}px` : `${x.toFixed(1)}px ${y.toFixed(1)}px`; })).join(',')}, 100% 100%, 0 100%)`;
  return 'none';
}

// Bild je Epoche für die Auswahl: drei Bögen, Häuser, Lochlicht
function epochStrip(epoch, cult) {
  const w = 330, h = 78, [c, g] = surface(w, h), pal = PALETTES[epoch], L = cultLight(cult.color);
  const sky = g.createLinearGradient(0, 0, w, 0); sky.addColorStop(0, pal.deep); sky.addColorStop(0.5, pal.water1); sky.addColorStop(1, L.paper); g.fillStyle = sky; g.fillRect(0, 0, w, h);
  const holes = new Path2D(); eachHole(cult, 22, 120, (f, r, a, s, o) => hole(holes, f, 272 + Math.cos(a) * r, 58 + Math.sin(a) * r, s, a + o), 0.8); g.fillStyle = L.core; g.fill(holes);
  [[pal.land0, 34], [pal.land3, 50], [pal.hill0, 66]].forEach(([col, y], q) => { const pts = edge(w, y, epoch, q + 3).map(([x, v]) => [x, v + Math.sin(x * 0.012 + q * 2) * 9]); const s = P((p) => poly(p, [...pts, [w + 9, h + 9], [-9, h + 9]])); shadow(g, D, 1, -2, 5, pal.shade, 0.5); g.fillStyle = col; g.fill(s); noShadow(g); g.fillStyle = pal.core; g.fill(s); g.save(); g.clip(s); g.translate(0, 1.4); g.fillStyle = col; g.fill(s); g.fillStyle = texture(g, MAT[epoch].tex, 0.4); g.fillRect(0, 0, w, h); g.restore();
    if (q === 1) for (let k = 0; k < 3; k++) HOUSE[epoch](g, D, pal, { x: 214 + k * 36, y: 50 + (k % 2) * 5, r: epoch === 'neu' ? 9 : 12, rot: 1, v: 0.3 + k * 0.2, k }, k === 1 ? null : L, false);
    if (q === 0) for (let k = 0; k < 4; k++) treeSprites(epoch)[k].put(g, 176 + k * 9, 44 + (k % 2) * 6, 0.62); });
  return c;
}

// Die Oberfläche leuchtet immer golden; die Farbe des eigenen Kults trägt sein Zeichen.
const LAMP = { id: 0, color: '#ffcf4a', sigil: { rays: 5, shape: 0, rot: 0.2, ring: true } };
export const isWide = () => window.innerWidth >= 900 && window.innerHeight >= 520;
export const isFlat = () => window.innerHeight < 520 && window.innerWidth > window.innerHeight;

let current = '';
export function applySkin(epoch) {
  const W = window.innerWidth, H = window.innerHeight, flat = isFlat(), key = `${epoch}|${W}|${H}`;
  if (key === current) return;
  current = key;
  const root = document.documentElement.style, L = cultLight(LAMP.color), M = MAT[epoch], pal = PALETTES[epoch], set = (k, v) => root.setProperty(k, v);
  // Passepartout: drei Bögen, der hinterste fängt das Licht. Im Querformat flacher Kopf und Leiste links.
  // Der vordere Bogen reicht bis unter die Schrift, damit sie nie auf einer Kante steht.
  { const h = flat ? 64 : 84, y = flat ? [58, 53, 48] : [73, 65, 57], [c, g] = surface(W, h); matSheet(g, epoch, W, h, y[0], M.back, 3, false, L.core); matSheet(g, epoch, W, h, y[1], M.mid, 5, false, L.warm); matSheet(g, epoch, W, h, y[2], M.front, 8, false, L.warm); set('--top-bg', bg(c)); }
  if (flat) {
    const w = 104, [c, g] = surface(w, H); g.translate(w, 0); g.rotate(Math.PI / 2);
    for (const [y, col, q, l] of [[8, M.back, 11, L.core], [15, M.mid, 13, L.warm], [22, M.front, 17, L.warm]]) matSheet(g, epoch, H, w, y, col, q, true, l);
    set('--bar-bg', bg(c)); set('--tab', bg(tab(78, 62, epoch, 4, L, false, true))); set('--tab-on', bg(tab(78, 62, epoch, 4, L, true, true)));
  } else {
    const h = 112, [c, g] = surface(W, h); matSheet(g, epoch, W, h, 31, M.back, 11, true, L.core); matSheet(g, epoch, W, h, 39, M.mid, 13, true, L.warm); matSheet(g, epoch, W, h, 47, M.front, 17, true, L.warm); set('--bar-bg', bg(c));
    const bw = Math.min(isWide() ? 128 : 108, (W - 16 - 4 * 5) / 5);
    set('--tab', bg(tab(bw, 78, epoch, 4, L, false, true))); set('--tab-on', bg(tab(bw, 78, epoch, 4, L, true, true)));
  }
  set('--tag', bg(tab(94, 40, epoch, 9, L, false, false)));
  const tex = makeCanvas(256, 256), tg = tex.getContext('2d'); tg.fillStyle = texture(tg, M.tex, 1); tg.fillRect(0, 0, 256, 256); set('--tex', bg(tex));
  // Helle Karten tragen eine leisere Faser als dunkle Bögen: Schrift geht vor Papier
  const soft = makeCanvas(256, 256), sg = soft.getContext('2d'); sg.globalAlpha = epoch === 'neu' ? 0.34 : 0.8; sg.fillStyle = texture(sg, M.tex, 1); sg.fillRect(0, 0, 256, 256); set('--soft', bg(soft));
  ['a', 'b', 'c'].forEach((k, i) => set(`--cut-${k}`, clip(epoch, 21 + i)));
  set('--cut-h', head(epoch));
  set('--front', M.front); set('--mid', M.mid); set('--back', M.back); set('--sheet', pal.paper); set('--sheet2', tone(pal.paper, pal.land2, 0.4)); set('--ink', pal.ink); set('--ink2', tone(pal.ink, pal.paper, 0.2));
}

export const epochClass = (epoch) => imageClass(`strip-${epoch}`, () => epochStrip(epoch, LAMP));

// Gebäudebild im Fenster. Kennt der Kartenzeichner noch nicht alle Typen, stehen überall die gestanzten Zeichen.
export function buildingWin(epoch, type, cls = '') {
  if (!structures.FOOTPRINT?.herberge || type === 'thron') return win(type, cls);
  return `<span class="win pic ${cls} ${imageClass(`bau-${epoch}-${type}`, () => structures.buildingIcon(epoch, type, LAMP))}"></span>`;
}
