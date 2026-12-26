// Prüfstand für die Karte im laufenden Spiel (Handy, 375 px, mit Oberfläche). Einzelne Zustände zeigt die Galerie.
// EPOCH=stamm|mittel|neu, TEIL=karte (Bilder) | schilder (weichen sie sich ruhig aus?) | verlauf | bau (Messungen)
const ep = process.env.EPOCH || 'stamm', teil = process.env.TEIL || 'karte';
export const query = `?start=${ep}`;
export default async function (page, v, shot) {
  if (!v.isMobile) return 'nur Handy-Format';
  await page.setViewportSize({ width: 375, height: 812 });
  // Fünf Minuten Spiel, danach ein Reich mit verschiedenen Glaubensstufen und umkämpfte Orte daneben
  await page.evaluate(async () => {
    const { step } = await import('./src/core/sim.js');
    const g = window.__game, st = g.state, d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), S = st.settlements, home = S[st.startSettlement], me = st.cults[0];
    for (let i = 0; i < 30 * 60 * 5; i++) { step(st, 1 / 30); st.fx.length = 0; if (st.challenge) st.challenge.until = 0; }
    Object.assign(st, { decision: null, queue: [], challenge: null, wonder: null, eclipse: 0, tut: { step: 999, since: 0 } }); g.ui.paused = true; g.cam.follow = false;
    const net = [home.id]; for (let k = 0; k < net.length && net.length < 6; k++) for (const r of st.roads) for (const [a, b] of [[r.a, r.b], [r.b, r.a]]) if (a === net[k] && !net.includes(b) && net.length < 6) net.push(b);
    const mix = (s, list) => { s.f = {}; s.faith = {}; for (const [c, sh, fa] of list) if (st.cults[c]) { s.f[c] = s.pop * sh; s.faith[c] = fa; } };
    net.forEach((id, i) => mix(S[id], [[0, [0.85, 0.7, 0.62, 0.55, 0.3, 0.25][i], [88, 80, 62, 50, 38, 20][i]]])); me.heart = home.id; me.net = net.slice(0, 4); for (const id of me.net) S[id].holy = 0; Object.assign(me, { tier: 2, influence: 900, commandmentsOffered: 9, recruitAt: 1e9 });
    const rest = S.filter((s) => !net.includes(s.id)).sort((a, b) => d(a, home) - d(b, home)); mix(rest[0], [[1, 0.45, 82], [0, 0.25, 48], [2, 0.12, 60]]); mix(rest[1], [[2, 0.5, 70], [3, 0.22, 55]]);
    Object.assign(me.leader, { x: home.x + 74, y: home.y + 40, task: null }); Object.assign(st.cults[1].leader, { x: rest[0].x + 70, y: rest[0].y + 40, task: null }); st.spot = { x: home.x - 120, y: home.y + 150, kind: 'gaben', until: st.time + 48 };
    window.__w = { home, net: net.map((i) => S[i]), rest };
  });
  const look = async (zoom, phase, x, y, wait = 1500) => { await page.evaluate(([zoom, phase, x, y]) => { const g = window.__game, h = window.__w.home; g.cam.zoom = zoom; g.state.phase = phase; g.renderer.sky.at = -1; g.cam.x = x ?? h.x + 10; g.cam.y = y ?? h.y + 30; }, [zoom, phase, x, y]); await page.waitForTimeout(wait); };
  const TAG = 0.25, NACHT = 0.75;
  if (teil === 'karte') {
    const at = await page.evaluate(() => [window.__w.rest[0].x, window.__w.rest[0].y]);
    await look(0.8, TAG); await shot(`${ep}-1-tag`); await look(0.8, TAG, ...at); await shot(`${ep}-2-streit`); await look(1.6, TAG); await shot(`${ep}-3-nah`); await look(0.3, TAG); await shot(`${ep}-4-weit`);
    await look(0.8, NACHT); await shot(`${ep}-5-nacht`); await look(0.3, NACHT); await shot(`${ep}-6-nachtweit`); await look(0.8, 0.49); await shot(`${ep}-7-abend`);
    return `${ep}: 7 Bilder, Speicher ${await page.evaluate(() => JSON.stringify(window.__game.renderer.memory()))}`;
  }
  // Der Anführer umrundet den Ort zweimal, ein Rivale steht daneben: Schilder dürfen die Seite wechseln, aber nicht zappeln
  if (teil === 'schilder') {
    await look(0.8, TAG);
    const r = await page.evaluate(() => new Promise((res) => {
      const g = window.__game, h = window.__w.home, L = g.state.cults[0].leader, F = g.state.cults[1].leader, lab = g.renderer.labels, t0 = performance.now(), T = 12000; F.x = h.x + 60; F.y = h.y + 74; let was = null, n = 0, hop = 0, py = null, max = 0;
      const f = () => { const u = (performance.now() - t0) / T, a = u * Math.PI * 4; L.x = h.x + Math.cos(a) * 88; L.y = h.y + Math.sin(a) * 88; const m = lab.lead.get(0), t = lab.town.get(h.id); if (m) { if (was !== null && was !== m.at) n++; was = m.at; } if (t) { if (py !== null) hop = Math.max(hop, Math.abs(t.up - py)); py = t.up; max = Math.max(max, t.up); } if (u < 1) requestAnimationFrame(f); else res({ n, hop: +hop.toFixed(1), max: +max.toFixed(1) }); }; f();
    }));
    await shot(`${ep}-schilder`); if (r.n > 14) throw new Error(`Namensschild wechselt ${r.n}-mal in zwei Runden`);
    return `Seitenwechsel ${r.n} in zwei Runden, Ortsschild weicht bis ${r.max} px aus, größter Schritt je Bild ${r.hop} px`;
  }
  // Bildrate je halbe Sekunde nach jedem Wechsel, 4-fach gedrosselt; Klammer: offene Kacheln/Gebiete/Rechtecke
  if (teil === 'verlauf') {
    await page.evaluate(() => { window.__game.ui.paused = false; });
    const cdp = await page.context().newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 }); const out = [];
    for (const [name, zoom, phase, move] of [['Tag', 0.8, TAG], ['Nacht', 0.8, NACHT], ['Nacht weit', 0.3, NACHT], ['Kamera nachts', 0.8, NACHT, 1], ['Daemmerung', 0.8, 0.53], ['Tag nah', 1.6, TAG]]) out.push(`\n${name.padEnd(14)}` + await page.evaluate(([z, p, move]) => new Promise((res) => {
      const g = window.__game, r = g.renderer; g.cam.zoom = z; g.state.phase = p; let n = 0, t0 = performance.now(), line = '', b = 0;
      const f = () => { r.slowFor = -1e9; r.lowFx = false; n++; if (move) { g.cam.x += 1.5; g.cam.y += 0.7; } const d = performance.now() - t0; if (d > 500) { line += ` ${(n / d * 1000).toFixed(0).padStart(3)}(${r.terrain.jobs.size}/${r.territory.job ? 1 : 0}/${r.front ? [...r.front.layers.values()].reduce((a, L) => a + (L.todo?.length || 0), 0) : '-'})`; n = 0; t0 = performance.now(); if (++b >= 10) return res(line); } requestAnimationFrame(f); }; requestAnimationFrame(f);
    }), [zoom, phase, move]));
    return out.join('');
  }
  // Ruheprobe (im Stillstand darf nichts neu gemalt werden), Malaufrufe je Bild und Bauzeiten ohne Drossel
  if (teil === 'bau') return page.evaluate(async () => {
    const g = window.__game, st = g.state, r = g.renderer, T = r.terrain, s = window.__w.home, out = [], wait = (ms) => new Promise((f) => setTimeout(f, ms)), px = (c) => c.getContext('2d').getImageData(0, 0, 1, 1);
    let n = 0; const p0 = r.paint; r.paint = function (...a) { n++; return p0.apply(this, a); };
    for (const [name, phase, zoom] of [['Tag', 0.25, 0.8], ['Nacht', 0.75, 0.8], ['Tag weit', 0.25, 0.3], ['Nacht weit', 0.75, 0.3]]) {
      st.phase = phase; r.sky.at = -1; g.cam.zoom = zoom; await wait(5000); n = 0; await wait(1500); const c = r.ctx, calls = {}; for (const k of ['drawImage', 'fill', 'stroke', 'fillRect']) { calls[k] = 0; const f = c[k]; c[k] = function (...a) { calls[k]++; return f.apply(this, a); }; }
      const q = performance.now(); for (let i = 0; i < 40; i++) r.draw(st, g.cam, g.ui, performance.now() / 1000, 1 / 60); const ms = (performance.now() - q) / 40; for (const k in calls) { delete c[k]; calls[k] = Math.round(calls[k] / 40); }
      out.push(`${name}: in Ruhe ${n} Malvorgaenge, je Bild ${ms.toFixed(2)} ms Rechenzeit, ${JSON.stringify(calls)}`);
    }
    delete r.paint; r.draw = () => {}; await wait(200);
    for (const [lod, size] of [[1, 400], [2, 300], [3, 180]]) { let t = 0; for (let k = -2; k < 3; k++) { const job = { lod, ti: Math.floor(s.x / size) + k, tj: Math.floor(s.y / size), key: `x${k}` }, q = performance.now(); for (const _ of T.buildTile(job)); px(T.tiles.get(job.key).cv); t += performance.now() - q; T.tiles.delete(job.key); } out.push(`Kachel ${lod}: ${(t / 5).toFixed(1)} ms`); }
    for (const lod of [0, 1, 2]) { let t = 0; for (const o of window.__w.net) { const i = r.territory.look(st, o, 1e6), q = performance.now(); for (const _ of r.territory.build(st, o, lod, i, 1e6)); const p = r.territory.patches.get(`${o.id}:${lod}`); px(p.body); px(p.light); t += performance.now() - q; } out.push(`Gebiet ${lod}: ${(t / window.__w.net.length).toFixed(1)} ms`); }
    const F = r.front, n1 = F.layers.has(1) ? 1 : 0, q = performance.now(); r.t = 1e6; F.render(n1, [F.V.x0, F.V.y0, F.V.x1, F.V.y1]); px(F.layers.get(n1).cv); out.push(`Vollbild ${n1 ? 'Nacht' : 'Tag'}: ${(performance.now() - q).toFixed(1)} ms`, `Gelaende: ${T.buildMs.toFixed(0)} ms`, `Speicher ${JSON.stringify(r.memory())}`);
    return out.join('\n   ');
  });
  throw new Error(`TEIL=${teil} gibt es nicht`);
}
