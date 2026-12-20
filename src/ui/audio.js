// Klangeffekte per Web Audio, ohne Dateien. Startet erst nach der ersten Berührung.
const KEY = 'cult-ascension-mute';

function loadMute() {
  try { return localStorage.getItem(KEY) === '1'; } catch { return false; }
}

export class Sfx {
  constructor() {
    this.ctx = null;
    this.muted = loadMute();
    this.lastPlay = {};
  }

  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.35;
    this.master.connect(this.ctx.destination);
  }

  setMuted(m) {
    this.muted = m;
    try { localStorage.setItem(KEY, m ? '1' : '0'); } catch { /* Speicher nicht verfügbar */ }
  }

  tone(freq, start, dur, type = 'sine', vol = 0.3, slideTo = null) {
    const c = this.ctx, t = c.currentTime + start;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.master);
    o.start(t); o.stop(t + dur + 0.05);
  }

  noise(start, dur, vol = 0.2, filterFreq = 1200, type = 'lowpass') {
    const c = this.ctx, t = c.currentTime + start;
    const len = Math.ceil(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    src.buffer = buf; f.type = type; f.frequency.value = filterFreq;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(this.master);
    src.start(t);
  }

  // Gleiche Klänge nicht öfter als alle 80 ms (z. B. viele Bekehrungen auf einmal)
  play(name) {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const now = performance.now();
    if (now - (this.lastPlay[name] || 0) < 80) return;
    this.lastPlay[name] = now;
    const S = SOUNDS[name];
    if (S) S(this);
  }
}

const SOUNDS = {
  tap: (s) => s.tone(660, 0, 0.06, 'triangle', 0.08),
  preach: (s) => { s.tone(220, 0, 0.5, 'triangle', 0.15); s.tone(330, 0.05, 0.5, 'triangle', 0.12); },
  convert: (s) => { s.tone(880, 0, 0.12, 'sine', 0.12); s.tone(1320, 0.06, 0.18, 'sine', 0.1); },
  build: (s) => { s.noise(0, 0.25, 0.25, 400); s.tone(110, 0, 0.25, 'sine', 0.25); s.tone(660, 0.15, 0.3, 'triangle', 0.1); },
  ascend: (s) => { [262, 330, 392, 523, 659].forEach((f, i) => s.tone(f, i * 0.09, 1.4, 'triangle', 0.14)); s.noise(0, 1.2, 0.05, 3000, 'highpass'); },
  vision: (s) => { s.tone(440, 0, 0.9, 'sine', 0.12, 880); s.tone(660, 0.1, 0.9, 'sine', 0.08, 1320); },
  zeichen: (s) => { s.noise(0, 1.2, 0.18, 2500, 'bandpass'); s.tone(523, 0.2, 0.8, 'triangle', 0.1); s.tone(784, 0.35, 0.8, 'triangle', 0.08); },
  zorn: (s) => { s.noise(0, 0.08, 0.5, 6000, 'highpass'); s.noise(0.05, 1.0, 0.45, 300); s.tone(60, 0.05, 0.8, 'sawtooth', 0.2, 30); },
  destroy: (s) => { s.noise(0, 0.7, 0.35, 500); s.tone(90, 0, 0.5, 'square', 0.1, 40); },
  event: (s) => { s.tone(392, 0, 0.3, 'triangle', 0.1); s.tone(494, 0.15, 0.4, 'triangle', 0.1); },
  hit: (s) => { s.noise(0, 0.15, 0.4, 1800); s.tone(220, 0, 0.2, 'square', 0.12, 110); },
  hurt: (s) => { s.noise(0, 0.3, 0.35, 600); s.tone(140, 0, 0.35, 'sawtooth', 0.14, 60); },
  clash: (s) => { s.tone(880, 0, 0.25, 'square', 0.06); s.tone(1240, 0, 0.25, 'square', 0.05); },
  bad: (s) => { s.tone(180, 0, 0.35, 'sawtooth', 0.1, 120); },
  victory: (s) => { [392, 523, 659, 784, 1046].forEach((f, i) => s.tone(f, i * 0.15, 2.2, 'triangle', 0.13)); },
};
