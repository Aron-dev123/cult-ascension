// Galerie: lädt alle drei Epochen, prüft auf leere Felder und macht je Abschnitt ein Bild.
// EPOCH=stamm|mittel|neu, TEIL=karte,bauten,thron,anfuehrer,juenger,menschen,orte,wunder,spuren,landschaft,wetter,himmel,selten,effekte,muster, NACHT=1
const E = process.env, eras = E.EPOCH ? [E.EPOCH] : ['stamm', 'mittel', 'neu'];
const url = (ep) => `gallery.html?${new URLSearchParams({ epoche: ep, ...(E.NACHT && { nacht: 1 }), ...(E.TEIL && { teil: E.TEIL }) })}`;
export const query = url(eras[0]);

export default async function (page, v) {
  const root = page.url().split('gallery.html')[0], leer = []; let n = 0;
  if (v.isMobile) await page.setViewportSize({ width: 375, height: 812 });
  for (const ep of eras) {
    if (ep !== eras[0]) await page.goto(root + url(ep));
    await page.waitForSelector('body[data-ready]', { timeout: 90000 });
    const felder = await page.evaluate(() => [...document.querySelectorAll('canvas[data-name]')].map((c) => [c.dataset.name, +(c.dataset.gemalt ?? 0)]));
    n += felder.length; for (const [name, k] of felder) if (!(k > 0.004)) leer.push(`${name}: ${k}`);
    const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (wide > 0) throw new Error(`Seite ist ${wide} px zu breit`);
    // Handy: jeder Abschnitt als Bild; Desktop: drei Abschnitte genügen, um den Aufbau zu prüfen
    const ids = await page.evaluate(() => [...document.querySelectorAll('section > div[id]')].map((d) => d.id));
    for (const id of ids) if (v.isMobile || E.TEIL || /karte|bauten|wunder/.test(id)) await page.locator(`#${id}`).screenshot({ type: 'jpeg', quality: 88, path: `shots/gallery-${v.name}-${id}${E.NACHT ? '-nacht' : ''}.jpg` });
  }
  if (leer.length) throw new Error('leere Felder: ' + leer.join(' · '));
  // Große Bühne öffnet sich, zeigt etwas und schließt wieder
  await page.locator('.feld').first().click(); await page.waitForTimeout(900);
  if (!await page.evaluate(() => { const c = document.querySelector('dialog[open] canvas'); return c && new Set(c.getContext('2d').getImageData(0, 0, 200, 200).data).size > 20; })) throw new Error('Große Bühne bleibt leer');
  await page.keyboard.press('Escape');
  return `${n} Felder in ${eras.length} Epochen, keines leer`;
}
