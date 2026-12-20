// Leistung: 6 Spielminuten vorspulen, dann mit 4-fach gedrosselter CPU
// Bilder pro Sekunde nah, weit und in der Übersicht messen (Handy-Ersatz),
// zuletzt mit wandernder Kamera.
export default async function (page, v, shot) {
  await page.evaluate(async () => {
    const { step } = await import('./src/core/sim.js');
    const st = window.__game.state;
    for (let i = 0; i < 30 * 60 * 6; i++) { step(st, 1 / 30); st.fx.length = 0; if (st.challenge) st.challenge.until = 0; }
  });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const out = [];
  for (const zoom of [1.1, 0.6, 0.3]) {
    await page.evaluate((z) => { const g = window.__game, s = g.state.settlements[g.state.startSettlement]; g.cam.follow = false; g.cam.x = s.x; g.cam.y = s.y; g.cam.zoom = z; }, zoom);
    await page.waitForTimeout(1500);
    const r = await page.evaluate(() => new Promise((res) => { const ts = []; const t0 = performance.now(); const f = (t) => { ts.push(t); if (t - t0 < 3000) requestAnimationFrame(f); else {
      const d = ts.slice(1).map((x, i) => x - ts[i]).sort((a, b) => a - b); res({ fps: (ts.length - 1) / ((ts.at(-1) - ts[0]) / 1000), p95: d[Math.floor(d.length * 0.95)] }); } }; requestAnimationFrame(f); }));
    out.push(`Zoom ${zoom}: ${r.fps.toFixed(0)} FPS, p95 ${r.p95.toFixed(1)} ms`);
    await shot(`zoom${zoom}`);
  }
  await page.evaluate(() => { const g = window.__game; g.cam.zoom = 0.8; const mv = () => { g.cam.x += 1.5; g.cam.y += 0.7; window.__mv = requestAnimationFrame(mv); }; mv(); });
  await page.waitForTimeout(1500);
  const r = await page.evaluate(() => new Promise((res) => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 3000) requestAnimationFrame(f); else res(n / 3); }; requestAnimationFrame(f); }));
  await page.evaluate(() => cancelAnimationFrame(window.__mv));
  out.push(`Kamera wandert: ${r.toFixed(0)} FPS`);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  return out.join(' | ');
}
