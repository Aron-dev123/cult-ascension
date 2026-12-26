// Prüfstand für Welt und Licht: spritzt die neuen Zustandsfelder (PLAN.md 4) in die alte Partie und macht Bilder.
// EPOCH=stamm|mittel|neu, TEIL=karte|wunder|spuren|erhebung (Bilder) oder verlauf|bau (Messungen), Standard karte
const ep = process.env.EPOCH || 'stamm', teil = process.env.TEIL || 'karte';
export const query = `?start=${ep}`;
export default async function (page, v, shot) {
  if (!v.isMobile) return 'nur Handy-Format';
  await page.setViewportSize({ width: 375, height: 812 });
  await page.evaluate(async () => {
    const { step } = await import('./src/core/sim.js');
    const g = window.__game, st = g.state, d = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), S = st.settlements;
    for (let i = 0; i < 30 * 60 * 5; i++) { step(st, 1 / 30); st.fx.length = 0; if (st.challenge) st.challenge.until = 0; }
    g.ui.paused = true; g.cam.follow = false; st.tut = { step: 999, since: 0 }; st.phase = ((st.time = 3690) % 360) / 360;
    // Straßen: kürzester Baum über alle Orte plus kurze Querverbindungen
    const pairs = []; for (const a of S) for (const b of S) if (a.id < b.id) pairs.push([d(a, b), a, b]); pairs.sort((p, q) => p[0] - q[0]);
    const root = S.map((s) => s.id), find = (i) => (root[i] === i ? i : find(root[i])), roads = [], deg = S.map(() => 0);
    const add = (l, a, b) => { const k = ((a.id * 7 + b.id * 13) % 10 / 10 - 0.45) * 0.3; deg[a.id]++; deg[b.id]++; roads.push({ id: roads.length, a: a.id, b: b.id, ax: a.x, ay: a.y, cx: (a.x + b.x) / 2 - (b.y - a.y) * k, cy: (a.y + b.y) / 2 + (b.x - a.x) * k, bx: b.x, by: b.y, len: l, bridge: false, cut: 0 }); };
    for (const [l, a, b] of pairs) { if (find(a.id) !== find(b.id)) { root[find(a.id)] = find(b.id); add(l, a, b); } else if (l < 420 && deg[a.id] < 3 && deg[b.id] < 3) add(l, a, b); }
    st.roads = roads;
    // Spielerreich: Startort und vier Orte entlang der Straßen, verschiedene Glaubensstufen
    const home = S[st.startSettlement], me = st.cults[0], net = [home.id];
    for (let q = 0; q < net.length && net.length < 6; q++) for (const r of roads) for (const [a, b] of [[r.a, r.b], [r.b, r.a]]) if (a === net[q] && !net.includes(b) && net.length < 6) net.push(b);
    const own = (s, cid, share, faith) => { s.f = { [cid]: s.pop * share }; s.faith = { [cid]: faith }; };
    net.forEach((id, i) => own(S[id], 0, [0.85, 0.7, 0.62, 0.55, 0.3, 0.25][i], [88, 80, 62, 50, 38, 20][i]));
    me.heart = home.id; me.net = net.slice(0, 4); for (const id of me.net) S[id].holy = 0; me.tier = 2; me.influence = 900;
    // Rivalen: umkämpfte Orte mit klarer Mehrheit, einer mit eigenem Netz
    const rest = S.filter((s) => !net.includes(s.id)).sort((a, b) => d(a, home) - d(b, home));
    const mix = (s, list) => { s.f = {}; s.faith = {}; for (const [c, sh, fa] of list) if (st.cults[c]) { s.f[c] = s.pop * sh; s.faith[c] = fa; } };
    mix(rest[0], [[1, 0.45, 82], [0, 0.25, 48], [2, 0.12, 60]]); mix(rest[1], [[2, 0.5, 70], [3, 0.22, 55]]); mix(rest[2], [[3, 0.4, 66], [1, 0.3, 60], [0, 0.1, 40]]);
    const c1 = st.cults[1], r1 = roads.find((r) => [r.a, r.b].some((i) => rest.some((s) => s.id === i)) && ![r.a, r.b].some((i) => net.includes(i)));
    if (r1) { own(S[r1.a], 1, 0.7, 80); own(S[r1.b], 1, 0.6, 60); S[r1.a].holy = S[r1.b].holy = 1; c1.heart = r1.a; c1.net = [r1.a, r1.b]; }
    me.leader.x = home.x + 74; me.leader.y = home.y + 40; me.leader.task = null; if (c1.alive) { c1.leader.x = rest[0].x + 70; c1.leader.y = rest[0].y + 40; c1.leader.task = null; }
    window.__w = { home, net: net.map((i) => S[i]), rest, roads };
  });
  const look = async (zoom, time, x, y, wait = 1500) => { await page.evaluate(([zoom, time, x, y]) => { const g = window.__game, h = window.__w.home; g.cam.zoom = zoom; g.state.phase = ((g.state.time = time) % 360) / 360; g.cam.x = x ?? h.x + 20; g.cam.y = y ?? h.y + 30; }, [zoom, time, x, y]); await page.waitForTimeout(wait); };
  const mem = () => page.evaluate(() => JSON.stringify(window.__game.renderer.memory()));
  if (teil === 'karte') {
    const at = await page.evaluate(() => { const w = window.__w; return { m: [w.rest[0].x, w.rest[0].y], n: [w.net[4].x, w.net[4].y] }; });
    await look(0.8, 3690); await shot(`${ep}-1-tag`); const m1 = await mem();
    await look(0.8, 3690, ...at.m); await shot(`${ep}-2-streit`);
    await look(1.6, 3690); await shot(`${ep}-3-nah`);
    await look(0.3, 3690); await shot(`${ep}-4-weit`);
    await look(0.8, 3870); await shot(`${ep}-5-nacht`);
    await look(0.3, 3870); await shot(`${ep}-6-nachtweit`);
    await look(0.8, 3776); await shot(`${ep}-7-abend`); const m2 = await mem();
    return `${ep}: 7 Bilder, Speicher Tag ${m1}, Abend ${m2}`;
  }
  if (teil === 'wunder') {
    for (const id of ['vision', 'fuelle', 'schleier', 'zeichen', 'zorn', 'ruf', 'zwietracht', 'wegbruch']) {
      await look(0.8, 3690, undefined, undefined, 900);
      const fire = async (hold) => page.evaluate(async ([id, hold]) => {
        const g = window.__game, w = window.__w, r = g.renderer, st = g.state; r.particles.clear(); r.scars.clear(); 
        const at = id === 'wegbruch' ? r.terrain.roads.list.find((q) => q.a === w.home.id || q.b === w.home.id).cutAt : id === 'zorn' ? { x: w.home.x - 60, y: w.home.y + 96 } : w.home;
        r.consumeFx({ ...st, fx: [{ type: 'power', id, cid: 0, x: at.x, y: at.y, radius: { vision: 240, zeichen: 200, zorn: 110, schleier: 110 }[id] || 180 }] });
        // Zeit anhalten: Effekte bis zum gewünschten Alter vorspulen und einfrieren
        for (let t = 0; t < hold; t += 1 / 60) r.particles.update(1 / 60);
        r.particles.__u ??= r.particles.update; r.particles.update = () => {};
      }, [id, hold]);
      for (const [n, h] of [['a', 0.35], ['b', 1.0], ['c', 4]]) { await page.evaluate(() => { const p = window.__game.renderer.particles; if (p.__u) p.update = p.__u; }); await fire(h); await page.waitForTimeout(150); await shot(`${ep}-w-${id}-${n}`); await page.evaluate(() => { const p = window.__game.renderer.particles; p.update = p.__u; }); }
    }
    return 'Wunder: 24 Bilder';
  }
  if (teil === 'spuren') {
    await page.evaluate(() => {
      const g = window.__game, st = g.state, h = window.__w.home, T = 3690, put = (kind, dx, dy, age) => ({ kind, x: h.x + dx, y: h.y + dy, cid: 0, t: T - age * 100, until: T + 100 - age * 100 });
      st.scars = [put('zorn', -120, -210, 0.1), put('zorn', 0, -220, 0.6), put('ruin', 125, -200, 0.1), put('ruin', 130, 200, 0.7), put('duel', -110, 215, 0.2), put('beben', 10, 265, 0.55), put('enthuellung', -30, -330, 0.3), put('zorn', 140, -310, 0.93)];
      const near = window.__w.roads.filter((r) => r.a === h.id || r.b === h.id); near.forEach((r, i) => { r.cut = i ? T - 20 : T + 400; });
      window.__w.net[1].veil = { cid: 0, until: 9999 }; window.__w.net[2].feast = 9999; window.__w.net[3].riot = 9999; window.__w.net[4].lit = 9999;
    });
    await look(0.8, 3690); await shot(`${ep}-s1-tag`); await look(0.8, 3870, undefined, undefined); await page.evaluate(() => { for (const s of window.__game.state.scars) { s.t += 180; s.until += 180; } }); await page.waitForTimeout(700); await shot(`${ep}-s2-nacht`);
    const cut = await page.evaluate(() => { const w = window.__w, r = window.__game.renderer.terrain.roads.list.find((q) => q.a === w.home.id || q.b === w.home.id); return [r.cutAt.x, r.cutAt.y]; });
    await look(1.5, 3690, ...cut); await shot(`${ep}-s3-riss`);
    const br = await page.evaluate(() => { const r = window.__game.renderer.terrain.roads.list.find((q) => q.spans.length); return r ? [r.cutAt.x, r.cutAt.y] : null; });
    if (br) { await look(1.2, 3690, ...br); await shot(`${ep}-s4-bruecke`); }
    const m = await page.evaluate(() => { const n = window.__w.net; return [1, 2, 3, 4].map((i) => [n[i].x, n[i].y]); });
    for (let i = 0; i < 4; i++) { await look(1, i === 3 ? 3870 : 3690, ...m[i]); await shot(`${ep}-s${5 + i}-${['schleier', 'fest', 'aufruhr', 'feuer'][i]}`); }
    return 'Spuren: 8 Bilder';
  }
  if (teil === 'erhebung') {
    for (const [n, act, p, time] of [['ruf', 0, 20, 3690], ['zeichen', 1, 60, 3690], ['nacht', 2, 80, 3690]]) {
      await page.evaluate(([act, p]) => { const g = window.__game, k = g.state.kraftorte, h = window.__w.home; const o = [...k].sort((a, b) => Math.hypot(a.x - h.x, a.y - h.y) - Math.hypot(b.x - h.x, b.y - h.y))[0]; g.state.kraftorte = [o, ...k.filter((q) => q !== o)]; g.state.cults[0].rise = { bid: -5, p, act, held: 'leader', disturb: 0, since: 3600 }; window.__k = o; }, [act, p]);
      const k = await page.evaluate(() => [window.__k.x, window.__k.y]);
      await look(0.3, time, ...k, 3800); await shot(`${ep}-e-${n}-weit`); await look(0.8, time, ...k); await shot(`${ep}-e-${n}`);
    }
    return 'Erhebung: 6 Bilder';
  }
  // Bildrate je halbe Sekunde nach jedem Wechsel, 4-fach gedrosselt; Klammer: offene Kacheln/Gebiete/Rechtecke
  if (teil === 'verlauf') {
    await page.evaluate(() => { window.__game.ui.paused = false; });
    const cdp = await page.context().newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 }); const out = [];
    for (const [name, zoom, time, move] of [['Tag', 0.8, 3690], ['Nacht', 0.8, 3870], ['Nacht weit', 0.3, 3870], ['Kamera nachts', 0.8, 3870, 1], ['Daemmerung', 0.8, 3790], ['Tag nah', 1.6, 3690]]) out.push(`\n${name.padEnd(14)}` + await page.evaluate(([z, t, move]) => new Promise((res) => {
      const g = window.__game, r = g.renderer; g.cam.zoom = z; g.state.phase = ((g.state.time = t) % 360) / 360; let n = 0, t0 = performance.now(), line = '', b = 0;
      const f = () => { r.slowFor = -1e9; r.lowFx = false; n++; if (move) { g.cam.x += 1.5; g.cam.y += 0.7; } const d = performance.now() - t0; if (d > 500) { line += ` ${(n / d * 1000).toFixed(0).padStart(3)}(${r.terrain.jobs.size}/${r.territory.job ? 1 : 0}/${r.front ? [...r.front.layers.values()].reduce((a, L) => a + (L.todo?.length || 0), 0) : '-'})`; n = 0; t0 = performance.now(); if (++b >= 10) return res(line); } requestAnimationFrame(f); }; requestAnimationFrame(f); }), [zoom, time, move]));
    return out.join('');
  }
  // Bauzeiten ohne Drossel und die Ruheprobe: im Stillstand darf nichts neu gemalt werden
  if (teil === 'bau') return page.evaluate(async () => {
    const g = window.__game, st = g.state, r = g.renderer, T = r.terrain, s = window.__w.home, out = [], wait = (ms) => new Promise((f) => setTimeout(f, ms)), px = (c) => c.getContext('2d').getImageData(0, 0, 1, 1);
    let n = 0; const p0 = r.paint; r.paint = function (...a) { n++; return p0.apply(this, a); }; for (const [name, time] of [['Tag', 3690], ['Nacht', 3870]]) { st.phase = ((st.time = time) % 360) / 360; await wait(4000); n = 0; await wait(1500); out.push(`${name} in Ruhe: ${n} Malvorgaenge`); } delete r.paint; r.draw = () => {}; await wait(200);
    for (const [lod, size] of [[1, 400], [2, 300], [3, 180]]) { let t = 0; for (let k = -2; k < 3; k++) { const job = { lod, ti: Math.floor(s.x / size) + k, tj: Math.floor(s.y / size), key: `x${k}` }, q = performance.now(); for (const _ of T.buildTile(job)); px(T.tiles.get(job.key).cv); t += performance.now() - q; T.tiles.delete(job.key); } out.push(`Kachel ${lod}: ${(t / 5).toFixed(1)} ms`); }
    for (const lod of [0, 1, 2]) { let t = 0; for (const o of window.__w.net) { const i = r.territory.look(st, o, 1e6), q = performance.now(); for (const _ of r.territory.build(st, o, lod, i, 1e6)); const p = r.territory.patches.get(`${o.id}:${lod}`); px(p.body); px(p.light); t += performance.now() - q; } out.push(`Gebiet ${lod}: ${(t / window.__w.net.length).toFixed(1)} ms`); }
    const F = r.front, n1 = F.layers.has(1) ? 1 : 0, q = performance.now(); r.t = 1e6; F.render(n1, [F.V.x0, F.V.y0, F.V.x1, F.V.y1]); px(F.layers.get(n1).cv); out.push(`Vollbild ${n1 ? 'Nacht' : 'Tag'}: ${(performance.now() - q).toFixed(1)} ms`, `Gelaende: ${T.buildMs.toFixed(0)} ms`, `Speicher ${JSON.stringify(r.memory())}`);
    return out.join('\n   ');
  });
}
