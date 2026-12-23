// Kleine Leuchtkasten-Bühnen für Duell, Sieg, Niederlage und Gründung: Himmel aus Licht,
// gelochte Sonne, Hügel, Häuser, Gläubige und Kulissen. Wird je Stimmung einmal gebacken.
import { PALETTES, cultLight, rgba, tone } from '../render/palette.js';
import { TAU, makeCanvas, texture, shadow, noShadow, P } from '../render/paper.js';
import { disc, hole } from '../render/patterns.js';
import { hash2 } from '../core/rng.js';
import { HOUSE, treeSprites } from './papertown.js';
import { folk, imageClass } from './figure.js';
import { MAT } from './skin.js';

const MOOD = {
  duell: { sky: ['#fffdf2', '#ffdf9a', '#f79a5c', '#a8456a'], hills: ['#e98f5d', '#b9574f', '#6a2a50'], rim: ['#ffe0a8', '#ffb58a', '#d56a76'], sun: ['#e58a3a', '#f7ad3f'] },
  sieg: { sky: ['#ffffff', '#fff0b8', '#ffc562', '#d0704e'], hills: ['#f3b461', '#d98250', '#8a3b52'], rim: ['#fff0c0', '#ffd08c', '#f08a7a'], sun: ['#e9a23a', '#ffc65a'] },
  niederlage: { sky: ['#8f9ac8', '#56608f', '#343a66', '#1b1d3c'], hills: ['#3b3f68', '#2a2b50', '#191838'], rim: ['#8f97c4', '#6a70a0', '#4b4f80'], sun: ['#3a3d68', '#2c2e54'] },
};
const W = 760, H = 460, D = 1.5;

function paint(epoch, mood, cult) {
  const cv = makeCanvas(W * D, H * D), g = cv.getContext('2d'), m = MOOD[mood], pal = PALETTES[epoch], M = MAT[epoch], L = cultLight(cult.color), cx = W / 2, sun = H * 0.46;
  g.scale(D, D);
  const q = g.createRadialGradient(cx, sun, 10, cx, sun, W * 0.6); m.sky.forEach((c, k) => q.addColorStop([0, 0.26, 0.55, 1][k], c));
  g.fillStyle = q; g.fillRect(0, 0, W, H); g.globalAlpha = 0.5; g.fillStyle = texture(g, M.tex, 0.6); g.fillRect(0, 0, W, H); g.globalAlpha = 1;
  if (mood !== 'niederlage') { g.fillStyle = '#fffbe8'; g.beginPath(); g.arc(cx, sun, 160, 0, TAU); g.fill(); }
  disc(cult, 176, { inner: 0.62, k: 1.5, scale: 1.5, color: m.sun[0] }).put(g, cx, sun, 0.1); disc(cult, 120, { inner: 0.36, k: 1.25, scale: 1.5, color: m.sun[1] }).put(g, cx, sun, 0.3);
  if (mood === 'niederlage') { g.fillStyle = '#14132c'; g.beginPath(); g.arc(cx, sun, 58, 0, TAU); g.fill(); }
  const sheet = (path, col, rim, blur = 14) => { shadow(g, D, 0, -3, blur, '#2a0f24', 0.55); g.fillStyle = col; g.fill(path); noShadow(g); g.fillStyle = rim; g.fill(path); g.save(); g.clip(path); g.translate(0, 1.8); g.fillStyle = col; g.fill(path); g.globalAlpha = 0.6; g.fillStyle = texture(g, M.tex, 0.5); g.fillRect(0, 0, W, H); g.restore(); };
  const hill = (y, amp, fr, ph) => P((p) => { p.moveTo(-9, H + 9); for (let x = -9; x <= W + 9; x += 6) p.lineTo(x, y + Math.sin(x * fr + ph) * amp + Math.sin(x * fr * 2.3 + ph) * amp * 0.3 + (epoch === 'stamm' ? (hash2(3, x, 1) - 0.5) * 3 : 0)); p.lineTo(W + 9, H + 9); p.closePath(); });
  sheet(hill(H * 0.62, 14, 0.012, 0.6), m.hills[0], m.rim[0]);
  for (let k = 0; k < 14; k++) treeSprites(epoch)[(k * 5) % 12].put(g, (k / 13) * W + (hash2(4, k, 1) - 0.5) * 24, H * 0.62 + hash2(4, k, 2) * 14, 0.8);
  sheet(hill(H * 0.7, 12, 0.015, 2.4), m.hills[1], m.rim[1]);
  [[70, 6], [128, 14], [190, 4], [574, 6], [634, 16], [700, 5]].forEach(([x, dy], k) => { g.save(); g.translate(x, H * 0.71 + dy); g.scale(1.9, 1.9); HOUSE[epoch](g, D * 1.9, pal, { x: 0, y: 0, r: 12, rot: 1, v: (k * 0.29) % 0.9, k }, mood === 'niederlage' && k % 3 ? null : L, mood === 'niederlage'); g.restore(); });
  if (mood !== 'niederlage') for (let k = 0; k < 26; k++) { const side = k % 2 ? 1 : -1, x = cx + side * (mood === 'sieg' ? 90 + hash2(8, k, 1) * 280 : 190 + hash2(8, k, 1) * 180); folk(epoch, k % 5 === 4 ? '#b9aea4' : cult.color, k).put(g, x, H * 0.78 + hash2(8, k, 2) * 34, 1.9); }
  sheet(hill(H * 0.86, 7, 0.013, 1.2), m.hills[2], m.rim[2], 18);
  // Kulissen: gelochte Blätter an beiden Seiten
  for (const d of [-1, 1]) for (let k = 0; k < 5; k++) {
    const x = cx + d * (W / 2 + 14), y = 60 + k * 74, a = (d < 0 ? 0 : Math.PI) + d * (0.5 - k * 0.24), l = 118 - Math.abs(k - 2) * 12, c = Math.cos(a), s = Math.sin(a), at = (u, v) => [x + c * u - s * v, y + s * u + c * v];
    sheet(P((p) => { p.moveTo(...at(-30, 0)); p.quadraticCurveTo(...at(l * 0.45, -24), ...at(l, 0)); p.quadraticCurveTo(...at(l * 0.45, 24), ...at(-30, 0)); p.closePath(); }), tone(M.mid, m.hills[2], k % 2 ? 0.3 : 0.6), m.rim[2], 12);
    const v = new Path2D(); for (let i = 0; i < 5; i++) for (const w of [-1, 1]) hole(v, 'schlitz', ...at(l * (0.2 + i * 0.13), w * 7 * (1 - i * 0.12)), 2.2, a + w * 0.5);
    g.fillStyle = mood === 'niederlage' ? rgba('#aab2e0', 0.5) : L.core; g.fill(v);
  }
  return cv;
}
export const stageClass = (epoch, mood, cult) => imageClass(`stage|${epoch}|${mood}|${cult.color}|${cult.id % 6}`, () => paint(epoch, mood, cult));

// Licht auf Nachtpapier: Hintergrund für das Zeichen in der Gründung und im Buch
export const glowClass = () => imageClass('glow', () => {
  const cv = makeCanvas(400, 240), g = cv.getContext('2d'), q = g.createRadialGradient(200, 120, 10, 200, 120, 190);
  q.addColorStop(0, '#6a4a5e'); q.addColorStop(0.6, '#3d2a48'); q.addColorStop(1, '#241a34'); g.fillStyle = q; g.fillRect(0, 0, 400, 240);
  const v = new Path2D(); for (let r = 70, k = 0; r < 230; r += 15, k++) for (let i = 0; i < 26 + k * 4; i++) { const a = ((i + (k % 2) / 2) / (26 + k * 4)) * TAU; hole(v, k % 3 ? 'punkt' : 'keil', 200 + Math.cos(a) * r, 120 + Math.sin(a) * r, 1.7, a); }
  g.fillStyle = rgba('#ffe696', 0.3); g.fill(v); g.fillStyle = texture(g, 'faser', 0.6); g.globalAlpha = 0.3; g.fillRect(0, 0, 400, 240);
  return cv;
});
