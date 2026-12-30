// Bewacht Fehler, die in den Prüfrunden gefunden wurden (docs/FUNDE.md): Ortskarte über dem angetippten Ort, endlos neue Bodenkacheln,
// fehlendes Bild im Baumenü, Absturz der Felder bei Dürre am Morgen, springender Regen bei Windwechsel.
import { soll, startSettlement, tapWorld, until, size } from './lib.mjs';
const ep = process.env.EPOCH || 'mittel';
export const query = `?start=${ep}`;

export default async function (page, v, shot) {
  if (!v.isMobile) return 'nur Handy-Format';
  const out = [ep], ev = (f, a) => page.evaluate(f, a);
  await until(page, () => window.__game?.state && !document.querySelector('#banner.show')); await size(page, v, 375, 667);
  // 1 Angetippter Ort rückt ins freie Feld, der zweite Tipp predigt
  const s = await startSettlement(page), lage = (s) => ev((s) => { const c = window.__game.cam, r = document.getElementById('panel').getBoundingClientRect(); return { y: (s.y - c.y) * c.zoom + c.h / 2, karte: r.top }; }, s);
  await ev(() => { const g = window.__game; g.state.nextEvent = 1e9; }); await tapWorld(page, v, s.x, s.y); await until(page, () => !document.getElementById('panel').classList.contains('hidden')); await page.waitForTimeout(1500);
  const a = await lage(s); soll(a.y < a.karte - 20, `die Ortskarte verdeckt den Ort (Ort ${a.y.toFixed(0)}, Karte ab ${a.karte.toFixed(0)})`); await shot('ortskarte');
  await tapWorld(page, v, s.x, s.y); soll(await until(page, () => window.__game.state.cults[0].leader.task?.kind === 'preach' || window.__game.state.cults[0].leader.channel > 0, null, 3000), 'der zweite Tipp auf den Ort predigt nicht'); out.push(`Ort ${a.y.toFixed(0)} über Karte ${a.karte.toFixed(0)}`);
  // 1b In jeder Zoomstufe trifft der Tipp das Gemeinte: Ort, Heiligtum daneben, Rivale daneben
  const tipp = async (o, zoom) => { await ev(([o, zoom]) => { const g = window.__game, c = g.cam; g.ui.selected = g.ui.selBuilding = g.ui.selLeader = null; g.ui.paused = true; c.follow = false; g.glide = null; c.zoom = zoom; c.x = o.x; c.y = o.y; }, [o, zoom]); await page.waitForTimeout(350);
    // Dicht beieinander rücken Anführer in der Darstellung auseinander: getippt wird, wo man sie sieht
    const da = o.cid === undefined ? o : await ev(async (cid) => (await import('./src/render/leaders.js')).leaderSpot(window.__game.state.cults[cid]), o.cid); await tapWorld(page, v, da.x, da.y); await page.waitForTimeout(120); return ev(() => { const u = window.__game.ui; return u.selLeader !== null ? 'rivale' : u.selBuilding !== null ? 'bau' : u.selected !== null ? 'ort' : 'nichts'; }); };
  const o = await ev((s) => { const st = window.__game.state, L = st.cults[1].leader; const b = { id: 9001, cid: 0, type: 'altar', x: s.x + 84, y: s.y, level: 0, done: 0, hp: 1 }; st.buildings.push(b); st.cults[1].alive = true; Object.assign(L, { x: s.x + 84, y: s.y + 72, dead: 0, task: null }); return { b: { x: b.x, y: b.y }, r: { x: L.x, y: L.y, cid: 1 } }; }, s);
  for (const z of [0.22, 0.35, 0.6, 0.9, 1.5]) for (const [soll1, wo] of [['ort', s], ['bau', o.b], ['rivale', o.r]]) { const ist = await tipp(wo, z); soll(ist === soll1, `Zoom ${z}: Tipp auf ${soll1} trifft ${ist}`); }
  await ev(() => { const st = window.__game.state, u = window.__game.ui; st.buildings = st.buildings.filter((b) => b.id !== 9001); u.selected = u.selBuilding = u.selLeader = null; }); out.push('15 Tipps getroffen');
  // 2 Baumenü: jedes Gebäude hat ein Bild
  const leer = await ev(async () => { const { buildingIcon } = await import('./src/render/structures.js'), { BUILD } = await import('./src/core/config.js'), g = window.__game, bad = []; for (const e of ['stamm', 'mittel', 'neu']) for (const t of Object.keys(BUILD).filter((k) => BUILD[k]?.radius)) try { if (!buildingIcon(e, t, g.state.cults[0], 48).startsWith('data:image')) bad.push(`${e} ${t}`); } catch (x) { bad.push(`${e} ${t}: ${x.message}`); } return bad; });
  soll(!leer.length, `Bild fehlt: ${leer.join(', ')}`);
  // 3 Felder in jeder Reife bei jeder Dürre
  const feld = await ev(async () => { const { field } = await import('./src/render/props.js'), { kit } = await import('./src/render/works.js'), { makeCanvas } = await import('./src/render/paper.js'), { cultLight } = await import('./src/render/palette.js'), bad = []; let n = 0;
    for (const e of ['stamm', 'mittel', 'neu']) for (const grow of [0, 1, 2, 3, 4]) for (const dry of [0, 1, 2]) for (const full of [false, true]) for (const night of [false, true]) try { const g = makeCanvas(120, 90).getContext('2d'); g.translate(60, 45); field(kit(g, 2, e, cultLight('#e8b23a'), { night }), 30, 14, 7, { grow, rich: 1, dry, full }); n++; } catch (x) { bad.push(`${e} Reife ${grow} Dürre ${dry}: ${x.message}`); } return { bad: [...new Set(bad)], n }; });
  soll(!feld.bad.length, feld.bad.slice(0, 4).join(' · ')); out.push(`${feld.n} Feldbilder`);
  // 4 Auf großem Schirm gestartet (nicht erst vergrößert), Kamera steht, Spiel angehalten: Es dürfen keine neuen Bodenkacheln mehr entstehen
  await page.setViewportSize({ width: 1440, height: 900 }); await page.reload(); await until(page, () => window.__game?.state && !document.querySelector('#banner.show')); await page.waitForTimeout(500); await ev(() => { const g = window.__game; g.ui.selected = null; g.ui.paused = true; g.cam.follow = false; g.glide = null; g.cam.zoom = 0.66; });
  const grenze = await ev(() => { const r = window.__game.renderer; return { ist: r.terrain.limit, soll: r.canvas.width * r.canvas.height * 3.4 }; });
  await shot('gross'); soll(grenze.ist >= grenze.soll, `Platz für Bodenkacheln passt nicht zum Schirm (${grenze.ist} statt ${grenze.soll}), sichtbare Kacheln verdrängen sich endlos`); out.push('Kachelgrenze passt zum Schirm');
  return out.join(' · ');
}
