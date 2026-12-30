// Alle acht Wunder über einer Gemeinde: Ankündigung, Höhepunkt, Nachwirkung. Zuschauer verstärken und lassen Laternen steigen.
// EPOCH · NACHT=1 · NUR=vision,zorn · Bilder: <wunder>-1 bis -4 nach 0,3 · 0,8 · 1,7 · 3,5 s
import { size, soll, wait, gemeinde } from './lib.mjs';
export const query = `?start=${process.env.EPOCH || 'stamm'}`;

export default async function (page, v, shot) {
  if (!v.isMobile) return 'nur Handy-Format';
  await size(page, v); const night = !!process.env.NACHT, only = process.env.NUR?.split(','), ev = (f, a) => page.evaluate(f, a);
  await gemeinde(page, { orte: 3, anhaenger: 90, rang: 2, zeit: 300, phase: night ? 0.75 : 0.25, einfluss: 9999, rivale: 30 }); await wait(page, 900);
  for (let i = 0; i < 4; i++) { await ev(() => window.__game.hud.skipBanner()); await wait(page, 200); }
  const ids = await ev(async () => { const { POWER_IDS } = await import('./src/core/powers.js'); const g = window.__game; g.state.cults[0].unlocked.powers = [...POWER_IDS]; g.prefs.vibration = false; g.meta.tipsOff = true; return POWER_IDS; });
  const done = [];
  for (const id of ids) {
    if (only && !only.includes(id)) continue;
    const r = await ev(async ([id, night]) => {
      const { usePower, aim } = await import('./src/core/powers.js'), g = window.__game, st = g.state, s = st.settlements[st.startSettlement], me = st.cults[0];
      st.phase = night ? 0.75 : 0.25; me.influence = 9999; me.cd = {}; me.leader.x = s.x + 20; me.leader.y = s.y + 60; g.renderer.particles?.clear?.(); g.act('center');
      const spots = [[s.x, s.y], [s.x + 60, s.y - 40], ...st.roads.slice(0, 400).map((r) => { const p = r.path?.[Math.floor((r.path?.length ?? 0) / 2)]; return p ? [p.x ?? p[0], p.y ?? p[1]] : null; }).filter(Boolean).sort((a, b) => Math.hypot(a[0] - s.x, a[1] - s.y) - Math.hypot(b[0] - s.x, b[1] - s.y)), ...st.settlements.map((o) => [o.x, o.y]), ...st.buildings.map((b) => [b.x, b.y])];
      const at = spots.find(([x, y]) => aim(st, 0, id, x, y).ok); if (!at) return null;
      g.cam.follow = false; g.cam.zoom = 0.75; g.cam.x = at[0]; g.cam.y = at[1]; g.hud.queue = [];
      const n = st.fx.length, ok = usePower(st, 0, id, { x: at[0], y: at[1] }), e = st.fx.slice(n).find((o) => o.type === 'power'); if (e) { g.cam.x = e.x; g.cam.y = e.y; } return { ok, boosted: st.fx.slice(n).some((e) => e.type === 'power' && e.boosted) };
    }, [id, night]);
    soll(r?.ok, `${id} lässt sich wirken`); done.push(id + (r.boosted ? '+' : ''));
    for (const [k, t] of [[1, 300], [2, 500], [3, 900], [4, 1800]]) { await wait(page, t); await shot(`${id}-${k}`); }
  }
  if (!only || only.includes('finsternis')) { await ev(async () => { const { fire } = await import('./src/core/events.js'); window.__game.hud.queue = []; fire(window.__game.state, 'finsternis'); }); await wait(page, 4200); await shot('finsternis'); }
  return `${done.join(', ')} OK (+ = Zuschauer)`;
}
