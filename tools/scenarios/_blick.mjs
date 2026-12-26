// Wegwerf-Szenario für schnelle Blicke: je Karte ein Bild
import { tapWorld, press, startSettlement } from './lib.mjs';
export const query = `?start=${process.env.EPOCH || 'stamm'}&lehre=${process.env.LEHRE || 'fest'}`;
export default async function (page, v, shot) {
  const W = +process.env.W || 375, H = +process.env.H || 812;
  if (v.isMobile) { await page.setViewportSize({ width: W, height: H }); await page.waitForTimeout(500); }
  const ev = (f, a) => page.evaluate(f, a), wait = (t) => page.waitForTimeout(t), n = (process.env.NUR || 'abcdefgh');
  const s = await startSettlement(page);
  if (n.includes('a')) { await shot('a-start'); await tapWorld(page, v, s.x, s.y); await wait(500); await shot('b-ort'); }
  await ev(async () => {
    const g = window.__game, st = g.state, me = st.cults[0], { build, siteInfo } = await import('./src/core/buildings.js');
    const s = st.settlements[st.startSettlement]; s.pop = 180; s.cap = 200; s.f[0] = 110; s.f[1] = 14; s.faith[1] = 40; s.faith[0] = 62; me.offerings = 190; me.influence = 140; st.phase = ((st.time = 130) % 360) / 360;
    for (const type of ['altar']) search: for (let r = 90; r < 300; r += 20) for (let a = 0; a < 6.28; a += 0.4) { const x = s.x + Math.cos(a) * r, y = s.y + Math.sin(a) * r; if (siteInfo(st, x, y, 0).ok && build(st, 0, type, x, y)) break search; }
  });
  await wait(700); if (n.includes('c')) await shot('c-gebot');
  await ev(() => { const g = window.__game; for (let i = 0; i < 4; i++) { const d = g.state.decision; if (d) g.act('choose', { id: d.options[0].id }); } });
  await wait(900); await ev(() => { const st = window.__game.state; for (let i = 0; i < 4 && st.decision; i++) window.__game.act('choose', { id: st.decision.options[0].id }); });
  if (n.includes('d')) { await ev(() => { window.__game.act('close-panel'); }); await press(page, v, '#b-build'); await wait(400); await shot('d-bauen'); await press(page, v, '#b-powers'); await wait(400); await shot('e-wunder'); await press(page, v, '#b-cults'); await wait(400); await shot('f-kulte'); await press(page, v, '.rival:nth-child(2)'); await wait(400); await shot('g-rivale'); await press(page, v, '#b-me'); await wait(400); await shot('h-ich'); }
  if (n.includes('i')) { await ev(() => window.__game.act('close-panel')); await press(page, v, '#b-build'); await press(page, v, '[data-act="build-pick"][data-type="tempel"]'); await wait(900); await shot('i-platz'); await ev(() => { const g = window.__game; g.act('close-panel'); g.ui.selected = g.state.startSettlement; }); await wait(400); await press(page, v, '.faith'); await wait(400); await shot('j-ort'); }
  if (n.includes('k')) { await ev(async () => { const { fire } = await import('./src/core/events.js'); const g = window.__game; g.act('close-panel'); fire(g.state, 'findelkind'); }); await wait(700); await shot('k-wahl'); }
  return 'ok';
}
