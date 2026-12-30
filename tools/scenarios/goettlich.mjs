// Göttliche Züge: jede der sechs Lehren zeigt im Duell ihre eigene Papierszene, links für dich, rechts für den Rivalen.
// EPOCH · W, H
import { size, soll, wait } from './lib.mjs';
export const query = `?start=${process.env.EPOCH || 'stamm'}`;

export default async function (page, v, shot) {
  await size(page, v);
  const ids = await page.evaluate(async () => Object.keys((await import('./src/core/data/doctrines.js')).DOCTRINES)), seen = [];
  await page.evaluate(() => { const st = window.__game.state; st.next = { kind: 'pilger', at: 1e9, sid: null, x: null, y: null, ready: false }; for (const c of st.cults) { c.tier = 2; c.lives = 3; } window.__game.hud.skipBanner(); });
  for (const [i, id] of ids.entries()) {
    await page.evaluate(async ([id, foe]) => {
      const g = window.__game, st = g.state, { duelScreen } = await import('./src/ui/duelui.js'); st.cults[0].doctrine = id; st.cults[1].doctrine = foe;
      st.duel = { a: 0, b: 1, hp: { 0: 72, 1: 61 }, round: 3, tell: { shown: 'schlag' }, divine: { 0: true }, over: false, last: { move: 'schlag', other: 'schild', divine: true, otherDivine: foe !== id, result: 'sieg', da: 0, db: 28 } };
      g.ui.paused = true; g.hud.overlay('<div></div>', { cls: 'leer' }); g.hud.overlay(duelScreen(st, true), { cls: 'fight' });
    }, [id, i % 2 ? id : ids[(i + 1) % ids.length]]);
    soll(await page.locator('.szene').count() >= 1, `${id} hat eine Szene`);
    await wait(page, 380); await shot(`${id}-1`); await wait(page, 380); await shot(`${id}-2`); seen.push(id);
  }
  await page.evaluate(() => { window.__game.state.duel = null; window.__game.hud.closeOverlay(); });
  return `${seen.length} göttliche Züge mit eigener Szene OK`;
}
