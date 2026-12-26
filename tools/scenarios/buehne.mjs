// Bühnen und Finale: Erhebung in drei Akten (eigene und fremde), Duell mit göttlichem Zug, Sieg, Niederlage.
// EPOCH · W, H · LEHRE · NUR
import { press, size, schau, wait, gemeinde } from './lib.mjs';
export const query = `?start=${process.env.EPOCH || 'stamm'}&lehre=${process.env.LEHRE || 'glut'}`;

export default async function (page, v, shot) {
  const { zeig, will, bericht } = schau(page, shot), ev = (f, a) => page.evaluate(f, a);
  await size(page, v); await wait(page, 300);
  await gemeinde(page, { orte: 5, anhaenger: 110, pop: 160, geweiht: true, rang: 2, zeit: 900, phase: 0.2, gaben: 400, einfluss: 400 });
  await wait(page, 900);
  if (will('a') || will('b') || will('c')) {
    await ev(async () => {
      const g = window.__game, st = g.state, me = st.cults[0], { buildThrone, startRise, canBuildThrone } = await import('./src/core/rise.js');
      const k = st.kraftorte.find((o) => canBuildThrone(st, 0, o.x, o.y).ok) || st.kraftorte[0];
      const s = st.settlements.find((o) => o.f[0] > 0); if (!canBuildThrone(st, 0, k.x, k.y).ok) { s.x = k.x - 170; s.y = k.y - 30; }
      buildThrone(st, 0, k.x, k.y); const b = st.buildings.at(-1); b.done = st.time; me.leader.x = b.x + 40; me.leader.y = b.y + 30; me.leader.task = null; g.ui.selBuilding = b.id; g.cam.follow = true;
    });
    if (will('a')) await zeig('a-thron', 900);
    await press(page, v, '[data-act="rise"]'); if (will('a')) { await zeig('a-ansage', 700); await wait(page, 2600); await zeig('a-akt1'); await ev(() => window.__game.act('close-panel')); await zeig('a-akt1-frei'); }
    if (will('b')) { await ev(() => { window.__game.state.cults[0].rise.p = 45; }); await zeig('b-zeichen', 900); await wait(page, 3000); await ev(() => { const st = window.__game.state; st.decision = null; st.cults[0].rise.p = 71; }); await zeig('b-nacht-ansage', 900); await wait(page, 3600); await zeig('b-akt3', 2500); }
    if (will('c')) {
      await ev(async () => {
        const st = window.__game.state, me = st.cults[0], r = st.cults[1], { addBuilding } = await import('./src/core/buildings.js');
        const k = [...st.kraftorte].sort((a, b) => Math.hypot(b.x - me.leader.x, b.y - me.leader.y) - Math.hypot(a.x - me.leader.x, a.y - me.leader.y))[0];
        r.tier = 2; for (const s of st.settlements.filter((o) => !(o.f[0] > 0)).slice(0, 4)) { s.pop = s.cap = 160; s.f = { 1: 130 }; s.faith = { 1: 70 }; s.holy = 1; }
        const b = addBuilding(st, 1, 'thron', k.x, k.y, { cost: 0 }); b.done = st.time; r.leader.x = k.x + 30; r.leader.y = k.y + 20; r.leader.task = null;
        r.rise = { bid: b.id, p: 58, act: 1, held: 'leader', disturb: 0, since: st.time, peak: 58, stand: 0, rival: null, bund: [], callT: 0, repelled: false, safe: 0 };
        window.__game.cam.zoom = 0.6;
      });
      await zeig('c-wettlauf', 900); await ev(() => { const g = window.__game; g.act('show-throne', { id: g.state.cults[1].rise.bid }); g.ui.selBuilding = g.state.cults[1].rise.bid; }); await zeig('c-fremder-thron', 1200);
      await ev(() => { const st = window.__game.state; st.cults[0].rise = null; st.cults[1].rise.p = 90; st.decision = null; window.__game.act('close-panel'); }); await zeig('c-aufbegehren', 900);
    }
    await ev(() => { const st = window.__game.state; for (const c of st.cults) c.rise = null; st.decision = null; st.queue = []; st.challenge = null; st.dark = 0; st.phase = 0.2; });
    await wait(page, 300);
  }
  if (will('d') || will('e') || will('f')) {
    await ev(() => { const st = window.__game.state, me = st.cults[0], r = st.cults[1]; r.tier = 2; r.lives = 0; r.leader.dead = 0; r.leader.x = me.leader.x + 80; r.leader.y = me.leader.y; r.leader.task = null; const t = st.settlements.find((o) => o.f[1] > 0); t.pop = 500; t.f[1] = 380; me.duelReady = r.duelReady = 0; st.challenge = { from: 1, until: st.time + 15 }; });
    await zeig('d-herausforderung', 800); await press(page, v, '[data-act="duel-start"]'); await zeig('d-arena', 500);
    await press(page, v, '[data-move="schlag"]'); await zeig('d-treffer', 260); await wait(page, 900);
    await press(page, v, '[data-move="goettlich"]'); await zeig('d-goettlich', 300); await wait(page, 900); await zeig('d-verbraucht', 100);
    for (let i = 0; i < 14; i++) { if (await ev(() => !window.__game.state.duel || window.__game.state.duel.over)) break; await press(page, v, `[data-move="${['schlag', 'schild', 'zeichen'][i % 3]}"]`); await wait(page, 120); }
    await zeig('d-ende', 1000); await press(page, v, '[data-act="duel-finish"]'); await zeig('d-danach', 600); await wait(page, 200);
  }
  await ev(() => { const st = window.__game.state, me = st.cults[0]; me.leader.dead = 0; me.tier = 3; st.won = true; st.wonAt = 1730; st.fx.push({ type: 'victory' }); }); await zeig('e-sieg', 700);
  await ev(() => { document.getElementById('overlay').scrollTop = 9999; }); await zeig('e-sieg-unten', 200);
  await press(page, v, '[data-act="win-continue"]');
  await ev(() => { const st = window.__game.state; st.outcome = 'lose'; st.won = false; st.fx.push({ type: 'defeat', reason: 'rise', cid: 1 }); }); await zeig('f-niederlage', 800);
  await ev(() => { document.getElementById('overlay').scrollTop = 9999; }); await zeig('f-niederlage-unten', 200);
  return bericht('Bühne:');
}
