// Titelbild zu vier Tageszeiten, Lochwelle am Finger, umklappende Zahlen, „Weniger Bewegung" schaltet beides ab.
// NUR=titel,welle · EPOCH
import { size, soll, wait, press } from './lib.mjs';
export const query = '';

export default async function (page, v, shot) {
  const root = page.url().split('?')[0], only = process.env.NUR?.split(','), will = (t) => !only || only.includes(t), ep = process.env.EPOCH || 'stamm';
  await size(page, v);
  if (will('titel')) for (const [name, h] of [['morgen', 7], ['tag', 13], ['abend', 19], ['nacht', 23]]) {
    await page.evaluate((e) => localStorage.setItem('cult-ascension-founding', JSON.stringify({ epoch: e, cult: { sigil: {} } })), ep);
    await page.goto(`${root}?stunde=${h}`); await wait(page, 1300); await shot(`titel-${name}`);
  }
  if (will('welle')) {
    await page.goto(`${root}?start=${ep}`); await wait(page, 1000); await page.evaluate(() => window.__game.hud.skipBanner());
    const w = () => page.locator('.welle:not([hidden])').count(), tip = (x, y) => page.evaluate(([x, y]) => document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: x, clientY: y, pointerType: 'touch', pointerId: 77 })), [x, y]);
    await tip(180, 420); await wait(page, 150); soll(await w() === 1, 'Die Lochwelle erscheint'); await shot('welle'); await wait(page, 600); soll(await w() === 0, 'und verlischt');
    await page.evaluate(() => { window.__game.state.cults[0].offerings += 200; }); await wait(page, 330); soll(await page.locator('.chip b.falt').count() >= 1, 'Ein großer Sprung faltet die Zahl um'); await shot('zahl');
    await page.evaluate(() => { window.__game.prefs.ruhig = true; }); await tip(180, 420); await wait(page, 100); soll(await w() === 0, '„Weniger Bewegung" schaltet die Welle ab');
  }
  return 'Titelbild zu vier Tageszeiten, Lochwelle und Zahlen OK';
}
