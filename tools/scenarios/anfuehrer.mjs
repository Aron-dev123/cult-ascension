// Anführer und Jünger auf der Karte: Lochtritte, Papierboot, Absicht der Rivalen, Erschöpfung, Tod und Wiederkehr, Jünger bei der Arbeit.
// EPOCH=stamm|mittel|neu · NACHT=1
import { soll, wait } from './lib.mjs';
export const query = `?start=${process.env.EPOCH || 'stamm'}`;

export default async function (page, v, shot) {
  if (!v.isMobile) return 'nur Handy-Format';
  await page.setViewportSize({ width: 375, height: 667 }); const ev = (f, a) => page.evaluate(f, a), ph = process.env.NACHT ? 0.75 : 0.22;
  await ev(async (ph) => {
    const g = window.__game, st = g.state, me = st.cults[0]; st.time = 300; st.phase = ph; st.next = { kind: 'pilger', at: 1e9, sid: null, x: null, y: null, ready: false }; me.tier = 1; me.recruitAt = 1e9; me.commandmentsOffered = 9; g.meta.tipsOff = true; g.cam.zoom = 1.2;
    const { isWater } = await import('./src/core/world.js'), L = me.leader; window.__wasser = null; for (let r = 60; r < 1500 && !window.__wasser; r += 25) for (let k = 0; k < 30; k++) { const x = L.x + Math.cos(k / 30 * 6.283) * r, y = L.y + Math.sin(k / 30 * 6.283) * r; if (x > 150 && y > 150 && x < 2850 && y < 2850 && [0, 1, 2, 3].every((q) => isWater(st.seed, x + q * 40, y))) { window.__wasser = { x, y }; break; } }
    for (let i = 0; i < 5; i++) g.hud.skipBanner();
  }, ph);
  const cam = (cid, name, ms = 0) => ev((cid) => { const g = window.__game, L = g.state.cults[cid].leader; g.cam.follow = false; g.glide = null; g.cam.x = L.x; g.cam.y = L.y; }, cid).then(() => wait(page, ms || 250)).then(() => shot(name));
  // Spur
  await ev(() => { const L = window.__game.state.cults[0].leader; L.task = { kind: 'move', x: L.x + 260, y: L.y + 90 }; }); await wait(page, 4200); await cam(0, '1-spur');
  // Boot
  soll(await ev(() => !!window.__wasser), 'Es gibt Wasser in der Nähe'); await ev(() => { const w = window.__wasser, L = window.__game.state.cults[0].leader; L.x = w.x; L.y = w.y; L.task = { kind: 'move', x: w.x + 200, y: w.y }; }); await wait(page, 700); await cam(0, '2-boot');
  // Absichten: drei Rivalen nebeneinander, von einem Späher gesehen
  await ev(() => { const st = window.__game.state, me = st.cults[0], s = st.settlements[st.startSettlement]; me.leader.x = s.x; me.leader.y = s.y + 200; me.leader.task = null; me.spies = {}; st.cults.slice(1).forEach((c, i) => { me.spies[c.id] = 1e9; c.leader.x = s.x + (i - 1) * 105; c.leader.y = s.y + 110; c.tier = i; c.ai.intent = { kind: ['duell', 'bauen', 'abwerben'][i % 3], cid: 0, sid: s.id }; }); window.__game.ui.paused = true; });
  await cam(2, '3-absicht', 700);
  // Erschöpft
  await ev(() => { const st = window.__game.state, me = st.cults[0]; me.tier = 2; me.duelReady = st.time + 60; st.cults.slice(1).forEach((c, i) => { c.leader.x += (i - 1) * 260; c.leader.y -= 420; }); me.leader.task = null; window.__game.ui.paused = false; }); await wait(page, 200); await cam(0, '4-erschoepft', 500);
  // Tod, Laterne, Wiederkehr
  await ev(() => { const st = window.__game.state, L = st.cults[0].leader; st.cults[0].lives = 2; st.fx.push({ type: 'death', cid: 0, by: 1, x: L.x, y: L.y }); L.dead = 6; }); await cam(0, '5-tod-a', 320); await wait(page, 1300); await shot('5-tod-b');
  soll(await page.evaluate(async () => { const t0 = Date.now(); while (window.__game.state.cults[0].leader.dead > 0 && Date.now() - t0 < 9000) await new Promise((r) => setTimeout(r, 100)); return window.__game.state.cults[0].leader.dead <= 0; }), 'Der Anführer kehrt zurück'); await cam(0, '6-wiederkehr', 350);
  // Jünger mit Auftrag
  await ev(() => { const st = window.__game.state, s = st.settlements[st.startSettlement]; st.cults[0].disciples = ['heiler', 'baumeister', 'redner', 'waechter', 'haendler'].map((trait, k) => ({ id: 950 + k, name: 'J', trait, sid: s.id, bid: null, x: s.x + (k - 2) * 46, y: s.y + 95, doubt: 0 })); window.__game.cam.x = s.x; window.__game.cam.y = s.y + 70; const g = window.__game; g.ui.paused = true; g.renderer.slowFor = -1e9; g.renderer.lowFx = false; g.cam.zoom = 1.6; g.cam.y = s.y + 95; }); for (const [n, t] of [['a', 700], ['b', 1500], ['c', 1500]]) { await wait(page, t); await shot(`7-juenger-${n}`); }
  return 'Spur, Boot, Absichten, Erschöpfung, Tod, Wiederkehr, Jünger OK';
}
