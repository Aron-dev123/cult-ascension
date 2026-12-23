// Zusatzprüfung für den Leuchtkasten-Stil: Menüs, Hinweise, Ortsfeld, Kulte, Duell, Banner, Brandloch.
export const query = '';
export default async function (page, v, shot) {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.waitForTimeout(600);
  await page.evaluate(() => document.querySelector('[data-act="menu-new"]').click()); await page.waitForTimeout(400); await shot('neu');
  await page.goto(page.url().split('?')[0] + '?start=' + (process.env.EPOCH || 'stamm')); await page.waitForTimeout(1800); await shot('start');
  await page.evaluate(async () => {
    const { step } = await import('./src/core/sim.js'); const g = window.__game, st = g.state, me = st.cults[0];
    for (let i = 0; i < 30 * 200; i++) { step(st, 1 / 30); st.fx.length = 0; if (st.challenge) st.challenge.until = 0; }
    me.tier = 3; me.influence = 900; st.cults[1].tier = 2; const s = st.settlements[st.startSettlement]; s.f[0] = s.pop * 0.6; s.faith[0] = 22; s.heresy[0] = 12; s.f[2] = s.pop * 0.3; s.faith[2] = 90; s.plague = 0;
    g.ui.selected = s.id; g.cam.follow = false; g.cam.x = s.x; g.cam.y = s.y + 60; g.ui.paused = true; me.leader.x = s.x - 90; me.leader.y = s.y - 60; st.fx.push({ type: 'power', id: 'zorn', x: s.x + 80, y: s.y - 60, cid: 0 });
    st.settlements.find((o) => o !== s && Math.hypot(o.x - s.x, o.y - s.y) < 500).plague = 50;
  });
  await page.waitForTimeout(1500); await shot('ort');
  await page.evaluate(() => { const g = window.__game; g.ui.selected = null; document.querySelector('#b-cults').click(); }); await page.waitForTimeout(600); await shot('kulte');
  await page.evaluate(() => { const g = window.__game, st = g.state; st.cults[1].leader.x = st.cults[0].leader.x + 50; st.cults[1].leader.y = st.cults[0].leader.y; const b = document.querySelector('[data-act="challenge"]'); if (b) b.click(); else document.querySelector('#b-menu').click(); }); await page.waitForTimeout(400); await shot('duell');
  await page.evaluate(() => { document.querySelector('[data-act="duel-start"]')?.click(); }); await page.waitForTimeout(400); await shot('duell2');
  await page.evaluate(() => { const g = window.__game; document.querySelector('#overlay').classList.add('hidden'); g.state.duel = null; g.ui.cultsMenu = false; g.ui.build = { type: 'tempel', x: g.cam.x + 40, y: g.cam.y + 60 }; g.state.fx.push({ type: 'ascend', cid: 0, tier: 3 }); }); await page.waitForTimeout(700); await shot('banner');
  return 'Zusatzbilder';
}
