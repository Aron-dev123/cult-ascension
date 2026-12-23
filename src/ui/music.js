// Erzeugte Musik: endlos, je Epoche eigene Skala, eigenes Tempo, eigene Instrumente.
// Oben reine Funktionen (Zufall, Klangfarben, Motive, Komponist), unten die Klasse Music, die plant und spielt.
// Alle Epochen und Effekte teilen die Töne D F G A C, damit Effekte immer zur Musik passen.

// ---------- Zufall ----------
export function hashSeed(v) {
  const s = typeof v === 'string' ? v : JSON.stringify(v ?? 0);
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
export function makeRng(seed) {
  let a = hashSeed(seed);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pick = (r, list) => list[Math.floor(r() * list.length)];
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const midiHz = (m) => 440 * 2 ** ((m - 69) / 12);

// ---------- Rauschen und Klangkörper (reine Rechnung, ohne Web Audio) ----------
// Rauschen, dessen Ende nahtlos in den Anfang übergeht. tilt 0 = weiß, 1 = rosa/braun gemischt.
export function loopNoise(len, seed, tilt = 1) {
  const r = makeRng(seed), fade = Math.min(4096, len >> 2), raw = new Float32Array(len + fade);
  let b0 = 0, b1 = 0, b2 = 0;
  for (let i = -8000; i < raw.length; i++) {
    const w = r() * 2 - 1;
    b0 = 0.997 * b0 + w * 0.029591; b1 = 0.985 * b1 + w * 0.032534; b2 = 0.95 * b2 + w * 0.048056;
    if (i >= 0) raw[i] = tilt ? (b0 + b1 + b2 + w * 0.05) * 1.6 : w * 0.5;
  }
  const out = raw.slice(0, len);
  for (let i = 0; i < fade; i++) {
    const x = i / fade;
    out[i] = raw[i] * Math.sqrt(x) + raw[len + i] * Math.sqrt(1 - x);
  }
  return out;
}

// Weicher An- und Auslauf, damit kein Puffer mit einem Knack beginnt oder endet
export function softEdges(d, sr, a = 0.0015, z = 0.03) {
  const na = Math.max(1, Math.round(a * sr)), nz = Math.min(d.length, Math.round(z * sr));
  for (let i = 0; i < na && i < d.length; i++) d[i] *= i / na;
  for (let i = 0; i < nz; i++) d[d.length - 1 - i] *= i / nz;
  return d;
}

// Summe gedämpfter Eigenschwingungen: Zungen, Stäbe, Holz. parts: [Verhältnis, Stärke, Abklingzeit bis −60 dB]
export function modal(d, sr, at, f, parts, vol = 1) {
  const n0 = Math.round(at * sr);
  for (const [ratio, amp, t60] of parts) {
    const w = 2 * Math.PI * f * ratio / sr;
    if (w > 2.6) continue;
    const q = 10 ** (-3 / (t60 * sr)), c = 2 * q * Math.cos(w), q2 = q * q;
    let y1 = 0, y2 = -Math.sin(w) / q;
    const end = Math.min(d.length, n0 + Math.ceil(t60 * 1.15 * sr));
    for (let i = n0; i < end; i++) {
      const y = c * y1 - q2 * y2;
      y2 = y1; y1 = y;
      d[i] += y * amp * vol * Math.min(1, (i - n0) / (0.0012 * sr));
    }
  }
}

// Gezupfte Saite (Karplus-Strong). Gibt die wirklich klingende Frequenz zurück.
export function pluck(d, sr, at, f, r, { vol = 1, t60 = 1.6, bright = 0.45, pos = 0.23 } = {}) {
  const s = 0.5, N = Math.max(8, Math.round(sr / f - s)), n0 = Math.round(at * sr);
  const line = new Float32Array(N);
  let lp = 0, sum = 0;
  for (let k = 0; k < 2; k++) for (let i = 0; i < N; i++) { lp += bright * ((r() * 2 - 1) - lp); line[i] = lp; }
  const comb = Math.max(1, Math.round(N * pos)), src = line.slice();
  for (let i = 0; i < N; i++) { line[i] = src[i] - src[(i - comb + N) % N]; sum += line[i]; }
  let e = 0;
  for (let i = 0; i < N; i++) { line[i] -= sum / N; e += line[i] ** 2; }
  const norm = 0.34 / Math.sqrt(e / N || 1), loss = 10 ** (-3 * (N / sr) / t60);
  const end = Math.min(d.length, n0 + Math.ceil(t60 * 1.1 * sr));
  let p = 0, body = 0;
  for (let i = n0; i < end; i++) {
    const nx = p + 1 === N ? 0 : p + 1, y = line[p];
    line[p] = loss * (line[p] * (1 - s) + line[nx] * s);
    p = nx;
    body += 0.35 * (y - body);
    d[i] += (y * 0.45 + body * 0.75) * norm * vol * Math.min(1, (i - n0) / (0.002 * sr));
  }
  return sr / (N + s);
}

// Filztrommel: fallender Sinus mit dumpfem Anschlag
export function felt(d, sr, at, f, r, { vol = 1, t60 = 0.55, drop = 0.7, skin = 0.25 } = {}) {
  const n0 = Math.round(at * sr), end = Math.min(d.length, n0 + Math.ceil(t60 * 1.1 * sr));
  let ph = 0, lp = 0, lp2 = 0;
  for (let i = n0; i < end; i++) {
    const t = (i - n0) / sr;
    ph += 2 * Math.PI * f * (1 + drop * Math.exp(-t / 0.028)) / sr;
    lp += 0.09 * ((r() * 2 - 1) - lp); lp2 += 0.09 * (lp - lp2);
    d[i] += vol * Math.min(1, t / 0.004) * (Math.sin(ph) * 10 ** (-3 * t / t60) + lp2 * 6 * skin * Math.exp(-t / 0.03));
  }
}

// Gefiltertes Rauschen mit Hüllkurve env(0..1) und gleitender Mitte f0→f1 (Zustandsfilter)
export function air(d, sr, at, dur, r, { vol = 1, f0 = 1000, f1 = f0, q = 1, env = (x) => Math.sin(Math.PI * x), grain = 0, lp = 0 } = {}) {
  const n0 = Math.round(at * sr), n = Math.min(d.length - n0, Math.round(dur * sr));
  let low = 0, band = 0, g = 1, gT = 1, sm = 0;
  for (let i = 0; i < n; i++) {
    const x = i / n;
    if (grain && r() < grain / sr) gT = r() ** 2 * 2.2;     // Körnung: Papier knistert, Luft rauscht gleichmäßig
    g += (gT - g) * 0.05;
    const f = 2 * Math.sin(Math.PI * Math.min(0.16, f0 * (f1 / f0) ** x / sr));
    const w = r() * 2 - 1;
    low += f * band; band += f * (w - low - band / q);
    sm = lp ? sm + lp * (band - sm) : band;
    d[n0 + i] += sm * vol * env(x) * (grain ? g : 1);
  }
}

// ---------- Instrumente ----------
// kind 'buf': einmal je Tonlage gerechnet, dann per Abspieltempo gestimmt. kind 'osc': gehaltener Ton aus Oszillatoren.
// gain = Lautstärke im Mix, pan −1..1, send = Hallanteil
const TINE = [[1, 1, 1.5], [2, 0.07, 0.7], [5.95, 0.1, 0.16], [9.1, 0.04, 0.06]];
const COMB = [[1, 0.9, 2.3], [2, 0.12, 1.2], [3.01, 0.05, 0.6], [6.27, 0.07, 0.14]];
const BAR = [[1, 1, 0.42], [3.98, 0.16, 0.13], [9.6, 0.05, 0.05]];
const tone = (parts, dur, knock = 0) => (sr, f, r) => {
  const d = new Float32Array(Math.ceil(dur * sr));
  modal(d, sr, 0, f, parts, 0.6);
  if (knock) air(d, sr, 0, 0.03, r, { vol: knock, f0: 700, f1: 380, q: 0.9, env: (x) => (1 - x) ** 2 });
  return { d, f };
};
const string = (dur, o) => (sr, f, r) => { const d = new Float32Array(Math.ceil(dur * sr)); return { f: pluck(d, sr, 0, f, r, o), d }; };
const swish = (dur, o) => (sr, f, r) => { const d = new Float32Array(Math.ceil(dur * sr)); air(d, sr, 0, dur, r, o); return { d, f }; };
const drum = (hz, o) => (sr, f, r) => { const d = new Float32Array(Math.ceil(0.7 * sr)); felt(d, sr, 0, hz, r, { vol: 0.7, ...o }); return { d, f }; };

export const INSTRUMENTS = {
  // Stammeszeit
  kalimba: { kind: 'buf', render: tone(TINE, 1.6, 0.35), gain: 0.39, pan: -0.12, send: 0.3 },
  kalimbaTief: { kind: 'buf', render: tone(TINE, 1.6, 0.25), gain: 0.22, pan: 0.2, send: 0.2 },
  holz: { kind: 'buf', render: tone(BAR, 0.5, 0.3), gain: 0.52, pan: 0.32, send: 0.25 },
  trommel: { kind: 'buf', fixed: true, render: drum(73.4, {}), gain: 0.52, pan: 0, send: 0.12 },
  rassel: { kind: 'buf', fixed: true, render: swish(0.09, { vol: 0.5, f0: 3300, f1: 2500, q: 0.8, env: (x) => Math.min(1, x * 6) * (1 - x) ** 2 }), gain: 0.3, pan: -0.35, send: 0.1 },
  floete: { kind: 'osc', wave: [1, 0.12, 0.05], attack: 0.09, release: 0.22, breath: 0.5, vibrato: 7, gain: 0.068, pan: 0.18, send: 0.5 },
  atem: { kind: 'osc', wave: [1, 0.2, 0.06], attack: 0.9, release: 1.5, breath: 0.35, spread: 5, gain: 0.02, pan: 0, send: 0.4 },
  // Mittelalter
  spieluhr: { kind: 'buf', render: tone(COMB, 2.4, 0.12), gain: 0.32, pan: -0.15, send: 0.35 },
  laute: { kind: 'buf', render: string(1.9, { t60: 1.7, bright: 0.4 }), gain: 0.38, pan: 0.22, send: 0.22 },
  lauteTief: { kind: 'buf', render: string(2.2, { t60: 2, bright: 0.25, pos: 0.35 }), gain: 0.32, pan: 0.05, send: 0.15 },
  blockfloete: { kind: 'osc', wave: [1, 0.05, 0.09], attack: 0.06, release: 0.16, breath: 0.35, vibrato: 5, gain: 0.059, pan: 0.25, send: 0.5 },
  leier: { kind: 'osc', wave: [1, 0.35, 0.2, 0.1, 0.05], attack: 0.7, release: 1.2, spread: 4, gain: 0.027, pan: -0.05, send: 0.3 },
  tambour: { kind: 'buf', fixed: true, render: drum(87.3, { t60: 0.4, skin: 0.5 }), gain: 0.45, pan: 0, send: 0.2 },
  schelle: { kind: 'buf', fixed: true, render: swish(0.12, { vol: 0.4, f0: 3800, f1: 3400, q: 2, env: (x) => Math.min(1, x * 8) * (1 - x) ** 3 }), gain: 0.25, pan: 0.38, send: 0.2 },
  // Neuzeit
  epiano: {
    kind: 'buf', gain: 0.35, pan: -0.1, send: 0.25,
    render: (sr, f) => {
      const d = new Float32Array(Math.ceil(2.2 * sr)), w = 2 * Math.PI * f / sr;
      for (let i = 0; i < d.length; i++) {
        const t = i / sr, m = Math.sin(w * i);
        d[i] = Math.sin(w * i + m * (0.9 * Math.exp(-t / 0.22) + 0.15)) * Math.exp(-t / 0.55) * 0.6 * Math.min(1, t / 0.004);
      }
      modal(d, sr, 0, f, [[7.02, 0.05, 0.12]], 1);
      return { d, f };
    },
  },
  akkorde: { kind: 'buf', alias: 'epiano', gain: 0.14, pan: 0.16, send: 0.3 },
  bass: { kind: 'buf', render: tone([[1, 1, 1.1], [2, 0.42, 0.6], [3, 0.2, 0.35], [4, 0.07, 0.2]], 1.2), gain: 0.41, pan: 0, send: 0.03 },
  daempfer: { kind: 'buf', render: string(0.9, { t60: 0.6, bright: 0.3, pos: 0.12 }), gain: 0.52, pan: 0.28, send: 0.3 },
  besen: { kind: 'buf', fixed: true, render: swish(0.24, { vol: 0.35, f0: 2300, f1: 2900, q: 0.6, env: (x) => Math.sin(Math.PI * x ** 0.55) ** 2 }), gain: 0.33, pan: -0.2, send: 0.12 },
  besenKurz: { kind: 'buf', fixed: true, render: swish(0.07, { vol: 0.35, f0: 3300, q: 0.7, env: (x) => Math.min(1, x * 5) * (1 - x) ** 2 }), gain: 0.48, pan: 0.25, send: 0.08 },
  puls: { kind: 'buf', fixed: true, render: drum(58.3, { t60: 0.35, skin: 0.12 }), gain: 0.56, pan: 0, send: 0.04 },
  flaeche: { kind: 'osc', wave: [1, 0.25, 0.12, 0.04], attack: 0.8, release: 1.4, spread: 6, gain: 0.021, pan: 0, send: 0.35 },
};

// ---------- Epochen ----------
// Tonklassen 0 = C. Akkorde: Grundton zuerst, alle Töne liegen in der Skala.
const C = {
  Dm: [2, 5, 9], F: [5, 9, 0], C: [0, 4, 7], Am: [9, 0, 4], Gs: [7, 0, 2], G: [7, 11, 2], Em: [4, 7, 11],
  Eb: [3, 7, 10, 2], Gm: [7, 10, 2, 5], Bb: [10, 2, 5, 9], Cm: [0, 3, 7, 10], Dm7: [2, 5, 9, 0], F9: [5, 9, 0, 7],
};
const prog = (s) => s.split(' ').map((k) => C[k]);
export const ERAS = {
  stamm: {
    bpm: 80, beats: 4, swing: 0.54, scale: [0, 2, 4, 5, 7, 9], wobble: 0,
    progs: {
      a: ['Dm Dm C Dm F C Am Dm', 'Dm F Gs Dm Dm F C C', 'F C Dm Dm F Am Gs Dm'].map(prog),
      b: ['Am Am F F C C Dm Dm', 'F F Gs Gs C C Am Dm', 'C Am F Dm C Gs Am Am'].map(prog),
      dark: ['Dm Dm Am Am Dm Gs Am Dm', 'Dm Am Dm Am F Am Gs Am'].map(prog),
      rise: ['Dm F C Gs Dm F Am C', 'Dm Dm F F Gs Gs Am C'].map(prog),
    },
    voices: {
      lead: ['kalimba', 60, 88, 72], answer: ['floete', 62, 82, 71], comp: ['kalimbaTief', 45, 64], pad: ['atem', 50, 65],
      bass: null, ost: ['holz', 57, 74], counter: ['floete', 60, 76],
    },
    drum: 'trommel', perc: ['rassel', 'rassel'],
    comp: [[[0, 'r'], [2.5, 'c']], [[0, 'r'], [1.5, 'c'], [3, 'c']], [[0, 'r'], [1.5, 'c'], [2.5, 'r'], [3.5, 'c']]],
    beat: [[], [[0, 0.8]], [[0, 0.9], [2.5, 0.55]], [[0, 1], [1.5, 0.45], [2.5, 0.7]], [[0, 1], [0.5, 0.45], [2, 0.8], [2.5, 0.45], [3.5, 0.5]]],
    shake: [[], [[1, 0.6], [3, 0.7]], [[0.5, 0.4], [1, 0.8], [1.5, 0.4], [2.5, 0.4], [3, 0.8], [3.5, 0.5]]],
  },
  mittel: {
    bpm: 98, beats: 3, swing: 0.5, scale: [0, 2, 4, 5, 7, 9, 11], wobble: 0,
    progs: {
      a: ['F G F C F G Em F', 'F F G G Am Dm G F', 'F C G F Dm G C F'].map(prog),
      b: ['Am Em F C Dm G C C', 'Dm G Em Am F G C C', 'C G Am Em F C G G'].map(prog),
      dark: ['Dm Am Dm Em Dm Am G Am', 'Am Em Am F Dm Am Em Am'].map(prog),
      rise: ['F G Am C F G Dm G', 'Dm F G Am F G C G'].map(prog),
    },
    voices: {
      lead: ['spieluhr', 65, 93, 77], answer: ['blockfloete', 65, 84, 74], comp: ['laute', 52, 72], pad: ['leier', 48, 62],
      bass: ['lauteTief', 40, 52], ost: ['laute', 60, 77], counter: ['blockfloete', 62, 79],
    },
    drum: 'tambour', perc: ['schelle', 'schelle'],
    comp: [[[1, 'c']], [[1, 'c'], [2, 'c']], [[0.5, 'a'], [1, 'a'], [1.5, 'a'], [2, 'a'], [2.5, 'a']]],
    beat: [[], [[0, 0.6]], [[0, 0.8], [2, 0.4]], [[0, 0.9], [1.5, 0.4], [2, 0.5]], [[0, 1], [1, 0.5], [1.5, 0.45], [2, 0.7]]],
    shake: [[], [[1, 0.5]], [[1, 0.7], [2, 0.6]]],
  },
  neu: {
    bpm: 84, beats: 4, swing: 0.59, scale: [0, 2, 3, 5, 7, 9, 10], wobble: 1,
    progs: {
      a: ['Eb Dm7 Gm Gm Eb F9 Bb Bb', 'Bb Gm Eb F9 Bb Gm Cm F9', 'Gm Cm F9 Bb Eb Cm Dm7 Gm'].map(prog),
      b: ['Cm Dm7 Eb F9 Cm Dm7 Gm Gm', 'Eb Eb Bb Bb Cm Cm F9 F9'].map(prog),
      dark: ['Gm Gm Cm Gm Eb Dm7 Cm Dm7', 'Gm Dm7 Gm Dm7 Cm Gm Eb Dm7'].map(prog),
      rise: ['Gm Bb Cm Eb Gm Bb F9 F9', 'Eb F9 Gm Bb Eb F9 Cm F9'].map(prog),
    },
    voices: {
      lead: ['epiano', 62, 88, 74], answer: ['daempfer', 58, 82, 70], comp: ['akkorde', 53, 69], pad: ['flaeche', 50, 65],
      bass: ['bass', 34, 46], ost: ['daempfer', 58, 75], counter: ['epiano', 58, 74],
    },
    drum: 'puls', perc: ['besen', 'besenKurz'],
    comp: [[[0, 'c']], [[0, 'c'], [2.5, 'c']], [[0, 'c'], [1.5, 'c'], [3, 'c']]],
    beat: [[], [[0, 0.7]], [[0, 0.8], [2.5, 0.5]], [[0, 0.9], [1.5, 0.4], [2, 0.7]], [[0, 1], [1, 0.6], [2, 0.9], [3, 0.6], [3.5, 0.5]]],
    shake: [[], [[1, 0.8], [3, 0.9]], [[0.5, 0.4], [1, 0.9], [1.5, 0.35], [2.5, 0.4], [3, 1], [3.5, 0.45]]],
  },
};
const ALIAS = { mittelalter: 'mittel', neuzeit: 'neu', stammeszeit: 'stamm' };
export const epochKey = (e) => (ERAS[e] ? e : ALIAS[e] || 'stamm');

// ---------- Motive ----------
// Ein Motiv ist eine Liste von 4–7 Skalenstufen (0 = Ankerton). Immer mit mindestens einem großen Sprung,
// danach geht es in die Gegenrichtung zurück; das letzte Ziel ist ein ruhiger Ton.
export function motifFromSeed(seed, len) {
  const r = makeRng(['motiv', seed]);
  const n = clamp(len || 4 + Math.floor(r() * 4), 4, 7), d = [pick(r, [0, 0, 2, 4])];
  const leap = 1 + Math.floor(r() * (n - 2));
  for (let i = 1; i < n; i++) {
    const last = d[i - 1], came = i > 1 ? last - d[i - 2] : 0;
    let s;
    if (i === leap) s = pick(r, [5, 5, 6, 7]) * (last > 3 || r() < 0.3 ? -1 : 1);
    else if (Math.abs(came) >= 5) s = -Math.sign(came) * pick(r, [1, 2, 2, 3]);
    else s = pick(r, [-3, -2, -1, 1, 2, 3, 4]);
    if (last + s > 9 || last + s < -4) s = -s;
    d.push(last + s);
  }
  const end = d[n - 1];
  d[n - 1] = [-3, 0, 2, 4, 7].reduce((a, b) => (Math.abs(b - end) < Math.abs(a - end) ? b : a));
  if (d[n - 1] === d[n - 2]) d[n - 1] += d[n - 1] > 0 ? -2 : 2;
  return d;
}
// Leitmotiv eines Kults: gleiches Zeichen, gleiche Melodie
export const motifFromSigil = (s, seed = 0) => motifFromSeed([s?.shape ?? '', s?.rays ?? 0, s?.ring ?? 0, Math.round((s?.rot ?? 0) * 100), seed]);

export function cleanMotif(m) {
  if (!Array.isArray(m)) return null;
  const d = m.map(Number).filter(Number.isFinite).map((x) => clamp(Math.round(x), -7, 12)).slice(0, 7);
  return d.length >= 4 ? d : null;
}

// Rhythmen für zwei Takte, in Schlägen; der Rest ist Pause
const RHYTHM = {
  4: {
    4: [[1.5, 0.5, 1, 2.5], [1, 1, 1.5, 2.5], [0.5, 1.5, 2, 2]],
    5: [[1, 0.5, 0.5, 1, 3], [1.5, 0.5, 1.5, 0.5, 2.5], [0.5, 0.5, 1, 1.5, 3]],
    6: [[1, 0.5, 0.5, 1.5, 0.5, 2.5], [0.5, 0.5, 1, 1, 1, 2.5], [1.5, 0.5, 1, 0.5, 0.5, 2.5]],
    7: [[0.5, 0.5, 1, 0.5, 0.5, 1, 2.5], [1, 0.5, 0.5, 1, 0.5, 0.5, 2.5], [1.5, 0.5, 0.5, 0.5, 1, 0.5, 2]],
  },
  3: {
    4: [[1, 1, 1, 2], [2, 1, 1, 1.5], [1.5, 0.5, 1, 2]],
    5: [[1, 0.5, 0.5, 1, 2], [1.5, 0.5, 1, 1, 1.5], [1, 1, 1, 0.5, 1.5]],
    6: [[0.5, 0.5, 1, 1, 1, 1.5], [1, 0.5, 0.5, 1, 1, 1.5], [1.5, 0.5, 1, 0.5, 0.5, 1.5]],
    7: [[0.5, 0.5, 1, 0.5, 0.5, 1, 1.5], [1, 0.5, 0.5, 1, 0.5, 0.5, 1.5], [0.5, 0.5, 0.5, 0.5, 1, 1, 1.5]],
  },
};
export const rhythmFor = (n, beats, seed) => pick(makeRng(['rhythmus', seed]), RHYTHM[beats][clamp(n, 4, 7)]);

// Verarbeitungen: erkennbar bleiben, aber nie zweimal dasselbe
export const VARY = {
  gleich: (p) => p,
  antwort: (p) => ({ ...p, deg: p.deg.map((d, i) => (i >= p.deg.length - 2 ? d - 2 : d)) }),
  spiegel: (p) => ({ ...p, deg: p.deg.map((d) => 2 * p.deg[0] - d + 2) }),
  hoeher: (p) => ({ ...p, deg: p.deg.map((d) => d + 2) }),
  sprung: (p) => { const k = 1 + (p.deg.length >> 1) % (p.deg.length - 1); return { ...p, deg: p.deg.map((d, i) => (i === k ? d + (d > 3 ? -5 : 5) : d)) }; },
  rueckwaerts: (p) => ({ ...p, deg: p.deg.slice().reverse() }),
  rest: (p) => ({ ...p, deg: p.deg.slice(-3), rhy: p.rhy.slice(-3), off: 1 }),
  kopf: (p) => ({ ...p, deg: p.deg.slice(0, 3), rhy: [p.rhy[0], p.rhy[1], 2] }),
};

const inPcs = (m, pcs) => pcs.includes(((m % 12) + 12) % 12);
const tonesIn = (pcs, lo, hi) => { const o = []; for (let m = lo; m <= hi; m++) if (inPcs(m, pcs)) o.push(m); return o; };
const nearest = (list, m, dir = 0) => list.reduce((a, b) => (Math.abs(b - m) - 0.1 * Math.sign(b - m) * dir < Math.abs(a - m) - 0.1 * Math.sign(a - m) * dir ? b : a));

// Setzt ein Motiv über zwei Takte Harmonie: lange Töne sind immer Akkordtöne, kurze immer Skalentöne
export function realize(phrase, scale, chords, beats, [, lo, hi, center]) {
  const notes = [], all = tonesIn(scale, lo, hi);
  const k0 = all.indexOf(nearest(tonesIn(chords[0], lo, hi), center));
  let b = phrase.off || 0, prev = null;
  phrase.deg.forEach((deg, i) => {
    let len = phrase.rhy[i];
    const bar = Math.floor(b / beats);
    if (bar >= chords.length) return;
    const chord = chords[bar], oct = scale.length;
    let k = k0 + deg;
    while (k >= all.length) k -= oct;
    while (k < 0) k += oct;
    let m = all[clamp(k, 0, all.length - 1)];
    const long = len >= 1 || i === phrase.deg.length - 1, tones = tonesIn(chord, lo, hi);
    const dir = prev === null ? 0 : Math.sign(deg - phrase.deg[i - 1]);
    if (long) {
      m = nearest(tones, m, dir);
      if (m === prev && dir) m = (dir > 0 ? tones.find((x) => x > prev) : tones.filter((x) => x < prev).pop()) ?? m;
    }
    const barEnd = (bar + 1) * beats;
    if (b + len > barEnd && !(chords[bar + 1] && inPcs(m, chords[bar + 1]))) len = Math.max(0.5, barEnd - b);
    notes.push({ beat: b, len, midi: m });
    prev = m; b += phrase.rhy[i];
  });
  return notes;
}

// ---------- Komponist ----------
// Formen aus 8-Takt-Teilen: A Leitmotiv, B zweites Motiv, C Verarbeitung, R Atempause
const FORMS = ['A A B A R C A B', 'A B A C R A B A', 'A A C A B R B A'].map((s) => s.split(' '));
const PLAN = {
  A: [['gleich', 'antwort', 'gleich', 'spiegel'], ['gleich', 'antwort', 'hoeher', 'antwort'], ['gleich', 'rest', 'sprung', 'antwort']],
  B: [['gleich', 'hoeher', 'gleich', 'antwort'], ['gleich', 'spiegel', 'sprung', 'antwort']],
  C: [['spiegel', 'kopf', 'rueckwaerts', 'antwort'], ['kopf', 'hoeher', 'kopf', 'spiegel'], ['sprung', 'rest', 'spiegel', 'gleich']],
  R: [['rest', 'rest', 'kopf', 'rest']],
  menu: [['gleich', 'rest', 'antwort', 'rest'], ['gleich', 'rest', 'hoeher', 'rest']],
  duel: [['kopf', 'rest', 'sprung', 'kopf'], ['kopf', 'spiegel', 'rest', 'kopf']],
};
export const DEFAULT_SCENE = { epoch: 'stamm', tier: 0, night: 0, rise: null, danger: 0, menu: false, duel: false, motif: null };

export class Composer {
  constructor(epoch, seed = 1, motif = null) {
    this.epoch = epochKey(epoch); this.era = ERAS[this.epoch];
    this.seed = seed; this.r = makeRng(['musik', this.epoch, seed]);
    this.setMotif(motif);
    this.cycle = -1; this.pos = 99; this.count = 0; this.sec = null; this.bar8 = 8;
  }

  setMotif(m) {
    const d = cleanMotif(m) || motifFromSeed(this.seed);
    this.motif = { deg: d, rhy: rhythmFor(d.length, this.era.beats, d) };
  }

  newSection(sc) {
    const r = this.r, era = this.era;
    let kind = sc.duel ? 'duel' : sc.menu ? 'menu' : null;
    if (!kind) {
      if (++this.pos >= 8) {
        this.pos = 0; this.cycle++; this.form = this.cycle ? pick(r, FORMS) : FORMS[0];
        const d = motifFromSeed([this.seed, 'neben', this.cycle]);
        this.side = { deg: d, rhy: rhythmFor(d.length, era.beats, d) };
      }
      kind = this.form[this.pos];
      if (sc.rise !== null && kind === 'R') kind = 'A';     // während der Erhebung gibt es keine Atempause
    }
    const mood = sc.duel || sc.danger > 0.55 ? 'dark' : sc.rise !== null ? 'rise' : kind === 'B' || kind === 'C' ? 'b' : 'a';
    let progs = era.progs[mood].filter((p) => p !== this.sec?.chords);
    if (!progs.length) progs = era.progs[mood];
    const base = kind === 'B' ? this.side : this.motif;
    const alt = kind !== 'A' && r() < 0.5 ? { ...base, rhy: rhythmFor(base.deg.length, era.beats, r()) } : base;
    const plan = pick(r, PLAN[kind]);
    this.sec = {
      kind, chords: pick(r, progs), phrases: plan.map((v, i) => VARY[v](i === 0 ? base : alt)),
      need: kind === 'R' ? [0.95, 0.2, 0.95, 0.4] : kind === 'menu' ? [0, 0.5, 0.2, 0.95] : pick(r, [[0, 0.45, 0.2, 0.55], [0, 0.6, 0.1, 0.4]]),
      swap: kind === 'C' || r() < 0.25, comp: Math.floor(r() * 3), arp: pick(r, [[0, 1, 2, 3, 2, 1], [0, 2, 1, 3, 1, 2], [0, 3, 2, 1, 2, 3]]),
      ost: pick(r, [[1, 0, 0, 1, 0, 0, 1, 0], [1, 0, 1, 1, 0, 1, 0, 1], [1, 0, 0, 1, 0, 1, 0, 0]]), notes: [],
    };
    this.bar8 = 0; this.count++;
  }

  // Nächster Takt: { bpm, beats, dur, chord, section, bar, events: [{ t, dur, beat, len, midi, vel, inst, role, long }] }, Zeiten in Sekunden
  next(scene) {
    const sc = { ...DEFAULT_SCENE, ...scene }, era = this.era, r = this.r, beats = era.beats;
    const mode = sc.duel ? 'duel' : sc.menu ? 'menu' : 'spiel';
    const cut = this.mode && this.mode !== mode && this.bar8 < 8;
    if (this.bar8 >= 8 || this.mode !== mode) { this.mode = mode; this.newSection(sc); }
    const S = this.sec, i = this.bar8++, chord = S.chords[i], tier = sc.menu ? 0 : clamp(sc.tier | 0, 0, 3);
    const rising = sc.rise !== null, rise = clamp(sc.rise ?? 0, 0, 100), act = rising ? (rise >= 66 ? 2 : rise >= 33 ? 1 : 0) : -1;
    const night = clamp(sc.night, 0, 1), quiet = S.kind === 'R';
    const bpm = era.bpm * (sc.duel ? 1.12 : 1) * (1 + rise * 0.0009) * (1 - night * 0.05) * (sc.menu ? 0.9 : 1);
    const spb = 60 / bpm, dur = beats * spb, ev = [];
    // Schwung: Achtel auf der „und" kommen etwas später
    const time = (b) => { const f = b % 1; return (f === 0.5 ? b - 0.5 + era.swing : b) * spb; };
    const add = (role, inst, beat, len, midi, vel, loose = 0.008) => {
      if (vel < 0.04) return;
      const t = Math.max(0, time(beat) + (r() - 0.5) * 2 * loose);
      ev.push({ t, dur: len * spb, beat, len, midi, vel: vel * (0.9 + r() * 0.2), inst, role, long: len >= 1 });
    };
    const V = era.voices;

    // Fläche: immer da, trägt durch jede Pause
    const [pi, plo, phi] = V.pad, pads = tonesIn(chord, plo, phi);
    const same = i > 0 && S.chords[i - 1] === chord;
    if (!same) {
      let n = 1; while (S.chords[i + n] === chord && i + n < 8) n++;
      const root = pads.find((m) => m % 12 === chord[0]) ?? pads[0], set = [root, nearest(pads.filter((m) => m !== root), root + 7)];
      if (night > 0.5 || tier >= 2 || rising) set.push(nearest(pads.filter((m) => !set.includes(m)), root + 12));
      for (const m of set) add('pad', pi, 0, beats * n, m, (0.62 + night * 0.35 + (rising ? 0.2 : 0)) * (sc.duel ? 0.7 : 1), 0);
    }

    // Melodie: Ruf in Takt 1–2, Antwort in 3–4, und noch einmal
    const den = sc.menu ? 0.4 : clamp(0.32 + tier * 0.13 + (rising ? 0.25 : 0) + (sc.duel ? 0.3 : 0) - night * 0.12 + sc.danger * 0.05, 0.15, 1);
    const ph = i >> 1;
    if (i % 2 === 0) {
      S.notes = [];
      if (den >= S.need[ph]) {
        const reply = (ph % 2 === 1) !== S.swap && (tier >= 1 || rising || night > 0.6) && !sc.menu;
        const v = reply ? V.answer : V.lead, low = night > 0.5 || sc.danger > 0.6 ? -5 : 0;
        const reg = [v[0], v[1], v[2], v[3] + low + (ph === 2 && !low ? 3 : 0)];
        S.notes = realize(S.phrases[ph], era.scale, S.chords.slice(i, i + 2), beats, reg).map((n) => ({ ...n, inst: v[0], role: reply ? 'answer' : 'lead' }));
      }
    }
    for (const n of S.notes) {
      if (Math.floor(n.beat / beats) !== i % 2) continue;
      const b = n.beat % beats, vel = (b === 0 ? 0.95 : b % 1 ? 0.7 : 0.82) * (quiet ? 0.65 : 1) * (1 - night * 0.2);
      add(n.role, n.inst, b, n.len, n.midi, vel);
      // Dritter Akt: das Leitmotiv klingt eine Oktave tiefer mit
      if (act === 2 && n.midi - 12 >= 48) add('double', V.comp[0], b, n.len, n.midi - 12, vel * 0.7);
    }

    // Begleitung und Bass
    const level = quiet ? Math.max(0, tier - 1) : tier;
    if (!sc.menu && (level >= 1 || rising || sc.duel)) {
      const [ci, clo, chi] = V.comp, ct = tonesIn(chord, clo, chi), pat = era.comp[clamp(level - 1 + (S.comp === 2 ? 1 : 0), 0, 2)];
      const root = ct.find((m) => m % 12 === chord[0]) ?? ct[0], up = ct.filter((m) => m > root);
      pat.forEach(([b, kind], j) => {
        if (kind === 'r') add('comp', ci, b, 0.9, root, 0.75);
        else if (kind === 'a') add('comp', ci, b, 0.5, ct[Math.min(ct.length - 1, S.arp[(j + 1) % 6])], 0.6);
        else for (const m of [up[0], up[1], chord.length > 3 ? up[2] : null]) if (m) add('comp', ci, b, 0.9, m, 0.6, 0.012);
      });
      if (V.bass) {
        const [bi, blo, bhi] = V.bass, low = tonesIn([chord[0]], blo, bhi)[0], fifth = tonesIn([chord[2]], blo, bhi)[0];
        add('bass', bi, 0, beats === 3 ? 2 : 1.5, low, 0.85);
        if (level >= 2 && !quiet) add('bass', bi, beats === 3 ? 2 : 2.5, 0.9, i % 2 ? fifth : low, 0.6);
        if (level >= 3 && beats === 4 && i % 2) add('bass', bi, 3.5, 0.5, low, 0.5);
      }
    }

    // Trommel und Geräusche
    const dl = sc.menu ? 0 : clamp(Math.round((sc.duel ? 4 : tier) + (rising ? act + 1 : 0) + sc.danger * 1.4 - (night > 0.6 && !rising && !sc.duel ? 1 : 0) - (quiet ? 1 : 0)), 0, 4);
    for (const [b, v] of era.beat[dl]) add('drum', era.drum, b, 0.5, 0, v * (0.75 + r() * 0.2), 0.006);
    if (dl >= 2 && i === 7) add('drum', era.drum, beats - 0.5, 0.5, 0, 0.45);
    const pl = quiet || sc.menu ? 0 : clamp((tier >= 2 ? 1 : 0) + (tier >= 3 ? 1 : 0) + (sc.duel || act >= 1 ? 1 : 0) - (night > 0.6 && !rising ? 1 : 0), 0, 2);
    for (const [b, v] of era.shake[pl]) add('perc', era.perc[b % 1 ? 1 : 0], b, 0.25, 0, v * (0.7 + r() * 0.3), 0.01);

    // Treibendes Muster: Duell, Erhebung, höchster Rang, Gefahr
    const drive = clamp((sc.duel ? 0.75 : 0) + (rising ? 0.35 + rise / 200 : 0) + (tier >= 3 && !quiet && S.kind !== 'A' ? 0.4 : 0) + (sc.danger > 0.4 ? sc.danger * 0.35 : 0), 0, 0.9);
    if (drive > 0.1 && !sc.menu) {
      const [oi, olo, ohi] = V.ost, ot = tonesIn(chord, olo, ohi);
      for (let k = 0; k < beats * 2; k++) if (S.ost[k] || (drive > 0.75 && k % 2 === 0)) add('ost', oi, k / 2, 0.5, ot[S.arp[(k + i) % 6] % ot.length], drive * (k % 2 ? 0.7 : 0.95));
    }
    // Gegenstimme aus langen Akkordtönen
    if (!sc.duel && !sc.menu && !quiet && (tier >= 3 || act >= 1) && i % 2 === 1 && !S.notes.some((n) => n.inst === V.counter[0])) {
      const [gi, glo, ghi] = V.counter, gt = tonesIn(chord, glo, ghi);
      add('counter', gi, 0, beats * 0.9, gt[(S.arp[i >> 1] + 1) % gt.length], 0.6, 0.02);
    }
    ev.sort((a, b) => a.t - b.t);
    return { bpm, beats, dur, chord, section: S.kind, bar: i, cut, events: ev };
  }
}

// ---------- Hall: kleiner Raum aus Papier und Holz ----------
export function roomImpulse(sr, seed = 5, dur = 1.1) {
  const n = Math.ceil(sr * dur), out = [new Float32Array(n), new Float32Array(n)];
  out.forEach((d, c) => {
    const r = makeRng([seed, c]);
    let lp = 0, hp = 0, e = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      lp += (0.4 * Math.exp(-t * 2.2) + 0.05) * ((r() * 2 - 1) - lp);
      hp += 0.02 * (lp - hp);
      d[i] = (lp - hp) * Math.exp(-t * 5.2) * Math.min(1, t / 0.006) * (1 - i / n);
      e += d[i] ** 2;
    }
    const g = 0.9 / Math.sqrt(e);
    for (let i = 0; i < n; i++) d[i] *= g;
  });
  return out;
}

export function makeBuffer(ctx, data, sr) {
  const chans = Array.isArray(data) ? data : [data];
  const b = ctx.createBuffer(chans.length, chans[0].length, sr);
  chans.forEach((d, c) => b.copyToChannel(d, c));
  return b;
}

// ---------- Spieler ----------
const LOOK = 0.3, STEP = 100, MAX_VOICES = 56, SR = 24000, ZONE = 4;

export class Music {
  // ctx: AudioContext, out: Zielknoten, room: Hall-Eingang (oder null)
  constructor(ctx, out, room, { seed = Date.now() % 1e6, timer = true } = {}) {
    this.ctx = ctx; this.seed = seed; this.timer = timer;
    this.scene = { ...DEFAULT_SCENE };
    this.playing = false; this.queue = []; this.voices = []; this.tones = new Map(); this.buses = new Map();
    this.log = null;             // für Prüfungen: Liste aller gespielten Noten
    this.bus = ctx.createGain(); this.bus.gain.value = 0;
    this.filter = ctx.createBiquadFilter(); this.filter.type = 'lowpass'; this.filter.frequency.value = 7000; this.filter.Q.value = 0.3;
    this.duckGain = ctx.createGain();
    this.bus.connect(this.filter).connect(this.duckGain).connect(out);
    this.wet = null;
    if (room) { this.wet = ctx.createGain(); this.wet.gain.value = 0; this.wet.connect(room); }
    this.noise = makeBuffer(ctx, loopNoise(SR * 3, 'atem', 0), SR);
    this.waves = new Map();
  }

  setScene(s = {}) {
    const n = { ...this.scene, ...s };
    n.epoch = epochKey(n.epoch);
    n.tier = clamp(Number(n.tier) || 0, 0, 3); n.night = clamp(Number(n.night) || 0, 0, 1); n.danger = clamp(Number(n.danger) || 0, 0, 1);
    n.rise = n.rise === null || n.rise === undefined || !Number.isFinite(+n.rise) ? null : clamp(+n.rise, 0, 100);
    if ('motif' in s) n.motif = cleanMotif(s.motif);
    this.scene = n;
  }

  start() {
    if (this.playing) return;
    this.playing = true;
    const t = this.ctx.currentTime;
    this.barAt = t + 0.25; this.queue = [];
    this.level(1, t, 0.4);
    if (this.timer) this.loop();
  }

  stop(fade = 0.25) {
    if (!this.playing) return;
    this.playing = false; this.queue = [];
    clearTimeout(this.timeout);
    const t = this.ctx.currentTime;
    this.level(0, t, fade / 3);
    for (const v of this.voices) try { v.src.forEach((s) => s.stop(t + fade * 2)); } catch { /* schon zu Ende */ }
    this.voices = [];
  }

  level(v, t, tau) {
    for (const g of [this.bus, this.wet]) if (g) { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(v, t, tau); }
  }

  // Gehaltene Töne vorzeitig ausklingen lassen (Epochenwechsel, Duell beginnt oder endet)
  release(at) {
    for (const v of this.voices) {
      if (!v.g || at <= v.full || at >= v.hold) continue;
      v.g.gain.cancelScheduledValues(at); v.g.gain.setValueAtTime(v.vel, at); v.g.gain.setTargetAtTime(0, at, 0.3);
      v.src.forEach((s) => s.stop(at + 2)); v.end = at + 2; v.hold = at;
    }
  }

  // Große Effekte bekommen kurz Platz
  duck(depth = 0.5, hold = 1.2) {
    const t = this.ctx.currentTime, g = this.duckGain.gain;
    g.cancelScheduledValues(t); g.setTargetAtTime(depth, t, 0.06); g.setTargetAtTime(1, t + hold, 0.5);
  }

  loop() {
    if (!this.playing) return;
    this.tick();
    this.timeout = setTimeout(() => this.loop(), STEP);
  }

  tick() {
    const now = this.ctx.currentTime;
    if (this.barAt < now - 0.1) { this.barAt = now + 0.1; this.queue = []; }     // Nachzügler nach langer Pause nicht nachholen
    while (this.barAt < now + LOOK) this.compose();
    this.voices = this.voices.filter((v) => v.end > now);
    while (this.queue.length && this.queue[0].at < now + LOOK) this.playNote(this.queue.shift());
  }

  compose() {
    const sc = this.scene, t = this.barAt;
    const key = sc.epoch + '|' + (sc.motif || '').toString();
    if (!this.composer || this.composer.epoch !== sc.epoch) {
      if (this.composer) { this.release(t); this.tones.clear(); this.barAt += 1.2; }
      this.composer = new Composer(sc.epoch, this.seed, sc.motif); this.key = key;
      if (this.barAt !== t) return;
    } else if (this.key !== key) { this.composer.setMotif(sc.motif); this.key = key; }
    const bar = this.composer.next(sc);
    if (bar.cut) this.release(t);
    // Klangfarbe folgt Nacht und Gefahr, weich über den Takt
    const f = 7000 * (1 - sc.night * 0.5) * (1 - sc.danger * 0.25) * (sc.epoch === 'neu' ? 0.7 : 1);
    this.filter.frequency.setTargetAtTime(f, t, bar.dur / 3);
    for (const e of bar.events) this.queue.push({ ...e, at: t + e.t, chord: bar.chord });
    this.queue.sort((a, b) => a.at - b.at);
    this.barAt = t + bar.dur;
  }

  // Ein Kanal je Instrument: Lautstärke, Lage, Hallanteil, in der Neuzeit das Leiern des Bandes
  channel(name) {
    let b = this.buses.get(name);
    if (b) return b;
    const c = this.ctx, I = INSTRUMENTS[name];
    b = c.createGain(); b.gain.value = I.gain;
    const pan = c.createStereoPanner(); pan.pan.value = I.pan;
    b.connect(pan);
    const tape = ['epiano', 'akkorde', 'flaeche', 'daempfer'].includes(name);
    pan.connect(tape ? this.tape() : this.bus);
    if (this.wet) { const s = c.createGain(); s.gain.value = I.send; b.connect(s).connect(this.wet); }
    this.buses.set(name, b);
    return b;
  }

  tape() {
    if (this.tapeIn) return this.tapeIn;
    const c = this.ctx, d = c.createDelay(0.05);
    d.delayTime.value = 0.012;
    for (const [hz, depth] of [[0.55, 0.0011], [0.23, 0.0012], [5.7, 0.00004]]) {
      const o = c.createOscillator(), g = c.createGain();
      o.frequency.value = hz; g.gain.value = depth; o.connect(g).connect(d.delayTime); o.start();
    }
    d.connect(this.bus);
    return (this.tapeIn = d);
  }

  toneBuffer(name, midi) {
    const I = INSTRUMENTS[name], real = I.alias || name;
    const zone = I.fixed ? 0 : Math.round(midi / ZONE) * ZONE, id = real + zone;
    let b = this.tones.get(id);
    if (!b) {
      const { d, f } = INSTRUMENTS[real].render(SR, midiHz(zone || 60), makeRng(id));
      b = { buffer: makeBuffer(this.ctx, softEdges(d, SR), SR), f };
      this.tones.set(id, b);
    }
    return b;
  }

  playNote(e) {
    const c = this.ctx, I = INSTRUMENTS[e.inst], at = Math.max(e.at, c.currentTime + 0.005);
    if (this.voices.length >= MAX_VOICES - (e.role === 'lead' || e.role === 'pad' ? 0 : 8)) return;     // die Melodie geht vor
    if (this.log) this.log.push(e);
    const out = this.channel(e.inst), g = c.createGain();
    g.connect(out);
    if (I.kind === 'buf') {
      const b = this.toneBuffer(e.inst, e.midi), s = c.createBufferSource();
      s.buffer = b.buffer;
      s.playbackRate.value = I.fixed ? 0.97 + Math.random() * 0.06 : midiHz(e.midi) / b.f;
      g.gain.value = e.vel;
      s.connect(g); s.start(at); s.onended = () => g.disconnect();
      this.voices.push({ src: [s], end: at + b.buffer.duration / s.playbackRate.value });
      return;
    }
    // Gehaltener Ton
    const f = midiHz(e.midi), hold = Math.max(I.attack, e.dur - I.release * 0.3), end = at + hold + I.release * 1.6, src = [];
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(e.vel, at + Math.min(I.attack, hold));
    g.gain.setValueAtTime(e.vel, at + hold);
    g.gain.setTargetAtTime(0, at + hold, I.release / 4);
    for (const cents of I.spread ? [-I.spread, I.spread] : [0]) {
      const o = c.createOscillator();
      o.setPeriodicWave(this.wave(e.inst)); o.frequency.value = f; o.detune.value = cents;
      if (I.vibrato && e.dur > 0.6) this.vibrato(I.vibrato).connect(o.detune);
      o.connect(g); src.push(o);
    }
    if (I.breath) {
      const n = c.createBufferSource(), bp = c.createBiquadFilter(), ng = c.createGain();
      n.buffer = this.noise; n.loop = true; bp.type = 'bandpass'; bp.frequency.value = f * 2; bp.Q.value = 6; ng.gain.value = I.breath;
      n.connect(bp).connect(ng).connect(g); src.push(n);
    }
    src.forEach((s) => { s.start(at); s.stop(end); });
    src[0].onended = () => { g.disconnect(); if (I.vibrato && e.dur > 0.6) this.vibrato(I.vibrato).disconnect(src[0].detune); };
    this.voices.push({ src, end, g, vel: e.vel, full: at + Math.min(I.attack, hold), hold: at + hold });
  }

  vibrato(cents) {
    if (!this.vib) { this.vib = new Map(); this.vibOsc = this.ctx.createOscillator(); this.vibOsc.frequency.value = 4.6; this.vibOsc.start(); }
    if (!this.vib.has(cents)) { const g = this.ctx.createGain(); g.gain.value = cents; this.vibOsc.connect(g); this.vib.set(cents, g); }
    return this.vib.get(cents);
  }

  wave(name) {
    if (!this.waves.has(name)) {
      const h = INSTRUMENTS[name].wave, im = new Float32Array([0, ...h]);
      this.waves.set(name, this.ctx.createPeriodicWave(new Float32Array(im.length), im, { disableNormalization: true }));
    }
    return this.waves.get(name);
  }
}
