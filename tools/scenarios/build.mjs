// M2: Baumenü öffnen, Tempel platzieren, Ausstattung anbringen.
import { tapWorld, press, startSettlement } from './lib.mjs';

export default async function (page, v, shot) {
  const s = await startSettlement(page);
  await page.evaluate(() => { window.__game.state.cults[0].offerings = 400; });
  await press(page, v, '#b-build');
  await page.waitForTimeout(400);
  await shot('1-menu');
  await press(page, v, '[data-act="build-pick"][data-type="tempel"]');
  await page.waitForTimeout(300);
  // Gültigen Platz suchen und antippen
  const spot = await page.evaluate(async ({ x, y }) => {
    const { siteInfo } = await import('./src/core/buildings.js');
    const st = window.__game.state;
    for (let a = 0; a < 6.3; a += 0.3) { const px = x + Math.cos(a) * 90, py = y + Math.sin(a) * 90; if (siteInfo(st, px, py, 0).ok) return [px, py]; }
    return null;
  }, s);
  await page.evaluate(([x, y]) => { const c = window.__game.cam; c.x = x; c.y = y - 60; }, spot);
  await tapWorld(page, v, spot[0], spot[1]);
  await page.waitForTimeout(400);
  await shot('2-vorschau');
  await press(page, v, '[data-act="build-confirm"]');
  await page.waitForTimeout(300);
  await tapWorld(page, v, spot[0], spot[1]);
  await page.waitForTimeout(400);
  await press(page, v, '[data-act="upgrade"]');
  await page.waitForTimeout(600);
  await shot('3-gebaut');
  const r = await page.evaluate(() => ({ n: window.__game.state.buildings.length, lvl: window.__game.state.buildings[0]?.level, off: Math.round(window.__game.state.cults[0].offerings) }));
  return `Gebäude ${r.n}, Stufe ${r.lvl}, Opfergaben ${r.off} ${r.n === 1 && r.lvl === 1 ? 'OK' : 'FEHLGESCHLAGEN'}`;
}
