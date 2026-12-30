// Effektkasten aus Papier und Licht. Alles in Weltkoordinaten, mit festen Obergrenzen.
//
// Bausteine (letztes Argument jeweils Optionen { delay, life, … }, delay = Sekunden bis zum Start):
//   hush(x, y, r)         dunkelt den Boden um ein Wunder kurz ab, damit Licht ohne Blenden wirkt
//   tension(x, y, r)      Papier spannt sich: Falten laufen zur Mitte, Löcher deuten sich an (Ankündigung)
//   tear(x, y, rot, len)  Riss, der aufgeht und Licht freigibt
//   fold(x, y, r)         gestanzte Bögen klappen rundum um (cult: mit dessen Lochform)
//   closing(x, y, r0, r1) Lochring zieht sich zusammen oder weitet sich
//   seam(x, y, rot, len)  gestrichelte Schnittlinie, wird von der Mitte aus gezogen (amp > 0: im Zickzack)
//   wreath(x, y, r)       Blätterkranz entfaltet sich um einen Ort
//   cloud(x, y)           Regenwolke zieht über einen Ort
//   spring(x, y, r)       Papierquelle: Streifen springen aus der Mitte
//   beams(x, y, r)        zwei Scheinwerfer von oben
//   steps(x, y, r)        Fußspuren laufen von außen zusammen und bleiben eine Weile
//   punch(x, y, r)        ein Lochkranz wird reihum gestanzt
//   guard(x, y, color)    Papierschirm spannt sich auf
//   rip(x, y, colors)     ein Vertrag reißt entzwei
//   shafts(x, y, color, r, n, life)  Lichtschäfte, steigen vom Rand des Orts nach außen
//   wave(x, y, cult, r, life, flaps)  Lochwelle in der Sprache des Kults, auf Wunsch mit klappenden Bögen
//   rain(x, y, r, color, n, life, shape)  Papierregen: 'tropfen' | 'blatt' | 'asche' | 'zettel' | 'schnipsel' (farbig)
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
import { sheet, frond, raincloud, umbrella, treaty } from './props.js';

const MAX = 160, MAX_ACTS = 36;
const FONT = "Barlow, 'Barlow Semi Condensed','Bahnschrift','Segoe UI',Roboto,sans-serif";
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const ease = (u) => 1 - (1 - u) * (1 - u);
// Flammenform: Fuß (x, y), halbe Breite w, Höhe h, sw = Neigung der Spitze, rot dreht sie um den Fuß
const blaze = (x, y, w, h, sw = 0, rot = 0) => P((p) => { const co = Math.cos(rot), si = Math.sin(rot), at = (u, v) => [x + co * u - si * v, y + si * u + co * v]; p.moveTo(...at(-w, -h * 0.12)); p.quadraticCurveTo(...at(-w * 1.1, -h * 0.5), ...at(sw - w * 0.1, -h)); p.quadraticCurveTo(...at(sw * 0.4 + w * 0.2, -h * 0.66), ...at(w * 0.75, -h * 0.52)); p.quadraticCurveTo(...at(w * 1.3, -h * 0.2), ...at(w, -h * 0.08)); p.quadraticCurveTo(...at(0, h * 0.14), ...at(-w, -h * 0.12)); p.closePath(); });
const jag = (seed, n, len, amp) => Array.from({ length: n + 1 }, (_, k) => [(k / n - 0.5) * len, (hash2(seed, k, 1) - 0.5) * 2 * amp * Math.sin((k / n) * Math.PI) ** 0.5]);

export class Particles {
  constructor() { this.list = []; this.acts = []; this.avoid = []; this.n = 0; }
  rnd() { return hash2(9173, this.n = (this.n + 1) % 1e6, 5); }   // eigene Zahlenfolge, unabhängig vom Spielzustand
  clear() { this.list.length = this.acts.length = 0; }
  get busy() { return this.acts.length > 0; }
  add(p) { if (this.list.length >= MAX) this.list.shift(); this.list.push({ life: 1, age: 0, vx: 0, vy: 0, g: 0, size: 3, seed: this.rnd() * 1000, ...p }); }
  act(kind, x, y, o) { if (this.acts.length >= MAX_ACTS) this.acts.shift(); const { delay = 0, ...q } = o, e = { life: 1, seed: Math.floor(this.rnd() * 1000), ...q, kind, x, y, age: -delay }; this.acts.push(e); return e; }

  // ---------- Bausteine ----------
  burst(x, y, color, n, speed = 60, life = 0.9, delay = 0) {
    for (let i = 0; i < n; i++) { const a = this.rnd() * TAU, v = speed * (0.4 + this.rnd() * 0.8); this.add({ kind: 'snip', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - speed * 0.4, g: speed * 0.6, color, age: -delay, life: life * (0.6 + this.rnd() * 0.6), size: 2.2 + this.rnd() * 2.6 }); }
  }
  rise(x, y, color, n, delay = 0) { for (let i = 0; i < n; i++) this.add({ kind: 'snip', x: x + (this.rnd() - 0.5) * 60, y: y + (this.rnd() - 0.5) * 40, vy: -26 - this.rnd() * 44, color, age: -delay, life: 1 + this.rnd(), size: 2 + this.rnd() * 2 }); }
  // Kleine Papierlaternen steigen auf: die Lichter der Zuschauer
  lanterns(x, y, radius, color, n, delay = 0) { for (let i = 0; i < n; i++) { const a = this.rnd() * TAU, r = Math.sqrt(this.rnd()) * radius; this.add({ kind: 'licht', x: x + Math.cos(a) * r, y: y + Math.sin(a) * r * 0.8, vy: -20 - this.rnd() * 16, color, age: -delay - this.rnd() * 0.9, life: 2.6 + this.rnd() * 1.2, size: 4.2 + this.rnd() * 2.2 }); } }
  text(x, y, text, color, delay = 0) { this.add({ kind: 'text', x, y, vy: -26, text, color, age: -delay, life: 1.5 }); }
  rain(x, y, radius, color, n, life = 2.2, shape = 'tropfen', delay = 0) {
    for (let i = 0; i < Math.min(n, 70); i++) { const a = this.rnd() * TAU, r = Math.sqrt(this.rnd()) * radius; this.add({ kind: 'fall', shape, x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, color, life: shape === 'tropfen' ? 0.75 : 1.5, age: -delay - this.rnd() * Math.max(0.2, life - 0.75), size: 4.4 + this.rnd() * 3 }); }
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
  closing(x, y, r0, r1, o = {}) { return this.act('closing', x, y, { r0, r1, radius: Math.max(r0, r1), life: 0.6, color: '#fffaf0', hole: 'keil', size: 3.4, ...o }); }
  seam(x, y, rot, len, o = {}) { return this.act('seam', x, y, { rot, len, life: 0.6, amp: 0, ...o }); }
  wreath(x, y, radius, o = {}) { return this.act('wreath', x, y, { radius, life: 3.4, n: 15, colors: ['#7f9f6d', '#a9b87c', '#e0b95c'], ...o }); }
  cloud(x, y, o = {}) { return this.act('cloud', x, y, { radius: 120, life: 3.2, epoch: 'stamm', ...o }); }
  spring(x, y, radius, o = {}) { return this.act('spring', x, y, { radius, life: 2.8, color: '#7fc4d8', ...o }); }
  beams(x, y, radius, color, o = {}) { return this.act('beams', x, y, { radius, color, life: 2.6, ...o }); }
  steps(x, y, radius, o = {}) { return this.act('steps', x, y, { radius, inner: 72, n: 7, life: 26, ...o }); }
  punch(x, y, radius, color, o = {}) { return this.act('punch', x, y, { radius, color, life: 2.2, ...o }); }
  fireball(x, y, o = {}) { return this.act('fireball', x, y, { radius: 220, life: 2, ...o }); }
  blackout(x, y, radius, o = {}) { return this.act('blackout', x, y, { radius, life: 2.4, ...o }); }
  planks(x, y, rot, o = {}) { return this.act('planks', x, y, { rot, radius: 80, life: 1.8, ...o }); }
  barrier(x, y, rot, o = {}) { return this.act('barrier', x, y, { rot, radius: 70, life: 7, ...o }); }
  guard(x, y, color, o = {}) { return this.act('guard', x, y, { radius: 60, color, life: 1.7, ...o }); }
  rip(x, y, colors, o = {}) { return this.act('rip', x, y, { radius: 40, colors, life: 2, ...o }); }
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
        ctx.fillStyle = L.cut; ctx.fillRect(p.x - w - 0.8, p.y - s * 0.6 - 0.8, w * 2 + 1.6, s * 1.2 + 1.6);   // dunkle Kante: bleibt auch auf dem eigenen Gebiet sichtbar
        ctx.fillStyle = c > 0 ? L.paper : L.core; ctx.fillRect(p.x - w, p.y - s * 0.6, w * 2, s * 1.2);
      } else if (p.kind === 'licht') {
        const L = cultLight(p.color), s = p.size, x = p.x + Math.sin(p.age * 2.2 + p.seed) * 5, y = p.y, a = Math.min(1, u * 8) * Math.min(1, k * 2.2);
        ctx.globalAlpha = a * (0.2 + 0.16 * night); ctx.fillStyle = L.paper; ctx.beginPath(); ctx.arc(x, y, s * 3.4, 0, TAU); ctx.fill();
        ctx.globalAlpha = a; ctx.fillStyle = L.cut; ctx.beginPath(); ctx.moveTo(x - s, y - s * 1.3); ctx.lineTo(x + s, y - s * 1.3); ctx.lineTo(x + s * 0.72, y + s * 1.3); ctx.lineTo(x - s * 0.72, y + s * 1.3); ctx.closePath(); ctx.fill();
        ctx.fillStyle = L.core; ctx.fillRect(x - s * 0.52, y - s * 0.85, s * 1.04, s * 1.75);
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
    // Falten laufen von außen zur Mitte: dunkle Rinne, helle Kante, damit sie auf jedem Kultlicht stehen
    const a = Math.sin(Math.min(1, u * 1.15) * Math.PI) ** 0.6, n = 18, R = e.radius, hi = new Path2D(), lo = new Path2D(), pin = new Path2D(), L = cultLight(e.color);
    for (let k = 0; k < n; k++) {
      const q = (k / n) * TAU + hash2(e.seed, k, 1) * 0.3, x = Math.cos(q), y = Math.sin(q), r1 = R * (0.9 + 0.14 * hash2(e.seed, k, 2)) * (1 - u * 0.1); let r0 = R * (0.84 - 0.5 * ease(u)) * (0.8 + 0.3 * hash2(e.seed, k, 3));
      while (r0 < r1 - 12 && this.blocked(e.x + x * r0, e.y + y * r0, 2)) r0 += 8;   // vor Häusern enden sie
      hi.moveTo(e.x + x * r0, e.y + y * r0); hi.lineTo(e.x + x * r1, e.y + y * r1); poly(lo, [[e.x + x * r0, e.y + y * r0], [e.x + x * r1 - y * 4.4, e.y + y * r1 + x * 4.4], [e.x + x * r1 + y * 2, e.y + y * r1 - x * 2]]);
    }
    const m = Math.round(R / 5); for (let k = 0; k < m; k++) { const q = (k / m) * TAU, r = R * (1.02 - 0.06 * u); hole(pin, 'punkt', e.x + Math.cos(q) * r, e.y + Math.sin(q) * r, 1.4 + u * 1.8, 0); }
    c.lineCap = 'round'; c.globalAlpha = a * 0.62; c.fillStyle = pal.shade; c.fill(lo); c.globalAlpha = a; c.strokeStyle = '#ffffff'; c.lineWidth = 2; c.stroke(hi);
    c.strokeStyle = L.cut; c.lineWidth = 2; c.stroke(pin); c.fillStyle = L.core; c.fill(pin);
  },
  closing(c, e, u) {
    const L = cultLight(e.color), r = e.r0 + (e.r1 - e.r0) * ease(u), n = Math.max(12, Math.round((TAU * e.radius) / 26)), p = new Path2D(), turn = e.r1 < e.r0 ? Math.PI : 0;
    for (let k = 0; k < n; k++) { const a = (k / n) * TAU + u * 0.5; hole(p, e.hole, e.x + Math.cos(a) * r, e.y + Math.sin(a) * r, e.size, a + turn); }
    c.globalAlpha = clamp01(u * 6) * clamp01((1 - u) * 4); c.lineJoin = 'round'; c.strokeStyle = L.cut; c.lineWidth = 3; c.stroke(p); c.fillStyle = L.core; c.fill(p);
  },
  punch(c, e, u) {
    // Loch um Loch schließt sich der Kranz, jedes springt kurz auf
    const L = cultLight(e.color), n = Math.round((TAU * e.radius) / 11), done = clamp01(u * 1.9) * n, p = new Path2D(); for (let k = 0; k < done; k++) { const a = -Math.PI / 2 + (k / n) * TAU, z = 3.2 + 3.4 * clamp01(1 - (done - k) / 7), x = e.x + Math.cos(a) * e.radius, y = e.y + Math.sin(a) * e.radius; hole(p, 'punkt', x, y, z, 0); }
    c.globalAlpha = clamp01((1 - u) * 3); c.strokeStyle = L.cut; c.lineWidth = 2.6; c.stroke(p); c.fillStyle = L.core; c.fill(p);
  },
  steps(c, e, u, pal) {
    const p = new Path2D(), out = clamp01((1 - u) * 3);
    for (let k = 0; k < e.n; k++) {
      const a0 = (k / e.n) * TAU + hash2(e.seed, k, 1) * 0.6, bend = (hash2(e.seed, k, 2) - 0.5) * 1.1, m = Math.ceil((e.radius - e.inner) / 11), on = clamp01(e.age / 2.6 - hash2(e.seed, k, 3) * 0.25) * m;
      for (let q = 0; q < on; q++) { const v = q / m, r = e.radius - (e.radius - e.inner) * v, a = a0 + bend * v, d = (q & 1 ? 1 : -1) * 3.4, x = e.x + Math.cos(a) * r - Math.sin(a) * d, y = e.y + Math.sin(a) * r + Math.cos(a) * d; if (this.blocked(x, y, 2)) continue; p.moveTo(x, y); p.ellipse(x, y, 3.6, 2, a, 0, TAU); p.closePath(); }
    }
    c.globalAlpha = 0.9 * out; c.translate(0.8, 1.2); c.fillStyle = pal.core; c.fill(p); c.translate(-0.8, -1.2); c.fillStyle = tone(pal.shade, pal.edge, 0.3); c.fill(p);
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
    if (!e.over) this.spare(c, e.x, e.y, e.len);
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
    // Licht aus der Tiefe: zwei Bögen, die dem Rand folgen
    for (const [k0, col] of [[0.62, L.warm], [0.26, L.core]]) { c.fillStyle = col; c.fill(P((q) => poly(q, [...pts.map(([x, y], k) => [x * (0.86 + k0 * 0.14), y - w(k) * k0]), ...pts.map(([x, y], k) => [x * (0.86 + k0 * 0.14), y + w(k) * k0]).reverse()]))); }
  },
  fold(c, e, u, pal) {
    // Gestanzte Bögen hängen am Ring und schlagen von innen nach außen um
    const t = clamp01(u * 1.5), th = Math.PI * ease(t), k = Math.cos(th), up = Math.sin(th), back = k < 0, img = sheet(e.color, e.cult ? HOLE_KIND[patternOf(e.cult)] : 'punkt', !back);
    c.translate(e.x, e.y); const a0 = clamp01((1 - u) * 3);
    for (let i = 0; i < e.n; i++) {
      const a = (i / e.n) * TAU + e.seed, w = (TAU * e.radius) / e.n * 0.4, l = Math.min(e.radius * 0.42, 34), px = Math.abs(k) < 0.05 ? 0.05 : k; if (this.blocked(e.x + Math.cos(a) * e.radius, e.y + Math.sin(a) * e.radius, 0)) continue;
      c.save(); c.rotate(a); c.translate(e.radius, 0); c.globalAlpha = a0;
      c.fillStyle = rgba(pal.shade, 0.32); c.beginPath(); c.moveTo(3, -w + 4); c.lineTo(-l * k + 5, -w + 4 + up * 8); c.lineTo(-l * k + 5, w + 4 + up * 8); c.lineTo(3, w + 4); c.fill();
      c.transform((l * px) / -30, 0, 0, ((w * 2) / 30) * (1 + up * 0.2), (-l * px) / 2, 0); img.put(c, 0, 0); c.restore();
    }
  },
  wreath(c, e, u, pal) {
    // Knospen in der Ankündigung, dann schlagen die Blätter reihum auf
    const out = clamp01((1 - u) * 4), l = e.radius * 0.5;
    for (let k = 0; k < e.n; k++) {
      const a = (k / e.n) * TAU + e.seed, g = clamp01(e.age * 2.6 - (k % 3) * 0.22 - 0.5), s = (0.26 + 0.74 * ease(g) * (1 + 0.14 * Math.sin(g * Math.PI))) * (l / 60) * (k % 3 === 2 ? 0.84 : 1), x = e.x + Math.cos(a) * e.radius * 0.62, y = e.y + Math.sin(a) * e.radius * 0.62;
      c.save(); c.translate(x, y); c.rotate(a + (k % 2 ? 0.34 : -0.3) * ease(g)); c.globalAlpha = out * 0.3; c.fillStyle = pal.shade; c.beginPath(); c.ellipse(32 * s + 3, 5, 31 * s, 11 * s, 0, 0, TAU); c.fill(); c.globalAlpha = out; c.scale(s, s * (0.45 + 0.55 * g)); frond(e.colors[k % e.colors.length]).put(c, 32, 0); c.restore();
    }
  },
  cloud(c, e, u) {
    const g = ease(clamp01(e.age * 1.7)), y = e.y - 142 + Math.sin(e.age * 2) * 2, x = e.x - (1 - g) * 90; c.globalAlpha = clamp01(u * 8) * clamp01((1 - u) * 5); raincloud(e.epoch).put(c, x, y, 0.72 + 0.28 * g);
  },
  spring(c, e, u) {
    // Streifen aus blauem Papier steigen, fallen nach außen und rollen sich ein
    const L = cultLight(e.color), g = ease(clamp01(u * 2.4)), p = new Path2D(), n = 11, tip = new Path2D(); c.globalAlpha = clamp01((1 - u) * 3); c.lineCap = 'round';
    for (let k = 0; k < n; k++) { const v = (k / (n - 1)) * 2 - 1, X = v * e.radius * g, h = (74 - Math.abs(v) * 30) * g, y1 = e.y + (1 - v * v) * 16 + 6, x0 = e.x + v * 5; p.moveTo(x0, e.y); p.quadraticCurveTo(x0 + X * 0.42, e.y - h * 1.6, e.x + X, y1); tip.moveTo(e.x + X + 7, y1); tip.ellipse(e.x + X, y1, 7 * g, 3.6 * g, 0, 0, TAU); }
    c.strokeStyle = L.cut; c.lineWidth = 6.4; c.stroke(p); c.strokeStyle = L.paper; c.lineWidth = 4.2; c.stroke(p); c.setLineDash([9, 13]); c.lineDashOffset = -e.age * 60; c.strokeStyle = L.core; c.lineWidth = 2.4; c.stroke(p); c.setLineDash([]); c.strokeStyle = L.cut; c.lineWidth = 2.4; c.stroke(tip); c.fillStyle = L.core; c.fill(tip);
  },
  beams(c, e, u) {
    const L = cultLight(e.color), on = clamp01(u * 6) * clamp01((1 - u) * 4);
    for (const d of [-1, 1]) { const sw = Math.sin(e.age * 2.6 + d) * 22, x0 = e.x + d * 118, y0 = e.y - 168, x1 = e.x - d * 14 + sw, y1 = e.y + 14, r = 52; c.globalAlpha = on * 0.4; c.fillStyle = L.core; c.beginPath(); c.moveTo(x0 - 5, y0); c.lineTo(x0 + 5, y0); c.lineTo(x1 + r, y1); c.ellipse(x1, y1, r, r * 0.42, 0, 0, Math.PI); c.closePath(); c.fill(); c.globalAlpha = on * 0.9; c.strokeStyle = L.warm; c.lineWidth = 1.6; c.stroke(); c.fillStyle = '#3c4152'; c.globalAlpha = on; c.save(); c.translate(x0, y0); c.rotate(Math.atan2(y1 - y0, x1 - x0)); c.fillRect(-20, -9, 24, 18); c.fillStyle = L.core; c.fillRect(2, -7.4, 3.4, 14.8); c.restore(); }
  },
  seam(c, e, u, pal) {
    const g = ease(clamp01(u * 1.5)), n = e.amp ? 12 : 1, p = new Path2D(); for (let k = -n; k <= n; k++) { const x = (k / n) * (e.len / 2) * g, y = e.amp ? (k & 1 ? e.amp : -e.amp) : 0; k === -n ? p.moveTo(x, y) : p.lineTo(x, y); }
    c.translate(e.x, e.y); c.rotate(e.rot); c.globalAlpha = clamp01((1 - u) * 5); c.lineCap = 'round'; c.setLineDash([9, 8]); c.strokeStyle = pal.shade; c.lineWidth = 6; c.stroke(p); c.strokeStyle = '#ffffff'; c.lineWidth = 3; c.stroke(p);
  },
  guard(c, e, u) {
    // Spannt sich auf, federt beim Einschlag, klappt zu
    const g = clamp01(u * 7), k = ease(g) * (1 + Math.sin(clamp01((u - 0.16) * 3) * Math.PI * 3) * 0.06 * (1 - u)), shut = clamp01((1 - u) * 7); c.translate(e.x, e.y); c.globalAlpha = shut; c.scale((0.16 + 0.84 * k) * (0.3 + 0.7 * shut), 0.72 + 0.28 * k); umbrella(e.color).put(c, 0, -30);
  },
  rip(c, e, u) {
    // Zwei Hälften des Vertrags driften auseinander und fallen
    const g = ease(clamp01(u * 1.4)), fallen = clamp01(u * 1.6 - 0.5) ** 2, jag2 = jag(e.seed, 9, 46, 5); c.translate(e.x, e.y - 34); c.globalAlpha = clamp01((1 - u) * 3);
    for (const d of [-1, 1]) { c.save(); c.translate(d * (2 + 26 * g), fallen * 40); c.rotate(d * (0.08 + g * 0.5)); c.scale(1.5, 1.5); c.beginPath(); c.moveTo(d * 40, -30); jag2.forEach(([y, x]) => c.lineTo(x * 0.8, y)); c.lineTo(d * 40, 30); c.closePath(); c.clip(); c.save(); c.translate(1.4, 2.2); c.fillStyle = 'rgba(42,35,66,0.35)'; c.fillRect(-16, -19, 32, 38); c.restore(); treaty(e.colors[0]).put(c, 0, 0); c.strokeStyle = '#ffffff'; c.lineWidth = 2; c.beginPath(); jag2.forEach(([y, x], k) => (k ? c.lineTo(x * 0.8, y) : c.moveTo(x * 0.8, y))); c.stroke(); c.restore(); }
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
  // Mittelalter: Feuerbälle mit Papierschweif stürzen herab, dann brennt ein Flammenkranz
  fireball(c, e, u, pal) {
    c.lineJoin = 'round';
    for (let k = 0; k < 3; k++) {
      const v = clamp01((e.age - k * 0.15) / 0.36); if (v <= 0 || v >= 1) continue;
      const x = e.x + (k - 1) * 26 + (1 - v) * 190, y = e.y + ((k * 7) % 3 - 1) * 9 - (1 - v) * 430, s = 13 - k * 2;
      c.save(); c.translate(x, y); c.rotate(-1.155); [[1.35, '#7a1f1c'], [1, WEAR.ember], [0.62, LIGHT.flame], [0.32, LIGHT.core]].forEach(([q, col]) => { c.fillStyle = col; c.fill(blaze(0, 0, s * q, s * 5.4 * q, 0, 1.5708)); }); c.restore();
    }
    const g = clamp01((e.age - 0.3) * 3) * clamp01((1 - u) * 2.4); if (g <= 0) return;
    const ring = Array.from({ length: 11 }, (_, k) => { const a = (k / 11) * TAU + e.seed; return [e.x + Math.cos(a) * 38, e.y + 4 + Math.sin(a) * 25, k]; }).sort((a, b) => a[1] - b[1]);
    for (const [x, y, k] of ring) { const h = (24 + hash2(e.seed, k, 3) * 14) * g * (0.86 + 0.14 * Math.sin(e.age * 13 + k * 2)), sw = Math.sin(e.age * 8 + k) * 3; [[1.18, '#7a1f1c'], [1, WEAR.ember], [0.6, LIGHT.flame], [0.3, LIGHT.core]].forEach(([q, col]) => { c.fillStyle = col; c.fill(blaze(x, y, 8 * q * (0.6 + 0.4 * g), h * q, sw * q)); }); }
  },
  // Neuzeit: Ein schwarzer Bogen fällt über das Viertel, das Licht flackert noch zweimal und ist weg
  blackout(c, e, u, pal) {
    const R = Math.min(96, e.radius), t = e.age, on = t < 0.07 || (t > 0.15 && t < 0.22) || t > 0.3, a = (on ? 0.8 : 0.16) * clamp01((1 - u) * 2.6), oct = (r) => P((p) => poly(p, Array.from({ length: 8 }, (_, k) => { const q = ((k + 0.5) / 8) * TAU; return [e.x + Math.cos(q) * r, e.y + Math.sin(q) * r * 0.86]; })));
    c.globalAlpha = a; c.fillStyle = '#120e1c'; c.fill(oct(R)); c.globalAlpha = a * 0.8; c.strokeStyle = pal.core; c.lineWidth = 1.4; c.stroke(oct(R)); c.setLineDash([2, 7]); c.lineWidth = 1.8; c.stroke(oct(R - 7)); c.setLineDash([]);
    // Glühbirne mit gerissenem Faden
    c.globalAlpha = clamp01((1 - u) * 2.6) * (on ? 0.95 : 1); c.translate(e.x, e.y - 8); const bulb = P((p) => { p.arc(0, -8, 17, 2.35, 0.79); p.lineTo(7, 14); p.lineTo(-7, 14); p.closePath(); });
    c.fillStyle = on ? '#3a3350' : '#fff3c0'; c.fill(bulb); c.strokeStyle = pal.core; c.lineWidth = 2.2; c.lineJoin = 'round'; c.stroke(bulb); c.beginPath(); for (const y of [18, 22.5]) { c.moveTo(-6, y); c.lineTo(6, y); } c.moveTo(-4, 13); c.lineTo(-6, -4); c.lineTo(-2.4, -9); c.moveTo(4, 13); c.lineTo(6, -4); c.lineTo(3, -7); c.stroke();
    if (on && t < 1.2) { c.strokeStyle = '#cfe4ff'; c.lineWidth = 1.8; c.beginPath(); for (let k = 0; k < 5; k++) { const q = hash2(e.seed, k, Math.floor(t * 14)) * TAU, r = 5 + hash2(e.seed, k + 9, Math.floor(t * 14)) * 9; c.moveTo(0, -8); c.lineTo(Math.cos(q) * r, -8 + Math.sin(q) * r); } c.stroke(); }
  },
  // Mittelalter: Die Bohlen der Brücke springen aus der Reihe und stürzen
  planks(c, e, u, pal) {
    c.translate(e.x, e.y); c.rotate(e.rot); const wood = ['#8a6c50', '#a3835f', '#755a45'];
    for (let k = 0; k < 9; k++) {
      const v = clamp01((e.age - Math.abs(k - 4) * 0.05) / 1.1), h = hash2(e.seed, k, 1) - 0.5, x = (k - 4) * 9 + h * 34 * v, up = Math.sin(v * 2.6) * 26 - v * v * 30, y = -up + h * 16 * v;
      c.save(); c.translate(x, y); c.rotate(h * 5 * v); c.globalAlpha = clamp01((1 - v) * 3); c.fillStyle = rgba(pal.shade, 0.35); c.fillRect(-2.6 + 3 * v, -17 + 7 * v, 7, 34); c.fillStyle = wood[k % 3]; c.fillRect(-3.5, -17, 7, 34); c.strokeStyle = pal.core; c.lineWidth = 0.8; c.strokeRect(-3.5, -17, 7, 34); c.fillStyle = '#3d2c28'; c.fillRect(-1, -14, 2, 2); c.fillRect(-1, 12, 2, 2); c.restore();
    }
  },
  // Neuzeit: Gestreifte Sperren klappen quer über die Straße hoch, die Lampe blinkt
  barrier(c, e, u, pal) {
    const up = ease(clamp01(e.age * 3.2)), out = clamp01((1 - u) * 6); c.translate(e.x, e.y); c.globalAlpha = out;
    for (const [dx, dy, k] of [[-19, -9, 0], [17, 7, 1]]) {
      const W = 52, H = 13 * up, y = dy - 12 * up; c.save(); c.translate(dx, 0); c.rotate(Math.sin(e.rot) * 0.18);
      c.fillStyle = rgba(pal.shade, 0.3); c.fillRect(-W / 2 + 3, dy, W, 5); c.strokeStyle = '#5a5e6a'; c.lineWidth = 2.4; c.beginPath(); for (const s of [-1, 1]) { c.moveTo(s * 18, dy + 3); c.lineTo(s * 15, y); } c.stroke();
      c.save(); c.beginPath(); c.rect(-W / 2, y - H / 2, W, H); c.clip(); c.fillStyle = '#fdf6ea'; c.fillRect(-W / 2, y - H, W, H * 2); c.fillStyle = '#d2362f'; for (let q = -4; q < 5; q++) { c.beginPath(); poly(c, [[q * 13 - 4, y + H], [q * 13 + 3, y + H], [q * 13 + 10, y - H], [q * 13 + 3, y - H]]); c.fill(); } c.restore();
      c.strokeStyle = pal.shade; c.lineWidth = 0.9; c.strokeRect(-W / 2, y - H / 2, W, H); if (up > 0.9) { const lit = Math.floor(e.age * 3 + k) % 2; c.fillStyle = lit ? LIGHT.lamp : '#8a5a2a'; c.beginPath(); c.arc(0, y - H / 2 - 4, lit ? 4.4 : 3.6, 0, TAU); c.fill(); if (lit) { c.globalAlpha = out * 0.35; c.beginPath(); c.arc(0, y - H / 2 - 4, 10, 0, TAU); c.fill(); c.globalAlpha = out; } }
      c.restore();
    }
  },
  bolt(c, e, u, pal) {
    const a = 1 - u, l = [], r = []; for (let k = 0; k <= 10; k++) { const y = e.y - 600 + k * 60, x = e.x + (k < 10 ? Math.sin(e.seed + k * 7.3) * 40 : 0), w = (2.4 + a * 8) * (1 - k / 12); l.push([x - w, y]); r.unshift([x + w, y - 8]); }
    const p = P((q) => poly(q, [...l, ...r])); c.globalAlpha = Math.min(1, a * 1.8); c.lineJoin = 'miter'; c.strokeStyle = pal.shade; c.lineWidth = 7; c.globalAlpha *= 0.4; c.stroke(p); c.globalAlpha = Math.min(1, a * 1.8); c.strokeStyle = pal.core; c.lineWidth = 4; c.stroke(p); c.fillStyle = LIGHT.flame; c.fill(p); c.lineWidth = 1; c.strokeStyle = LIGHT.core; c.stroke(p);
  },
};
// Schneidet Orte und Bauwerke aus der Zeichenfläche, damit Risse nicht über Häuser laufen
Particles.prototype.spare = function (c, x, y, len) { for (const a of this.avoid) { if ((a.x - x) ** 2 + (a.y - y) ** 2 > (a.r + len) ** 2) continue; const p = new Path2D(); p.rect(x - len * 2, y - len * 2, len * 4, len * 4); p.moveTo(a.x + a.r, a.y); p.arc(a.x, a.y, a.r, 0, TAU); c.clip(p, 'evenodd'); } };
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
  const col = p.shape === 'asche' ? WEAR.ash : p.shape === 'schnipsel' ? L.paper : p.shape === 'zettel' ? WEAR.scrap[p.size * 9 & 3] : p.color, w = s * 1.5, h = p.shape === 'zettel' ? s : s * 0.75;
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
// W = Mindestmaß, damit auch kleine Wunder über das Ortsgebiet hinaus zu sehen sind
const T = 0.5, GREEN = { stamm: '#8f9c62', mittel: '#6f9a66', neu: '#7fa08c' }, WATER = '#7fc4d8', wide = (m, w = 165) => Math.max(m.R, w);
export const MIRACLES = {
  // Lochwelle aus klappenden Bögen läuft durchs Land
  vision(F, m) { F.hush(m.x, m.y, m.R, { life: 2.4 }); F.tension(m.x, m.y, m.R * 0.9, { color: m.color, life: T + 0.15 }); F.wave(m.x, m.y, m.cult, m.R, 1.7, true, T); F.shafts(m.x, m.y, m.color, m.R, 14, 1.8, T + 0.1); F.glow(m.x, m.y, m.color, m.R, 1.5, T); F.traces(m.x, m.y, m.cult, m.R, { delay: T + 1 }); },
  // Blätterkranz geht um den Ort auf, Blätter regnen
  fuelle(F, m) { const g = GREEN[m.epoch], R = wide(m, 150); F.hush(m.x, m.y, R, { dark: 0.36 }); F.wreath(m.x, m.y, R * 0.94, { colors: [g, tone(g, '#fffdf0', 0.3), '#e3ba58'] }); F.sprouts(m.x, m.y, R, { delay: T + 1.4, color: g, n: 34 }); F.rain(m.x, m.y, R * 0.9, '#f0d48a', 30, 2, 'blatt', T + 0.1); F.glow(m.x, m.y, '#f0c860', R * 0.9, 1.4, T); },
  // Papiergaze senkt sich
  schleier(F, m) { const R = wide(m, 150); F.hush(m.x, m.y, R * 1.1, { life: 3, dark: 0.5 }); F.closing(m.x, m.y, R, 74, { color: m.color, life: T + 0.15, hole: 'punkt', size: 3 }); F.curtain(m.x, m.y, Math.min(m.R, 84), m.color, { delay: T, life: 2.4 }); F.wave(m.x, m.y, m.cult, R, 1.5, false, T + 0.7); },
  // Stammeszeit: Wolke und Regen · Mittelalter: Quelle · Neuzeit: Scheinwerfer und Konfetti
  zeichen(F, m) {
    F.hush(m.x, m.y, m.R, { life: 2.8, dark: 0.45 }); F.tension(m.x, m.y, m.R * 0.9, { color: m.epoch === 'neu' ? m.color : WATER, life: T + 0.1 });
    if (m.epoch === 'neu') { F.beams(m.x, m.y, m.R, m.color); ['#f2ead9', m.color, '#e9a7a0', '#a9c9cf'].forEach((c, k) => F.rain(m.x, m.y, m.R * 0.8, c, 12, 2, k ? 'schnipsel' : 'zettel', T + k * 0.05)); F.drums(m.x, m.y, m.R, { delay: T, color: m.color, beats: 2 }); }
    else if (m.epoch === 'mittel') { F.spring(m.x, m.y, 118, { delay: T, color: WATER }); F.drums(m.x, m.y, m.R * 0.9, { delay: T + 0.3, color: WATER, beats: 2 }); F.rain(m.x, m.y, m.R * 0.7, WATER, 16, 1.4, 'tropfen', T + 0.6); }
    else { F.cloud(m.x, m.y, { epoch: m.epoch }); F.rain(m.x, m.y + 8, 92, WATER, 66, 2.4, 'tropfen', T); F.drums(m.x, m.y, m.R * 0.8, { delay: T + 0.4, color: WATER, beats: 2 }); }
    F.glow(m.x, m.y, m.epoch === 'neu' ? m.color : WATER, m.R, 1.4, T); F.sprouts(m.x, m.y, m.R * 0.9, { delay: T + 1, n: 18, life: 34, color: GREEN[m.epoch] });
  },
  // Lochkeile zielen auf den Punkt. Stammeszeit: Blitz · Mittelalter: Himmelsfeuer · Neuzeit: Blackout
  zorn(F, m) {
    const neu = m.epoch === 'neu'; F.hush(m.x, m.y, m.R * 1.5, { life: neu ? 2.6 : 1.6, dark: 0.55 }); F.closing(m.x, m.y, 150, 40, { color: neu ? '#a9c9ff' : WEAR.ember, life: T + 0.05, size: 4.4 }); F.later(T, () => m.burn(m.x, m.y, 34));
    if (neu) { F.blackout(m.x, m.y, 96, { delay: T }); F.burst(m.x, m.y, '#bfdcff', 26, 170, 0.8, T); F.burst(m.x, m.y, '#bfdcff', 12, 120, 0.7, T + 0.3); F.rain(m.x, m.y, 80, '#2a2436', 14, 2, 'schnipsel', T + 0.6); return; }
    if (m.epoch === 'mittel') { F.fireball(m.x, m.y, { delay: T - 0.3 }); F.burst(m.x, m.y, WEAR.ember, 34, 190, 1, T + 0.05); F.glow(m.x, m.y, LIGHT.ember, 150, 1.6, T); F.rain(m.x, m.y, 90, '#3a2a2a', 22, 2.4, 'asche', T + 0.7); return; }
    F.bolt(m.x, m.y, { delay: T }); F.tear(m.x, m.y, 0.5, 96, { delay: T + 0.05, color: WEAR.ember, width: 15, life: 1.1 }); F.burst(m.x, m.y, WEAR.ember, 30, 200, 0.9, T); F.glow(m.x, m.y, LIGHT.ember, 130, 0.9, T); F.rain(m.x, m.y, 80, '#3a2a2a', 18, 2.4, 'asche', T + 0.5);
  },
  // Trommelringe hinaus, Fußspuren herein
  ruf(F, m) { const R = wide(m, 230); F.hush(m.x, m.y, R, { life: 3, dark: 0.34 }); F.closing(m.x, m.y, 60, 96, { color: m.color, life: T + 0.1, hole: 'doppel', size: 2.8 }); F.drums(m.x, m.y, R * 0.9, { delay: T, color: m.color, beats: 4, life: 2.8 }); F.beckon(m.x, m.y, R, m.color, { delay: T + 0.3, life: 3 }); F.steps(m.x, m.y, R, { delay: T + 0.5 }); F.glow(m.x, m.y, m.color, R * 0.5, 1.2, T); },
  // Zickzack fährt durch den Ort, die Hälften rücken auseinander
  zwietracht(F, m) { const R = wide(m, 150); F.hush(m.x, m.y, R, { life: 2.8, dark: 0.42 }); F.seam(m.x, m.y, m.rot, 250, { life: T + 0.05, amp: 11 }); F.zigzag(m.x, m.y, m.rot, 240, { delay: T, colors: [m.color, m.rival] }); F.burst(m.x, m.y, m.rival, 18, 120, 1.1, T); F.rain(m.x, m.y, R * 0.7, m.rival, 14, 1.8, 'schnipsel', T + 0.4); F.crack(m.x, m.y, m.rot, 270, { delay: T + 1.8, life: 34 }); },
  // Schnittlinie quer über die Straße. Stammeszeit: Die Erde reißt · Mittelalter: Bohlen stürzen · Neuzeit: Sperren klappen hoch
  wegbruch(F, m) {
    const a = m.rot + Math.PI / 2; F.hush(m.x, m.y, 120, { life: 1.8, dark: 0.36 }); F.seam(m.x, m.y, a, 130, { life: T + 0.05 }); F.closing(m.x, m.y, 92, 58, { color: '#fffaf0', life: T + 0.05, hole: 'punkt', size: 2.4 });
    if (m.epoch === 'neu') { F.barrier(m.x, m.y, a, { delay: T }); F.burst(m.x, m.y, '#d2362f', 14, 90, 0.9, T); F.drums(m.x, m.y, 92, { delay: T, color: '#ffb03c', beats: 2, life: 1.6 }); return; }
    if (m.epoch === 'mittel') { F.planks(m.x, m.y, m.rot, { delay: T }); F.burst(m.x, m.y, '#a3835f', 26, 150, 1.1, T); F.drums(m.x, m.y, 80, { delay: T + 0.5, color: '#c9bba6', beats: 1, life: 1.2 }); F.crack(m.x, m.y, a, 70, { delay: T + 0.4, life: 6 }); return; }
    F.crack(m.x, m.y, a, 104, { delay: T, life: 7 }); F.tear(m.x, m.y, a, 84, { delay: T, color: WEAR.ember, width: 11, life: 1 }); F.burst(m.x, m.y, '#c9bba6', 24, 130, 1.1, T); F.rain(m.x, m.y, 46, '#c9bba6', 12, 1.6, 'zettel', T + 0.3);
  },
};
