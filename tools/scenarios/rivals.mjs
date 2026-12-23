// M4: Rivalen spielen 90 s (vorgespult, die letzten Sekunden live), Kulte-Panel, Paktangebot.
import { press } from './lib.mjs';

export default async function (page, v, shot) {
  await page.evaluate(async () => {
    const { step } = await import('./src/core/sim.js');
    const g = window.__game;
    for (let i = 0; i < 30 * 82; i++) { step(g.state, 1 / 30); g.state.fx.length = 0; }
    g.ui.speed = 3;
  });
  await page.waitForTimeout(2700);
  await page.evaluate(() => { const g = window.__game; g.cam.zoom = 0.3; g.ui.speed = 1; });
  await page.waitForTimeout(500);
  await shot('1-karte');
  await press(page, v, '#b-cults');
  await page.waitForTimeout(400);
  await shot('2-kulte');
  await page.evaluate(() => { const st = window.__game.state; st.pactOffer = { from: 1, until: st.time + 20 }; });
  await page.waitForTimeout(500);
  await shot('3-angebot');
  await press(page, v, '[data-act="pact-yes"]');
  await page.waitForTimeout(300);
  const r = await page.evaluate(() => { const st = window.__game.state; return { pact: (st.cults[0].pacts[1] || 0) > st.time, rivals: st.cults.slice(1).map((c) => Math.round(c.followers)), b: st.buildings.length }; });
  return `Rivalen ${r.rivals.join('/')}, Gebäude ${r.b}, Pakt ${r.pact ? 'OK' : 'FEHLGESCHLAGEN'}`;
}
