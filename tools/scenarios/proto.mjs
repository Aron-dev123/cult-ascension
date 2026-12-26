// Prüfstand für den Stil-Wettbewerb: immer dieselbe Szene (Seed 4242, 9 Spielminuten), 375 px breit.
// EPOCH wählt die Epoche (Standard stamm). Bilder: shots/proto-mobil-<epoche>-<name>.png
const ep = process.env.EPOCH || 'stamm';
export const query = `?start=${ep}`;
export default async function (page, v, shot) {
  if (!v.isMobile) return 'nur Handy-Format';
  await page.setViewportSize({ width: 375, height: 812 });
  await page.evaluate(async () => {
    const { step } = await import('./src/core/sim.js');
    const { commandPreach } = await import('./src/core/actions.js');
    const { build, canBuild } = await import('./src/core/buildings.js');
    const { choose } = await import('./src/core/decisions.js');
    const { addDisciple, sendDisciple } = await import('./src/core/disciples.js');
    const g = window.__game, st = g.state, me = st.cults[0], L = me.leader;
    const d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
    const home = st.settlements[st.startSettlement];
    const near = [...st.settlements].sort((a, b) => d(a, home) - d(b, home)).slice(0, 4);
    const put = (cid, type, s, level) => { st.cults[cid].offerings += 200; for (let i = 0; i < 40; i++) { const a = i * 0.4 + 0.3, r = 82 + (i % 4) * 9, x = s.x + Math.cos(a) * r, y = s.y + Math.sin(a) * r; if (canBuild(st, cid, type, x, y).ok) { const b = build(st, cid, type, x, y); if (b) { b.level = level; return; } } } };
    for (let i = 0; i < 30 * 60 * 9; i++) {
      if (!L.task && L.dead <= 0) commandPreach(st, 0, near[Math.floor(i / 400) % 4].id);
      if (i === 5400) { put(0, 'altar', home, 0); put(0, 'tempel', home, 2); put(0, 'statue', home, 1); }
      step(st, 1 / 30); st.fx.length = 0;
      if (st.challenge) st.challenge.until = 0;
      if (st.decision) choose(st, st.decision.fallback ?? st.decision.options.find((o) => o.ok !== false).id);
    }
    // Rivale mit Anhängern und Tempel im Nachbarort
    const n = near[1]; n.f[1] = n.pop * 0.55; n.f[0] = n.pop * 0.25; n.faith[1] = 80; n.faith[0] = 45; put(1, 'tempel', n, 1);
    const r = st.cults[1].leader; r.x = n.x + 20; r.y = n.y + 52; r.task = null;
    me.tier = 2; me.influence = 900; home.f[0] = home.pop * 0.85; home.faith[0] = 88;
    L.x = home.x + 62; L.y = home.y + 34; L.task = null;
    // Vier Jünger: drei begleiten, einer dient am Ort. Dazu eine Ruine am Ortsrand
    for (const t of ['redner', 'waechter', 'haendler', 'heiler']) if (me.disciples.length < 4 && !me.disciples.some((o) => o.trait === t)) addDisciple(st, me, t);
    sendDisciple(st, 0, me.disciples.at(-1).id, home.id); me.recruitAt = 1e9; me.disciples.at(-1).x = home.x + 34; me.disciples.at(-1).y = home.y + 26;
    st.scars.push({ kind: 'ruin', type: 'tempel', x: home.x - 120, y: home.y + 60, cid: 1, level: 1, t: 3680, until: 3920 });
    st.tut = { step: 999, since: 0 }; st.phase = ((st.time = 3690) % 360) / 360; g.ui.paused = true; g.cam.follow = false;
    g.cam.x = (home.x + n.x) / 2; g.cam.y = (home.y + n.y) / 2;
    window.__proto = { home, n };
  });
  const look = async (zoom, time, at) => { await page.evaluate(([zoom, time, at]) => { const g = window.__game, p = window.__proto; g.cam.zoom = zoom; g.state.phase = ((g.state.time = time) % 360) / 360; if (at) { g.cam.x = p[at].x + (at === 'home' ? 30 : 0); g.cam.y = p[at].y; } }, [zoom, time, at]); await page.waitForTimeout(1300); };
  await look(0.8, 3690); await shot(`${ep}-1-tag`);
  await look(1.6, 3690, 'home'); await shot(`${ep}-2-nah`);
  await look(0.3, 3690, 'home'); await shot(`${ep}-3-weit`);
  await look(0.8, 3870, 'home'); await shot(`${ep}-4-nacht`);
  await look(0.8, 3690, 'home');
  await page.evaluate(async () => { const { usePower } = await import('./src/core/powers.js'); const g = window.__game, p = window.__proto; g.ui.paused = false; g.state.cults[0].cd = {}; usePower(g.state, 0, 'zeichen', { x: p.home.x, y: p.home.y }); usePower(g.state, 0, 'vision'); });
  await page.waitForTimeout(450); await shot(`${ep}-5-wunder`);
  await page.evaluate(() => { const g = window.__game; g.ui.paused = true; });
  await page.evaluate(() => document.querySelector('#b-build').click());
  await page.waitForTimeout(400); await shot(`${ep}-6-panel`);
  await page.goto(page.url().split('?')[0]); await page.waitForTimeout(1500); await shot(`${ep}-7-titel`);
  return `${ep}: 7 Bilder`;
}
