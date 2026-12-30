// Lochsprachen der Kulte. Jeder Kult stanzt sein eigenes Muster ins Papier; die Art folgt
// aus seinem Zeichen (Form und Ring), Dichte aus den Strahlen, Drehung aus rot.
// assignPatterns sorgt je Partie dafür, dass nie zwei Kulte dieselbe Sprache sprechen.
import { hash2 } from '../core/rng.js';
import { TAU, makeCanvas, shadow, noShadow, P } from './paper.js';
import { cultLight, rgba, tone } from './palette.js';

export const PATTERN_NAMES = ['strahlen', 'spirale', 'wellen', 'augen', 'dreiecke', 'schuppen', 'doppelpunkte', 'blattpaare'];
// Einzelnes Leitloch je Sprache (Schilder, Laternen, Fenster): hole(p, HOLE_KIND[patternOf(cult)], …)
export const HOLE_KIND = ['keil', 'punkt', 'welle', 'auge', 'dreieck', 'sichel', 'doppel', 'blatt'];

const N = PATTERN_NAMES.length, chosen = new WeakMap();
const wish = (cult) => (((cult.sigil?.shape ?? 0) * 2 + (cult.sigil?.ring ? 1 : 0)) % N + N) % N;
export function patternOf(cult) { return chosen.get(cult) ?? wish(cult); }
// Vergibt die Sprachen in fester Reihenfolge (Kultnummer); wer zu spät kommt, nimmt die nächste freie. Auch erloschene Kulte
// behalten ihre: Sonst bekäme ein abtrünniger Kult nach dem Laden eine andere als im laufenden Spiel.
export function assignPatterns(cults) {
  const used = new Set(cults.filter((c) => chosen.has(c)).map((c) => chosen.get(c)));
  for (const c of cults) {
    if (chosen.has(c)) continue;
    let k = wish(c); for (let q = 0; q < N && used.has(k); q++) k = (k + 3) % N;
    chosen.set(c, k); used.add(k);
  }
}

// Ein Loch in Pfad p: Form, Ort, Größe, Drehung (rot zeigt nach außen)
export function hole(p, kind, x, y, s, rot) {
  const c = Math.cos(rot), n = Math.sin(rot), at = (u, v) => [x + c * u - n * v, y + n * u + c * v];
  if (kind === 'schlitz') {
    const [ax, ay] = at(-s * 1.7, 0), [bx, by] = at(s * 1.7, 0), w = s * 0.62;
    p.moveTo(...at(-s * 1.7, w)); p.arc(ax, ay, w, rot + Math.PI / 2, rot + Math.PI * 1.5); p.arc(bx, by, w, rot - Math.PI / 2, rot + Math.PI / 2); p.closePath(); return;
  }
  if (kind === 'keil') { p.moveTo(...at(-s * 2, -s * 0.28)); p.lineTo(...at(s * 2, -s * 0.8)); p.lineTo(...at(s * 2, s * 0.8)); p.lineTo(...at(-s * 2, s * 0.28)); p.closePath(); return; }
  if (kind === 'dreieck') { p.moveTo(...at(s * 1.25, 0)); p.lineTo(...at(-s * 0.8, s * 1.15)); p.lineTo(...at(-s * 0.8, -s * 1.15)); p.closePath(); return; }
  if (kind === 'sichel') {
    p.moveTo(...at(-s * 0.5, -s * 1.7)); p.quadraticCurveTo(...at(s * 1.7, 0), ...at(-s * 0.5, s * 1.7)); p.quadraticCurveTo(...at(s * 0.45, 0), ...at(-s * 0.5, -s * 1.7)); p.closePath(); return;
  }
  if (kind === 'welle') {
    const L = s * 3, w = s * 0.5;
    p.moveTo(...at(-w, -L)); p.bezierCurveTo(...at(-w + s * 1.6, -L * 0.35), ...at(-w - s * 1.6, L * 0.35), ...at(-w, L));
    p.lineTo(...at(w, L)); p.bezierCurveTo(...at(w - s * 1.6, L * 0.35), ...at(w + s * 1.6, -L * 0.35), ...at(w, -L)); p.closePath(); return;
  }
  if (kind === 'auge') {
    p.moveTo(...at(0, -s * 2.1)); p.quadraticCurveTo(...at(s * 2, 0), ...at(0, s * 2.1)); p.quadraticCurveTo(...at(-s * 2, 0), ...at(0, -s * 2.1)); p.closePath();
    p.moveTo(x + s * 0.55, y); p.arc(x, y, s * 0.55, 0, TAU, true); return;
  }
  if (kind === 'doppel') { for (const d of [-1.45, 1.45]) { const [u, v] = at(d * s, 0); p.moveTo(u + s, v); p.arc(u, v, s, 0, TAU); } return; }
  if (kind === 'blatt') {  // zwei Blätter an einem Stiel, nach außen geöffnet
    for (const d of [-1, 1]) { p.moveTo(...at(-s * 1.3, d * s * 0.25)); p.quadraticCurveTo(...at(s * 0.1, d * s * 2.3), ...at(s * 1.9, d * s * 1.7)); p.quadraticCurveTo(...at(s * 1.3, d * s * 0.25), ...at(-s * 1.3, d * s * 0.25)); p.closePath(); }
    return;
  }
  p.moveTo(x + s, y); p.arc(x, y, s, 0, TAU);  // 'punkt' und Unbekanntes
}

// Läuft alle Löcher eines Musters zwischen r0 und r1 ab: emit(Form, Radius, Winkel, Größe, Drehung zur Außenrichtung)
export function eachHole(cult, r0, r1, emit, k = 1) {
  const g = cult.sigil, rot = g.rot, dense = 0.92 + (g.rays % 4) * 0.055;  // Strahlenzahl des Zeichens → Dichte
  const rings = (first, step, len, kind, size, twist = 0.5, turn = null) => {
    for (let r = r0 + first * k, q = 0; r < r1; r += step * k, q++) {
      const n = Math.max(6, Math.floor((TAU * r * dense) / (len * k)));
      for (let i = 0; i < n; i++) emit(kind, r, rot + ((i + (q % 2) * twist) / n) * TAU, size * k, turn ? turn(i) : 0);
    }
  };
  switch (patternOf(cult)) {
    case 0: {  // Strahlen aus Keilschlitzen
      const n0 = 16 + Math.round(g.rays / 2) * 2;
      for (let q = 0, r = r0 + 9 * k; r < r1; r += 16 * k, q++) {
        const dbl = r > 62 * k ? 2 : 1, n = n0 * dbl, dbl2 = r > 118 * k ? 2 : 1;
        for (let i = 0; i < n * dbl2; i++) emit('keil', r + (i % 2 ? 4 * k : 0), rot + (i / (n * dbl2)) * TAU, (i % (dbl * dbl2) ? 2.5 : 3.3) * k, 0);
      }
      break;
    }
    case 1: {  // Spirale aus Punkten, nach außen wachsend
      const c = 6.9 * k;
      for (let n = Math.floor((r0 / c) ** 2) + 2; c * Math.sqrt(n) < r1; n++) emit('punkt', c * Math.sqrt(n), rot + n * 2.39996, (2 + (n % 3 === 0 ? 1.5 : 0)) * k, 0);
      break;
    }
    case 2: rings(9, 13, 22, 'welle', 3); break;  // Wellenbänder
    case 3:  // Augen, dazwischen Punktreihen
      for (let r = r0 + 11 * k, q = 0; r < r1; r += 13 * k, q++) {
        const eye = q % 2 === 0, n = Math.max(6, Math.floor((TAU * r) / ((eye ? 25 : 12) * k)));
        for (let i = 0; i < n; i++) emit(eye ? 'auge' : 'punkt', r, rot + ((i + (q % 4 === 2 ? 0.5 : 0)) / n) * TAU, (eye ? 4.2 : 1.6) * k, 0);
      }
      break;
    case 4:  // Dreieckskränze, abwechselnd nach innen und außen
      for (let r = r0 + 9 * k, q = 0; r < r1; r += 13.5 * k, q++) { const n = 2 * Math.max(4, Math.floor((TAU * r) / (26 * k))); for (let i = 0; i < n; i++) emit('dreieck', r, rot + ((i + (q % 2)) / n) * TAU, 3.9 * k, i % 2 ? Math.PI : 0); }
      break;
    case 5: rings(9, 10.5, 16, 'sichel', 4); break;  // Schuppen
    case 6: rings(10, 16.5, 15, 'doppel', 2.3); break;  // Doppelpunkte: Paare in Reihen
    default: rings(10, 14.5, 19, 'blatt', 2.9);  // Blattpaare
  }
}

// ---------- Gelochte Scheiben: Heiligenscheine, Tempelräder, Titelsonne ----------
// Die Löcher sind echte Löcher (durchsichtig); das Licht liegt als eigene Scheibe darunter.
const discs = new Map();
export function disc(cult, R, { inner = 0.3, k = 1, scale = 3, color = null, rim = true } = {}) {
  const key = `${patternOf(cult)}|${cult.sigil.rot}|${cult.sigil.rays}|${cult.color}|${R}|${inner}|${k}|${scale}|${color}`;
  let d = discs.get(key);
  if (d) return d;
  if (discs.size > 60) discs.clear();
  const L = cultLight(cult.color), h = R + 5, cv = makeCanvas(h * 2 * scale, h * 2 * scale), g = cv.getContext('2d');
  g.setTransform(scale, 0, 0, scale, h * scale, h * scale);
  // Randform je Muster: Strahlenzacken, Punktbogen, Wellen …
  const kind = patternOf(cult), teeth = Math.round(R * (kind === 3 || kind === 7 ? 0.5 : 0.7)) * 2;
  const edge = P((p) => {
    for (let i = 0; i <= 180; i++) {
      const a = (i / 180) * TAU, w = kind === 0 || kind === 4 ? Math.abs(((a / TAU) * teeth) % 2 - 1) : Math.abs(Math.sin((a * teeth) / 2));
      const r = R * (1 - (rim ? 0.1 : 0) * w);
      i ? p.lineTo(Math.cos(a) * r, Math.sin(a) * r) : p.moveTo(r, 0);
    }
    p.closePath(); p.moveTo(R * inner, 0); p.arc(0, 0, R * inner, 0, TAU, true);
  });
  const col = color ?? L.paper;
  g.fillStyle = tone(col, '#fffdf0', 0.6); g.fill(edge);
  g.save(); g.clip(edge); g.translate(0.5, 0.7); g.fillStyle = col; g.fill(edge);
  const shade = g.createLinearGradient(-R, -R, R, R); shade.addColorStop(0, rgba('#fffdf0', 0.32)); shade.addColorStop(0.5, rgba('#fffdf0', 0)); shade.addColorStop(1, rgba(L.cut, 0.42));
  g.fillStyle = shade; g.fillRect(-R, -R, R * 2, R * 2); g.restore();
  const holes = new Path2D(), dark = new Path2D();
  eachHole(cult, R * inner - 3 * k, R * 0.88, (f, r, a, s, o) => { const x = Math.cos(a) * r, y = Math.sin(a) * r; hole(holes, f, x, y, s, a + o); hole(dark, f, x - 0.35, y - 0.5, s * 1.18, a + o); }, k);
  g.fillStyle = L.cut; g.fill(dark);
  g.globalCompositeOperation = 'destination-out'; g.fill(holes); g.globalCompositeOperation = 'source-over';
  d = { cv, h, put(c, x, y, rotation, z = 1) { c.save(); c.translate(x, y); c.rotate(rotation); c.drawImage(cv, -h * z, -h * z, h * 2 * z, h * 2 * z); c.restore(); } };
  discs.set(key, d);
  return d;
}

// Weicher Schatten einer Scheibe
const discShadows = new Map();
export function discShadow(color) {
  let c = discShadows.get(color);
  if (!c) {
    c = makeCanvas(128, 128); const g = c.getContext('2d');
    g.setTransform(1, 0, 0, 1, 64, 64); shadow(g, 1, 0, 0, 14, color, 0.55); g.fillStyle = rgba(color, 0.55);
    g.beginPath(); g.arc(0, 0, 46, 0, TAU); g.fill(); noShadow(g);
    discShadows.set(color, c);
  }
  return c;
}

export const holeNoise = (s, k, m) => hash2(s * 131 + 17, k, m);
