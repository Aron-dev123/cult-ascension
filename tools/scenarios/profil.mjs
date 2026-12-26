// Misst, wohin die Zeit je Bild geht (ohne Drossel): CPU-Profil über 3 Sekunden je Lage.
export const query = `?start=${process.env.EPOCH || 'stamm'}`;
export default async function (page, v) {
  if (!v.isMobile) return 'nur Handy-Format';
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(async () => { const { step } = await import('./src/core/sim.js'); const g = window.__game, st = g.state; for (let i = 0; i < 30 * 60 * 6; i++) { step(st, 1 / 30); st.fx.length = 0; if (st.challenge) st.challenge.until = 0; if (st.decision) st.decision.until = 0; } g.ui.paused = false; g.cam.follow = false; g.renderer.slowFor = -1e9; });
  const cdp = await page.context().newCDPSession(page); await cdp.send('Profiler.enable');
  const rate = +(process.env.RATE || 1); if (rate > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate });
  const out = [];
  for (const [name, zoom, time, move] of [['Tag 0.8', 0.8, 90, 0], ['Tag 0.3', 0.3, 90, 0], ['Nacht 0.8', 0.8, 270, 0], ['Fahrt 0.8', 0.8, 90, 1]]) {
    await page.evaluate(([zoom, time, move]) => { const g = window.__game, s = g.state.settlements[g.state.startSettlement]; cancelAnimationFrame(window.__mv); g.cam.x = s.x; g.cam.y = s.y; g.cam.zoom = zoom; g.state.phase = ((g.state.time = 3600 + time) % 360) / 360; if (move) { const mv = () => { g.cam.x += 1.5; g.cam.y += 0.7; window.__mv = requestAnimationFrame(mv); }; mv(); } }, [zoom, time, move]);
    await page.waitForTimeout(+(process.env.WAIT || 3500));
    const jobs = await page.evaluate(() => { const r = window.__game.renderer; return `Kacheln offen ${r.terrain.jobs.size}, Gebiet ${r.territory.job ? 1 : 0}`; });
    await cdp.send('Profiler.start');
    const n = await page.evaluate(() => new Promise((res) => { let n = 0; const t0 = performance.now(); const f = () => { n++; performance.now() - t0 < 2500 ? requestAnimationFrame(f) : res(n / 2.5); }; requestAnimationFrame(f); }));
    const { profile } = await cdp.send('Profiler.stop');
    const self = new Map(), dt = profile.timeDeltas; const byId = new Map(profile.nodes.map((q) => [q.id, q]));
    // Wer ruft die teuren Zeichenbefehle auf?
    const up = new Map(), by = new Map(); for (const q of profile.nodes) for (const c of q.children ?? []) up.set(c, q.id);
    profile.samples.forEach((id, k) => { const q = byId.get(id); if (!/^(drawImage|fill|stroke)$/.test(q.callFrame.functionName)) return; const path = []; let u = up.get(id); while (u && path.length < 4) { const f = byId.get(u).callFrame; path.push(`${f.functionName || '·'}:${f.lineNumber + 1}`); u = up.get(u); } const key = q.callFrame.functionName + ' < ' + path.join(' < '); by.set(key, (by.get(key) || 0) + dt[k]); });
    profile.samples.forEach((id, k) => { const q = byId.get(id), key = q.callFrame.functionName || '(anon)'; self.set(key, (self.get(key) || 0) + dt[k]); });
    const total = dt.reduce((a, b) => a + b, 0);
    out.push(`\n${name}: ${n.toFixed(0)} FPS, ${jobs}\n   ` + [...self].sort((a, b) => b[1] - a[1]).slice(0, 14).map(([k, v]) => `${k} ${(v / total * 100).toFixed(1)}%`).join(', ') + '\n     ' + [...by].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, v]) => `${(v / total * 100).toFixed(1)}% ${k}`).join('\n     '));
  }
  return out.join('') + `\n   Aufbau Gelände ${await page.evaluate(() => window.__game.renderer.terrain.buildMs.toFixed(0))} ms`;
}
