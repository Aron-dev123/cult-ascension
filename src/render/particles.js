// Effektkasten aus Papier und Licht. Alles in Weltkoordinaten, mit festen Obergrenzen.
//
// Bausteine (letztes Argument jeweils Optionen { delay, life, … }, delay = Sekunden bis zum Start):
//   hush(x, y, r)         dunkelt den Boden um ein Wunder kurz ab, damit Licht ohne Blenden wirkt
//   tension(x, y, r)      Papier spannt sich: Falten laufen zur Mitte, Löcher deuten sich an (Ankündigung)
//   tear(x, y, rot, len)  Riss, der aufgeht und Licht freigibt
//   fold(x, y, r)         Bögen klappen rundum hoch
//   shafts(x, y, color, r, n, life)  Lichtschäfte, steigen vom Rand des Orts nach außen
//   wave(x, y, cult, r, life, flaps)  Lochwelle in der Sprache des Kults, auf Wunsch mit klappenden Bögen
//   rain(x, y, r, color, n, life, shape)  Papierregen: 'tropfen' | 'blatt' | 'asche' | 'zettel'
//   curtain(x, y, r, color)  Schleierbahn senkt sich
//   zigzag(x, y, rot, len)   Zickzack der Zwietracht, die Hälften rücken auseinander
//   sprouts(x, y, r)      Triebe entfalten sich ringsum und bleiben eine Weile
//   drums(x, y, r)        Trommelringe
//   beckon(x, y, r, color)  Lichtpunkte strömen zur Mitte
//   crack(x, y, rot, len) verzweigter Sprung, bleibt eine Weile
//   bolt(x, y)            gezackter Riss vom Himmel
//   traces(x, y, cult, r) Nachglimmen: einzelne Löcher bleiben offen
//   dazu burst, rise, glow, text
// Helligkeit ist gedeckelt (drawGlows), Bodeneffekte sparen Orte und Bauwerke aus (avoid).
// MIRACLES enthält je Wunder einen Ablauf aus Ankündigung, Höhepunkt, Nachwirkung; ein eigenes
// Modul kann Einträge über renderer.miracles ersetzen.
import { glow } from './light.js';
import { cultLight, rgba, tone, LIGHT, WEAR } from './palette.js';
import { hash2 } from '../core/rng.js';
import { TAU, P, poly, makeCanvas, bake, piece, shadow, noShadow } from './paper.js';
import { hole, eachHole, HOLE_KIND, patternOf } from './patterns.js';

const MAX = 160, MAX_ACTS = 36;
const FONT = "'Barlow Semi Condensed','Bahnschrift','Segoe UI',Roboto,sans-serif";
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const ease = (u) => 1 - (1 - u) * (1 - u);
const jag = (seed, n, len, amp) => Array.from({ length: n + 1 }, (_, k) => [(k / n - 0.5) * len, (hash2(seed, k, 1) - 0.5) * 2 * amp * Math.sin((k / n) * Math.PI) ** 0.5]);

export class Particles {
  constructor() { this.list = []; this.acts = []; this.avoid = []; }
  clear() { this.list.length = this.acts.length = 0; }
  get busy() { return this.acts.length > 0; }
  add(p) { if (this.list.length >= MAX) this.list.shift(); this.list.push({ life: 1, age: 0, vx: 0, vy: 0, g: 0, size: 3, seed: Math.random() * 1000, ...p }); }
  act(kind, x, y, o) { if (this.acts.length >= MAX_ACTS) this.acts.shift(); const { delay = 0, ...q } = o, e = { life: 1, seed: Math.floor(Math.random() * 1000), ...q, kind, x, y, age: -delay }; this.acts.push(e); return e; }

  // ---------- Bausteine ----------
  burst(x, y, color, n, speed = 60, life = 0.9, delay = 0) {
    for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = speed * (0.4 + Math.random() * 0.8); this.add({ kind: 'snip', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * 0.4, g: speed * 0.6, color, age: -delay, life: life * (0.6 + Math.random() * 0.6), size: 2.2 + Math.random() * 2.6 }); }
  }
  rise(x, y, color, n, delay = 0) { for (let i = 0; i < n; i++) this.add({ kind: 'snip', x: x + (Math.random() - 0.5) * 60, y: y + (Math.random() - 0.5) * 40, vy: -26 - Math.random() * 44, color, age: -delay, life: 1 + Math.random(), size: 2 + Math.random() * 2 }); }
  text(x, y, text, color, delay = 0) { this.add({ kind: 'text', x, y, vy: -26, text, color, age: -delay, life: 1.5 }); }
  rain(x, y, radius, color, n, life = 2.2, shape = 'tropfen', delay = 0) {
    for (let i = 0; i < Math.min(n, 70); i++) { const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * radius; this.add({ kind: 'fall', shape, x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, color, life: shape === 'tropfen' ? 0.75 : 1.5, age: -delay - Math.random() * Math.max(0.2, life - 0.75), size: 4.4 + Math.random() * 3 }); }
  }
  wave(x, y, cult, radius, life = 1.4, flaps = true, delay = 0) { return this.act('wave', x, y, { cult, color: cult.color, radius, life, flaps, delay }); }
  shafts(x, y, color, radius, n, life, delay = 0) { return this.act('shafts', x, y, { color, radius, n: Math.min(n, 18), life, delay }); }
  glow(x, y, color, radius, life = 0.8, delay = 0) { return this.act('glow', x, y, { color, radius, life, delay }); }
  hush(x, y, radius, o = {}) { return this.act('hush', x, y, { radius, life: 2.2, dark: 0.42, ...o }); }
  tension(x, y, radius, o = {}) { return this.act('tension', x, y, { radius, life: 0.6, color: '#fffaf0', ...o }); }
  tear(x, y, rot, len, o = {}) { return this.act('tear', x, y, { rot, len, life: 2.4, color: '#ffcf4a', width: 13, ...o }); }
  fold(x, y, radius, o = {}) { return this.act('fold', x, y, { radius, life: 1.5, color: '#ffcf4a', n: 10, ...o }); }
  curtain(x, y, radius, color, o = {}) { return this.act('curtain', x, y, { radius, color, life: 2.6, ...o }); }
  zigzag(x, y, rot, len, o = {}) { return this.act('zigzag', x, y, { rot, len, life: 2.2, colors: ['#e2474b', '#3fc1c9'], ...o }); }
  sprouts(x, y, radius, o = {}) { return this.act('sprouts', x, y, { radius, life: 40, n: 32, inner: 56, color: '#7f9f6d', ...o }); }
  drums(x, y, radius, o = {}) { return this.act('drums', x, y, { radius, life: 2, beats: 3, color: '#ffcf4a', ...o }); }
  beckon(x, y, radius, color, o = {}) { return this.act('beckon', x, y, { radius, color, life: 2.4, n: 14, ...o }); }
  crack(x, y, rot, len, o = {}) { return this.act('crack', x, y, { rot, len, life: 30, ...o }); }
  bolt(x, y, o = {}) { return this.act('bolt', x, y, { life: 0.8, ...o }); }
  traces(x, y, cult, radius, o = {}) { return this.act('traces', x, y, { cult, radius, color: cult.color, life: 34, inner: 70, ...o }); }

  update(dt) {
    for (let i = this.list.length - 1; i >= 0; i--) { const p = this.list[i]; p.age += dt; if (p.age >= p.life) { this.list.splice(i, 1); continue; } if (p.age < 0) continue; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
    for (let i = this.acts.length - 1; i >= 0; i--) { const e = this.acts[i]; e.age += dt; if (e.then && e.age >= 0) { const f = e.then; e.then = null; f(); } if (e.age >= e.life) this.acts.splice(i, 1); }
  }
  // Führt fn nach delay Sekunden aus (z. B. Brandloch genau beim Einschlag)
  later(delay, fn) { const e = this.act('later', 0, 0, { life: 0.05, delay }); e.then = fn; }

  // ---------- Ebenen ----------
  run(table, ctx, view, a, b) { for (const e of this.acts) { const f = table[e.kind]; if (!f || e.age < 0) continue; const r = (e.radius || e.len || 60) * 1.3; if (view && e.kind !== 'bolt' && (e.x + r < view.x0 || e.x - r > view.x1 || e.y + r < view.y0 || e.y - r > view.y1)) continue; ctx.save(); f.call(this, ctx, e, e.age / e.life, a, b); ctx.restore(); } }
  drawGround(ctx, pal, view = null, night = 0) { this.run(GROUND, ctx, view, pal, night); }

  draw(ctx, zoom, pal, view = null, night = 0) {
    this.run(ABOVE, ctx, view, pal, night);
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const p of this.list) {
      if (p.age < 0 || (view && (p.x < view.x0 || p.x > view.x1 || p.y < view.y0 - 200 || p.y > view.y1))) continue;
      const u = p.age / p.life, k = 1 - u;
      if (p.kind === 'snip') {
        const s = p.size, c = Math.cos(p.seed + p.age * 7), w = s * Math.abs(c) + 0.5, L = cultLight(p.color);
        ctx.globalAlpha = Math.min(1, k * 1.8); ctx.fillStyle = rgba(pal.shade, 0.35); ctx.fillRect(p.x - w + 1.6, p.y - s * 0.6 + 2.6, w * 2, s * 1.2);
        ctx.fillStyle = c > 0 ? L.paper : L.core; ctx.fillRect(p.x - w, p.y - s * 0.6, w * 2, s * 1.2);
      } else if (p.kind === 'fall') fall(ctx, p, u, pal);
      else if (p.kind === 'text') {
        const L = cultLight(p.color), px = 17 / Math.max(zoom, 0.4);
        ctx.globalAlpha = Math.min(1, k * 2); ctx.font = `700 ${px}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.lineWidth = px * 0.24; ctx.strokeStyle = L.cut; ctx.fillStyle = L.core; ctx.strokeText(p.text, p.x, p.y); ctx.fillText(p.text, p.x, p.y);
      }
    }
    ctx.globalAlpha = 1;
  }

  // Licht zum Schluss, additiv, mit Deckel: zusammen nie mehr als etwa ein halbes Weiß
  drawGlows(ctx, night, view = null) {
    ctx.globalCompositeOperation = 'lighter';
    let left = 0.5 + night * 0.15;
    for (const e of this.acts) {
      if (e.age < 0) continue;
      const u = e.age / e.life, k = 1 - u, big = e.radius > 90;
      if (view && e.radius && (e.x + e.radius < view.x0 || e.x - e.radius > view.x1 || e.y + e.radius < view.y0 || e.y - e.radius > view.y1)) continue;
      if (e.kind === 'glow') { let a = Math.min(1, e.age * 7) * k * (big ? 0.42 : 0.6) * (0.75 + 0.25 * night); if (big) { a = Math.min(a, left); left -= a; } glow(ctx, e.x, e.y, e.radius * (0.8 + 0.2 * k), e.color, a); }
      else if (e.kind === 'shafts') {
        const img = shaftSprite(e.color), a0 = clamp01(u * 5) * clamp01(k * 2.2) * (0.5 + night * 0.1);
        for (let i = 0; i < e.n; i++) {
          const a = (i / e.n) * TAU + hash2(e.seed, i, 1) * 0.4, r = e.radius * (0.42 + 0.3 * hash2(e.seed, i, 2)), l = e.radius * (0.3 + 0.45 * hash2(e.seed, i, 3)) * clamp01(u * 4), w = 8 + 16 * hash2(e.seed, i, 4);
          ctx.save(); ctx.translate(e.x + Math.cos(a) * r, e.y + Math.sin(a) * r); ctx.rotate(a); ctx.globalAlpha = a0 * (0.5 + 0.5 * hash2(e.seed, i, 5)); ctx.drawImage(img, 0, -w / 2, l, w); ctx.restore();
        }
      }
    }
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  }
}

// ---------- Unter Figuren und Schildern ----------
const GROUND = {
  // Mehrere Wunder zugleich verdunkeln nicht doppelt: es gilt nur das stärkste
  hush(c, e, u, pal, night) {
    const power = (o) => (o.age < 0 ? 0 : Math.sin(clamp01((o.age / o.life) * 1.02) ** 0.6 * Math.PI) ** 0.8 * o.dark), a = power(e);
    for (const o of this.acts) if (o !== e && o.kind === 'hush' && (power(o) > a || (power(o) === a && o.seed > e.seed))) return;
    const r = e.radius * 1.25; c.globalAlpha = a * (1 - night * 0.6); c.drawImage(hushSprite(pal), e.x - r, e.y - r, r * 2, r * 2);
  },
  tension(c, e, u, pal) {
    // Falten: je eine helle und eine dunkle Linie, laufen von außen zur Mitte
    const a = Math.sin(Math.min(1, u * 1.15) * Math.PI) ** 0.7, n = 16, R = e.radius, hi = new Path2D(), lo = new Path2D(), pin = new Path2D();
    for (let k = 0; k < n; k++) {
      const q = (k / n) * TAU + hash2(e.seed, k, 1) * 0.3, r1 = R * (0.86 + 0.14 * hash2(e.seed, k, 2)) * (1 - u * 0.12), r0 = R * (0.8 - 0.52 * ease(u)) * (0.8 + 0.3 * hash2(e.seed, k, 3)), x = Math.cos(q), y = Math.sin(q);
      if (this.blocked(e.x + x * r0, e.y + y * r0, 2)) continue;
      hi.moveTo(e.x + x * r0, e.y + y * r0); hi.lineTo(e.x + x * r1, e.y + y * r1); lo.moveTo(e.x + x * r0 + 1.4, e.y + y * r0 + 1.8); lo.lineTo(e.x + x * r1 + 1.4, e.y + y * r1 + 1.8);
    }
    const m = Math.round(R / 5); for (let k = 0; k < m; k++) { const q = (k / m) * TAU, r = R * (1.02 - 0.06 * u); hole(pin, 'punkt', e.x + Math.cos(q) * r, e.y + Math.sin(q) * r, 1 + u * 1.8, 0); }
    c.lineCap = 'round'; c.globalAlpha = a * 0.6; c.strokeStyle = pal.shade; c.lineWidth = 3; c.stroke(lo); c.globalAlpha = a; c.strokeStyle = pal.core; c.lineWidth = 2.2; c.stroke(hi);
    c.globalAlpha = a; c.strokeStyle = cultLight(e.color).cut; c.lineWidth = 1.6; c.stroke(pin); c.fillStyle = cultLight(e.color).core; c.fill(pin);
  },
  wave(c, e, u, pal) {
    const L = cultLight(e.color), front = e.radius * ease(u), band = e.radius * 0.26, fade = clamp01((1 - u) * 2.6);
    if (e.flaps) {
      const g = 27, h = g * 0.866, under = new Path2D(), shade = new Path2D(), flap = new Path2D(), lip = new Path2D(), n = Math.ceil(e.radius / h) + 1;
      for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) {
        const x = (i + (j & 1) / 2) * g, y = j * h, d = Math.hypot(x, y);
        if (d < 24 || d > e.radius || d > front + 6 || d < front - band || this.blocked(e.x + x, e.y + y, 9)) continue;
        const v = clamp01((front + 6 - d) / band), a = Math.atan2(y, x), open = Math.sin(v * Math.PI), co = Math.cos(a), s = Math.sin(a), w = g * 0.36 * Math.min(1, open * 2.4), ox = e.x + x, oy = e.y + y;
        const at = (q, z) => [ox + co * q - s * z, oy + s * q + co * z];
        poly(under, [at(-w, -w * 0.62), at(0, -w), at(w, -w * 0.62), at(w, w * 0.62), at(0, w), at(-w, w * 0.62)]);
        const o = w + Math.max(0.12, open) * w * 1.35;   // Klappe hängt außen und schlägt um
        poly(shade, [at(w, -w * 0.62), at(o + 3, -w * 0.5), at(o + 4, w * 0.8), at(w, w * 0.7)]); poly(flap, [at(w, -w * 0.62), at(o, -w * (0.55 + open * 0.2)), at(o, w * (0.55 + open * 0.2)), at(w, w * 0.62)]);
        lip.moveTo(...at(o, -w * (0.55 + open * 0.2))); lip.lineTo(...at(o, w * (0.55 + open * 0.2)));
      }
      c.globalAlpha = fade; c.fillStyle = L.warm; c.fill(under); c.lineWidth = 1.3; c.strokeStyle = L.cut; c.stroke(under);
      c.fillStyle = rgba(pal.shade, 0.35); c.fill(shade); c.fillStyle = L.paper; c.fill(flap); c.strokeStyle = L.core; c.lineWidth = 1.1; c.stroke(lip);
    }
    // Vorläufer: Löcher des Kults laufen voraus
    const cut = new Path2D(), kind = HOLE_KIND[patternOf(e.cult)];
    for (let q = 0; q < 3; q++) { const r = front + 9 + q * 13; if (r > e.radius * 1.1) break; const n = Math.max(8, Math.floor((TAU * r) / 21)); for (let i = 0; i < n; i++) { const a = e.seed + ((i + (q % 2) / 2) / n) * TAU, x = e.x + Math.cos(a) * r, y = e.y + Math.sin(a) * r; if (!this.blocked(x, y, 3)) hole(cut, kind, x, y, (3.6 - q * 0.8) * fade, a); } }
    c.globalAlpha = fade; c.fillStyle = L.cut; c.translate(-0.7, -1); c.fill(cut); c.translate(0.7, 1); c.fillStyle = L.core; c.fill(cut);
  },
  traces(c, e, u) {
    // Einmal gebaut, danach nur noch blasser
    if (!e.path) { e.path = new Path2D(); let n = 0; eachHole(e.cult, e.inner, e.radius, (f, r, a, s, o) => { if (hash2(e.seed, n++, 1) > 0.24 * (1.15 - r / e.radius)) return; const x = e.x + Math.cos(a) * r, y = e.y + Math.sin(a) * r; if (!this.blocked(x, y, 4)) hole(e.path, f, x, y, s * 0.95, a + o); }); }
    const L = cultLight(e.color); c.globalAlpha = clamp01(e.age * 1.2) * clamp01((1 - u) * 1.6) * 0.9; c.lineWidth = 1.4; c.strokeStyle = L.cut; c.stroke(e.path); c.fillStyle = L.core; c.fill(e.path);
  },
  sprouts(c, e, u, pal, night) {
    const img = leafSprite(e.color, pal), out = clamp01((1 - u) * 6);
    c.globalAlpha = out * (1 - night * 0.45);
    for (let k = 0; k < e.n; k++) {
      const a = k * 2.39996 + e.seed, r = e.inner + (e.radius - e.inner) * Math.sqrt((k + 0.5) / e.n), x = e.x + Math.cos(a) * r, y = e.y + Math.sin(a) * r, g = clamp01((e.age - (r / e.radius) * 0.9) * 2);
      if (g <= 0 || this.blocked(x, y, 10)) continue;
      const s = (1.15 + 0.75 * hash2(e.seed, k, 2)) * ease(g) * (1 + 0.12 * Math.sin(clamp01(g) * Math.PI)); img.put(c, x, y, s);
    }
  },
  drums(c, e, u, pal) {
    // Ringe aus geschnittenem Papier, die sich vom Fell lösen
    const L = cultLight(e.color), beat = e.life / (e.beats + 1);
    for (let b = 0; b < e.beats; b++) {
      const v = (e.age - b * beat * 0.75) / (beat * 1.9); if (v <= 0 || v >= 1) continue;
      const r = 20 + (e.radius - 20) * ease(v), n = Math.max(14, Math.round(r / 5)), p = new Path2D(); for (let k = 0; k <= n * 4; k++) { const a = (k / (n * 4)) * TAU, q = r + Math.abs(Math.sin((k / 4) * Math.PI)) * 7; k ? p.lineTo(e.x + Math.cos(a) * q, e.y + Math.sin(a) * q) : p.moveTo(e.x + Math.cos(a) * q, e.y + Math.sin(a) * q); } p.closePath();
      c.globalAlpha = (1 - v) * 0.4; c.strokeStyle = pal.shade; c.lineWidth = 7 * (1 - v) + 2; c.translate(1.6, 2.6); c.stroke(p); c.translate(-1.6, -2.6);
      c.globalAlpha = Math.min(1, (1 - v) * 1.6); c.strokeStyle = L.cut; c.lineWidth = 11 * (1 - v) + 4; c.stroke(p); c.strokeStyle = L.core; c.lineWidth = 8 * (1 - v) + 2; c.stroke(p); c.strokeStyle = L.deep; c.setLineDash([3, 7]); c.lineWidth = 2; c.stroke(p); c.setLineDash([]);
    }
  },
  beckon(c, e, u) {
    const L = cultLight(e.color), p = new Path2D(); for (let k = 0; k < e.n; k++) { const a = (k / e.n) * TAU + hash2(e.seed, k, 1) * 0.3, r = e.radius * (0.75 + 0.25 * hash2(e.seed, k, 2)), t = 0.35, q = 34; p.moveTo(e.x + Math.cos(a) * r, e.y + Math.sin(a) * r); p.quadraticCurveTo(e.x + Math.cos(a + t) * r * 0.6, e.y + Math.sin(a + t) * r * 0.6, e.x + Math.cos(a + t * 0.6) * q, e.y + Math.sin(a + t * 0.6) * q); }
    c.lineCap = 'round'; c.globalAlpha = clamp01(u * 5) * clamp01((1 - u) * 3); c.setLineDash([0.01, 15]); c.lineDashOffset = -e.age * 70; c.strokeStyle = L.cut; c.lineWidth = 9; c.stroke(p); c.strokeStyle = L.core; c.lineWidth = 5.6; c.stroke(p);
  },
  crack(c, e, u, pal) {
    const g = ease(clamp01(e.age * 2.2)), pts = jag(e.seed, 12, e.len, 9), n = Math.max(1, Math.round(6 * g)), main = pts.slice(6 - n, 7 + n);
    const up = main.map(([x, y], k) => [x, y - 0.6 - 3.4 * Math.sin((k / (main.length - 1)) * Math.PI)]), dn = main.map(([x, y], k) => [x, y + 0.6 + 3.4 * Math.sin((k / (main.length - 1)) * Math.PI)]).reverse();
    c.translate(e.x, e.y); c.rotate(e.rot); c.globalAlpha = clamp01((1 - u) * 5); c.lineJoin = 'round';
    const p = P((q) => { poly(q, [...up, ...dn]); }), twig = new Path2D(); for (const k of [2, 4, 8, 10]) { if (Math.abs(k - 6) > n) continue; const [x, y] = pts[k], d = k % 4 ? 1 : -1; twig.moveTo(x, y); twig.lineTo(x + 7, y + d * 9); twig.lineTo(x + 5, y + d * 17 * g); }
    c.strokeStyle = pal.core; c.lineWidth = 4.4; c.stroke(p); c.lineWidth = 3.4; c.stroke(twig); c.fillStyle = tone(pal.shade, '#000000', 0.2); c.fill(p); c.strokeStyle = tone(pal.shade, '#000000', 0.2); c.lineWidth = 1.5; c.stroke(twig);
  },
};

// ---------- Über Figuren ----------
const ABOVE = {
  tear(c, e, u, pal) {
    const open = Math.sin(clamp01(u * 1.02) ** 0.45 * Math.PI) ** 0.6 * e.width, pts = jag(e.seed, 14, e.len, 7), w = (k) => open * Math.sin((k / 14) * Math.PI) ** 0.8, L = cultLight(e.color);
    const up = pts.map(([x, y], k) => [x, y - w(k)]), dn = pts.map(([x, y], k) => [x, y + w(k)]).reverse(), p = P((q) => poly(q, [...up, ...dn]));
    c.translate(e.x, e.y); c.rotate(e.rot); c.lineJoin = 'round'; c.globalAlpha = clamp01((1 - u) * 4);
    c.fillStyle = rgba(pal.shade, 0.4); c.translate(2, 3.4); c.fill(p); c.translate(-2, -3.4); c.strokeStyle = pal.core; c.lineWidth = 5; c.stroke(p); c.fillStyle = L.deep; c.fill(p);
    c.save(); c.clip(p); c.fillStyle = L.warm; c.fillRect(-e.len / 2, -open * 0.45, e.len, open * 0.9); c.fillStyle = L.core; c.fillRect(-e.len / 2, -open * 0.18, e.len, open * 0.36); c.restore();
  },
  fold(c, e, u, pal) {
    // Bögen hängen am Ring und schlagen von innen nach außen um
    const L = cultLight(e.color), t = clamp01(u * 1.5), th = Math.PI * ease(t), k = Math.cos(th), up = Math.sin(th), back = k < 0;
    c.translate(e.x, e.y); c.globalAlpha = clamp01((1 - u) * 3);
    for (let i = 0; i < e.n; i++) {
      const a = (i / e.n) * TAU + e.seed; if (this.blocked(e.x + Math.cos(a) * e.radius, e.y + Math.sin(a) * e.radius, 0)) continue;
      const w = (TAU * e.radius) / e.n * 0.4, l = e.radius * 0.42; c.save(); c.rotate(a); c.translate(e.radius, 0);
      c.fillStyle = rgba(pal.shade, 0.32); c.beginPath(); c.moveTo(3, -w + 4); c.lineTo(-l * k + 5, -w * (0.8 + up * 0.2) + 4 + up * 8); c.lineTo(-l * k + 5, w * (0.8 + up * 0.2) + 4 + up * 8); c.lineTo(3, w + 4); c.fill();
      const q = P((p) => poly(p, [[0, -w], [-l * k, -w * (0.82 + up * 0.26)], [-l * k, w * (0.82 + up * 0.26)], [0, w]])); c.fillStyle = back ? L.paper : pal.paper; c.fill(q); c.fillStyle = rgba(back ? L.core : pal.shade, 0.22 * up); c.fill(q); c.strokeStyle = back ? L.core : '#ffffff'; c.lineWidth = 1.2; c.stroke(q); c.restore();
    }
  },
  curtain(c, e, u, pal) { gauze(c, e.x, e.y, e.radius, e.color, pal, ease(clamp01(u * 2.2)), clamp01((1 - u) * 3)); },
  zigzag(c, e, u, pal) {
    // Zickzack fährt von der Mitte nach beiden Seiten, die Hälften rucken auseinander
    const g = ease(clamp01(u * 3)), n = 11, amp = 13, pts = Array.from({ length: n * 2 + 1 }, (_, k) => { const x = ((k - n) / n) * (e.len / 2) * g; return [x, (k % 2 ? amp : -amp) * (1 - 0.35 * Math.abs(k - n) / n)]; });
    const d = 5 * Math.sin(clamp01(u * 1.6) * Math.PI) + 2.4; c.translate(e.x, e.y); c.rotate(e.rot); c.globalAlpha = clamp01((1 - u) * 3); c.lineJoin = 'miter';
    const band = P((p) => poly(p, [...pts.map(([x, y]) => [x, y - d]), ...pts.map(([x, y]) => [x, y + d]).reverse()]));
    c.strokeStyle = pal.core; c.lineWidth = 5; c.stroke(band); c.fillStyle = tone(pal.shade, '#000000', 0.2); c.fill(band);
    // Papierzähne in den Farben der beiden Seiten stoßen gegeneinander
    e.colors.forEach((col, i) => { const L = cultLight(col), s = i ? 1 : -1, hit = Math.abs(Math.sin(e.age * 9)) * 5, p = new Path2D(); for (let k = -4; k <= 4; k++) { const x = (k * e.len) / 11; if (Math.abs(x) > (e.len / 2) * g) continue; const y = s * (27 + hit + (k & 1) * 6); p.moveTo(x - 9, y + s * 17); p.lineTo(x, y - s * 5); p.lineTo(x + 9, y + s * 17); p.closePath(); } c.fillStyle = rgba(pal.shade, 0.35); c.translate(1.6, 2.4); c.fill(p); c.translate(-1.6, -2.4); c.strokeStyle = L.cut; c.lineWidth = 3.6; c.stroke(p); c.fillStyle = L.paper; c.fill(p); c.strokeStyle = L.core; c.lineWidth = 1.2; c.stroke(p); });
  },
  bolt(c, e, u, pal) {
    const a = 1 - u, l = [], r = []; for (let k = 0; k <= 10; k++) { const y = e.y - 600 + k * 60, x = e.x + (k < 10 ? Math.sin(e.seed + k * 7.3) * 40 : 0), w = (2.4 + a * 8) * (1 - k / 12); l.push([x - w, y]); r.unshift([x + w, y - 8]); }
    const p = P((q) => poly(q, [...l, ...r])); c.globalAlpha = Math.min(1, a * 1.8); c.lineJoin = 'miter'; c.strokeStyle = pal.shade; c.lineWidth = 7; c.globalAlpha *= 0.4; c.stroke(p); c.globalAlpha = Math.min(1, a * 1.8); c.strokeStyle = pal.core; c.lineWidth = 4; c.stroke(p); c.fillStyle = LIGHT.flame; c.fill(p); c.lineWidth = 1; c.strokeStyle = LIGHT.core; c.stroke(p);
  },
};
Particles.prototype.blocked = function (x, y, r) { for (const a of this.avoid) if ((a.x - x) ** 2 + (a.y - y) ** 2 < (a.r + r) ** 2) return true; return false; };

// Schleier aus Papiergaze: Faltenbahn mit gelochtem Saum. down 0..1 = wie weit gesenkt, a = Deckkraft
const veils = new Map();
export function gauze(c, x, y, R, color, pal, down, a) {
  if (down <= 0 || a <= 0) return;
  const key = `${color}${R}${pal.night}`; let e = veils.get(key);
  if (!e) {
    if (veils.size > 12) veils.clear();
    const L = cultLight(color);
    e = bake(R + 6, R * 1.15 + 6, 1.8, (g, S) => {
      const dome = P((p) => { p.moveTo(-R * 0.3, -R * 1.08); p.quadraticCurveTo(0, -R * 1.16, R * 0.3, -R * 1.08); p.quadraticCurveTo(R * 0.86, -R * 0.7, R, R * 0.62); const n = 9; for (let k = 0; k < n; k++) { const x0 = R - ((k + 0.5) / n) * 2 * R, x1 = R - ((k + 1) / n) * 2 * R, by = (q) => R * (0.62 + 0.36 * Math.sqrt(Math.max(0, 1 - (q / R) ** 2))); p.quadraticCurveTo(x0, by(x0) + 9, x1, by(x1)); } p.quadraticCurveTo(-R * 0.86, -R * 0.7, -R * 0.3, -R * 1.08); p.closePath(); });
      shadow(g, S, 3, 5, 6, pal.shade, 0.35); g.fillStyle = rgba(pal.paper, 0.4); g.fill(dome); noShadow(g);
      g.save(); g.clip(dome); for (let k = 0; k <= 12; k++) { const u = (k / 12) * 2 - 1; g.lineWidth = 4; g.strokeStyle = rgba(k % 2 ? pal.shade : '#ffffff', k % 2 ? 0.16 : 0.4); g.beginPath(); g.moveTo(u * R * 0.28, -R * 1.1); g.quadraticCurveTo(u * R * 0.86, -R * 0.6, u * R, R * 1.05); g.stroke(); }
      const hem = new Path2D(); for (let k = 0; k <= 30; k++) { const u = ((k / 30) * 2 - 1) * 0.94, yy = R * (0.62 + 0.36 * Math.sqrt(1 - u * u)) - 5; hole(hem, 'punkt', u * R, yy, 1.7, 0); hole(hem, 'punkt', u * R * 0.98, yy - 8, 1, 0); } g.strokeStyle = L.cut; g.lineWidth = 1.4; g.stroke(hem); g.fillStyle = L.core; g.fill(hem); g.restore();
      g.strokeStyle = L.paper; g.lineWidth = 2.4; g.stroke(dome); g.strokeStyle = '#ffffff'; g.lineWidth = 0.8; g.stroke(dome);
    });
    veils.set(key, e);
  }
  c.globalAlpha = a; const H = e.hh * 2 * down; c.drawImage(e.cv, 0, e.cv.height * (1 - down), e.cv.width, e.cv.height * down, x - e.hw, y - e.hh, e.hw * 2, H); c.globalAlpha = 1;
}

function drop(c, x, y, s) { c.moveTo(x, y - s * 1.8); c.quadraticCurveTo(x + s * 1.1, y, x + s * 0.8, y + s * 0.5); c.arc(x, y + s * 0.5, s * 0.8, 0, Math.PI); c.quadraticCurveTo(x - s * 1.1, y, x, y - s * 1.8); }
function fall(c, p, u, pal) {
  const L = cultLight(p.color), s = p.size;
  if (p.shape === 'tropfen') {
    const land = 0.62;
    if (u < land) {
      const y = p.y - (1 - u / land) * 190; c.globalAlpha = 0.4; c.strokeStyle = pal.paper; c.lineWidth = 0.7; c.beginPath(); c.moveTo(p.x, y - s * 1.8); c.lineTo(p.x, y - s * 1.8 - 30); c.stroke(); c.globalAlpha = 1;
      c.fillStyle = L.dark; c.beginPath(); drop(c, p.x + 0.9, y + 1.2, s); c.fill(); c.fillStyle = L.warm; c.beginPath(); drop(c, p.x, y, s); c.fill();
    } else { const v = (u - land) / (1 - land); c.globalAlpha = 1 - v; c.fillStyle = L.core; c.beginPath(); c.ellipse(p.x, p.y, s * (0.6 + v * 0.9), s * (0.4 + v * 0.6), 0, 0, TAU); c.fill(); c.strokeStyle = L.deep; c.lineWidth = 1.2; c.beginPath(); c.ellipse(p.x, p.y, s * (1 + v * 2.6), s * (0.7 + v * 1.7), 0, 0, TAU); c.stroke(); }
    return;
  }
  // Blatt, Asche, Zettel: taumeln herab und bleiben kurz liegen
  const t = Math.min(1, u / 0.7), y = p.y - (1 - t) * 150, x = p.x + Math.sin(p.seed + u * 7) * 16 * (1 - t), a = p.seed + (1 - t) * 5, f = t < 1 ? 0.35 + 0.65 * Math.abs(Math.cos(p.seed + u * 11)) : 1;
  c.globalAlpha = clamp01((1 - u) * 5); c.save(); c.translate(x, y); c.rotate(a); c.scale(1, f);
  const col = p.shape === 'asche' ? WEAR.ash : p.shape === 'zettel' ? WEAR.scrap[p.size * 9 & 3] : p.color, w = s * 1.5, h = p.shape === 'zettel' ? s : s * 0.75;
  if (p.shape === 'blatt') { c.fillStyle = tone(col, pal.shade, 0.35); c.beginPath(); c.moveTo(-w, 0.8); c.quadraticCurveTo(0, h + 1.8, w, 0.8); c.quadraticCurveTo(0, -h + 0.8, -w, 0.8); c.fill(); c.fillStyle = col; c.beginPath(); c.moveTo(-w, 0); c.quadraticCurveTo(0, h + 1, w, 0); c.quadraticCurveTo(0, -h - 1, -w, 0); c.fill(); c.strokeStyle = '#fffdf2'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(-w, 0); c.lineTo(w, 0); c.stroke(); }
  else { c.fillStyle = rgba(pal.shade, 0.35); c.fillRect(-w + 1, -h + 1.6, w * 2, h * 2); c.fillStyle = col; c.fillRect(-w, -h, w * 2, h * 2); }
  c.restore();
}

const leaves = new Map();
function leafSprite(color, pal) {
  const key = color + pal.shade; let e = leaves.get(key); if (e) return e; if (leaves.size > 8) leaves.clear();
  e = bake(13, 13, 3, (g, S) => { for (const [a, l, k] of [[-2.5, 9, 0.12], [-0.65, 9, 0.02], [-1.57, 11, 0.24]]) { const co = Math.cos(a), s = Math.sin(a), at = (u, v) => [co * u - s * v, 3 + s * u + co * v]; piece(g, S, P((p) => { p.moveTo(...at(0, 0)); p.quadraticCurveTo(...at(l * 0.5, -l * 0.5), ...at(l, 0)); p.quadraticCurveTo(...at(l * 0.5, l * 0.5), ...at(0, 0)); }), tone(color, '#fffdf0', k), { lift: 1.4, shade: pal.shade, a: 0.4, edge: 0.3 }); } });
  leaves.set(key, e); return e;
}
const hushes = new Map();
function hushSprite(pal) { let c = hushes.get(pal.night); if (c) return c; c = makeCanvas(128, 128); const g = c.getContext('2d'), q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, rgba(pal.night, 0.55)); q.addColorStop(0.55, rgba(pal.night, 0.95)); q.addColorStop(0.8, rgba(pal.night, 0.7)); q.addColorStop(1, rgba(pal.night, 0)); g.fillStyle = q; g.fillRect(0, 0, 128, 128); hushes.set(pal.night, c); return c; }
const shaftCache = new Map();
function shaftSprite(color) {
  let c = shaftCache.get(color); if (c) return c; if (shaftCache.size > 12) shaftCache.clear();
  c = makeCanvas(128, 32); const g = c.getContext('2d'), L = cultLight(color), q = g.createLinearGradient(0, 0, 128, 0);
  q.addColorStop(0, rgba(L.warm, 0.9)); q.addColorStop(0.35, rgba(L.paper, 0.5)); q.addColorStop(1, rgba(L.paper, 0));
  g.fillStyle = q; g.beginPath(); g.moveTo(0, 12); g.lineTo(128, 2); g.lineTo(128, 30); g.lineTo(0, 20); g.fill();
  shaftCache.set(color, c); return c;
}

// ---------- Wunder in drei Takten ----------
// (F, m) mit m = { x, y, R, cult, color, epoch, rot, rival, burn(x, y, r) }; T = Länge der Ankündigung
const T = 0.5, GREEN = { stamm: '#8f9c62', mittel: '#6f9a66', neu: '#7fa08c' };
export const MIRACLES = {
  vision(F, m) { F.hush(m.x, m.y, m.R, { life: 2.4 }); F.tension(m.x, m.y, m.R * 0.9, { color: m.color, life: T + 0.15 }); F.wave(m.x, m.y, m.cult, m.R, 1.7, true, T); F.shafts(m.x, m.y, m.color, m.R, 14, 1.8, T + 0.1); F.glow(m.x, m.y, m.color, m.R, 1.5, T); F.traces(m.x, m.y, m.cult, m.R, { delay: T + 1 }); },
  fuelle(F, m) { const g = GREEN[m.epoch]; F.hush(m.x, m.y, m.R, { dark: 0.36 }); F.tension(m.x, m.y, m.R * 0.8, { color: m.color, life: T + 0.1 }); F.sprouts(m.x, m.y, m.R, { delay: T, color: g, n: 38 }); F.rain(m.x, m.y, m.R * 0.9, g, 40, 2, 'blatt', T); F.rain(m.x, m.y, m.R * 0.7, '#f0d48a', 26, 2, 'blatt', T + 0.2); F.drums(m.x, m.y, m.R, { delay: T, color: '#f0c860', beats: 1, life: 1.6 }); F.glow(m.x, m.y, '#f0c860', m.R * 0.9, 1.4, T); },
  schleier(F, m) { F.hush(m.x, m.y, m.R * 1.2, { life: 3, dark: 0.5 }); F.tension(m.x, m.y, m.R * 0.8, { color: m.color, life: T }); F.curtain(m.x, m.y, Math.min(m.R, 84), m.color, { delay: T, life: 2.4 }); F.wave(m.x, m.y, m.cult, m.R, 1.5, false, T + 0.7); },
  zeichen(F, m) {
    F.hush(m.x, m.y, m.R, { life: 2.8, dark: 0.45 }); F.tension(m.x, m.y, m.R * 0.9, { color: m.color, life: T + 0.1 }); const wet = m.epoch === 'stamm' ? '#3fc1c9' : m.color;
    if (m.epoch === 'neu') { F.rain(m.x, m.y, m.R * 0.95, m.color, 50, 2, 'zettel', T); F.drums(m.x, m.y, m.R, { delay: T, color: m.color, beats: 2 }); } else { F.rain(m.x, m.y, m.R * 0.95, wet, 60, 2.2, 'tropfen', T); F.drums(m.x, m.y, m.R * 0.7, { delay: T + 0.4, color: wet, beats: 2 }); }
    F.shafts(m.x, m.y, m.color, m.R, 10, 1.8, T); F.glow(m.x, m.y, m.color, m.R, 1.4, T); F.sprouts(m.x, m.y, m.R * 0.9, { delay: T + 1, n: 14, life: 34, color: GREEN[m.epoch] });
  },
  zorn(F, m) { F.hush(m.x, m.y, m.R * 1.5, { life: 1.6, dark: 0.55 }); F.tension(m.x, m.y, m.R, { color: WEAR.ember, life: T }); F.bolt(m.x, m.y, { delay: T }); F.tear(m.x, m.y, 0.5, 96, { delay: T + 0.05, color: WEAR.ember, width: 15, life: 1.1 }); F.burst(m.x, m.y, WEAR.ember, 30, 200, 0.9, T); F.glow(m.x, m.y, LIGHT.ember, 130, 0.9, T); F.rain(m.x, m.y, 80, '#3a2a2a', 18, 2.4, 'asche', T + 0.5); F.later(T, () => m.burn(m.x, m.y, 34)); },
  ruf(F, m) { F.hush(m.x, m.y, m.R, { life: 3, dark: 0.34 }); F.tension(m.x, m.y, m.R * 0.6, { color: m.color, life: T }); F.drums(m.x, m.y, m.R * 0.8, { delay: T, color: m.color, beats: 3, life: 2.4 }); F.beckon(m.x, m.y, m.R, m.color, { delay: T + 0.3, life: 3 }); F.glow(m.x, m.y, m.color, m.R * 0.5, 1.2, T); },
  zwietracht(F, m) { F.hush(m.x, m.y, m.R, { life: 2.8, dark: 0.42 }); F.tension(m.x, m.y, m.R * 0.8, { color: m.rival, life: T }); F.zigzag(m.x, m.y, m.rot, Math.min(m.R * 1.7, 240), { delay: T, colors: [m.color, m.rival] }); F.burst(m.x, m.y, m.rival, 18, 120, 1.1, T); F.rain(m.x, m.y, m.R * 0.7, m.rival, 14, 1.8, 'zettel', T + 0.4); F.crack(m.x, m.y, m.rot, Math.min(m.R * 1.5, 210), { delay: T + 1.8, life: 34 }); },
  wegbruch(F, m) { F.tension(m.x, m.y, 70, { color: '#fffaf0', life: T }); F.crack(m.x, m.y, m.rot + Math.PI / 2, 92, { delay: T, life: 7 }); F.tear(m.x, m.y, m.rot + Math.PI / 2, 74, { delay: T, color: WEAR.ember, width: 10, life: 1 }); F.burst(m.x, m.y, '#c9bba6', 24, 130, 1.1, T); F.rain(m.x, m.y, 46, '#c9bba6', 12, 1.6, 'zettel', T + 0.3); },
};
