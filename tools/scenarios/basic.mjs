// M1: Karte laden, Startort antippen und predigen, Anhänger müssen steigen.
const tapWorld = async (page, v, x, y) => {
  const [sx, sy] = await page.evaluate(([x, y]) => {
    const c = window.__game.cam;
    return [(x - c.x) * c.zoom + c.w / 2, (y - c.y) * c.zoom + c.h / 2];
  }, [x, y]);
  if (v.hasTouch) await page.touchscreen.tap(sx, sy); else await page.mouse.click(sx, sy);
};

export default async function (page, v, shot) {
  await shot('1-start');
  const before = await page.evaluate(() => window.__game.state.cults[0].followers);
  const s = await page.evaluate(() => { const st = window.__game.state; const s = st.settlements[st.startSettlement]; return { x: s.x, y: s.y }; });
  await tapWorld(page, v, s.x, s.y);
  await page.waitForTimeout(300);
  await tapWorld(page, v, s.x, s.y);
  await page.waitForTimeout(1500);
  await shot('2-predigt');
  await page.waitForTimeout(2500);
  const after = await page.evaluate(() => window.__game.state.cults[0].followers);
  await page.evaluate(() => { window.__game.cam.zoom = 0.3; });
  await page.waitForTimeout(400);
  await shot('3-weit');
  const fps = await page.evaluate(() => new Promise((res) => { let n = 0; const t0 = performance.now(); const f = () => { n++; if (performance.now() - t0 < 2000) requestAnimationFrame(f); else res(n / 2); }; requestAnimationFrame(f); }));
  return `FPS ${fps} · Anhänger ${before.toFixed(1)} → ${after.toFixed(1)} ${after > before ? 'OK' : 'FEHLGESCHLAGEN'}`;
}
