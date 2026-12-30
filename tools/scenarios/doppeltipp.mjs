// Ein Doppeltipp gilt einmal: Duell, Pakt, Bauen, Ausbauen und Wahlkarten lösen nichts Zweites aus.
import { soll, wait, size, gemeinde, until } from './lib.mjs';
export const query = '?start=mittel';

export default async function (page, v) {
  await size(page, v);
  const ev = (f, a) => page.evaluate(f, a), neu = async (o) => { await page.goto(page.url()); await wait(page, 900); await size(page, v); return gemeinde(page, { orte: 2, anhaenger: 60, pop: 140, rang: 2, zeit: 300, gaben: 900, einfluss: 400, ...o }); };
  const oeffne = async (ui) => { await ev((u) => { const g = window.__game; g.act('close-panel'); Object.assign(g.ui, u); }, ui); await wait(page, 500); };
  // Zweimal an dieselbe Stelle, schnell wie ein Finger
  const doppelt = async (sel) => {
    const el = page.locator(sel).first(); await el.scrollIntoViewIfNeeded(); await wait(page, 350); const b = await el.boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2;
    const tipp = () => (v.hasTouch ? page.touchscreen.tap(x, y) : page.mouse.click(x, y)), eins = tipp(); await wait(page, 90); await Promise.all([eins, tipp()]); await wait(page, 500);
  };

  await neu(); await oeffne({ sheet: 'build' }); await doppelt('[data-act="build-pick"][data-type="tempel"]');
  soll(await ev(() => window.__game.ui.build?.type === 'tempel' && !window.__game.state.buildings.some((b) => b.cid === 0)), 'Erst kommt die Platzwahl, gebaut wird mit dem nächsten Tipp');
  await doppelt('[data-act="build-confirm"]'); await ev(() => { const g = window.__game, b = g.state.buildings.find((o) => o.cid === 0); b.done = g.state.time; }); await wait(page, 500);
  await doppelt('[data-act="upgrade"]'); soll(await ev(() => window.__game.state.buildings.find((o) => o.cid === 0).level) === 1, 'Ausbauen kauft genau eine Stufe');

  await neu(); await ev(() => { const s = window.__game.state; s.rng = 5; s.cults[1].ai.grudge = null; }); await oeffne({ selLeader: 1 });
  await doppelt('[data-act="offer-pact"]'); soll(await ev(() => !window.__game.state.cults[0].stats.broken), 'Ein eben geschlossener Pakt bleibt bestehen');

  await neu(); await ev(async () => { const { ask } = await import('./src/core/decisions.js'), g = window.__game; for (const n of [1, 2]) ask(g.state, { kind: 'probe', title: `Karte ${n}`, text: 'Test', options: [{ id: 'abweisen', label: 'Weiterschicken', hint: 'nichts', ok: true }, { id: 'aufnehmen', label: 'Aufnehmen', hint: 'nichts', ok: true }], fallback: 'abweisen', data: { sid: 0, n: 1 }, time: 30 }); });
  await until(page, () => document.querySelector('#decision [data-act="choose"]')); await wait(page, 500); const erste = await ev(() => window.__game.state.decision.title);
  await doppelt('#decision [data-act="choose"]'); const zweite = await ev(() => window.__game.state.decision?.title); soll(zweite && zweite !== erste, `Die zweite Karte wartet auf eine eigene Wahl: ${erste}, dann ${zweite}`);

  await neu(); await ev(() => { const g = window.__game, me = g.state.cults[0], r = g.state.cults[1]; r.tier = 2; r.leader.x = me.leader.x + 60; r.leader.y = me.leader.y; r.leader.task = null; g.state.challenge = { from: 1, until: g.state.time + 15 }; }); await wait(page, 900);
  await doppelt('[data-act="duel-start"]'); const d = () => ev(() => { const d = window.__game.state.duel; return { runde: d.round, frei: !d.divine[d.a] }; }); let q = await d(); soll(q.frei && q.runde === 0, `Kämpfen löst keinen Zug aus: ${JSON.stringify(q)}`);
  await doppelt('[data-act="duel-move"][data-move="schild"]'); q = await d(); soll(q.runde === 1, `Ein Zug ist eine Runde: ${JSON.stringify(q)}`);
  return 'Bauen, Ausbauen, Pakt, Wahlkarten, Kämpfen und Duellzug gelten je einmal OK';
}
