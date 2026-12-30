// Orte: Grundrisse, Wahrzeichen mit Zeichen auf dem Schild, Wachstum, Zoomstufen bei Tag und Nacht, Backzeit.
//   EPOCH=stamm|mittel|neu   TEIL=plan,marke,wachstum,zoom,zeit (Standard: alles)
// Bricht ab, wenn ein Grundriss oder ein Wahrzeichen fehlt, ein Haus im Wasser steht oder beim Wachsen umzieht.
import { soll } from './lib.mjs';
const ep = process.env.EPOCH || 'stamm', only = process.env.TEIL?.split(','), want = (t) => !only || only.includes(t);
export const query = `?start=${ep}`;

export default async function (page, v, shot) {
  if (!v.isMobile) return 'nur Handy-Format';
  await page.setViewportSize({ width: 375, height: 640 }); const ev = (f, a) => page.evaluate(f, a), wait = (t) => page.waitForTimeout(t), out = [];
  const world = await ev(async () => {
    const g = window.__game, st = g.state, V = await import('./src/render/villages.js'), M = await import('./src/render/landmarks.js'), { LANDMARKS, landmarkOf } = await import('./src/core/data/stories.js'), { isWater } = await import('./src/core/world.js'), { kit } = await import('./src/render/works.js'), { makeCanvas } = await import('./src/render/paper.js'), { cultLight } = await import('./src/render/palette.js');
    g.ui.paused = true; g.cam.follow = false; g.renderer.slowFor = -1e9; g.renderer.lowFx = false; g.meta.tipsOff = true; st.tut = { step: 999, since: 0 }; st.decision = null; st.queue = []; st.forecast = null; st.wonder = null; st.cults[0].recruitAt = 1e9; for (const c of st.cults) { c.leader.x = c.leader.y = -9e3; c.disciples = []; } st.wanderers = [];
    // Reihum verteilter Glaube, jeder sechste Ort bleibt frei; Bevölkerung mitten zwischen Anfang und Obergrenze
    st.settlements.forEach((s, i) => { s.f = {}; s.faith = {}; s.plague = s.riot = 0; s.pop = [44, 92, 150][s.size]; if (i % 6 === 5) return; const c = i % st.cults.length; s.f[c] = s.pop * (0.45 + (i % 3) * 0.2); s.faith[c] = 40 + (i % 4) * 14; if (i % 7 === 3) { const o = (c + 1) % st.cults.length; s.f[o] = s.pop * 0.25; s.faith[o] = 50; } });
    window.__look = (id, zoom, phase) => { const s = st.settlements[id]; g.cam.x = s.x; g.cam.y = s.y; g.cam.zoom = zoom; st.phase = phase; }; window.__V = V;
    // Wahrzeichen einzeln auf leerer Fläche: Wie viel Papier ist da?
    const paint = (id) => { const c = makeCanvas(120, 120), x = c.getContext('2d'); x.setTransform(2, 0, 0, 2, 60, 90); M.MARKS[id]?.art(kit(x, 2, st.epoch, cultLight('#ffcf4a'), {})); return x.getImageData(0, 0, 120, 120).data.reduce((n, a, i) => n + (i % 4 === 3 && a > 40 ? 1 : 0), 0); };
    return {
      ids: LANDMARKS[st.epoch].map((m) => ({ id: m.id, name: m.name, papier: paint(m.id), zeichen: M.hasSign(m.id) })),
      towns: st.settlements.map((s) => { const q = V.siteOf(st, s), l = V.layoutOf(s); return { id: s.id, size: s.size, plan: q.plan, soll: landmarkOf(st, s.id).id, ist: l.mark?.id ?? null, ways: q.ways.length, tore: l.places.tore.length, nass: l.houses.filter((h) => isWater(st.seed, s.x + h.x, s.y + h.y + h.r * 0.5) && !(l.town.bay && !h.sub)).length, rand: s.x > 260 && s.y > 320 && s.x < 2740 && s.y < 2680 }; }),
    };
  });
  const look = async (id, zoom, phase = 0.25, t = 1300) => { await ev((a) => window.__look(...a), [id, zoom, phase]); await wait(t); }, best = (list) => [...list].sort((a, b) => b.rand - a.rand || b.size - a.size || a.id - b.id)[0];

  const PLANS = ['ring', 'strasse', 'hang', 'hafen', 'kreuzung'];
  for (const t of world.towns) { soll(t.soll === t.ist, `Ort ${t.id} zeigt sein Wahrzeichen ${t.soll} (gezeichnet: ${t.ist})`); soll(!t.nass, `Ort ${t.id}: kein Haus im Wasser`); soll(t.tore === t.ways, `Ort ${t.id}: ein Tor je Weg`); }
  for (const m of world.ids) { soll(m.papier > 900, `Wahrzeichen ${m.id} ist gezeichnet (${m.papier} Bildpunkte)`); soll(m.zeichen, `Zeichen fürs Schild: ${m.id}`); }
  for (const p of PLANS) soll(world.towns.some((t) => t.plan === p), `Grundriss ${p} kommt vor`);
  out.push(PLANS.map((p) => `${p} ${world.towns.filter((t) => t.plan === p).length}`).join(', '));

  if (want('plan')) for (const p of PLANS) { await look(best(world.towns.filter((t) => t.plan === p)).id, 1.5); await shot(`${ep}-plan-${p}`); }
  if (want('marke')) for (const m of world.ids) { const t = best(world.towns.filter((q) => q.ist === m.id)); soll(t, `Ein Ort mit ${m.name}`); await look(t.id, 1.3, 0.25, 1000); await shot(`${ep}-marke-${m.id}`); }
  if (want('wachstum')) for (const size of [0, 1, 2]) {
    const t = best(world.towns.filter((q) => q.size === size && q.ways > 1)), was = new Map(); let n = 0;
    for (const [k, pop] of [[16, 34, 60], [40, 80, 135], [90, 140, 225]][size].entries()) {
      const l = await ev(([id, pop]) => { const s = window.__game.state.settlements[id], u = pop / s.pop; s.pop = pop; for (const c in s.f) s.f[c] *= u; return window.__V.layoutOf(s).houses.map((h) => [h.k, h.x, h.y, h.sub]); }, [t.id, pop]);
      soll(l.length > n, `Ort ${t.id} wächst: ${n} → ${l.length} Häuser`); n = l.length; for (const [h, x, y] of l) { soll(!was.has(h) || was.get(h) === `${x},${y}`, `Haus ${h} bleibt an seinem Platz`); was.set(h, `${x},${y}`); }
      await look(t.id, [1.7, 1.45, 1.2][size]); await shot(`${ep}-wachstum-${size}-${k + 1}`); if (k === 2) out.push(`Größe ${size}: bis ${n} Häuser, davon ${l.filter((h) => h[3]).length} Vorstadt`);
    }
  }
  if (want('zoom')) { const id = best(world.towns.filter((t) => t.size === 1)).id; for (const [tag, phase] of [['tag', 0.25], ['nacht', 0.75]]) for (const [name, z] of [['weit', 0.3], ['mittel', 0.8], ['nah', 2]]) { await look(id, z, phase, phase > 0.5 ? 3200 : 1800); await shot(`${ep}-zoom-${name}-${tag}`); } }
  if (want('zeit')) {
    const ms = await ev(async () => { const { bake } = await import('./src/render/paper.js'), g = window.__game, st = g.state, V = window.__V, res = []; for (const s of st.settlements) { const info = g.renderer.territory.look(st, s, g.renderer.t), h = V.halfOf(st, s); let b = 1e9; for (let i = 0; i < 4; i++) { const t = performance.now(), sp = bake(h, h, 3.4, (c, q) => V.drawVillage(c, q, st, s, info, false, 2)); sp.cv.getContext('2d').getImageData(0, 0, 1, 1); b = Math.min(b, performance.now() - t); } res.push([b, s.size]); } return [0, 1, 2].map((z) => { const l = res.filter((r) => r[1] === z).map((r) => r[0]); return `${(l.reduce((a, c) => a + c, 0) / l.length).toFixed(0)}/${Math.max(...l).toFixed(0)}`; }); });
    out.push(`Backen nah, Mittel/Höchstwert in ms: Weiler ${ms[0]}, Dorf ${ms[1]}, Stadt ${ms[2]}`);
  }
  return `${ep}: ${world.ids.length} Wahrzeichen vollständig; ${out.join('; ')}`;
}
