// Heiligtümer als Papierlaternen und Aufstell-Architektur. Der feste Teil wird je Zustand
// einmal gebacken; lebendig bleiben nur gelochte Drehscheiben, Flammen und der Lichtkegel.
import { PALETTES, LIGHT, cultLight, tone, rgba } from './palette.js';
import { hash2 } from '../core/rng.js';
import { TAU, bake, piece, P, poly, blobPath, rectPath, shadow, noShadow, texture } from './paper.js';
import { disc, hole, patternOf, eachHole } from './patterns.js';
import { nightTone } from './sprites.js';
import { glow } from './light.js';

export const FOOTPRINT = { altar: 18, tempel: 44, statue: 24 };
const ngon = (x, y, r, n, rot = 0) => P((p) => poly(p, Array.from({ length: n }, (_, k) => [x + Math.cos(rot + (k / n) * TAU) * r, y + Math.sin(rot + (k / n) * TAU) * r])));
const star = (x, y, r, n, q, rot = 0) => P((p) => poly(p, Array.from({ length: n * 2 }, (_, k) => { const a = rot + (k / (n * 2)) * TAU, d = k % 2 ? r * q : r; return [x + Math.cos(a) * d, y + Math.sin(a) * d]; })));
const lamp = (g, S, path, L, b = 4) => { shadow(g, S, 0, 0, b, L.core, 0.95); g.fillStyle = L.core; g.fill(path); noShadow(g); };
const holesOf = (draw) => { const p = new Path2D(); draw(p); return p; };

// Gefalteter Stehstein/Kartonpfosten: zwei Flächen, Schatten weg von der Lampe
function prism(g, S, pal, x, y, w, h, a, col, N) {
  const c = Math.cos(a), s = Math.sin(a), at = (u, v) => [x + c * u - s * v, y + s * u + c * v];
  g.fillStyle = rgba(pal.shade, 0.36); g.beginPath(); g.moveTo(...at(0, -w / 2)); g.lineTo(...at(h * 2, -w * 0.8)); g.lineTo(...at(h * 2, w * 0.8)); g.lineTo(...at(0, w / 2)); g.fill();
  piece(g, S, P((p) => poly(p, [at(-h / 2, -w / 2), at(h * 0.35, -w * 0.62), at(h / 2, 0), at(h * 0.35, w * 0.62), at(-h / 2, w / 2)])), N(col), { lift: 2.4, shade: pal.shade });
  g.fillStyle = rgba('#fffdf2', 0.42); g.beginPath(); g.moveTo(...at(-h / 2, -w / 2)); g.lineTo(...at(-h / 2, w / 2)); g.lineTo(...at(-h * 0.08, w * 0.3)); g.lineTo(...at(-h * 0.08, -w * 0.36)); g.fill();
}

const DRAW = {
  stamm: {
    // Feuerstelle: Papierlaterne im Kranz gefalteter Steine
    altar(g, S, pal, L, N) {
      piece(g, S, blobPath(0, 0, 18, 4, 14, 0.05), N(pal.house2), { lift: 2.6, shade: pal.shade, edge: 0.6, tex: texture(g, 'faser', 0.3) });
      lamp(g, S, P((p) => p.arc(0, 0, 11, 0, TAU)), L, 7);
      for (let k = 0; k < 8; k++) prism(g, S, pal, Math.cos((k / 8) * TAU + 0.2) * 13.4, Math.sin((k / 8) * TAU + 0.2) * 13.4, 7, 6.4, (k / 8) * TAU + 0.2, pal.rock, N);
    },
    // Steinkreis: Lichtgrube mit Drehscheibe, zehn aufgestellte Steine mit langen Schatten
    tempel(g, S, pal, L, N, b) {
      piece(g, S, blobPath(0, 0, 45, 7, 20, 0.03), N(tone(pal.hill1, L.dark, 0.25)), { lift: 3.4, shade: pal.shade, edge: 0.8, light: N(pal.core), tex: texture(g, 'faser', 0.35) });
      piece(g, S, star(0, 0, 40, 20, 0.9), L.dark, { lift: 1.6, shade: pal.shade, edge: 0.6 });
      lamp(g, S, P((p) => p.arc(0, 0, 22, 0, TAU)), L, 11);
      const h = holesOf((p) => { for (let k = 0; k < 20; k++) hole(p, 'punkt', Math.cos((k / 20) * TAU) * 41.4, Math.sin((k / 20) * TAU) * 41.4, 0.95, 0); }); g.fillStyle = L.core; g.fill(h);
      // Lichtbahnen zwischen den Steinen, Schatten dahinter
      const N0 = 9, at = (k, r) => [Math.cos((k / N0) * TAU - Math.PI / 2) * r, Math.sin((k / N0) * TAU - Math.PI / 2) * r * 0.96];
      g.fillStyle = rgba(L.warm, 0.6); for (let k = 0; k < N0; k++) { const a = at(k + 0.36, 24), b = at(k + 0.64, 24), c = at(k + 0.7, 40), d = at(k + 0.3, 40); g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.lineTo(...c); g.lineTo(...d); g.fill(); }
      const stones = Array.from({ length: N0 }, (_, k) => ({ k, p: at(k, 34) })).sort((u, v) => u.p[1] - v.p[1]);
      for (const { k, p: [x, y] } of stones) {
        const w = 6.2 + hash2(k, 2, 2) * 1.6, t = 17 + hash2(k, 3, 3) * 5, back = y < 6, face = back ? tone('#d8ccbd', L.warm, 0.55) : N('#9d9088'), side = back ? tone('#a3948a', L.deep, 0.35) : N('#6f635f');
        g.fillStyle = rgba(pal.shade, 0.42); const l = Math.hypot(x, y); g.beginPath(); g.moveTo(x - w * 0.9, y); g.lineTo(x + w * 0.9, y); g.lineTo(x + (x / l) * 15 + w, y + (y / l) * 13 + 3); g.lineTo(x + (x / l) * 15 - w, y + (y / l) * 13 + 3); g.fill();
        piece(g, S, P((q) => poly(q, [[x + w * 0.5, y + 1], [x + w * 0.42, y - t], [x + w * 1.05, y - t + 3], [x + w * 1.15, y - 0.5]])), side, { lift: 1, shade: pal.shade, edge: 0.3 });
        piece(g, S, P((q) => poly(q, [[x - w, y + 1.5], [x - w * 0.82, y - t + 2.5], [x - w * 0.1, y - t - 1], [x + w * 0.5, y - t], [x + w * 0.6, y + 1.5]])), face, { lift: 1.2, shade: pal.shade, a: 0.55, edge: 0.45, tex: texture(g, 'faser', 0.22) });
        const m = holesOf((q) => hole(q, ['keil', 'punkt', 'welle', 'auge', 'dreieck', 'sichel'][b.pat], x - w * 0.2, y - t * 0.52, b.pat === 2 ? 1.5 : 2, b.pat === 3 || b.pat === 5 ? Math.PI / 2 : -Math.PI / 2)); lamp(g, S, m, L, 2.4);
      }
    },
    // Totem: hoher Leuchtturm aus drei Masken mit Flügeln
    statue(g, S, pal, L, N) {
      piece(g, S, blobPath(0, 2, 16, 9, 12, 0.06), N(pal.house2), { lift: 2.4, shade: pal.shade, edge: 0.6 });
      g.save(); g.transform(1, 0, -0.9, 0.55, 0, 4); shadow(g, S, 26, 16, 5, pal.shade, 0.5); g.restore(); noShadow(g);
      g.fillStyle = rgba(pal.shade, 0.34); g.beginPath(); g.moveTo(-7, 6); g.lineTo(7, 6); g.lineTo(38, 26); g.lineTo(26, 30); g.fill();
      for (const d of [-1, 1]) for (let q = 2; q >= 0; q--) piece(g, S, P((p) => { p.moveTo(d * 6, -20 - q * 2); p.quadraticCurveTo(d * (17 + q * 2), -31 + q * 5, d * (25 - q * 2), -27 + q * 7); p.quadraticCurveTo(d * 17, -19 + q * 5, d * 6, -12); p.closePath(); }), q % 2 ? L.warm : L.deep, { lift: 1.6, shade: pal.shade });
      const cols = [L.dark, L.deep, L.paper];
      [[9.4, 7, 14], [8.6, -7, 14], [7.8, -21, 14]].forEach(([w, y, h], q) => {
        const b = P((p) => { p.moveTo(-w, y); p.lineTo(-w * 1.12, y - h * 0.55); p.lineTo(-w * 0.8, y - h); p.lineTo(w * 0.8, y - h); p.lineTo(w * 1.12, y - h * 0.55); p.lineTo(w, y); p.quadraticCurveTo(0, y + 3, -w, y); p.closePath(); });
        piece(g, S, b, cols[q], { lift: 2.2, shade: pal.shade, a: 0.6, tex: texture(g, 'faser', 0.25) });
        g.save(); g.clip(b); g.fillStyle = rgba(pal.shade, 0.25); g.fillRect(0, y - 20, 20, 30); g.restore();
        lamp(g, S, holesOf((p) => { hole(p, q === 1 ? 'auge' : 'dreieck', -w * 0.45, y - h * 0.58, q === 1 ? 1.7 : 1.9, q === 1 ? Math.PI / 2 : Math.PI / 2); hole(p, q === 1 ? 'auge' : 'dreieck', w * 0.45, y - h * 0.58, q === 1 ? 1.7 : 1.9, Math.PI / 2); p.moveTo(-w * 0.5, y - h * 0.24); p.quadraticCurveTo(0, y - h * (q === 2 ? 0.02 : 0.36), w * 0.5, y - h * 0.24); p.quadraticCurveTo(0, y - h * (q === 2 ? -0.16 : 0.12), -w * 0.5, y - h * 0.24); }), L, 2.5);
      });
      for (const k of [-2, 2, -1, 1, 0]) { const a = -Math.PI / 2 + k * 0.4, l = 13 - Math.abs(k) * 1.6, c = Math.cos(a), s = Math.sin(a), at = (u, v) => [c * u - s * v, -34 + s * u + c * v]; piece(g, S, P((p) => { p.moveTo(...at(0, -1.6)); p.quadraticCurveTo(...at(l * 0.6, -3.2), ...at(l, 0)); p.quadraticCurveTo(...at(l * 0.6, 3.2), ...at(0, 1.6)); p.closePath(); }), k % 2 ? L.warm : L.paper, { lift: 1, shade: pal.shade }); }
    },
  },
  mittel: {
    // Schrein: Laternenhäuschen mit Bogenöffnung und Goldkante
    altar(g, S, pal, L, N) {
      piece(g, S, ngon(0, 2, 17, 8, 0.39), N(pal.plaza), { lift: 2.4, shade: pal.shade, edge: 0.6, light: N(pal.gilt) });
      piece(g, S, P((p) => { p.moveTo(-9, 8); p.lineTo(-9, -10); p.lineTo(9, -10); p.lineTo(9, 8); p.closePath(); }), N('#e2dccd'), { lift: 3.4, shade: pal.shade });
      lamp(g, S, P((p) => { p.moveTo(-5, 7); p.lineTo(-5, -2); p.quadraticCurveTo(-5, -8, 0, -9.5); p.quadraticCurveTo(5, -8, 5, -2); p.lineTo(5, 7); p.closePath(); }), L, 5);
      piece(g, S, P((p) => { p.moveTo(-13, -8); p.lineTo(0, -23); p.lineTo(13, -8); for (let k = 5; k > 0; k--) p.quadraticCurveTo(-13 + (k - 0.5) * 5.2, -4.6, -13 + (k - 1) * 5.2, -8); p.closePath(); }), L.deep, { lift: 2, shade: pal.shade, light: pal.gilt, edge: 0.7 });
      g.fillStyle = L.core; g.fill(holesOf((p) => { hole(p, 'punkt', 0, -15, 1.5, 0); hole(p, 'punkt', -4, -11.5, 1, 0); hole(p, 'punkt', 4, -11.5, 1, 0); }));
    },
    // Tempel: sechs Giebelflügel um einen dreistufigen Laternenturm
    tempel(g, S, pal, L, N) {
      piece(g, S, ngon(0, 0, 46, 12, 0.26), N(pal.plaza), { lift: 3, shade: pal.shade, edge: 0.8, light: N(pal.gilt), tex: texture(g, 'buetten', 0.35) });
      g.fillStyle = L.core; g.fill(holesOf((p) => { for (let k = 0; k < 36; k++) hole(p, 'punkt', Math.cos((k / 36) * TAU) * 42, Math.sin((k / 36) * TAU) * 42, 1, 0); }));
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * TAU + 0.52, c = Math.cos(a), s = Math.sin(a), at = (u, v) => [c * u - s * v, s * u + c * v];
        const b = P((p) => poly(p, [at(8, -7), at(36, -9.5), at(41, 0), at(36, 9.5), at(8, 7)])), slate = N(k % 2 ? '#5f7894' : '#7189a3');
        piece(g, S, b, slate, { lift: 4.4, shade: pal.shade, a: 0.55, light: pal.gilt, edge: 0.7, tex: texture(g, 'buetten', 0.25) });
        // zwei Dachflächen, Schindelbögen, Goldfirst, Lichtgauben
        const l = (1 + Math.cos(a - Math.PI / 2 - Math.PI * 1.25)) / 2;
        for (const q of [-1, 1]) { const e = q < 0 ? l : 1 - l; g.fillStyle = e > 0.5 ? rgba('#fffdf2', (e - 0.4) * 0.6) : rgba(pal.shade, (0.6 - e) * 0.62); g.beginPath(); g.moveTo(...at(8, 0)); g.lineTo(...at(41, 0)); g.lineTo(...at(36, q * 9.5)); g.lineTo(...at(8, q * 7)); g.fill(); }
        g.strokeStyle = rgba(pal.shade, 0.34); g.lineWidth = 0.7; for (let u = 14; u < 36; u += 4.4) { g.beginPath(); g.moveTo(...at(u, -8)); g.quadraticCurveTo(...at(u + 2.6, -4), ...at(u, 0)); g.quadraticCurveTo(...at(u + 2.6, 4), ...at(u, 8)); g.stroke(); }
        g.strokeStyle = pal.gilt; g.lineWidth = 1.7; g.beginPath(); g.moveTo(...at(10, 0)); g.lineTo(...at(41, 0)); g.stroke();
        lamp(g, S, holesOf((p) => { for (const v of [-4.6, 4.6]) hole(p, 'dreieck', ...at(31, v), 1.9, a); }), L, 2.4);
      }
      piece(g, S, ngon(0, 0, 24, 12), N('#e6dfcf'), { lift: 5, shade: pal.shade, light: pal.gilt, edge: 0.8 });
      lamp(g, S, P((p) => p.arc(0, 0, 20, 0, TAU)), L, 7);
    },
    // Standbild: Figur auf Stufensockel, hebt eine Laterne
    statue(g, S, pal, L, N) {
      [[20, 0], [15.5, -2.5], [11, -5]].forEach(([r, y], q) => piece(g, S, ngon(0, 3 + y, r, 8, 0.39), N(q % 2 ? '#c4bfc0' : '#dcd7d2'), { lift: 2.4, shade: pal.shade, light: q === 2 ? pal.gilt : null, edge: 0.6 }));
      g.fillStyle = rgba(pal.shade, 0.32); g.beginPath(); g.moveTo(-5, 1); g.lineTo(6, 1); g.lineTo(34, 21); g.lineTo(25, 24); g.fill();
      for (const [w, b, c] of [[9.5, 2, L.dark], [7.4, 0, L.deep], [5, -2, L.paper]]) piece(g, S, P((p) => { p.moveTo(-w, b); p.quadraticCurveTo(-w * 0.7, -18, -w * 0.4, -28); p.lineTo(w * 0.4, -28); p.quadraticCurveTo(w * 0.7, -18, w, b); p.quadraticCurveTo(0, b + 3.4, -w, b); p.closePath(); }), c, { lift: 1.8, shade: pal.shade });
      piece(g, S, P((p) => poly(p, [[2, -26], [13, -40], [16, -38], [6, -21]])), L.deep, { lift: 1.6, shade: pal.shade });
      piece(g, S, P((p) => p.arc(0, -32, 4.6, 0, TAU)), '#fbf1df', { lift: 1.4, shade: pal.shade }); piece(g, S, P((p) => poly(p, [[-5.4, -33], [0, -45], [5.4, -33]])), L.deep, { lift: 1, shade: pal.shade, light: pal.gilt });
      piece(g, S, P((p) => poly(p, [[10, -42], [15, -50], [20, -42], [18.6, -34], [11.4, -34]])), L.dark, { lift: 1.4, shade: pal.shade, light: pal.gilt }); lamp(g, S, P((p) => p.ellipse(15, -39.5, 2.8, 4, 0, 0, TAU)), L, 6);
    },
  },
  neu: {
    // Kiosk: Pappkasten mit Streifenmarkise und Lichttafel
    altar(g, S, pal, L, N) {
      shadow(g, S, 7, 7, 4, pal.shade, 0.5); g.fillStyle = N('#8d6c44'); g.fillRect(-14, -8, 28, 20); noShadow(g);
      piece(g, S, P((p) => p.rect(-14, -2, 28, 14)), N('#c79f6c'), { lift: 0.6, shade: pal.shade, tex: texture(g, 'wellpappe', 0.25) });
      lamp(g, S, P((p) => p.rect(-10.5, 1, 21, 6.4)), L, 4);
      piece(g, S, P((p) => p.rect(-14, -17, 28, 15)), N('#e4e1d6'), { lift: 0, shade: pal.shade, tex: texture(g, 'zeitung', 0.22) });
      for (let k = 0; k < 6; k++) piece(g, S, P((p) => { const x = -15 + k * 5; p.moveTo(x, -4); p.lineTo(x + 5, -4); p.lineTo(x + 5, 2); p.arc(x + 2.5, 2, 2.5, 0, Math.PI); p.closePath(); }), k % 2 ? '#fbf6ea' : L.deep, { lift: 1, shade: pal.shade, edge: 0.3 });
      piece(g, S, P((p) => p.arc(0, -15, 7.6, 0, TAU)), L.dark, { lift: 2, shade: pal.shade }); lamp(g, S, P((p) => p.arc(0, -15, 4.8, 0, TAU)), L, 4);
    },
    // Versammlungshalle: großer Kartonbau, Sheddach, runde Öffnung mit Drehscheibe
    tempel(g, S, pal, L, N) {
      piece(g, S, rectPath(0, 5, 96, 72), N('#b9bbc0'), { lift: 1.6, shade: pal.shade, tex: texture(g, 'zeitung', 0.3) });
      shadow(g, S, 12, 10, 6, pal.shade, 0.55); g.fillStyle = N('#8d6c44'); g.fillRect(-38, -20, 80, 52); noShadow(g);
      const wall = P((p) => p.rect(-38, 18, 80, 14)); piece(g, S, wall, N('#a98151'), { lift: 0, shade: pal.shade, tex: texture(g, 'wellpappe', 0.25) });
      g.fillStyle = L.core; g.fill(holesOf((p) => { for (let k = 0; k < 15; k++) for (let q = 0; q < 2; q++) p.rect(-35 + k * 5.1, 21 + q * 5, 3, 3); }));
      piece(g, S, P((p) => p.rect(-43, -33, 80, 52)), N('#d4ab75'), { lift: 0, shade: pal.shade, edge: 0.8, tex: texture(g, 'wellpappe', 0.3) });
      for (const x of [-41, 23]) for (let k = 0; k < 5; k++) { piece(g, S, P((p) => p.rect(x, -31 + k * 9.8, 12, 8)), N('#5d8fb8'), { lift: 1.4, shade: pal.shade, tex: texture(g, 'blaupause', 0.2) }); g.fillStyle = L.core; g.fillRect(x + 1, -25.4 + k * 9.8, 10, 1.6); }
      piece(g, S, ngon(-3, -7, 26, 24), N('#8d6c44'), { lift: 3, shade: pal.shade }); lamp(g, S, P((p) => p.arc(-3, -7, 21, 0, TAU)), L, 7);
    },
    // Leuchtsäule: Litfaßrolle mit Rasterringen
    statue(g, S, pal, L, N) {
      piece(g, S, P((p) => p.rect(-16, -10, 32, 26)), N('#a9acb3'), { lift: 1.6, shade: pal.shade, tex: texture(g, 'blaupause', 0.25) });
      g.fillStyle = rgba(pal.shade, 0.36); g.beginPath(); g.moveTo(-9, 6); g.lineTo(9, 8); g.lineTo(44, 32); g.lineTo(32, 36); g.fill();
      const b = P((p) => { p.moveTo(-9.5, -34); p.lineTo(-9.5, 5); p.quadraticCurveTo(0, 11, 9.5, 5); p.lineTo(9.5, -34); p.closePath(); });
      piece(g, S, b, L.deep, { lift: 2, shade: pal.shade });
      g.save(); g.clip(b); const q = g.createLinearGradient(-10, 0, 10, 0); q.addColorStop(0, rgba('#fffdf0', 0.45)); q.addColorStop(0.4, rgba('#fffdf0', 0)); q.addColorStop(1, rgba(L.cut, 0.6)); g.fillStyle = q; g.fillRect(-12, -40, 24, 56); g.restore();
      lamp(g, S, holesOf((p) => { for (let r = 0; r < 7; r++) for (let k = -2; k <= 2; k++) p.rect(k * 3.5 - 1, -29 + r * 4.8 + Math.abs(2 - Math.abs(k)) * 0.7, 2, 0.8 + r * 0.42); }), L, 2);
      piece(g, S, P((p) => p.ellipse(0, -35, 12.5, 6.5, 0, 0, TAU)), '#e8e4da', { lift: 2, shade: pal.shade }); lamp(g, S, P((p) => p.ellipse(0, -35.5, 8, 3.8, 0, 0, TAU)), L, 5);
    },
  },
};

// Lichtöffnung mit Drehscheibe: [x, y, Radius] je Tempel
const WHEEL = { stamm: [0, 0, 22], mittel: [0, 0, 20], neu: [-3, -7, 21] };
const HEAD = { stamm: [0, -26], mittel: [15, -40], neu: [0, -35] };

const SCALE = [1, 2, 3.4], cache = new Map();
export function clearBuildingCache() { cache.clear(); }
function body(state, b, lod, night) {
  const c = state.cults[b.cid], key = `${state.epoch}${b.type}${b.level}${b.kraft ? 1 : 0}${c.color}${lod}${night}`;
  let e = cache.get(key);
  if (e) return e;
  if (cache.size > 90) cache.clear();
  const pal = PALETTES[state.epoch], L = cultLight(c.color), r = FOOTPRINT[b.type], half = r + 34;
  e = bake(half, half, SCALE[lod], (g, S) => {
    const N = night ? (h) => nightTone(pal, h, 0.62) : (h) => h;
    if (b.kraft) { // steht auf einem Kraftort: Strahlenschnitte im Boden
      lamp(g, S, holesOf((p) => { for (let k = 0; k < 24; k++) { const a = (k / 24) * TAU; hole(p, 'keil', Math.cos(a) * (r + 12), Math.sin(a) * (r + 12), k % 2 ? 2 : 3, a); } }), { core: LIGHT.core }, 4);
    }
    // Ausstattung: Kranz kleiner Laternen, je Stufe dichter
    const lanterns = (front) => { const n = b.level * 7; for (let k = 0; k < n; k++) { const a = (k / n) * TAU + 0.3, x = Math.cos(a) * (r + 7), y = Math.sin(a) * (r + 6); if (y > 0 !== front) continue; piece(g, S, ngon(x, y, 3.5, 6, a), L.deep, { lift: 1.5, shade: pal.shade, edge: 0.3 }); lamp(g, S, P((p) => p.arc(x, y, 1.5, 0, TAU)), L, 3); } };
    lanterns(false); DRAW[state.epoch][b.type](g, S, pal, L, N, { ...b, pat: patternOf(c) }); lanterns(true);
  });
  cache.set(key, e);
  return e;
}

// Lichtkegel der Säulen: geworfene Lochschablone des Kults
const beams = new Map();
function beam(cult) {
  const L = cultLight(cult.color), key = cult.color + patternOf(cult);
  let e = beams.get(key);
  if (e) return e;
  e = bake(84, 60, 2, (g) => {
    g.translate(-80, 0);
    const cone = P((p) => { p.moveTo(8, -5); p.quadraticCurveTo(70, -19, 138, -38); p.quadraticCurveTo(156, 0, 138, 38); p.quadraticCurveTo(70, 19, 8, 5); p.closePath(); });
    const q = g.createLinearGradient(0, 0, 150, 0); q.addColorStop(0, rgba(L.core, 0.95)); q.addColorStop(0.45, rgba(L.warm, 0.72)); q.addColorStop(1, rgba(L.paper, 0.12));
    g.fillStyle = q; g.fill(cone); g.clip(cone);
    g.globalCompositeOperation = 'destination-out'; const cut = new Path2D();
    for (let r = 34, k = 1; r < 150; r += 20 * k, k *= 1.1) for (let i = -2; i <= 2; i++) hole(cut, ['keil', 'punkt', 'welle', 'auge', 'dreieck', 'sichel'][patternOf(cult)], r, i * r * 0.115, r * 0.036, 0);
    g.globalAlpha = 0.72; g.fillStyle = '#000'; g.fill(cut);
  });
  beams.set(key, e);
  return e;
}
export function drawBeam(ctx, state, b, night) {
  // zeigt vom nächsten Ort weg, damit der Kegel keine Häuser überstrahlt
  let near = null, nd = 1e9;
  for (const s of state.settlements) { const d = Math.hypot(s.x - b.x, s.y - b.y); if (d < nd) { nd = d; near = s; } }
  const c = state.cults[b.cid], a = Math.atan2(b.y - near.y, b.x - near.x) + (hash2(b.id, 3, 3) - 0.5) * 0.7, [hx, hy] = HEAD[state.epoch], k = 1 + b.level * 0.15;
  ctx.save(); ctx.translate(b.x + hx * 0.3, b.y + hy * 0.15); ctx.rotate(a); ctx.globalAlpha = 0.62 + night * 0.38; beam(c).put(ctx, 80 * k, 0, k); ctx.restore(); ctx.globalAlpha = 1;
}

export function drawBuildingBody(ctx, state, b, lod, night) {
  if (night < 1) body(state, b, lod, false).put(ctx, b.x, b.y);
  if (night > 0) { ctx.globalAlpha *= night; body(state, b, lod, true).put(ctx, b.x, b.y); ctx.globalAlpha = 1; }
}

// Bewegliche Teile
export function drawBuildingLive(ctx, state, b, t) {
  const c = state.cults[b.cid], L = cultLight(c.color);
  if (b.type === 'tempel') {
    const [x, y, r] = WHEEL[state.epoch];
    ctx.fillStyle = L.core; ctx.beginPath(); ctx.arc(b.x + x, b.y + y, r - 1, 0, TAU); ctx.fill();
    if (b.level > 0) disc(c, r, { inner: 0.3, k: 0.62, color: L.deep }).put(ctx, b.x + x, b.y + y, -t * 0.16);
    disc(c, r, { inner: 0.2, k: 0.56 }).put(ctx, b.x + x, b.y + y, t * 0.22, b.level ? 0.74 : 1);
  } else if (b.type === 'altar' && state.epoch === 'stamm') {
    // Papierflamme: drei Blütenlagen, gegeneinander flackernd
    [[10, L.deep, 0.5], [7.4, L.paper, -0.7], [4.6, L.core, 0.9]].forEach(([r, col, w], q) => {
      ctx.save(); ctx.translate(b.x, b.y - q * 1.6); ctx.rotate(Math.sin(t * 2.1 + b.id + q) * 0.18 + t * w * 0.3); const f = 1 + Math.sin(t * 9 + q * 2 + b.id) * 0.07; ctx.scale(f, f);
      ctx.fillStyle = col; ctx.fill(petals(r)); ctx.restore();
    });
  }
}

// Nächtlicher Lichthof eines Heiligtums, liegt im Standbild
export function drawBuildingGlow(ctx, state, b, night) {
  const [hx, hy] = b.type === 'statue' ? HEAD[state.epoch] : [0, 0];
  ctx.globalCompositeOperation = 'lighter';
  glow(ctx, b.x + hx, b.y + hy, (b.type === 'tempel' ? 74 : 40) * (1 + b.level * 0.1), cultLight(state.cults[b.cid].color).deep, night * 0.3);
  ctx.globalCompositeOperation = 'source-over';
}
const petalCache = new Map();
function petals(r) { let p = petalCache.get(r); if (!p) petalCache.set(r, (p = star(0, 0, r, 7, 0.52))); return p; }

// Bild eines Gebäudes für die Oberfläche (Baumenü): im beleuchteten Fenster
export function buildingIcon(epoch, type, cult, size = 64) {
  const pal = PALETTES[epoch], L = cultLight(cult.color), S = 2;
  const cv = document.createElement('canvas'); cv.width = cv.height = size * S;
  const g = cv.getContext('2d'); g.scale(S, S);
  const bg = g.createRadialGradient(size / 2, size / 2, 2, size / 2, size / 2, size * 0.72); bg.addColorStop(0, L.warm); bg.addColorStop(0.7, L.paper); bg.addColorStop(1, L.deep);
  g.fillStyle = bg; g.fillRect(0, 0, size, size);
  const holes = new Path2D(); eachHole(cult, 24, size * 0.8, (f, r, a, s, o) => hole(holes, f, size / 2 + Math.cos(a) * r, size / 2 + Math.sin(a) * r, s, a + o), 0.62); g.fillStyle = L.core; g.fill(holes);
  const st = { epoch, cults: { [cult.id]: cult } }, b = { id: 5, cid: cult.id, type, x: 0, y: 0, level: 0, kraft: false };
  const k = type === 'tempel' ? 0.62 : type === 'statue' ? 0.88 : 1.3;
  g.translate(size / 2, size / 2 + (type === 'statue' ? 13 : type === 'altar' && epoch !== 'stamm' ? 5 : 0)); g.scale(k, k);
  drawBuildingBody(g, st, b, 2, 0); drawBuildingLive(g, st, b, 1);
  return cv.toDataURL();
}
