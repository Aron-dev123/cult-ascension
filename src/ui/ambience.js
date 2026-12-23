// Umgebung: leises Bett aus gefiltertem Rauschen und winzige Ereignisse (Vögel, Grillen, Kuhglocken, Straßenbahn).
import { makeRng, loopNoise, makeBuffer, modal, air, felt, softEdges, epochKey } from './music.js';

const clamp01 = (v) => Math.max(0, Math.min(1, Number(v) || 0));
export const DEFAULT_PLACE = { epoch: 'stamm', night: 0, water: 0, forest: 0, town: 0, rain: 0 };

// Zielpegel der Flächen, reine Funktion
export function bedLevels(p) {
  const e = epochKey(p.epoch), day = 1 - p.night;
  return {
    wind: 0.5 + 0.2 * p.night - 0.25 * p.town + 0.15 * p.rain,
    wasser: 0.9 * p.water,
    blaetter: 0.5 * p.forest * (1 - p.rain * 0.4),
    regen: 0.85 * p.rain,
    menge: p.town * (0.25 + 0.55 * day) * (e === 'stamm' ? 0.7 : 1),
    stadt: e === 'neu' ? 0.15 + 0.75 * p.town : 0,
    feuer: e === 'stamm' ? p.night * (0.25 + 0.5 * p.town) : 0,
  };
}

// Mittlere Anzahl je Minute, reine Funktion
export function eventRates(p) {
  const e = epochKey(p.epoch), day = 1 - p.night, dry = 1 - 0.85 * p.rain, rural = 1 - 0.7 * p.town;
  return {
    vogel: (e === 'neu' ? 5 : 9) * day * dry * rural * (0.5 + p.forest),
    taube: (e === 'neu' ? 2 : 0.8) * day * dry,
    grille: (e === 'neu' ? 5 : 16) * p.night * dry * rural,
    eule: (e === 'neu' ? 0 : 0.9) * p.night * dry * (0.3 + p.forest),
    knistern: e === 'stamm' ? 26 * p.night * (0.4 + p.town) : 0,
    glocke: e === 'mittel' ? 5 * day * rural : 0,
    markt: e === 'mittel' ? 7 * day * p.town * dry : 0,
    klopfen: e === 'stamm' ? 4 * day * p.town : 0,
    bahn: e === 'neu' ? 1.6 * p.town * (1 - 0.6 * p.night) : 0,
    tropfen: 40 * p.rain + 5 * p.water,
  };
}

const SR = 24000;
const note = (dur, fn) => (r) => { const d = new Float32Array(Math.ceil(dur * SR)); fn(d, r); return softEdges(d, SR, 0.002, 0.04); };
// Zwitschern: Sinus mit gleitender Tonhöhe, weich ein- und ausgeblendet
function chirp(d, at, dur, f0, f1, vol, wob = 0, hz = 0) {
  const n0 = Math.round(at * SR), n = Math.min(d.length - n0, Math.round(dur * SR));
  let ph = 0;
  for (let i = 0; i < n; i++) {
    const x = i / n;
    ph += 2 * Math.PI * (f0 * (f1 / f0) ** x + wob * Math.sin(2 * Math.PI * hz * i / SR)) / SR;
    d[n0 + i] += Math.sin(ph) * vol * Math.sin(Math.PI * x) ** 2;
  }
}
// Ereignisse: [Pegel, Varianten, Klang]
export const EVENTS = {
  vogel: [0.05, 5, note(1.3, (d, r) => {
    const f = 2000 + r() * 900, n = 2 + Math.floor(r() * 4), gap = 0.11 + r() * 0.12, up = r() < 0.5;
    for (let i = 0; i < n; i++) { const g = f * (1 + (i % 2) * 0.18); chirp(d, i * gap, 0.07 + r() * 0.05, up ? g : g * 1.35, up ? g * 1.3 : g, 0.5); }
  })],
  taube: [0.05, 2, note(1.6, (d, r) => { const f = 430 + r() * 60; chirp(d, 0, 0.28, f, f * 1.04, 0.5); chirp(d, 0.36, 0.5, f * 1.16, f * 1.1, 0.6); chirp(d, 1, 0.3, f, f * 0.97, 0.45); })],
  grille: [0.018, 3, note(1.1, (d, r) => {
    const f = 3500 + r() * 500, n = 2 + Math.floor(r() * 3);
    for (let k = 0; k < n; k++) for (let i = 0; i < 4; i++) chirp(d, k * 0.3 + i * 0.034, 0.03, f, f * 0.99, 0.5);
  })],
  eule: [0.05, 2, note(1.9, (d, r) => { const f = 330 + r() * 40; chirp(d, 0, 0.45, f * 0.97, f, 0.6); chirp(d, 0.75, 0.2, f, f, 0.35); chirp(d, 1.0, 0.75, f * 1.02, f * 0.95, 0.6); })],
  knistern: [0.12, 6, note(0.25, (d, r) => { for (let i = 0; i < 1 + r() * 4; i++) air(d, SR, r() * 0.18, 0.006 + r() * 0.012, r, { vol: 0.4 + r(), f0: 700 + r() * 1300, q: 1.4, lp: 0.4, env: (x) => (1 - x) ** 2 * Math.min(1, x * 8) }); })],
  glocke: [0.042, 4, note(1.2, (d, r) => {
    const f = 520 + r() * 260;
    for (let i = 0; i < 2 + r() * 2; i++) modal(d, SR, i * (0.16 + r() * 0.12), f, [[1, 0.6, 0.5], [1.52, 0.3, 0.3], [2.43, 0.2, 0.16]], 0.5 + r() * 0.4);
  })],
  markt: [0.075, 4, note(0.9, (d, r) => {
    if (r() < 0.5) for (let i = 0; i < 2; i++) modal(d, SR, 0.05 + i * (0.18 + r() * 0.1), 260 + r() * 120, [[1, 0.8, 0.09], [2.7, 0.3, 0.05]], 0.7);
    else for (let i = 0; i < 3; i++) air(d, SR, i * 0.2, 0.18, r, { vol: 0.5, f0: 420 + r() * 300, f1: 380 + r() * 400, q: 4 });
  })],
  klopfen: [0.06, 3, note(0.8, (d, r) => { const f = 210 + r() * 90; for (let i = 0; i < 3; i++) modal(d, SR, i * 0.22 + r() * 0.02, f, [[1, 0.8, 0.12], [2.8, 0.25, 0.06]], 0.7); })],
  // Straßenbahn: Rollen kommt und geht, davor zwei gedämpfte Glockenschläge
  bahn: [0.075, 2, note(6, (d, r) => {
    air(d, SR, 0, 6, r, { vol: 0.9, f0: 170, f1: 240, q: 1.2, env: (x) => Math.sin(Math.PI * x) ** 2 });
    for (let i = 0; i < 11; i++) felt(d, SR, 1.1 + i * 0.34 + (i % 2) * -0.1, 95, r, { vol: 0.12 * Math.sin(Math.PI * (i + 1) / 12), t60: 0.12 });
    for (let i = 0; i < 2; i++) modal(d, SR, 0.9 + i * 0.32, 1046, [[1, 0.1, 0.6], [2.4, 0.03, 0.2]]);
  })],
  tropfen: [0.035, 6, note(0.16, (d, r) => { const f = 700 + r() * 900; chirp(d, 0, 0.05 + r() * 0.05, f, f * 1.5, 0.5); })],
};

// Flächen: [Pegel, Filterart, Frequenz, Güte, Hub der Frequenz, Tempo der Bewegung, Tiefe der Lautstärkeschwankung]
const BEDS = {
  wind: [0.12, 'bandpass', 420, 0.7, 170, 0.07, 0.4],
  wasser: [0.1, 'bandpass', 620, 0.5, 220, 0.19, 0.35],
  blaetter: [0.11, 'bandpass', 2300, 0.6, 500, 0.11, 0.5],
  regen: [0.145, 'bandpass', 2700, 0.4, 200, 0.05, 0.12],
  menge: [0.125, 'bandpass', 480, 1.6, 130, 2.3, 0.4],
  stadt: [0.05, 'lowpass', 260, 0.5, 40, 0.06, 0.2],
  feuer: [0.07, 'lowpass', 380, 0.6, 80, 1.7, 0.4],
};

export class Ambience {
  constructor(ctx, out, { timer = true, seed = Date.now() % 1e6 } = {}) {
    this.ctx = ctx; this.timer = timer; this.r = makeRng(seed);
    this.place = { ...DEFAULT_PLACE }; this.beds = new Map(); this.shots = new Map(); this.busy = [];
    this.bus = ctx.createGain(); this.bus.gain.value = 0; this.bus.connect(out);
    this.playing = false; this.last = 0;
  }

  setPlace(p = {}) {
    const n = { ...this.place, ...p };
    this.place = { epoch: epochKey(n.epoch), night: clamp01(n.night), water: clamp01(n.water), forest: clamp01(n.forest), town: clamp01(n.town), rain: clamp01(n.rain) };
  }

  start() {
    if (this.playing) return;
    this.playing = true; this.last = this.ctx.currentTime;
    this.noise ||= makeBuffer(this.ctx, [loopNoise(SR * 7, 'links'), loopNoise(SR * 7, 'rechts')], SR);
    this.bus.gain.cancelScheduledValues(this.last);
    this.bus.gain.setTargetAtTime(1, this.last, 0.8);
    if (this.timer) this.loop();
  }

  stop(fade = 0.3) {
    if (!this.playing) return;
    this.playing = false; clearTimeout(this.timeout);
    const t = this.ctx.currentTime;
    this.bus.gain.cancelScheduledValues(t);
    this.bus.gain.setTargetAtTime(0, t, fade / 3);
    for (const id of [...this.beds.keys()]) this.dropBed(id, t + fade * 2);
    this.busy = [];
  }

  loop() {
    if (!this.playing) return;
    this.tick();
    this.timeout = setTimeout(() => this.loop(), 400);
  }

  tick() {
    const t = this.ctx.currentTime, dt = Math.min(1, t - this.last), lv = bedLevels(this.place);
    this.last = t;
    for (const id in BEDS) {
      const v = Math.max(0, lv[id]);
      let b = this.beds.get(id);
      if (v > 0.02) {
        if (!b) b = this.addBed(id, t);
        if (Math.abs(b.v - v) > 0.01) { b.v = v; b.out.gain.setTargetAtTime(v * BEDS[id][0], t, 1.4); }
        b.idle = 0;
      } else if (b) {
        if (b.v) { b.v = 0; b.out.gain.setTargetAtTime(0, t, 1.2); }
        if ((b.idle += dt) > 8) this.dropBed(id, t);
      }
    }
    this.busy = this.busy.filter((e) => e > t);
    const rates = eventRates(this.place);
    for (const id in rates) if (this.busy.length < 10 && this.r() < rates[id] * dt / 60) this.shot(id, t + this.r() * 0.3);
  }

  // Bett: Rauschschleife → Filter mit langsamer Bewegung → Lautstärke mit Böen
  addBed(id, t) {
    const c = this.ctx, [, type, hz, q, sweep, rate, depth] = BEDS[id];
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), out = c.createGain();
    s.buffer = this.noise; s.loop = true; s.playbackRate.value = 0.9 + this.r() * 0.2;
    f.type = type; f.frequency.value = hz; f.Q.value = q;
    const lfo = [rate, rate * 0.37].map((h, i) => {
      const o = c.createOscillator(), a = c.createGain(), b = c.createGain();
      o.frequency.value = h * (0.9 + this.r() * 0.2); a.gain.value = sweep * (i ? 0.6 : 0.4); b.gain.value = depth * (i ? 0.6 : 0.4);
      o.connect(a).connect(f.frequency); o.connect(b).connect(g.gain); o.start(t);
      return o;
    });
    out.gain.value = 0;
    s.connect(f).connect(g).connect(out).connect(this.bus);
    s.start(t, this.r() * 6);
    const b = { src: [s, ...lfo], out, v: 0, idle: 0 };
    this.beds.set(id, b);
    return b;
  }

  dropBed(id, at) {
    const b = this.beds.get(id);
    for (const s of b.src) s.stop(at);
    b.src[0].onended = () => b.out.disconnect();
    this.beds.delete(id);
  }

  shot(id, at) {
    const [vol, variants, make] = EVENTS[id], c = this.ctx, k = id + Math.floor(this.r() * variants);
    let b = this.shots.get(k);
    if (!b) this.shots.set(k, (b = makeBuffer(c, make(makeRng(k)), SR)));
    const s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner();
    s.buffer = b; s.playbackRate.value = 0.94 + this.r() * 0.12;
    g.gain.value = vol * (0.35 + this.r() * 0.65); p.pan.value = this.r() * 1.5 - 0.75;
    s.connect(g).connect(p).connect(this.bus); s.start(at); s.onended = () => p.disconnect();
    this.busy.push(at + b.duration / s.playbackRate.value);
  }
}
