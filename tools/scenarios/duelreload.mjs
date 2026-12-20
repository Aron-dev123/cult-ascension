// Abschluss-Review: Ein Duell übersteht Neuladen (kein Entkommen vor dem Tod).
import { press } from './lib.mjs';

export const query = '';

export default async function (page, v, shot) {
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForTimeout(600);
  await press(page, v, '[data-act="menu-new"]');
  await press(page, v, '[data-act="menu-start"]');
  await page.waitForTimeout(500);
  await page.evaluate(() => {
    const st = window.__game.state; const me = st.cults[0], r = st.cults[1];
    me.tier = 2; r.tier = 2; me.lives = 0;
    r.leader.x = me.leader.x + 80; r.leader.y = me.leader.y; r.leader.task = null;
    st.challenge = { from: 1, until: st.time + 15 };
  });
  await page.waitForTimeout(500);
  await press(page, v, '[data-act="duel-start"]');
  await press(page, v, '[data-act="duel-move"][data-move="schild"]');
  const round = await page.evaluate(() => window.__game.state.duel.round);
  await page.reload();
  await page.waitForTimeout(800);
  await press(page, v, '[data-act="continue"]');
  await page.waitForTimeout(500);
  await shot('nach-neuladen');
  const r = await page.evaluate(() => { const d = window.__game.state.duel; return { duel: !!d, round: d?.round, screen: !!document.querySelector('[data-act="duel-move"],[data-act="duel-finish"]') }; });
  const ok = r.duel && r.round === round && r.screen;
  return `Duell nach Neuladen: ${r.duel}, Runde ${r.round}/${round}, Duellbild offen: ${r.screen} ${ok ? 'OK' : 'FEHLGESCHLAGEN'}`;
}
