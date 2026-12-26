// Das Finale: Thron bauen, Erhebung beginnen, durch alle Akte, Letztes Aufbegehren, Sieg und Weiterspielen.
// Danach die andere Seite: Ein Rivale erhebt sich und gewinnt, die Niederlage nennt den Grund.
import { press, soll, wait, until, seen, size, gemeinde } from './lib.mjs';

const ev = (page, f, a) => page.evaluate(f, a);
const band = (page) => ev(page, () => document.getElementById('risebar').textContent.replace(/\s+/g, ' ').trim());
const ruhe = (page) => until(page, () => document.getElementById('banner').classList.contains('hidden'), null, 9000);

export default async function (page, v, shot) {
  await size(page, v);
  await gemeinde(page, { orte: 5, anhaenger: 110, pop: 160, geweiht: true, rang: 2, zeit: 900, phase: 0.2, gaben: 400, einfluss: 400 }); await wait(page, 900);
  // Ein Kraftort braucht eigene Anhänger in der Nähe: notfalls rückt ein Ort heran. Rivalen halten still.
  await ev(page, async () => {
    const st = window.__game.state, { canBuildThrone } = await import('./src/core/rise.js');
    if (!st.kraftorte.some((k) => canBuildThrone(st, 0, k.x, k.y).ok)) { const s = st.settlements.find((o) => o.f[0] > 0), k = st.kraftorte[0]; s.x = k.x - 170; s.y = k.y - 30; }
    for (const c of st.cults.slice(1)) { c.influence = 0; c.offerings = 0; }
  });
  await press(page, v, '#b-build'); await wait(page, 400); await shot('1-bauen');
  await press(page, v, '[data-act="build-pick"][data-type="thron"]'); await wait(page, 900); await shot('2-platz');
  soll(await page.locator('[data-act="build-confirm"]:not(.off)').count() === 1, 'Der vorgeschlagene Kraftort taugt für den Thron');
  await press(page, v, '[data-act="build-confirm"]'); await wait(page, 500);
  soll(await ev(page, () => window.__game.state.buildings.some((b) => b.type === 'thron' && b.cid === 0)), 'Der Thron ist im Bau');
  await ev(page, () => { const st = window.__game.state, b = st.buildings.find((o) => o.type === 'thron' && o.cid === 0); b.done = st.time; Object.assign(st.cults[0].leader, { x: b.x + 420, y: b.y + 60, task: null }); }); await wait(page, 400);
  soll(await seen(page, '[data-act="go-throne"]'), 'Ist er fertig, schickt die Karte dich hin'); await press(page, v, '[data-act="go-throne"]');
  await ev(page, () => { const st = window.__game.state, b = st.buildings.find((o) => o.type === 'thron' && o.cid === 0), L = st.cults[0].leader; L.x = b.x + 40; L.y = b.y + 30; L.task = null; }); await wait(page, 400);
  await press(page, v, '[data-act="rise"]'); await wait(page, 600); await shot('3-beginn');
  soll(await ev(page, () => window.__game.state.cults[0].rise?.act === 0), 'Die Erhebung läuft'); soll(await ruhe(page), 'Die Ansage geht von selbst vorbei');
  soll(/Deine Erhebung.*Gehalten.*Der Ruf/.test(await band(page)), `Das Band nennt Stand und Akt: ${await band(page)}`);
  const p0 = await ev(page, () => window.__game.state.cults[0].rise.p); await wait(page, 1500); soll(await ev(page, (p) => window.__game.state.cults[0].rise.p > p, p0), 'Der Fortschritt steigt');
  for (const [p, act, name] of [[33.5, 1, 'Die Zeichen'], [66.5, 2, 'Die lange Nacht']]) {
    await ev(page, (p) => { const st = window.__game.state; window.__game.act('close-panel'); st.cults[0].rise.p = p; }, p);
    soll(await until(page, (n) => document.getElementById('banner').textContent.toUpperCase().includes(n.toUpperCase()), name), `Ansage „${name}“`); await wait(page, 400); await shot(`4-akt${act + 1}`);
    soll(await ev(page, (a) => window.__game.state.cults[0].rise.act === a, act), `Akt ${act + 1} hat begonnen`); await ruhe(page);
  }
  soll(await until(page, () => window.__game.state.dark > 0.9, null, 9000), 'Im dritten Akt wird es Nacht'); await shot('5-nacht');
  await ev(page, () => { window.__game.state.cults[0].rise.p = 90; });
  soll(await until(page, () => document.querySelector('#overlay [data-screen="duelstart"]')), 'Bei 90 kommt das Letzte Aufbegehren'); await wait(page, 400); await shot('6-aufbegehren');
  soll(/Letztes Aufbegehren/i.test(await page.locator('.duel h2').textContent()), 'Es heißt auch so');
  await press(page, v, '[data-act="duel-decline"]'); await wait(page, 500);
  const p1 = await ev(page, () => window.__game.state.cults[0].rise.p); soll(p1 < 75, `Ausweichen kostet Fortschritt: 90 → ${p1.toFixed(0)}`);
  await ev(page, () => { const st = window.__game.state; st.decision = null; st.cults[0].rise.p = 99.95; });
  soll(await until(page, () => document.querySelector('#overlay [data-screen="ende"].won')), 'Vollendet: Siegesbild'); await wait(page, 500); await shot('7-sieg');
  const w = await ev(page, () => { const g = window.__game; return { won: g.state.won, tier: g.state.cults[0].tier, hall: g.meta.hall.length, relics: g.meta.relics, text: document.querySelector('.end').textContent }; });
  soll(w.won && w.tier === 3 && w.hall === 1 && w.relics > 0, `Gott, im Buch, mit Reliquien: ${JSON.stringify({ ...w, text: '' })}`); soll(/Du bist ein Gott/i.test(w.text), 'Der Titel sagt es');
  await press(page, v, '[data-act="win-continue"]'); const t = await ev(page, () => window.__game.state.time); await wait(page, 500); soll(await ev(page, (t) => window.__game.state.time > t && !window.__game.state.outcome, t), 'Weiterspielen geht');

  // ---------- Der Rivale gewinnt ----------
  await page.reload(); await wait(page, 900); await size(page, v);
  await gemeinde(page, { anhaenger: 60, rang: 1, zeit: 900, phase: 0.2 });
  const n = await ev(page, async () => {
    const st = window.__game.state, r = st.cults[1], { addBuilding } = await import('./src/core/buildings.js'), { startRise } = await import('./src/core/rise.js'), L = st.cults[0].leader, k = [...st.kraftorte].sort((a, b) => Math.hypot(b.x - L.x, b.y - L.y) - Math.hypot(a.x - L.x, a.y - L.y))[0];
    const own = st.settlements.filter((o) => !(o.f[0] > 0)).slice(0, 5); for (const s of own) { s.pop = s.cap = 160; s.f = { 1: 130 }; s.faith = { 1: 70 }; s.holy = 1; }
    r.tier = 2; r.followers = 650; r.net = own.map((s) => s.id); r.heart = own[0].id; const b = addBuilding(st, 1, 'thron', k.x, k.y, { cost: 0 }); b.done = st.time; Object.assign(r.leader, { x: k.x + 30, y: k.y + 20, task: null });
    const ok = startRise(st, 1); return ok.ok ? r.leaderName : ok.reason;
  });
  soll(await until(page, () => document.getElementById('banner').textContent.includes('erhebt sich')), `Die Ansage warnt vor ${n}`); await wait(page, 500); await shot('8-rivale');
  await ruhe(page); soll((await band(page)).includes(`${n} erhebt sich`), `Das Band zeigt den Rivalen: ${await band(page)}`);
  soll(await seen(page, '#risebar [data-act="go-throne"]'), 'Mit dem Knopf zum Stören'); await wait(page, 600); await shot('9-band');
  soll(await until(page, () => window.__game.state.tut?.cur === 'stoeren', null, 6000), 'Der Hinweis erklärt, was jetzt hilft');
  await ev(page, () => { const r = window.__game.state.cults[1]; Object.assign(r.rise, { p: 99.9, act: 2, stand: 2 }); Object.assign(r.leader, { x: window.__game.state.buildings.find((b) => b.id === r.rise.bid).x, y: window.__game.state.buildings.find((b) => b.id === r.rise.bid).y, task: null }); });
  soll(await until(page, () => document.querySelector('#overlay [data-screen="ende"].lost')), 'Der Rivale vollendet: Bild der Niederlage'); await wait(page, 500); await shot('10-niederlage');
  const l = await ev(page, () => ({ out: window.__game.state.outcome, title: document.querySelector('.end h1').textContent, text: document.querySelector('.end p').textContent }));
  soll(l.out === 'lose' && l.title === `${n} ist ein Gott` && l.text.length > 30, `Die Niederlage nennt den Grund: ${l.title}`);
  soll(await seen(page, '.end [data-act="menu-new"]'), 'Eine neue Runde ist einen Tipp entfernt');
  return `Thron, drei Akte, Aufbegehren, Sieg (+${w.relics} Reliquien), dann „${l.title}“ OK`;
}
