// M7: 20 Spielminuten Neuzeit im Schnelldurchlauf, danach Darstellung, FPS und Querformat.
export const query = '?start=neu';

export default async function (page, v, shot) {
  const info = await page.evaluate(async () => {
    const { step } = await import('./src/core/sim.js');
    const st = window.__game.state;
    for (let i = 0; i < 30 * 60 * 20; i++) { step(st, 1 / 30); st.fx.length = 0; if (st.challenge) st.challenge.until = 0; }
    return { t: Math.round(st.time / 60), alive: st.cults.filter((c) => c.alive).length, b: st.buildings.length, cults: st.cults.map((c) => Math.round(c.followers)).join('/') };
  });
  await page.evaluate(() => { const g = window.__game; g.cam.zoom = 0.3; });
  await page.waitForTimeout(800);
  await shot('1-uebersicht');
  await page.evaluate(() => { const g = window.__game; g.cam.zoom = 0.9; });
  const fps = await page.evaluate(() => new Promise((res) => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 2000) requestAnimationFrame(f); else res(n / 2); }; requestAnimationFrame(f); }));
  await shot('2-nah');
  if (v.isMobile) {
    await page.setViewportSize({ width: 844, height: 390 });
    await page.waitForTimeout(600);
    await shot('3-quer');
  }
  return `${info.t} min, Kulte lebend ${info.alive}, Anhänger ${info.cults}, Gebäude ${info.b}, FPS ${fps.toFixed(0)} ${fps > 40 ? 'OK' : 'LANGSAM'}`;
}
