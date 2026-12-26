// Vergleichsbilder: feste Karte (Seed 4242), 8 Spielminuten Verlauf, drei Zoomstufen.
// Eine Epoche je Lauf: EPOCH=stamm|mittel|neu. Bilder landen in shots/compare-*.
const ep = process.env.EPOCH || 'stamm';
export const query = `?start=${ep}`;
export default async function (page, v, shot) {
  await page.evaluate(async () => {
    const { step } = await import('./src/core/sim.js');
    const { commandPreach } = await import('./src/core/actions.js');
    const g = window.__game, st = g.state;
    const near = [...st.settlements].sort((a, b) => Math.hypot(a.x - st.cults[0].leader.x, a.y - st.cults[0].leader.y) - Math.hypot(b.x - st.cults[0].leader.x, b.y - st.cults[0].leader.y)).slice(0, 4);
    for (let i = 0; i < 30 * 60 * 8; i++) {
      const me = st.cults[0];
      if (!me.leader.task && me.leader.dead <= 0) commandPreach(st, 0, near[Math.floor(i / 400) % 4].id);
      step(st, 1 / 30); st.fx.length = 0;
      if (st.challenge) st.challenge.until = 0;
      if (st.decision) st.decision.until = 0;
    }
    st.tut = { step: 999, since: 0 };
    st.phase = ((st.time = 3600 * 4 + 90) % 360) / 360;           // Mittag
    g.ui.paused = true; g.cam.follow = false;
    const s = st.settlements[st.startSettlement]; g.cam.x = s.x; g.cam.y = s.y;
  });
  for (const [n, z] of [['weit', 0.3], ['mittel', 0.8], ['nah', 1.6]]) {
    await page.evaluate((z) => { window.__game.cam.zoom = z; }, z);
    await page.waitForTimeout(1500);
    await shot(`${ep}-${n}`);
  }
  return `${ep}: 3 Zoomstufen`;
}
