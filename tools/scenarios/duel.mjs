// M5: Herausforderung annehmen, Runden spielen bis zum Ende, Ausgang prüfen; Tod des Spielers.
import { press } from './lib.mjs';

export default async function (page, v, shot) {
  // Rivale 1 neben den Spieler stellen, beide Prophet, Spieler deutlich stärker
  await page.evaluate(() => {
    const st = window.__game.state; const me = st.cults[0], r = st.cults[1];
    const s = st.settlements[st.startSettlement]; s.pop = 500; s.cap = 500; s.f[0] = 200;
    me.tier = 3; r.tier = 2; r.lives = 0; r.leader.x = me.leader.x + 80; r.leader.y = me.leader.y; r.leader.task = null;
    st.challenge = { from: 1, until: st.time + 15 };
  });
  await page.waitForTimeout(500);
  await shot('1-herausforderung');
  await press(page, v, '[data-act="duel-start"]');
  await page.waitForTimeout(300);
  await shot('2-arena');
  for (let i = 0; i < 12; i++) {
    const over = await page.evaluate(() => !window.__game.state.duel || window.__game.state.duel.over);
    if (over) break;
    await press(page, v, `[data-act="duel-move"][data-move="${['schlag', 'schild', 'zeichen'][i % 3]}"]`);
    await page.waitForTimeout(250);
    if (i === 1) await shot('3-runde');
  }
  await shot('4-ende');
  await press(page, v, '[data-act="duel-finish"]');
  await page.waitForTimeout(800);
  await shot('5-nachher');
  const r = await page.evaluate(() => { const st = window.__game.state; return { rival: st.cults[1].alive, lives: st.cults[0].lives, f: Math.round(st.cults[0].followers), duel: !!st.duel }; });
  return `Rivale lebt: ${r.rival}, Seelenfunken ${r.lives}, Anhänger ${r.f}, Duell offen: ${r.duel} ${!r.duel ? 'OK' : 'FEHLGESCHLAGEN'}`;
}
