// Optionen: jeder Schalter wirkt, gilt auch im Spiel und bleibt nach Neuladen. Dazu bekommt der Klang die richtigen
// Zustände. Der Browser läuft ohne Bildschirm und stumm, zu hören ist nie etwas.
import { press, soll, wait, until, size, gemeinde } from './lib.mjs';
export const query = '';

const G = ['music', 'ambience', 'sfx'];
const an = (page) => page.evaluate(() => Object.fromEntries([...document.querySelectorAll('#overlay [role="switch"]')].map((b) => [b.dataset.id, b.getAttribute('aria-checked') === 'true'])));
const klang = (page) => page.evaluate(() => { const s = window.__game.sound; return { muted: s.muted, ...s.settings, scene: { ...s.nextScene, motif: undefined }, place: { ...s.nextPlace }, music: !!s.music?.playing, ambience: !!s.ambience?.playing, motif: Array.isArray(s.nextScene.motif) || !!s.nextScene.motif }; });

export default async function (page, v, shot) {
  await page.evaluate(() => localStorage.clear()); await page.reload(); await wait(page, 700);
  const sw = (id) => press(page, v, `#overlay [role="switch"][data-id="${id}"]`), open = () => press(page, v, '[data-page="einstellungen"]');
  await open(); await wait(page, 300); await shot('1-optionen');
  let o = await an(page); soll(['master', ...G, 'vibration', 'tips'].every((k) => o[k]) && !o.ruhig, `Anfangs ist alles an, nur „Weniger Bewegung“ nicht: ${JSON.stringify(o)}`);
  soll(await until(page, () => window.__game.sound.music?.playing && window.__game.sound.ambience?.playing), 'Nach der ersten Berührung laufen Musik und Umgebung');
  for (const id of G) { await sw(id); o = await an(page); soll(!o[id] && G.filter((k) => k !== id).every((k) => o[k]) && o.master, `${id} lässt sich einzeln abschalten: ${JSON.stringify(o)}`); await sw(id); }
  await sw('music'); let k = await klang(page); soll(!k.music && k.ambience, 'Musik aus hält nur die Musik an');
  await sw('ambience'); k = await klang(page); soll(!k.ambience, 'Umgebung aus hält sie an'); await sw('ambience');
  await sw('master'); o = await an(page); soll(!o.master && G.every((g) => !o[g]), '„Ton“ schaltet alles aus'); await shot('2-stumm');
  await sw('ambience'); o = await an(page); soll(o.master && o.ambience && !o.music && !o.sfx, `Aus der Stille kommt nur das Angetippte zurück: ${JSON.stringify(o)}`);
  await sw('vibration'); await sw('tips'); await sw('ruhig');
  soll(await page.evaluate(() => document.body.classList.contains('ruhig')), 'Weniger Bewegung wirkt sofort');
  const want = await an(page); await page.reload(); await wait(page, 700); await open(); await wait(page, 200);
  o = await an(page); soll(JSON.stringify(o) === JSON.stringify(want), `Alles bleibt nach Neuladen: ${JSON.stringify(o)}`);
  soll(await page.evaluate(() => document.body.classList.contains('ruhig')), 'Auch die ruhige Darstellung');
  await sw('music'); await sw('sfx'); await press(page, v, '.bhead .back');

  // Der Klang folgt dem Spiel
  const e0 = (await klang(page)).scene; soll(e0.menu === true, 'Am Titelbild spielt die Titelmusik');
  await press(page, v, '[data-act="menu-new"]'); await press(page, v, '[data-act="pick-epoch"][data-epoch="neu"]'); await press(page, v, '[data-act="found-go"]'); await wait(page, 900);
  k = await klang(page); soll(k.scene.epoch === 'neu' && !k.scene.menu && k.scene.tier === 0 && k.scene.rise === null && k.motif, `Neuzeit, Prediger, Tag: ${JSON.stringify(k.scene)}`); soll(k.place.epoch === 'neu' && k.place.town > 0.3, `Umgebung am Ort: ${JSON.stringify(k.place)}`);
  await size(page, v); await gemeinde(page, { orte: 5, anhaenger: 110, pop: 160, geweiht: true, rang: 2, zeit: 900, phase: 0.75 }); await wait(page, 900);
  k = await klang(page); soll(k.scene.tier === 2 && k.scene.night > 0.8 && k.place.night > 0.8, `Halbgott bei Nacht: ${JSON.stringify(k.scene)}`);
  await page.evaluate(async () => { const st = window.__game.state, b = (await import('./src/core/buildings.js')).addBuilding(st, 0, 'thron', st.kraftorte[0].x, st.kraftorte[0].y, { cost: 0 }); b.done = st.time; Object.assign(st.cults[0].leader, { x: b.x + 20, y: b.y + 20, task: null }); (await import('./src/core/rise.js')).startRise(st, 0); st.cults[0].rise.p = 20; });
  await wait(page, 900); k = await klang(page); soll(k.scene.rise >= 20, `Die Erhebung treibt die Musik: ${k.scene.rise}`);
  await page.evaluate(() => { const g = window.__game; g.cam.follow = false; g.cam.x = 5; g.cam.y = 5; }); await wait(page, 900); const far = await klang(page); soll(far.place.town < k.place.town || far.place.water > k.place.water, `Fern der Orte klingt es anders: ${JSON.stringify(far.place)}`);
  // Im Spiel sind die Optionen über die Pause erreichbar und führen zurück
  await press(page, v, '#b-menu'); await open(); await wait(page, 200); await sw('master'); await press(page, v, '.bhead .back'); soll(await page.locator('[data-screen="pause"]').count() === 1, 'Zurück geht es in die Pause'); await press(page, v, '[data-act="resume"]'); await wait(page, 300);
  k = await klang(page); soll(k.muted && !k.music && !k.ambience, 'Stumm ist stumm');
  return 'Schalter wirken einzeln und zusammen, bleiben nach Neuladen, der Klang folgt Epoche, Rang, Nacht, Erhebung und Ort OK';
}
