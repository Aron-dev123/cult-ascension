// M3: Aufstieg auslösen (Banner), Offenbarung wirken, Zeichen mit Ziel, Zorn auf Ort.
import { tapWorld, press, startSettlement } from './lib.mjs';

export default async function (page, v, shot) {
  const s = await startSettlement(page);
  await page.evaluate(() => {
    const st = window.__game.state; const s = st.settlements[st.startSettlement];
    s.pop = 300; s.cap = 300; s.f[0] = 45; st.cults[0].influence = 999;
  });
  await page.waitForTimeout(900);
  await shot('1-aufstieg');
  await press(page, v, '#b-powers');
  await page.waitForTimeout(300);
  await shot('2-menue');
  await press(page, v, '[data-act="power"][data-id="vision"]');
  await page.waitForTimeout(500);
  await shot('3-offenbarung');
  await page.evaluate(() => { const st = window.__game.state; st.cults[0].tier = 2; st.settlements[st.startSettlement].plague = 60; });
  await press(page, v, '#b-powers');
  await page.waitForTimeout(300);
  await press(page, v, '[data-act="power"][data-id="zeichen"]');
  await page.waitForTimeout(300);
  await tapWorld(page, v, s.x, s.y);
  await page.waitForTimeout(300);
  await shot('4-ziel');
  await press(page, v, '[data-act="target-confirm"]');
  await page.waitForTimeout(450);
  await shot('5-zeichen');
  const r = await page.evaluate(() => { const st = window.__game.state; return { tier: st.cults[0].tier, plague: st.settlements[st.startSettlement].plague, cd: Object.keys(st.cults[0].cd).length }; });
  return `Stufe ${r.tier}, Seuche ${r.plague}, Abklingzeiten ${r.cd} ${r.plague === 0 && r.cd === 2 ? 'OK' : 'FEHLGESCHLAGEN'}`;
}
