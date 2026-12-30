// Alle Regeltexte einmal zeigen und vermessen: Lehren (auch gesperrte), jedes Gebot als Karte, „Ich" je Lehre.
// EPOCH · W, H = Handygröße · NUR=a,b,c
import { press, size, schau, wait } from './lib.mjs';
export const query = '';

export default async function (page, v, shot) {
  const E = process.env.EPOCH || 'stamm', { zeig, will, bericht } = schau(page, shot), ev = (f, a) => page.evaluate(f, a);
  await size(page, v);
  const { lehren, gebote, trials } = await ev(async () => {
    const { DOCTRINES, COMMANDMENTS } = await import('./src/core/data/doctrines.js'), { TRIALS } = await import('./src/core/meta.js');
    return { lehren: Object.keys(DOCTRINES), gebote: Object.keys(COMMANDMENTS), trials: Object.keys(TRIALS) };
  });
  if (will('a')) {
    await ev(([t, e]) => { localStorage.clear(); localStorage.setItem('cult-ascension-meta', JSON.stringify({ relics: 0, owned: [], equipped: [], trials: t, wins: {}, hall: [] })); localStorage.setItem('cult-ascension-founding', JSON.stringify({ epoch: e, cult: { sigil: {} } })); }, [trials, E]);
    await page.reload(); await wait(page, 700); await press(page, v, '[data-act="menu-new"]');
    await press(page, v, '.bfoot .btn'); await wait(page, 300); await press(page, v, '.bfoot .btn');
    for (const id of lehren) { await press(page, v, `[data-act="pick-doc"][data-doc="${id}"]`); await ev((id) => document.querySelector(`[data-doc="${id}"]`).scrollIntoView({ block: 'center' }), id); await zeig(`a-${id}`, 200); }
  }
  for (const [i, id] of lehren.entries()) {
    if (!will('b') && !will('c')) break;
    await page.goto(page.url().split('?')[0] + `?start=${E}&lehre=${id}`); await wait(page, 700);
    const mine = gebote.slice(i * 3, i * 3 + 3);
    if (will('b') && mine.length) {
      await ev(async (ids) => { const { COMMANDMENTS } = await import('./src/core/data/doctrines.js'), { ask } = await import('./src/core/decisions.js'), st = window.__game.state; ask(st, { kind: 'gebot', title: 'Ein weiteres Gebot', text: 'Was sollen die Menschen in deinem Namen tun? Das Gebot gilt bis zum Ende der Runde.', options: ids.map((id) => ({ id, label: COMMANDMENTS[id].name, hint: COMMANDMENTS[id].desc, ok: true })), fallback: ids[0] }); }, mine);
      await zeig(`b-gebote-${i + 1}`, 700); await ev((id) => window.__game.act('choose', { id }), mine[0]); await wait(page, 200);
    }
    if (will('c')) {
      await ev((ids) => { const g = window.__game, c = g.state.cults[0]; c.commandments = ids; g.hud.skipBanner(); }, gebote.slice(i * 2, i * 2 + 2));
      await press(page, v, '#b-me'); await press(page, v, '[data-act="toggle"][data-id="lehre"]'); await zeig(`c-ich-${id}`, 400);
    }
  }
  return bericht('Regeltexte:');
}
