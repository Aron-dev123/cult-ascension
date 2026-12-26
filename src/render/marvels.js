// Seltene Überraschungen (state.wonder) und die Abkürzung des Scherenkinds, alles aus Papier.
// Klinkt sich über renderer.layers und renderer.fx ein; Regeln und Texte stehen in core/surprises.js.
import { PALETTES, LIGHT, WEAR, cultLight, tone, rgba } from './palette.js';
import { hash2 } from '../core/rng.js';
import { TAU, bake, P, poly, shadow, noShadow } from './paper.js';
import { kit, oval, rect } from './works.js';
import { Store, figureSprite, folkFrame } from './figures.js';
import { drawLeader } from './sprites.js';
import { glow } from './light.js';
import { hole } from './patterns.js';

const GOLD = '#ffcf4a', store = new Store(2.4e6);
export const clearMarvels = () => store.clear();
const once = (key, make) => store.get(key) ?? store.set(key, make());
// Teil eines Wunderlings, einmal je Epoche und Tag/Nacht gebacken
const part = (id, ep, night, hw, hh, draw, scale = 4) => once(`${id}${ep}${night ? 1 : 0}${scale}`, () => bake(hw, hh, scale, (g, S) => draw(kit(g, S, ep, cultLight(GOLD), { night, lit: true, dim: 0.42, warm: 0.12 }), g, S)));
const spin = (ctx, x, y, a, sx, sy, go) => { ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.scale(sx, sy); go(); ctx.restore(); };
const ground = (g, S, pal, x, y, rx, ry) => { g.save(); g.translate(x, y); g.scale(1, ry / rx); shadow(g, S, 0, 0, rx * 0.3, pal.shade, 0.5); g.fillStyle = rgba(pal.shade, 0.34); g.beginPath(); g.arc(0, 0, rx, 0, TAU); g.fill(); noShadow(g); g.restore(); };

// ---------- Einzelteile ----------
const shell = (o) => part('panzer', o.ep, o.n, 78, 78, (K, g, S) => {
  ground(g, S, K.pal, 4, 34, 62, 17);
  K.dome(0, 26, 56, 46, tone(K.M.leaf, K.M.wood, 0.3), { ribs: 5, gilt: true });
  // Schildplatten: geschnittene Waben mit durchscheinendem Licht
  const plates = P((p) => { for (const [x, y, r] of [[0, 2, 10], [-21, 7, 9], [21, 7, 9], [-39, 14, 6.5], [39, 14, 6.5]]) { for (let k = 0; k < 6; k++) { const a = (k / 6) * TAU + 0.52; p[k ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r * 0.7); } p.closePath(); } });
  K.pc(plates, tone(K.M.leaf2, '#fffdf0', 0.2), { lift: 1.2, light: K.gold });
  // der Hain auf dem Rücken
  for (const [x, y, h, r] of [[-26, -8, 21, 9], [24, -9, 24, 10], [-9, -17, 27, 11], [10, -18, 21, 9]]) { K.line([[x, y + 4], [x, y - h * 0.5]], 1.8, K.M.wood); for (let q = 0; q < 3; q++) K.pc(oval(x, y - h * 0.42 - q * h * 0.24, r * (1 - q * 0.24), r * 0.62 * (1 - q * 0.2)), tone(K.M.leaf, '#fffdf0', q * 0.2), { lift: 1.6 }); }
  K.win(P((p) => { p.moveTo(-3, 26); p.lineTo(-3, 18); p.arc(0, 18, 3, Math.PI, 0); p.lineTo(3, 26); p.closePath(); }), 1);
}, 3);
const turtleHead = (o) => part('kroetenkopf', o.ep, o.n, 24, 20, (K) => { const c = tone(K.M.leaf2, K.M.wall, 0.4); K.pc(P((p) => { p.moveTo(-20, 8); p.quadraticCurveTo(-8, 6, -2, -4); p.quadraticCurveTo(4, -13, 13, -9); p.quadraticCurveTo(21, -5, 17, 2); p.quadraticCurveTo(10, 8, 4, 8); p.quadraticCurveTo(-4, 15, -20, 15); p.closePath(); }), c, { lift: 1.6 }); K.g.fillStyle = K.N(K.M.dark); K.g.beginPath(); K.g.arc(11.6, -4, 1.5, 0, TAU); K.g.fill(); K.line([[9, 3.2], [15.4, 1.2]], 0.7, K.M.dark); });
const turtleLeg = (o) => part('kroetenbein', o.ep, o.n, 11, 14, (K) => { const c = tone(K.M.leaf2, K.M.wood, 0.3); K.pc(P((p) => poly(p, [[-6, -10], [6, -10], [8, 9], [5, 12], [-6, 12], [-8, 9]])), c, { lift: 1.2 }); for (const x of [-4, 0, 4]) K.line([[x, 9], [x, 11.6]], 0.8, K.M.sheet); });

const whale = (o) => part('wal', o.ep, o.n, 64, 40, (K, g, S) => {
  // aus einem Bogen gefaltet: jede Fläche ein anderer Ton
  const F = [[[[-44, -2], [-10, -24], [6, 6]], 0.1], [[[-10, -24], [34, -19], [6, 6]], 0.34], [[[34, -19], [56, -2], [6, 6]], 0.2], [[[56, -2], [44, 15], [6, 6]], -0.08], [[[44, 15], [-6, 18], [6, 6]], -0.24], [[[-6, 18], [-44, -2], [6, 6]], -0.14]], base = o.ep === 'neu' ? '#d9dbe0' : '#cfe0e6';
  ground(g, S, K.pal, 6, 17, 50, 9);
  for (const [pts, l] of F) K.pc(P((p) => poly(p, pts)), l > 0 ? tone(base, '#ffffff', l) : tone(base, K.pal.shade, -l), { lift: 0.8, edge: 0.35, tex: K.tex(0.5, 'zeitung') });
  g.fillStyle = K.N('#2a2342'); g.beginPath(); g.arc(40, -3, 2, 0, TAU); g.fill(); K.line([[54, 3], [44, 6.4], [36, 5]], 0.8, '#5f7c8c');
  for (let k = 0; k < 4; k++) K.line([[10 + k * 8, 15 - k * 0.6], [20 + k * 7, 8]], 0.5, '#8aa5b2');
}, 3);
const fluke = (o) => part('walflosse', o.ep, o.n, 22, 24, (K) => { K.pc(P((p) => poly(p, [[16, 4], [-10, -18], [-4, 1], [-14, 14], [2, 10]])), '#c3d8e0', { lift: 1, tex: K.tex(0.5, 'zeitung') }); K.line([[16, 4], [-4, 1]], 0.6, '#8aa5b2'); });

const letter = (o) => part('brief', o.ep, o.n, 17, 14, (K) => { K.pc(rect(-13, -8, 26, 17), '#fffaf0', { lift: 1.8, gilt: true }); K.line([[-12.4, -7.4], [0, 2.4], [12.4, -7.4]], 0.7, '#b8a78f'); K.pc(oval(0, 2, 3.4), '#b4452f', { lift: 0.8 }); K.g.fillStyle = K.N('#8a2f22'); K.g.beginPath(); K.g.arc(0, 2, 1.4, 0, TAU); K.g.fill(); });
const singer = (o) => part('singstein', o.ep, o.n, 26, 32, (K, g, S) => { ground(g, S, K.pal, 3, 20, 20, 6); K.rock(0, 20, 32, 42, 3, K.M.stone, true); K.leaf(-14, 20, 11, -2.2, K.M.leaf); K.leaf(-13, 21, 9, -1.5, K.M.leaf2); K.leaf(13, 20, 10, -0.9, K.M.leaf); for (const x of [-5.4, 5.4]) K.line([[x - 2.4, -6], [x, -7.4], [x + 2.4, -6]], 1, K.M.dark); });
const door = (o) => part('tuer', o.ep, o.n, 24, 34, (K, g, S) => { ground(g, S, K.pal, 3, 24, 19, 5); K.pc(rect(-17, 22, 34, 4), K.M.stone, { lift: 1 }); K.pc(P((p) => { p.moveTo(-15, 23); p.lineTo(-15, -14); p.arc(0, -14, 15, Math.PI, 0); p.lineTo(15, 23); p.lineTo(10.5, 23); p.lineTo(10.5, -14); p.arc(0, -14, 10.5, 0, Math.PI, true); p.lineTo(-10.5, 23); p.closePath(); }), K.M.wood, { lift: 2.2, gilt: true }); K.win(P((p) => { p.moveTo(-10.5, 22); p.lineTo(-10.5, -14); p.arc(0, -14, 10.5, Math.PI, 0); p.lineTo(10.5, 22); p.closePath(); }), 3); });
const leaf = (o) => part('tuerblatt', o.ep, o.n, 13, 26, (K) => { K.pc(P((p) => { p.moveTo(-10, 23); p.lineTo(-10, -13); p.arc(0, -13, 10, Math.PI, 0); p.lineTo(10, 23); p.closePath(); }), tone(K.M.roof2, K.M.wood, 0.35), { lift: 0, tex: K.tex(0.4) }); for (const y of [-12, 4]) K.pc(rect(-6.4, y, 12.8, 12), tone(K.M.roof2, '#fffdf0', 0.2), { lift: 0.6 }); K.pc(oval(6.6, 3, 1.6), K.M.gold, { lift: 0.6 }); });
// Arme hängen herab, damit keine Kreuzform entsteht
const scarecrow = (o) => part('scheuche', o.ep, o.n, 24, 34, (K, g, S) => { ground(g, S, K.pal, 3, 27, 12, 4); K.line([[0, 28], [0, 2]], 2, K.M.wood); for (const d of [-1, 1]) { K.line([[d * 4, -6], [d * 14, 3], [d * 17, 13]], 3.4, tone(K.M.roof, K.M.wall2, 0.3)); for (let k = -1; k < 2; k++) K.line([[d * 17, 13], [d * 17 + k * 2.4, 19]], 0.8, '#e0c072'); } K.pc(P((p) => poly(p, [[-6, -8], [6, -8], [10, 14], [4, 12], [0, 16], [-4, 12], [-10, 14]])), tone(K.M.roof, K.M.wall2, 0.2), { lift: 1.6, tex: K.tex(0.4) }); K.pc(rect(-4.4, 1, 4, 4), '#c3a274', { lift: 0.5 }); K.pc(oval(0, -14, 6.4, 6.8), '#e8d3a4', { lift: 1.3 }); g.fillStyle = K.N(K.M.dark); for (const x of [-2.4, 2.4]) { g.beginPath(); g.arc(x, -14.6, 1, 0, TAU); g.fill(); } K.line([[-2.8, -11], [0, -10], [2.8, -11]], 0.8, K.M.dark); K.pc(oval(0, -19, 10.6, 2.8), K.M.wood, { lift: 1 }); K.pc(P((p) => poly(p, [[-5.4, -19.4], [-3.6, -27], [4.4, -26], [5.4, -19.4]])), K.M.wood, { lift: 0.6 }); });
const cloud = (o) => part('wolke', o.ep, o.n, 34, 22, (K, g) => { const puff = (dx, dy, k) => P((p) => { for (const [x, y, r] of [[-15, 3, 9], [-5, -4, 11.5], [8, -2, 10.5], [18, 4, 7.6], [2, 5, 10]]) { p.moveTo(x * k + dx + r * k, y * k + dy); p.arc(x * k + dx, y * k + dy, r * k, 0, TAU); } }); K.pc(puff(1.6, 2.4, 1), '#b9cbd8', { lift: 2.4, edge: 0 }); K.pc(puff(0, 0, 0.93), '#f4f8fb', { lift: 0.8, edge: 0 }); g.fillStyle = K.N('#4b5a74'); for (const x of [-4, 5]) { g.beginPath(); g.arc(x, 0, 1.2, 0, TAU); g.fill(); } K.line([[-1.4, 3.4], [0.6, 4.4], [2.6, 3.4]], 0.7, '#4b5a74'); g.fillStyle = 'rgba(240,150,140,0.5)'; for (const x of [-7.4, 8.6]) { g.beginPath(); g.ellipse(x, 2.6, 2, 1.2, 0, 0, TAU); g.fill(); } });
const hen = (o) => part('huhn', o.ep, o.n, 17, 18, (K) => { for (const x of [-1.6, 2]) K.line([[x, 7], [x + 0.4, 12.6]], 0.9, '#d99a3c'); K.pc(P((p) => poly(p, [[-9, 0], [-14, -8], [-10, -8.6], [-10.4, -11], [-5, -4]])), '#cdb79a', { lift: 0.8 }); K.pc(P((p) => { p.moveTo(-10, -1); p.quadraticCurveTo(-8, 9, 1, 9); p.quadraticCurveTo(9, 8, 8, -3); p.quadraticCurveTo(2, -4, -10, -1); }), '#f6efe3', { lift: 1.4 }); K.pc(P((p) => { p.moveTo(-5, 1); p.quadraticCurveTo(-3, 6, 3, 4); p.quadraticCurveTo(1, 0, -5, 1); }), '#dccab0', { lift: 0.8 }); });
const henHead = (o) => part('huhnkopf', o.ep, o.n, 10, 12, (K, g) => { K.pc(P((p) => { p.moveTo(-3.4, 8); p.quadraticCurveTo(-3.6, -5, 1, -5.4); p.quadraticCurveTo(5, -5, 4, -1); p.quadraticCurveTo(3, 4, 4, 9); p.closePath(); }), '#f6efe3', { lift: 0.9 }); K.pc(P((p) => { for (const [x, r] of [[-1.4, 1.6], [0.8, 2], [3, 1.5]]) { p.moveTo(x + r, -5.6); p.arc(x, -5.6, r, 0, TAU); } }), '#c4483a', { lift: 0.5 }); K.pc(P((p) => poly(p, [[4, -2.6], [8.2, -1], [4, 0.2]])), '#e0a13c', { lift: 0.4 }); g.fillStyle = K.N('#2a2342'); g.beginPath(); g.arc(1.8, -2.2, 0.9, 0, TAU); g.fill(); });
const perch = (o) => part('huhnstein', o.ep, o.n, 20, 14, (K, g, S) => { ground(g, S, K.pal, 2, 8, 15, 4); K.rock(0, 9, 26, 12, 5, K.M.stone); });
const blade = (o) => part('schere', o.ep, o.n, 7, 24, (K) => { K.pc(P((p) => poly(p, [[-1.8, 2], [-1.2, -21], [1.8, 2]])), '#d5d9e2', { lift: 0.8 }); K.line([[0, 2], [2.6, 12]], 1.6, '#b4452f'); K.g.lineWidth = 1.8; K.g.strokeStyle = K.N('#b4452f'); K.g.beginPath(); K.g.ellipse(3.2, 16, 3, 4.4, -0.2, 0, TAU); K.g.stroke(); });

// ---------- Auftritte: (ctx, o) mit o = { state, w, x, y, t, ep, n = Nacht?, night, fx, dir, age, left } ----------
const SHOW = {
  schildkroete(c, o) {
    const s = Math.sin(o.t * 1.1), d = o.dir; c.save(); c.translate(o.x, o.y); c.scale(d, 1);
    for (const [x, q] of [[-34, 0], [30, 1]]) spin(c, x + 6, 25 - Math.max(0, q ? -s : s) * 3, (q ? s : -s) * 0.2, 0.86, 0.86, () => leg(c, o));
    turtleHead(o).put(c, 63 + s * 1.4, 14 + Math.sin(o.t * 0.7) * 1.6, 1.05);
    shell(o).put(c, 0, Math.abs(s) * -1.2);
    for (const [x, q] of [[-38, 1], [36, 0]]) spin(c, x, 31 - Math.max(0, q ? -s : s) * 3, (q ? s : -s) * 0.2, 1, 1, () => leg(c, o));
    c.restore();
  },
  papierwal(c, o) {
    const dip = Math.sin(o.t * 0.9) * 2.4, u = (o.t * 0.22) % 1; c.save(); c.translate(o.x, o.y + dip); c.scale(o.dir, 1); c.rotate(Math.sin(o.t * 0.9 + 0.6) * 0.04);
    spin(c, -46, -4, Math.sin(o.t * 1.8) * 0.3, 1, 1, () => fluke(o).put(c, -12, -2)); whale(o).put(c, 0, 0);
    // Fontäne aus Konfetti
    if (u < 0.5) for (let k = 0; k < 12; k++) { const p = u * 2 - k * 0.03; if (p <= 0 || p > 1) continue; const a = (hash2(k, 5, 1) - 0.5) * 34; c.save(); c.translate(24 + a * p, -20 - Math.sin(p * Math.PI) * (26 + hash2(k, 5, 2) * 12) + p * p * 14); c.rotate(p * 9 + k); c.fillStyle = [GOLD, '#ffffff', '#83d0d6', '#f0a0a0'][k & 3]; c.globalAlpha = Math.min(1, 3 - p * 3); c.fillRect(-1.6, -1, 3.2, 2); c.restore(); }
    c.restore(); c.strokeStyle = rgba('#ffffff', 0.55); c.lineWidth = 1.2; for (const r of [54, 66]) { c.beginPath(); c.ellipse(o.x, o.y + 16, r + Math.sin(o.t + r) * 2, r * 0.22, 0, 0.3, 2.8); c.stroke(); }
  },
  brief(c, o) {
    const up = o.w.carried ? -52 : 0, y = o.y + up + Math.sin(o.t * 2.2) * 2.4; if (!o.w.carried) { c.fillStyle = rgba(PALETTES[o.ep].shade, 0.3); c.beginPath(); c.ellipse(o.x + 2, o.y + 12, 11, 3.4, 0, 0, TAU); c.fill(); }
    spin(c, o.x, y, Math.sin(o.t * 1.6) * 0.12, 1, 1, () => letter(o).put(c, 0, 0));
    if (o.w.carried) { const s = o.state.settlements[o.w.sid], L = o.state.cults[0].leader; if (s) trail(c, L.x, L.y, s.x, s.y, o.t, GOLD); }
  },
  singstein(c, o) {
    const sing = 1 + Math.sin(o.t * 5) * 0.3; singer(o).put(c, o.x, o.y); c.fillStyle = '#2a2342'; c.beginPath(); c.ellipse(o.x, o.y - 1, 3.4 * sing, 4.4 / sing, 0, 0, TAU); c.fill();
    for (let k = 0; k < 4; k++) { const u = (o.t * 0.4 + k / 4) % 1, x = o.x + Math.sin(u * 5 + k * 2) * 10 + (k - 1.5) * 5, y = o.y - 24 - u * 34; c.globalAlpha = Math.sin(u * Math.PI); c.fillStyle = GOLD; c.strokeStyle = '#7a4d12'; c.lineWidth = 0.8; const p = P((q) => { q.ellipse(x, y, 2.6, 2, -0.4, 0, TAU); q.rect(x + 1.7, y - 9, 1.1, 9); q.moveTo(x + 2.8, y - 9); q.quadraticCurveTo(x + 7, y - 7.4, x + 5.4, y - 3.4); q.quadraticCurveTo(x + 5.4, y - 6, x + 2.8, y - 6.4); q.closePath(); }); c.stroke(p); c.fill(p); } c.globalAlpha = 1;
    if (o.w.held > 0) { c.lineWidth = 3; c.lineCap = 'round'; c.strokeStyle = GOLD; c.beginPath(); c.arc(o.x, o.y, 36, -Math.PI / 2, -Math.PI / 2 + TAU * o.w.held); c.stroke(); }
  },
  doppelgaenger(c, o) {
    const me = o.state.cults[0], L = { ...me.leader, x: o.x, y: o.y, face: -(me.leader.face || 1), dead: 0, task: { kind: 'preach' }, channel: 1 };
    c.save(); c.globalAlpha = 0.9; drawLeader(c, { ...me, id: me.id + 40, leader: L }, PALETTES[o.ep], o.t, o.zoom, o.ep, o.night); c.restore();
    // die Büroklammer verrät ihn
    c.strokeStyle = '#8f95a4'; c.lineWidth = 1.5; c.lineCap = 'round'; c.beginPath(); c.moveTo(o.x + 13, o.y - 26); c.lineTo(o.x + 13, o.y - 15); c.arc(o.x + 16, o.y - 15, 3, Math.PI, 0, true); c.lineTo(o.x + 19, o.y - 28); c.arc(o.x + 15, o.y - 28, 4, 0, Math.PI, true); c.lineTo(o.x + 11, o.y - 16); c.stroke();
  },
  scherenkind(c, o) {
    figureSprite(o.ep, 'kind', 'wave', folkFrame('wave', o.t, 2), null, o.n, 5).put(c, o.x - 9, o.y, 1.5); const a = 0.16 + Math.abs(Math.sin(o.t * 2.6)) * 0.34;
    for (const d of [1, -1]) { c.save(); c.translate(o.x + 13, o.y - 4); c.rotate(0.5); c.scale(d, 1); c.rotate(a); blade(o).put(c, 0, 0, 1.1); c.restore(); }
    const s = o.state.settlements[o.w.sid], e = o.state.settlements[o.w.sid2]; if (s && e) trail(c, s.x, s.y, e.x, e.y, o.t, '#ffffff', 0.55);
  },
  tuer(c, o) {
    for (const [x, y, main] of [[o.x, o.y, 1], [o.w.x2, o.w.y2, 0]]) { if (x === undefined) continue; const open = main ? 0.62 + Math.sin(o.t * 0.9) * 0.16 : 0.2; door(o).put(c, x, y); c.globalCompositeOperation = 'lighter'; glow(c, x, y, 46, GOLD, 0.35 + o.night * 0.35); c.globalCompositeOperation = 'source-over'; c.save(); c.translate(x - 10.5, y); c.transform(1 - open, open * 0.22, 0, 1, 0, 0); leaf(o).put(c, 10, 0); c.restore(); }
  },
  vogelscheuche(c, o) { spin(c, o.x, o.y + 27, Math.sin(o.t * 1.5) * 0.05, 1, 1, () => scarecrow(o).put(c, 0, -27)); const u = Math.abs(Math.sin(o.t * 0.5)); figureSprite(o.ep, 'alt', u > 0.6 ? 'bow' : 'stand', 0, null, o.n, 4).put(c, o.x - 25, o.y + 20, 1.1); figureSprite(o.ep, 'frau', u > 0.4 ? 'bow' : 'raise', 0, null, o.n, 4).put(c, o.x + 26, o.y + 22, 1.1); },
  wolke(c, o) {
    const s = o.state.settlements.find((q) => Math.hypot(q.x - o.x, q.y - o.y) < 170), y = o.y + Math.sin(o.t * 1.4) * 3; c.fillStyle = rgba(PALETTES[o.ep].shade, 0.24); c.beginPath(); c.ellipse(o.x + 6, o.y + 54, 22, 6, 0, 0, TAU); c.fill();
    if (s) { const p = new Path2D(); for (let k = 0; k < 14; k++) { const u = (o.t * 0.9 + hash2(k, 2, 7)) % 1, x = o.x - 18 + hash2(k, 3, 7) * 38; hole(p, 'blatt', x, y + 14 + u * 38, 1.5, Math.PI / 2); } c.fillStyle = '#d9f2ff'; c.strokeStyle = '#4b7fa0'; c.lineWidth = 0.9; c.stroke(p); c.fill(p); }
    cloud(o).put(c, o.x, y);
  },
  huhn(c, o) { perch(o).put(c, o.x, o.y + 8); const u = (o.t * 0.5) % 1, peck = u > 0.75 ? Math.sin(((u - 0.75) / 0.25) * Math.PI * 2) ** 2 : 0; c.save(); c.translate(o.x, o.y - 8); hen(o).put(c, 0, 0); spin(c, 7, -2, peck * 1.1, 1, 1, () => henHead(o).put(c, 0, -7)); c.restore(); if (Math.sin(o.t * 0.8) > 0.2) { c.fillStyle = '#fffaf0'; c.strokeStyle = '#2a2342'; c.lineWidth = 0.8; const p = P((q) => { q.ellipse(o.x + 24, o.y - 30, 11, 7.4, 0, 0.9, TAU + 0.4); q.lineTo(o.x + 15, o.y - 18); q.closePath(); }); c.fill(p); c.stroke(p); c.fillStyle = '#2a2342'; for (let k = 0; k < 3; k++) { c.beginPath(); c.arc(o.x + 19.6 + k * 4.4, o.y - 30, 1.2, 0, TAU); c.fill(); } } },
};
function leg(c, o) { turtleLeg(o).put(c, 0, 0, 1.15); }

// Wandernde Lichtpunkte zwischen zwei Stellen
function trail(c, x0, y0, x1, y1, t, color, a = 0.8) {
  const d = Math.hypot(x1 - x0, y1 - y0) || 1, gap = 17, p = new Path2D(); for (let r = (t * 22) % gap; r < d; r += gap) { const x = x0 + ((x1 - x0) * r) / d, y = y0 + ((y1 - y0) * r) / d; p.moveTo(x + 2, y); p.arc(x, y, 2, 0, TAU); }
  c.globalAlpha = a; c.lineWidth = 1.6; c.strokeStyle = 'rgba(42,35,66,0.7)'; c.stroke(p); c.fillStyle = color; c.fill(p); c.globalAlpha = 1;
}

// ---------- Abkürzung: mit der Schere ausgeschnittener Streifen, liegt im Standbild ----------
const along = (r, t) => { const u = 1 - t; return [u * u * r.ax + 2 * u * t * r.cx + t * t * r.bx, u * u * r.ay + 2 * u * t * r.cy + t * t * r.by]; };
function drawCutouts(c, state, info) {
  for (const r of state.roads ?? []) {
    if (!r.cutout) continue;
    const { view: v } = info, x0 = Math.min(r.ax, r.bx, r.cx) - 20, x1 = Math.max(r.ax, r.bx, r.cx) + 20, y0 = Math.min(r.ay, r.by, r.cy) - 20, y1 = Math.max(r.ay, r.by, r.cy) + 20;
    if (x1 < v.x0 || x0 > v.x1 || y1 < v.y0 || y0 > v.y1) continue;
    const pal = info.pal, dark = info.night > 0.5, n = Math.max(8, Math.round(r.len / 14)), a = 44 / r.len, pts = Array.from({ length: n + 1 }, (_, k) => along(r, a + ((1 - 2 * a) * k) / n)), path = P((p) => pts.forEach(([x, y], k) => (k ? p.lineTo(x, y) : p.moveTo(x, y))));
    c.save(); c.lineJoin = c.lineCap = 'round'; c.strokeStyle = rgba(pal.shade, 0.5); c.lineWidth = 12.5; c.stroke(path); c.strokeStyle = dark ? tone('#fffaf0', pal.night, 0.45) : '#fffaf0'; c.lineWidth = 9.5; c.stroke(path); c.strokeStyle = dark ? '#ffdf8a' : '#b4452f'; c.lineWidth = 1.5; c.setLineDash([6, 5]); c.stroke(path); c.setLineDash([]); c.restore();
  }
}

// ---------- Einbau ----------
export function installMarvels(renderer) {
  renderer.layers.still.push(drawCutouts);
  renderer.layers.live.push((ctx, state, info) => {
    const w = state.wonder; if (!w || !SHOW[w.kind]) return;
    // Die Logik bewegt im Halbsekundentakt, gezeichnet wird glatt dazwischen
    const lead = w.carried ? state.cults[0].leader : null, x = lead ? lead.x : w.x + (w.vx || 0) * (state.econT || 0), y = lead ? lead.y : w.y + (w.vy || 0) * (state.econT || 0), v = info.view;
    if ((x < v.x0 - 60 || x > v.x1 + 60 || y < v.y0 - 60 || y > v.y1 + 60) && w.kind !== 'tuer') return;
    const { t, zoom } = info, age = state.time - w.from, left = w.until - state.time, k = Math.min(1, age / 0.6, Math.max(0.05, left / 0.5));
    // Goldener Lochkranz: Hier gibt es etwas zu entdecken. In der Fernsicht bleibt nur er
    const far = info.level === 'weit', r = far ? 15 / zoom : ({ schildkroete: 84, papierwal: 76 }[w.kind] ?? 44) + Math.sin(t * 2) * 1.5;
    if (!w.carried) renderer.dots(ctx, x, y, r, zoom, GOLD, t * 0.25, 2);
    ctx.globalCompositeOperation = 'lighter'; glow(ctx, x, y, r * 1.25, GOLD, (far ? 0.6 : 0.22) + info.night * 0.25); ctx.globalCompositeOperation = 'source-over';
    if (far) return;
    const o = { state, w, x, y, t, zoom, ep: state.epoch, n: info.night > 0.5, night: info.night, dir: (w.vx || 0) < 0 ? -1 : 1 };
    if (k < 1) { ctx.translate(x, y); ctx.scale(k, k); ctx.translate(-x, -y); }   // klappt auf und wieder zu
    SHOW[w.kind](ctx, o);
  });
  const wide = (state, rid) => { const r = state.roads?.find((q) => q.id === rid); if (r) renderer.invalidate(Math.min(r.ax, r.bx, r.cx) - 20, Math.min(r.ay, r.by, r.cy) - 20, Math.abs(r.ax - r.bx) + Math.abs(r.cx - (r.ax + r.bx) / 2) * 2 + 60, Math.abs(r.ay - r.by) + Math.abs(r.cy - (r.ay + r.by) / 2) * 2 + 60); };
  Object.assign(renderer.fx, {
    wonder(F, e, at) { F.fold(at.x, at.y, 46, { color: GOLD, n: 10, life: 1.3 }); F.shafts(at.x, at.y, GOLD, 90, 10, 1.6); F.glow(at.x, at.y, GOLD, 90, 1.2); },
    wonderEnd(F, e, at) { if (e.good) { F.burst(at.x, at.y, GOLD, 26, 120, 1.4); F.rain(at.x, at.y, 80, '#fffaf0', 16, 2, 'zettel', 0.2); F.glow(at.x, at.y, GOLD, 110, 1.2); } else F.rain(at.x, at.y, 40, WEAR.ash ?? '#c9bba6', 8, 1.6, 'zettel'); },
    path(F, e, at, cult, state) { wide(state, e.rid); F.rain(at.x, at.y, 60, '#fffaf0', 14, 1.8, 'zettel'); F.glow(at.x, at.y, LIGHT.core, 70, 0.8); },
    pathEnd(F, e, at) { renderer.invalidate(at.x - 460, at.y - 460, 920, 920); F.rain(at.x, at.y, 40, '#fffaf0', 8, 1.4, 'zettel'); },
  });
}
