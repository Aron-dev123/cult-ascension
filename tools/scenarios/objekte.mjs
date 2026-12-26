// Musterbogen: TEIL=bauten,klein,bau,symbole,thron,fuehrer,fuehrerklein,juenger,menschen,orte  EPOCH=stamm,mittel,neu  NACHT=1  T=3.2
// TEIL=spiel (Handy-Format) stellt alle Bauwerke, eine Bauphase und einen Thron in die echte Karte.
const E = process.env, game = E.TEIL === 'spiel';
export const query = game ? `?start=${E.EPOCH || 'stamm'}` : `objekte.html?${new URLSearchParams({ ...(E.TEIL && { teil: E.TEIL }), ...(E.EPOCH && { epoche: E.EPOCH }), ...(E.NACHT && { nacht: E.NACHT }), ...(E.T && { t: E.T }) })}`;
export default async function (page, v) {
  if (game) {
    if (!v.isMobile) return 'nur Handy-Format';
    const mem = await page.evaluate(async (night) => {
      const g = window.__game, st = g.state, s = st.settlements[st.startSettlement], c = st.cults[0]; g.ui.paused = true; g.cam.follow = false; st.phase = ((st.time = night ? 3870 : 3690) % 360) / 360; s.f[0] = s.pop * 0.8; s.faith[0] = 85; s.holy = 0; c.tier = 1; c.leader.x = s.x - 120; c.leader.y = s.y - 40; c.leader.task = null;
      ['altar', 'tempel', 'statue', 'herberge', 'heilhaus', 'warte', 'speicher', 'schule'].forEach((type, i) => { const a = -1.9 + i * 0.8, r = i % 2 ? 235 : 135; st.buildings.push({ id: 900 + i, cid: i === 7 ? 1 : 0, type, x: s.x + Math.cos(a) * r * 0.72, y: s.y + Math.sin(a) * r, level: i % 3, kraft: false, born: 0, done: i === 3 ? st.time + 5 : 0, ...(i === 3 && { born: st.time - 8 }) }); });
      st.buildings.push({ id: 950, cid: 0, type: 'thron', x: s.x - 105, y: s.y + 130, level: 0, born: 0, done: 0 }); c.rise = { bid: 950, p: 72, act: 2, held: 'leader', disturb: 0, since: 0 }; g.cam.x = s.x; g.cam.y = s.y; g.cam.zoom = 0.8;
      await new Promise((r) => setTimeout(r, 2500)); return (await import('./src/render/sprites.js')).objectMemory() / 1048576;
    }, !!E.NACHT);
    await page.screenshot({ path: `shots/objekte-spiel-${E.EPOCH || 'stamm'}${E.NACHT ? '-nacht' : ''}.png` }); return `Figuren und Bauwerke belegen ${mem.toFixed(1)} MB`;
  }
  if (v.isMobile) return 'nur am großen Bildschirm';
  await page.waitForSelector('body[data-ready]', { timeout: 60000 });
  const ids = await page.evaluate(() => [...document.querySelectorAll('section')].map((s) => s.id));
  for (const id of ids) await page.locator(`#${id}`).screenshot({ path: `shots/objekte-${id}${E.NACHT ? '-nacht' : ''}.png` });
  return `${ids.length} Bögen: ${ids.join(', ')}`;
}
