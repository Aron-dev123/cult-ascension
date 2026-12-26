// 20 Spielminuten Neuzeit im Schnelldurchlauf, danach Darstellung, Rechenzeit je Bild und Querformat.
import { soll, wait, waehlen } from './lib.mjs';
export const query = '?start=neu';

export default async function (page, v, shot) {
  const info = await page.evaluate(async () => {
    const { step } = await import('./src/core/sim.js'), st = window.__game.state;
    for (let i = 0; i < 30 * 60 * 20 && !st.outcome; i++) { step(st, 1 / 30); st.fx.length = 0; if (st.challenge) st.challenge.until = 0; }
    const bad = []; JSON.stringify(st, (k, x) => { if (typeof x === 'number' && !Number.isFinite(x)) bad.push(k); return x; });
    return { t: Math.round(st.time / 60), over: st.outcome, alive: st.cults.filter((c) => c.alive).length, b: st.buildings.length, cults: st.cults.map((c) => Math.round(c.followers)), bad };
  });
  soll(!info.bad.length, `Kaputte Zahlen im Zustand: ${info.bad.join(', ')}`);
  soll(info.b >= 5 && Math.max(...info.cults.slice(1)) > 40, `Die Rivalen haben gebaut und Anhänger gewonnen: ${JSON.stringify(info)}`);
  await waehlen(page);
  await page.evaluate(() => { const g = window.__game; g.state.next = null; g.cam.zoom = 0.3; }); await wait(page, 1200); await shot('1-uebersicht');
  await page.evaluate(() => { window.__game.cam.zoom = 0.9; }); await wait(page, 1200);
  // Rechenzeit des Zeichnens statt Bilder je Sekunde: hängt kaum davon ab, was nebenher läuft
  const ms = await page.evaluate(() => new Promise((res) => {
    const r = window.__game.renderer, own = r.draw, list = []; r.draw = function (...a) { const t = performance.now(); own.apply(this, a); list.push(performance.now() - t); };
    setTimeout(() => { delete r.draw; list.sort((a, b) => a - b); res({ mid: list[list.length >> 1], n: list.length / 2 }); }, 2000);
  }));
  await shot('2-nah');
  if (v.isMobile) { await page.setViewportSize({ width: 844, height: 390 }); await wait(page, 900); await shot('3-quer'); }
  soll(ms.mid < 16, `Ein Bild braucht ${ms.mid.toFixed(1)} ms Rechenzeit (Grenze 16)`);
  return `${info.t} min${info.over ? ` (Runde vorbei: ${info.over})` : ''}, Kulte lebend ${info.alive}, Anhänger ${info.cults.join('/')}, Gebäude ${info.b}, ${ms.mid.toFixed(1)} ms je Bild, ${ms.n.toFixed(0)} Bilder/s OK`;
}
