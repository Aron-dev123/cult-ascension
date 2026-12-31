// Alle Karten und Bänder mitten im Spiel, jede einmal angesehen und vermessen.
// EPOCH=stamm|mittel|neu · W, H = Handygröße · LEHRE · NUR=a,b zeigt nur diese Bilder
import { press, size, schau, wait, gemeinde, waehlen, soll } from './lib.mjs';
export const query = `?start=${process.env.EPOCH || 'stamm'}&lehre=${process.env.LEHRE || 'fest'}`;

export default async function (page, v, shot) {
  const { zeig, will, bericht } = schau(page, shot), ev = (f, a) => page.evaluate(f, a);
  const act = (a, d) => ev(([a, d]) => window.__game.act(a, d), [a, d]), zu = () => act('close-panel');
  await size(page, v);
  await zeig('a-start', 700);
  await press(page, v, '#b-preach'); await zeig('b-erster-ort');
  if (will('c')) { await zu(); for (const w of ['followers', 'influence', 'clock']) { await act('res', { what: w }); await zeig(`c-zettel-${w}`, 250); } await act('res', { what: 'clock' }); }
  await zu();
  await gemeinde(page, { rivale: 14, zeit: 215, phase: 0.62, gaben: 190 });
  if (will('d')) { await zeig('d-gebot', 900); } else await wait(page, 700);
  await waehlen(page);
  await ev(() => { const st = window.__game.state; st.cults[0].leader.task = null; st.cults[0].tier = Math.max(1, st.cults[0].tier); });
  if (will('e')) { await press(page, v, '#b-build'); await zeig('e-bauen'); await press(page, v, '.item .body'); await zeig('e-bauen-offen', 250); }
  if (will('f')) { await zu(); await press(page, v, '#b-build'); await press(page, v, '[data-act="build-pick"][data-type="tempel"]'); await zeig('f-bauplatz', 900); await press(page, v, '[data-act="build-confirm"]'); await zeig('f-imbau', 500); await ev(() => { const st = window.__game.state; st.buildings.at(-1).done = st.time; st.cults[0].offerings = 300; }); await zeig('f-ausbau', 500); }
  if (will('g')) { await act('close-panel'); await press(page, v, '#b-powers'); await zeig('g-wunder'); }
  if (will('h')) { await zu(); await ev(() => { const st = window.__game.state; st.settlements[st.startSettlement].plague = 60; window.__game.ui.selected = st.startSettlement; }); await zeig('h-ort', 500); await press(page, v, '.faith'); await zeig('h-ort-glaube', 300); await ev(() => { document.querySelector('#panel .scroll').scrollTop = 999; }); await zeig('h-ort-unten', 200); }
  if (will('i')) { await zu(); await press(page, v, '#b-cults'); await zeig('i-kulte'); await press(page, v, '.rival:nth-child(2)'); await zeig('i-rivale'); await ev(() => { document.querySelector('#panel .scroll').scrollTop = 999; }); await zeig('i-rivale-unten', 200); }
  if (will('j')) { await zu(); await press(page, v, '#b-me'); await zeig('j-ich'); await ev(() => { document.querySelector('#panel .scroll').scrollTop = 999; }); await zeig('j-ich-unten', 200); }
  if (will('k')) {
    await zu(); await ev(async () => { const st = window.__game.state, me = st.cults[0]; me.disciples = []; me.recruitAt = 0; });
    await zeig('k-juengerwahl', 900); await waehlen(page);
    await ev(() => { const me = window.__game.state.cults[0]; me.recruitAt = 1e9; if (!me.disciples.length) me.disciples.push({ id: 7001, name: 'Pelle', trait: 'heiler', sid: null, bid: null, x: me.leader.x, y: me.leader.y, moving: false, doubt: 0 }); window.__game.act('send-start', { did: me.disciples[0].id }); }); await zeig('k-entsenden');
  }
  if (will('l')) {
    await zu(); await ev(async () => { const { fire } = await import('./src/core/events.js'); fire(window.__game.state, 'findelkind'); }); await zeig('l-entscheidung', 700);
    await press(page, v, '.later'); await zeig('l-schmal', 300); await press(page, v, '[data-act="unslim"]'); await press(page, v, '.opt:last-child'); await wait(page, 200);
  }
  if (will('m')) { await ev(() => { const st = window.__game.state; st.pactOffer = { from: 1, until: st.time + 20 }; }); await zeig('m-paktangebot', 400); await act('pact-no'); }
  if (will('n')) { // Wunder mit Ziel
    await zu(); await ev(() => { const st = window.__game.state, me = st.cults[0]; me.influence = 900; me.unlocked.powers = ['vision', 'fuelle', 'schleier', 'zeichen', 'zorn', 'ruf', 'zwietracht', 'wegbruch']; });
    await press(page, v, '#b-powers'); await zeig('n-wunder-alle'); await press(page, v, '[data-act="power"][data-id="wegbruch"]'); await zeig('n-ziel', 900);
    await act('target-cancel'); await zu();
  }
  if (will('o')) { // Randfahnen und Meldungen
    await ev(() => { const g = window.__game, st = g.state, s = st.settlements[st.startSettlement]; st.spot = { x: s.x + 900, y: s.y - 300, kind: 'gaben', until: st.time + 50 }; s.plague = 40; s.riot = st.time + 35; s.riotCid = 0; g.cam.follow = false; g.cam.x = s.x - 700; g.cam.y = s.y + 500; st.fx.push({ type: 'toast', text: 'Eine Seuche sucht deinen Startort heim. Predige dort oder baue ein Heilhaus.', kind: 'bad' }, { type: 'toast', text: 'Neu: Kräuterzelt', kind: 'good' }); });
    await zeig('o-fahnen', 700); await ev(() => { const g = window.__game; g.state.spot = null; g.act('center'); });
  }
  if (will('p')) { await press(page, v, '#b-menu'); await zeig('p-pause'); await press(page, v, '[data-act="page"]'); await zeig('p-optionen'); await press(page, v, '.bhead .back');
    await press(page, v, '[data-page="anleitung"]'); await zeig('p-anleitung'); await ev(() => { document.querySelector('.bbody').scrollTop = 9999; }); await zeig('p-anleitung-unten', 200); await press(page, v, '.bhead .back'); await press(page, v, '[data-act="resume"]'); }
  if (will('r')) { // Fest feiern, Herzort verlegen
    await zu(); const near = (await gemeinde(page, { orte: 2, geweiht: true, zeit: 260, phase: 0.2, gaben: 300, rang: 1 }))[1]; await wait(page, 700);
    await ev((id) => { const g = window.__game, s = g.state.settlements[id]; g.act('goto', { x: s.x, y: s.y }); g.ui.selected = id; }, near); await zeig('r-herzort-moeglich', 900);
    await press(page, v, '[data-act="heart"]'); await zeig('r-herzort-gesetzt', 400); soll(await ev((id) => window.__game.state.cults[0].heart === id, near), 'Der Herzort ist verlegt');
    if (await ev(() => window.__game.state.cults[0].doctrine === 'fest')) { await press(page, v, '[data-act="feast"]'); await zeig('r-fest', 600); soll(await ev((id) => window.__game.state.settlements[id].feast > window.__game.state.time, near), 'Das Fest läuft'); }
    await zu();
  }
  if (will('q')) { await press(page, v, '#b-speed'); await press(page, v, '#b-speed'); await press(page, v, '#b-speed'); await zeig('q-angehalten', 300); }
  return bericht('Schirme:');
}
