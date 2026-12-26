// Kurzmessung (ca. 15 s): CPU 4-fach gedrosselt, Software-Grafik, Handy-Format. EPOCH wählt die Epoche.
export const query = `?start=${process.env.EPOCH || 'stamm'}`;
const fps = (page, ms) => page.evaluate((ms) => new Promise((res) => { let n = 0; const t0 = performance.now(); const f = () => { n++; const d = performance.now() - t0; if (d < ms) requestAnimationFrame(f); else res(n / d * 1000); }; requestAnimationFrame(f); }), ms);
export default async function (page, v) {
  if (!v.isMobile) return 'nur Handy-Format';
  await page.evaluate(async () => {
    const { step } = await import('./src/core/sim.js');
    const g = window.__game, st = g.state;
    for (let i = 0; i < 30 * 60 * 6; i++) { step(st, 1 / 30); st.fx.length = 0; if (st.challenge) st.challenge.until = 0; if (st.decision) st.decision.until = 0; }
    g.cam.follow = false; const s = st.settlements[st.startSettlement]; g.cam.x = s.x; g.cam.y = s.y; g.cam.zoom = 0.8; st.phase = ((st.time = 3690) % 360) / 360;
  });
  await page.waitForTimeout(1500);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const out = [];
  const m = async (name, zoom, time, move) => {
    await page.evaluate(([z, t]) => { const g = window.__game; g.cam.zoom = z; g.state.phase = ((g.state.time = t) % 360) / 360; if (g.renderer) { g.renderer.slowFor = -1e9; g.renderer.lowFx = false; } }, [zoom, time]);
    await page.waitForTimeout(1800);
    if (move) await page.evaluate(() => { const g = window.__game; const f = () => { g.cam.x += 1.5; g.cam.y += 0.7; window.__mv = requestAnimationFrame(f); }; f(); });
    out.push(`${name} ${(await fps(page, 1600)).toFixed(0)}`);
    if (move) await page.evaluate(() => cancelAnimationFrame(window.__mv));
  };
  await m('Tag', 0.8, 3690); await m('Nacht', 0.8, 3870); await m('Nacht weit', 0.3, 3870); await m('Kamera nachts', 0.8, 3870, true);
  return out.join(' | ') + ' FPS';
}
