// Menschen im Ort: gehen, arbeiten, spielen. Bilder nach shots/$ORDNER, Fehler, wenn etwas fehlt.
//   EPOCH=stamm|mittel|neu   TEIL=alltag,taten,kinder,anteil,nacht,sparsam,predigt,wunder,andacht,gruss,zeit,dauer (Standard: alles, je Teil unter 60 s)
//   TEIL=bogen zeigt alle Einzelbilder der Haltungen und Werkstücke, Tag und Nacht
const ep = process.env.EPOCH || 'stamm', only = process.env.TEIL ? process.env.TEIL.split(',') : null, want = (t) => (only ? only.includes(t) : t !== 'bogen');
export const query = `?start=${ep}`;

export default async function (page, v, shot) {
  if (!v.isMobile) return 'nur Handy-Format';
  await page.setViewportSize({ width: 375, height: 700 }); const ev = (f, a) => page.evaluate(f, a), wait = (t) => page.waitForTimeout(t), out = [], missing = [];
  if (want('bogen')) { await bogen(page); return `${ep}: Bogen`; }
  await ev(async () => {
    const { step } = await import('./src/core/sim.js'), { choose } = await import('./src/core/decisions.js'), { crowdOf } = await import('./src/render/people.js'), g = window.__game, st = g.state;
    for (let i = 0; i < 30 * 60 * 3; i++) { step(st, 1 / 30); st.fx.length = 0; if (st.challenge) st.challenge.until = 0; if (st.decision) choose(st, st.decision.fallback ?? st.decision.options.find((o) => o.ok !== false).id); }
    const home = st.settlements[st.startSettlement], me = st.cults[0]; home.f = { 0: home.pop * 0.7 }; home.faith[0] = 88; home.holy = 0; me.tier = 1; me.recruitAt = 1e9; st.tut = { step: 999, since: 0 }; st.forecast = null; st.winter = 0; st.wonder = null; st.drought = null; st.phase = 0.25; for (const s of st.settlements) { s.plague = 0; s.riot = 0; s.feast = 0; }
    for (const c of st.cults) if (Math.hypot(c.leader.x - home.x, c.leader.y - home.y) < 400) { c.leader.x = home.x + 260; c.leader.y = home.y - 200; }
    setInterval(() => { st.decision = null; st.queue = []; }, 15); g.ui.paused = true; g.cam.follow = false; g.renderer.slowFor = -1e9; g.renderer.lowFx = false; g.meta.tipsOff = true;
    Object.assign(window, { __home: home, __crowd: crowdOf, __look: (s, zoom, dy = 0, dx = 0) => { g.cam.x = s.x + dx; g.cam.y = s.y + dy; g.cam.zoom = zoom; } });
  });
  const look = async (zoom, t = 1500, dy = 0, dx = 0) => { await ev(([z, dy, dx]) => window.__look(window.__home, z, dy, dx), [zoom, dy, dx]); await wait(t); };
  const cut = (name, w = 150, h = 130, dy = 0) => page.screenshot({ path: `shots/${process.env.ORDNER || ''}/menschen-${ep}-${name}.png`, clip: { x: 187 - w / 2, y: 350 - h / 2 + dy, width: w, height: h } });
  // Alltag: ein Ort über mehrere Sekunden, nah und in mittlerer Entfernung. Beweis, dass gegangen wird und niemand springt
  if (want('alltag')) {
    await look(1.8, 1200); await ev(() => { const P = (window.__spur = []); window.__uhr = setInterval(() => { const c = window.__crowd(window.__home), g = c.ground; P.push({ t: performance.now() / 1000, l: c.folk.map((p) => ({ id: p.seed, x: p.x, y: p.y, st: p.st, eng: g.cost[g.cell(p.x, p.y)] === 9, nass: Math.hypot(p.x, p.y) > g.R + 6 && g.wet(p.x, p.y) })) }); }, 120); });
    await shot(`${ep}-alltag-1`); await wait(2200); await shot(`${ep}-alltag-2`); await wait(2200); await shot(`${ep}-alltag-3`); await wait(2500);
    const r = await ev(() => { clearInterval(window.__uhr); const P = window.__spur, way = new Map(); let jump = 0, wall = 0, wet = 0, n = 0; for (let i = 1; i < P.length; i++) { const was = new Map(P[i - 1].l.map((p) => [p.id, p])), dt = P[i].t - P[i - 1].t; for (const p of P[i].l) { const q = was.get(p.id); if (!q) continue; const d = Math.hypot(p.x - q.x, p.y - q.y); way.set(p.id, (way.get(p.id) || 0) + d); n++; if (d > 38 * (dt + 0.1)) jump++; if (p.eng && p.st === 'geht') wall++; if (p.nass) wet++; } } return { s: P.at(-1).t - P[0].t, leute: way.size, gehen: [...way.values()].filter((d) => d > 8).length, weg: [...way.values()].reduce((x, y) => x + y, 0), jump, wall, wet, n }; });
    out.push(`Alltag: ${r.leute} Menschen, ${r.gehen} davon in ${r.s.toFixed(1)} s gegangen, zusammen ${r.weg.toFixed(0)} Einheiten; Sprünge ${r.jump}, in Wänden ${r.wall}, im Wasser ${r.wet} von ${r.n}`);
    if (r.gehen < r.leute * 0.4) missing.push('Bewegung'); if (r.jump) missing.push(`Sprünge ${r.jump}`); if (r.wall > r.n * 0.01) missing.push('in Wänden'); if (r.wet) missing.push('im Wasser');
    await look(0.8, 1300); await shot(`${ep}-alltag-mittel-1`); await wait(3000); await shot(`${ep}-alltag-mittel-2`); await look(0.35, 1200); await shot(`${ep}-alltag-weit`);
  }
  // Tätigkeiten: jede einmal stellen, nah und mittel. Gehende Haltungen werden unterwegs aufgenommen
  if (want('taten')) {
    const list = await ev(async () => { const { ALLTAG } = await import('./src/render/people.js'), { STEPS } = await import('./src/render/figures.js'), seen = new Set(), l = []; for (const o of ALLTAG[window.__game.state.epoch]) o.los.forEach(([art, mit, tut], k) => { const poses = [mit, ...[tut].flat()]; for (const p of poses) if (!['walk', 'stand', 'drin', 'wave', 'point', 'bow'].includes(p) && !seen.has(p)) { seen.add(p); l.push({ id: o.id, k, pose: p, geht: STEPS.has(p) }); } }); return l; });
    for (const zoom of [1.8, 0.85]) {
      await look(zoom, 1300);
      for (const o of list) {
        const ok = await ev(async (o) => {
          const { ALLTAG } = await import('./src/render/people.js'), g = window.__game, st = g.state, towns = st.settlements.filter((s) => window.__crowd(s)); let s = window.__home;
          const act = ALLTAG[st.epoch].find((q) => q.id === o.id), art = act.los[o.k][0];
          for (const w of [s, ...towns]) if (window.__crowd(w).stations.some((q) => q.art === art)) { s = w; break; }
          if (s !== window.__home) { g.cam.x = s.x; g.cam.y = s.y; await new Promise((f) => setTimeout(f, 500)); }
          const t = performance.now() / 1000, c = window.__crowd(s), at = c.stations.filter((q) => q.art === art && (!q.wurf || c.fit({}, { ...q, by: null }))).sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y))[0]; if (!at) return false;
          if (at.by) { const old = at.by; c.leave(old); old.st = 'tut'; old.pose = 'stand'; old.until = t + 1; }
          const p = c.folk.find((q) => !q.kind && q.st !== 'drin' && q.cid === 0) ?? c.folk.find((q) => !q.kind); c.leave(p); p.act = act; p.k = o.k; c.count[act.id] = (c.count[act.id] || 0) + 1; p.zu = 0; p.a = 1; c.take(p, at);
          if (o.geht) { const far = c.stations.filter((q) => q.art === (art === 'haus' ? 'tor' : 'haus')).sort((a, b) => Math.hypot(b.x - at.x, b.y - at.y) - Math.hypot(a.x - at.x, a.y - at.y))[0]; p.x = far.x; p.y = far.y; p.st = 'tut'; c.start(p, at, act.los[o.k][1], t); c.walk(p, 2.2, t); g.cam.x = s.x + p.x + (p.flip ? -4 : 4); } else { p.x = at.x; p.y = at.y; p.st = 'tut'; c.arrive(p, t); p.until = t + 60; g.cam.x = s.x + p.x + (at.dir || 0) * 6; }
          g.cam.y = s.y + p.y - 6; window.__p = p; return true;
        }, o);
        if (!ok) { missing.push(`Stelle für ${o.pose}`); continue; } await wait(o.geht ? 420 : 520); await page.waitForFunction(() => !window.__p.wartet); const now = await ev(() => { const p = window.__p; return { st: p.st, pose: p.st === 'geht' ? p.mit : p.pose, a: p.a, zu: p.zu, weg: p.weg, ruf: p.ruf?.def.id, act: p.act?.id }; }); if (now.pose !== o.pose || now.a < 0.9) missing.push(`${o.pose} bei Zoom ${zoom}: ${JSON.stringify(now)}`); await cut(`tat-${o.pose}-${zoom > 1 ? 'nah' : 'mittel'}`);
      }
    }
    out.push('Tätigkeiten: ' + list.map((o) => o.pose).join(', '));
  }
  if (want('kinder')) {
    await look(1.5, 1200); await ev(async () => { const { SPIEL } = await import('./src/render/people.js'), { land } = await import('./src/render/scenery.js'), c = window.__crowd(window.__home), t = performance.now() / 1000, p = c.folk.find((q) => q.kind), at = c.stations.filter((q) => q.art === 'wiese').sort((a, b) => Math.abs(a.y + 10) - Math.abs(b.y + 10) + (a.x * land.dir < 0) * 500 - (b.x * land.dir < 0) * 500)[0]; c.leave(p); p.act = SPIEL[0]; p.k = 0; c.count.drachen = 1; c.take(p, at); p.x = at.x - 30; p.y = at.y + 2; p.st = 'tut'; p.zu = 0; c.start(p, at, 'run', t); window.__game.cam.x = window.__home.x + at.x; window.__game.cam.y = window.__home.y + at.y; });
    await wait(500); await cut('kind-rennt', 200, 200); await wait(4300); await cut('kind-drachen', 200, 200); await look(0.85, 1300); await shot(`${ep}-kinder-mittel`);
    // Der Anführer kommt: Kinder laufen hin, folgen ihm und winken
    await ev(() => { const g = window.__game, L = g.state.cults[0].leader, h = window.__home; L.dead = 0; L.x = h.x + 70; L.y = h.y + 48; }); await look(1.5, 700, 10, 10); await shot(`${ep}-kinder-anfuehrer-1`); await wait(3200); await shot(`${ep}-kinder-anfuehrer-2`);
    const near = () => ev(() => { const L = window.__game.state.cults[0].leader, h = window.__home; return window.__crowd(h).folk.filter((p) => p.kind && p.ruf && Math.hypot(h.x + p.x - L.x, h.y + p.y - L.y) < 72).length; }); let n1 = 0; for (let i = 0; i < 12 && !(n1 = await near()); i++) await wait(500); if (!n1) missing.push('Kinder beim Anführer');
    await ev(() => { const L = window.__game.state.cults[0].leader, h = window.__home; let k = 0; window.__uhr = setInterval(() => { k++; L.x = h.x + 70 - k * 0.8; L.y = h.y + 48 + k * 0.35; if (k > 95) clearInterval(window.__uhr); }, 33); }); await wait(2000); await shot(`${ep}-kinder-anfuehrer-3`); await wait(3200); await shot(`${ep}-kinder-anfuehrer-4`); let n2 = 0; for (let i = 0; i < 8 && !(n2 = await near()); i++) await wait(500); if (!n2) missing.push('Kinder folgen nicht'); await ev(() => { const L = window.__game.state.cults[0].leader; L.x += 500; }); await wait(1800); const still = await ev(() => window.__crowd(window.__home).folk.some((p) => p.ruf)); if (still) missing.push('Kinder kehren nicht in den Alltag zurück'); out.push(`Kinder: ${n1} beim Anführer, ${n2} folgen ihm`);
  }
  // Umkämpfter Ort: Anhänger bleiben in ihrem Sektor oder kehren dorthin zurück
  if (want('anteil')) {
    await ev(() => { const h = window.__st = [...window.__game.state.settlements].sort((a, b) => b.size - a.size || b.pop - a.pop)[0]; h.f = { 0: h.pop * 0.42, 1: h.pop * 0.3, 2: h.pop * 0.12 }; h.faith = { 0: 70, 1: 60, 2: 55 }; h.holy = null; window.__home = h; });
    await look(1.25, 1600); await shot(`${ep}-anteil-nah`); const r = await ev(async () => { const { sectorAt } = await import('./src/render/territory.js'), h = window.__home, c = window.__crowd(h); let own = 0, n = 0; for (let k = 0; k < 40; k++) { await new Promise((f) => setTimeout(f, 200)); for (const p of c.folk) if (p.cid !== null && p.st === 'tut') { n++; if (sectorAt(c.info.parts, Math.atan2(p.y, p.x)).cid === p.cid) own++; } } return own / n; }); out.push(`Anteil: ${(r * 100).toFixed(0)} % der ruhenden Anhänger stehen im eigenen Sektor`); if (r < 0.6) missing.push('Sektoren'); await look(0.8, 1300); await shot(`${ep}-anteil-mittel`);
  }
  // Anlässe: Predigt (frisch und ermüdet), Wunder, Zorn, Andacht, Gruß. Alles über echte Spieldaten
  const part = (name) => cut(name, 270, 270), folk = (f) => ev(f);
  const place = (x, y) => ev(([x, y]) => { const L = window.__game.state.cults[0].leader, h = window.__home; Object.assign(L, { x: h.x + x, y: h.y + y, task: null, channel: 0, dead: 0 }); }, [x, y]);
  if (want('predigt')) {
    await look(1.25, 1200, 14); const size = [];
    for (const [name, tired, x, y] of [['frisch', 0, 90, 66], ['muede', 6, 90, 66], ['oben', 0, 80, -78]]) {
      await place(x, y); await ev((t) => { const h = window.__home; h.f = { 0: h.pop * 0.3 }; h.fatigue = { 0: t }; window.__game.state.cults[0].tier = 1; }, tired); await wait(900);
      await ev(async () => { const { commandPreach } = await import('./src/core/actions.js'), g = window.__game; commandPreach(g.state, 0, window.__home.id); g.ui.paused = false; }); await wait(2700); await part(`predigt-${name}`);
      const r = await folk(() => { const c = window.__crowd(window.__home), m = c.merk.predigt, l = c.folk.filter((p) => p.ruf?.def.id === 'predigt'); return { n: l.length, da: l.filter((p) => p.st === 'tut').length, soll: m?.n ?? 0 }; }); size.push(r.soll); out.push(`Predigt ${name}: ${r.n} Zuhörer, ${r.da} schon am Platz`);
      await wait(900); if (name === 'frisch') await part('predigt-jubel'); const j = await folk(() => window.__crowd(window.__home).folk.filter((p) => p.ruf?.def.id === 'predigt' && p.pose === 'raise').length); if (!j) missing.push(`Jubel ${name}`); await ev(() => { window.__game.ui.paused = true; }); await place(400, -300); await wait(5200); if (await folk(() => window.__crowd(window.__home).folk.some((p) => p.ruf?.def.id === 'predigt'))) missing.push('Predigt endet nicht');
    }
    if (!(size[0] > size[1])) missing.push(`gute Predigt zieht nicht mehr Leute an (${size})`);
  }
  if (want('wunder')) {
    await look(1.25, 1000); await place(400, -300);
    for (const [name, id, x, y] of [['vision', 'vision', 70, 30], ['zeichen', 'zeichen', 0, 0], ['zorn', 'zorn', 34, 24], ['zwietracht', 'zwietracht', 0, 0]]) {
      const before = await folk(() => window.__crowd(window.__home).folk.map((p) => [p.seed, p.x, p.y])); await ev(([id, x, y]) => { const g = window.__game, h = window.__home; g.state.fx.push({ type: 'power', id, x: h.x + x, y: h.y + y, cid: 0, radius: 200, gained: 0 }); }, [id, x, y]); await wait(name === 'zorn' ? 1100 : 0); if (name === 'zorn') await part('wunder-zorn-flucht'); await wait(3200); await part(`wunder-${name}`);
      const r = await ev(([x, y, before]) => { const m = new Map(before.map(([s, x, y]) => [s, { x, y }])), F = window.__crowd(window.__home).folk.filter((p) => m.has(p.seed) && p.ruf), d = (q) => Math.hypot(q.x - x, q.y - y), avg = (l) => l.reduce((a, b) => a + b, 0) / Math.max(1, l.length); return { n: F.length, arme: F.filter((p) => p.pose === 'raise').length, art: F[0]?.ruf.def.id, vor: avg(F.map((p) => d(m.get(p.seed)))), nach: avg(F.map(d)) }; }, [x, y, before]);
      out.push(`Wunder ${name}: ${r.n} reagieren (${r.art}), ${r.arme} mit erhobenen Armen, Abstand ${r.vor.toFixed(0)} → ${r.nach.toFixed(0)}`); const harm = id[0] === 'z' && id !== 'zeichen'; if (r.n < 2 || r.art !== (harm ? 'schreck' : 'wunder') || (harm && r.nach < r.vor + 5) || (!harm && !r.arme)) missing.push(`Wunder ${name}`); await wait(5500);
    }
  }
  if (want('andacht')) {
    await place(400, -300); await ev(() => { const g = window.__game, st = g.state, h = window.__home, c = window.__crowd(h); let at = null; for (let k = 0; k < 40 && !at; k++) { const a = 0.2 + k * 0.5, q = { x: Math.cos(a) * (c.ground.R + 62), y: Math.sin(a) * (c.ground.R + 52) }; if (q.y > -20 && [0, 1, 2, 3].every((i) => c.ground.T.sheetAt(h.x + q.x + [22, -22, 0, 0][i], h.y + q.y + [0, 0, 22, -22][i]) >= 3)) at = q; } at ??= { x: 96, y: 40 }; window.__b = { id: 99901, cid: 0, type: 'altar', x: h.x + at.x, y: h.y + at.y, level: 1, kraft: false, hill: false, born: 0, done: 0, guard: 0 }; st.buildings.push(window.__b); h.f = { 0: h.pop * 0.9 }; });
    const rate = {}; for (const f of [95, 20]) { await ev((f) => { const h = window.__home; h.faith = { 0: f }; h.fatigue = {}; window.__crowd(h).merk.andacht?.clear(); }, f); await look(1.25, 9000, 24, 34); let n = 0, best = 0, max = 0; for (let k = 0; k < 30; k++) { await wait(400); const b = await folk(() => window.__crowd(window.__home).folk.filter((p) => p.ruf?.def.id === 'andacht' && p.pose === 'bow' && p.st === 'tut').length); n += b; if (f === 95 && b > best) { best = b; await part('andacht'); } max = Math.max(max, b); } rate[f] = n / 30; out.push(`Andacht bei Glaube ${f}: im Mittel ${(n / 30).toFixed(1)}, höchstens ${max} verneigen sich`); }
    if (!(rate[95] > rate[20])) missing.push('Andacht folgt dem Glauben nicht ' + JSON.stringify(rate)); await ev(() => { const st = window.__game.state; st.buildings = st.buildings.filter((b) => b.id !== 99901); });
  }
  if (want('gruss')) {
    await ev(() => { const h = window.__home; h.f = { 0: h.pop * 0.5, 1: h.pop * 0.35 }; h.faith = { 0: 80, 1: 70 }; }); await place(400, -300); await look(1.5, 2500, 10); let wave = 0, back = 0;
    await ev(() => { const g = window.__game, L = g.state.cults[0].leader, h = window.__home; let k = 0; window.__uhr = setInterval(() => { L.x = h.x + 100 - k * 0.7; L.y = h.y + 34; if (++k > 200) clearInterval(window.__uhr); }, 33); }); for (let k = 0; k < 14; k++) { await wait(450); const r = await folk(() => { const l = window.__crowd(window.__home).folk.filter((p) => p.halt); return [l.filter((p) => p.cid === 0).length, l.filter((p) => p.cid === 1).length]; }); if (r[0] && r[1] && r[0] + r[1] > wave + back) { [wave, back] = r; await part('gruss'); } }
    out.push(`Gruß: ${wave} winken, ${back} kehren den Rücken`); if (!wave || !back) missing.push('Gruß'); await place(400, -300); await wait(6000); if (await folk(() => window.__crowd(window.__home).folk.some((p) => p.halt))) missing.push('Gruß endet nicht');
  }
  // Rechenzeit: drawPeople für alle Orte im Bild, 600 Bilder nach 500 zum Aufwärmen, ohne Drossel; dazu ein Dauerlauf über zwei Minuten
  if (want('zeit')) for (const [name, zoom] of [['mittel', 0.5], ['mittel', 0.8], ['nah', 1.5]]) {
    await look(zoom, 2500); const r = await ev(async () => { const { drawPeople } = await import('./src/render/people.js'), g = window.__game, R = g.renderer, st = g.state, i = R.info, v = i.view, towns = st.settlements.filter((s) => s.x > v.x0 && s.x < v.x1 && s.y > v.y0 && s.y < v.y1), c = R.ctx, looks = towns.map((s) => R.territory.look(st, s, R.t)); c.save(); c.setTransform(i.k, 0, 0, i.k, -v.x0 * i.k, -v.y0 * i.k); let t = R.t; const ms = []; for (let k = 0; k < 1100; k++) { t += 1 / 60; const a = performance.now(); towns.forEach((s, q) => drawPeople(c, st, s, looks[q], t, 0, { ...i, t })); const d = performance.now() - a; if (k >= 500) ms.push(d); if (k % 60 === 0) { c.getImageData(0, 0, 1, 1); await new Promise((f) => setTimeout(f, 0)); } } c.restore(); ms.sort((a, b) => a - b); return { ms: ms.reduce((a, b) => a + b, 0) / ms.length, max: ms[Math.floor(ms.length * 0.98)], orte: towns.length, leute: towns.reduce((a, s) => a + window.__crowd(s).drawn.length, 0) }; });
    out.push(`Zeit bei Zoom ${zoom}: ${r.ms.toFixed(2)} ms je Bild (98 von 100 Bildern unter ${r.max.toFixed(1)}), ${r.leute} Figuren in ${r.orte} Orten`); if (r.ms > 1) missing.push(`Rechenzeit ${r.ms.toFixed(2)} ms`);
    const b = await ev(async () => { const { figureMemory } = await import('./src/render/figures.js'), make = document.createElement; let n = 0; document.createElement = function (k, ...a) { if (k === 'canvas') n++; return make.call(document, k, ...a); }; await new Promise((f) => setTimeout(f, 4000)); document.createElement = make; return { n, mb: figureMemory() / 1048576 }; }); out.push(`  neu gebackene Flächen in 4 s: ${b.n}, Figurenvorrat ${b.mb.toFixed(1)} MB`);
  }
  if (want('nacht')) { await ev(() => { window.__game.state.phase = 0.75; }); await look(1.5, 2600); await shot(`${ep}-nacht-nah`); await look(0.8, 1800); await shot(`${ep}-nacht-mittel`); await ev(() => { window.__game.state.phase = 0.25; }); }
  // Weniger Bewegung und sparsames Zeichnen: niemand geht, weniger Leute, keine Drachen
  if (want('sparsam')) {
    await look(1.5, 1200); await ev(() => document.body.classList.add('ruhig')); await wait(800); const pos = () => ev(() => JSON.stringify(window.__crowd(window.__home).folk.map((p) => [p.x, p.y]))), a = await pos(); await wait(2500); if (a !== (await pos())) missing.push('Ruhe'); await shot(`${ep}-ruhig`); await ev(() => { document.body.classList.remove('ruhig'); window.__game.renderer.lowFx = true; }); await wait(2500); const n = await ev(() => window.__crowd(window.__home).drawn.length); await shot(`${ep}-sparsam`); await ev(() => { window.__game.renderer.lowFx = false; }); if (a === (await pos())) missing.push('nach der Ruhe geht niemand weiter'); out.push(`Weniger Bewegung: niemand geht; sparsam: noch ${n} Figuren`);
  }
  if (want('dauer')) {
    const r = await ev(async () => { const g = window.__game, R = g.renderer, st = g.state; const res = { jump: 0, wall: 0, wet: 0, n: 0, taten: {}, dicht: 0, bau: 0, orte: 0 }; const { Crowd, paths } = await import('./src/render/people.js'), { layoutOf } = await import('./src/render/villages.js');
      for (const s of st.settlements) { const c = new Crowd(s), info = R.territory.look(st, s, R.t); let t = 1000; const b0 = performance.now(); c.T = R.terrain; c.settle(st, c.T, layoutOf(s)); res.grund = Math.max(res.grund ?? 0, performance.now() - b0); const b1 = performance.now(); paths.left = 40; c.update(st, info, t, R); res.bau = Math.max(res.bau, performance.now() - b1); res.orte++; for (let k = 0; k < 1200; k++) { t += 0.1; const was = c.folk.map((p) => [p, p.x, p.y]); paths.left = 99; c.update(st, info, t, R); for (const [p, x, y] of was) { res.n++; if (Math.hypot(p.x - x, p.y - y) > 4.6) res.jump++; if (p.st === 'geht' && c.ground.cost[c.ground.cell(p.x, p.y)] === 9) res.wall++; if (Math.hypot(p.x, p.y) > c.ground.R + 7 && c.ground.wet(p.x, p.y)) res.wet++; if (p.st === 'tut' && p.pose === 'fish') { const q = p.ziel; if (q && !c.ground.wet(q.x + q.dir * 15, q.y + 2)) res.dry = (res.dry || 0) + 1; } } if (k % 10 === 0) for (const p of c.folk) { const id = p.st === 'geht' ? p.mit : p.st === 'tut' ? [p.pose].flat().join('+') : 'im Haus'; res.taten[id] = (res.taten[id] || 0) + 1; } } } return res; });
    out.push(`Dauerlauf: ${r.orte} Orte, je 2 min; Sprünge ${r.jump}, in Wänden ${r.wall}, im Wasser ${r.wet} von ${r.n}; neuer Ort höchstens ${r.grund.toFixed(1)} ms Grund, im nächsten Bild ${r.bau.toFixed(1)} ms Leute\n    ` + Object.entries(r.taten).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${((n / r.n) * 1000).toFixed(1)} %`).join(', ')); if (r.jump) missing.push('Sprünge im Dauerlauf'); if (r.wet) missing.push('im Wasser'); if (r.dry) missing.push('Angel auf dem Trockenen'); if (r.wall > r.n * 0.004) missing.push('in Wänden');
  }
  if (missing.length) throw new Error('fehlt: ' + missing.join(', '));
  return `${ep}\n  ` + out.join('\n  ');
}

async function bogen(page) {
  const url = await page.evaluate(async (ep) => {
    const F = await import('./src/render/figures.js'), { PALETTES } = await import('./src/render/palette.js'), pal = PALETTES[ep], z = 4, cv = document.createElement('canvas'); cv.width = 1600; cv.height = 1500; const c = cv.getContext('2d'); F.pace.full = true;
    const TO = { chop: 'holz', hammer: ep === 'neu' ? 'holz' : 'amboss', stoke: 'feuer', drum: 'trommel', repair: 'kasten' }, poses = F.POSES.filter((p) => !['point', 'flee', 'sleep', 'bow', 'raise', 'sit', 'stand', 'wave'].includes(p));
    c.fillStyle = pal.land1; c.fillRect(0, 0, 1600, 1500); c.fillStyle = pal.night; c.globalAlpha = pal.nightA; c.fillRect(0, 1120, 1600, 380); c.globalAlpha = 1;
    c.setTransform(z, 0, 0, z, 0, 0); let x = 0, y = 26; const next = (w) => { if (x + w > 396) { x = 0; y += 40; } x += w; return x - w / 2; };
    poses.forEach((p, i) => { for (const f of F.STEPS.has(p) ? [0, 2] : [0, 1]) { const px = next(p === 'push' ? 56 : TO[p] || p === 'fish' ? 46 : 32) - (TO[p] || p === 'fish' || p === 'push' ? 9 : 0); F.figureSprite(ep, p === 'run' || p === 'kite' ? 2 : (i + f) % 5 === 2 ? 1 : (i + f) % 5, p, f, f ? '#2ec4b6' : null, false, 8).put(c, px, y, 1); if (TO[p]) F.workpiece(ep, TO[p], f, false, 8).put(c, px + (p === 'drum' ? 0 : 13), y + (p === 'drum' ? 8.5 : 6), 1); c.setTransform(2, 0, 0, 2, 0, 0); c.fillStyle = '#222'; c.font = '7px sans-serif'; c.fillText(p, px * 2 - 8, y * 2 + 22); c.setTransform(z, 0, 0, z, 0, 0); } });
    x = 0; y += 40; for (let k = 0; k < 3; k++) F.kiteSprite(ep, k, false, 8).put(c, next(30), y, 1);
    x = 0; y = 306; for (const p of ['walk', 'carry', 'push', 'chop', 'stoke', 'fish']) for (const col of [null, '#e84855']) { const px = next(p === 'push' ? 52 : 32); F.figureSprite(ep, 0, p, 0, col, true, 8).put(c, px - 5, y, 1); if (TO[p]) F.workpiece(ep, TO[p], 0, true, 8).put(c, px + 8, y + 6, 1); }
    return cv.toDataURL('image/png');
  }, ep);
  const { writeFileSync, mkdirSync } = await import('node:fs'); mkdirSync('shots/menschen', { recursive: true }); writeFileSync(`shots/menschen/bogen-${ep}.png`, Buffer.from(url.split(',')[1], 'base64'));
}
