// Klangprüfung ohne Ton: rechnet Musik, Umgebung und Effekte mit OfflineAudioContext und misst die Puffer.
// Aufruf: node tools/shots.mjs klang desktop   (spielt nie etwas ab, das Spiel selbst wird nicht geladen)
export const query = 'package.json';

// Läuft im Browser: treibt den echten Planer in 0,1-s-Schritten durch einen Offline-Kontext
async function probe({ name, secs, steps = [], place = null, sfx = [], only = null, seed = 11, clickTest = false }) {
  const { Sound } = await import('/src/ui/audio.js');
  const { ERAS, INSTRUMENTS } = await import('/src/ui/music.js');
  const SR = 44100, ctx = new OfflineAudioContext(2, SR * secs, SR);
  const s = new Sound({ ctx, timer: false, seed });
  for (const g of ['music', 'ambience', 'sfx']) s.mix.settings[g] = only ? only.includes(g) : true;
  s.mix.muted = false;
  if (place) s.place(place);
  const pending = steps.slice(), shots = sfx.slice(), notes = [];
  while (pending.length && pending[0].at === 0) s.scene(pending.shift());
  s.unlock();
  if (s.music) s.music.log = notes;
  // Knacksersuche ohne Geräusch-Instrumente, sonst zählt jeder Rasselschlag
  if (clickTest) { const ch = s.music.channel.bind(s.music), off = ctx.createGain(); s.music.channel = (n) => (INSTRUMENTS[n].fixed ? off : ch(n)); }
  let maxVoices = 0, played = 0, tickMs = 0, maxTick = 0;
  for (let t = 0; t < secs; t += 0.1) {
    ctx.suspend(t).then(() => {
      const t0 = performance.now();
      while (pending.length && pending[0].at <= t) s.scene(pending.shift());
      while (shots.length && shots[0][0] <= t) if (s.play(shots.shift()[1])) played++;
      s.music?.playing && s.music.tick(); s.ambience?.playing && s.ambience.tick();
      maxVoices = Math.max(maxVoices, (s.music?.voices.length || 0) + s.sfx.voices.length + (s.ambience?.busy.length || 0));
      const ms = performance.now() - t0; tickMs += ms; maxTick = Math.max(maxTick, ms);
      ctx.resume();
    });
  }
  const t0 = performance.now(), buf = await ctx.startRendering(), ms = performance.now() - t0;

  // Messung
  const L = buf.getChannelData(0), R = buf.getChannelData(1), W = Math.round(SR * 0.05);
  let peak = 0, sum = 0, bad = 0, gap = 0, maxGap = 0;
  // Knackser: die 6. Differenz hebt Sprünge weit über alles, was Töne unter 7 kHz erzeugen können
  // Gezupfte Anschläge sind gewollt kurz: gesucht wird nur abseits der Notenanfänge (Schleifen, Notenenden, Taktgrenzen, Wechsel)
  const onset = notes.filter((n) => INSTRUMENTS[n.inst].kind === 'buf' && !INSTRUMENTS[n.inst].fixed).map((n) => n.at);
  const free = (t) => !onset.some((o) => o > t - 0.03 && o < t + 0.055);
  let top = 0;
  const findClicks = (D) => {
    top = 0;
    const at = [], d = new Float64Array(W + 6);
    for (let o = 6; o + W <= D.length; o += W) {
      if (!free(o / SR)) continue;
      for (let i = 0; i < W + 6; i++) d[i] = D[o - 6 + i];
      for (let k = 0; k < 6; k++) for (let i = W + 5; i > k; i--) d[i] -= d[i - 1];
      let m = 0; for (let i = 6; i < W + 6; i++) m = Math.max(m, Math.abs(d[i]));
      top = Math.max(top, m);
      if (m > 0.012) at.push((o / SR).toFixed(2) + ':' + m.toFixed(4));
    }
    return at;
  };
  // Gegenprobe: drei künstliche Sprünge von 0,015 (wie im Musikweg bei 7 kHz abgerundet) müssen gefunden werden
  const spoiled = L.slice(), marks = [0.3, 0.55, 0.8].map((x) => { let t = secs * x; while (!free(t) || !free(t - 0.05) || !free(t + 0.05)) t += 0.01; return Math.floor(t * SR); });
  for (const m of marks) for (let i = 0, p1 = 0, p2 = 0; i < 2000; i++) { p1 += 0.63 * (0.015 * (1 - i / 2000) - p1); p2 += 0.63 * (p1 - p2); spoiled[m + i] += p2; }
  const clickAt = clickTest ? findClicks(L) : [], steep = top, control = clickTest ? findClicks(spoiled).length - clickAt.length : 0;
  for (let o = 0; o + W <= L.length; o += W) {
    let e = 0;
    for (let i = o; i < o + W; i++) {
      const x = L[i], y = R[i];
      if (!Number.isFinite(x) || !Number.isFinite(y)) bad++;
      peak = Math.max(peak, Math.abs(x), Math.abs(y)); e += x * x + y * y;
    }
    sum += e; const rms = Math.sqrt(e / 2 / W);
    if (rms < 0.0008) gap += 0.05; else { if (o > SR) maxGap = Math.max(maxGap, gap); gap = 0; }
  }
  // Tonart: jede Note in der Skala, lange Noten im Akkord
  const eraOf = (inst) => Object.keys(ERAS).filter((k) => Object.values(ERAS[k].voices).some((v) => v?.[0] === inst));
  let off = 0, offChord = 0, leaps = 0, mel = 0, last = null;
  for (const n of notes) {
    if (INSTRUMENTS[n.inst].fixed) continue;
    const pc = n.midi % 12, era = eraOf(n.inst);
    if (!era.some((k) => ERAS[k].scale.includes(pc))) off++;
    if (n.long && !n.chord.includes(pc)) offChord++;
    if (n.role === 'lead') { if (last !== null && Math.abs(n.midi - last) >= 7) leaps++; last = n.midi; mel++; }
  }
  // Spektrale Mitte aus 24 Fenstern
  const N = 1024; let num = 0, den = 0;
  for (let w = 1; w < 25; w++) {
    const o = Math.floor((L.length - N) * w / 25);
    for (let k = 1; k < N / 2; k += 2) {
      let re = 0, im = 0;
      for (let i = 0; i < N; i++) { const h = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / N), a = 2 * Math.PI * k * i / N; re += L[o + i] * h * Math.cos(a); im += L[o + i] * h * Math.sin(a); }
      const p = re * re + im * im; num += p * k * SR / N; den += p;
    }
  }
  return { name, peak, rms: Math.sqrt(sum / 2 / L.length), bad, maxGap, clicks: clickAt.length, clickAt: clickAt.slice(0, 4), steep, control, notes: notes.length, off, offChord, leaps, mel, maxVoices, played,
    centroid: den ? num / den : 0, cpu: ms / 1000 / secs * 100, tick: tickMs / (secs * 10), maxTick };
}

export default async function (page, v) {
  if (v.name !== 'desktop') return 'nur am Desktop geprüft';
  const eras = ['stamm', 'mittel', 'neu'], jobs = [];
  for (const epoch of eras) {
    for (const [n, sc] of [['Rang 0', { tier: 0 }], ['Rang 3', { tier: 3 }], ['Nacht', { tier: 1, night: 1 }], ['Erhebung', { tier: 3, rise: 5 }]]) {
      const steps = [{ at: 0, epoch, ...sc }];
      if (sc.rise) for (let i = 1; i < 12; i++) steps.push({ at: i * 5, rise: 5 + i * 8.5 });
      jobs.push({ name: `${epoch} ${n}`, secs: 60, steps, only: ['music'] });
    }
    jobs.push({ name: `${epoch} Umgebung Tag`, secs: 40, only: ['ambience'], place: { epoch, water: 0.6, forest: 0.7, town: 0.5 } });
    jobs.push({ name: `${epoch} Umgebung Nacht+Regen`, secs: 40, only: ['ambience'], place: { epoch, night: 1, rain: 1, water: 1, town: 0.6, forest: 0.5 } });
  }
  const change = [{ at: 0, epoch: 'stamm', menu: true }, { at: 10, menu: false, tier: 1 }, { at: 20, duel: true, danger: 1 }, { at: 32, duel: false, danger: 0 }, { at: 38, epoch: 'mittel' }, { at: 50, epoch: 'neu', tier: 3 }];
  jobs.push({ name: 'Wechsel', secs: 60, only: ['music'], steps: change }, { name: 'Knackser Wechsel', secs: 60, only: ['music'], steps: change, clickTest: true });
  for (const epoch of eras) jobs.push({ name: 'Knackser ' + epoch, secs: 60, only: ['music'], steps: [{ at: 0, epoch, tier: 3 }, { at: 30, rise: 70 }], clickTest: true });
  // Härtefall: alles an, dazu alle 0,1 s ein Effekt, große Klänge gehäuft
  const { names } = await page.evaluate(async () => ({ names: Object.keys((await import('/src/ui/audio.js')).SOUNDS) }));
  const barrage = Array.from({ length: 150 }, (_, i) => [5 + i * 0.1, names[(i * 7) % names.length]]);
  for (const n of ['zorn', 'victory', 'riseAct', 'goettlich', 'ascend', 'destroy', 'hit']) barrage.push([24, n]);
  jobs.push({ name: 'Härtefall', secs: 30, steps: [{ at: 0, epoch: 'neu', tier: 3, rise: 95, danger: 1 }], place: { epoch: 'neu', town: 1, rain: 1, water: 1 }, sfx: barrage });
  jobs.push({ name: 'Effekte einzeln', secs: names.length * 1.2, only: ['sfx'], sfx: names.map((n, i) => [0.2 + i * 1.2, n]) });
  const out = []; let fail = 0;
  for (const j of jobs) {
    const r = await page.evaluate(probe, j);
    const quietOk = j.sfx || r.maxGap <= 6, ok = r.peak < 0.9 && !r.bad && quietOk && !r.off && !r.offChord && (!j.clickTest || (!r.clicks && r.control === 3));
    if (!ok) fail++;
    out.push(`${ok ? 'ok  ' : 'FEHL'} ${r.name.padEnd(27)} Spitze ${r.peak.toFixed(2)} RMS ${(20 * Math.log10(r.rms)).toFixed(1)} dB Mitte ${r.centroid.toFixed(0)} Hz Lücke ${r.maxGap.toFixed(1)} s Noten ${r.notes} (Skala ${r.off}, Akkord ${r.offChord} falsch; Sprünge ${r.leaps}/${r.mel}) Stimmen ${r.maxVoices}${j.clickTest ? ` Knackser ${r.clicks} ${r.clickAt.join(' ')} steilste Stelle ${r.steep.toFixed(4)}, Grenze 0.012 (Gegenprobe ${r.control}/3)` : ''} CPU ${r.cpu.toFixed(1)} % Takt ${r.tick.toFixed(2)}/${r.maxTick.toFixed(0)} ms${r.played ? ' Effekte ' + r.played : ''}`);
  }
  return `Klang ${fail ? fail + ' FEHLGESCHLAGEN' : 'OK'}\n` + out.join('\n');
}
