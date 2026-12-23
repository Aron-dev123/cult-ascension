// Große Papierfiguren für Titel, Duell, Gründung, Sieg und Niederlage: Anführer und Jünger.
// Lehre = Kopfbedeckung, Umhang und Beigabe; Haltung = Arme. Jede Figur wird einmal gebacken
// und liegt danach als Hintergrundbild hinter einer CSS-Klasse (figClass).
import { PALETTES, cultLight, tone, rgba } from '../render/palette.js';
import { TAU, bake, makeCanvas, piece, P, poly, shadow, noShadow, texture } from '../render/paper.js';
import { disc, hole } from '../render/patterns.js';
import { ICONS } from './icons.js';

export const FIG = { w: 280, h: 312, foot: 284 };       // Bildfläche; Füße stehen bei y = foot
const SKIN = ['#f1dcc3', '#d8ae8a', '#c08c68', '#9a6b50', '#f4e4d0', '#cf9f7c', '#a97a5a'];
const TEX = { stamm: 'faser', mittel: 'buetten', neu: 'wellpappe' };

const POSE = {   // [rechte Hand, linke Hand, Neigung in Grad]
  ruhe: [[52, -84], [-46, -76], 0], schlag: [[62, -186], [-56, -100], 7], schild: [[20, -96], [-22, -104], -3],
  zeichen: [[64, -178], [-64, -178], 0], goettlich: [[86, -138], [-86, -138], 0], faellt: [[56, -42], [-60, -52], 20],
};

export function paintFigure(g, S, { epoch = 'stamm', cult, tier = 0, pose = 'ruhe', trait = null, skin = null }) {
  const pal = PALETTES[epoch], L = cultLight(cult.color), doc = trait ? null : cult.doctrine || 'weg', tex = texture(g, TEX[epoch], 0.5);
  const [R, Lh, lean] = POSE[pose] || POSE.ruhe, face = SKIN[(skin ?? cult.id * 3 + (cult.sigil?.shape ?? 0)) % SKIN.length];
  const cut = (path, col, lift = 3.4, o = {}) => piece(g, S, path, col, { lift, shade: pal.shade, a: 0.5, edge: 1, ...o });
  const glow = (path, b = 10, col = L.core) => { shadow(g, S, 0, 0, b, L.paper, 1); g.fillStyle = col; g.fill(path); noShadow(g); };
  const punch = (path) => { g.save(); g.translate(-0.8, -1); g.fillStyle = L.cut; g.fill(path); g.restore(); glow(path, 5); };
  const tint = (a) => (trait ? tone(pal.house, pal.shade, a) : null);
  const robe = { out: tint(0.36) ?? L.dark, mid: tint(0.2) ?? L.deep, in: tint(0.04) ?? L.paper };

  // Bodenschatten
  g.save(); g.translate(6, 2); g.scale(1, 0.24); g.fillStyle = rgba('#120a22', 0.55); shadow(g, S, 0, 0, 14, '#120a22', 0.6); g.beginPath(); g.arc(0, 0, 58, 0, TAU); g.fill(); noShadow(g); g.restore();
  g.save(); g.rotate((lean * Math.PI) / 180);

  // Rang: Scheiben hinter dem Kopf
  if (tier && !trait) {
    const y = -168, r = [0, 58, 74, 88][tier];
    const q = g.createRadialGradient(0, y, 4, 0, y, r); q.addColorStop(0, '#fffef4'); q.addColorStop(0.8, L.core); q.addColorStop(1, rgba(L.warm, 0));
    g.fillStyle = q; g.beginPath(); g.arc(0, y, r, 0, TAU); g.fill();
    if (tier === 3) disc(cult, 88, { inner: 0.76, k: 0.9, scale: 2, color: '#d99a2b' }).put(g, 0, y, 0.2);
    if (tier >= 2) disc(cult, 70, { inner: 0.7, k: 0.8, scale: 2, color: tone(L.deep, L.dark, 0.3) }).put(g, 0, y, 0.5);
    disc(cult, 52, { inner: 0.4, k: 0.86, scale: 2 }).put(g, 0, y, 0);
  }

  // Ärmel: vom Ansatz zur Hand breiter werdend, Hand als Scheibe
  const arm = (d, [hx, hy], col) => {
    const sx = d * 22, sy = -134, a = Math.atan2(hy - sy, hx - sx), l = Math.hypot(hx - sx, hy - sy), c = Math.cos(a), s = Math.sin(a), at = (u, v) => [sx + c * u - s * v, sy + s * u + c * v];
    cut(P((p) => p.arc(...at(l + 4, 0), 8.6, 0, TAU)), face, 2.4);
    cut(P((p) => { p.moveTo(...at(-6, -9)); p.quadraticCurveTo(...at(l * 0.5, -12), ...at(l - 2, -17)); p.quadraticCurveTo(...at(l + 5, 0), ...at(l - 2, 17)); p.quadraticCurveTo(...at(l * 0.5, 11), ...at(-6, 10)); p.closePath(); }), col, 3.6, { tex });
    const e = new Path2D(); for (let k = -2; k <= 2; k++) hole(e, 'punkt', ...at(l - 7, k * 6), 1.5, 0); punch(e);
  };
  const hem = (w, top, bot, n, wob) => P((p) => {
    p.moveTo(-w * 0.3, top); p.lineTo(w * 0.3, top); p.quadraticCurveTo(w * 0.72, top + (bot - top) * 0.35, w, bot);
    for (let k = n; k > 0; k--) {
      const x = (q) => -w + (q / n) * 2 * w;
      if (epoch === 'neu') { p.lineTo(x(k - 0.5), bot + wob); p.lineTo(x(k - 1), bot); } else p.quadraticCurveTo(x(k - 0.5), bot + wob * 2, x(k - 1), bot);
    }
    p.quadraticCurveTo(-w * 0.72, top + (bot - top) * 0.35, -w * 0.3, top); p.closePath();
  });

  // Umhang hinter dem Körper
  if (doc === 'wurzel') cut(hem(78, -146, -8, 9, 5), tone('#7c8f62', L.dark, 0.35), 6, { tex });
  if (doc === 'weg') cut(hem(66, -146, -20, 7, 5), tone(pal.house2, L.dark, 0.3), 6, { tex });
  if (doc === 'schleier') cut(hem(66, -146, -12, 8, 5), L.cut, 6, { tex });
  const behind = pose === 'schild' ? [] : [[1, R]];
  if (pose !== 'schild') { if (trait) sign(R); else prop(R, true); }
  for (const [d, h] of behind) arm(d, h, robe.mid);

  // Gewand: drei Bögen, Licht im Spalt
  const wide = doc === 'glut' ? 0.86 : 1;
  cut(hem(60 * wide, -148, -4, 8, 6), robe.out, 5, { tex });
  cut(hem(48 * wide, -150, -18, 7, 6), robe.mid, 4, { tex });
  if (doc === 'waage') { g.save(); g.beginPath(); g.rect(0, -170, 90, 190); g.clip(); cut(hem(48, -150, -18, 7, 6), pal.house, 0, { tex }); g.restore(); }
  cut(hem(33 * wide, -152, -34, 5, 5), trait ? robe.in : L.paper, 3.4, { tex });
  if (trait) cut(P((p) => poly(p, [[-26, -140], [-12, -146], [34, -58], [22, -48]])), L.paper, 2.6);
  else { glow(P((p) => { p.moveTo(-1.5, -140); p.lineTo(1.5, -140); p.lineTo(8, -36); p.quadraticCurveTo(0, -30, -8, -36); p.closePath(); }), 12); const v = new Path2D(); for (let k = 0; k < 6; k++) for (const d of [-1, 1]) hole(v, 'schlitz', d * (12 + k * 1.7), -122 + k * 15, 1.9, Math.PI / 2 - d * 0.25); punch(v); }
  if (doc === 'fest') for (let k = 0; k < 7; k++) { const x = -39 + k * 13, y = -112 + Math.cos((k - 3) * 0.5) * 16; cut(P((p) => poly(p, [[x - 6, y], [x + 6, y], [x, y + 14]])), [L.warm, '#fbf1df', L.deep][k % 3], 1.8); }

  arm(-1, Lh, robe.mid);

  // Kragen
  cut(P((p) => { p.moveTo(-34, -132); p.quadraticCurveTo(-20, -156, 0, -156); p.quadraticCurveTo(20, -156, 34, -132); p.quadraticCurveTo(18, -138, 0, -120); p.quadraticCurveTo(-18, -138, -34, -132); p.closePath(); }), trait ? L.deep : tone(L.warm, L.paper, 0.4), 3);

  // Kopf
  const hy = -168;
  if (doc === 'glut') {
    cut(P((p) => { p.moveTo(-25, hy + 12); p.quadraticCurveTo(-33, hy - 14, -18, hy - 26); p.quadraticCurveTo(-14, hy - 38, 0, hy - 43); p.quadraticCurveTo(12, hy - 48, 9, hy - 64); p.quadraticCurveTo(27, hy - 48, 24, hy - 30); p.quadraticCurveTo(33, hy - 14, 25, hy + 12); p.closePath(); }), L.deep, 3.4, { tex });
    cut(P((p) => { p.moveTo(-18, hy - 6); p.quadraticCurveTo(-22, hy - 24, -4, hy - 32); p.quadraticCurveTo(10, hy - 36, 10, hy - 46); p.quadraticCurveTo(22, hy - 28, 18, hy - 6); p.closePath(); }), tone(L.paper, '#ffb84a', 0.6), 2);
  }
  if (doc === 'wurzel') for (const k of [-3, 3, -2, 2, -1, 1, 0]) { const a = -Math.PI / 2 + k * 0.36, c = Math.cos(a), s = Math.sin(a), at = (u, v) => [c * u - s * v, hy - 2 + s * u + c * v], l = 46 - Math.abs(k) * 3; cut(P((p) => { p.moveTo(...at(12, 0)); p.quadraticCurveTo(...at(l * 0.62, -12), ...at(l, 0)); p.quadraticCurveTo(...at(l * 0.62, 12), ...at(12, 0)); p.closePath(); }), k % 2 ? '#8ea676' : tone('#8ea676', L.warm, 0.55), 2.2); }
  else if (doc !== 'glut') cut(P((p) => { p.arc(0, hy - 3, 25, Math.PI * 0.92, TAU + Math.PI * 0.08); p.quadraticCurveTo(26, hy + 20, 17, hy + 18); p.lineTo(-17, hy + 18); p.quadraticCurveTo(-26, hy + 20, -24, hy); p.closePath(); }), tone('#4a3340', L.cut, trait ? 0.2 : 0.5), 3);
  const head = P((p) => { p.moveTo(-19, hy - 4); p.quadraticCurveTo(-19, hy - 21, 0, hy - 21); p.quadraticCurveTo(19, hy - 21, 19, hy - 4); p.quadraticCurveTo(18, hy + 13, 7, hy + 20); p.quadraticCurveTo(0, hy + 24, -7, hy + 20); p.quadraticCurveTo(-18, hy + 13, -19, hy - 4); p.closePath(); });
  cut(head, face, 3, { edge: 0.8 });
  g.save(); g.clip(head); g.fillStyle = rgba(pal.shade, 0.13); g.beginPath(); g.moveTo(1, hy - 24); g.lineTo(24, hy - 24); g.lineTo(24, hy + 26); g.lineTo(1, hy + 26); g.lineTo(4, hy + 6); g.closePath(); g.fill(); g.restore();
  g.strokeStyle = '#3a2430'; g.lineCap = 'round'; g.lineWidth = 2;
  const open = pose === 'schlag' || pose === 'schild';
  for (const d of [-1, 1]) {
    g.beginPath(); if (open) { g.fillStyle = '#3a2430'; g.ellipse(d * 8, hy - 1, 2.1, 2.7, 0, 0, TAU); g.fill(); } else { g.arc(d * 8, hy - (pose === 'faellt' ? 4 : 3), 4, 0.25, Math.PI - 0.25); g.stroke(); }
    g.beginPath(); g.moveTo(d * 4, hy - (pose === 'schlag' ? 7 : 10)); g.lineTo(d * 12, hy - (pose === 'schlag' ? 11 : 9.4)); g.lineWidth = 1.7; g.stroke(); g.lineWidth = 2;
  }
  g.lineWidth = 1.6; g.beginPath(); g.moveTo(0, hy); g.lineTo(2.6, hy + 5); g.lineTo(-0.4, hy + 6); g.stroke();
  g.beginPath(); if (pose === 'faellt') g.arc(0, hy + 15, 4, Math.PI * 1.15, Math.PI * 1.85); else g.arc(0, hy + 8, 4.8, 0.35, Math.PI - 0.35); g.stroke();
  // Bart, Hut, Haube, Schleier
  if (doc === 'wurzel') cut(P((p) => { p.moveTo(-17, hy + 6); p.quadraticCurveTo(-8, hy + 14, 0, hy + 13); p.quadraticCurveTo(8, hy + 14, 17, hy + 6); p.quadraticCurveTo(15, hy + 30, 0, hy + 42); p.quadraticCurveTo(-15, hy + 30, -17, hy + 6); p.closePath(); }), '#e6dccb', 2);
  if (doc === 'weg') { cut(P((p) => p.ellipse(0, hy - 13, 41, 9.5, 0, 0, TAU)), tone(pal.house2, L.dark, 0.15), 3, { tex }); cut(P((p) => { p.moveTo(-20, hy - 15); p.quadraticCurveTo(-17, hy - 42, 2, hy - 42); p.quadraticCurveTo(18, hy - 40, 20, hy - 15); p.quadraticCurveTo(0, hy - 9, -20, hy - 15); p.closePath(); }), pal.house2, 2.4, { tex }); cut(P((p) => { p.moveTo(-19.4, hy - 19); p.quadraticCurveTo(0, hy - 13, 19.4, hy - 19); p.lineTo(19.8, hy - 14); p.quadraticCurveTo(0, hy - 8, -19.8, hy - 14); p.closePath(); }), L.paper, 1); }
  if (doc === 'fest') { cut(P((p) => poly(p, [[-21, hy - 13], [3, hy - 60], [21, hy - 14], [0, hy - 8]])), L.paper, 2.6); const v = new Path2D(); for (const [x, y] of [[-8, -20], [3, -24], [12, -19], [0, -36], [7, -34]]) hole(v, 'punkt', x, hy + y, 2, 0); punch(v); cut(P((p) => p.arc(3, hy - 60, 7, 0, TAU)), '#fbf1df', 1.8); }
  if (doc === 'waage') { cut(P((p) => { p.arc(0, hy - 9, 21, Math.PI, TAU); p.closePath(); }), L.paper, 2.4); g.save(); g.beginPath(); g.rect(0, hy - 40, 40, 40); g.clip(); cut(P((p) => { p.arc(0, hy - 9, 21, Math.PI, TAU); p.closePath(); }), pal.house, 0); g.restore(); cut(P((p) => p.arc(0, hy - 30, 5, 0, TAU)), L.warm, 1.4); }
  if (doc === 'schleier') {
    const v = new Path2D();
    for (const k of [-4, -3, -2, 2, 3, 4]) { const x = k * 10.4, l = 62 - Math.abs(k) * 5; cut(P((p) => { p.moveTo(x - 5, hy - 12); p.lineTo(x + 5, hy - 12); p.lineTo(x + 5.6, hy - 12 + l); p.lineTo(x, hy - 6 + l); p.lineTo(x - 5.6, hy - 12 + l); p.closePath(); }), k % 2 ? L.warm : L.paper, 2); for (let q = 0; q < 4; q++) hole(v, 'punkt', x, hy + 4 + q * 9, 1.4, 0); }
    punch(v);
    cut(P((p) => { p.moveTo(-49, hy - 9); p.quadraticCurveTo(-34, hy - 40, 0, hy - 44); p.quadraticCurveTo(34, hy - 40, 49, hy - 9); p.quadraticCurveTo(0, hy - 21, -49, hy - 9); p.closePath(); }), L.deep, 3.4, { tex });
    const w = new Path2D(); for (let k = -3; k <= 3; k++) hole(w, 'schlitz', k * 10, hy - 26 + Math.abs(k) * 2.2, 1.8, Math.PI / 2 + k * 0.16); punch(w); cut(P((p) => p.arc(0, hy - 45, 5.5, 0, TAU)), L.warm, 1.6);
  }
  if (trait) cut(P((p) => { p.moveTo(-23, hy - 7); p.quadraticCurveTo(0, hy - 17, 23, hy - 7); p.lineTo(22, hy - 13); p.quadraticCurveTo(0, hy - 24, -22, hy - 13); p.closePath(); }), L.deep, 1.6);

  // Haltung: Schild vor dem Körper, Lichtbogen zwischen den Händen
  if (pose === 'schild') {
    prop([40, -92], true); arm(1, R, robe.mid);
    g.fillStyle = L.core; g.beginPath(); g.arc(0, -98, 40, 0, TAU); g.fill();
    disc(cult, 47, { inner: 0.16, k: 0.8, scale: 2 }).put(g, 0, -98, 0.3);
  }
  if (pose === 'zeichen' || pose === 'goettlich') {
    const v = new Path2D(), n = pose === 'zeichen' ? 9 : 17, r0 = pose === 'zeichen' ? 62 : 84;
    for (let q = 0; q < 2; q++) for (let k = 0; k < n; k++) { const a = -Math.PI / 2 + (k - (n - 1) / 2) * (pose === 'zeichen' ? 0.27 : 0.2), r = r0 + q * 13; hole(v, q ? 'punkt' : 'keil', Math.cos(a) * r, -166 + Math.sin(a) * r, q ? 2 : 3.2, a); }
    punch(v);
  }
  g.restore();

  // Schild des Jüngers mit dem Zeichen seiner Begabung
  function sign([x, y]) {
    cut(P((p) => p.rect(x + 1, y - 40, 5, 66)), '#8d6b4c', 2);
    cut(P((p) => p.arc(x + 4, y - 58, 27, 0, TAU)), L.deep, 3); cut(P((p) => p.arc(x + 4, y - 58, 22, 0, TAU)), L.cut, 0.6);
    g.save(); g.translate(x + 4 - 17, y - 58 - 17); g.scale(1.06, 1.06); shadow(g, S, 0, 0, 5, L.paper, 1); g.fillStyle = L.core; g.fill(new Path2D(ICONS[trait]), 'evenodd'); noShadow(g); g.restore();
  }
  // Beigabe der Lehre in der rechten Hand
  function prop([x, y]) {
    const up = pose === 'schlag' ? 0.5 : pose === 'faellt' ? 1.3 : 0.08, wood = '#8d6b4c';
    g.save(); g.translate(x + 3, y); g.rotate(up);
    const stick = (a, b, w = 5) => cut(P((p) => p.rect(-w / 2, a, w, b - a)), wood, 2.2);
    if (doc === 'wurzel') { stick(-74, 46, 6); for (let k = 0; k < 7; k++) { const d = k % 2 ? 1 : -1, ly = -70 + k * 12, c = Math.cos(-0.6), s = Math.sin(-0.6), at = (u, v) => [d * (c * u - s * v), ly + s * u + c * v]; cut(P((p) => { p.moveTo(...at(0, 0)); p.quadraticCurveTo(...at(12, -9), ...at(25, 0)); p.quadraticCurveTo(...at(12, 9), ...at(0, 0)); p.closePath(); }), k === 2 || k === 5 ? L.warm : '#8ea676', 1.8); } }
    if (doc === 'glut') { stick(-36, 46, 7); cut(P((p) => poly(p, [[-11, -48], [11, -48], [7, -28], [-7, -28]])), tone('#6a4a3c', L.cut, 0.3), 2); const fl = (k) => P((p) => { p.moveTo(0, -48 - 52 * k); p.bezierCurveTo(5 * k, -48 - 28 * k, 21 * k, -48 - 20 * k, 17 * k, -48 - 6 * k); p.quadraticCurveTo(12 * k, -46, 0, -46); p.quadraticCurveTo(-12 * k, -46, -17 * k, -48 - 6 * k); p.bezierCurveTo(-20 * k, -48 - 22 * k, -4 * k, -48 - 26 * k, 0, -48 - 52 * k); }); glow(fl(1), 16, L.paper); glow(fl(0.72), 6, L.warm); glow(fl(0.42), 4, '#fffef4'); }
    if (doc === 'weg') { stick(-92, 74, 5.5); cut(P((p) => { p.moveTo(3, -90); p.quadraticCurveTo(22, -96, 46, -80); p.quadraticCurveTo(26, -76, 3, -62); p.closePath(); }), L.paper, 2.4); const v = new Path2D(); hole(v, 'punkt', 13, -78, 3, 0); hole(v, 'punkt', 24, -80, 2, 0); punch(v); cut(P((p) => p.arc(0, -94, 6, 0, TAU)), L.warm, 1.6); }
    if (doc === 'fest') { stick(-34, 40, 5); for (const [q, c] of [[-1, L.deep], [1, '#fbf1df'], [-0.4, L.warm]]) cut(P((p) => { p.moveTo(0, -30); p.quadraticCurveTo(q * 26, -20, q * 24, 14); p.quadraticCurveTo(q * 14, -8, 0, -20); p.closePath(); }), c, 1.6); cut(P((p) => p.arc(0, -52, 24, 0, TAU)), wood, 2.6); cut(P((p) => p.arc(0, -52, 19.5, 0, TAU)), '#fbf1df', 0.8); const v = new Path2D(); for (let k = 0; k < 9; k++) hole(v, 'punkt', Math.cos((k / 9) * TAU) * 12, -52 + Math.sin((k / 9) * TAU) * 12, 2, 0); punch(v); }
    if (doc === 'schleier') { stick(-14, 30, 6); for (let k = 0; k < 9; k++) { const a = -Math.PI / 2 + (k - 4) * 0.27, c = Math.cos(a), s = Math.sin(a), at = (u, v) => [c * u - s * v, -14 + s * u + c * v]; cut(P((p) => { p.moveTo(...at(2, 0)); p.lineTo(...at(56, -9)); p.lineTo(...at(62, 0)); p.lineTo(...at(56, 9)); p.closePath(); }), k % 2 ? L.deep : L.paper, 1.6); } const v = new Path2D(); for (let k = 0; k < 9; k++) { const a = -Math.PI / 2 + (k - 4) * 0.27; hole(v, 'punkt', Math.cos(a) * 47, -14 + Math.sin(a) * 47, 2.4, 0); hole(v, 'schlitz', Math.cos(a) * 33, -14 + Math.sin(a) * 33, 2, a); } punch(v); }
    if (doc === 'waage') { stick(-72, 26, 5); g.rotate(-up * 0.8); cut(P((p) => p.rect(-39, -74, 78, 5)), wood, 2); for (const d of [-1, 1]) { g.strokeStyle = wood; g.lineWidth = 1.3; g.beginPath(); g.moveTo(d * 36, -70); g.lineTo(d * 36 - 13, -44); g.moveTo(d * 36, -70); g.lineTo(d * 36 + 13, -44); g.stroke(); cut(P((p) => { p.arc(d * 36, -45, 16, 0, Math.PI); p.closePath(); }), d < 0 ? L.paper : pal.house, 2.4); } glow(P((p) => p.arc(-36, -49, 5, 0, TAU)), 7); cut(P((p) => p.arc(0, -73, 6, 0, TAU)), L.warm, 1.4); }
    g.restore();
  }
}

export function figureCanvas(opts, scale = 2) {
  const cv = makeCanvas(FIG.w * scale, FIG.h * scale), g = cv.getContext('2d');
  g.setTransform(opts.flip ? -scale : scale, 0, 0, scale, (FIG.w / 2) * scale, FIG.foot * scale);
  paintFigure(g, scale, opts);
  return cv;
}

// Kleine Gläubige mit erhobenen Armen (Titel, Sieg): vier Hauttöne, Umhang in Kultfarbe
const folks = new Map();
export function folk(epoch, color, k = 0) {
  const key = `${epoch}${color}${k % 4}`;
  if (folks.has(key)) return folks.get(key);
  const pal = PALETTES[epoch], L = cultLight(color), o = { shade: pal.shade, edge: 0.35 }, base = [tone(L.deep, L.dark, 0.35), L.paper, tone(L.deep, L.dark, 0.6), L.deep][k % 4];
  const f = bake(12, 15, 5, (g, S) => {
    for (const d of [-1, 1]) { piece(g, S, P((p) => p.arc(d * 7.4, -9.4, 1.5, 0, TAU)), SKIN[k % 4], { lift: 0.5, ...o }); piece(g, S, P((p) => poly(p, [[d * 1.4, -3.4], [d * 6, -9.4], [d * 8.6, -7.6], [d * 4.2, 1]])), tone(base, '#fff4d0', 0.16), { lift: 0.8, ...o }); }
    piece(g, S, P((p) => { p.moveTo(-1.8, -4.4); p.lineTo(1.8, -4.4); p.quadraticCurveTo(4.4, 0, 5.2, 7); for (let q = 4; q > 0; q--) p.quadraticCurveTo(-5.2 + (q - 0.5) * 2.6, 9, -5.2 + (q - 1) * 2.6, 7); p.quadraticCurveTo(-4.4, 0, -1.8, -4.4); p.closePath(); }), base, { lift: 1.2, ...o });
    g.fillStyle = L.core; g.beginPath(); g.moveTo(0, -3); g.lineTo(1.4, 5.6); g.lineTo(-1.4, 5.6); g.fill();
    piece(g, S, P((p) => p.arc(0, -7, 3.1, 0, TAU)), SKIN[k % 4], { lift: 0.8, ...o });
    piece(g, S, P((p) => { p.arc(0, -7.4, 3.3, Math.PI, TAU); p.quadraticCurveTo(0, -9.4, -3.3, -7.4); p.closePath(); }), k % 2 ? '#4a3340' : tone(base, L.warm, 0.4), { lift: 0.4, ...o });
  });
  folks.set(key, f);
  return f;
}

// Bilder als CSS-Klassen: Im HTML steht nur der Name, das Bild wird einmal gebacken.
const made = new Map();
let rules = null;
export function imageClass(key, draw) {
  let name = made.get(key);
  if (name) return name;
  name = `art${made.size}`;
  made.set(key, name);
  rules ||= document.head.appendChild(document.createElement('style'));
  let url = ''; try { const o = draw(); url = typeof o === 'string' ? o : o.toDataURL('image/webp', 0.92); } catch (e) { console.warn('Bild fehlt', key, e); }
  rules.sheet.insertRule(`.${name}{background-image:url(${url})}`, rules.sheet.cssRules.length);
  return name;
}
export function figClass(o, scale = 2) {
  const c = o.cult, g = c.sigil || {};
  const key = ['fig', o.epoch, c.id % 6, c.color, c.doctrine, g.rays, (g.rot || 0).toFixed(2), g.shape, o.tier, o.pose, o.trait, o.flip, o.skin, scale].join('|');
  return imageClass(key, () => figureCanvas(o, scale));
}
