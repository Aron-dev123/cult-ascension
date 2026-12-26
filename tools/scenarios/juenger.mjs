// Jünger: Berufung, Entsendung über „Ich“ und die Karte, Ankunft und Wirkung, Versetzen, Zurückrufen.
import { tapWorld, press, soll, wait, until, seen, size, gemeinde } from './lib.mjs';

const jetzt = (page) => page.evaluate(() => window.__game.state.cults[0].disciples.map((d) => ({ id: d.id, name: d.name, trait: d.trait, sid: d.sid, moving: d.moving })));
const vor = (page, s) => page.evaluate(async (s) => { const { step } = await import('./src/core/sim.js'), st = window.__game.state; for (let i = 0; i < 30 * s; i++) step(st, 1 / 30); }, s);

export default async function (page, v, shot) {
  await size(page, v);
  const [home, near] = await gemeinde(page, { orte: 2, anhaenger: 60, pop: 160, rang: 1, zeit: 200 });
  await page.evaluate(() => { window.__game.state.cults[0].recruitAt = 0; });
  soll(await until(page, () => document.querySelectorAll('#decision.big .opt').length === 3), 'Drei Kandidaten stellen sich vor'); await wait(page, 700); await shot('1-wahl');
  const t0 = await page.evaluate(() => window.__game.state.time); await wait(page, 400); soll(await page.evaluate((t) => window.__game.state.time === t, t0), 'Das Spiel wartet auf die Wahl');
  await page.evaluate(() => { const d = window.__game.state.decision; d.options[1] = { ...d.options[1], id: 'redner', label: `${d.data.names[d.options[1].id]}, Redner` }; d.data.names.redner = d.options[1].label.split(',')[0]; }); await wait(page, 300);
  await press(page, v, '#decision [data-id="redner"]'); await wait(page, 400);
  let [d] = await jetzt(page);
  soll(d?.trait === 'redner' && d.sid === null, `Der Gewählte folgt dir: ${JSON.stringify(d)}`);
  soll(await page.locator('#b-me.fresh').count() === 1, 'Die Lasche „Ich“ zeigt den Neuzugang an');

  await press(page, v, '#b-me'); await wait(page, 300); await shot('2-ich');
  await press(page, v, '[data-act="send-start"]'); await wait(page, 300); soll(await seen(page, '[data-act="send-cancel"]'), 'Der Zielstreifen erscheint');
  const at = (id) => page.evaluate((id) => { const g = window.__game, s = g.state.settlements[id]; g.cam.follow = false; g.cam.x = s.x; g.cam.y = s.y + 60; g.cam.zoom = 0.7; return { x: s.x, y: s.y }; }, id);
  let p = await at(near); await wait(page, 300); await shot('3-ziel'); await tapWorld(page, v, p.x, p.y); await wait(page, 400);
  [d] = await jetzt(page); soll(d.sid === near && d.moving, `Er bricht auf: ${JSON.stringify(d)}`); soll(await until(page, (n) => [...document.querySelectorAll('.toast')].some((t) => t.textContent.includes(`${n} bricht auf`)), d.name, 1500), 'Eine Meldung bestätigt es sofort'); await wait(page, 250); await shot('4-unterwegs');
  await vor(page, 20); [d] = await jetzt(page); soll(d.sid === near && !d.moving, 'Er kommt an');
  const f0 = await page.evaluate((id) => window.__game.state.settlements[id].f[0], near); await vor(page, 30);
  const f1 = await page.evaluate((id) => window.__game.state.settlements[id].f[0], near); soll(f1 > f0 + 0.5, `Der Redner bekehrt von selbst: ${f0.toFixed(1)} → ${f1.toFixed(1)}`);

  // Versetzen über die Ortskarte
  await page.evaluate((id) => { const g = window.__game; g.act('close-panel'); g.ui.selected = id; }, home); await wait(page, 400);
  await press(page, v, '[data-act="send-pick"]'); await wait(page, 400);
  [d] = await jetzt(page); soll(d.sid === home, 'Über die Ortskarte zieht er um');
  await vor(page, 20); await wait(page, 300); soll(await page.locator('#panel .tag', { hasText: d.name }).count() === 1, 'Die Ortskarte nennt ihn');
  // Zurückrufen
  await press(page, v, '#b-me'); await press(page, v, '[data-act="send-start"]'); await wait(page, 300); await press(page, v, '[data-act="send-home"]'); await wait(page, 300);
  [d] = await jetzt(page); soll(d.sid === null, 'Zurückgerufen begleitet er dich wieder');
  await press(page, v, '#b-me'); await wait(page, 300); soll(await page.locator('#panel', { hasText: 'wartet auf einen Auftrag' }).count() === 1, '„Ich“ zeigt ihn als frei'); await shot('5-zurueck');
  return `${d.name} berufen, entsandt, ${(f1 - f0).toFixed(1)} bekehrt, versetzt, zurückgerufen OK`;
}
