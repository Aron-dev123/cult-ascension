import { press } from './lib.mjs';
export const query = '';
export default async function (page, v, shot) {
  const W = +process.env.W || 375, H = +process.env.H || 812; if (v.isMobile) await page.setViewportSize({ width: W, height: H });
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem('cult-ascension-meta', JSON.stringify({ relics: 95, owned: ['funke', 'gaben', 'wahl', 'zunge', 'stimme'], equipped: ['funke', 'wahl', 'zunge'], trials: ['netz', 'erste'], wins: { stamm: 1 }, hall: [{ name: 'Sippe der Aschemutter', god: 'die Aschemutter', color: '#e2474b', sigil: { shape: 1, rays: 4, ring: true, rot: 1 }, doctrine: 'glut', epoch: 'stamm', difficulty: 'normal', omens: ['karg'], time: 1840, followers: 512 }, { name: 'Bund des Stillen Brunnens', god: 'der Stille Brunnen', color: '#3fc1c9', sigil: { shape: 2, rays: 6, ring: false, rot: 0.4 }, doctrine: 'waage', epoch: 'mittel', difficulty: 'schwer', omens: [], time: 2100, followers: 640 }] })); });
  await page.reload(); await page.waitForTimeout(1300);
  const wait = (t) => page.waitForTimeout(t); await shot('1-titel');
  await press(page, v, '[data-act="menu-new"]'); await wait(500); await shot('2-zeit');
  await press(page, v, '.bfoot .btn'); await wait(300); await press(page, v, '[data-act="roll-names"]'); await press(page, v, '[data-shape="2"]'); await press(page, v, '[data-color="#3fc1c9"]'); await wait(400); await shot('3-kult');
  await press(page, v, '.bfoot .btn'); await wait(500); await shot('4-lehre'); await page.evaluate(() => { document.querySelector('.bbody').scrollTop = 9999; }); await wait(300); await shot('5-lehre-unten');
  await press(page, v, '.bhead .back'); await press(page, v, '.bhead .back'); await press(page, v, '.bhead .back'); await wait(300);
  for (const [n, id] of [['6', 'segen'], ['7', 'pruefungen'], ['8', 'buch'], ['9', 'einstellungen']]) { await press(page, v, `[data-page="${id}"]`); await wait(300); await shot(`${n}-${id}`); await press(page, v, '.bhead .back'); await wait(200); }
  return 'ok';
}
