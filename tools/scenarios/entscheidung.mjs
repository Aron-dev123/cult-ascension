// Entscheidungskarten: Die Uhr läuft weiter, die Karte lässt sich weglegen, Wahl und Folge stimmen überein,
// Unbezahlbares ist gesperrt, nach Ablauf gilt die vorsichtige Wahl.
import { press, pressLocked, soll, wait, until, size, gemeinde } from './lib.mjs';

const los = (page, kind) => page.evaluate(async (k) => { const { fire } = await import('./src/core/events.js'); window.__game.act('close-panel'); fire(window.__game.state, k); }, kind);
const lies = (page) => page.evaluate(() => { const st = window.__game.state, s = st.settlements[st.startSettlement]; return { t: st.time, d: st.decision?.kind ?? null, gaben: st.cults[0].offerings, faith: s.faith[0], pop: s.pop }; });

export default async function (page, v, shot) {
  await size(page, v); await gemeinde(page, { anhaenger: 60, glaube: 50, rang: 1, zeit: 200, gaben: 100 }); await wait(page, 700);
  await los(page, 'findelkind'); soll(await until(page, () => document.querySelectorAll('#decision .opt').length >= 2), 'Die Karte erscheint'); await wait(page, 700); await shot('1-karte');
  const a = await lies(page); await wait(page, 500); soll((await lies(page)).t > a.t, 'Die Zeit läuft weiter');
  soll(await page.evaluate(() => parseFloat(document.querySelector('#decision .fuse').style.getPropertyValue('--p')) < 1), 'Die Lochreihe zeigt die Restzeit');
  await press(page, v, '#decision .later'); await wait(page, 300); soll(await page.locator('#decision .slimcard').count() === 1, 'Weggelegt bleibt ein schmaler Streifen'); await shot('2-schmal');
  await press(page, v, '#b-build'); await wait(page, 300); soll(await page.evaluate(() => getComputedStyle(document.getElementById('panel')).visibility === 'visible'), 'Daneben lässt sich weiterspielen');
  await page.evaluate(() => window.__game.act('close-panel')); await press(page, v, '#decision .slimcard'); await wait(page, 300);
  const b = await lies(page);
  if (v.hasTouch) await press(page, v, '#decision [data-id="aufnehmen"]'); else await page.keyboard.press('1');
  await wait(page, 400); const c = await lies(page);
  soll(c.d === null, 'Nach der Wahl ist die Karte weg'); soll(Math.round(b.gaben - c.gaben) >= 18, `Das Findelkind kostet Gaben: ${b.gaben.toFixed(0)} → ${c.gaben.toFixed(0)}`); soll(c.faith > b.faith + 10, `und stärkt den Glauben: ${b.faith.toFixed(0)} → ${c.faith.toFixed(0)}`);

  // Kein Geld: gesperrt, mit Grund
  await page.evaluate(() => { window.__game.state.cults[0].offerings = 2; }); await los(page, 'fluechtlinge'); await until(page, () => document.querySelector('#decision .opt')); await wait(page, 600); await shot('3-gesperrt');
  soll(await page.locator('#decision .opt.off').count() >= 1, 'Unbezahlbares ist gesperrt'); await pressLocked(page, '#decision .opt.off'); await wait(page, 200);
  soll((await lies(page)).d === 'fluechtlinge' && await page.locator('.toast', { hasText: 'fehlen' }).count() > 0, 'Es sagt den Grund und wählt nichts');
  // Zeit abgelaufen: die vorsichtige Wahl
  const f = await page.evaluate(() => { const st = window.__game.state; st.decision.until = st.time + 0.5; return st.decision.fallback; });
  soll(await until(page, () => window.__game.state.decision === null, null, 4000), 'Nach Ablauf entscheidet das Spiel');
  const e = await lies(page); soll(e.gaben < 10, 'Die vorsichtige Wahl kostet nichts, was du nicht hast');
  return `Annehmen kostet ${(b.gaben - c.gaben).toFixed(0)} Gaben, Glaube +${(c.faith - b.faith).toFixed(0)}, ohne Wahl gilt „${f}“ OK`;
}
