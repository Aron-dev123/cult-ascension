// Titelbild: ein Leuchtkasten aus vielen Bögen hintereinander. Jede Lage wird einmal samt
// Schatten gebacken; danach bewegen sich nur Lochscheiben, Lagen und Licht.
import { PALETTES, cultLight, rgba, tone } from '../render/palette.js';
import { TAU, makeCanvas, texture, shadow, noShadow, P } from '../render/paper.js';
import { disc, hole } from '../render/patterns.js';
import { HOUSE, treeSprites } from './papertown.js';
import { figureCanvas, folk, FIG } from './figure.js';
import { hash2 } from '../core/rng.js';
import { MAT, isFlat } from './skin.js';
import { reduced } from './dom.js';

// Buchstaben aus vollen Papierformen mit schmalen Stegen: [Breite, Pfad(p, m)] in Höhe 1
const G = {
  C: [0.94, (p, m) => { p.moveTo(...m(0.5 + Math.cos(0.72) * 0.5, 0.5 + Math.sin(0.72) * 0.5)); arc(p, m, 0.5, 0.5, 0.5, 0.72, TAU - 0.72); arc(p, m, 0.5, 0.5, 0.12, TAU - 0.72, 0.72); p.closePath(); }],
  U: [0.9, (p, m) => { line(p, m, [[0, 0], [0.4, 0], [0.4, 0.62], [0.5, 0.62], [0.5, 0], [0.9, 0], [0.9, 0.55]]); arc(p, m, 0.45, 0.55, 0.45, 0, Math.PI); p.closePath(); }],
  L: [0.76, (p, m) => { line(p, m, [[0, 0], [0.4, 0], [0.4, 0.64], [0.76, 0.64], [0.76, 1], [0, 1]]); p.closePath(); }],
  T: [0.86, (p, m) => { line(p, m, [[0, 0], [0.86, 0], [0.86, 0.34], [0.63, 0.34], [0.63, 1], [0.23, 1], [0.23, 0.34], [0, 0.34]]); p.closePath(); }],
  A: [0.98, (p, m) => { line(p, m, [[0.3, 0], [0.68, 0], [0.98, 1], [0.59, 1], [0.49, 0.6], [0.39, 1], [0, 1]]); p.closePath(); }],
  S: [0.8, (p, m) => {
    line(p, m, [[0.8, 0], [0.26, 0]]); arc(p, m, 0.26, 0.26, 0.26, Math.PI * 1.5, Math.PI / 2); line(p, m, [[0.42, 0.52], [0.42, 0.7], [0, 0.7], [0, 1], [0.54, 1]], true); arc(p, m, 0.54, 0.74, 0.26, Math.PI / 2, -Math.PI / 2); line(p, m, [[0.4, 0.48], [0.4, 0.3], [0.8, 0.3]], true); p.closePath(); }],
  E: [0.7, (p, m) => { line(p, m, [[0, 0], [0.7, 0], [0.7, 0.28], [0.34, 0.28], [0.34, 0.36], [0.62, 0.36], [0.62, 0.62], [0.34, 0.62], [0.34, 0.7], [0.7, 0.7], [0.7, 1], [0, 1]]); p.closePath(); }],
  N: [0.9, (p, m) => { line(p, m, [[0, 0], [0.34, 0], [0.54, 0.42], [0.54, 0], [0.9, 0], [0.9, 1], [0.56, 1], [0.36, 0.58], [0.36, 1], [0, 1]]); p.closePath(); }],
  I: [0.38, (p, m) => { line(p, m, [[0, 0], [0.38, 0], [0.38, 1], [0, 1]]); p.closePath(); }],
  O: [1, (p, m) => { p.moveTo(...m(1, 0.5)); arc(p, m, 0.5, 0.5, 0.5, 0, TAU); p.closePath(); const a = m(0.5, 0.5), r = m(0.64, 0.5)[0] - a[0]; p.moveTo(a[0] + r, a[1]); p.arc(a[0], a[1], r, 0, TAU, true); }],
};
function line(p, m, pts, cont) { pts.forEach((q, k) => (k || cont ? p.lineTo(...m(...q)) : p.moveTo(...m(...q)))); }
function arc(p, m, x, y, r, a0, a1) { for (let k = 0; k <= 18; k++) { const a = a0 + ((a1 - a0) * k) / 18; p.lineTo(...m(x + Math.cos(a) * r, y + Math.sin(a) * r)); } }
const wordWidth = (w, gap) => [...w].reduce((s, c) => s + G[c][0] + gap, -gap);
function word(p, text, cx, y, h, gap = 0.11) { let x = cx - (wordWidth(text, gap) * h) / 2; for (const c of text) { const x0 = x; G[c][1](p, (u, v) => [x0 + u * h, y + v * h]); x += (G[c][0] + gap) * h; } }

const CULT = { id: 0, color: '#ffcf4a', sigil: { rays: 5, shape: 0, rot: 0.2, ring: true } };
let raf = 0, timer = 0, rebuild = null;
// Der Himmel im Titelbild folgt der Uhr des Geräts (?stunde=22 zum Ausprobieren): [Farben von der Lampe nach außen], Schleier über den Lagen
const HIMMEL = {
  morgen: { stops: ['#fffdf2', '#ffe9cf', '#ffc7a6', '#d98d9d', '#6d5a8c'], reach: 1.9, veil: ['#8a6a9a', 0.16] },
  tag: { stops: ['#ffffff', '#fff4cc', '#ffdc96', '#f2b172', '#b9696c'], reach: 9, veil: null },
  abend: { stops: ['#fffdf2', '#ffe9ab', '#ffbf62', '#e8785a', '#8a3b62'], reach: 2.3, veil: null },
  nacht: { stops: ['#fffdf2', '#ffdf9a', '#a35a7c', '#3c2458', '#170f30'], reach: 1.18, veil: ['#1b1238', 0.55], stars: true },
};
export function tageszeit(hour = +(new URLSearchParams(location.search).get('stunde') ?? new Date().getHours())) { return hour < 5 || hour >= 21 ? 'nacht' : hour < 9 ? 'morgen' : hour < 17 ? 'tag' : 'abend'; }
export function unmountTitle() { cancelAnimationFrame(raf); clearTimeout(timer); raf = 0; rebuild = null; }
// Handy gedreht oder Fenster gezogen: neu geschnitten wird erst, wenn die Größe steht. Bis dahin
// beschneidet object-fit das alte Bild, statt es zu verzerren
const resized = () => { clearTimeout(timer); if (rebuild) timer = setTimeout(() => rebuild?.(), 180); };

// cult: der zuletzt gespielte Kult steht auf dem Hügel (Farbe, Lehre, Rang)
export function mountTitle(cv, epoch, cult = null, t0 = performance.now()) {
  unmountTitle();
  const W = window.innerWidth, H = window.innerHeight, D = Math.min(2, window.devicePixelRatio || 1), pal = PALETTES[epoch], L = cultLight(CULT.color), M = MAT[epoch];
  window.addEventListener('resize', resized);   // mehrfach gemeldet zählt einmal
  rebuild = () => { if (cv.isConnected && (window.innerWidth !== W || window.innerHeight !== H)) mountTitle(cv, epoch, cult, t0); };
  cv.width = W * D; cv.height = H * D;
  const ctx = cv.getContext('2d'), menuH = cv.parentElement.querySelector('.tmenu')?.offsetHeight ?? 190, tex = M.tex;
  // Hochformat und Schreibtisch: Schrift oben, Bühne in der Mitte. Handy quer: Bühne links, Schrift über dem Menü rechts.
  const flat = isFlat(), half = flat ? W * 0.3 : W / 2, cx = flat ? W * 0.315 : W / 2, tx = flat ? W - 164 : cx, top = flat ? 44 : H * 0.285, bot = flat ? H - 24 : Math.max(top + 200, H - menuH - 34), u = Math.min(half / 187.5, (bot - top) / 366, 1.7), sun = top + 150 * u;
  const sky = HIMMEL[tageszeit()];
  const layer = (draw, veiled = false) => { const c = makeCanvas((W + 40) * D, H * D), g = c.getContext('2d'); g.scale(D, D); g.translate(20, 0); draw(g); if (veiled && sky.veil) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = rgba(...sky.veil); g.fillRect(-20, 0, W + 40, H); } return c; };
  // Bogen mit heller Schnittkante und Schatten auf die Lage dahinter
  const sheet = (g, path, col, rim, blur = 14, a = 0.6, grain = 0.7) => {
    shadow(g, D, 0, -blur * 0.18, blur, '#2a0f24', a); g.fillStyle = col; g.fill(path); noShadow(g); g.fillStyle = rim; g.fill(path);
    g.save(); g.clip(path); g.translate(0, 1.7); g.fillStyle = col; g.fill(path); g.globalAlpha = grain; g.fillStyle = texture(g, tex, 0.5); g.fillRect(-20, -4, W + 40, H + 8); g.restore();
  };
  const hills = (y, amp, freq, ph, seed) => P((p) => { p.moveTo(-24, H + 9); for (let x = -24; x <= W + 24; x += 5) p.lineTo(x, y + Math.sin(x * freq + ph) * amp + Math.sin(x * freq * 2.3 + ph * 2) * amp * 0.35 + (epoch === 'stamm' ? (hash2(seed, x, 1) - 0.5) * 2.6 : 0)); p.lineTo(W + 24, H + 9); p.closePath(); });
  // Öffnung im Rahmenbogen (Tunnelbuch)
  const frame = (rx, top, bot, seed, wob) => P((p) => { p.rect(-24, -6, W + 48, H + 12); const n = 90, my = (top + bot) / 2, ry = (bot - top) / 2; for (let k = 0; k <= n; k++) { const a = -(k / n) * TAU, sq = 0.78, c = Math.cos(a), s = Math.sin(a), j = 1 + (hash2(seed, k % n, 2) - 0.5) * wob + Math.sin(a * 5 + seed) * 0.02; const x = cx + Math.sign(c) * Math.abs(c) ** sq * rx * j, y = my + Math.sign(s) * Math.abs(s) ** sq * ry * j; k ? p.lineTo(x, y) : p.moveTo(x, y); } p.closePath(); });
  const punchAll = (g, p, soft = 6) => { g.save(); g.translate(-1, -1.4); g.fillStyle = rgba('#1a0b1e', 0.75); g.fill(p); g.restore(); shadow(g, D, 0, 0, soft, L.paper, 1); g.fillStyle = L.core; g.fill(p); noShadow(g); };

  const back = layer((g) => {
    const q = g.createRadialGradient(cx, sun, 10, cx, sun, Math.min(H * 0.62, half * sky.reach)); [0, 0.2, 0.42, 0.68, 1].forEach((at, k) => q.addColorStop(at, sky.stops[k]));
    g.fillStyle = q; g.fillRect(-20, 0, W + 40, H); g.globalAlpha = 0.6; g.fillStyle = texture(g, tex, 0.6); g.fillRect(-20, 0, W + 40, H);
    if (sky.stars) { const p = new Path2D(); for (let k = 0; k < 90; k++) { const a = hash2(31, k, 1) * TAU, r = (136 + hash2(31, k, 2) ** 1.6 * 230) * u; hole(p, k % 9 ? 'punkt' : 'linse', cx + Math.cos(a) * r, sun + Math.sin(a) * r, k % 9 ? 0.8 + hash2(31, k, 3) * 1.1 : 2.6, a); } g.globalAlpha = 1; punchAll(g, p, 4); }
  });
  const far = layer((g) => {
    sheet(g, hills(sun + 78 * u, 15, 0.017, 0.4, 1), '#f3a561', '#ffe2b0', 12, 0.35);
    for (let k = 0; k < 9; k++) treeSprites(epoch)[(k * 5) % 12].put(g, cx - half + (k / 4) * half + (hash2(4, k, 1) - 0.5) * 20, sun + (84 + hash2(4, k, 2) * 12) * u, 0.7 * u);
    g.globalCompositeOperation = 'source-atop'; g.fillStyle = rgba('#f0a064', 0.45); g.fillRect(-20, 0, W + 40, H); g.globalCompositeOperation = 'source-over';
  }, true);
  const houses = (g, list, k, tint) => { for (const [x, y, lit, i] of list) { g.save(); g.translate(x, y); g.scale(k, k); HOUSE[epoch](g, D * k, pal, { x: 0, y: 0, r: 12, rot: 1, v: (i * 0.29) % 0.9, k: i }, lit ? L : null, !!tint); g.restore(); } };
  const mid = layer((g) => {
    sheet(g, hills(sun + 112 * u, 13, 0.021, 2.2, 2), '#d9764f', '#ffc98a', 14, 0.5);
    houses(g, [[cx - 118 * u, sun + 112 * u, 1, 0], [cx - 82 * u, sun + 122 * u, 1, 4], [cx + 88 * u, sun + 120 * u, 1, 1], [cx + 124 * u, sun + 108 * u, 1, 3]], 1.25 * u);
  }, true);
  const crowd = layer((g) => {
    sheet(g, hills(sun + 150 * u, 9, 0.026, 4.6, 3), '#a3464f', '#ff9f7a', 16, 0.55);
    const pts = []; for (let k = 0; k < 34; k++) pts.push([cx + (hash2(9, k, 1) - 0.5) * half * 1.84, sun + (158 + hash2(9, k, 2) * 46) * u]);
    pts.sort((a, b) => a[1] - b[1]); pts.forEach(([x, y], k) => { if (Math.abs(x - cx) > 36 * u || y > sun + 186 * u) folk(epoch, CULT.color, k).put(g, x, y, (1.25 + (y - sun - 150 * u) / (70 * u)) * u); });
  }, true);
  const knoll = layer((g) => { sheet(g, P((p) => { p.moveTo(cx - 78 * u, sun + 175 * u); p.quadraticCurveTo(cx - 44 * u, sun + 92 * u, cx, sun + 90 * u); p.quadraticCurveTo(cx + 44 * u, sun + 92 * u, cx + 78 * u, sun + 175 * u); p.closePath(); }), '#b9574f', '#ffbd85', 12, 0.55); }, true);
  const wing = layer((g) => {
    // seitliche Kulissen: große Papierblätter
    for (const d of [-1, 1]) for (let k = 0; k < 6; k++) {
      const x = cx + d * half * 1.06, y = sun + (30 + k * 38) * u, a = (d < 0 ? 0 : Math.PI) + d * (0.62 - k * 0.25), l = (100 - Math.abs(k - 2) * 9) * u, c = Math.cos(a), s = Math.sin(a), at = (v, w) => [x + c * v - s * w, y - (s * v + c * w) * (d < 0 ? 1 : -1)];
      const leaf = P((p) => { p.moveTo(...at(-30, 0)); p.quadraticCurveTo(...at(l * 0.45, -17 * u), ...at(l, 0)); p.quadraticCurveTo(...at(l * 0.45, 17 * u), ...at(-30, 0)); p.closePath(); }), col = k % 2 ? '#7c3355' : '#6a2a50';
      sheet(g, leaf, col, '#e0787a', 10, 0.55); const cut = new Path2D(); for (let q = 0; q < 5; q++) for (const w of [-1, 1]) hole(cut, 'schlitz', ...at(l * (0.2 + q * 0.13), w * 5 * u * (1 - q * 0.12)), 1.7 * u, Math.atan2(at(1, 0)[1] - at(0, 0)[1], at(1, 0)[0] - at(0, 0)[0]) + w * 0.5); punchAll(g, cut, 4);
    }
    sheet(g, hills(sun + 214 * u, 8, 0.023, 1.1, 5), '#5c2549', '#d56a76', 16, 0.6);
  }, true);
  const mats = layer((g) => {
    sheet(g, frame(half * 0.95, top, bot, 5, 0.022), M.back, tone(M.back, L.core, 0.75), 18, 0.7);
    sheet(g, frame(half, top - 12, bot + 8, 9, 0.022), M.mid, tone(M.mid, '#ffb08a', 0.55), 18, 0.75, 0.22);
    sheet(g, frame(half * 1.06, top - 25, bot + 16, 13, 0.022), M.front, tone(M.front, '#c58aa8', 0.5), 20, 0.8, 0.18);
    // Schrift: Löcher im vordersten Bogen
    const S = flat ? 284 / wordWidth('ASCENSION', 0.13) : Math.min(W * 0.84 / wordWidth('ASCENSION', 0.13), 58 * u), big = flat ? Math.min(78, H - menuH - S - 84) : Math.min(W * 0.76 / wordWidth('CULT', 0.11), 96 * u), ty = flat ? 24 + (H - menuH - 34 - big - S) / 2 : Math.max(34, H * 0.255 - big - S - 40 * u);
    const letters = P((p) => { word(p, 'CULT', tx, ty, big); word(p, 'ASCENSION', tx, ty + big + 13 * u, S, 0.13); });
    g.save(); g.translate(1.6, 2.2); g.fillStyle = rgba(L.warm, 0.5); g.fill(letters); g.restore();
    shadow(g, D, 0, 0, 20, L.paper, 0.85); g.fillStyle = L.core; g.fill(letters); noShadow(g);
    g.save(); g.clip(letters); const q = g.createLinearGradient(0, ty, 0, ty + big + S + 14); q.addColorStop(0, '#fffdf0'); q.addColorStop(0.55, '#ffe79a'); q.addColorStop(1, '#ffc04d'); g.fillStyle = q; g.fillRect(-20, 0, W + 40, H);
    // Schnittkante wirft Schatten ins Loch; dahinter liegt eine zweite, gelochte Lage
    const row = new Path2D(); for (let y = ty + 6, k = 0; y < ty + big + S + 20; y += 9.5 * u, k++) for (let x = (k % 2) * 4.75 * u - 4; x < W + 8; x += 9.5 * u) hole(row, 'punkt', x, y, 1.25 * u, 0); g.fillStyle = rgba('#e8892c', 0.38); g.fill(row);
    const rim = new Path2D(); rim.rect(-60, -60, W + 120, H + 120); rim.addPath(letters); shadow(g, D, 2.2, 3.4, 4.5, '#5a1f1c', 0.85); g.fillStyle = M.front; g.fill(rim, 'evenodd'); noShadow(g); g.restore();
    // Lochborten im Rahmen
    const dots = new Path2D(); for (let x = 16; x < W - 10; x += 10) hole(dots, 'punkt', x, 17, x % 30 < 10 ? 2 : 1.2, 0); punchAll(g, dots, 5);
  });
  const LAGEN = [[far, 0.8], [mid, 1.6], [crowd, 2.4]], art = figureCanvas({ epoch, cult: { ...CULT, doctrine: 'weg', ...cult, id: 0 }, tier: 0, pose: 'goettlich' }, 2), ak = 0.62 * u;
  let odd = false;
  function frameDraw(now) {
    if (!cv.isConnected) { raf = 0; return; }
    raf = requestAnimationFrame(frameDraw);
    if ((odd = !odd) === false) return;   // 30 Bilder je Sekunde reichen dem ruhigen Bild
    const t = reduced() ? 0 : (now - t0) / 1000, sway = Math.sin(t * 0.4);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const put = (c, d) => ctx.drawImage(c, (-20 + sway * d) * D, 0);
    put(back, 0);
    ctx.setTransform(D, 0, 0, D, 0, 0);
    // Gegenläufige Lochscheiben vor der Lampe
    const R = 128 * u, sx = cx + sway * 0.4, l = ctx.createRadialGradient(sx, sun, 0, sx, sun, R * 1.25); l.addColorStop(0, '#ffffff'); l.addColorStop(0.75, '#fff4c4'); l.addColorStop(1, 'rgba(255,226,140,0)');
    ctx.fillStyle = l; ctx.fillRect(sx - R * 1.3, sun - R * 1.3, R * 2.6, R * 2.6);
    ctx.save(); ctx.translate(sx, sun); ctx.scale(u, u);
    disc(CULT, 128, { inner: 0.66, k: 1.25, scale: 2, color: '#e58a3a' }).put(ctx, 0, 0, t * 0.05); disc(CULT, 90, { inner: 0.42, k: 1, scale: 2, color: '#f7ad3f' }).put(ctx, 0, 0, -t * 0.09);
    ctx.restore(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    put(LAGEN[0][0], LAGEN[0][1]); put(LAGEN[1][0], LAGEN[1][1]); put(knoll, 1.8);
    ctx.setTransform(D, 0, 0, D, 0, 0); ctx.drawImage(art, cx + sway * 1.8 - (FIG.w / 2) * ak, sun + 100 * u - FIG.foot * ak, FIG.w * ak, FIG.h * ak); ctx.setTransform(1, 0, 0, 1, 0, 0);
    put(LAGEN[2][0], LAGEN[2][1]); put(wing, 3.6); put(mats, 5);
  }
  frameDraw(performance.now());
}
