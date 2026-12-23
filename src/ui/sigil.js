// Das Zeichen eines Kults als SVG: Form in der Mitte, Strahlen, Lochring, Drehung.
// Je Rang kommt eine Papierlage dazu: Prediger eine Scheibe, Prophet zwei, Halbgott drei mit
// gegenläufigem Zackenrand, Gott eine große Sonne.
import { cultLight, tone } from '../render/palette.js';

const f = (v) => +v.toFixed(1);
const C = Math.cos, S = Math.sin, TAU = Math.PI * 2;
// Strahlenzahl je Stufe: nie 4, 5, 6 oder 8, damit nichts an echte Zeichen erinnert
export const RAY_COUNTS = [0, 3, 7, 9, 11, 13, 16, 20];
export const SHAPES = ['Linse', 'Spirale', 'Auge', 'Keil'];

const poly = (n, fn) => `M${Array.from({ length: n }, (_, k) => fn(k).map(f).join(' ')).join('L')}z`;
const edge = (R, teeth, depth, kind = 'bogen', a0 = 0) => poly(teeth * (kind === 'zack' ? 2 : 8), (k) => {
  const n = teeth * (kind === 'zack' ? 2 : 8), a = a0 + (k / n) * TAU;
  const r = kind === 'zack' ? R - (k % 2) * depth : R - depth * (1 - Math.abs(S((a - a0) * teeth / 2)));
  return [C(a) * r, S(a) * r];
});
const circle = (r, x = 0, y = 0) => `M${f(x - r)} ${f(y)}a${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0z`;
const ringDots = (r, n, s, a0 = 0) => Array.from({ length: n }, (_, k) => circle(s, C(a0 + (k / n) * TAU) * r, S(a0 + (k / n) * TAU) * r)).join('');
const wedges = (r0, r1, w0, w1, n) => Array.from({ length: n }, (_, k) => {
  const a = (k / n) * TAU - Math.PI / 2, c = C(a), s = S(a), at = (u, v) => `${f(c * u - s * v)} ${f(s * u + c * v)}`;
  return `M${at(r0, -w0)}L${at(r1, -w1)}L${at(r1, w1)}L${at(r0, w0)}z`;
}).join('');

function spiral() {
  const out = [], inn = [];
  for (let k = 0; k <= 44; k++) { const t = k / 44, a = t * TAU * 1.9, r = 2.5 + t * 15.5, w = 1.5 + t * 1.7; out.push([C(a) * (r + w), S(a) * (r + w)]); inn.unshift([C(a) * (r - w), S(a) * (r - w)]); }
  const p = [...out, ...inn];
  return poly(p.length, (k) => p[k]);
}
const CORE = [
  () => circle(17) + circle(11.5) + circle(6),                                               // Linse
  () => spiral() + circle(1.6),                                                              // Spirale
  () => 'M-20 0Q0 -23 20 0Q0 23 -20 0z' + circle(7.6) + circle(3.4),                         // Auge
  () => poly(3, (k) => { const a = (k / 3) * TAU - Math.PI / 2; return [C(a) * 20, S(a) * 20 + 3]; }) + circle(5.4, 0, 3), // Keil
];

// Ein Loch: dunkler Innenrand oben links, dann das Licht
const lit = (d, rim, light) => `<path d="${d}" fill="${rim}" transform="translate(-.9 -1.1)" fill-rule="evenodd"/><path d="${d}" fill="${light}" fill-rule="evenodd"/>`;
// Ein Bogen: weicher Schatten als versetzte Fläche, Schnittkante, Papier
const sheet = (d, col, rim, cls = '') => `<g${cls ? ` class="${cls}"` : ''}><path d="${d}" fill="#120a22" opacity=".34" transform="translate(1.6 2.6)"/><path d="${d}" fill="${rim}"/><path d="${d}" fill="${col}" transform="translate(.5 .9) scale(.985)"/></g>`;

export function sigilSvg(sigil, color, tier = 0, { cls = '', spin = false } = {}) {
  const L = cultLight(color), g = sigil || { shape: 0, rays: 0, rot: 0, ring: true }, n = RAY_COUNTS[g.rays & 7], rot = f((g.rot || 0) * 180 / Math.PI);
  const box = [54, 64, 76, 90][tier] ?? 54;
  let o = '';
  if (tier >= 3) o += sheet(edge(86, 28, 11, 'zack'), '#d99a2b', '#fff0b8', spin ? 'turn' : '') + `<g class="${spin ? 'turn' : ''}">${lit(ringDots(75, 28, 1.7), '#7a4a10', '#fff7d8')}</g>`;
  if (tier >= 2) o += sheet(edge(72, 26, 7, 'zack', 0.12), tone(L.deep, L.dark, 0.35), L.warm, spin ? 'back' : '') + `<g class="${spin ? 'back' : ''}">${lit(ringDots(63.5, 26, 1.7, 0.12), L.cut, L.core)}</g>`;
  if (tier >= 1) o += sheet(edge(61, 20, 3.4), L.paper, L.core) + lit(wedges(52, 57, 0.7, 1.4, 30), L.cut, '#fffdf0');
  o += sheet(edge(50, 18, 3), tier ? L.deep : L.paper, L.core);
  o += sheet(circle(43), tone(L.dark, L.cut, 0.45), L.deep);
  o += `<g transform="rotate(${rot})">${n ? lit(wedges(24.5, 33.5, n > 12 ? 0.9 : 1.4, n > 12 ? 2 : n > 8 ? 2.7 : 4, n), '#0d0718', L.warm) : ''}${lit(CORE[g.shape & 3](), '#0d0718', L.core)}</g>`;
  if (g.ring) o += lit(ringDots(38.5, 24, 1.45), '#0d0718', L.core);
  return `<svg class="sigil ${cls}" viewBox="${-box} ${-box} ${box * 2} ${box * 2}" aria-hidden="true">${o}</svg>`;
}
export const cultSigil = (c, tier = 0, opts) => sigilSvg(c.sigil, c.color, tier, opts);
