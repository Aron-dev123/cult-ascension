// Jede Epoche mit Altar, Tempel und Statue und einem Rivalen in Sicht.
import { soll } from './lib.mjs';
export default async function (page, v, shot) {
  const out = [];
  for (const e of ['stamm', 'mittel', 'neu']) {
    await page.goto(page.url().split('?')[0] + `?start=${e}`);
    await page.waitForTimeout(800);
    const n = await page.evaluate(async () => {
      const g = window.__game, st = g.state;
      const { build, siteInfo } = await import('./src/core/buildings.js');
      const s = st.settlements[st.startSettlement];
      s.f[0] = 30; st.cults[0].followers = 30; st.cults[0].offerings = 999; st.next = null;
      let made = 0;
      for (const type of ['altar', 'tempel', 'statue']) {
        search: for (let r = 90; r < 300; r += 20) {
          for (let a = 0; a < 6.28; a += 0.4) {
            const x = s.x + Math.cos(a) * r, y = s.y + Math.sin(a) * r;
            if (siteInfo(st, x, y, 0).ok && build(st, 0, type, x, y)) { made++; break search; }
          }
        }
      }
      const r = st.cults[1]; r.leader.x = s.x + 150; r.leader.y = s.y - 120; r.leader.task = null;
      g.cam.x = s.x; g.cam.y = s.y; g.cam.zoom = 1.1; g.cam.follow = false;
      return made;
    });
    await page.waitForTimeout(1500);
    await shot(e);
    soll(n === 3, `${e}: ${n} von 3 Gebäuden gebaut`);
    soll(await page.evaluate((e) => document.body.dataset.epoch === e, e), `${e}: Oberfläche trägt das Papier der Epoche`);
    out.push(`${e}: ${n} Gebäude`);
  }
  return `${out.join(', ')} OK`;
}
