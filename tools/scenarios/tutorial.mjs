// M7: Tutorial-Hinweise erscheinen, heben Knöpfe hervor und rücken weiter.
import { press } from './lib.mjs';

const coach = (page) => page.evaluate(() => {
  const el = document.getElementById('coach');
  return { shown: !el.hidden, text: el.textContent, hint: [...document.querySelectorAll('.act.hint')].map((b) => b.id).join(',') };
});

export default async function (page, v, shot) {
  await page.evaluate(() => localStorage.removeItem('cult-ascension-meta'));
  await page.waitForTimeout(400);
  const a = await coach(page);
  await shot('1-start');
  await page.evaluate(() => { const st = window.__game.state; st.settlements[st.startSettlement].f[0] = 10; st.cults[0].offerings = 40; });
  await page.waitForTimeout(800);
  const b = await coach(page);
  await shot('2-bauen');
  await press(page, v, '[data-act="tips-off"]');
  await page.waitForTimeout(400);
  const c = await coach(page);
  const ok = a.shown && a.text.includes('zweimal') && b.hint === 'b-build' && !c.shown;
  return `Schritt 1 sichtbar: ${a.shown}, Bauen hervorgehoben: ${b.hint || '-'}, nach ✕ aus: ${!c.shown} ${ok ? 'OK' : 'FEHLGESCHLAGEN'}`;
}
