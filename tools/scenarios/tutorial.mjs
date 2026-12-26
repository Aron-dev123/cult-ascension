// Die ersten Minuten eines Neulings, nur mit dem, was die Hinweise sagen. Dazu: abschaltbar, übersteht Neuladen,
// wiederholt sich in der nächsten Runde nicht.
import { press, soll, wait, until, seen } from './lib.mjs';
export const query = '';

const hint = (page) => page.evaluate(() => { const c = document.getElementById('coach'), p = document.getElementById('pointer'), r = p.getBoundingClientRect(); return { shown: !c.classList.contains('hidden'), text: c.textContent, ring: !p.hidden, x: r.left + r.width / 2, y: r.top + r.height / 2, key: window.__game.state.tut?.cur, done: Object.keys(window.__game.state.tut?.done || {}) }; });
const says = (page, word, ms = 9000) => until(page, (w) => { const c = document.getElementById('coach'); return !c.classList.contains('hidden') && c.textContent.includes(w); }, word, ms);
// Tippen, wohin der Lochring zeigt
async function followRing(page, v) { await until(page, () => !document.getElementById('pointer').hidden); await wait(page, 350); const h = await hint(page); soll(h.ring, `Der Hinweis „${h.text}“ zeigt auf sein Ziel`); if (v.hasTouch) await page.touchscreen.tap(h.x, h.y); else await page.mouse.click(h.x, h.y); await wait(page, 350); }

export default async function (page, v, shot) {
  await page.evaluate(() => localStorage.clear()); await page.reload(); await wait(page, 700);
  await press(page, v, '[data-act="menu-new"]'); await press(page, v, '[data-act="found-go"]');
  const t0 = Date.now(), town = await page.evaluate(() => { const st = window.__game.state; st.next = null; return st.settlements[st.startSettlement].name; });
  soll(await until(page, () => !document.getElementById('banner').classList.contains('hidden')), 'Zum Start sagt das Spiel, worum es geht'); await wait(page, 500); await shot('1-ansage');
  soll(await says(page, town), 'Der erste Hinweis nennt den Startort'); await shot('2-tippen');
  await followRing(page, v);
  soll(await says(page, 'predigen'), 'Danach geht es ums Predigen'); await wait(page, 300); await shot('3-predigen');
  await followRing(page, v);
  soll(await page.evaluate(() => window.__game.state.cults[0].leader.task?.kind === 'preach'), 'Der Lochring führt zur ersten Predigt');
  soll(Date.now() - t0 < 60000, 'Die erste Predigt läuft in der ersten Minute');
  await page.evaluate(() => { window.__game.ui.speed = 3; });
  for (let i = 0; i < 12; i++) { if (await page.evaluate(() => window.__game.state.cults[0].followers >= 6)) break; await press(page, v, '[data-act="preach-here"]'); await wait(page, 1300); }
  soll(await says(page, 'Heiligtum', 12000), 'Dann kommt der Hinweis zum Bauen'); await wait(page, 200); await shot('4-bauen');
  soll((await hint(page)).done.includes('predigen'), 'Predigen gilt als gelernt');
  await page.evaluate(() => { window.__game.act('close-panel'); }); await wait(page, 300);
  await followRing(page, v); soll(await seen(page, '[data-act="build-pick"][data-type="altar"]'), 'Der Ring führt zum Bauen');
  await followRing(page, v); await wait(page, 500); await followRing(page, v);
  soll(await page.evaluate(() => window.__game.state.cults[0].stats.built === 1), 'Das erste Heiligtum steht');
  await page.evaluate(() => { window.__game.act('close-panel'); });
  soll(await says(page, 'müde', 12000), 'Danach schickt der Hinweis zum nächsten Ort'); await wait(page, 300); await shot('5-weiter');

  // ✕ legt weg, und Neuladen bringt weder Erledigtes noch Weggelegtes zurück
  await press(page, v, '#coach .cx'); await wait(page, 400);
  soll(!(await hint(page)).shown, '✕ legt den Hinweis weg'); soll(await page.locator('.toast', { hasText: 'Optionen' }).count() === 1, 'Eine Meldung verrät, wo man alle abschaltet');
  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
  await page.reload(); await wait(page, 700); await press(page, v, '[data-act="continue"]'); await wait(page, 1500);
  const again = await hint(page);
  soll(['predigen', 'bauen', 'weiter'].every((k) => again.done.includes(k)) && !['predigen', 'bauen', 'weiter'].includes(again.key), `Der Fortschritt übersteht das Neuladen: ${again.done}`);

  // Neue Runde: Gelerntes wird nicht wiederholt
  const fresh = async () => { await page.evaluate(() => window.__game.act('to-title')); await wait(page, 300); await press(page, v, '[data-act="menu-new"]'); await press(page, v, '[data-act="found-go"]'); await wait(page, 4600); return hint(page); };
  soll(!(await fresh()).shown, 'In der nächsten Runde bleiben gelernte Hinweise weg');
  // Aus- und wieder einschalten beginnt von vorn
  const toggle = async () => { await press(page, v, '#b-menu'); await press(page, v, '[data-page="einstellungen"]'); await press(page, v, '[data-act="tips"]'); await wait(page, 200); await press(page, v, '.bhead .back'); await press(page, v, '[data-act="resume"]'); await wait(page, 900); };
  await toggle(); soll(await page.evaluate(() => JSON.parse(localStorage.getItem('cult-ascension-meta')).tipsOff === true), 'Hinweise sind abgeschaltet und gespeichert');
  await toggle(); soll((await hint(page)).key === 'predigen', 'Wieder eingeschaltet beginnen sie von vorn');
  await toggle(); await page.reload(); await wait(page, 700); await press(page, v, '[data-act="continue"]'); await wait(page, 1200);
  soll(!(await hint(page)).shown, 'Abgeschaltet bleibt abgeschaltet, auch nach Neuladen');
  return 'Ring führt zur ersten Predigt und zum ersten Bau, ✕, Neuladen, nächste Runde und Abschalten OK';
}
