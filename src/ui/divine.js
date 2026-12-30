// Göttlicher Zug: je Lehre eine kurze Papierszene auf der Duellbühne, von links gesehen; für den Rivalen gespiegelt.
// Jedes Teil wird einmal gebacken wie die Figuren, bewegt wird nur über CSS (style.css, .szene). Maße in Einheiten der Figur
// (Füße bei 0, Kopf bei 168, siehe figure.js), damit nichts Gesicht oder Lebensstapel verdeckt.
import { PALETTES, STUFF, cultLight, tone } from '../render/palette.js';
import { TAU, makeCanvas, piece, P, poly, shadow, noShadow, texture } from '../render/paper.js';
import { hole } from '../render/patterns.js';
import { hash2 } from '../core/rng.js';
import { imageClass } from './figure.js';

const PAD = 12, S = 2, TEX = { stamm: 'faser', mittel: 'buetten', neu: 'wellpappe' };

// Ein Teil: Mitte unten bei (x, y), w × h groß; draw zeichnet nach oben (y negativ)
function part(Z, name, [x, y, w, h], draw, cls = '', k = 0) {
  const art = imageClass(`zug|${Z.ep}|${Z.color}|${name}`, () => {
    const cv = makeCanvas((w + PAD * 2) * S, (h + PAD * 2) * S), g = cv.getContext('2d'); g.setTransform(S, 0, 0, S, (w / 2 + PAD) * S, (h + PAD) * S);
    const cut = (path, col, o = {}) => piece(g, S, path, col, { lift: 3, shade: Z.pal.shade, a: 0.5, edge: 1, tex: texture(g, TEX[Z.ep], 0.5), ...o });
    // Loch: dunkle Schnittkante, dahinter Licht
    const punch = (path, b = 5, col = Z.L.core) => { g.save(); g.translate(-0.8, -1); g.fillStyle = Z.L.cut; g.fill(path); g.restore(); shadow(g, S, 0, 0, b, Z.L.paper, 1); g.fillStyle = col; g.fill(path); noShadow(g); };
    draw({ g, cut, punch }); return cv;
  });
  return `<i class="teil ${cls} ${art}" style="--x:${x};--y:${y - PAD};--w:${w + PAD * 2};--h:${h + PAD * 2};--k:${k}"></i>`;
}
// Bogenkette, je Epoche anders geschnitten: gerissen, mit der Schere, mit dem Laser
function points(ep, curves, seed) {
  const out = [], n = ep === 'neu' ? 3 : 10;
  for (const [a, b, c, d] of curves) for (let k = out.length ? 1 : 0; k <= n; k++) {
    const t = k / n, s = 1 - t, at = (i) => s * s * s * a[i] + 3 * s * s * t * b[i] + 3 * s * t * t * c[i] + t * t * t * d[i], j = (q) => (ep === 'stamm' && k % n ? (hash2(seed, out.length, q) - 0.5) * 2 : 0);
    out.push([at(0) + j(1), at(1) + j(2)]);
  }
  return out;
}
const shape = (pts) => P((p) => poly(p, pts));
const holes = (f) => { const p = new Path2D(); f(p); return p; };
const scrap = (Z, k, col, w, h) => part(Z, `schnipsel${k}`, [0, 0, w, h], ({ cut }) => cut(shape([[-w / 2, -h], [w / 2, -h * 0.86], [w / 2 - 0.8, 0], [-w / 2 + 1, -h * 0.1]]), col, { lift: 1.4, edge: 0.6 }));

// Flamme als Bogenkette aus [Griff, Griff, Punkt]: Bauch, Zungen, Spitze
const flame = (Z, [start, ...arcs], seed) => { let a = start; return points(Z.ep, arcs.map(([b, c, d]) => { const q = [a, b, c, d]; a = d; return q; }), seed); };
const FEUER = [
  [[-6, 0], [[-42, -2], [-56, -34], [-38, -62]], [[-31, -74], [-35, -88], [-45, -100]], [[-23, -95], [-14, -82], [-13, -68]], [[-15, -98], [-3, -120], [16, -148]], [[12, -120], [19, -104], [25, -84]], [[30, -92], [34, -100], [45, -114]], [[42, -90], [55, -70], [52, -40]], [[49, -12], [30, 0], [-6, 0]]],
  [[-2, -3], [[-30, -4], [-38, -30], [-26, -51]], [[-21, -60], [-24, -69], [-30, -78]], [[-14, -74], [-7, -62], [-5, -50]], [[-5, -76], [4, -90], [14, -108]], [[12, -88], [36, -66], [36, -36]], [[36, -10], [18, -3], [-2, -3]]],
  [[1, -7], [[-18, -7], [-23, -26], [-12, -41]], [[-5, -50], [0, -58], [1, -74]], [[8, -58], [23, -46], [22, -27]], [[22, -12], [12, -7], [1, -7]]],
];
// Felsen: drei Bögen hintereinander, vorn heller und niedriger
const rock = (Z, name, box, pts, k) => part(Z, name, box, ({ cut, punch }) => {
  const M = STUFF[Z.ep], cols = [tone(M.stone, Z.pal.shade, 0.42), tone(M.stone, Z.pal.shade, 0.16), tone(M.stone, '#fffdf0', 0.3)];
  [1, 0.76, 0.5].forEach((q, i) => { const o = pts.map(([x, y], j) => [x * (1 - i * 0.07) + (i - 1) * 1.5, y * q + (y && Z.ep !== 'neu' ? (hash2(box[2] + i, j, 5) - 0.5) * 5 : 0)]); cut(shape(points(Z.ep === 'neu' ? 'mittel' : Z.ep, o.slice(1).map((b, j) => [o[j], o[j], b, b]), i + box[2])), cols[i], { lift: i ? 3 : 5 }); });
  const w = box[2], h = box[3]; punch(holes((p) => { for (let c = 0; c < 2; c++) for (let j = 0, n = Math.floor(w / 15) - c; j < n; j++) hole(p, c ? 'punkt' : 'keil', (j - (n - 1) / 2) * 11, -h * (0.13 + c * 0.13), c ? 1.6 : 2, Math.PI / 2); }));
}, 'hoch', k);
const star = (n, r, deep, tw = 0) => Array.from({ length: n * 2 }, (_, k) => { const a = (k / (n * 2)) * TAU + tw, q = k % 2 ? r * deep : r; return [Math.cos(a) * q, Math.sin(a) * q]; });

// Felder: ich, mitte, gegner = Fußpunkt, an dem die Teile hängen. hinten = hinter den Figuren
const field = (at, html) => `<div class="feld ${at}">${html}</div>`;
const SCENES = {
  // Drei Feuerlagen wachsen vor dem Gott und rollen zum Gegner
  flamme(Z) {
    const { L } = Z, layer = (k, col) => part(Z, `feuer${k}`, [0, 0, 112, 150], ({ cut, punch }) => {
      const pts = flame(Z, FEUER[k], 3 + k); cut(shape(pts), col, { lift: k ? 3 : 5 });
      if (k < 2) punch(holes((p) => { let d = 9; pts.forEach(([x, y], i) => { const [u, v] = pts[i - 1] ?? [x, y]; d += Math.hypot(x - u, y - v); if (d < 10 || y > -12) return; d = 0; hole(p, 'punkt', 2 + (x - 2) * 0.86, -48 + (y + 48) * 0.86, k ? 1.4 : 1.9, 0); }); }));
      else punch(holes((p) => { p.moveTo(3, -46); p.quadraticCurveTo(15, -26, 3, -13); p.quadraticCurveTo(-9, -24, 3, -46); }), 10);
    }, 'zack', k);
    return { vorn: field('mitte', `<div class="zug">${layer(0, tone(L.deep, L.dark, 0.6))}${layer(1, L.deep)}${layer(2, L.warm)}</div>`) + field('mitte', Array.from({ length: 7 }, (_, k) => `<div class="funke" style="--x:${-20 + (k * 37) % 54};--y:${50 + (k * 29) % 80};--k:${k}">${scrap(Z, k % 3, [L.warm, L.deep, L.core][k % 3], 6, 5)}</div>`).join('')) };
  },
  // Felsen schieben sich schützend vor den Gott
  fels: (Z) => ({
    hinten: field('ich', rock(Z, 'fels0', [-84, -2, 58, 86], [[-28, 0], [-24, -46], [-6, -84], [12, -66], [26, 0]], 1)),
    vorn: field('ich', rock(Z, 'fels1', [98, -2, 64, 116], [[-31, 0], [-27, -58], [-8, -114], [12, -100], [24, -44], [31, 0]], 0) + rock(Z, 'fels2', [66, -8, 44, 66], [[-21, 0], [-16, -44], [2, -64], [14, -42], [21, 0]], 2) + Array.from({ length: 6 }, (_, k) => `<div class="staub" style="--x:${52 + k * 14};--y:${(k % 3) * 5};--k:${k}">${scrap(Z, 'f', STUFF[Z.ep].sheet2, 6, 5)}</div>`).join('')),
  }),
  // Windbögen ziehen hinter dem Gott durch, gelochte Tritte bleiben zurück
  ausweichen(Z) {
    const { L, pal } = Z, wind = (name, x, y, w, col, k) => part(Z, name, [x, y, w, 52], ({ cut, punch }) => {
      // Papierband: wird vom Schweif her breiter und rollt sich am Ende ein
      const e = w / 2 - 25, mid = Array.from({ length: 61 }, (_, i) => { const t = i / 60; if (t < 0.6) { const q = t / 0.6, u = 1 - q; return [u * u * -w / 2 + 2 * u * q * -w * 0.12 + q * q * e, u * u * -16 + 2 * u * q * -34 + q * q * -6, 1 + q * 4.4]; } const q = (t - 0.6) / 0.4, a = Math.PI / 2 - q * TAU * 1.3, r = 21 - q * 15; return [e + Math.cos(a) * r, -27 + Math.sin(a) * r, 5.4 - q * 3.2]; });
      const edge = (d) => mid.map(([x, y, b], i) => { const [u, v] = mid[Math.max(0, i - 1)], [m, n] = mid[Math.min(60, i + 1)], l = Math.hypot(m - u, n - v) || 1; return [x - ((n - v) / l) * b * d, y + ((m - u) / l) * b * d]; });
      cut(shape([...edge(1), ...edge(-1).reverse()]), col); punch(holes((p) => { for (let i = 12; i < 40; i += 3) hole(p, 'punkt', mid[i][0], mid[i][1], 1.6, 0); }), 3);
    }, 'wehen', k);
    return { vorn: field('ich', wind('wind2', -14, 22, 240, pal.paper, 4)), hinten: field('ich', wind('wind0', -6, 216, 262, pal.paper, 0) + wind('wind1', 4, 78, 256, L.warm, 2)) + field('ich', Array.from({ length: 5 }, (_, k) => part(Z, 'tritt', [66 + k * 15, k % 2 ? -4 : -14, 14, 8], ({ punch }) => punch(holes((p) => { p.ellipse(1.5, -4, 4.4, 2.5, 0, 0, TAU); p.moveTo(-3.4, -4); p.ellipse(-5, -4, 1.7, 1.9, 0, 0, TAU); }), 4), 'tritt', k)).join('')) };
  },
  // Fest: gelochte Sterne drehen sich hinter dem Gott, Girlande, Schnipsel
  rausch(Z) {
    const { L, pal } = Z, cream = pal.paper, disc = (name, n, r, deep, col, kind, cls) => part(Z, name, [0, 168 - r, r * 2, r * 2], ({ g, cut, punch }) => { g.translate(0, -r); cut(shape(star(n, r, deep)), col, { lift: 4 }); punch(holes((p) => { for (let i = 0; i < n; i++) { const a = (i / n) * TAU; hole(p, kind, Math.cos(a) * r * 0.86, Math.sin(a) * r * 0.86, r * 0.03, a); for (const d of [-0.32, 0.32]) hole(p, 'punkt', Math.cos(a + d * TAU / n) * r * 0.74, Math.sin(a + d * TAU / n) * r * 0.74, r * 0.016, a); } })); }, cls);
    const sag = (u) => Math.abs(Math.sin(u * TAU)) * 20, flags = Array.from({ length: 11 }, (_, k) => { const u = (k + 0.5) / 11; return `<div class="wimpel" style="left:${(u * 100).toFixed(1)}cqw;--y:${(-sag(u)).toFixed(1)};--k:${k}">${part(Z, `wimpel${k % 3}`, [0, -26, 20, 26], ({ cut, punch }) => { cut(shape([[-10, -26], [10, -26], [0, 0]]), [L.deep, cream, L.warm][k % 3], { lift: 2.4 }); punch(holes((p) => hole(p, 'punkt', 0, -17, 2.4, 0)), 3, k % 3 === 1 ? L.paper : L.core); })}</div>`; }).join('');
    return { hinten: field('ich', disc('stern0', 11, 122, 0.8, tone(L.deep, L.dark, 0.35), 'keil', 'kreisel') + disc('stern1', 9, 104, 0.82, L.paper, 'dreieck', 'kreisel zurueck')) + field('oben', `<svg class="leine" viewBox="0 0 100 24" preserveAspectRatio="none"><path d="${Array.from({ length: 41 }, (_, k) => `${k ? 'L' : 'M'}${k * 2.5} ${(sag(k / 40) + 2).toFixed(1)}`).join('')}"/></svg>${flags}`),
      vorn: field('oben', Array.from({ length: 14 }, (_, k) => `<div class="konfetti" style="left:${(k * 47) % 98}cqw;--k:${k}">${scrap(Z, `k${k % 4}`, [L.deep, cream, L.warm, tone(L.deep, L.dark, 0.4)][k % 4], 9, 5.5)}</div>`).join('')) };
  },
  // Augenkarten klappen hinter dem Gegner auf und starren ihn an
  trugbild(Z) {
    const { L } = Z, eye = (x, y, s, k) => part(Z, `auge${s}${k % 2}`, [x, y - s * 0.8, s * 2.5, s * 1.6], ({ g, cut, punch }) => {
      const lens = (q, h) => P((p) => { p.moveTo(-s * q, 0); p.quadraticCurveTo(0, -s * h, s * q, 0); p.quadraticCurveTo(0, s * h, -s * q, 0); p.closePath(); }); g.translate(0, -s * 0.8);
      cut(lens(1.25, 1.5), k % 2 ? L.deep : L.dark, { lift: 4 }); punch(holes((p) => { for (let i = -3; i <= 3; i++) hole(p, 'schlitz', i * s * 0.23, -s * (0.57 - Math.abs(i) ** 1.7 * 0.034), s * 0.055, Math.PI / 2 + i * 0.2); }), 3);
      punch(lens(0.86, 0.8), 6); cut(P((p) => p.arc(0, 0, s * 0.3, 0, TAU)), L.cut, { lift: 1.4, edge: 0.7 }); punch(P((p) => p.arc(-s * 0.06, -s * 0.07, s * 0.09, 0, TAU)), 3);
    }, 'auge', k);
    return { hinten: field('gegner', [[-80, 262, 32], [80, 260, 32], [104, 200, 24], [106, 134, 22], [-88, 80, 32], [88, 60, 26]].map(([x, y, s], k) => eye(x, y, s, k)).join('')) };
  },
  // Eine Waage zwischen beiden pendelt sich aus
  ausgleich(Z) {
    const { L, O, pal } = Z, M = STUFF[Z.ep], bowl = (x, name, C) => `<div class="schale" style="--x:${x};--y:0">${part(Z, name, [0, -66, 36, 66], ({ g, cut, punch }) => {
      g.strokeStyle = M.dark; g.lineWidth = 1.3; g.beginPath(); for (const d of [-1, 1]) { g.moveTo(0, -65); g.lineTo(d * 15, -15); } g.stroke();
      for (let i = 0; i < 4; i++) cut(P((p) => p.rect(-11 + (i % 2), -19 - i * 4.4, 21, 4)), i % 2 ? pal.paper : C.deep, { lift: 1, edge: 0.6 });
      cut(P((p) => { p.moveTo(-17, -16); p.quadraticCurveTo(0, 14, 17, -16); p.closePath(); }), M.gold); punch(holes((p) => { for (let i = -2; i <= 2; i++) hole(p, 'punkt', i * 5, -10.5 + Math.abs(i) * 0.4, 1.3, 0); }), 3);
    })}</div>`;
    return { vorn: field('mitte', part(Z, 'pfosten', [0, -6, 44, 126], ({ cut, punch }) => { cut(shape([[-20, 0], [-14, -8], [14, -8], [20, 0]]), M.wood); cut(shape([[-4.5, -6], [-3, -122], [3, -122], [4.5, -6]]), tone(M.wood, '#fffdf0', 0.16)); punch(holes((p) => { for (let i = 0; i < 6; i++) hole(p, 'schlitz', 0, -22 - i * 14, 1.5, Math.PI / 2); }), 3); }, 'hoch')
      + `<div class="balken" style="--x:0;--y:112">${bowl(-43, 'schale0', L)}${bowl(43, 'schale1', O)}${part(Z, 'arm', [0, -8, 100, 18], ({ g, cut, punch }) => { g.translate(0, -8); cut(P((p) => { p.moveTo(-48, 2); p.quadraticCurveTo(0, -12, 48, 2); p.lineTo(47, 5.5); p.quadraticCurveTo(0, 1, -47, 5.5); p.closePath(); }), M.gold); cut(shape(star(9, 8.5, 0.78)), L.warm, { lift: 1.6 }); punch(P((p) => p.arc(0, 0, 2.6, 0, TAU)), 4); })}</div>`) };
  },
};

// side: 'a' = eigener Gott links, 'b' = Rivale rechts (gespiegelt); color und other = Farben der beiden
export function divineScene(id, side, color, other) {
  if (!SCENES[id]) return '';
  const ep = document.body.dataset.epoch ?? 'stamm', s = SCENES[id]({ ep, pal: PALETTES[ep], color: id === 'ausgleich' ? `${color}${other}` : color, L: cultLight(color), O: cultLight(other) });
  return ['hinten', 'vorn'].map((z) => (s[z] ? `<div class="szene s-${id} ${side} ${z}" aria-hidden="true">${s[z]}</div>` : '')).join('');
}
