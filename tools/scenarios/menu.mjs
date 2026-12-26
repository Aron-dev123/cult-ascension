// Titelbild, Segen kaufen, neues Spiel mit Epoche, Schwierigkeit und Karte, Speichern und Weiterspielen nach Neuladen.
import { press, soll, wait } from './lib.mjs';
export const query = '';

export default async function (page, v, shot) {
  await shot('1-titel');
  await page.evaluate(() => localStorage.setItem('cult-ascension-meta', '{"relics":70,"owned":[]}'));
  await page.reload(); await wait(page, 800);
  // Nur Titelbild gesehen und neu geladen: darf kein „Weiterspielen“ entstehen
  soll(await page.locator('[data-act="continue"]').count() === 0, 'Titelbild ohne Spiel bietet „Weiterspielen“ an');
  await page.keyboard.press('Escape');
  soll(await page.locator('[data-act="menu-new"]').count() === 1, 'Escape schließt das Titelbild');

  await press(page, v, '[data-page="segen"]');
  await press(page, v, '[data-act="buy-blessing"][data-id="funke"]');
  const meta = await page.evaluate(() => JSON.parse(localStorage.getItem('cult-ascension-meta')));
  soll(meta.owned.includes('funke') && meta.equipped.includes('funke') && meta.relics < 70, 'Segen gekauft, bezahlt und angelegt');
  await shot('2-segen');
  await press(page, v, '.bhead .back');
  await press(page, v, '[data-act="menu-new"]');
  await press(page, v, '[data-act="pick-epoch"][data-epoch="neu"]');
  await press(page, v, '[data-act="pick-diff"][data-diff="schwer"]');
  await page.fill('#seed', '777');
  await shot('3-auswahl');
  await press(page, v, '[data-act="found-go"]');
  await wait(page, 3000); await shot('4-neuzeit');
  const read = () => page.evaluate(() => { const s = window.__game.state; return { e: s.epoch, seed: s.seed, d: s.difficulty, rivals: s.cults.length - 1, t: s.time, lives: s.cults[0].lives, over: window.__game.hud.overlayOpen }; });
  const a = await read();
  soll(a.e === 'neu' && a.seed === 777 && a.d === 'schwer' && a.rivals === 4, `Auswahl kommt im Spiel an: ${JSON.stringify(a)}`);
  soll(a.lives === 3, `Segen „Zweiter Atem“ wirkt: ${a.lives} Seelenfunken`);
  soll(a.t > 1 && !a.over, 'Das Spiel läuft nach dem Start');

  await page.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
  await page.reload(); await wait(page, 1000); await shot('5-weiter');
  const still = await read(); await wait(page, 600);
  soll((await read()).t === still.t, 'Hinter dem Titelbild steht die Zeit');
  await press(page, v, '[data-act="continue"]'); await wait(page, 500);
  const b = await read();
  soll(b.seed === 777 && b.e === 'neu' && b.t >= a.t - 0.5 && b.t > still.t, `Weiterspielen setzt fort: ${a.t.toFixed(1)} → ${b.t.toFixed(1)}`);
  // Pause hält an, „Weiter“ löst sie
  await press(page, v, '#b-menu'); const p = await read(); await wait(page, 500);
  soll((await read()).t === p.t, 'Pause hält die Zeit an');
  await press(page, v, '[data-act="resume"]'); await wait(page, 500); soll((await read()).t > p.t, 'Nach der Pause geht es weiter');
  return `Epoche ${a.e}, Karte ${a.seed}, ${a.rivals} Rivalen, ${a.lives} Seelenfunken, Zeit ${a.t.toFixed(1)} → ${b.t.toFixed(1)} nach Neuladen OK`;
}
