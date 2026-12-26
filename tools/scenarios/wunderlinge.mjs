// Zeigt alle zehn seltenen Überraschungen (state.wonder) bei Tag, einige bei Nacht. EPOCH wählt die Epoche.
const ep = process.env.EPOCH || 'stamm';
export const query = `?start=${ep}`;
export default async function (page, v, shot) {
  if (!v.isMobile) return 'nur Handy-Format';
  await page.setViewportSize({ width: 375, height: 640 });
  const kinds = await page.evaluate(async () => {
    const { step } = await import('./src/core/sim.js');
    const { WONDER_KINDS } = await import('./src/core/surprises.js');
    const g = window.__game, st = g.state, me = st.cults[0], home = st.settlements[st.startSettlement];
    for (let i = 0; i < 900; i++) { step(st, 1 / 30); st.fx.length = 0; }
    st.decision = null; st.queue = []; me.recruitAt = 1e9; me.tier = 1; home.f[0] = home.pop * 0.7; st.tut = { step: 999, since: 0 };
    g.cam.follow = false; g.ui.paused = true; return WONDER_KINDS;
  });
  const missing = [];
  for (const kind of kinds) for (const phase of ['wolke', 'tuer', 'papierwal'].includes(kind) ? [0.25, 0.75] : [0.25]) {
    const ok = await page.evaluate(async ([kind, phase]) => {
      const { startWonder } = await import('./src/core/surprises.js');
      const g = window.__game, st = g.state; st.wonder = null; let w = null;
      for (let i = 0; i < 60 && !w; i++) w = startWonder(st, kind);
      if (!w) { const h = st.settlements[st.startSettlement]; w = st.wonder = { kind, x: h.x + 130, y: h.y + 40, vx: 10, vy: 0, sid: h.id, sid2: (h.id + 1) % st.settlements.length, held: 0, wet: [] }; }
      w.from = st.time - 5; w.until = st.time + 60; if (kind === 'singstein') w.held = 0.4; if (kind === 'wolke') { const h = st.settlements[st.startSettlement]; w.x = h.x + 30; w.y = h.y - 60; }
      if (kind === 'scherenkind') { const s = st.settlements[w.sid], e = st.settlements[w.sid2]; st.roads.push({ id: 9999, a: s.id, b: e.id, ax: s.x, ay: s.y, cx: (s.x + e.x) / 2 + 20, cy: (s.y + e.y) / 2 + 20, bx: e.x, by: e.y, len: Math.hypot(s.x - e.x, s.y - e.y), cut: 0, cutout: true, until: st.time + 200 }); }
      st.phase = phase; st.fx.length = 0; g.cam.zoom = 1.3; g.cam.x = w.x; g.cam.y = w.y + 20; return !!w;
    }, [kind, phase]);
    if (!ok) missing.push(kind);
    await page.waitForTimeout(1500); await shot(`${ep}-${kind}${phase > 0.5 ? '-nacht' : ''}`);
  }
  if (missing.length) throw new Error('fehlt: ' + missing.join(', '));
  return `${ep}: ${kinds.length} Überraschungen gezeichnet`;
}
