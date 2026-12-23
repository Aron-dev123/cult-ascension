// Klang per Web Audio, ohne Dateien: Effekte aus Papier, Holz und Luft, dazu Musik und Umgebung.
// Startet erst nach der ersten Berührung (unlock) und ruht, solange die Seite verdeckt oder stumm ist.
// Sound bündelt alles; Sfx allein genügt, wenn nur Effekte gebraucht werden.
import { Music, makeRng, makeBuffer, midiHz, roomImpulse, modal, pluck, felt, air, softEdges } from './music.js';
import { Ambience } from './ambience.js';

export { motifFromSeed, motifFromSigil } from './music.js';

const KEY = 'cult-ascension-mute', KEY_SET = 'cult-ascension-sound';
const LEVEL = { master: 0.8, sfx: 0.75, music: 0.5, ambience: 0.6 };      // Musik klar unter den Effekten
const GROUPS = ['music', 'ambience', 'sfx'];

const read = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const write = (k, v) => { try { localStorage.setItem(k, v); } catch { /* Speicher nicht verfügbar */ } };
function loadSettings() {
  let o = null;
  try { o = JSON.parse(read(KEY_SET)); } catch { /* unlesbar: Standard */ }
  return Object.fromEntries(GROUPS.map((g) => [g, o?.[g] !== false]));
}

// Weiche Kappung: bis 0,7 unverändert, danach gerundet, nie über 0,89
export function safetyCurve(n = 2049) {
  const c = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * 2 - 1, a = Math.abs(x);
    c[i] = Math.sign(x) * (a <= 0.7 ? a : 0.7 + 0.19 * Math.tanh((a - 0.7) / 0.19));
  }
  return c;
}

// ---------- Mischpult ----------
class Mixer {
  constructor({ ctx = null } = {}) {
    this.ctx = null; this.given = ctx;           // given: fremder Kontext (Prüfung mit OfflineAudioContext)
    this.muted = read(KEY) === '1'; this.settings = loadSettings();
    this.listeners = []; this.hidden = false;
    if (typeof document !== 'undefined' && document.addEventListener) {
      this.hidden = !!document.hidden;
      document.addEventListener('visibilitychange', () => { this.hidden = document.hidden; this.refresh(); });
    }
  }

  get awake() { return !!this.ctx && !this.muted && (!!this.given || !this.hidden); }
  get running() { return this.awake && (!!this.given || this.ctx.state === 'running'); }

  unlock() {
    if (!this.ctx) {
      const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!this.given && !AC) return;
      this.ctx = this.given || new AC({ latencyHint: 'interactive' });
      this.build();
    } else if (this.ctx.state === 'running' || !this.awake) return;
    this.refresh();
  }

  build() {
    const c = this.ctx, comp = c.createDynamicsCompressor(), safe = c.createWaveShaper(), post = c.createGain();
    this.master = c.createGain(); this.master.gain.value = this.muted ? 0 : LEVEL.master;
    comp.threshold.value = -16; comp.ratio.value = 2.5; comp.knee.value = 18; comp.attack.value = 0.008; comp.release.value = 0.22;
    post.gain.value = 0.62;                      // gleicht die eingebaute Anhebung des Kompressors aus
    safe.curve = safetyCurve();
    this.master.connect(comp).connect(post).connect(safe).connect(c.destination);
    // Ein gemeinsamer kleiner Raum für alle Gruppen
    const conv = c.createConvolver();
    conv.normalize = false; conv.buffer = makeBuffer(c, roomImpulse(c.sampleRate), c.sampleRate);
    conv.connect(this.master);
    this.group = {}; this.room = {};
    for (const g of GROUPS) {
      const v = this.settings[g] ? LEVEL[g] : 0;
      this.group[g] = c.createGain(); this.group[g].gain.value = v; this.group[g].connect(this.master);
      this.room[g] = c.createGain(); this.room[g].gain.value = v; this.room[g].connect(conv);
    }
  }

  // Nach jeder Änderung: Lautstärken, Kontext anhalten oder wecken, Musik und Umgebung benachrichtigen
  refresh() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime, on = this.awake;
    this.master.gain.setTargetAtTime(on ? LEVEL.master : 0, t, 0.04);
    for (const g of GROUPS) for (const n of [this.group[g], this.room[g]]) n.gain.setTargetAtTime(this.settings[g] ? LEVEL[g] : 0, t, 0.08);
    clearTimeout(this.sleep);
    if (!this.given) {
      if (on) { if (this.ctx.state !== 'running') this.ctx.resume?.().catch(() => {}); }
      else this.sleep = setTimeout(() => this.ctx.suspend().catch(() => {}), 250);
    }
    this.listeners.forEach((f) => f(on));
  }

  setMuted(m) { this.muted = !!m; write(KEY, m ? '1' : '0'); this.refresh(); }
  set(name, on) {
    if (name === 'master') return this.setMuted(!on);
    if (!GROUPS.includes(name)) return;
    this.settings[name] = !!on; write(KEY_SET, JSON.stringify(this.settings)); this.refresh();
  }
}

// ---------- Bausteine der Effekte (rechnen in einen Puffer, d = Daten, r = Zufall) ----------
const SR = 32000;
const fall = (x) => Math.min(1, x * 14) * (1 - x) ** 2, swell = (x) => Math.sin(Math.PI * x) ** 2, late = (x) => x ** 2 * Math.min(1, (1 - x) * 9);
// Töne: D F G A C, passend zu jeder Epoche
const D3 = 50, F3 = 53, G3 = 55, A3 = 57, C4 = 60, D4 = 62, F4 = 65, G4 = 67, A4 = 69, C5 = 72, D5 = 74, F5 = 77, G5 = 79, A5 = 81, C6 = 84, D6 = 86;
const B = {
  // Papier: rascheln, falten, stanzen, reißen, schneiden
  rustle: (d, r, at, dur, vol = 0.3, f = 2100, env = swell) => air(d, SR, at, dur, r, { vol, f0: f * (0.9 + r() * 0.2), f1: f * (0.9 + r() * 0.3), q: 0.7, env, grain: 260, lp: 0.4 }),
  fold: (d, r, at, dur = 0.16, vol = 0.35, up = true) => {
    air(d, SR, at, dur, r, { vol, f0: up ? 750 : 1900, f1: up ? 1900 : 750, q: 0.8, env: late, grain: 420, lp: 0.4 });
    air(d, SR, at + dur * 0.93, 0.028, r, { vol: vol * 1.1, f0: 1500, q: 0.9, env: fall });
  },
  punch: (d, r, at, vol = 0.5, f = 105) => {
    felt(d, SR, at, f, r, { vol: vol * 0.8, t60: 0.16, drop: 1, skin: 0.5 });
    air(d, SR, at, 0.035, r, { vol: vol * 0.75, f0: 1700, f1: 900, q: 0.9, env: fall });
    air(d, SR, at + 0.05, 0.03, r, { vol: vol * 0.25, f0: 2300, q: 0.8, env: fall });
  },
  tear: (d, r, at, dur, vol = 0.4) => {
    let t = at;
    while (t < at + dur - 0.02) { const x = (t - at) / dur; air(d, SR, t, 0.02, r, { vol: vol * (0.4 + r()) * (0.5 + x), f0: 1300 + 1100 * x, q: 0.8, env: fall }); t += 0.005 + r() * 0.012; }
    air(d, SR, at, dur, r, { vol: vol * 0.5, f0: 900, f1: 1900, q: 0.7, env: late, lp: 0.5 });
  },
  snip: (d, r, at, vol = 0.35) => { air(d, SR, at, 0.09, r, { vol, f0: 1500, f1: 2900, q: 1.3, env: late, lp: 0.6 }); B.knock(d, r, at + 0.085, 640, vol * 0.5); },
  scatter: (d, r, at, dur, n, fn) => { for (let i = 0; i < n; i++) fn(at + dur * r() ** 1.5, r); },
  // Holz, Fell, Saite, Spieluhr, Zunge
  knock: (d, r, at, f = 320, vol = 0.4) => modal(d, SR, at, f * (0.98 + r() * 0.04), [[1, 1, 0.09], [2.72, 0.35, 0.05], [5.1, 0.1, 0.03]], vol),
  drum: (d, r, at, vol = 0.5, f = 73.4, t60 = 0.5) => felt(d, SR, at, f, r, { vol, t60 }),
  string: (d, r, at, m, vol = 0.4, t60 = 1.1) => pluck(d, SR, at, midiHz(m), r, { vol, t60, bright: 0.38 }),
  box: (d, r, at, m, vol = 0.3, t60 = 1.3) => modal(d, SR, at, midiHz(m), [[1, 0.9, t60], [2, 0.12, t60 * 0.5], [6.27, 0.05, 0.1]], vol),
  tine: (d, r, at, m, vol = 0.35) => modal(d, SR, at, midiHz(m), [[1, 1, 0.9], [2, 0.08, 0.4], [5.95, 0.07, 0.1]], vol),
  breath: (d, r, at, dur, f0, f1, vol = 0.3, q = 1.2, env = swell) => air(d, SR, at, dur, r, { vol, f0, f1, q, env, lp: 0.6 }),
  // Gehauchter Ton: Sinus mit weicher Hüllkurve
  hum: (d, r, at, dur, m, vol = 0.15, env = swell, m1 = m) => {
    const n0 = Math.round(at * SR), n = Math.min(d.length - n0, Math.round(dur * SR));
    let ph = 0;
    for (let i = 0; i < n; i++) { const x = i / n; ph += 2 * Math.PI * midiHz(m + (m1 - m) * x) / SR; d[n0 + i] += (Math.sin(ph) + 0.15 * Math.sin(2 * ph)) * vol * env(x); }
  },
};
const seq = (d, r, at, step, notes, fn, ...a) => notes.forEach((m, i) => m && fn(d, r, at + i * step, m, ...a));

// name: [Länge in s, Lautstärke 0..1 (angeglichen), tonal (kaum verstimmen), Klang]
export const SOUNDS = {
  // Oberfläche
  tap: [0.12, 0.3, 0, (d, r) => { B.knock(d, r, 0, 520, 0.28); B.rustle(d, r, 0, 0.07, 0.25, 2200, fall); }],
  press: [0.16, 0.35, 0, (d, r) => { B.punch(d, r, 0, 0.32, 130); B.rustle(d, r, 0.01, 0.08, 0.16, 1700, fall); }],
  page: [0.42, 0.4, 0, (d, r) => { B.fold(d, r, 0, 0.2, 0.42); B.rustle(d, r, 0.2, 0.2, 0.2, 1800, fall); }],
  tick: [0.07, 0.2, 0, (d, r) => B.knock(d, r, 0, 760, 0.35)],
  error: [0.34, 0.4, 0, (d, r) => { B.knock(d, r, 0, 210, 0.5); B.knock(d, r, 0.13, 176, 0.5); B.rustle(d, r, 0, 0.12, 0.14, 1200, fall); }],
  unlock: [1.5, 0.55, 1, (d, r) => { B.knock(d, r, 0, 300, 0.4); B.knock(d, r, 0.09, 390, 0.4); B.fold(d, r, 0.14, 0.18, 0.35); seq(d, r, 0.34, 0.13, [C5, A5], B.box, 0.34); }],
  decision: [1.3, 0.5, 1, (d, r) => { B.fold(d, r, 0, 0.14, 0.35); B.fold(d, r, 0.2, 0.14, 0.32, false); B.string(d, r, 0.38, G4, 0.32); B.string(d, r, 0.58, D5, 0.36); }],
  // Glaube und Netz
  preach: [1.1, 0.55, 1, (d, r) => { B.drum(d, r, 0, 0.45); B.breath(d, r, 0, 0.6, 500, 1100, 0.22); B.tine(d, r, 0.04, D4, 0.34); B.tine(d, r, 0.17, A4, 0.3); }],
  convert: [0.9, 0.42, 1, (d, r) => { B.punch(d, r, 0, 0.22, 150); B.box(d, r, 0.03, D5, 0.3, 0.7); B.box(d, r, 0.11, r() < 0.5 ? A5 : C6, 0.26, 0.8); }],
  holy: [2, 0.6, 1, (d, r) => { for (let i = 0; i < 3; i++) B.punch(d, r, i * 0.11, 0.34 + i * 0.05, 120 + i * 15); B.breath(d, r, 0.25, 1.2, 600, 1600, 0.2); [D5, A5, D6].forEach((m, i) => B.box(d, r, 0.36 + i * 0.05, m, 0.26, 1.6)); B.hum(d, r, 0.3, 1.5, D4, 0.09); }],
  unholy: [1.3, 0.5, 1, (d, r) => { B.breath(d, r, 0, 0.8, 1500, 350, 0.3, 1, fall); B.punch(d, r, 0.18, 0.3, 85); B.string(d, r, 0.24, A3, 0.34, 0.6); B.string(d, r, 0.42, D3, 0.38, 0.8); }],
  netlink: [1.5, 0.5, 1, (d, r) => { for (let i = 0; i < 4; i++) B.knock(d, r, i * 0.055, 620 + i * 40, 0.16); B.string(d, r, 0.2, F4, 0.34); B.string(d, r, 0.31, D5, 0.34); B.box(d, r, 0.42, A5, 0.2, 1); }],
  cut: [0.8, 0.5, 1, (d, r) => { B.snip(d, r, 0, 0.4); B.snip(d, r, 0.17, 0.4); B.string(d, r, 0.28, G3, 0.32, 0.4); B.rustle(d, r, 0.3, 0.25, 0.14, 1300, fall); }],
  // Bauen und Vergehen
  build: [0.95, 0.55, 1, (d, r) => { B.fold(d, r, 0, 0.12, 0.35); B.punch(d, r, 0.14, 0.5); B.knock(d, r, 0.28, 290, 0.34); B.knock(d, r, 0.38, 350, 0.28); B.tine(d, r, 0.4, G4, 0.22); }],
  destroy: [1.2, 0.65, 0, (d, r) => { B.tear(d, r, 0, 0.26, 0.34); B.drum(d, r, 0.16, 0.7, 58, 0.6); B.rustle(d, r, 0.18, 0.7, 0.4, 1400, fall); B.scatter(d, r, 0.24, 0.6, 7, (t) => B.knock(d, r, t, 180 + r() * 220, 0.22)); }],
  ruin: [1.3, 0.45, 0, (d, r) => { B.scatter(d, r, 0, 0.8, 11, (t) => B.knock(d, r, t, 150 + r() * 260, 0.2)); B.rustle(d, r, 0, 1.2, 0.3, 1000, fall); }],
  // Wunder
  vision: [2, 0.6, 1, (d, r) => { B.breath(d, r, 0, 1.5, 450, 1800, 0.28); B.hum(d, r, 0, 1.6, A4, 0.12); B.hum(d, r, 0.3, 1.6, D5, 0.09); seq(d, r, 0.55, 0.16, [D5, A5, F5, D6], B.box, 0.2, 1); }],
  fuelle: [1.8, 0.55, 1, (d, r) => { B.scatter(d, r, 0, 0.9, 60, (t) => air(d, SR, t, 0.012, r, { vol: 0.35 + r() * 0.4, f0: 1300 + r() * 1400, q: 1.2, env: fall })); B.rustle(d, r, 0, 1, 0.18, 1500); seq(d, r, 0.3, 0.12, [F4, C5, A4, F5, C6], B.tine, 0.24); }],
  schleier: [2.2, 0.5, 1, (d, r) => { B.breath(d, r, 0, 2.1, 350, 900, 0.36, 0.8); B.rustle(d, r, 0.1, 1.6, 0.16, 2300); B.hum(d, r, 0.2, 1.8, F4, 0.08); B.hum(d, r, 0.4, 1.7, C5, 0.06); }],
  zeichen: [2, 0.55, 1, (d, r) => { B.rustle(d, r, 0, 1.5, 0.26, 2200); [D5, A4, F5, C5, G5, D5, A5, F5].forEach((m, i) => B.tine(d, r, 0.1 + i * 0.12 + r() * 0.05, m, 0.2)); B.drum(d, r, 0, 0.3); }],
  zorn: [1.8, 0.85, 0, (d, r) => { B.tear(d, r, 0, 0.34, 0.5); B.drum(d, r, 0.3, 0.95, 49, 1.1); B.breath(d, r, 0.28, 1.2, 420, 140, 0.55, 0.8, fall); B.rustle(d, r, 0.34, 0.9, 0.34, 1200, fall); }],
  ruf: [2.2, 0.65, 1, (d, r) => { [0, 0.3, 0.45, 0.75, 1.05].forEach((t, i) => B.drum(d, r, t, 0.5 + (i % 2 ? 0 : 0.18), i % 2 ? 87.3 : 73.4, 0.5)); B.hum(d, r, 0.2, 1.7, D4, 0.14, swell, D4 + 0.02); B.hum(d, r, 0.75, 1.3, A4, 0.11); }],
  zwietracht: [1.7, 0.5, 1, (d, r) => { for (let i = 0; i < 7; i++) B.breath(d, r, i * 0.17 + r() * 0.05, 0.16, 700 + r() * 900, 600 + r() * 1200, 0.32, 3); [G4, F4, G4, F4].forEach((m, i) => B.string(d, r, 0.1 + i * 0.13, m, 0.2, 0.35)); B.string(d, r, 0.85, C4, 0.3, 0.7); }],
  wegbruch: [1.6, 0.7, 0, (d, r) => { B.tear(d, r, 0, 0.55, 0.42); B.drum(d, r, 0.5, 0.75, 55, 0.7); B.knock(d, r, 0.54, 170, 0.45); B.scatter(d, r, 0.56, 0.6, 6, (t) => B.knock(d, r, t, 200 + r() * 160, 0.2)); }],
  goettlich: [2.4, 0.75, 1, (d, r) => { B.breath(d, r, 0, 0.7, 400, 1900, 0.4, 0.9, late); B.punch(d, r, 0.6, 0.6, 90); B.drum(d, r, 0.6, 0.6, 58, 0.8); [D4, A4, F5, C6].forEach((m, i) => B.box(d, r, 0.62 + i * 0.045, m, 0.25, 1.6)); }],
  // Stufen und Erhebung
  ascend: [2.7, 0.7, 1, (d, r) => { for (let i = 0; i < 4; i++) B.fold(d, r, i * 0.13, 0.12, 0.26); B.breath(d, r, 0, 1.4, 400, 1700, 0.24); seq(d, r, 0.1, 0.13, [D4, A4, F4, D5, A5, F5, D6], B.box, 0.28, 1.6); B.drum(d, r, 0.1, 0.4); B.drum(d, r, 0.88, 0.5); }],
  rise: [2.8, 0.75, 1, (d, r) => { [0, 0.42, 0.74, 0.98].forEach((t, i) => B.drum(d, r, t, 0.5 + i * 0.09, 73.4, 0.6)); B.breath(d, r, 0.2, 2, 250, 1500, 0.34, 0.9); B.string(d, r, 1.2, D3, 0.4, 1.4); B.string(d, r, 1.22, A3, 0.34, 1.4); seq(d, r, 1.3, 0.16, [D5, C6, A5], B.box, 0.22, 1.2); }],
  riseAct: [2.4, 0.75, 1, (d, r) => { B.fold(d, r, 0, 0.32, 0.45); B.drum(d, r, 0.33, 0.8, 58, 0.9); [D3, A3, F4, C5].forEach((m, i) => B.string(d, r, 0.36 + i * 0.03, m, 0.3, 1.6)); B.box(d, r, 0.6, A5, 0.2, 1.5); }],
  riseHit: [1.2, 0.7, 1, (d, r) => { B.punch(d, r, 0, 0.7, 80); B.rustle(d, r, 0.03, 0.6, 0.36, 1500, fall); B.string(d, r, 0.1, F4, 0.32, 0.6); B.string(d, r, 0.24, A3, 0.36, 0.8); }],
  riseEnd: [2.4, 0.65, 1, (d, r) => { for (let i = 0; i < 3; i++) B.fold(d, r, i * 0.17, 0.15, 0.32, false); B.drum(d, r, 0.52, 0.6); [D4, A4, D5].forEach((m, i) => B.box(d, r, 0.55 + i * 0.09, m, 0.26, 1.6)); }],
  victory: [3.6, 0.75, 1, (d, r) => { seq(d, r, 0, 0.19, [D4, A4, F4, C5, A4, F5, C5, D6], B.box, 0.32, 1.7); seq(d, r, 0, 0.38, [D3, F3, A3, D3], B.string, 0.32, 1.2); [0, 0.76, 1.33].forEach((t) => B.drum(d, r, t, 0.5)); B.rustle(d, r, 0.9, 2.2, 0.2, 2300, fall); [D4, A4, F5].forEach((m) => B.box(d, r, 1.62, m, 0.2, 1.8)); }],
  defeat: [3.2, 0.65, 1, (d, r) => { [A4, F4, C4, D4].forEach((m, i) => B.string(d, r, i * 0.42, m, 0.36, 1.3)); B.drum(d, r, 1.26, 0.6, 58, 1); for (let i = 0; i < 3; i++) B.fold(d, r, 1.5 + i * 0.26, 0.2, 0.28 - i * 0.06, false); B.breath(d, r, 1.2, 1.8, 700, 220, 0.24, 0.9, fall); }],
  // Ereignisse
  event: [1.5, 0.55, 1, (d, r) => { B.fold(d, r, 0, 0.14, 0.32); seq(d, r, 0.16, 0.14, [C5, F5, A4], B.box, 0.3, 1.1); }],
  feast: [1.7, 0.55, 1, (d, r) => { [0, 0.18, 0.36, 0.45, 0.54, 0.72].forEach((t, i) => B.drum(d, r, t, i % 3 ? 0.28 : 0.45, 98, 0.28)); seq(d, r, 0, 0.18, [D4, A4, D5, C5, A4], B.string, 0.28, 0.6); B.rustle(d, r, 0.5, 1, 0.24, 2400, fall); }],
  fire: [1.5, 0.5, 0, (d, r) => { B.breath(d, r, 0, 0.7, 300, 900, 0.5, 0.8); B.breath(d, r, 0.4, 1, 260, 200, 0.4, 0.7, fall); B.scatter(d, r, 0.25, 1, 26, (t) => air(d, SR, t, 0.01, r, { vol: 0.5 + r() * 0.8, f0: 700 + r() * 1300, q: 1.3, env: fall, lp: 0.4 })); }],
  spot: [1.4, 0.5, 1, (d, r) => { B.fold(d, r, 0, 0.1, 0.24); seq(d, r, 0.1, 0.1, [A5, D5, D6], B.box, 0.24, 1); }],
  spotTaken: [0.9, 0.5, 1, (d, r) => { B.rustle(d, r, 0, 0.18, 0.42, 1900, fall); B.knock(d, r, 0.14, 340, 0.34); B.tine(d, r, 0.18, F4, 0.28); B.tine(d, r, 0.27, D5, 0.28); }],
  eclipse: [2.6, 0.6, 1, (d, r) => { B.breath(d, r, 0, 2.4, 1100, 220, 0.42, 0.9); B.hum(d, r, 0.2, 2.2, D4, 0.12, swell, A3); B.hum(d, r, 0.3, 2.1, A3, 0.1, swell, D3); B.fold(d, r, 0, 0.4, 0.2, false); }],
  // Epochenregeln
  gift: [1.3, 0.5, 1, (d, r) => { B.rustle(d, r, 0, 0.35, 0.36, 2000); B.fold(d, r, 0.26, 0.1, 0.24); seq(d, r, 0.36, 0.12, [F4, D5, C5], B.tine, 0.3); }],
  charter: [1.5, 0.6, 1, (d, r) => { for (let i = 0; i < 4; i++) B.breath(d, r, i * 0.11, 0.09, 1500 + r() * 500, 1900 + r() * 500, 0.26, 1.6); B.punch(d, r, 0.52, 0.65, 75); B.string(d, r, 0.6, F4, 0.3); B.string(d, r, 0.63, C5, 0.3); }],
  broadcast: [1.5, 0.5, 1, (d, r) => { B.breath(d, r, 0, 0.5, 500, 1900, 0.32, 3); B.breath(d, r, 0.4, 0.9, 1500, 1400, 0.1, 2, fall); seq(d, r, 0.16, 0.13, [F4, C5, A4], B.tine, 0.32); }],
  scandal: [1.2, 0.6, 1, (d, r) => { B.punch(d, r, 0, 0.45, 95); B.rustle(d, r, 0, 0.3, 0.4, 1800, fall); [0.3, 0.42, 0.62].forEach((t) => { B.knock(d, r, t, 700, 0.2); B.rustle(d, r, t, 0.06, 0.24, 2400, fall); }); B.string(d, r, 0.34, C4, 0.3, 0.6); B.string(d, r, 0.52, D3, 0.36, 0.7); }],
  disciple: [1.1, 0.5, 1, (d, r) => { for (let i = 0; i < 3; i++) B.punch(d, r, i * 0.12, 0.22 + i * 0.04, 140); B.tine(d, r, 0.34, D4, 0.32); B.tine(d, r, 0.45, C5, 0.32); }],
  defect: [1.2, 0.5, 1, (d, r) => { B.string(d, r, 0, C5, 0.3, 0.6); B.string(d, r, 0.13, F4, 0.32, 0.8); for (let i = 0; i < 4; i++) B.punch(d, r, 0.32 + i * 0.14, 0.24 - i * 0.045, 120); }],
  bad: [0.85, 0.5, 1, (d, r) => { B.rustle(d, r, 0, 0.16, 0.22, 1100, fall); B.string(d, r, 0, F3, 0.42, 0.5); B.string(d, r, 0.13, D3, 0.44, 0.7); }],
  // Duell
  hit: [0.5, 0.7, 0, (d, r) => { B.breath(d, r, 0, 0.09, 700, 1700, 0.4, 1, late); B.punch(d, r, 0.07, 0.75, 95); B.knock(d, r, 0.075, 260, 0.3); }],
  hurt: [0.9, 0.65, 1, (d, r) => { B.drum(d, r, 0, 0.75, 62, 0.45); B.tear(d, r, 0.02, 0.18, 0.3); B.string(d, r, 0.1, D3, 0.36, 0.6); }],
  clash: [0.5, 0.55, 1, (d, r) => { B.knock(d, r, 0, 430, 0.45); B.knock(d, r, 0.018, 580, 0.36); B.rustle(d, r, 0, 0.14, 0.3, 2000, fall); B.tine(d, r, 0.01, G4, 0.16); }],
};
const SAME = { schism: 'defect', commandment: 'charter', guard: 'clash' };
for (const k in SAME) SOUNDS[k] = SOUNDS[SAME[k]];
const BIG = new Set(['ascend', 'victory', 'defeat', 'rise', 'riseAct', 'riseEnd', 'goettlich', 'zorn', 'holy', 'eclipse']);
const DRY = new Set(['tap', 'press', 'tick', 'error', 'page']);

// Rechnet einen Effekt als Zahlenreihe (auch ohne Browser prüfbar)
export function renderSfx(name, variant = 0) {
  const [dur, vol, , fn] = SOUNDS[name], d = new Float32Array(Math.ceil((dur + 0.05) * SR));
  fn(d, makeRng([name, variant]));
  // Auf gleiche empfundene Lautstärke bringen: lautestes 50-ms-Stück (Bässe zählen weniger), Spitze begrenzt
  const w = Math.round(0.05 * SR);
  let lp = 0, sum = 0, loud = 0, peak = 0;
  for (let i = 0; i < d.length; i++) {
    lp += 0.04 * (d[i] - lp); sum += (d[i] - lp) ** 2; peak = Math.max(peak, Math.abs(d[i]));
    if (i % w === w - 1) { loud = Math.max(loud, sum); sum = 0; }
  }
  const g = vol * Math.min(0.19 / Math.sqrt(Math.max(loud, sum) / w), 0.95 / peak);
  for (let i = 0; i < d.length; i++) d[i] *= g;
  return softEdges(d, SR, 0.001, Math.min(0.12, dur * 0.3));
}

// ---------- Effekte ----------
const VOICES = 14, GAP = 0.08;

export class Sfx {
  constructor(opts = {}) {
    this.mix = opts.mix || new Mixer(opts);
    this.lastPlay = {}; this.voices = []; this.buffers = new Map(); this.turn = {};
    this.todo = Object.keys(SOUNDS).map((n) => [n, 0]);
    this.mix.listeners.push((on) => on && this.warm());
  }

  get ctx() { return this.mix.ctx; }
  get muted() { return this.mix.muted; }
  unlock() { this.mix.unlock(); }
  setMuted(m) { this.mix.setMuted(m); }

  // Rechnet Klänge nach und nach vor, damit beim Abspielen kein Bild hakt
  warm() {
    if (this.mix.given || this.warming || !this.todo.length) return;
    this.warming = setTimeout(() => {
      this.warming = null;
      if (!this.mix.awake) return;
      this.buffer(...this.todo.shift()); this.warm();
    }, 60);
    this.warming.unref?.();
  }

  buffer(name, k) {
    const id = name + k;
    if (!this.buffers.has(id)) this.buffers.set(id, makeBuffer(this.ctx, renderSfx(name, k), SR));
    return this.buffers.get(id);
  }

  // Gleiche Klänge nicht öfter als alle 80 ms, höchstens 14 zugleich; große Klänge verdrängen den ältesten
  play(name) {
    if (!SOUNDS[name] || !this.mix.running || !this.mix.settings.sfx) return false;
    const c = this.ctx, t = c.currentTime;
    if (t - (this.lastPlay[name] ?? -1) < GAP) return false;
    this.voices = this.voices.filter((v) => v.end > t);
    if (this.voices.length >= VOICES) {
      if (!BIG.has(name)) return false;
      const old = this.voices.shift();
      old.g.gain.setTargetAtTime(0, t, 0.02); old.s.stop(t + 0.15);
    }
    this.lastPlay[name] = t;
    const [dur, , tonal] = SOUNDS[name], n = dur > 1.6 ? 2 : 3;
    let k = (this.turn[name] = ((this.turn[name] ?? -1) + 1) % n);
    // Fehlt diese Abwandlung noch, klingt die erste, und die fehlende wird nebenbei gerechnet
    if (k && !this.buffers.has(name + k) && !this.mix.given) { this.todo.unshift([name, k]); this.warm(); k = 0; }
    const b = this.buffer(name, k);
    const s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner();
    s.buffer = b;
    s.playbackRate.value = tonal ? 1 + (Math.random() - 0.5) * 0.008 : 0.95 + Math.random() * 0.1;
    g.gain.value = 0.88 + Math.random() * 0.16;
    p.pan.value = BIG.has(name) || DRY.has(name) ? 0 : (Math.random() - 0.5) * 0.36;
    s.connect(g).connect(p).connect(this.mix.group.sfx);
    if (!DRY.has(name)) { const w = c.createGain(); w.gain.value = 0.22; g.connect(w).connect(this.mix.room.sfx); }
    s.start(t); s.onended = () => g.disconnect();
    this.voices.push({ s, g, end: t + b.duration / s.playbackRate.value });
    return true;
  }
}

// ---------- Alles zusammen ----------
// const klang = new Sound(); klang.unlock() bei der ersten Berührung; klang.play('build');
// klang.scene({ epoch, tier, night, rise, danger, menu, duel, motif }); klang.place({ epoch, night, water, forest, town, rain });
export class Sound {
  constructor(opts = {}) {
    this.opts = opts; this.mix = new Mixer(opts); this.sfx = new Sfx({ mix: this.mix });
    this.music = null; this.ambience = null; this.nextScene = {}; this.nextPlace = {};
    this.mix.listeners.push((on) => this.wake(on));
  }

  get ctx() { return this.mix.ctx; }
  get muted() { return this.mix.muted; }
  get settings() { return { ...this.mix.settings }; }
  setMuted(m) { this.mix.setMuted(m); }
  setSetting(name, on) { this.mix.set(name, on); }
  unlock() { this.mix.unlock(); }

  play(name) {
    const ok = this.sfx.play(name);
    if (ok && BIG.has(name)) this.music?.duck(0.45, Math.min(2, SOUNDS[name][0] * 0.6));
    return ok;
  }

  scene(s) { Object.assign(this.nextScene, s); this.music?.setScene(s); }
  place(p) { Object.assign(this.nextPlace, p); this.ambience?.setPlace(p); }

  // Musik und Umgebung laufen nur, wenn die Seite sichtbar, der Ton an und die Gruppe eingeschaltet ist
  wake(on) {
    const { mix, opts } = this, { timer, seed } = opts;
    if (on && mix.settings.music) {
      if (!this.music) { this.music = new Music(mix.ctx, mix.group.music, mix.room.music, { timer, seed }); this.music.setScene(this.nextScene); }
      this.music.start();
    } else this.music?.stop();
    if (on && mix.settings.ambience) {
      if (!this.ambience) { this.ambience = new Ambience(mix.ctx, mix.group.ambience, { timer, seed }); this.ambience.setPlace(this.nextPlace); }
      this.ambience.start();
    } else this.ambience?.stop();
  }
}
