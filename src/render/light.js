// Licht und Stimmung (STYLE.md, Abschnitt 5): Tag und Nacht, Lichtsprites, Nebel.
// Reine Darstellung: nichts hiervon wirkt auf die Spielregeln.
import { NIGHT, LIGHT, hexToRgb, mix } from './palette.js';
import { hash2 } from '../core/rng.js';

export const DAY_LENGTH = 360;  // Spielsekunden je Tag
const DUSK = '#e9a66e';         // Dämmerungston (Multiplikation)

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

// Phase 0 = Morgen, 0.25 Mittag, 0.5 Abend, 0.75 Mitternacht
export function dayState(time) {
  const phase = (time / DAY_LENGTH) % 1;
  const s = Math.sin(phase * Math.PI * 2);
  const night = clamp01((-s - 0.25) / 0.6);
  // Dämmerung: warm um Morgen und Abend
  const dusk = clamp01(1 - Math.abs(s) / 0.35) * (1 - night);
  // Nebel: am Morgen dicht, mittags fast weg, nachts leicht
  const fog = 0.42 * clamp01(1 - Math.abs(phase < 0.5 ? phase : phase - 1) / 0.16) + 0.1 * night;
  return { phase, night, dusk, fog };
}

// Weicher Lichtfleck je Farbe, einmal vorgerendert
const glowCache = new Map();
function glowSprite(color) {
  let c = glowCache.get(color);
  if (!c) {
    c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    const [r, gr, b] = hexToRgb(color);
    const [cr, cg, cb] = mix(hexToRgb(LIGHT.core), [r, gr, b], 0.35);
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, `rgba(${cr | 0},${cg | 0},${cb | 0},0.7)`);
    grad.addColorStop(0.3, `rgba(${r},${gr},${b},0.32)`);
    grad.addColorStop(1, `rgba(${r},${gr},${b},0)`);
    g.fillStyle = grad; g.fillRect(0, 0, 64, 64);
    glowCache.set(color, c);
  }
  return c;
}

// Additiv zeichnen; der Aufrufer setzt globalCompositeOperation = 'lighter'
export function glow(ctx, x, y, r, color, a) {
  if (a <= 0.01) return;
  ctx.globalAlpha = Math.min(1, a);
  ctx.drawImage(glowSprite(color), x - r, y - r, r * 2, r * 2);
}

// Lasur über der ganzen Karte (Bildschirmkoordinaten): Dämmerung warm, Nacht in Epochenfarbe.
// Einfache Deckung statt Multiplikation: am Handy deutlich billiger.
export function drawTint(ctx, epoch, ds, w, h) {
  const a = ds.dusk * 0.22 + ds.night * 0.5;
  if (a < 0.01) return;
  const c = mix(hexToRgb(DUSK), hexToRgb(NIGHT[epoch]), ds.night / (ds.night + ds.dusk));
  ctx.globalAlpha = a;
  ctx.fillStyle = `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`;
  ctx.fillRect(0, 0, w, h);
  ctx.globalAlpha = 1;
}

// Nebel als Papierlasur: kachelbares Rauschen, zieht langsam über die Karte
const fogCache = new Map();
function fogPattern(ctx, paper) {
  let f = fogCache.get(paper);
  if (f) return f;
  const [pr, pg, pb] = hexToRgb(paper);
  const N = 96, P = 6;  // Pixel, Gitterperiode
  const c = document.createElement('canvas');
  c.width = c.height = N;
  const g = c.getContext('2d');
  const img = g.createImageData(N, N);
  const lattice = (i, j, o) => hash2(907 + o, ((i % P) + P) % P, ((j % P) + P) % P);
  const noise = (x, y, o) => {
    const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j;
    const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    const a = lattice(i, j, o), b = lattice(i + 1, j, o), cc = lattice(i, j + 1, o), d = lattice(i + 1, j + 1, o);
    return a + (b - a) * u + (cc - a) * v + (a - b - cc + d) * u * v;
  };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const v = noise(x / N * P, y / N * P, 0);
    const a = clamp01((v - 0.45) * 3.2);
    const o = (y * N + x) * 4;
    img.data[o] = pr; img.data[o + 1] = pg; img.data[o + 2] = pb; img.data[o + 3] = a * 255;
  }
  g.putImageData(img, 0, 0);
  f = { pattern: ctx.createPattern(c, 'repeat'), size: N };
  fogCache.set(paper, f);
  return f;
}

// Nebel wird klein (128 Pixel breit) für einen etwas größeren Ausschnitt gerendert,
// höchstens fünfmal je Sekunde, und dann vergrößert über die Karte gelegt.
export class Fog {
  constructor() {
    this.cv = document.createElement('canvas');
    this.at = -1;
    this.rect = null;
  }

  // In Weltkoordinaten: v = sichtbarer Bereich, t = Zeit in Sekunden
  draw(ctx, paper, ds, v, t) {
    if (ds.fog < 0.03) return;
    let r = this.rect;
    const inside = r && v.x0 >= r.x0 && v.y0 >= r.y0 && v.x1 <= r.x0 + r.w && v.y1 <= r.y0 + r.h && (v.x1 - v.x0) > r.w * 0.6;
    if (!inside || t - this.at > 0.2 || t < this.at) {
      const w = v.x1 - v.x0, h = v.y1 - v.y0;
      r = this.rect = { x0: v.x0 - w * 0.1, y0: v.y0 - h * 0.1, w: w * 1.2, h: h * 1.2 };
      const cv = this.cv;
      cv.width = 128; cv.height = Math.max(1, Math.round(128 * r.h / r.w));
      const g = cv.getContext('2d');
      const s = cv.width / r.w;
      g.setTransform(s, 0, 0, s, -r.x0 * s, -r.y0 * s);
      const f = fogPattern(g, paper);
      f.pattern.setTransform(new DOMMatrix().translate(t * 6, t * 2.5).scale(700 / f.size));
      g.fillStyle = f.pattern;
      g.fillRect(r.x0, r.y0, r.w, r.h);
      this.at = t;
    }
    ctx.globalAlpha = ds.fog;
    ctx.drawImage(this.cv, r.x0, r.y0, r.w, r.h);
    ctx.globalAlpha = 1;
  }
}
