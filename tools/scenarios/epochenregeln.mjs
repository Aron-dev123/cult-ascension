// Die eigene Regel jeder Epoche über die Oberfläche: Nachtfeuer, Geschenk mit Freibrief, Senden mit Skandal.
import { press, soll, wait, until, seen, size, gemeinde } from './lib.mjs';

const ev = (page, f, a) => page.evaluate(f, a);
const start = async (page, v, e) => { await page.goto(`${page.url().split('?')[0]}?start=${e}`); await wait(page, 900); await size(page, v); return gemeinde(page, { orte: 1, anhaenger: 40, pop: 120, glaube: 55, rang: 1, zeit: 200, phase: 0.2, gaben: 200 }); };
const oeffne = (page, id) => ev(page, (id) => { const g = window.__game; g.act('close-panel'); g.ui.selected = id; }, id);

export default async function (page, v, shot) {
  // ---------- Stammeszeit: Feuer und Nacht ----------
  let [id] = await start(page, v, 'stamm'); await oeffne(page, id); await wait(page, 400);
  soll(!(await seen(page, '[data-act="fire"]')), 'Mittags gibt es kein Nachtfeuer');
  await ev(page, () => { window.__game.state.phase = 0.7; }); await wait(page, 500); await shot('1-dunkel');
  soll(await page.locator('#panel .tag', { hasText: 'dunkel' }).count() === 1, 'Nachts warnt die Ortskarte: dunkel');
  const g0 = await ev(page, () => window.__game.state.cults[0].offerings); await press(page, v, '[data-act="fire"]'); await wait(page, 500); await shot('2-hell');
  const f = await ev(page, (id) => { const st = window.__game.state; return { lit: st.settlements[id].lit > st.time, gaben: st.cults[0].offerings }; }, id);
  soll(f.lit && f.gaben < g0 - 6, `Das Nachtfeuer brennt und kostet Gaben: ${g0.toFixed(0)} → ${f.gaben.toFixed(0)}`);
  soll(await page.locator('#panel .tag', { hasText: 'hell' }).count() === 1 && !(await seen(page, '[data-act="fire"]')), 'Jetzt ist der Ort hell, ein zweites Feuer wird nicht angeboten');

  // ---------- Mittelalter: Gunst der Herren ----------
  await start(page, v, 'mittel');
  id = await ev(page, () => { const st = window.__game.state, s = st.settlements.find((o) => o.lord), L = st.cults[0].leader; s.f[0] = 10; s.faith[0] = 60; s.lord.favour = { 1: 20 }; L.x = s.x + 40; L.y = s.y + 30; L.task = null; window.__game.act('center'); return s.id; });
  await oeffne(page, id); await wait(page, 500); await shot('3-herrin');
  for (let i = 1; i <= 3; i++) { await press(page, v, '[data-act="gift"]'); await wait(page, 350); }
  const m = await ev(page, async (id) => { const { canPreach } = await import('./src/core/actions.js'), st = window.__game.state, L = st.settlements[id].lord; return { mine: L.favour[0], foe: L.favour[1], charter: L.charter, gaben: st.cults[0].offerings, foePreach: canPreach(st, 1, id).ok, name: L.name }; }, id);
  soll(m.mine > 70 && m.foe < 10, `Geschenke heben deine Gunst und drücken fremde: ${m.mine.toFixed(0)} zu ${m.foe.toFixed(0)}`);
  soll(m.charter === 0 && !m.foePreach, 'Mit dem Freibrief darf der Rivale dort nicht mehr predigen'); soll(await page.locator('#panel', { hasText: 'Du hältst den Freibrief' }).count() === 1, 'Die Ortskarte sagt es'); await shot('4-freibrief');

  // ---------- Neuzeit: Sendung und Skandal ----------
  [id] = await start(page, v, 'neu'); await oeffne(page, id); await wait(page, 300);
  soll(!(await seen(page, '[data-act="broadcast"]')), 'Ohne Sendegebiet kein Senden');
  await ev(page, async (id) => { const st = window.__game.state, s = st.settlements[id], { addBuilding } = await import('./src/core/buildings.js'); const b = addBuilding(st, 0, 'statue', s.x + 90, s.y - 60, { cost: 0 }); b.done = st.time; Object.assign(st.cults[0].leader, { x: s.x + 700, y: s.y + 200, task: null }); }, id); await wait(page, 500); await shot('5-sendegebiet');
  const n0 = await ev(page, (id) => ({ f: window.__game.state.settlements[id].f[0], sk: window.__game.state.cults[0].scandal }), id);
  await press(page, v, '[data-act="broadcast"]'); await wait(page, 500); await shot('6-gesendet');
  const n1 = await ev(page, (id) => { const c = window.__game.state.cults[0]; return { f: window.__game.state.settlements[id].f[0], sk: c.scandal, task: c.leader.task, n: c.stats.broadcasts }; }, id);
  soll(n1.n === 1 && n1.f > n0.f && !n1.task, `Senden wirkt aus der Ferne: ${n0.f.toFixed(1)} → ${n1.f.toFixed(1)}`); soll(n1.sk > n0.sk + 3, `und nährt den Skandal: ${n1.sk.toFixed(1)}`);
  soll(await page.locator('[data-act="broadcast"].off').count() === 1, 'Die nächste Sendung muss warten');
  await press(page, v, '#b-me'); await wait(page, 300); soll(await page.locator('#panel', { hasText: 'Skandal' }).count() === 1, '„Ich“ zeigt den Skandal');
  await ev(page, () => { window.__game.state.cults[0].scandal = 100; });
  soll(await until(page, () => [...document.querySelectorAll('.toast')].some((t) => t.textContent.includes('Enthüllung'))), 'Bei 100 fliegt alles auf'); await wait(page, 300); await shot('7-enthuellung');
  const x = await ev(page, () => window.__game.state.cults[0].scandal); soll(x < 60, `Danach beruhigt sich der Skandal: ${x.toFixed(0)}`);
  return `Nachtfeuer, Freibrief von ${m.name}, Sendung (+${(n1.f - n0.f).toFixed(1)}) und Enthüllung OK`;
}
