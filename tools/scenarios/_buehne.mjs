import { press } from './lib.mjs';
export const query = `?start=${process.env.EPOCH || 'stamm'}&lehre=${process.env.LEHRE || 'glut'}`;
export default async function (page, v, shot) {
  const W = +process.env.W || 375, H = +process.env.H || 667; if (v.isMobile) await page.setViewportSize({ width: W, height: H });
  const wait = (t) => page.waitForTimeout(t), ev = (f, a) => page.evaluate(f, a);
  await ev(() => { const st = window.__game.state, me = st.cults[0], r = st.cults[1], s = st.settlements[st.startSettlement]; s.pop = 500; s.cap = 500; s.f[0] = 270; me.tier = 2; me.commandmentsOffered = 9; r.tier = 2; r.lives = 0; r.leader.x = me.leader.x + 80; r.leader.y = me.leader.y; r.leader.task = null; const t = st.settlements.find((o) => o.f[1] > 0); t.pop = 500; t.f[1] = 230; st.challenge = { from: 1, until: st.time + 15 }; });
  await wait(700); await shot('1-vor'); await press(page, v, '[data-act="duel-start"]'); await wait(400); await shot('2-arena');
  await press(page, v, '[data-move="schlag"]'); await wait(260); await shot('3-treffer'); await wait(900); await press(page, v, '[data-move="goettlich"]'); await wait(300); await shot('4-goettlich');
  for (let i = 0; i < 14; i++) { if (await ev(() => !window.__game.state.duel || window.__game.state.duel.over)) break; await press(page, v, `[data-move="${['schlag', 'schild', 'zeichen'][i % 3]}"]`); await wait(120); }
  await wait(1000); await shot('5-ende'); await press(page, v, '[data-act="duel-finish"]'); await wait(300);
  await ev(async () => { const g = window.__game, st = g.state, me = st.cults[0]; me.tier = 3; st.won = true; st.wonAt = 1730; st.cults[0].stats.gods = 1; st.fx.push({ type: 'victory' }); }); await wait(700); await shot('6-sieg');
  await press(page, v, '[data-act="win-continue"]'); await ev(() => { const st = window.__game.state; st.outcome = 'lose'; st.won = false; st.fx.push({ type: 'defeat', reason: 'rise', cid: 2 }); }); await wait(800); await shot('7-niederlage');
  return 'ok';
}
