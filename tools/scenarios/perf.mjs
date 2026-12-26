// Leistung als Handy-Ersatz: 6 Spielminuten vorspulen, dann mit 4-fach gedrosselter CPU
// Bilder pro Sekunde messen: mittags bei drei Zoomstufen und mit wandernder Kamera,
// danach je Tageszeit mit allen Effekten und im Sparmodus (ohne Nebel und Laternenschein).
const fps = (page, ms = 2500) => page.evaluate((ms) => new Promise((res) => {
  let n = 0; const t0 = performance.now();
  const f = () => { n++; if (performance.now() - t0 < ms) requestAnimationFrame(f); else res(n / (ms / 1000)); };
  requestAnimationFrame(f);
}), ms);

export default async function (page, v, shot) {
  if (!v.isMobile) return 'nur Handy-Format gemessen';
  await page.evaluate(async () => {
    const { step } = await import('./src/core/sim.js');
    const g = window.__game, st = g.state;
    for (let i = 0; i < 30 * 60 * 6; i++) { step(st, 1 / 30); st.fx.length = 0; if (st.challenge) st.challenge.until = 0; }
    g.ui.paused = true;
    g.cam.follow = false;
  });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const setup = (zoom, time, low) => page.evaluate(([zoom, time, low]) => {
    const g = window.__game, s = g.state.settlements[g.state.startSettlement];
    g.cam.x = s.x; g.cam.y = s.y; g.cam.zoom = zoom; g.state.phase = ((g.state.time = 3600 + time) % 360) / 360;
    g.renderer.lowFx = low; g.renderer.slowFor = low ? 0 : -1e9;
  }, [zoom, time, low]);
  const out = [];
  for (const zoom of [1.1, 0.6, 0.3]) {
    await setup(zoom, 90, false);
    await page.waitForTimeout(1200);
    out.push(`Mittag Zoom ${zoom}: ${(await fps(page)).toFixed(0)}`);
  }
  await setup(0.8, 90, false);
  await page.evaluate(() => { const g = window.__game; const mv = () => { g.cam.x += 1.5; g.cam.y += 0.7; window.__mv = requestAnimationFrame(mv); }; mv(); });
  await page.waitForTimeout(1200);
  out.push(`Kamera wandert: ${(await fps(page)).toFixed(0)}`);
  await page.evaluate(() => cancelAnimationFrame(window.__mv));
  for (const [name, time] of [['Morgennebel', 2], ['Abend', 180], ['Nacht', 270]]) {
    const r = [];
    for (const low of [false, true]) {
      await setup(0.8, time, low);
      await page.waitForTimeout(800);
      r.push((await fps(page)).toFixed(0));
    }
    out.push(`${name}: ${r[0]} (Sparmodus ${r[1]})`);
  }
  await setup(0.8, 270, false);
  await page.waitForTimeout(500);
  await shot('nacht');
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  return out.join(' | ') + ' FPS';
}
