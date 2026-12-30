// Was sich in der Landschaft von selbst bewegt: Tiere, Boote und Verkehr auf den Straßen. Reine Darstellung;
// Lage und Wege folgen aus dem Seed, das Verhalten liest den Zustand:
//   Tiere     weichen Anführern aus, fliehen vor Wundern, schlafen nachts, rücken im Wolfswinter zusammen,
//             laufen zu Orten mit Herdensegen (bounty) und trotten einem Propheten der Wurzel hinterher.
//             Hunde mögen jeden Propheten. Im Wolfswinter umkreisen Wölfe nachts die dunklen Orte.
//   Boote     tragen den Wimpel des Kults, dem der nächste Hafenort gehört; bei Sturm reffen sie
//   Verkehr   wächst mit der Einwohnerzahl an beiden Enden, staut sich vor Absperrungen und fährt nach der
//             Reparatur weiter; auf Straßen des Pilgernetzes mit Wimpel, nachts in der Neuzeit mit Licht
// Bewegt wird nur, was im Bild ist und gezeigt wird. Obergrenzen: 24 Tiere, 14 Fahrzeuge, 6 Boote, gerecht verteilt durch Share.
import { hash2 } from '../core/rng.js';
import { WORLD, TOWN_RADIUS } from '../core/config.js';
import { isLit } from '../core/epochrules.js';
import { cultLight, tone, rgba, LIGHT } from './palette.js';
import { TAU, P, poly, shadow, noShadow } from './paper.js';
import { oval, rect } from './works.js';
import { figureSprite, folkFrame } from './figures.js';
import { glow } from './light.js';
import { land, stamp, pane, mayBake, inBox, alarmNear, topPart, Share } from './scenery.js';
import { netRoads, roadCut, hasBounty } from './view.js';

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v), mod = (a, m) => ((a % m) + m) % m;
const MAX_ANIMALS = 24, MAX_CARS = 14, MAX_BOATS = 6;

// ---------- Tierbilder: Blick nach rechts, Füße bei y = 0. Haltung: 0 steht, 1/2 geht, 3 frisst, 4 liegt ----------
const under = (g, S, pal, x, rx, a = 0.34) => { g.save(); g.translate(x, 0.6); g.scale(1, 0.3); shadow(g, S, 0, 0, rx * 0.3, pal.shade, a); g.fillStyle = rgba(pal.shade, a); g.beginPath(); g.arc(0, 0, rx, 0, TAU); g.fill(); noShadow(g); g.restore(); };
const eye = (K, x, y, r = 0.6) => { K.g.fillStyle = K.N('#2a2342'); K.g.beginPath(); K.g.arc(x, y, r, 0, TAU); K.g.fill(); };
// Vier Beine: ferne dunkler, je nach Schritt ausgestellt
function legs(K, xs, top, w, col, pose, stride) { const s = pose === 1 ? 1 : pose === 2 ? -1 : 0, leg = (x, d, c) => K.pc(P((p) => poly(p, [[x - w, top], [x + w, top], [x + w * 0.7 + d * stride, 0], [x - w * 0.7 + d * stride, 0]])), c, { lift: 0, edge: 0.28 }); const dk = tone(col, K.pal.shade, 0.34); leg(xs[0] + w * 1.3, -s, dk); leg(xs[1] - w * 1.3, s, dk); return () => { leg(xs[0], s, col); leg(xs[1], -s, col); }; }

const BEAST = {
  // Langhals: der Hals ist eine Ziehharmonika
  langhals: { box: [-24, -52, 34, 8], tints: ['#b39a7e', '#a08a76', '#c0aa8e'], draw(K, g, S, pose, col) {
    g.scale(0.88, 0.88); const lie = pose === 4, y = lie ? 10 : 0; under(g, S, K.pal, 1, 15); const near = lie ? () => {} : legs(K, [-7, 8], -13, 1.5, col, pose, 3);
    K.line([[-11, -19 + y], [-16, -12 + y], [-16.4, -8 + y]], 1.3, col); K.pc(oval(-16.6, -6.6 + y, 1.3, 2), tone(col, K.pal.shade, 0.4), { lift: 0.3 });
    K.pc(P((p) => { p.moveTo(-12, -16 + y); p.quadraticCurveTo(-12, -25 + y, -2, -23.6 + y); p.quadraticCurveTo(8, -26 + y, 13, -20 + y); p.lineTo(11, -11 + y); p.quadraticCurveTo(0, -8 + y, -11, -10.4 + y); p.closePath(); }), col, { lift: 1.4, tex: K.tex(0.3) });
    g.fillStyle = rgba(K.pal.shade, 0.2); g.fill(P((p) => { for (const [x, v] of [[-7, -18], [-1.6, -20], [4, -17.6], [-4, -13.6], [1.4, -14.6]]) poly(p, [[x - 1.7, v + 1.4 + y], [x, v - 1.5 + y], [x + 1.7, v + 1.4 + y]]); })); near();
    const a = [9.6, -20 + y], [c, h] = pose === 3 ? [[24, -26], [25, -4]] : lie ? [[14, -22], [19, -20]] : [[8, -36], [17.4, -43]], at = (t) => { const u = 1 - t; return [u * u * a[0] + 2 * u * t * c[0] + t * t * h[0], u * u * a[1] + 2 * u * t * c[1] + t * t * h[1]]; }, n = 9;
    for (let k = 0; k < n; k++) { const p = at(k / n), q = at((k + 1.15) / n), l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = -(q[1] - p[1]) / l, ny = (q[0] - p[0]) / l, w = 3.7 - (k / n) * 1.7, w1 = k % 2 ? w * 1.22 : w * 0.8, w2 = k % 2 ? w * 0.8 : w * 1.22; K.pc(P((o) => poly(o, [[p[0] + nx * w1, p[1] + ny * w1], [q[0] + nx * w2, q[1] + ny * w2], [q[0] - nx * w2, q[1] - ny * w2], [p[0] - nx * w1, p[1] - ny * w1]])), k % 2 ? tone(col, '#fff8e8', 0.24) : tone(col, K.pal.shade, 0.1), { lift: 0.5, edge: 0.25 }); }
    const [hx, hy] = h; for (const d of [-1.6, 0.4]) K.leaf(hx + d, hy - 1.6, 4.6, -2.1 + d * 0.3, col, 0.3); K.pc(P((p) => { p.moveTo(hx - 3, hy - 2); p.quadraticCurveTo(hx + 1, hy - 4, hx + 5, hy - 0.6); p.quadraticCurveTo(hx + 7.4, hy + 0.6, hx + 6.4, hy + 2); p.quadraticCurveTo(hx + 2, hy + 3, hx - 2.4, hy + 2); p.closePath(); }), tone(col, '#fff8e8', 0.18), { lift: 0.8 }); eye(K, hx + 1.6, hy - 0.7);
  } },
  eber: { box: [-17, -19, 19, 6], tints: ['#80706a', '#74655f', '#8a776b'], draw(K, g, S, pose, col, v) {
    const kid = v > 0; if (kid) g.scale(0.62, 0.62); const c = kid ? '#a98d72' : col, lie = pose === 4, y = lie ? 3 : 0; under(g, S, K.pal, 1, 12); const near = lie ? () => {} : legs(K, [-6.6, 6], -5, 1.2, c, pose, 2.2);
    if (pose === 3) g.rotate(0.1);
    K.pc(P((p) => { p.moveTo(-11, -6 + y); p.bezierCurveTo(-12, -14 + y, -4, -15.4 + y, 2, -14.4 + y); p.quadraticCurveTo(8, -13 + y, 11, -8 + y); p.lineTo(15.4, -5.8 + y); p.lineTo(15, -3 + y); p.lineTo(10, -2.4 + y); p.quadraticCurveTo(2, -0.6 + y, -9.4, -2 + y); p.closePath(); }), c, { lift: 1.2, tex: K.tex(0.3) });
    if (kid) { for (const q of [-9.6, -7.4]) K.line([[-8, q + y], [0, q - 1.6 + y], [6, q + y]], 1, '#ecd9b8'); } else { K.pc(P((p) => { p.moveTo(-9, -12 + y); for (let k = 0; k < 6; k++) { const x = -9 + k * 2.6; p.lineTo(x + 0.7, -16.4 + y + Math.abs(k - 3) * 0.5); p.lineTo(x + 2.6, -13.6 + y + (k > 4 ? 0.8 : 0)); } p.quadraticCurveTo(0, -11 + y, -9, -12 + y); p.closePath(); }), tone(c, K.pal.shade, 0.45), { lift: 0.4 }); K.line([[12, -3.4 + y], [13.4, -6 + y]], 0.9, '#fbf3e2'); }
    K.pc(P((p) => poly(p, [[5, -11 + y], [7.4, -15.4 + y], [9.4, -10 + y]])), tone(c, K.pal.shade, 0.22), { lift: 0.5 }); K.line([[-11, -8 + y], [-13.6, -9.6 + y], [-13, -7 + y]], 0.8, c); K.pc(oval(15, -4.4 + y, 0.9, 1.5), tone(c, '#e8b8a4', 0.5), { lift: 0 }); eye(K, 9.4, -7.8 + y, 0.6); near();
  } },
  bock: { box: [-13, -24, 17, 6], tints: ['#ad9479', '#9b836c', '#bda68a'], draw(K, g, S, pose, col, v) {
    if (v > 1) g.scale(0.78, 0.78); const lie = pose === 4, y = lie ? 5 : 0; under(g, S, K.pal, 1, 10); const near = lie ? () => {} : legs(K, [-5.4, 4.6], -7, 0.9, col, pose, 2.8);
    K.pc(P((p) => poly(p, [[-7, -9.6 + y], [-4, -11.8 + y], [3.6, -11 + y], [6.4, -8.4 + y], [4.8, -5.2 + y], [-5.6, -5 + y]])), col, { lift: 1.1 }); g.fillStyle = K.N(tone(col, '#fff8e8', 0.55)); g.fill(P((p) => poly(p, [[-6, -6 + y], [4.6, -6.4 + y], [4.6, -5.2 + y], [-5.4, -5 + y]])));
    const [hx, hy] = pose === 3 ? [11, -3] : [8.4, -17 + y]; K.pc(P((p) => poly(p, [[2.8, -10.6 + y], [hx - 1.6, hy - 0.4], [hx + 1, hy + 1.6], [6, -7.6 + y]])), col, { lift: 0.5 }); for (const d of [0, 1.8]) K.leaf(hx - 1 + d, hy - 1.4, 6, -2 + d * 0.34, tone(col, '#fff8e8', 0.14 + d * 0.1), 0.3); K.pc(P((p) => poly(p, [[hx - 2, hy - 1.6], [hx + 1.6, hy - 1.8], [hx + 5.4, hy + 1], [hx + 4, hy + 2.2], [hx - 1, hy + 1.6]])), tone(col, '#fff8e8', 0.25), { lift: 0.6 }); eye(K, hx + 1.4, hy - 0.2, 0.55); K.line([[-7, -9 + y], [-8.6, -6.6 + y]], 1.1, '#f3e6cf'); near();
  } },
  schaf: { box: [-13, -17, 15, 5], tints: ['#f7f2e8', '#f1eadb', '#8d8794'], draw(K, g, S, pose, col, v) {
    if (v > 2) g.scale(0.7, 0.7); const lie = pose === 4, y = lie ? 3.4 : 0, dk = '#4d4658'; under(g, S, K.pal, 0.6, 9); const near = lie ? () => {} : legs(K, [-3.8, 3.4], -5, 0.85, dk, pose, 1.8);
    K.pc(P((p) => { for (let k = 0; k < 10; k++) { const a = (k / 10) * TAU, x = Math.cos(a) * 5.2, u = -7.8 + y + Math.sin(a) * 2.8; p.moveTo(x + 2.7, u); p.arc(x, u, 2.7, 0, TAU); } p.rect(-5, -10.6 + y, 10, 5.4); }), col, { lift: 1.2 }); g.strokeStyle = rgba(K.pal.shade, 0.22); g.lineWidth = 0.6; for (const [x, u] of [[-4, -9], [0, -7], [-2, -5.6], [3, -9.4]]) { g.beginPath(); g.arc(x, u + y, 1.3, 0.4, 2.8); g.stroke(); }
    const [hx, hy] = pose === 3 ? [8.6, -2.8] : [7.6, -9.4 + y]; K.pc(P((p) => { p.moveTo(hx - 2, hy - 2); p.quadraticCurveTo(hx + 1.6, hy - 3, hx + 3, hy + 0.6); p.quadraticCurveTo(hx + 3, hy + 2.8, hx + 1, hy + 2.8); p.quadraticCurveTo(hx - 2.4, hy + 2, hx - 2, hy - 2); p.closePath(); }), dk, { lift: 0.7 }); K.pc(oval(hx - 2, hy - 0.6, 1.7, 0.8), tone(dk, '#ffffff', 0.2), { lift: 0.3 }); near();
  } },
  gans: { box: [-9, -15, 11, 4], tints: ['#fbf7ee', '#f1ece2', '#cfc9c4'], draw(K, g, S, pose, col) {
    under(g, S, K.pal, 0, 6, 0.3); const s = pose === 1 ? 1.2 : pose === 2 ? -1.2 : 0, y = pose === 4 ? 2.4 : 0; if (pose !== 4) for (const [x, d] of [[-0.8, s], [1.4, -s]]) K.line([[x, -3], [x + d, 0]], 0.9, '#c98f5a');
    K.pc(P((p) => { p.moveTo(-7.4, -7 + y); p.quadraticCurveTo(-2, -8.4 + y, 3, -6.6 + y); p.quadraticCurveTo(4.6, -3 + y, 0.6, -2 + y); p.quadraticCurveTo(-5, -2 + y, -7.4, -7 + y); p.closePath(); }), col, { lift: 1 }); const [hx, hy] = pose === 3 ? [7, -1.6] : [4.6, -12 + y]; K.line([[2.4, -6 + y], [pose === 3 ? 5.6 : 3.4, -8.6 + y * 0.6], [hx, hy]], 1.7, col); K.pc(oval(hx + 0.4, hy, 1.6, 1.3), col, { lift: 0.4 }); K.pc(P((p) => poly(p, [[hx + 1.6, hy - 0.7], [hx + 4, hy + 0.3], [hx + 1.6, hy + 0.9]])), '#c98f5a', { lift: 0 }); eye(K, hx + 0.6, hy - 0.3, 0.4); K.leaf(-6, -5.6 + y, 7, 0.1, tone(col, K.pal.shade, 0.12), 0.24);
  } },
  storch: { box: [-15, -31, 18, 5], tints: ['#fbf8f0'], draw(K, g, S, pose, col) {
    under(g, S, K.pal, 0, 6, 0.28); const red = '#b8705a', s = pose === 1 ? 2.4 : pose === 2 ? -2.4 : 0;
    if (pose === 5 || pose === 6) { const up = pose === 5 ? -1 : 0.7; K.line([[-9, -13], [-14, -12]], 0.9, red); K.pc(P((p) => poly(p, [[-3, -14], [-9, -14 + up * 13], [1, -14 + up * 10], [5, -13]])), tone(col, K.pal.shade, 0.16), { lift: 0.8 }); K.pc(oval(-1, -13, 8, 3.2), col, { lift: 1 }); K.pc(P((p) => poly(p, [[-4, -13], [-12, -13 + up * 11], [-6, -13 + up * 12], [5, -12]])), '#3f3a4c', { lift: 0.8 }); K.line([[6, -14], [12, -16]], 1.8, col); K.line([[12, -16], [18, -15]], 1.2, red); return; }
    if (pose === 0 || pose === 4) { K.line([[0.6, -11], [0.4, 0]], 1, red); K.line([[-1, -11], [2.6, -7], [0.8, -5.6]], 0.9, red); } else for (const [x, d] of [[-1, s], [1.4, -s]]) K.line([[x, -11], [x + d * 0.4, -6], [x + d, 0]], 1, red);
    K.pc(P((p) => { p.moveTo(-10, -12); p.quadraticCurveTo(-4, -18, 4, -16); p.quadraticCurveTo(6, -11, 0, -10); p.closePath(); }), col, { lift: 1.2 }); K.pc(P((p) => { p.moveTo(-12, -10.4); p.quadraticCurveTo(-7, -15.4, -1, -13); p.quadraticCurveTo(-4, -10, -12, -10.4); p.closePath(); }), '#3f3a4c', { lift: 0.6 });
    const [hx, hy] = pose === 3 ? [9, -7] : [5.4, -25]; K.line([[3, -15], [pose === 3 ? 8 : 6.4, -19], [hx, hy]], 2, col); K.pc(oval(hx + 0.4, hy, 2.1, 1.8), col, { lift: 0.5 }); K.pc(P((p) => (pose === 3 ? poly(p, [[hx - 0.6, hy + 1.4], [hx + 2.6, hy + 7], [hx + 1.6, hy + 0.6]]) : poly(p, [[hx + 1.8, hy - 0.8], [hx + 10, hy + 1.6], [hx + 1.8, hy + 1.1]]))), red, { lift: 0 }); eye(K, hx + 0.8, hy - 0.4, 0.45);
  } },
  fuchs: { box: [-20, -16, 17, 5], tints: ['#b5815c'], draw(K, g, S, pose, col) {
    const lie = pose === 4, y = lie ? 4 : 0; under(g, S, K.pal, -1, 11); const near = lie ? () => {} : legs(K, [-5.6, 4.4], -5, 0.85, tone(col, K.pal.shade, 0.45), pose, 2.6), sway = pose === 2 ? 1.4 : 0;
    K.pc(P((p) => { p.moveTo(-6, -7 + y); p.quadraticCurveTo(-12, -13 + y + sway, -18, -8.6 + y + sway); p.quadraticCurveTo(-13, -4.4 + y, -6, -4.6 + y); p.closePath(); }), col, { lift: 1 }); K.pc(P((p) => { p.moveTo(-14.6, -10.4 + y + sway); p.quadraticCurveTo(-18, -10 + y + sway, -19, -8 + y + sway); p.quadraticCurveTo(-17, -6.4 + y + sway, -14.6, -6 + y + sway); p.closePath(); }), '#f6eddd', { lift: 0 });
    K.pc(P((p) => { p.moveTo(-8, -7 + y); p.quadraticCurveTo(-1, -10.4 + y, 6, -8.6 + y); p.lineTo(6.6, -4.6 + y); p.quadraticCurveTo(-1, -2.8 + y, -8, -4 + y); p.closePath(); }), col, { lift: 1.1 }); const [hx, hy] = lie ? [7, -4 + y] : pose === 3 ? [9, -4] : [8, -10.4]; for (const d of [-1.6, 1.2]) K.pc(P((p) => poly(p, [[hx + d - 1.3, hy - 1.4], [hx + d, hy - 5.4], [hx + d + 1.4, hy - 1.2]])), tone(col, K.pal.shade, d > 0 ? 0.1 : 0.4), { lift: 0.3 });
    K.pc(P((p) => poly(p, [[hx - 3, hy - 2], [hx + 2.4, hy - 2.2], [hx + 7.4, hy + 1.4], [hx + 2, hy + 2.6], [hx - 2.4, hy + 1.8]])), col, { lift: 0.8 }); K.pc(P((p) => poly(p, [[hx + 1, hy + 0.8], [hx + 7.4, hy + 1.4], [hx + 2, hy + 2.6]])), '#f6eddd', { lift: 0 }); eye(K, hx + 1.4, hy - 0.4, 0.55); eye(K, hx + 7, hy + 1.2, 0.6); near();
  } },
  hund: { box: [-15, -16, 15, 5], tints: ['#a58d76', '#e9e2d4', '#6f6a72'], draw(K, g, S, pose, col) {
    const lie = pose === 4, y = lie ? 4 : 0, wag = pose === 2 ? -2.4 : 0; under(g, S, K.pal, 0, 9); const near = lie ? () => {} : legs(K, [-4.6, 4], -5, 1, col, pose, 3); K.line([[-7, -8 + y], [-11, -12.4 + y + wag]], 1.6, col);
    K.pc(P((p) => { p.moveTo(-8, -9 + y); p.quadraticCurveTo(0, -10.4 + y, 5.6, -9.4 + y); p.lineTo(6, -4.6 + y); p.quadraticCurveTo(-1, -3.2 + y, -7.4, -4.4 + y); p.closePath(); }), col, { lift: 1.1 }); g.fillStyle = rgba(K.pal.shade, 0.24); g.fill(oval(-2, -7.4 + y, 3, 2)); const [hx, hy] = pose === 3 ? [8.4, -4] : [7.4, -11 + y * 0.8]; K.pc(P((p) => { p.moveTo(hx - 2.8, hy - 1.4); p.quadraticCurveTo(hx, hy - 4, hx + 2.6, hy - 1.6); p.lineTo(hx + 6, hy + 0.2); p.lineTo(hx + 5.4, hy + 2); p.lineTo(hx - 1.6, hy + 2.4); p.closePath(); }), col, { lift: 0.8 }); K.leaf(hx - 1.6, hy - 1.8, 5, 1.9, tone(col, K.pal.shade, 0.35), 0.34); eye(K, hx + 1.8, hy - 0.6, 0.5); eye(K, hx + 5.6, hy + 0.4, 0.7); near();
  } },
  ente: { box: [-10, -11, 11, 4], tints: ['#d9d0c0', '#a4937f', '#b9b2a2'], draw(K, g, S, pose, col, v) {
    g.fillStyle = K.N(tone(K.pal.water2, '#ffffff', 0.55)); g.fill(P((p) => { p.moveTo(-9, 1); p.quadraticCurveTo(0, 3.4, 8, 0.6); p.quadraticCurveTo(0, 1.4, -9, 1); p.closePath(); })); if (pose === 3) { K.pc(P((p) => poly(p, [[-3, 0.4], [-0.6, -6.6], [3, 0.4]])), col, { lift: 0.8 }); return; }
    K.pc(P((p) => { p.moveTo(-7, -4.4); p.quadraticCurveTo(-3, -3, 2.6, -4.4); p.quadraticCurveTo(5, -1.4, 3, 0.8); p.lineTo(-4, 0.8); p.quadraticCurveTo(-6.4, -1, -7, -4.4); p.closePath(); }), col, { lift: 0.9 }); K.line([[2.4, -3.4], [3.4, -6.4]], 2, v ? col : '#6f8a7c'); K.pc(oval(3.8, -7, 1.9, 1.7), v ? col : '#5f7d70', { lift: 0.4 }); K.pc(P((p) => poly(p, [[5.2, -7.4], [8, -6.4], [5.2, -5.8]])), '#c9a05a', { lift: 0 }); eye(K, 4.2, -7.4, 0.4); K.leaf(-5, -2.6, 6, 0.1, tone(col, K.pal.shade, 0.18), 0.26);
  } },
  wolf: { box: [-18, -18, 18, 5], tints: ['#77747f', '#66636f'], draw(K, g, S, pose, col) {
    under(g, S, K.pal, 0, 11, 0.4); const near = legs(K, [-5.6, 5], -6, 1, col, pose, 3.4); K.pc(P((p) => { p.moveTo(-7, -10); p.quadraticCurveTo(-14, -9, -16, -3.4); p.quadraticCurveTo(-11, -4, -6.6, -6.6); p.closePath(); }), col, { lift: 0.8 });
    K.pc(P((p) => { p.moveTo(-8.4, -10); p.lineTo(-3, -11.4); p.lineTo(1, -12.4); p.lineTo(3, -11.8); p.lineTo(7, -13); p.lineTo(8, -6); p.quadraticCurveTo(0, -4, -8, -5); p.closePath(); }), col, { lift: 1.1 }); for (const d of [-0.4, 2.4]) K.pc(P((p) => poly(p, [[6 + d, -12.6], [6.8 + d, -16.4], [8.8 + d, -12.4]])), tone(col, K.pal.shade, 0.3), { lift: 0.3 }); K.pc(P((p) => poly(p, [[5, -13], [10.4, -13.2], [16.4, -9.4], [15.4, -7.6], [7, -7.6]])), col, { lift: 0.8 }); near(); g.fillStyle = LIGHT.flame; g.beginPath(); g.arc(11, -11, 0.95, 0, TAU); g.fill();
  } },
};
// Bild eines Tiers; hält fertige Bilder je Nacht, damit im Bildtakt keine Schlüssel gebaut werden
const ready = new Map();
function beast(kind, ep, night, pose, tint, small, flip) {
  const B = BEAST[kind], id = ((((Object.keys(BEAST).indexOf(kind) * 8 + pose) * 4 + tint) * 5 + small) * 2 + (flip ? 1 : 0)) * 2 + (night ? 1 : 0); let e = ready.get(id); if (e) return e;
  if (!mayBake() && pose) return ready.get(id - (pose * 4 * 5) * 4) ?? null;   // im nächsten Bild; bis dahin steht es still
  e = stamp(`${kind}${pose}${tint}${small}`, ep, night, flip ? [-B.box[2], B.box[1], -B.box[0], B.box[3]] : B.box, (K, g, S) => B.draw(K, g, S, pose, B.tints[tint % B.tints.length], small), { scale: 3, flip }); if (ready.size > 260) ready.clear(); ready.set(id, e); return e;
}

// ---------- Herden ----------
export const SPECIES = {
  langhals: { n: [2, 4], slot: 33, walk: 9, run: 46, shy: 74 }, eber: { n: [5, 7], row: 13, walk: 13, run: 66, shy: 80, owl: true }, bock: { n: [4, 6], slot: 24, walk: 12, run: 92, shy: 112 },
  schaf: { n: [5, 8], slot: 19, walk: 7, run: 46, shy: 62, dog: true }, gans: { n: [5, 6], row: 10.5, walk: 12, run: 42, shy: 50 }, storch: { n: [2, 3], slot: 24, walk: 8, run: 84, shy: 92, fly: true },
  fuchs: { n: [1, 1], slot: 1, walk: 17, run: 92, shy: 88, owl: true }, hund: { n: [1, 2], slot: 15, walk: 22, run: 64, shy: 0, tame: true }, ente: { n: [4, 6], row: 10, walk: 9, run: 36, shy: 66, water: true },
};
const RANGE = { stamm: (k, h) => (k === 9 ? 'eber' : k >= 10 ? 'bock' : h < 0.36 ? 'langhals' : h < 0.82 ? 'bock' : 'eber'), mittel: (k, h, town) => (town < 190 && h < 0.6 ? 'gans' : k === 9 ? (h < 0.5 ? 'storch' : null) : h < 0.6 ? 'schaf' : h < 0.86 ? 'storch' : 'gans'), neu: (k, h, town) => (town < 230 ? (h < 0.55 ? 'hund' : 'fuchs') : h < 0.62 ? 'fuchs' : null) };
export class Fauna {
  constructor(T) {
    this.T = T; this.herds = []; ready.clear(); const S = T.seed, g = 300, n = WORLD.size / g;
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) for (let q = 0; q < 6; q++) {
      const x = (i + 0.1 + hash2(S + 401, i * 9 + q, j) * 0.8) * g, y = (j + 0.1 + hash2(S + 402, i * 9 + q, j) * 0.8) * g, k = T.sheetAt(x, y), h = hash2(S + 403, i, j + q * 50), town = Math.min(...T.settlements.map((s) => Math.hypot(s.x - x, s.y - y) - TOWN_RADIUS[s.size]));
      const kind = k <= 1 ? (h < 0.4 ? 'ente' : null) : k >= 3 && k < 13 && hash2(S + 404, i, j) < 0.55 ? RANGE[T.epoch](k, h, town) : null; if (!kind || town < 84) continue;
      const sp = SPECIES[kind]; if (!this.ok(x, y, sp) || (sp.water && !this.ok(x + 40, y, sp)) || T.marks.some((m) => Math.hypot(m.x - x, m.y - y) < m.r + 26)) continue;
      const num = sp.n[0] + Math.floor(hash2(S + 405, i, j) * (sp.n[1] - sp.n[0] + 1)), id = this.herds.length;
      const H = { id, kind, sp, hx: x, hy: y, x, y, tx: x, ty: y, rest: 0, check: 0, turn: 0, mood: 'weide', all: [] };
      for (let m = 0; m < num; m++) { const a = m * 2.39996 + id, d = sp.slot ? sp.slot * Math.sqrt(m) : 0; H.all.push({ x: x + Math.cos(a) * d - (sp.row ?? 0) * m, y: y + Math.sin(a) * d * 0.7, ox: Math.cos(a) * d, oy: Math.sin(a) * d * 0.7, walk: 0, go: 0, flip: h < 0.5, small: kind === 'eber' ? (m > 1 ? 1 : 0) : kind === 'schaf' ? (m % 4 === 3 ? 3 : 0) : kind === 'bock' ? (m % 4 === 2 ? 2 : 0) : kind === 'ente' ? (m ? 1 : 0) : 0, tint: Math.floor(hash2(S + 406, id, m) * (kind === 'schaf' ? 2.12 : BEAST[kind].tints.length)), ph: hash2(S + 407, id, m) * 9, kind, up: 0 }); }
      if (sp.dog) H.all.push({ x: x + 40, y, ox: 0, oy: 0, walk: 0, go: 0, flip: false, small: 0, tint: 2, ph: 1, kind: 'hund', herder: true, up: 0 });
      H.n = H.all.length; this.herds.push(H); break;
    }
    this.share = new Share(this.herds);
    this.wolves = [];
  }
  ok(x, y, sp) { const T = this.T, k = T.sheetAt(x, y); if (x < 50 || y < 50 || x > WORLD.size - 50 || y > WORLD.size - 50) return false; if (sp.water) return k <= 1; return k >= 3 && !T.settlements.some((s) => Math.hypot(s.x - x, s.y - y) < TOWN_RADIUS[s.size] + 34) && !T.avoid.some((a) => Math.hypot(a.x - x, a.y - y) < a.r + 6) && T.roadDist(x, y) > 13; }
  // Fünfmal je Sekunde: Wer kommt, was ist passiert, wohin geht es?
  think(H, state, night, sp) {
    const now = land.now; let foe = null, d0 = 1e9; for (const c of state.cults) { if (!c.alive || c.leader.dead > 0) continue; const d = Math.hypot(c.leader.x - H.x, c.leader.y - H.y); if (d < d0) { d0 = d; foe = c; } }
    const alarm = alarmNear(H.x, H.y, 1.2), flee = (x, y, far) => { const a = Math.atan2(H.y - y, H.x - x); for (const q of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3]) for (const l of [far, far * 0.55]) { const X = H.x + Math.cos(a + q) * l, Y = H.y + Math.sin(a + q) * l; if (this.ok(X, Y, sp) && this.ok((X + H.x) / 2, (Y + H.y) / 2, { ...sp, water: sp.water })) { H.tx = X; H.ty = Y; H.mood = 'flucht'; H.rest = now + 5 + (H.id % 4); H.calm = now + 2.4; return true; } } return false; };
    if (alarm) { if (flee(alarm.x, alarm.y, 190)) return; }
    if (foe && !sp.water && (sp.tame || (foe.doctrine === 'wurzel' && foe.tier >= 1)) && d0 < 150) { const L = foe.leader, a = Math.atan2(H.y - L.y, H.x - L.x), X = L.x + Math.cos(a) * 58, Y = L.y + Math.sin(a) * 46; if (d0 > 70 && this.ok(X, Y, sp)) { H.tx = X; H.ty = Y; } H.mood = 'folgt'; H.rest = now + 3; H.look = L; return; }
    if (foe && d0 < sp.shy + (sp.slot ?? 8) && (H.mood !== 'flucht' || Math.hypot(H.tx - foe.leader.x, H.ty - foe.leader.y) < sp.shy)) { if (flee(foe.leader.x, foe.leader.y, 125)) return; }
    if (H.mood === 'flucht' && (now < H.calm || Math.hypot(H.tx - H.x, H.ty - H.y) > 6)) return;
    // Herdensegen: Tiere kommen zum gesegneten Ort und bleiben am Rand
    if (!sp.water) for (const s of state.settlements) if (hasBounty(state, s) && Math.hypot(s.x - H.x, s.y - H.y) < 430) { const a = Math.atan2(H.y - s.y, H.x - s.x); for (const q of [0, 0.35, -0.35, 0.7, -0.7, 1.1, -1.1, 1.6, -1.6]) { const X = s.x + Math.cos(a + q) * (TOWN_RADIUS[s.size] + 72), Y = s.y + Math.sin(a + q) * (TOWN_RADIUS[s.size] + 64); if (this.ok(X, Y, sp)) { H.tx = X; H.ty = Y; H.mood = 'fest'; H.rest = now + 6; return; } } }
    if (night > 0.6 && !sp.owl) { H.mood = 'schlaf'; if (Math.hypot(H.tx - H.x, H.ty - H.y) < 4) return; }
    else if (sp.owl && night < 0.3 && !sp.row) { H.mood = 'schlaf'; return; }
    else H.mood = 'weide';
    if (now < H.rest || land.calm) return; H.rest = now + 7 + hash2(H.id, H.turn, 3) * 11; H.turn++;
    for (let q = 0; q < 4; q++) { const a = hash2(H.id + 77, H.turn, q) * TAU, d = 30 + hash2(H.id + 78, H.turn, q) * 85, X = H.hx + Math.cos(a) * d, Y = H.hy + Math.sin(a) * d * 0.8; if (this.ok(X, Y, sp) && this.ok((X + H.x) / 2, (Y + H.y) / 2, sp)) { H.tx = X; H.ty = Y; return; } }
  }
  step(H, state, dt, night) {
    const now = land.now, sp = H.sp; if (now > H.check || now < H.check - 1) { H.check = now + 0.2; this.think(H, state, night, sp); }
    const run = H.mood === 'flucht', v = run ? sp.run : H.mood === 'folgt' ? sp.walk * 2.2 : H.mood === 'fest' ? sp.walk * 3.2 : sp.walk, dx = H.tx - H.x, dy = H.ty - H.y, d = Math.hypot(dx, dy); if (d > 0.5) { const s = Math.min(d, v * dt); H.x += (dx / d) * s; H.y += (dy / d) * s; }
    const tight = land.snow > 0.5 ? 0.62 : run ? 1.35 : 1; let prev = null;
    for (const m of H.all) {
      let gx = H.x + m.ox * tight, gy = H.y + m.oy * tight, speed = v * 1.25;
      if (m.herder) { const a = land.calm ? 0 : now * (run ? 1.6 : 0.5); gx = H.x + Math.cos(a) * (H.mood === 'schlaf' ? 30 : 52); gy = H.y + Math.sin(a) * 34; speed = run ? 90 : 34; } else if (sp.row && prev) { const l = Math.hypot(prev.x - m.x, prev.y - m.y) || 1, gap = sp.row * (prev.small || !m.small ? 1 : 1.5); gx = l > gap ? prev.x - ((prev.x - m.x) / l) * gap : m.x; gy = l > gap ? prev.y - ((prev.y - m.y) / l) * gap : m.y; speed = v * 1.6; } else if (sp.row) { gx = H.x; gy = H.y; speed = v; }
      const ex = gx - m.x, ey = gy - m.y, e = Math.hypot(ex, ey); prev = m; const go = e > (m.walk > 0 ? 0.6 : 3.4); m.walk = go ? 1 : 0;
      if (go) { const s = Math.min(e, speed * dt); m.x += (ex / e) * s; m.y += (ey / e) * s; m.go += s; if (Math.abs(ex) > 0.8) m.flip = ex < 0; } else if (H.mood === 'folgt' && H.look) m.flip = H.look.x < m.x;
      const up = sp.fly && run && go ? 1 : 0; m.up += (up - m.up) * Math.min(1, dt * 3); m.run = run;
    }
  }
  pose(m, H, night) { const now = land.now; if (m.up > 0.25) return 5 + (Math.floor(now * 6 + m.ph) & 1); if (m.walk) return 1 + (Math.floor(m.go / (m.run ? 9 : 4.2)) & 1); if (H.mood === 'schlaf') return 4; if (H.mood === 'folgt') return m.kind === 'hund' ? 1 + (Math.floor(now * 5) & 1) * 0 : 0; const q = (now * 0.11 + m.ph) % 1; return q < (H.sp.water ? 0.14 : 0.62) ? 3 : 0; }
  draw(c, state, info, dt) {
    const { view: v, night, epoch: ep } = info, n = night > 0.5, list = (this.list ??= []), most = info.lowFx ? 10 : MAX_ANIMALS; list.length = 0;
    const call = state.settlements.filter((s) => hasBounty(state, s) && inBox(v, s.x, s.y, 60)), far = call.length ? 420 : 90;   // zum gesegneten Ort kommen alle Herden der Gegend, auch von außerhalb des Bildes
    const seen = (H) => { let k = 0; for (const m of H.all) if (inBox(v, m.x, m.y, -62)) k++; return k; };   // wirklich zu sehen; am Rand wird weiter gezeichnet
    for (const H of this.share.groups(info, most, (H) => inBox(v, H.x, H.y, far), seen, (H) => call.some((s) => Math.hypot(s.x - H.x, s.y - H.y) < 430))) {
      if (land.now - (H.at ?? -9) > 0.5) H.mood = 'weide'; H.at = land.now; this.step(H, state, dt, night); for (const m of H.all) if (inBox(v, m.x, m.y, -30)) { m.pose = this.pose(m, H, night); m.on = H.on; list.push(m); }
    }
    this.prowl(state, info, dt, list); list.sort((a, b) => a.y - b.y);
    for (const m of list) { const e = beast(m.kind, ep, n, m.pose, m.tint, m.small, m.flip); if (!e) continue; c.globalAlpha = m.on; e.put(c, m.x, m.y - m.up * 30); c.globalAlpha = 1; if (m.kind === 'wolf') { c.globalCompositeOperation = 'lighter'; glow(c, m.x + (m.flip ? -11 : 11), m.y - 11, 6, LIGHT.flame, 0.85); c.globalCompositeOperation = 'source-over'; } }
  }
  // Wolfswinter: In der Nacht schleichen Wölfe um jeden Ort, in dem kein Feuer brennt
  prowl(state, info, dt, list) {
    if (!(state.winter > state.time) || info.night < 0.45) return; let k = 0;
    for (const s of state.settlements) {
      if (k >= 9 || !inBox(info.view, s.x, s.y, 60) || state.cults.some((c) => c.alive && isLit(state, s, c.id))) continue;
      const rim = Math.max(TOWN_RADIUS[s.size] + 58, info.renderer.territory.look(state, s, info.renderer.t).r + 17);
      for (let i = 0; i < 3; i++) { const w = (this.wolves[k] ??= { kind: 'wolf', small: 0, up: 0, go: 0, on: 1 }); k++; const dir = s.id & 1 ? 1 : -1, a = s.id * 2 + land.now * 0.075 * dir + i * 0.3, R = rim + (i % 2) * 11 + Math.sin(land.now * 0.4 + i + s.id) * 6, x = s.x + Math.cos(a) * R, y = s.y + Math.sin(a) * R * 0.94 + 6; if (this.T.sheetAt(x, y) < 3) continue; w.x = x; w.y = y; w.flip = -Math.sin(a) * dir < 0; w.pose = 1 + (Math.floor(land.now * 3 + i) & 1); w.tint = i & 1; list.push(w); }
    }
  }
}

// ---------- Straßenverkehr ----------
const DIRS = 16, CAR = [['#a98f86', 13, 6.4], ['#8a949e', 13, 6.4], ['#d8cdb4', 12, 6.4], ['#b7b39e', 17, 7.2], ['#cfa974', 23, 7.8]];
// Auto als Faltschachtel in sechzehn Richtungen: Boden, Karosse, Scheiben, Dach
const car = (night, v, dir) => stamp(`auto${v}.${dir}`, 'neu', night, [-15, -18, 15, 14], (K, g, S) => {
  const a = (dir / DIRS) * TAU, c = Math.cos(a), s = Math.sin(a), [col, L, W] = CAR[v], at = (u, w, h) => [c * u - s * w, s * u + c * w - h], box = (u0, u1, w, h) => P((p) => poly(p, [at(u0, -w, h), at(u1, -w, h), at(u1, w, h), at(u0, w, h)])), l = L / 2, w = W / 2, big = v > 2;
  g.save(); g.translate(1.6, 2.4); g.fillStyle = rgba(K.pal.shade, 0.4); g.fill(box(-l, l, w, 0)); g.restore(); for (let h = 0; h < 2.4; h += 0.6) { g.fillStyle = K.N(tone(col, K.pal.shade, 0.5)); g.fill(box(-l, l, w, h)); }
  K.pc(box(-l, l, w, 2.4), col, { lift: 0, edge: 0.4 }); const [b, f, H] = big ? [-l + 0.6, l - 1.6, 6] : [-l * 0.62, l * 0.4, 5]; for (let h = 2.6; h < H; h += 0.6) { g.fillStyle = night ? tone('#ffe3a0', K.pal.night, 0.25) : K.N('#46505e'); g.fill(box(b, f, w * 0.84, h)); }
  K.pc(box(b + 0.5, f - (big ? 0 : 1), w * 0.8, H), tone(col, '#ffffff', 0.3), { lift: 0.4, edge: 0.35 }); if (v === 4) for (const u of [-6, 0, 6]) { g.fillStyle = K.N(tone(col, K.pal.shade, 0.2)); g.fill(box(u - 1.4, u + 1.4, w * 0.4, H)); }
  g.fillStyle = night ? '#fff3c4' : '#fbf6e4'; for (const d of [-1, 1]) g.fill(oval(...at(l - 0.3, d * w * 0.62, 1.6), 0.9)); g.fillStyle = night ? '#d9694a' : '#a8604c'; for (const d of [-1, 1]) g.fill(oval(...at(-l + 0.2, d * w * 0.62, 1.6), 0.7));
}, { scale: 2.6 });
const beam = (dir) => stamp(`scheinwerfer${dir}`, 'neu', true, [-34, -34, 34, 34], (K, g) => { g.rotate((dir / DIRS) * TAU); const q = g.createLinearGradient(4, 0, 34, 0); q.addColorStop(0, 'rgba(255,240,190,0.75)'); q.addColorStop(1, 'rgba(255,240,190,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(5, -2.6); g.lineTo(33, -9); g.lineTo(33, 9); g.lineTo(5, 2.6); g.fill(); }, { scale: 1.2 });
const cart = (night, v, f, flip) => stamp(`karren${v}${f}`, 'mittel', night, flip ? [-28, -26, 26, 7] : [-26, -26, 28, 7], (K, g, S) => {
  const { M } = K, ox = ['#a48c78', '#8b7d78'][v % 2]; under(g, S, K.pal, -8, 15); under(g, S, K.pal, 15, 9);
  const near = legs(K, [10.6, 18.6], -5, 1.1, ox, f + 1, 2); K.pc(P((p) => { p.moveTo(8, -6); p.quadraticCurveTo(8, -12.6, 14, -12); p.quadraticCurveTo(19, -13, 21, -10); p.lineTo(20.4, -4.6); p.quadraticCurveTo(14, -3, 8.6, -4.4); p.closePath(); }), ox, { lift: 1.1 }); K.pc(P((p) => poly(p, [[20, -11], [24.4, -9.6], [25.6, -5.4], [22, -5]])), tone(ox, '#fff8e8', 0.2), { lift: 0.7 }); eye(K, 22.8, -8.4, 0.5); near(); K.line([[-2, -5], [10, -8.6]], 1.1, M.wood);
  K.pc(P((p) => poly(p, [[-21, -10], [-1, -10], [-2.4, -4], [-19.6, -4]])), M.wood, { lift: 1.2, tex: K.tex(0.3) });
  if (v % 3 === 0) { K.pc(P((p) => { p.moveTo(-20.4, -9.6); p.bezierCurveTo(-21, -24, -2, -24, -1.6, -9.6); p.closePath(); }), M.sheet, { lift: 1.4, tex: K.tex(0.3) }); g.strokeStyle = rgba(K.pal.shade, 0.28); g.lineWidth = 0.8; for (const x of [-15, -11, -7]) { g.beginPath(); g.moveTo(x, -9.8); g.quadraticCurveTo(x - 0.4, -19, x + 0.4, -20.4); g.stroke(); } } else if (v % 3 === 1) { for (const [x, y] of [[-16.6, -10], [-10.8, -10], [-5, -10], [-13.6, -15], [-7.8, -15]]) K.pc(oval(x, y - 2.4, 3, 3), '#b99a72', { lift: 0.8 }); } else for (const [x, y] of [[-15.6, -10], [-9.6, -10.6], [-4.4, -10]]) for (const a of [-2, -1.5, -1.1]) K.leaf(x, y + 1, 9, a, '#cfb879', 0.24);
  for (const x of [-15.6, -5.4]) { K.pc(oval(x, -2.6, 3.7), M.wood, { lift: 0.8 }); K.pc(oval(x, -2.6, 2.4), M.roof2, { lift: 0 }); const a = f * 0.6; K.line([[x - Math.cos(a) * 2.6, -2.6 - Math.sin(a) * 2.6], [x + Math.cos(a) * 2.6, -2.6 + Math.sin(a) * 2.6]], 0.8, M.wood); }
}, { flip });
const pack = (night, v, f, flip) => stamp(`lasttier${v}${f}`, 'stamm', night, flip ? [-20, -24, 16, 6] : [-16, -24, 20, 6], (K, g, S) => { BEAST.bock.draw(K, g, S, f + 1, BEAST.bock.tints[v % 3], 0); for (const [x, y, c] of [[-3.4, -10, '#cbb592'], [2.6, -10.4, '#b79a78']]) K.pc(P((p) => { p.moveTo(x - 3.4, y - 3); p.quadraticCurveTo(x - 4.4, y + 4.4, x, y + 4.6); p.quadraticCurveTo(x + 4.4, y + 4.4, x + 3.4, y - 3); p.closePath(); }), c, { lift: 1 }); K.pc(rect(-6, -14.6, 11, 3.6), '#8f7660', { lift: 1 }); }, { flip });

const SPEED = { stamm: 12, mittel: 14, neu: 36 }, GAP = { stamm: 17, mittel: 40, neu: 25 };
export class Traffic {
  constructor(T) {
    this.T = T; this.roads = T.roads.list.map((r) => { const cum = [0]; for (let k = 1; k < r.pts.length; k++) cum.push(cum[k - 1] + Math.hypot(r.pts[k][0] - r.pts[k - 1][0], r.pts[k][1] - r.pts[k - 1][1]));
      const len = cum.at(-1), a = TOWN_RADIUS[T.settlements[r.a]?.size ?? 1] + 14, b = len - TOWN_RADIUS[T.settlements[r.b]?.size ?? 1] - 14, mid = r.pts.reduce((m, q, k) => (Math.hypot(q[0] - r.cutAt.x, q[1] - r.cutAt.y) < m[0] ? [Math.hypot(q[0] - r.cutAt.x, q[1] - r.cutAt.y), cum[k]] : m), [1e9, len / 2])[1];
      const n = b - a < 60 ? 0 : Math.min(T.epoch === 'mittel' ? 4 : 6, 2 + Math.floor((b - a) / (T.epoch === 'mittel' ? 140 : 90))), all = Array.from({ length: n }, (_, k) => ({ s: a + ((k + 0.3 + hash2(T.seed + 501, r.id, k) * 0.5) / n) * (b - a), dir: k % 2 ? 1 : -1, k, v: hash2(T.seed + 502, r.id, k), wait: 0, go: 0, a: 0 }));
      return { r, cum, len, a, b, mid, all }; });
    this.net = new Map(); this.look = -9; this.at = { x: 0, y: 0, dx: 1, dy: 0 };
    // Rang: erst auf jeder Straße der erste Wagen, dann der zweite
    for (const R of this.roads) for (const o of R.all) { const p = this.place(R, o.s); o.x = p.x; o.y = p.y; o.rank = o.k; } this.share = new Share(this.roads.flatMap((R) => R.all));
  }
  place(R, s) { const { cum, r } = R; let k = Math.min(cum.length - 2, Math.max(0, Math.floor((s / R.len) * (cum.length - 1)))); while (k > 0 && cum[k] > s) k--; while (k < cum.length - 2 && cum[k + 1] < s) k++; const u = clamp01((s - cum[k]) / (cum[k + 1] - cum[k] || 1)), p = r.pts[k], q = r.pts[k + 1], l = cum[k + 1] - cum[k] || 1, o = this.at; o.x = p[0] + (q[0] - p[0]) * u; o.y = p[1] + (q[1] - p[1]) * u; o.dx = (q[0] - p[0]) / l; o.dy = (q[1] - p[1]) / l; return o; }
  draw(c, state, info, dt) {
    const { view: v, night, epoch: ep, t } = info, n = night > 0.5, now = info.t; if (now - this.look > 0.6 || now < this.look) { this.look = now; this.net.clear(); for (const q of state.cults) for (const e of netRoads(state, q)) if (!this.net.has(e.id)) this.net.set(e.id, q); this.raw = new Map((state.roads ?? []).map((q) => [q.id, q])); this.order = [...this.roads].sort((a, b) => !!roadCut(state, this.raw.get(b.r.id)) - !!roadCut(state, this.raw.get(a.r.id))); }   // der Stau vor einer Absperrung geht vor
    const dark = night > 0.5 ? { stamm: 0.15, mittel: 0.4, neu: 0.75 }[ep] : 1, speed = SPEED[ep] * (1 - land.snow * 0.35), list = (this.list ??= []); list.length = 0; let left = info.lowFx ? 7 : MAX_CARS; this.share.frame(info, left);
    for (const R of this.order) {
      const { r } = R; if (r.x1 < v.x0 || r.x0 > v.x1 || r.y1 < v.y0 || r.y0 > v.y1 || !R.all.length) continue;
      const cut = roadCut(state, this.raw?.get(r.id)), A = state.settlements[r.a], B = state.settlements[r.b], busy = cut ? 1 : clamp01(((A?.pop ?? 40) + (B?.pop ?? 40)) / 190 + 0.16) * dark, live = Math.max(cut ? 4 : 1, Math.round(R.all.length * busy));
      for (const o of R.all) {
        const on = left > 0 && (cut || this.share.has(o)); if (!on && o.a < 0.06) { o.a = 0; continue; }
        // Vorausfahrender und Absperrung begrenzen den Weg
        let lim = 1e9; for (const q of R.all) if (q !== o && q.dir === o.dir && q.a > 0.1) { const d = (q.s - o.s) * o.dir; if (d > 0) lim = Math.min(lim, d - GAP[ep]); } if (cut) { const d = (R.mid - o.s) * o.dir; if (d > 0) lim = Math.min(lim, d - (ep === 'mittel' ? 46 : 36)); }
        const stay = o.wait > 0, move = stay || land.calm ? 0 : Math.min(speed * (0.8 + o.v * 0.4) * dt, Math.max(0, lim)); o.s += move * o.dir; o.go += move; o.still = !stay && move < speed * dt * 0.2;
        if ((o.dir > 0 && o.s > R.b) || (o.dir < 0 && o.s < R.a)) { o.dir *= -1; o.wait = 2 + o.v * 7; o.s = o.dir > 0 ? R.a : R.b; }
        if (stay && (o.k < live || o.a > 0)) o.wait -= dt; if (o.k >= live && stay) o.wait = Math.max(o.wait, 0.5);
        const p = this.place(R, o.s), under = state.kraftorte.some((k) => (k.x - p.x) ** 2 + (k.y - p.y) ** 2 < 1500);   // am Kraftort geht es unter dem Papier hindurch
        o.a += ((o.wait > 0 || under || !on ? 0 : 1) - o.a) * Math.min(1, dt * (under ? 9 : 4)); if (o.a < 0.06) continue;
        const side = ep === 'neu' ? 3 : 1.6, x = p.x - p.dy * o.dir * side, y = p.y + p.dx * o.dir * side; if (!inBox(v, x, y, -40)) continue; left--; o.x = x; o.y = y; o.ang = Math.atan2(p.dy * o.dir, p.dx * o.dir); o.cult = this.net.get(r.id) ?? null; list.push(o);
      }
    }
    list.sort((a, b) => a.y - b.y);
    if (n && ep === 'neu') { c.globalCompositeOperation = 'lighter'; for (const o of list) { c.globalAlpha = o.a * 0.7; beam(mod(Math.round((o.ang / TAU) * DIRS), DIRS)).put(c, o.x, o.y - 1); } c.globalCompositeOperation = 'source-over'; }
    for (const o of list) {
      c.globalAlpha = o.a; const flip = Math.cos(o.ang) < 0, f = Math.floor(o.go / 5) & 1; let top = 0;
      if (ep === 'neu') { car(n, Math.floor(o.v * 5.2) % 5, mod(Math.round((o.ang / TAU) * DIRS), DIRS)).put(c, o.x, o.y); top = 8; if (o.still && info.level === 'nah' && Math.sin(t * 4 + o.k * 2) > 0.5) honk(c, o.x, o.y - 11, info.pal); }
      else if (ep === 'mittel' && o.v < 0.62) { cart(n, Math.floor(o.v * 97), o.still ? 0 : f, flip).put(c, o.x, o.y + 3); top = 23; if (n) { c.globalCompositeOperation = 'lighter'; glow(c, o.x, o.y - 9, 15, LIGHT.flame, 0.7 * o.a); c.globalCompositeOperation = 'source-over'; c.globalAlpha = o.a; } }
      else { const pose = o.still ? (o.k & 1 ? 'sit' : 'stand') : 'carry', guide = ep === 'stamm' && o.v < 0.5; if (guide) pack(n, Math.floor(o.v * 97), o.still ? 0 : f, flip).put(c, o.x - (flip ? -15 : 15), o.y + 2); figureSprite(ep, 5 * o.k + (o.k % 5), guide && !o.still ? 'walk' : pose, folkFrame(guide && !o.still ? 'walk' : pose, t, o.k), null, n, 3).put(c, o.x, o.y - 5, 0.95, flip); top = 18; }
      // Auf Straßen des Pilgernetzes fährt der Wimpel des Kults mit
      if (o.cult && info.level !== 'weit') { const L = cultLight(o.cult.color), X = o.x - (flip ? -5 : 5) * (ep === 'mittel' ? 1.6 : 0.6), Y = o.y - top, d = flip ? 1 : -1, w = Math.sin(t * 5 + o.k) * 0.9; c.strokeStyle = info.pal.shade; c.lineWidth = 1; c.beginPath(); c.moveTo(X, Y + 9); c.lineTo(X, Y - 3); c.stroke(); c.fillStyle = L.deep; c.strokeStyle = L.core; c.lineWidth = 0.6; c.beginPath(); c.moveTo(X, Y - 3); c.lineTo(X + d * 7, Y - 0.6 + w); c.lineTo(X, Y + 2); c.closePath(); c.fill(); c.stroke(); }
    }
    c.globalAlpha = 1;
  }
}
const honk = (c, x, y, pal) => { c.strokeStyle = pal.paper; c.lineWidth = 1.2; c.lineCap = 'round'; c.beginPath(); for (const a of [-2.2, -1.57, -0.94]) { c.moveTo(x + Math.cos(a) * 3, y + Math.sin(a) * 3); c.lineTo(x + Math.cos(a) * 6.4, y + Math.sin(a) * 6.4); } c.stroke(); };

// ---------- Boote ----------
const hull = (K, pts, col) => { const p = P(pts); K.pc(p, col, { lift: 1.6, tex: K.tex(0.3) }); K.tint(p, 0, -6, 0, 5, [[0, '#fffdf0', 0.2], [0.5, '#fffdf0', 0], [1, K.pal.shade, 0.4]]); };
const foamLine = (K, a, b) => { K.g.fillStyle = K.N(tone(K.pal.water2, '#ffffff', 0.7)); K.g.fill(P((p) => { p.moveTo(a, 3.4); const n = Math.round((b - a) / 6); for (let k = 0; k < n; k++) p.quadraticCurveTo(a + ((k + 0.5) * (b - a)) / n, 1.4, a + ((k + 1) * (b - a)) / n, 3.4); p.quadraticCurveTo((a + b) / 2, 6.6, a, 3.4); p.closePath(); })); };
const crew = (K, form, pose, x, y, k = 0.8) => figureSprite(K.ep, form, pose, 0, null, K.night, 4).put(K.g, x, y, k);
const BOAT = {
  einbaum(K, f) { crew(K, 'mann', 'sit', -7, -7.6); crew(K, 'kind', 'sit', 5, -7); hull(K, (p) => { p.moveTo(-23, -5.6); p.quadraticCurveTo(-20, 4, -11, 4.4); p.lineTo(14, 4.4); p.quadraticCurveTo(22, 3.4, 27, -8); p.quadraticCurveTo(14, -1.4, 0, -1.6); p.quadraticCurveTo(-14, -1.6, -23, -5.6); p.closePath(); }, K.M.wood); for (const x of [-14, -2, 10]) K.line([[x, -0.6], [x + 0.6, 3]], 0.7, K.M.roof2); const d = f ? 5 : -4; K.line([[-5, -13], [-6 + d, 4]], 1.1, K.M.roof2); K.pc(oval(-6 + d, 5, 1.6, 2.6), K.M.roof2, { lift: 0.4 }); foamLine(K, -19, 21); return { mast: [24, -8] }; },
  floss(K, f) { for (let k = 0; k < 5; k++) K.pc(rect(-20, -1.6 + k * 1.5, 40, 1.8), k % 2 ? K.M.wood : tone(K.M.wood, '#fff8e8', 0.2), { lift: 0.5 }); K.line([[-12, -1], [-12, -15]], 1.1, K.M.wood); K.line([[2, -1], [2, -15]], 1.1, K.M.wood); K.line([[-12, -14], [2, -14]], 0.8, K.M.roof2); for (const x of [-10, -6.4, -2.8, 0.6]) K.leaf(x, -13.6, 6, 1.57, '#b9c4c4', 0.26); crew(K, 'arbeiter', f ? 'hoe' : 'stand', 12, -7.4); foamLine(K, -21, 21); return { mast: [-12, -15] }; },
  kahn(K, f, reef) { const { M, g } = K; crew(K, 'mann', 'sit', -14, -8); K.line([[2, 0], [2, -40]], 1.6, M.wood); if (reef) { K.line([[2, -36], [17, -13]], 1.2, M.wood); K.pc(P((p) => { p.moveTo(3, -36); for (let k = 0; k < 5; k++) p.quadraticCurveTo(8 + k * 2.6, -31 + k * 4.4, 5.4 + k * 2.9, -29.4 + k * 4.4); p.lineTo(15, -12); p.closePath(); }), M.sheet, { lift: 1 }); } else { const b = f ? 21 : 18, s = P((p) => { p.moveTo(3, -39); p.quadraticCurveTo(b, -30, b + 1.4, -14); p.quadraticCurveTo(12, -8.4, 3, -9); p.closePath(); }); K.pc(s, '#f3ead6', { lift: 1.8, tex: K.tex(0.3) }); K.tint(s, 3, 0, 22, 0, [[0, K.pal.shade, 0.24], [0.4, '#fffdf0', 0.2], [1, K.pal.shade, 0.14]]); g.strokeStyle = rgba(K.pal.shade, 0.3); g.lineWidth = 0.7; for (const u of [-30, -21, -14]) { g.beginPath(); g.moveTo(3, u); g.quadraticCurveTo(12, u + 1.6, b - 1, u + 5); g.stroke(); } K.pc(P((p) => poly(p, [[7, -26], [12, -25], [11.4, -20], [6.6, -21]])), '#d9c3a0', { lift: 0.5 }); K.pc(P((p) => poly(p, [[1, -33], [1, -9], [-11, -9]])), '#e8ddc6', { lift: 1.2 }); }
    hull(K, (p) => { p.moveTo(-23, -8); p.quadraticCurveTo(-21, 3.4, -13, 4.4); p.lineTo(13, 4.4); p.quadraticCurveTo(22, 3, 26, -9); p.quadraticCurveTo(12, -3.6, 0, -4); p.quadraticCurveTo(-12, -4, -23, -8); p.closePath(); }, M.wood); K.line([[-21, -3.4], [0, 0], [23, -4]], 1, M.gold); foamLine(K, -18, 21); return { mast: [2, -40] }; },
  fischer(K, f) { crew(K, 'alt', 'sit', -4, -8); K.line([[-1, -12], [15, -22 + f * 2]], 0.8, K.M.wood); K.line([[15, -22 + f * 2], [18, 2]], 0.35, K.M.dark); for (const x of [-15, -11]) K.pc(oval(x, -5.6, 3, 2.4), K.M.roof2, { lift: 0.8 }); hull(K, (p) => { p.moveTo(-20, -6.6); p.quadraticCurveTo(-18, 3.6, -11, 4.2); p.lineTo(9, 4.2); p.quadraticCurveTo(17, 3, 19, -7.4); p.quadraticCurveTo(8, -2.6, -2, -2.8); p.quadraticCurveTo(-12, -2.8, -20, -6.6); p.closePath(); }, tone(K.M.wood, '#8fa0a8', 0.35)); foamLine(K, -17, 15); return { mast: [-18, -8] }; },
  faehre(K) { const { M } = K; K.box(-10, -4, 13, 13, 5, { front: '#f3f1ea', top: M.stone, cast: false }); pane(K, rect(-15.4, -14.6, 11, 4)); K.box(-10, -17, 7, 5, 3, { front: M.wall, cast: false }); for (const [x, c] of [[4, '#a98f86'], [14, '#8a949e']]) { K.pc(P((p) => poly(p, [[x - 4.6, -4], [x - 4.6, -7], [x - 2.4, -9.6], [x + 2, -9.6], [x + 3.6, -7], [x + 4.6, -4]])), c, { lift: 0.8 }); K.g.fillStyle = K.N('#46505e'); K.g.fillRect(x - 1.8, -8.8, 3.4, 1.8); } hull(K, (p) => { p.moveTo(-27, -4.6); p.lineTo(-23, 4.4); p.lineTo(22, 4.4); p.lineTo(28, -5.6); p.lineTo(24, -4); p.closePath(); }, '#8d929c'); K.line([[-25, -1.2], [25, -1.2]], 1.6, '#f3f1ea'); K.line([[26, -5], [30, -10]], 1.6, M.stone); foamLine(K, -23, 23); return { mast: [-9, -23] }; },
  ausflug(K) { const { M, g } = K; K.pc(rect(-17, -15, 32, 9), '#f6f4ee', { lift: 1.2 }); pane(K, P((p) => { for (let k = 0; k < 6; k++) p.rect(-15 + k * 5, -13, 3.4, 4); })); K.pc(rect(-19, -17, 36, 2.6), M.sheet2, { lift: 1 }); for (const x of [-13, -5, 3, 10]) crew(K, ['frau', 'mann', 'alt', 'kind'][(x + 13) % 4], x === 3 ? 'wave' : 'stand', x, -21.6, 0.55); K.pc(P((p) => { p.moveTo(-18, -27); for (let k = 0; k < 6; k++) { p.lineTo(-18 + k * 6, -27); } p.lineTo(16, -27); p.lineTo(15, -30.4); p.lineTo(-17, -30.4); p.closePath(); }), '#e3dccb', { lift: 1.2 }); for (const x of [-16, 14]) K.line([[x, -16], [x, -28]], 0.8, M.stone); hull(K, (p) => { p.moveTo(-24, -7); p.quadraticCurveTo(-23, 3, -17, 4.4); p.lineTo(17, 4.4); p.quadraticCurveTo(24, 2, 28, -8.6); p.closePath(); }, '#6f7f8d'); g.fillStyle = K.N('#f6f4ee'); g.fillRect(-22, -5.4, 46, 1.2); foamLine(K, -20, 22); return { mast: [14, -30] }; },
  schwan(K, f) { crew(K, 'frau', 'sit', -4, -8, 0.66); crew(K, 'mann', f ? 'wave' : 'sit', 2.6, -7.6, 0.66); const w = '#fbf9f3'; hull(K, (p) => { p.moveTo(-16, -9); p.quadraticCurveTo(-14, 4, -7, 4.4); p.lineTo(8, 4.4); p.quadraticCurveTo(14, 3, 14, -5); p.quadraticCurveTo(4, -2.4, -4, -3.4); p.quadraticCurveTo(-11, -4, -16, -9); p.closePath(); }, w); K.g.lineCap = 'round'; for (const [c, l] of [[tone(w, K.pal.shade, 0.4), 4.8], [w, 3.7]]) { K.g.strokeStyle = K.N(c); K.g.lineWidth = l; K.g.beginPath(); K.g.moveTo(10.4, -3); K.g.bezierCurveTo(20, -8, 7, -16, 12.6, -21.4); K.g.stroke(); } K.pc(oval(13.6, -22, 2.8, 2.3), w, { lift: 0.5 }); K.pc(P((p) => poly(p, [[15.6, -23], [20.4, -21], [15.6, -20.2]])), '#c98f5a', { lift: 0 }); eye(K, 14.4, -22.6, 0.5); K.leaf(-14, -6, 15, 0.16, '#e9e4d8', 0.24); foamLine(K, -14, 13); return { mast: [-15, -10] }; },
};
const boatArt = (ep, night, kind, f, flip, reef) => stamp(`boot${kind}${f}${reef ? 'r' : ''}`, ep, night, flip ? [-32, -46, 32, 10] : [-32, -46, 32, 10], (K) => { BOAT[kind](K, f, reef); }, { flip });
const MAST = { einbaum: [24, -8], floss: [-12, -15], kahn: [2, -40], fischer: [-18, -8], faehre: [-9, -23], ausflug: [14, -30], schwan: [-15, -10] };
const wake = (ep, night, dir) => stamp(`kielwasser${dir}`, ep, night, [-46, -46, 46, 46], (K, g) => { g.rotate((dir / DIRS) * TAU); g.lineCap = 'round'; const c = K.N(tone(K.pal.water2, '#ffffff', 0.6)); for (const d of [-1, 1]) for (let k = 0; k < 4; k++) { g.strokeStyle = rgba(c, 0.75 - k * 0.17); g.lineWidth = 2.2 - k * 0.35; g.beginPath(); g.moveTo(-12 - k * 8, d * (3 + k * 2.6)); g.quadraticCurveTo(-18 - k * 8, d * (4 + k * 3.4), -21 - k * 8, d * (8 + k * 3.6)); g.stroke(); } }, { scale: 1.5 });
const FLEET = { stamm: ['einbaum', 'floss', 'einbaum'], mittel: ['kahn', 'fischer', 'kahn'], neu: ['faehre', 'ausflug', 'schwan', 'ausflug'] }, KNOTS = { einbaum: 10, floss: 4, kahn: 13, fischer: 3, faehre: 15, ausflug: 12, schwan: 6 };
export class Fleet {
  // Rundkurse auf jedem größeren Gewässer: von einem Punkt mit viel freiem Wasser aus in alle Richtungen bis kurz vors Ufer
  constructor(T) {
    this.T = T; this.loops = []; const S = T.seed, spots = [], N = 24, wet = (x, y) => x > 60 && y > 60 && x < WORLD.size - 60 && y < WORLD.size - 60 && T.field.at(T.field.e, x, y) < 0.392;
    for (let j = 0; j < 30; j++) for (let i = 0; i < 30; i++) { const x = (i + 0.2 + hash2(S + 601, i, j) * 0.6) * 100, y = (j + 0.2 + hash2(S + 602, i, j) * 0.6) * 100; if (!wet(x, y)) continue; const rays = Array.from({ length: N }, (_, k) => { const a = (k / N) * TAU; let d = 0; while (d < 270 && wet(x + Math.cos(a) * d, y + Math.sin(a) * d)) d += 12; return d; }), low = Math.min(...rays); if (low > 42) spots.push({ x, y, rays, low, sum: rays.reduce((p, q) => p + q, 0) }); }
    spots.sort((a, b) => b.sum - a.sum);
    for (const q of spots) {
      if (this.loops.length > 13 || this.loops.some((l) => Math.hypot(l.x - q.x, l.y - q.y) < 380)) continue; const r = q.rays.map((d, k) => Math.min(d, q.rays[(k + 1) % N], q.rays[(k + N - 1) % N]) * 0.7), id = this.loops.length, bridge = T.roads.list.some((o) => o.spans.length && o.spans.some(([a, b]) => o.pts.slice(a, b + 1).some(([x, y]) => { const a = mod(Math.atan2(y - q.y, x - q.x), TAU), d = Math.hypot(x - q.x, y - q.y); return d < r[Math.round((a / TAU) * N) % N] + 26; })));
      const list = FLEET[T.epoch], size = r.reduce((a, b) => a + b, 0) / N, num = bridge ? 1 : Math.min(3, 1 + Math.floor(size / 62)); let port = null, pd = 620; for (const s of T.settlements) { const d = Math.hypot(s.x - q.x, s.y - q.y) - size; if (d < pd) { pd = d; port = s.id; } }
      this.loops.push({ x: q.x, y: q.y, r, k: bridge ? 0.45 : 1, port, boats: Array.from({ length: num }, (_, k) => ({ a: (k / num) * TAU + id, kind: list[(k + id) % list.length], dir: (k + id) % 2 ? 1 : -1, ph: k * 2 + id, v: 0, flip: false, go: 0, rank: k })) });
    }
    for (const l of this.loops) for (const b of l.boats) this.at(l, b.a, b); this.share = new Share(this.loops.flatMap((l) => l.boats));   // erst auf jedem Gewässer ein Boot
  }
  at(l, a, o) { const N = l.r.length, u = (mod(a, TAU) / TAU) * N, i = Math.floor(u), f = u - i, w = f * f * (3 - 2 * f), r = (l.r[i % N] * (1 - w) + l.r[(i + 1) % N] * w) * l.k; o.x = l.x + Math.cos(a) * r; o.y = l.y + Math.sin(a) * r; o.r = r; return o; }
  draw(c, state, info, dt, renderer) {
    const { view: v, night, epoch: ep, t } = info, n = night > 0.5, p = (this.p ??= {}), q = (this.q ??= {}); let left = info.lowFx ? 3 : MAX_BOATS; this.share.frame(info, left);
    for (const l of this.loops) {
      if (!inBox(v, l.x, l.y, 250)) continue; const s = state.settlements[l.port], top = s ? topPart(renderer, state, s) : null, cult = top ? state.cults[top.cid] : null, party = s && s.feast > state.time;
      for (const b of l.boats) {
        if (!this.share.show(b, left > 0 && this.share.has(b))) continue;
        const reef = land.storm > 0.4 && b.kind === 'kahn', sail = b.kind === 'kahn' ? 0.35 + land.wind * 1.3 : 1, rest = land.calm ? 0 : reef || land.storm > 0.6 ? 0.1 : n && ep !== 'neu' && !party ? 0.12 : 1; b.v += (KNOTS[b.kind] * sail * rest - b.v) * Math.min(1, dt * 0.8);
        this.at(l, b.a, p); b.a += (b.v * dt * b.dir) / Math.max(26, p.r); this.at(l, b.a + 0.06 * b.dir, q); const dx = q.x - p.x, dy = q.y - p.y; if (!inBox(v, p.x, p.y, -34)) continue; left--;
        if (Math.abs(dx) > Math.abs(dy) * 0.12) b.flip = dx < 0; b.go += b.v * dt; const x = p.x, y = p.y, bob = land.calm ? 0 : Math.sin(t * 1.4 + b.ph) * (0.9 + land.wind);
        c.globalAlpha = b.on * clamp01(b.v / 6); if (b.v > 1) wake(ep, n, mod(Math.round((Math.atan2(dy, dx) / TAU) * DIRS), DIRS)).put(c, x, y + 2, b.kind === 'schwan' ? 0.6 : 1); c.globalAlpha = b.on;
        const [mx, my] = MAST[b.kind], X = x + (b.flip ? -mx : mx), Y = y + my + bob; boatArt(ep, n, b.kind, (b.kind === 'einbaum' ? Math.floor(b.go / 5) : Math.floor(t * 0.7 + b.ph)) & 1, b.flip, reef).put(c, x, y + bob);
        if (cult) { const L = cultLight(cult.color), d = land.dir, w = Math.sin(t * 4 + b.ph) * 1.2; c.strokeStyle = info.pal.shade; c.lineWidth = 1; c.beginPath(); c.moveTo(X, Y); c.lineTo(X, Y - 9); c.stroke(); c.fillStyle = L.deep; c.strokeStyle = L.core; c.lineWidth = 0.7; c.beginPath(); c.moveTo(X, Y - 9); c.lineTo(X + d * 10, Y - 6 + w); c.lineTo(X, Y - 3); c.closePath(); c.fill(); c.stroke(); }
        if (night > 0.3 || party) { c.globalCompositeOperation = 'lighter'; const k = party ? 5 : 1; for (let i = 0; i < k; i++) glow(c, x + (k > 1 ? (i - 2) * 9 : (b.flip ? -14 : 14)), y - 12 - (k > 1 ? Math.abs(i - 2) * -2 + 10 : 0) + bob, 15, i % 2 && cult ? cultLight(cult.color).warm : LIGHT.flame, 0.35 + night * 0.45); glow(c, x, y + 7, 20, LIGHT.flame, night * 0.3); c.globalCompositeOperation = 'source-over'; if (k === 1) { c.fillStyle = LIGHT.flame; c.strokeStyle = '#6a4f3c'; c.lineWidth = 0.8; c.beginPath(); c.rect(x + (b.flip ? -15.4 : 12.6), y - 14 + bob, 2.8, 3.8); c.fill(); c.stroke(); } }
        c.globalAlpha = 1;
      }
    }
  }
}

// ---------- Einbau ----------
export function installWildlife(renderer) {
  let T = null, fauna = null, traffic = null, fleet = null; renderer.wild = () => ({ fauna, traffic, fleet });
  renderer.layers.ground.push(function tiere(c, state, info) {
    if (T !== renderer.terrain) { T = renderer.terrain; fauna = new Fauna(T); traffic = new Traffic(T); fleet = new Fleet(T); } renderer.birds.see(state, info, T); if (info.level === 'weit') return;
    const dt = Math.min(0.05, info.dt); fleet.draw(c, state, info, dt, renderer); traffic.draw(c, state, info, dt); fauna.draw(c, state, info, land.calm ? 0 : dt);
  });
}
// Alle Einzelbilder einer Epoche für den Musterbogen (Szenario landschaft, TEIL=bogen)
export function sheet(ep, night) {
  const kinds = { stamm: ['langhals', 'eber', 'bock', 'ente', 'wolf'], mittel: ['schaf', 'hund', 'gans', 'storch', 'ente'], neu: ['fuchs', 'hund', 'ente'] }[ep], out = [], one = (kind, pose, small = 0, tint = 0) => { const B = BEAST[kind]; out.push(stamp(`${kind}${pose}${tint}${small}`, ep, night, B.box, (K, g, S) => B.draw(K, g, S, pose, B.tints[tint % B.tints.length], small), { scale: 3 })); };
  for (const k of kinds) { for (const p of k === 'storch' ? [0, 1, 3, 5, 6] : [0, 1, 2, 3, 4]) one(k, p, 0, p % 3); if (k === 'eber' || k === 'ente') one(k, 1, 1); if (k === 'schaf') one(k, 0, 3); }
  for (const b of new Set(FLEET[ep])) for (const f of [0, 1]) out.push(boatArt(ep, night, b, f, false, false)); if (ep === 'mittel') out.push(boatArt(ep, night, 'kahn', 0, true, true));
  if (ep === 'neu') for (let v = 0; v < 5; v++) for (const d of [0, 3, 6, 12]) out.push(car(night, v, d)); if (ep === 'mittel') for (let v = 0; v < 3; v++) out.push(cart(night, v, v & 1, false)); if (ep === 'stamm') out.push(pack(night, 0, 0, false), pack(night, 1, 1, true));
  return out;
}
