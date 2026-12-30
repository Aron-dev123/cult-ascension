// Geschichten sichtbar: Rivale spricht, Ort tuschelt, Beinamen, Ortsgeschichte, Gerüchte zum Nachlesen, Legende am Ende.
// EPOCH · W, H · NUR
import { press, size, schau, soll, until, wait, gemeinde } from './lib.mjs';
export const query = `?start=${process.env.EPOCH || 'stamm'}`;

export default async function (page, v, shot) {
  const { zeig, will, bericht } = schau(page, shot), ev = (f, a) => page.evaluate(f, a);
  await size(page, v); await gemeinde(page, { orte: 3, anhaenger: 90, rang: 1, zeit: 400, phase: 0.2, gaben: 200, rivale: 20 }); await wait(page, 900);
  for (let i = 0; i < 3; i++) { await ev(() => window.__game.hud.skipBanner()); await wait(page, 350); }
  await ev(() => { const g = window.__game; g.hud.queue = []; for (const t of g.hud.shown) t.until = 0; g.act('center'); });
  const fx = (o) => ev((o) => { window.__game.state.fx.push(o); }, o), blase = (k) => page.locator(`.bubble.${k}:not(.out)`).count(), meldung = (t) => page.locator('.toast', { hasText: t }).count();
  if (will('a')) { // Rivale im Bild: Blase am Kopf. Danach außerhalb: nur, was dir gilt, als Meldung
    await ev(() => { const st = window.__game.state, L = st.cults[1].leader, me = st.cults[0].leader; L.x = me.x + 70; L.y = me.y - 30; L.task = null; L.path = null; L.dead = 0; }); await wait(page, 200);
    await fx({ type: 'say', cid: 1, group: 'neid', text: 'Beeindruckend. Wer hat dir geholfen? Nur Namen, bitte.' }); await wait(page, 200);
    soll(await blase('say') === 1, 'Der Rivale spricht in einer Blase'); await zeig('a-rivale', 200);
    await ev(() => { const st = window.__game.state, L = st.cults[1].leader; L.x += 2500; }); await wait(page, 500); soll(await blase('say') === 0, 'Geht er weg, verschwindet die Blase');
    await fx({ type: 'say', cid: 1, group: 'neid', text: 'Das hört hier niemand.' }); await wait(page, 200); soll(await meldung('Das hört hier niemand') === 0, 'Neid aus der Ferne bleibt ungehört');
    await fx({ type: 'say', cid: 1, group: 'drohung', text: 'Man redet über dich. Ich habe nur angefangen.' }); soll(await until(page, () => [...document.querySelectorAll('.toast')].some((t) => t.textContent.includes('Man redet über dich'))), 'Eine Drohung kommt auch aus der Ferne an');
  }
  if (will('b')) { // Gerücht am Ort
    await ev(() => window.__game.act('center')); await wait(page, 500);
    await ev(() => { const g = window.__game, st = g.state, text = 'Man hört: In den Hütten wird nur noch geflüstert, und zwar über dich und deinen neuen Umhang.'; st.rumors.push({ t: st.time, text, cid: 0, sid: st.startSettlement }); st.fx.push({ type: 'rumor', text, cid: 0, sid: st.startSettlement }); }); await wait(page, 200);
    soll(await blase('rumor') === 1, 'Das Gerücht hängt am Ort'); await zeig('b-geruecht', 200);
    await press(page, v, '#b-cults'); await wait(page, 200); await ev(() => { document.querySelector('#panel .scroll').scrollTop = 9999; }); soll(await page.locator('#panel .talk').count() >= 1, 'Unter Kulte lässt es sich nachlesen'); await zeig('b-kulte'); await ev(() => window.__game.act('close-panel'));
  }
  if (will('c')) { // Beinamen
    await ev(() => { const st = window.__game.state; st.tale.names = { 0: { id: 'tisch', t: st.time }, 1: { id: 'finger', t: st.time } }; st.fx.push({ type: 'epithet', cid: 0, text: 'mit dem langen Tisch', name: '' }); }); await wait(page, 250);
    soll(await meldung('mit dem langen Tisch') === 1, 'Dein neuer Beiname wird gemeldet');
    await press(page, v, '#b-me'); await zeig('c-ich'); await ev(() => { const g = window.__game; g.act('close-panel'); g.act('leader', { id: 1 }); }); await zeig('c-rivale'); await ev(() => window.__game.act('close-panel'));
  }
  if (will('d')) { // Ortsgeschichte
    await ev(() => { const g = window.__game; g.ui.selected = g.state.startSettlement; }); await wait(page, 400); await ev(() => { document.querySelector('#panel .scroll').scrollTop = 9999; }); soll((await page.locator('#panel .sage p').textContent()).length > 40, 'Der Ort erzählt seine Geschichte'); await zeig('d-ort'); await ev(() => window.__game.act('close-panel'));
  }
  if (will('e')) { // Ende mit Legende, danach steht sie im Buch der Götter
    await ev(async () => { const st = window.__game.state, { noteDeed } = await import('./src/core/rumors.js'); for (const [what, who, wen] of [['zorn', 0, 1], ['verrat', 1, 0], ['sieg', 0, 1], ['tempel', 0, null]]) noteDeed(st, { what, who, wen, sid: st.startSettlement }); st.won = true; st.wonAt = 1720; st.outcome = 'win'; st.fx.push({ type: 'victory' }); }); await wait(page, 700);
    await zeig('e-sieg', 600); await press(page, v, '.tale summary'); soll(await page.locator('.tale[open] p').count() >= 4, 'Die Legende hat mindestens vier Sätze'); await zeig('e-legende', 300);
    await ev(() => window.__game.act('title')); await wait(page, 300); await press(page, v, '[data-page="buch"]'); await zeig('e-buch');
    await press(page, v, '.tale summary'); soll(await page.locator('.hall .tale[open] p').count() >= 4, 'Das Buch der Götter bewahrt sie auf'); await zeig('e-buch-offen', 300);
  }
  return bericht('Geschichten:');
}
