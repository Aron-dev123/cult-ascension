// Alle Bildschirme rund um die Partie: Titel, Gründung, Segen, Prüfungen, Buch der Götter, Optionen.
// W, H = Handygröße · NUR=2,4 zeigt nur diese Bilder · EPOCH = Epoche der Gründung
import { press, size, schau, soll, wait } from './lib.mjs';
export const query = '';
const META = { relics: 95, owned: ['funke', 'gaben', 'wahl', 'zunge', 'stimme'], equipped: ['funke', 'wahl', 'zunge'], trials: ['netz', 'erste'], wins: { stamm: 1 }, hall: [
  { name: 'Sippe der Aschemutter', god: 'die Aschemutter', color: '#e2474b', sigil: { shape: 1, rays: 4, ring: true, rot: 1 }, doctrine: 'glut', epoch: 'stamm', difficulty: 'normal', omens: ['karg'], time: 1840, followers: 512 },
  { name: 'Bund des Stillen Brunnens', god: 'der Stille Brunnen', color: '#3fc1c9', sigil: { shape: 2, rays: 6, ring: false, rot: 0.4 }, doctrine: 'waage', epoch: 'mittel', difficulty: 'schwer', omens: [], time: 2100, followers: 640 }] };

export default async function (page, v, shot) {
  const E = process.env.EPOCH || 'stamm', { zeig, will, bericht } = schau(page, shot);
  await size(page, v);
  await page.evaluate(() => localStorage.clear()); await page.reload(); await wait(page, 900);
  await zeig('0-neuling', 900);
  if (will('1')) { await press(page, v, '[data-page="buch"]'); await zeig('1-leeresbuch'); }
  await page.evaluate(([m, e]) => { localStorage.setItem('cult-ascension-meta', JSON.stringify(m)); localStorage.setItem('cult-ascension-founding', JSON.stringify({ epoch: e, cult: { sigil: {} } })); }, [META, E]);
  await page.reload(); await wait(page, 700);
  await press(page, v, '[data-act="menu-new"]'); await zeig('2-zeit');
  await press(page, v, '.bfoot .btn'); await wait(page, 350); soll(await page.evaluate(() => document.querySelector('.bbody').scrollTop) === 0, 'Die nächste Seite beginnt oben');
  await press(page, v, '[data-shape="2"]'); await press(page, v, '[data-color="#3fc1c9"]'); await zeig('3-kult');
  await page.evaluate(() => { document.querySelector('.bbody').scrollTop = 9999; }); await zeig('4-kult-unten', 200);
  await press(page, v, '.bfoot .btn'); await zeig('5-lehre');
  await page.evaluate(() => { document.querySelector('.bbody').scrollTop = 9999; }); await zeig('6-startort', 300);
  await page.evaluate(() => { document.querySelector('.slots').closest('.card').scrollIntoView({ block: 'start' }); }); await zeig('7-segen-omen', 200);
  await page.evaluate(() => window.__game.act('title')); await wait(page, 300);
  for (const [n, id] of [['8a', 'segen'], ['8b', 'pruefungen'], ['8c', 'buch'], ['8d', 'einstellungen']]) {
    if (!will(n)) continue;
    await press(page, v, `[data-page="${id}"]`); await zeig(`${n}-${id}`); 
    await page.evaluate(() => { const b = document.querySelector('.bbody'); b.scrollTop = 9999; return b.scrollTop; }).then((top) => (top > 30 ? zeig(`${n}-${id}-unten`, 200) : null));
    await press(page, v, '.bhead .back'); await wait(page, 200);
  }
  return bericht('Rahmen:');
}
