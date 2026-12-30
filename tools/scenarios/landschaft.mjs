// Landschaft: Landmarken, Wasser, Boote, Tiere, Verkehr, Vögel, Wetter, Jahreszeiten in allen Zoomstufen.
//   EPOCH=stamm|mittel|neu   TEIL=karte,marken,tiere,wunder,netz,sparsam,wege,wetter,zeit (Standard: alles, etwa 5 min)
//   TEIL=bogen zeigt alle Einzelbilder
// Wirft einen Fehler, wenn etwas fehlt, und misst die eigene Rechenzeit je Bild (ohne Drossel).
const ep = process.env.EPOCH || 'stamm', only = process.env.TEIL ? process.env.TEIL.split(',') : null, want = (t) => (only ? only.includes(t) : t !== 'bogen');
export const query = `?start=${ep}`;
const MARKS = { stamm: ['riesenbaum', 'rippen', 'balance', 'geysir', 'blitzbaum', 'muschel'], mittel: ['muehle', 'steinring', 'riesenbaum', 'klangmast', 'balance', 'blitzbaum'], neu: ['plakat', 'windkraft', 'kuppel', 'riesenbaum', 'sockel', 'blitzbaum'] }[ep];
const BEASTS = { stamm: ['langhals', 'eber', 'bock', 'ente'], mittel: ['schaf', 'gans', 'storch', 'ente'], neu: ['fuchs', 'hund', 'ente'] }[ep];

export default async function (page, v, shot) {
  if (!v.isMobile) return 'nur Handy-Format';
  await page.setViewportSize({ width: 375, height: 700 }); const ev = (f, a) => page.evaluate(f, a), wait = (t) => page.waitForTimeout(t), out = [], missing = [];
  if (want('bogen')) { await bogen(page); return `${ep}: Bogen`; }
  await ev(async () => {
    const { step } = await import('./src/core/sim.js'), { choose } = await import('./src/core/decisions.js'), g = window.__game, st = g.state;
    for (let i = 0; i < 30 * 60 * 5; i++) { step(st, 1 / 30); st.fx.length = 0; if (st.challenge) st.challenge.until = 0; if (st.decision) choose(st, st.decision.fallback ?? st.decision.options.find((o) => o.ok !== false).id); }
    const home = st.settlements[st.startSettlement], me = st.cults[0]; home.f[0] = home.pop * 0.85; home.faith[0] = 88; home.holy = 0; me.tier = 1; me.recruitAt = 1e9; st.tut = { step: 999, since: 0 }; st.forecast = null; st.winter = 0; st.wonder = null; st.drought = null; st.wet = 0; for (const s of st.settlements) { s.plague = 0; s.riot = 0; s.feast = 0; }
    g.ui.paused = true; g.cam.follow = false; g.renderer.pace = () => {}; g.renderer.lowFx = false; g.meta.tipsOff = true;
    // Rechenzeit der eigenen Ebenen mitmessen
    const R = g.renderer, T = (window.__ms = { sum: {}, n: 0, on: false }), wrap = (o, k, name) => { const f = o[k]; o[k] = function (...a) { if (!T.on) return f.apply(this, a); const t0 = performance.now(), r = f.apply(this, a); T.sum[name] = (T.sum[name] || 0) + performance.now() - t0; return r; }; };
    for (const layer of ['ground', 'live', 'sky']) R.layers[layer].forEach((f, i) => { if (['wasser', 'tiere', 'himmel', 'funkeln', 'wetter'].includes(f.name)) wrap(R.layers[layer], i, f.name); }); wrap(R.birds, 'draw', 'voegel'); wrap(R.terrain, 'turn', 'jahreszeit'); { const f = R.paint; let n = 0; window.__still = { max: 0, sum: 0, n: 0, own: 0 }; R.layers.still.forEach((g, i) => { if (g.name === 'kulisse') R.layers.still[i] = function (...a) { const t = performance.now(); g.apply(this, a); window.__still.own += performance.now() - t; }; }); R.paint = function (...a) { const t = performance.now(); f.apply(this, a); const d = performance.now() - t, S = window.__still; S.sum += d; S.n++; S.max = Math.max(S.max, d); }; } const d = R.draw; R.draw = function (...a) { if (T.on) T.n++; return d.apply(this, a); };
    // Wetterlage erzwingen: passendes Zeitfenster suchen
    const { weatherOf } = await import('./src/render/weather.js'); window.__wetter = (kind) => { const slot = Math.floor(st.time / 75); for (let i = 1; i < 90; i++) { const time = (slot + i) * 75 + 20; if (weatherOf({ ...st, time }) === kind) { st.time = time; return true; } } return false; };
    window.__look = (x, y, zoom, phase) => { g.cam.x = x; g.cam.y = y; g.cam.zoom = zoom; if (phase !== undefined) st.phase = phase; };
    window.__home = home;
  });
  const look = async (x, y, zoom, phase = 0.25, t = 1500) => { await ev((a) => window.__look(...a), [x, y, zoom, phase]); await wait(t); };
  const measure = async (name) => { await ev(() => { Object.assign(window.__ms, { sum: {}, n: 0, on: true }); }); await wait(1600); const r = await ev(() => { const m = window.__ms; m.on = false; return Object.fromEntries(Object.entries(m.sum).map(([k, s]) => [k, s / m.n])); }); const all = Object.values(r).reduce((a, b) => a + b, 0); out.push(`${name} ${all.toFixed(2)} ms (${Object.entries(r).map(([k, s]) => `${k} ${s.toFixed(2)}`).join(', ')})`); return all; };
  const world = await ev(() => { const R = window.__game.renderer, W = R.wild(), h = window.__home; return { home: { x: h.x, y: h.y }, marks: R.terrain.marks.map(({ kind, x, y }) => ({ kind, x, y })), herds: W.fauna.herds.map((q) => ({ kind: q.kind, x: q.hx, y: q.hy })), loops: W.fleet.loops.map((l) => ({ x: l.x, y: l.y, r: l.r[0], n: l.boats.length })), spans: R.terrain.roads.list.filter((r) => r.spans.length).map((r) => ({ id: r.id, x: r.cutAt.x, y: r.cutAt.y })), flocks: R.birds.flocks.length, roads: R.terrain.roads.list.map((r) => ({ id: r.id, x: r.cutAt.x, y: r.cutAt.y, len: r.x1 - r.x0 + r.y1 - r.y0 })) }; });
  const near = (list) => [...list].sort((a, b) => Math.hypot(a.x - world.home.x, a.y - world.home.y) - Math.hypot(b.x - world.home.x, b.y - world.home.y))[0], H = world.home;
  for (const k of MARKS) if (!world.marks.some((m) => m.kind === k)) missing.push(`Landmarke ${k}`);
  for (const k of BEASTS) if (!world.herds.some((h) => h.kind === k)) missing.push(`Tierart ${k}`);
  if (!world.loops.length) missing.push('Boote'); if (world.flocks < 10) missing.push('Vogelschwärme'); if (!world.spans.length) missing.push('Brücken');
  out.push(`${world.marks.length} Landmarken, ${world.herds.length} Herden, ${world.loops.reduce((a, l) => a + l.n, 0)} Boote auf ${world.loops.length} Gewässern, ${world.flocks} Schwärme, ${world.spans.length} Brücken`);

  if (want('karte')) {
    await look(H.x, H.y, 0.3, 0.25, 2500); await shot(`${ep}-01-weit`); await measure('weit');
    await look(H.x, H.y, 0.8); await shot(`${ep}-02-mittel`); await measure('mittel');
    const lake = near(world.loops); await look(lake.x, lake.y, 0.8); await shot(`${ep}-03-see`); await measure('See'); await look(lake.x + lake.r * 0.6, lake.y, 1.5); await shot(`${ep}-04-see-nah`);
    await look(H.x, H.y, 1.6); await shot(`${ep}-05-nah`); await measure('nah');
    await look(0, 0, 0.6, 0.25); await shot(`${ep}-06-rand`);
  }
  if (want('marken')) for (const k of MARKS) { const m = near(world.marks.filter((q) => q.kind === k)); if (!m) continue; await look(m.x, m.y - 10, 1.3); await shot(`${ep}-10-${k}`); }
  if (want('tiere')) {
    for (const k of BEASTS) { const h = near(world.herds.filter((q) => q.kind === k)); if (!h) continue; await look(h.x, h.y, 1.4, k === 'fuchs' ? 0.6 : 0.25, 2600); await shot(`${ep}-20-${k}`); }
    // Der Anführer läuft in eine Herde und in einen Schwarm: beide müssen weichen
    const k = BEASTS[0] === 'fuchs' ? 'fuchs' : BEASTS.find((q) => q !== 'ente' && q !== 'hund'), h = near(world.herds.filter((q) => q.kind === k));
    const moved = await ev(async ([x, y]) => { const g = window.__game, L = g.state.cults[0].leader, was = [L.x, L.y], doc = g.state.cults[0].doctrine; g.state.cults[0].doctrine = 'glut'; window.__look(x, y, 1, 0.25); await new Promise((r) => setTimeout(r, 700)); const H = g.renderer.wild().fauna.herds.find((q) => Math.hypot(q.hx - x, q.hy - y) < 1), a = [H.x, H.y]; L.x = H.x + 20; L.y = H.y + 12; L.task = null; await new Promise((r) => setTimeout(r, 1500)); window.__back = () => { L.x = was[0]; L.y = was[1]; g.state.cults[0].doctrine = doc; }; return Math.hypot(H.x - a[0], H.y - a[1]); }, [h.x, h.y]);
    await shot(`${ep}-21-flucht`); if (moved < 25) missing.push(`Flucht vor dem Anführer (${moved.toFixed(0)})`); await ev(() => window.__back());
    const flown = await ev(async () => { const g = window.__game, B = g.renderer.birds, L = g.state.cults[0].leader, h = window.__home, f = [...B.flocks].sort((a, b) => Math.hypot(a.x - h.x, a.y - h.y) - Math.hypot(b.x - h.x, b.y - h.y))[0], was = [L.x, L.y]; window.__look(f.x, f.y, 1, 0.25); await new Promise((r) => setTimeout(r, 900)); L.x = f.x - 40; L.y = f.y + 10; await new Promise((r) => setTimeout(r, 2000)); window.__back = () => { L.x = was[0]; L.y = was[1]; }; return f.hop; }); await shot(`${ep}-22-schwarm`); if (!flown) missing.push('Schwarm steigt auf'); await ev(() => window.__back());
    await ev(async () => { const g = window.__game, st = g.state; const h = window.__home; h.feast = st.time + 60; window.__look(h.x, h.y, 0.9, 0.25); }); await wait(1500); await shot(`${ep}-23-fest`); await ev(() => { const h = window.__home; h.feast = 0; h.plague = 40; }); await wait(1200); await shot(`${ep}-24-seuche`); await ev(() => { window.__home.plague = 0; });
  }
  if (want('wunder')) {
    // Himmelsfeuer vertreibt die Herde, Herdensegen ruft sie, die Erhebung zieht Schnipsel an
    const h = near(world.herds.filter((q) => !['ente', 'hund', 'fuchs'].includes(q.kind))) ?? near(world.herds.filter((q) => q.kind === 'fuchs')); await look(h.x, h.y, 1);
    const ran = await ev(async ([x, y]) => { const g = window.__game, H = g.renderer.wild().fauna.herds.find((q) => Math.hypot(q.hx - x, q.hy - y) < 1), a = [H.x, H.y]; g.state.fx.push({ type: 'power', id: 'zorn', cid: 0, x: H.x + 60, y: H.y + 30 }); await new Promise((r) => setTimeout(r, 1500)); return Math.hypot(H.x - a[0], H.y - a[1]); }, [h.x, h.y]); await shot(`${ep}-60-himmelsfeuer`); if (ran < 40) missing.push(`Flucht vor dem Wunder (${ran.toFixed(0)})`);
    await ev(() => { const g = window.__game, st = g.state; window.__home.bounty = st.time + 60; window.__look(window.__home.x, window.__home.y, 0.8, 0.25); }); await wait(11000); await shot(`${ep}-61-segen`); await ev(() => { window.__home.bounty = 0; });
    await ev(() => { const g = window.__game, st = g.state, h = window.__home, c = st.cults[0]; st.buildings.push({ id: 7778, cid: 0, type: 'thron', x: h.x + 150, y: h.y + 40, level: 0, kraft: false, hill: false, born: 0, done: 0, guard: 0 }); c.rise = { bid: 7778, p: 50, act: 1, held: 'leader', disturb: 0, since: 0 }; window.__look(h.x + 120, h.y + 20, 0.9, 0.25); }); await wait(2500); await shot(`${ep}-62-erhebung`); await ev(() => { const st = window.__game.state; st.buildings = st.buildings.filter((b) => b.id !== 7778); st.cults[0].rise = null; });
    const ruin = near(world.marks.filter((m) => ['steinring', 'klangmast', 'kuppel', 'sockel', 'muschel', 'rippen'].includes(m.kind))); await ev(async ([x, y]) => { const L = window.__game.state.cults[0].leader; window.__at = [L.x, L.y]; L.x = x + 78; L.y = y + 24; window.__look(x + 20, y, 1.2, 0.72); }, [ruin.x, ruin.y]); await wait(3600); await shot(`${ep}-63-ruine-wacht`); await ev(() => { const L = window.__game.state.cults[0].leader; [L.x, L.y] = window.__at; });
  }
  if (want('netz')) {
    // Pilgernetz über die Brücke: Laternen und Wimpel in Kultfarbe. Zweifel: dürres Laub. Sturm: Segel gerefft. Geysir, Kartenrand bei Nacht
    const b = near(world.spans); await ev((id) => { const st = window.__game.state, r = st.roads.find((q) => q.id === id), c = st.cults[0]; window.__net = [c.net, c.heart]; c.net = [r.a, r.b]; c.heart = r.a; }, b.id); await look(b.x, b.y, 1.1, 0.25, 9000); await shot(`${ep}-80-netz`); await look(b.x, b.y, 1.1, 0.75, 3000); await shot(`${ep}-81-netz-nacht`); await ev(() => { const c = window.__game.state.cults[0]; [c.net, c.heart] = window.__net; });
    await ev(() => { window.__home.faith[0] = 20; window.__home.holy = null; }); await look(H.x + 40, H.y + 60, 1.1, 0.25, 4000); await shot(`${ep}-82-zweifel`); await ev(() => { window.__home.faith[0] = 88; window.__home.holy = 0; });
    const lake = near(world.loops), t0 = await ev(() => window.__game.state.time); await ev(() => window.__wetter('sturm')); await look(lake.x, lake.y, 0.8, 0.25, 3500); await shot(`${ep}-83-sturm-see`); await ev((t) => { window.__game.state.time = t; }, t0);
    if (ep === 'stamm') { const q = near(world.marks.filter((m) => m.kind === 'geysir')); await look(q.x, q.y - 30, 1.2); await ev(([x, y]) => { window.__game.state.fx.push({ type: 'power', id: 'vision', cid: 0, x: x + 150, y }); }, [q.x, q.y]); await wait(2600); await shot(`${ep}-84-geysir`); }
    await look(330, 330, 0.55, 0.75, 3000); await shot(`${ep}-85-rand-nacht`);
    // Dreht sich der Kraftort schneller, wenn ein Bauwerk ihn nutzt?
    const spin = await ev(async () => { const g = window.__game, st = g.state, k = st.kraftorte[0], R = g.renderer, wait = (t) => new Promise((r) => setTimeout(r, t)); window.__look(k.x, k.y, 1, 0.25); await wait(1200); const idle = R.kraftSpin(0); st.buildings.push({ id: 7779, cid: 0, type: 'altar', x: k.x, y: k.y + 40, level: 0, kraft: true, hill: false, born: 0, done: 0, guard: 0 }); await wait(4000); const used = R.kraftSpin(0); st.buildings = st.buildings.filter((b) => b.id !== 7779); return [idle, used]; }); out.push(`Kraftort dreht ${spin[0].toFixed(2)} → ${spin[1].toFixed(2)} rad/s`); if (spin[1] < spin[0] * 3) missing.push('Kraftort dreht schneller');
  }
  if (want('sparsam')) {
    // Sparmodus und ruhige Darstellung: nichts wirft Fehler, die Zierde fehlt, Boote und Tiere bleiben
    await ev(() => { window.__game.renderer.lowFx = true; }); await look(H.x, H.y, 0.8); await shot(`${ep}-70-sparmodus`); await measure('Sparmodus'); await ev(() => { window.__game.renderer.lowFx = false; document.body.classList.add('ruhig'); }); await wait(900); await shot(`${ep}-71-ruhig`); await ev(() => { document.body.classList.remove('ruhig'); });
  }
  if (want('wege')) {
    const b = near(world.spans); if (b) { await look(b.x, b.y, 1.1); await shot(`${ep}-30-bruecke`); await look(b.x, b.y, 1.1, 0.75, 2600); await shot(`${ep}-31-bruecke-nacht`); }
    const r = near(world.roads.filter((q) => q.len > 520 && !world.spans.some((s) => s.id === q.id))); await ev((id) => { const st = window.__game.state, r = st.roads.find((q) => q.id === id); r.cut = st.time + 60; window.__cut = r; }, r.id); await look(r.x, r.y, 1.1, 0.25, 6500); await shot(`${ep}-32-stau`); await look(r.x, r.y, 1.1, 0.75, 2600); await shot(`${ep}-33-stau-nacht`); await ev(() => { window.__cut.cut = window.__game.state.time - 2; }); await look(r.x, r.y, 1.1, 0.25, 2600); await shot(`${ep}-34-geheilt`); await ev(() => { window.__cut.cut = 0; });
    const c = await ev(() => { const g = window.__game, st = g.state, k = [...st.kraftorte].sort((a, b) => Math.hypot(a.x - window.__home.x, a.y - window.__home.y) - Math.hypot(b.x - window.__home.x, b.y - window.__home.y))[0]; return k; }); await look(c.x, c.y, 1.2); await shot(`${ep}-35-kraftort`); await ev((c) => { const st = window.__game.state; st.buildings.push({ id: 7777, cid: 0, type: 'altar', x: c.x + 6, y: c.y + 4, level: 1, kraft: true, hill: false, born: 0, done: 0, guard: 0 }); }, c); await wait(2500); await shot(`${ep}-36-kraftort-genutzt`); await ev(() => { const st = window.__game.state; st.buildings = st.buildings.filter((b) => b.id !== 7777); });
  }
  if (want('wetter')) {
    const t0 = await ev(() => window.__game.state.time), at = near(world.herds.filter((q) => q.kind !== 'ente')) ?? H, X = (at.x + H.x) / 2, Y = (at.y + H.y) / 2;
    for (const w of ['regen', 'wind', 'wolkig', 'sturm']) { const ok = await ev((w) => window.__wetter(w), w); if (!ok) { missing.push(`Wetter ${w}`); continue; } await look(X, Y, w === 'wolkig' ? 0.55 : 0.85, 0.25, 1800); await shot(`${ep}-40-${w}`); if (w === 'sturm' || w === 'regen') await measure(w); await ev((t) => { window.__game.state.time = t; }, t0); }
    await ev(() => { const st = window.__game.state; st.drought = { from: st.time, until: st.time + 150 }; st.time += 0.1; }); await wait(200); await ev(() => { window.__game.state.time += 40; }); await look(X, Y, 0.85, 0.25, 2600); await shot(`${ep}-41-duerre`); await look(X, Y, 0.3, 0.25, 2600); await shot(`${ep}-42-duerre-weit`); await ev((t) => { const st = window.__game.state; st.time = t + 400; st.drought = null; }, t0);
    if (ep !== 'stamm') { const ok = await ev(() => { const g = window.__game; g.state.time = 1300; return window.__wetter('flocken'); }); if (!ok) missing.push('Flocken im Spätherbst'); await look(X, Y, 0.85, 0.25, 3600); await shot(`${ep}-43-flocken`); await ev((t) => { window.__game.state.time = t; }, t0); }   // Wolfswinter gibt es nur in der Stammeszeit
    else {
    await ev(() => { const st = window.__game.state; st.winter = st.time + 120; }); await look(X, Y, 0.85, 0.25, 3600); await shot(`${ep}-43-winter`); await measure('Winter'); await look(H.x, H.y, 1.5, 0.25, 2600); await shot(`${ep}-44-winter-nah`); await look(X, Y, 0.3, 0.25, 5200); await shot(`${ep}-45-winter-weit`);
    await ev(() => { const st = window.__game.state; for (const s of st.settlements) s.lit = 0; }); const dark = await ev(async () => { const st = window.__game.state, { isLit } = await import('./src/core/epochrules.js'), s = st.settlements.find((s) => s.pop > 10 && !st.cults.some((c) => c.alive && isLit(st, s, c.id))); return s && { x: s.x, y: s.y }; }); if (dark) { await look(dark.x, dark.y, 1.1, 0.75, 3600); await shot(`${ep}-46-woelfe`); } await ev((t) => { const st = window.__game.state; st.winter = 0; st.time = t; }, t0);
    }
  }
  if (want('zeit')) {
    await look(H.x, H.y, 0.8, 0.75, 3200); await shot(`${ep}-50-nacht`); await measure('Nacht'); const lake = near(world.loops); await look(lake.x, lake.y, 0.8, 0.75, 2600); await shot(`${ep}-51-see-nacht`); await look(H.x + 150, H.y + 120, 1.5, 0.75, 2600); await shot(`${ep}-52-nah-nacht`); await look(H.x, H.y, 0.3, 0.75, 2600); await shot(`${ep}-53-weit-nacht`);
    for (const [name, time] of [['fruehling', 60], ['sommer', 520], ['herbst', 1000], ['spaetherbst', 1400]]) { await ev((t) => { window.__game.state.time = t; }, time); await look(H.x + 200, H.y - 100, 0.5, 0.25, 4200); await shot(`${ep}-54-${name}`); }
  }
  out.push(await ev(async () => { const { landMemory } = await import('./src/render/scenery.js'), S = window.__still, R = window.__game.renderer; return `Standbild ${(S.sum / S.n).toFixed(1)} ms je Rechteck (höchstens ${S.max.toFixed(1)}), davon Kulisse ${(S.own / S.n).toFixed(2)}; Bilder ${(landMemory() / 1048576).toFixed(1)} MB; Gelände in ${R.terrain.buildMs.toFixed(0)} ms gebaut`; }));
  if (missing.length) throw new Error('fehlt: ' + missing.join(', '));
  return `${ep}\n  ` + out.join('\n  ');
}

// Alle Einzelbilder nebeneinander auf dem Boden der Epoche, Tag und Nacht
async function bogen(page) {
  const url = await page.evaluate(async (ep) => {
    const S = await import('./src/render/scenery.js'), W = await import('./src/render/wildlife.js'), { PALETTES } = await import('./src/render/palette.js'), pal = PALETTES[ep], z = 3, cv = document.createElement('canvas'); cv.width = 1500; cv.height = 2300; const c = cv.getContext('2d');
    c.fillStyle = pal.land1; c.fillRect(0, 0, 1500, 1150); c.fillStyle = pal.land1; c.fillRect(0, 1150, 1500, 1150); c.globalAlpha = pal.nightA; c.fillStyle = pal.night; c.fillRect(0, 1150, 1500, 1150); c.globalAlpha = 1;
    for (const n of [0, 1]) { c.setTransform(z, 0, 0, z, 0, n * 1150); let x = 4, y = 6, row = 0; const put = (e, k = 1) => { if (!e) return; const w = e.w * k, h = e.h * k; if (x + w > 498) { x = 4; y += row + 3; row = 0; } e.put(c, x - e.x0 * k, y - e.y0 * k, k); x += w + 3; row = Math.max(row, h); }; for (const e of W.sheet(ep, !!n)) put(e, 1); x = 4; y += row + 4; row = 0; for (const [id, a] of Object.entries(S.MARK_ART)) if (S.kindsOf(ep).includes(id)) put(S.stamp(id, ep, !!n, a.box, a.draw), 0.8); }
    return cv.toDataURL('image/png');
  }, ep);
  const { writeFileSync } = await import('node:fs'); writeFileSync(`shots/landschaft-bogen-${ep}.png`, Buffer.from(url.split(',')[1], 'base64'));
}
