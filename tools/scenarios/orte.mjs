// Orte: Grundrisse, Wahrzeichen mit Zeichen auf dem Schild, Wachstum, Zoomstufen bei Tag und Nacht, Backzeit,
// Felder über den Tag, bei Dürre und Fülle, Vorräte nach Einkommen, Kleinkram, Lagen (Seuche, Fest, Aufstand, schwacher Glaube),
// Besitz (Banner und Rosette, Streit, Herrensitz, Herzort) und Fenster über die Nacht.
//   EPOCH=stamm|mittel|neu   TEIL=plan,marke,wachstum,zoom,feld,vorrat,kram,lage,besitz,zeit (Standard: alles; ORT=nummer wählt den Ort)
// Bricht ab, wenn ein Grundriss oder ein Wahrzeichen fehlt, ein Haus im Wasser steht oder beim Wachsen umzieht,
// ein Feld auf einem Weg oder im Wasser liegt oder das Bild einem Wechsel (Reife, Dürre, Einkommen) nicht von selbst folgt.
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
      towns: st.settlements.map((s) => { const q = V.siteOf(st, s), l = V.layoutOf(s); return { id: s.id, size: s.size, plan: q.plan, soll: landmarkOf(st, s.id).id, ist: l.mark?.id ?? null, ways: q.ways.length, tore: l.places.tore.length, nass: l.houses.filter((h) => isWater(st.seed, s.x + h.x, s.y + h.y + h.r * 0.5) && !(l.town.bay && !h.sub)).length, felder: l.places.felder.length, vorrat: !!l.town.store, kram: l.town.props.length, falsch: l.places.felder.filter((f) => [[0, 0], [-1, 1], [1, 1], [-1, -1], [1, -1]].some(([a, b]) => isWater(st.seed, s.x + f.x + a * f.w, s.y + f.y + b * f.h) || g.renderer.terrain.roadDist(s.x + f.x + a * f.w, s.y + f.y + b * f.h) < 5)).length, rand: s.x > 260 && s.y > 320 && s.x < 2740 && s.y < 2680 }; }),
    };
  });
  const look = async (id, zoom, phase = 0.25, t = 1300) => { await ev((a) => window.__look(...a), [id, zoom, phase]); await wait(t); }, best = (list) => [...list].sort((a, b) => b.rand - a.rand || b.size - a.size || a.id - b.id)[0];

  const PLANS = ['ring', 'strasse', 'hang', 'hafen', 'kreuzung'];
  for (const t of world.towns) { soll(t.soll === t.ist, `Ort ${t.id} zeigt sein Wahrzeichen ${t.soll} (gezeichnet: ${t.ist})`); soll(!t.nass, `Ort ${t.id}: kein Haus im Wasser`); soll(t.tore === t.ways, `Ort ${t.id}: ein Tor je Weg`); }
  for (const t of world.towns) soll(!t.falsch, `Ort ${t.id}: kein Feld auf Weg oder Wasser`);
  soll(world.towns.filter((t) => t.felder > 1 && t.vorrat).length >= world.towns.length * 0.85, 'Fast jeder Ort hat Felder und einen Vorratsplatz'); out.push(`${world.towns.reduce((n, t) => n + t.felder, 0)} Felder, ${world.towns.filter((t) => t.vorrat).length} Stapel, ${world.towns.reduce((n, t) => n + t.kram, 0)} Kleinteile in ${world.towns.length} Orten`);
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
  // Ein Ort unter wechselnden Umständen: Der Stempel muss sich jedes Mal von selbst erneuern
  const home = process.env.ORT ? world.towns[+process.env.ORT] : best(world.towns.filter((t) => t.size === 1 && t.felder > 2 && t.kram > 2)), change = async (name, zoom, phase, tun, arg) => {
    const was = await ev((id) => { const g = window.__game; return window.__V.lifeSig(g.state, g.state.settlements[id]); }, home.id); await ev(([src, id, arg]) => { const st = window.__game.state; new Function('st', 's', 'arg', src)(st, st.settlements[id], arg); }, [tun, home.id, arg]); await look(home.id, zoom, phase, phase > 0.5 ? 3000 : 1300);
    const r = await ev((id) => { const g = window.__game, V = window.__V, s = g.state.settlements[id]; return { sig: V.lifeSig(g.state, s), seen: g.renderer.sigs.get(id) ?? '' }; }, home.id); soll(r.seen.endsWith(r.sig), `${name}: renderer.watch() kennt lifeSig (${r.sig})`); await shot(`${ep}-${name}`); return r.sig !== was;
  }, fill = 'const c = Object.keys(s.f).sort((a, b) => s.f[b] - s.f[a])[0] ?? 0; for (const k in s.f) if (k !== c) delete s.f[k]; s.f[c] = s.pop * arg[0]; s.faith[c] = arg[1]; st.cults[c].offerings = arg[2] ?? 120;';
  if (want('feld')) {
    await ev((id) => { const st = window.__game.state, s = st.settlements[id]; s.f = { 0: s.pop * 0.7 }; s.faith = { 0: 70 }; st.cults[0].offerings = 120; }, home.id); const go = async (n, phase, tun) => soll(await change(`feld-${n}`, 1.5, phase, tun), `Feld ändert sich: ${n}`);
    await look(home.id, 1.5, 0.99); await go('1-morgen', 0.06, ''); await go('2-mittag', 0.3, ''); await go('3-abend', 0.46, ''); await go('4-duerre', 0.3, 'st.drought = { from: st.time - 30, until: st.time + 90 };'); await go('5-fuelle', 0.3, 'st.drought = null; s.bounty = st.time + 60; s.bountyBy = 0;'); await go('6-nacht', 0.75, 's.bounty = 0;');
    const beds = await ev(async (id) => { const { crowdOf } = await import('./src/render/people.js'), c = crowdOf(window.__game.state.settlements[id]); return c ? c.beds.length : -1; }, home.id); soll(beds === 0, `Die Ersatzbeete der Menschen entfallen (${beds})`);
  }
  if (want('vorrat')) { let k = 0; for (const [share, faith, n] of [[0.1, 40, 0], [0.45, 60, 2], [1, 98, 4]]) { await change(`vorrat-${++k}`, 2.2, 0.3, fill, [share, faith]); const v = await ev((id) => window.__V.lifeOf(window.__game.state, window.__game.state.settlements[id]).vorrat, home.id); soll(v >= n && v <= n + 1, `Vorrat Stufe ${v} bei ${share * 100} % Anhängern (erwartet ab ${n})`); } await change('vorrat-4-fuelle', 2.2, 0.3, 's.bounty = st.time + 60; s.bountyBy = 0;'); await ev((id) => { window.__game.state.settlements[id].bounty = 0; }, home.id); }
  if (want('lage')) {
    const zoom = 1.75, ruhe = 's.plague = 0; s.feast = 0; s.riot = 0; s.riotCid = null; s.faith[0] = 70;', go = async (n, phase, tun) => soll(await change(`lage-${n}`, zoom, phase, ruhe + tun), `Ort zeigt die Lage: ${n}`);
    await ev((id) => { const st = window.__game.state, s = st.settlements[id]; s.f = { 0: s.pop * 0.7 }; s.faith = { 0: 70 }; }, home.id); await look(home.id, zoom, 0.3);
    await go('1-seuche', 0.3, 's.plague = 40;'); await go('2-fest', 0.3, 's.feast = st.time + 60; s.feastBy = 0;'); await go('3-aufstand', 0.3, 's.riot = st.time + 40; s.riotCid = 0;'); await change('lage-4-glaube', zoom, 0.3, ruhe + 's.faith[0] = 22;');
    await go('5-fest-nacht', 0.75, 's.feast = st.time + 60; s.feastBy = 0;'); await go('6-aufstand-nacht', 0.75, 's.riot = st.time + 40; s.riotCid = 0;'); await ev(([src, id]) => { const st = window.__game.state; new Function('st', 's', src)(st, st.settlements[id]); }, [ruhe, home.id]);
    const eng = await ev(() => { const st = window.__game.state; return st.settlements.map((s) => ({ id: s.id, r: window.__V.settle(st, s).places.tanz.r, n: window.__V.settle(st, s).ropes.length, a: window.__V.settle(st, s).riot.sperren.length + (window.__V.settle(st, s).riot.karren ? 1 : 0) })); }); for (const o of eng) { soll(o.r >= 11, `Ort ${o.id}: Platz für den Tanzkreis`); soll(o.n > 1, `Ort ${o.id}: Girlanden (${o.n})`); soll(o.a > 0, `Ort ${o.id}: Sperre oder Karren`); } out.push(`Tanzkreis ${Math.min(...eng.map((o) => o.r)).toFixed(0)}–${Math.max(...eng.map((o) => o.r)).toFixed(0)} Einheiten`);
  }
  if (want('besitz')) {
    // Im Mittelalter der Ort einer Herrin, sonst der übliche
    const id = await ev((id) => window.__game.state.settlements.find((s) => s.lord && s.x > 260 && s.x < 2740 && s.y > 320 && s.y < 2680)?.id ?? id, home.id), size = world.towns[id].size, zoom = [2, 1.75, 1.4][size], leer = 's.plague = 0; s.feast = 0; s.riot = 0; s.holy = null; st.cults.forEach((c) => { if (c.heart === s.id) c.heart = null; }); s.f = {}; s.faith = {}; if (s.lord) s.lord.charter = null;';
    const go = async (n, phase, tun, t = 1300) => { await ev(([src, id]) => { const st = window.__game.state; new Function('st', 's', src)(st, st.settlements[id]); }, [tun, id]); await look(id, zoom, phase, t); const ok = await ev((id) => { const g = window.__game, V = window.__V, s = g.state.settlements[id]; return (g.renderer.sigs.get(id) ?? '').endsWith(V.lifeSig(g.state, s)); }, id); soll(ok, `Ort ${id} malt sich neu: ${n}`); await shot(`${ep}-besitz-${n}`); };
    await go('1-herrscht', 0.3, `${leer} s.f = { 0: s.pop * 0.8 }; s.faith = { 0: 72 }; if (s.lord) s.lord.charter = 0;`); await go('2-streit', 0.3, `${leer} s.f = { 1: s.pop * 0.42, 0: s.pop * 0.34 }; s.faith = { 0: 60, 1: 66 };`);
    await go('3-herz', 0.3, `${leer} s.f = { 0: s.pop * 0.85 }; s.faith = { 0: 82 }; s.holy = 0; st.cults[0].heart = s.id; if (s.lord) s.lord.charter = 0;`); await go('4-abend', 0.6, '', 3200); await go('5-nacht', 0.7, ''); await go('6-tief', 0.85, '');
    // Ein ganzer Abend: wenige Wechsel je Ort, nicht alle zugleich; helle Orte wechseln nie
    const r = await ev(() => { const g = window.__game, st = g.state, V = window.__V, was = st.phase, n = st.settlements.map(() => 0), sig = st.settlements.map((s) => { st.phase = 0.45; return V.lifeOf(st, s).fenster; }); let most = 0; for (let p = 0.45; p < 1; p += 1 / 360) { st.phase = p; let now = 0; st.settlements.forEach((s, i) => { const f = V.lifeOf(st, s).fenster; if (f !== sig[i]) { sig[i] = f; n[i]++; now++; } }); most = Math.max(most, now); } const s = st.settlements[0], lit = s.lit; s.lit = st.time + 99; st.phase = 0.9; const hell = V.lifeOf(st, s).fenster; s.lit = lit; st.phase = was; return { max: Math.max(...n), most, hell }; });
    soll(r.max <= 5, `Fenster wechseln je Nacht höchstens fünfmal (${r.max})`); soll(r.most <= 8, `Nicht alle Orte zugleich (${r.most} in einer Sekunde)`); soll(r.hell === 3, 'In hellen Orten bleiben die Fenster an'); out.push(`Fenster: ${r.max} Wechsel je Nacht, höchstens ${r.most} von 24 Orten in derselben Sekunde`);
    const frei = await ev(() => { const st = window.__game.state; return st.settlements.filter((s) => { const l = window.__V.settle(st, s); return l.masts.some((m) => Math.hypot(m.x - l.places.tanz.x, m.y - l.places.tanz.y) < l.places.tanz.r + 2); }).length; }); soll(!frei, 'Die Banner lassen den Tanzplatz frei');
  }
  if (want('kram')) for (const [k, size] of [0, 2, 1].entries()) { const t = [...world.towns.filter((q) => q.size === size && q.rand)].sort((a, b) => b.kram - a.kram)[0]; await look(t.id, [2.4, 1.9, 2.2][k], 0.3); await shot(`${ep}-kram-${k + 1}`); }
  if (want('zeit')) {
    const ms = await ev(async () => { const { bake } = await import('./src/render/paper.js'), { survey } = await import('./src/render/territory.js'), g = window.__game, st = g.state, V = window.__V, res = [], lage = {}; for (const [n, tun] of [['Seuche', (s) => { s.plague = 40; }], ['Fest', (s) => { s.feast = st.time + 60; }], ['Aufstand', (s) => { s.riot = st.time + 40; }], ['Streit', (s) => { const a = Object.keys(s.f)[0] ?? 0; s.f = { [a]: s.pop * 0.4, [(+a + 1) % st.cults.length]: s.pop * 0.35 }; s.faith = { [a]: 60, [(+a + 1) % st.cults.length]: 60 }; }], ['Zweifel', (s) => { for (const c in s.faith) s.faith[c] = 20; }]]) for (const o of st.settlements.filter((q) => q.size === 2)) { const s = structuredClone(o); tun(s); const info = survey(st, s), h = V.halfOf(st, s); let b = 1e9; for (let i = 0; i < 3; i++) { const t = performance.now(), sp = bake(h, h, 3.4, (c, q) => V.drawVillage(c, q, st, s, info, false, 2)); sp.cv.getContext('2d').getImageData(0, 0, 1, 1); b = Math.min(b, performance.now() - t); } lage[n] = Math.max(lage[n] ?? 0, Math.round(b)); }
      for (const s of st.settlements) { const info = g.renderer.territory.look(st, s, g.renderer.t), h = V.halfOf(st, s); let b = 1e9; for (let i = 0; i < 4; i++) { const t = performance.now(), sp = bake(h, h, 3.4, (c, q) => V.drawVillage(c, q, st, s, info, false, 2)); sp.cv.getContext('2d').getImageData(0, 0, 1, 1); b = Math.min(b, performance.now() - t); } res.push([b, s.size]); } return [...[0, 1, 2].map((z) => { const l = res.filter((r) => r[1] === z).map((r) => r[0]); return `${(l.reduce((a, c) => a + c, 0) / l.length).toFixed(0)}/${Math.max(...l).toFixed(0)}`; }), Object.entries(lage).map(([k, v]) => `${k} ${v}`).join(', ')]; });
    out.push(`Backen nah, Mittel/Höchstwert in ms: Weiler ${ms[0]}, Dorf ${ms[1]}, Stadt ${ms[2]}; Stadt höchstens bei ${ms[3]}`);
  }
  return `${ep}: ${world.ids.length} Wahrzeichen vollständig; ${out.join('; ')}`;
}
