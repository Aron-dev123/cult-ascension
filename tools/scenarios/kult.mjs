// Gründung von Hand: Name, Gott, Symbol, Farbe, Lehre und Omen landen so im Spiel, wie sie gewählt wurden.
// Danach: Der Kult wird beim nächsten Mal wieder angeboten, und die Tagesweissagung legt Epoche und Omen fest.
import { press, pressLocked, soll, wait } from './lib.mjs';
export const query = '';

export default async function (page, v, shot) {
  await page.evaluate(() => localStorage.clear()); await page.reload(); await wait(page, 700);
  await press(page, v, '[data-act="menu-new"]');
  await press(page, v, '[data-act="pick-epoch"][data-epoch="mittel"]'); await wait(page, 200); await shot('1-zeit');
  await press(page, v, '.bfoot [data-act="found-step"]');
  await press(page, v, '[data-act="pick-color"][data-color="#a46bf5"]'); await press(page, v, '[data-act="pick-shape"][data-shape="1"]');
  await press(page, v, '[data-act="rays"][data-d="1"]'); await press(page, v, '[data-act="ring"]');
  const before = await page.inputValue('[data-in="god"]');
  await press(page, v, '[data-act="roll-names"]'); await wait(page, 150);
  let rolled = await page.inputValue('[data-in="god"]'); for (let i = 0; i < 5 && rolled === before; i++) { await press(page, v, '[data-act="roll-names"]'); await wait(page, 100); rolled = await page.inputValue('[data-in="god"]'); }
  soll(rolled && rolled !== before, `„Namen würfeln“ bringt einen neuen Gott: ${before} → ${rolled}`);
  await page.fill('[data-in="god"]', 'das Große Vielleicht'); await page.fill('[data-in="name"]', 'Freunde <b>&</b> "Zweifler"'); await page.fill('[data-in="leaderName"]', 'Tante Irmgard');
  await page.evaluate(() => { document.querySelector('.bbody').scrollTop = 0; }); await wait(page, 200); await shot('2-kult');
  await press(page, v, '.bfoot [data-act="found-step"]');
  await pressLocked(page, '[data-act="pick-doc"][data-doc="waage"]'); await wait(page, 200);
  soll(await page.locator('.doc.sel[data-doc="waage"]').count() === 0, 'Eine gesperrte Lehre lässt sich nicht wählen');
  soll(await page.locator('.toast', { hasText: 'Prüfung' }).count() > 0, 'Sie sagt, welche Prüfung fehlt');
  await press(page, v, '[data-act="pick-doc"][data-doc="glut"]');
  for (const id of ['karg', 'kalt', 'naechte']) await press(page, v, `[data-act="omen"][data-id="${id}"]`);
  soll(await page.locator('[data-act="omen"].sel').count() === 2, 'Höchstens zwei Omen'); await shot('3-lehre');
  await press(page, v, '[data-act="found-go"]'); await wait(page, 1500); await shot('4-spiel');
  const s = await page.evaluate(() => { const st = window.__game.state, c = st.cults[0]; return { epoch: st.epoch, name: c.name, god: c.god, leader: c.leaderName, color: c.color, sigil: c.sigil, doctrine: c.doctrine, omens: st.omens, t: st.time, open: window.__game.hud.overlayOpen }; });
  soll(s.epoch === 'mittel' && s.doctrine === 'glut' && s.color === '#a46bf5', `Epoche, Lehre und Farbe: ${JSON.stringify(s)}`);
  soll(s.name === 'Freunde <b>&</b> "Zweifler"' && s.god === 'das Große Vielleicht' && s.leader === 'Tante Irmgard', `Namen: ${s.name}, ${s.god}, ${s.leader}`);
  soll(s.sigil.shape === 1 && s.sigil.rays === 6 && s.sigil.ring === false, `Symbol: ${JSON.stringify(s.sigil)}`);
  soll(s.omens.join() === 'karg,kalt', `Omen: ${s.omens}`); soll(!s.open && s.t > 0, 'Die Runde läuft');
  await page.evaluate(() => window.__game.hud.skipBanner()); await press(page, v, '#b-me'); await wait(page, 400); await shot('5-ich');
  const title = await page.evaluate(() => ({ text: document.querySelector('#panel h3').textContent, html: document.querySelector('#panel h3 b') }));
  soll(title.text === s.name && !title.html, `Der Name steht als Text da, nicht als HTML: ${title.text}`);

  // Der Kult bleibt, auch nach Neuladen
  await page.evaluate(() => window.__game.act('to-title')); await page.reload(); await wait(page, 700); await press(page, v, '[data-act="menu-new"]'); await wait(page, 200);
  soll((await page.locator('.who b').textContent()) === s.name, 'Beim nächsten Mal steht der Kult schon da');
  await press(page, v, '[data-act="pick-daily"]'); await wait(page, 200); await shot('6-tagesweissagung');
  soll(await page.locator('#seed').count() === 0, 'Die Tagesweissagung gibt die Karte vor');
  await press(page, v, '[data-act="found-go"]'); await wait(page, 600);
  const d = await page.evaluate(async () => { const { dailyProphecy } = await import('./src/core/meta.js'), p = dailyProphecy(), st = window.__game.state; return { ok: st.daily && st.seed === p.seed && st.epoch === p.epoch && st.omens.join() === p.omens.join(), epoch: st.epoch, omens: st.omens }; });
  soll(d.ok, `Tagesweissagung kommt im Spiel an: ${JSON.stringify(d)}`);
  return `„${s.name}“, Lehre ${s.doctrine}, Omen ${s.omens.join(' und ')}; Weissagung ${d.epoch} OK`;
}
