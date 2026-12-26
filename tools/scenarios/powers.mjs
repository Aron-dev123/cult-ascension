// Aufstieg zum Propheten mit Ansage und Gebot, erstes Wunder, dann als Halbgott ein Wunder mit Ziel.
import { tapWorld, press, startSettlement, soll, wait, until, waehlen } from './lib.mjs';

export default async function (page, v, shot) {
  const s = await startSettlement(page), me = () => page.evaluate(() => { const st = window.__game.state, c = st.cults[0], s = st.settlements[st.startSettlement]; return { tier: c.tier, inf: c.influence, gebote: c.commandments.length, cd: Object.keys(c.cd), plague: s.plague, faith: s.faith[0], f: c.followers }; });
  await page.evaluate(() => { const st = window.__game.state, s = st.settlements[st.startSettlement]; s.pop = 300; s.cap = 300; s.f[0] = 45; st.cults[0].influence = 999; st.next = null; });
  soll(await until(page, () => !document.getElementById('banner').classList.contains('hidden')), 'Der Aufstieg wird groß angesagt'); await wait(page, 300);
  await shot('1-aufstieg');
  soll(await page.evaluate(() => document.getElementById('decision').classList.contains('hidden')), 'Die Gebotskarte wartet, bis die Ansage gelesen ist');
  soll(await until(page, () => document.querySelectorAll('#decision.big .opt').length === 3), 'Drei Gebote stehen zur Wahl'); await wait(page, 600); await shot('2-gebot');
  const t0 = await page.evaluate(() => window.__game.state.time); await wait(page, 400);
  soll(await page.evaluate((t) => window.__game.state.time === t, t0), 'Das Spiel wartet auf die Wahl');
  await press(page, v, '#decision .opt'); await wait(page, 300);
  soll((await me()).gebote === 1, 'Das Gebot gilt');
  await waehlen(page);

  await press(page, v, '#b-powers'); await wait(page, 300); await shot('3-menue');
  const a = await me();
  await press(page, v, '[data-act="power"][data-id="vision"]'); await wait(page, 500); await shot('4-vision');
  const b = await me();
  soll(b.cd.includes('vision') && b.inf < a.inf - 20, `Ahnenruf kostet Einfluss und lädt nach: ${a.inf.toFixed(0)} → ${b.inf.toFixed(0)}`);
  soll(b.faith > a.faith + 5 && b.f > a.f, `Ahnenruf stärkt Glaube und bekehrt: Glaube ${a.faith.toFixed(0)} → ${b.faith.toFixed(0)}`);

  await page.evaluate(() => { const st = window.__game.state; st.cults[0].tier = 2; st.cults[0].commandmentsOffered = 9; st.cults[0].recruitAt = 1e9; st.settlements[st.startSettlement].plague = 60; });
  await wait(page, 500); await press(page, v, '#b-powers'); await wait(page, 300);
  soll(await page.locator('[data-act="power"][data-id="vision"].off').count() === 1, 'Ein ladendes Wunder ist gesperrt');
  await press(page, v, '[data-act="power"][data-id="zeichen"]'); await wait(page, 700);
  await tapWorld(page, v, s.x, s.y); await wait(page, 300); await shot('5-ziel');
  await press(page, v, '[data-act="target-confirm"]'); await wait(page, 450); await shot('6-zeichen');
  const c = await me();
  soll(c.plague === 0 && c.cd.includes('zeichen'), `Wolkenruf heilt die Seuche: ${c.plague}`);
  return `Stufe ${c.tier}, ein Gebot, Seuche geheilt, Abklingzeiten ${c.cd.join(', ')} OK`;
}
