// Leistungsmessung (rund 40 s): CPU 4-fach gedrosselt, Software-Grafik, Handy-Format. EPOCH wählt die Epoche.
// Nur aussagekräftig, wenn sonst nichts läuft. „ruhig" = alle Kacheln fertig; „Aufbau" = die Sekunde direkt nach einem Zoom- oder Zeitsprung.
export const query = `?start=${process.env.EPOCH || 'stamm'}`;
const fps = (page, ms) => page.evaluate((ms) => new Promise((res) => { let n = 0; const t0 = performance.now(); const f = () => { n++; const d = performance.now() - t0; if (d < ms) requestAnimationFrame(f); else res(n / d * 1000); }; requestAnimationFrame(f); }), ms);
export default async function (page, v) {
  if (!v.isMobile) return 'nur Handy-Format';
  await page.evaluate(async () => {
    const { step } = await import('./src/core/sim.js');
    const { choose } = await import('./src/core/decisions.js');
    const g = window.__game, st = g.state;
    for (let i = 0; i < 30 * 60 * 6; i++) { step(st, 1 / 30); st.fx.length = 0; if (st.challenge) st.challenge.until = 0; if (st.decision) choose(st, st.decision.fallback); }
    st.cults[0].recruitAt = 1e9; st.tut = { step: 999, since: 0 };
    g.cam.follow = false; const s = st.settlements[st.startSettlement]; g.cam.x = s.x; g.cam.y = s.y;
  });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const out = [], low = [];
  const m = async (name, zoom, phase, move) => {
    await page.evaluate(([z, p]) => { const g = window.__game; g.cam.zoom = z; g.state.phase = p; g.renderer.slowFor = -1e9; g.renderer.lowFx = false; }, [zoom, phase]);
    const build = await fps(page, 1000);
    // warten, bis der Hintergrundbau fertig ist und eine halbe Sekunde ruht
    const wait = await page.evaluate(() => new Promise((res) => { const t0 = performance.now(); let calm = t0; const f = () => { const r = window.__game.renderer, now = performance.now(); if (r.terrain.jobs.size || r.territory.job || r.back) calm = now; if (now - calm > 500 || now - t0 > 7000) res((now - t0) / 1000); else requestAnimationFrame(f); }; f(); }));
    if (move) await page.evaluate(() => { const g = window.__game; const f = () => { g.cam.x += 1.5; g.cam.y += 0.7; window.__mv = requestAnimationFrame(f); }; f(); });
    const calm = await fps(page, 2000);
    if (move) await page.evaluate(() => cancelAnimationFrame(window.__mv));
    out.push(`${name} ${calm.toFixed(0)} (Aufbau ${build.toFixed(0)}, ${wait.toFixed(1)} s)`); if (calm < 45) low.push(name);
  };
  await m('Tag', 0.8, 0.25); await m('Tag nah', 1.6, 0.25); await m('Tag weit', 0.3, 0.25); await m('Abend', 0.8, 0.5);
  await m('Nacht', 0.8, 0.75); await m('Nacht nah', 1.6, 0.75); await m('Nacht weit', 0.3, 0.75); await m('Kamera nachts', 0.8, 0.75, true);
  return `${process.env.EPOCH || 'stamm'}: ` + out.join(' | ') + (low.length ? `  UNTER 45: ${low.join(', ')}` : '  alles ab 45');
}
