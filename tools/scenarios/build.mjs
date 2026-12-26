// Bauen wie ein Spieler: Liste, Bauplatz auf der Karte, Bauzeit, danach Ausbau.
import { tapWorld, press, pressLocked, startSettlement, soll, wait, seen } from './lib.mjs';

export default async function (page, v, shot) {
  const s = await startSettlement(page), read = () => page.evaluate(() => { const st = window.__game.state, b = st.buildings.filter((o) => o.cid === 0); return { n: b.length, type: b[0]?.type, level: b[0]?.level, ready: b[0] ? b[0].done <= st.time : null, gaben: st.cults[0].offerings }; });
  await page.evaluate(() => { window.__game.state.cults[0].offerings = 40; window.__game.state.next = null; });
  await press(page, v, '#b-build'); await wait(page, 400); await shot('1-menu');
  soll(await page.locator('[data-act="build-pick"][data-type="tempel"].off').count() === 1, 'Zu teures Gebäude ist gesperrt');
  await pressLocked(page, '[data-act="build-pick"][data-type="tempel"].off'); await wait(page, 300);
  soll(await page.locator('.toast', { hasText: 'Dir fehlen' }).count() === 1, 'Gesperrter Knopf nennt den Grund');
  await page.evaluate(() => { window.__game.state.cults[0].offerings = 400; }); await wait(page, 400);
  await press(page, v, '[data-act="build-pick"][data-type="tempel"]'); await wait(page, 900);
  soll(await page.locator('[data-act="build-confirm"]:not(.off)').count() === 1, 'Der vorgeschlagene Platz ist gültig');
  // Eigenen Platz antippen
  const spot = await page.evaluate(async ({ x, y }) => {
    const { siteInfo } = await import('./src/core/buildings.js'), st = window.__game.state, c = window.__game.cam, a = window.__game.hud.freeArea();
    for (const r of [90, 110, 130, 150]) for (let w = 0; w < 6.3; w += 0.3) {
      const p = [x + Math.cos(w) * r, y + Math.sin(w) * r], sx = (p[0] - c.x) * c.zoom + c.w / 2, sy = (p[1] - c.y) * c.zoom + c.h / 2;
      if (siteInfo(st, p[0], p[1], 0).ok && sx > a.x0 + 20 && sx < a.x1 - 20 && sy > a.y0 + 60 && sy < a.y1 - 20) return p;
    }
    return null;
  }, s);
  soll(spot, 'Neben dem Startort ist Platz für einen Tempel');
  await tapWorld(page, v, spot[0], spot[1]); await wait(page, 400); await shot('2-vorschau');
  const at = await page.evaluate(() => { const b = window.__game.ui.build; return [b.x, b.y]; });
  soll(Math.hypot(at[0] - spot[0], at[1] - spot[1]) < 3, 'Antippen verschiebt die Vorschau');
  const g0 = (await read()).gaben;
  await press(page, v, '[data-act="build-confirm"]'); await wait(page, 500);
  const a = await read();
  soll(a.n === 1 && a.type === 'tempel' && !a.ready, `Tempel steht im Bau: ${JSON.stringify(a)}`);
  soll(g0 - a.gaben > 40, `Der Bau kostet Opfergaben: ${g0.toFixed(0)} → ${a.gaben.toFixed(0)}`);
  await shot('3-im-bau');
  soll(await page.locator('[data-act="upgrade"].off').count() === 1, 'Ausbau ist während der Bauzeit gesperrt');
  await page.evaluate(async () => { const { step } = await import('./src/core/sim.js'), st = window.__game.state; for (let i = 0; i < 30 * 16; i++) step(st, 1 / 30); });
  await wait(page, 500); soll((await read()).ready, 'Nach der Bauzeit ist der Tempel fertig');
  soll(await seen(page, '[data-act="upgrade"]:not(.off)'), 'Danach lässt er sich ausbauen');
  await press(page, v, '[data-act="upgrade"]'); await wait(page, 600); await shot('4-ausgebaut');
  const b = await read(); soll(b.level === 1, `Ausbaustufe steigt: ${b.level}`);
  return `Tempel gebaut, Bauzeit beachtet, Stufe ${b.level + 1}, Opfergaben ${Math.round(b.gaben)} OK`;
}
