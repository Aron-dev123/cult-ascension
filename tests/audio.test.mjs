// Prüft die reinen Funktionen des Klangs: Motive, Komponist, Instrumente, Effekte, Schalter. Spielt nichts ab.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Composer, ERAS, INSTRUMENTS, motifFromSeed, motifFromSigil, cleanMotif, rhythmFor, realize, loopNoise, softEdges, makeRng, midiHz, epochKey } from '../src/ui/music.js';
import { bedLevels, eventRates, EVENTS, DEFAULT_PLACE } from '../src/ui/ambience.js';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)) };
const { Sfx, Sound, SOUNDS, renderSfx, safetyCurve } = await import('../src/ui/audio.js');

const EPOCHS = Object.keys(ERAS);
const SCENES = {
  rang0: { tier: 0 }, rang3: { tier: 3 }, nacht: { tier: 2, night: 1 }, erhebung: { tier: 3, rise: 70 }, gefahr: { tier: 1, danger: 1 },
  menue: { menu: true }, duell: { tier: 2, duel: true },
};
const bars = (epoch, scene, n, seed = 3, motif = null) => { const c = new Composer(epoch, seed, motif); return Array.from({ length: n }, () => c.next(scene)); };

test('Motive: 4–7 Töne, großer Sprung, gleiches Zeichen gleiche Melodie', () => {
  const seen = new Set();
  for (let i = 0; i < 200; i++) {
    const m = motifFromSeed(i);
    assert.ok(m.length >= 4 && m.length <= 7);
    assert.ok(m.some((d, k) => k && Math.abs(d - m[k - 1]) >= 4), `kein Sprung in ${m}`);
    assert.ok(Math.max(...m) - Math.min(...m) <= 14 && m.at(-1) !== m.at(-2));
    seen.add(m.join());
  }
  assert.ok(seen.size > 170, String(seen.size));
  const sigil = { shape: 'drei', rays: 6, ring: 1, rot: 0.4 };
  assert.deepEqual(motifFromSigil(sigil), motifFromSigil({ ...sigil }));
  assert.notDeepEqual(motifFromSigil(sigil), motifFromSigil({ ...sigil, rays: 7 }));
  assert.equal(cleanMotif([1, 2]), null);
  assert.equal(cleanMotif('abcd'), null);
  assert.equal(cleanMotif([0, 5, 2, NaN, 4, 1, 2, 3, 9]).length, 7);
});

test('Rhythmen füllen höchstens zwei Takte und lassen dem Schluss Luft', () => {
  for (const beats of [3, 4]) for (let n = 4; n <= 7; n++) for (let s = 0; s < 9; s++) {
    const r = rhythmFor(n, beats, s);
    assert.equal(r.length, n);
    assert.ok(r.reduce((a, b) => a + b) <= beats * 2);
  }
});

test('Akkorde liegen in der Skala, Abschnitte haben 8 Takte', () => {
  for (const e of EPOCHS) for (const list of Object.values(ERAS[e].progs)) for (const p of list) {
    assert.equal(p.length, 8);
    for (const chord of p) assert.ok(chord?.every((pc) => ERAS[e].scale.includes(pc)));
  }
  assert.equal(epochKey('mittelalter'), 'mittel');
  assert.equal(epochKey('unbekannt'), 'stamm');
});

test('Alle Noten in der Skala, lange Noten nur Akkordtöne, Takte lückenlos', () => {
  for (const e of EPOCHS) for (const [name, sc] of Object.entries(SCENES)) {
    let gap = 0;
    for (const b of bars(e, sc, 240)) {
      assert.ok(b.dur > 1 && b.dur < 4);
      assert.ok(b.events.length <= 50, `${e} ${name}: ${b.events.length} Noten im Takt`);
      gap = b.events.some((n) => n.role === 'pad') ? 0 : gap + b.dur;
      assert.ok(gap < 12);
      for (const n of b.events) {
        assert.ok(n.t >= 0 && n.t < b.dur + 0.05 && n.dur > 0 && n.vel > 0 && n.vel <= 1.4 && INSTRUMENTS[n.inst], `${e} ${name} ${JSON.stringify(n)}`);
        if (INSTRUMENTS[n.inst].fixed) continue;
        assert.ok(ERAS[e].scale.includes(n.midi % 12), `${e} ${name}: ${n.midi} nicht in der Skala`);
        if (n.long) assert.ok(b.chord.includes(n.midi % 12), `${e} ${name}: langer Ton ${n.midi} (${n.role}) nicht im Akkord`);
      }
    }
  }
});

test('Melodie macht große Sprünge und wiederholt sich nicht', () => {
  for (const e of EPOCHS) {
    const all = bars(e, { tier: 2 }, 800, 5), mel = all.flatMap((b) => b.events.filter((n) => n.role === 'lead').map((n) => n.midi));
    const leaps = mel.filter((m, i) => i && Math.abs(m - mel[i - 1]) >= 7).length / mel.length;
    assert.ok(leaps > 0.15 && leaps < 0.7, `${e}: ${leaps}`);
    const parts = new Set();
    for (let i = 0; i < 800; i += 8) parts.add(all.slice(i, i + 8).flatMap((b) => b.events.filter((n) => ['lead', 'answer'].includes(n.role)).map((n) => n.midi)).join());
    assert.ok(parts.size > 60, `${e}: nur ${parts.size} verschiedene Teile von 100`);
  }
});

test('Das Leitmotiv des Kults eröffnet das Stück mit seiner Bewegung', () => {
  const motif = [0, 5, 3, 7];
  for (const e of EPOCHS) {
    const first = bars(e, { tier: 0 }, 2, 9, motif).flatMap((b) => b.events.filter((n) => n.role === 'lead')).map((n) => n.midi);
    assert.equal(first.length, 4);
    assert.deepEqual(first.slice(1).map((m, i) => Math.sign(m - first[i])), [1, -1, 1]);
  }
});

test('Stimmen wachsen mit Rang und Erhebung, Szenen wechseln am nächsten Takt', () => {
  const load = (e, sc) => bars(e, sc, 160).reduce((a, b) => a + b.events.length, 0) / 160;
  for (const e of EPOCHS) {
    const t = [0, 1, 2, 3].map((tier) => load(e, { tier }));
    assert.ok(t[0] < t[1] && t[1] < t[2] && t[2] < t[3], `${e}: ${t}`);
    assert.ok(load(e, { tier: 2, rise: 10 }) < load(e, { tier: 2, rise: 90 }));
    assert.ok(load(e, { tier: 2, night: 1 }) < t[2]);
    const c = new Composer(e, 1);
    c.next({ tier: 1 }); c.next({ tier: 1 });
    const d = c.next({ tier: 1, duel: true });
    assert.equal(d.section, 'duel'); assert.equal(d.bar, 0); assert.ok(d.cut);
    assert.ok(!c.next({ tier: 1, duel: true }).cut);
  }
});

test('realize bleibt im Tonumfang', () => {
  const E = ERAS.neu, ch = E.progs.a[0].slice(0, 2);
  for (const n of realize({ deg: [-7, 12, 0, 9], rhy: [0.5, 1.5, 2, 2] }, E.scale, ch, 4, ['x', 60, 80, 70])) assert.ok(n.midi >= 60 && n.midi <= 80);
});

test('Instrumente: gestimmt, ohne Knack an den Rändern', () => {
  for (const [name, I] of Object.entries(INSTRUMENTS)) {
    if (!I.render) continue;
    for (const m of I.fixed ? [60] : [44, 60, 80]) {
      const { d, f } = I.render(24000, midiHz(m), makeRng(name));
      softEdges(d, 24000);
      assert.ok(d.every(Number.isFinite));
      assert.ok(Math.abs(d[0]) < 1e-6 && Math.abs(d.at(-1)) < 1e-6);
      assert.ok(d.reduce((a, x) => Math.max(a, Math.abs(x)), 0) < 1.1, name);
      assert.ok(Math.abs(1200 * Math.log2(f / midiHz(m))) < 60);
    }
  }
});

test('Rauschschleife schließt nahtlos', () => {
  for (const tilt of [0, 1]) {
    const d = loopNoise(48000, 'x', tilt);
    let typ = 0;
    for (let i = 1; i < d.length; i++) typ = Math.max(typ, Math.abs(d[i] - d[i - 1]));
    assert.ok(Math.abs(d[0] - d.at(-1)) <= typ);
    const top = d.reduce((a, x) => Math.max(a, Math.abs(x)), 0);
    assert.ok(top > 0.2 && top < 2.5, String(top));
  }
});

test('Effekte: alle Namen, sauber, kurz, mit Abwandlung', () => {
  const names = ('tap preach convert build ascend vision zeichen zorn destroy event hit hurt clash bad victory holy unholy netlink cut unlock decision disciple defect gift charter ' +
    'broadcast scandal feast fire spot spotTaken rise riseAct riseHit riseEnd eclipse ruin page press tick error fuelle schleier ruf zwietracht wegbruch goettlich defeat').split(' ');
  for (const n of names) {
    assert.ok(SOUNDS[n], n);
    const d = renderSfx(n, 0);
    let peak = 0; for (const x of d) { assert.ok(Number.isFinite(x), n); peak = Math.max(peak, Math.abs(x)); }
    assert.ok(peak > 0.03 && peak < 0.9, `${n}: ${peak}`);
    assert.ok(Math.abs(d[0]) < 1e-4 && Math.abs(d.at(-1)) < 1e-4 && d.length / 32000 < 3.8, n);
  }
  assert.notDeepEqual(renderSfx('build', 0).slice(0, 400), renderSfx('build', 1).slice(0, 400));
});

test('Endkappung bleibt unter 0,9 und ist leise unverändert', () => {
  const c = safetyCurve(2049);
  assert.ok(Math.max(...c) < 0.9 && Math.min(...c) > -0.9);
  assert.ok(Math.abs(c[1024 + 512] - 0.5) < 1e-6);
  for (let i = 1; i < c.length; i++) assert.ok(c[i] >= c[i - 1]);
});

test('Umgebung folgt Ort und Zeit', () => {
  const p = (o) => ({ ...DEFAULT_PLACE, ...o });
  assert.equal(bedLevels(p({})).wasser, 0);
  assert.ok(bedLevels(p({ water: 1 })).wasser > 0.5 && bedLevels(p({ rain: 1 })).regen > 0.5);
  assert.ok(eventRates(p({ night: 1 })).vogel === 0 && eventRates(p({ night: 1 })).grille > 5 && eventRates(p({})).grille === 0);
  assert.ok(bedLevels(p({ epoch: 'neu', town: 1 })).stadt > 0 && bedLevels(p({ town: 1 })).stadt === 0);
  assert.ok(eventRates(p({ epoch: 'mittel' })).glocke > 0 && eventRates(p({ epoch: 'neu', town: 1 })).bahn > 0);
  for (const id in eventRates(p({}))) assert.ok(EVENTS[id], id);
});

// Attrappe eines AudioContext: zählt nur, klingt nicht
class FakeCtx {
  constructor() { this.state = 'suspended'; this.currentTime = 0; this.sampleRate = 48000; this.destination = {}; this.made = {}; }
  async resume() { this.state = 'running'; }
  async suspend() { this.state = 'suspended'; }
  createBuffer(ch, len, sr) { return { duration: len / sr, copyToChannel() {} }; }
}
const param = () => ({ value: 0, setValueAtTime() {}, setTargetAtTime(v) { this.value = v; }, linearRampToValueAtTime() {}, cancelScheduledValues() {} });
for (const k of ['Gain', 'DynamicsCompressor', 'WaveShaper', 'Convolver', 'BiquadFilter', 'StereoPanner', 'BufferSource', 'Oscillator', 'Delay', 'PeriodicWave']) {
  FakeCtx.prototype['create' + k] = function () {
    this.made[k] = (this.made[k] || 0) + 1;
    const n = { connect: (x) => x, start() {}, stop() {}, setPeriodicWave() {} };
    for (const a of ['gain', 'frequency', 'Q', 'detune', 'delayTime', 'pan', 'playbackRate', 'threshold', 'ratio', 'knee', 'attack', 'release']) n[a] = param();
    return n;
  };
}

test('Sfx: gleiche Schnittstelle wie bisher, Takt- und Stimmengrenze', async () => {
  globalThis.AudioContext = FakeCtx; store.clear();
  const s = new Sfx();
  assert.equal(s.muted, false); assert.equal(s.ctx, null);
  assert.equal(s.play('tap'), false);                         // vor der ersten Berührung still
  s.unlock(); await null;
  assert.equal(s.ctx.state, 'running');
  assert.equal(s.play('tap'), true);
  assert.equal(s.play('tap'), false);                         // zu schnell
  assert.equal(s.play('gibtsnicht'), false);
  s.ctx.currentTime = 0.1;
  assert.equal(s.play('tap'), true);
  Object.keys(SOUNDS).forEach((n) => s.play(n));
  assert.ok(s.voices.length <= 14);
  s.setMuted(true);
  assert.equal(store.get('cult-ascension-mute'), '1');
  s.ctx.currentTime = 9;
  assert.equal(s.play('hit'), false);
  assert.equal(new Sfx().muted, true);
});

test('Sound: Gruppen einzeln schaltbar, gespeichert, stumm hält alles an', async () => {
  globalThis.AudioContext = FakeCtx; store.clear();
  const s = new Sound({ timer: false });
  s.scene({ epoch: 'neu', tier: 2, motif: [0, 5, 3, 7] }); s.place({ epoch: 'neu', town: 1 });
  s.unlock(); await null;
  assert.ok(s.music.playing && s.ambience.playing);
  assert.equal(s.music.scene.epoch, 'neu'); assert.equal(s.ambience.place.town, 1);
  for (let i = 0; i < 600; i++) { s.ctx.currentTime = i / 10; s.music.tick(); s.ambience.tick(); assert.ok(s.music.voices.length <= 56 && s.ambience.beds.size <= 7); }
  s.setSetting('music', false);
  assert.ok(!s.music.playing && s.ambience.playing);
  assert.deepEqual(new Sound({ timer: false }).settings, { music: false, ambience: true, sfx: true });
  s.setSetting('sfx', false);
  assert.equal(s.play('hit'), false);
  s.setSetting('sfx', true);
  assert.equal(s.play('victory'), true);
  s.setMuted(true);
  assert.ok(!s.ambience.playing);
  await new Promise((r) => setTimeout(r, 300));
  assert.equal(s.ctx.state, 'suspended');
  s.setMuted(false); await null;
  assert.ok(s.ambience.playing && !s.music.playing && s.ctx.state === 'running');
  s.mix.hidden = true; s.mix.refresh();                      // Seite verdeckt
  assert.ok(!s.ambience.playing);
  clearTimeout(s.mix.sleep);
});

test('Unlesbarer Speicher stört nicht', () => {
  const keep = globalThis.localStorage;
  globalThis.localStorage = { getItem() { throw new Error('zu'); }, setItem() { throw new Error('zu'); } };
  const s = new Sound({ timer: false });
  s.setMuted(true); s.setSetting('music', false);
  assert.ok(s.muted && !s.settings.music);
  globalThis.localStorage = keep;
});
