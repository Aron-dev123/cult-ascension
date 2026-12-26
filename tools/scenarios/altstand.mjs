// Ein Spielstand der ersten Fassung liegt im Browser: freundlicher Hinweis, Reliquien und Segen bleiben, genau einmal.
import { press, soll, wait } from './lib.mjs';
export const query = '';

const ALT = { version: 1, epoch: 'mittel', difficulty: 'normal', seed: 99, time: 1234, settlements: [{ id: 0, name: 'Altdorf', x: 1, y: 1, pop: 50, f: { 0: 40 }, faith: { 0: 50 } }], buildings: [], relicsAwarded: 0,
  cults: [{ id: 0, isPlayer: true, name: 'Alter Kult', followers: 200, tier: 2, stats: { gods: 1 }, leader: { x: 0, y: 0 } }] };

export default async function (page, v, shot) {
  await page.evaluate((s) => { localStorage.clear(); localStorage.setItem('cult-ascension-save', JSON.stringify(s)); localStorage.setItem('cult-ascension-meta', JSON.stringify({ relics: 30, owned: ['funke', 'stimme'] })); }, ALT);
  await page.reload(); await wait(page, 900); await shot('1-hinweis');
  const text = await page.locator('#overlay').textContent();
  soll(/Eine neue Welt/.test(text) && /Alle Segen behältst du/.test(text), 'Der Hinweis erklärt freundlich, was los ist');
  const soviel = 10 + 20 + 15;   // 200 Anhänger, Rang Halbgott, ein besiegter Gott
  soll(text.includes(`${soviel} Reliquien`), `Er nennt den Gegenwert der alten Partie (${soviel})`);
  const read = () => page.evaluate(() => ({ meta: JSON.parse(localStorage.getItem('cult-ascension-meta')), save: localStorage.getItem('cult-ascension-save') }));
  const a = await read();
  soll(a.meta.relics === 30 + soviel, `Reliquien: 30 + ${soviel} = ${a.meta.relics}`); soll(a.meta.owned.join() === 'funke,stimme' && a.meta.equipped.length === 2, `Segen bleiben: ${a.meta.owned}`); soll(a.save === null, 'Der alte Stand ist aufgelöst');
  await press(page, v, '[data-act="page"][data-page="segen"]'); await wait(page, 300); await shot('2-segen');
  soll(await page.locator('.item.sel').count() === 2, 'Beide Segen sind angelegt'); await press(page, v, '.bhead .back'); await wait(page, 300);
  soll(await page.locator('[data-act="menu-new"]').count() === 1 && await page.locator('[data-act="continue"]').count() === 0, 'Weiter geht es am Titelbild, ohne „Weiterspielen“');
  await page.reload(); await wait(page, 700);
  const b = await read(); soll(b.meta.relics === a.meta.relics && await page.locator('[data-screen="alt"]').count() === 0, 'Der Hinweis und die Gutschrift kommen nur einmal');
  return `Hinweis gezeigt, ${soviel} Reliquien gutgeschrieben, Segen ${b.meta.owned.join(' und ')} erhalten OK`;
}
