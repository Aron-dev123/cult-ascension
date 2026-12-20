// M6: Titelbild, Neues Spiel mit Epoche/Schwierigkeit, Speichern und Weiterspielen nach Neuladen.
import { press } from './lib.mjs';

export const query = '';

export default async function (page, v, shot) {
  await shot('1-titel');
  await page.evaluate(() => localStorage.setItem('cult-ascension-meta', '{"relics":70,"owned":[]}'));
  await page.reload();
  await page.waitForTimeout(800);
  // Nur Titelbild gesehen und neu geladen: darf kein „Weiterspielen“ entstehen
  const ghost = await page.locator('[data-act="continue"]').count();
  await page.keyboard.press('Escape');
  const titleStays = await page.locator('[data-act="menu-new"]').count();
  await press(page, v, '[data-act="blessings"]');
  await press(page, v, '[data-act="buy-blessing"][data-id="funke"]');
  await shot('1b-segen');
  await press(page, v, '[data-act="menu-back"]');
  await press(page, v, '[data-act="menu-new"]');
  await press(page, v, '[data-act="pick-epoch"][data-epoch="neu"]');
  await press(page, v, '[data-act="pick-diff"][data-diff="schwer"]');
  await page.fill('#seed', '777');
  await shot('2-auswahl');
  await press(page, v, '[data-act="menu-start"]');
  await page.waitForTimeout(3000);
  await shot('3-neuzeit');
  const before = await page.evaluate(() => { const s = window.__game.state; return { e: s.epoch, seed: s.seed, rivals: s.cults.length - 1, t: s.time, lives: s.cults[0].lives }; });
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await page.reload();
  await page.waitForTimeout(1000);
  await shot('4-weiter');
  await press(page, v, '[data-act="continue"]');
  await page.waitForTimeout(500);
  const after = await page.evaluate(() => { const s = window.__game.state; return { e: s.epoch, seed: s.seed, t: s.time }; });
  const ok = ghost === 0 && titleStays === 1 && before.lives === 3 && before.e === 'neu' && before.seed === 777 && before.rivals === 4 && after.seed === 777 && after.t >= before.t - 0.5;
  return `Kein Geister-Spielstand: ${ghost === 0}, Escape lässt Titel: ${titleStays === 1}, Segen gekauft, Seelenfunken ${before.lives}, Epoche ${before.e}, Seed ${before.seed}, Rivalen ${before.rivals}, Zeit ${before.t.toFixed(1)} → nach Neuladen ${after.t.toFixed(1)} ${ok ? 'OK' : 'FEHLGESCHLAGEN'}`;
}
