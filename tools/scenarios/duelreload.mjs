// Ein Duell übersteht Neuladen: kein Entkommen vor dem Tod.
import { press, soll, wait } from './lib.mjs';
export const query = '';

export default async function (page, v, shot) {
  await page.evaluate(() => localStorage.clear());
  await page.reload(); await wait(page, 600);
  await press(page, v, '[data-act="menu-new"]');
  await press(page, v, '[data-act="found-go"]'); await wait(page, 500);
  await page.evaluate(() => {
    const st = window.__game.state, me = st.cults[0], r = st.cults[1];
    me.tier = 2; r.tier = 2; me.lives = 0; me.commandmentsOffered = 9; me.recruitAt = 1e9;
    r.leader.x = me.leader.x + 80; r.leader.y = me.leader.y; r.leader.task = null;
    st.challenge = { from: 1, until: st.time + 15 };
  });
  await wait(page, 500);
  await press(page, v, '[data-act="duel-start"]');
  await press(page, v, '[data-act="duel-move"][data-move="schild"]');
  const a = await page.evaluate(() => { const d = window.__game.state.duel; return { round: d.round, hp: d.hp }; });
  await page.reload(); await wait(page, 800);
  await press(page, v, '[data-act="continue"]'); await wait(page, 500);
  await shot('nach-neuladen');
  const b = await page.evaluate(() => { const d = window.__game.state.duel; return d && { round: d.round, hp: d.hp }; });
  soll(b, 'Das Duell läuft nach dem Neuladen weiter');
  soll(b.round === a.round && b.hp[0] === a.hp[0] && b.hp[1] === a.hp[1], `Runde und Lebenspunkte bleiben: ${JSON.stringify(a)} → ${JSON.stringify(b)}`);
  soll(await page.locator('[data-act="duel-move"], [data-act="duel-finish"]').count() > 0, 'Das Duellbild ist offen');
  soll(await page.locator('[data-act="duel-cancel"], [data-act="duel-decline"]').count() === 0, 'Ein laufendes Duell lässt sich nicht abbrechen');
  return `Runde ${b.round}, Lebenspunkte ${b.hp[0]} zu ${b.hp[1]} auch nach dem Neuladen OK`;
}
