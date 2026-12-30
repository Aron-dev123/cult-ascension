// Gebäude im Spiel: Besucher je nach Glaube, Speicher füllt sich, Schulplätze, Warte sucht den Rivalen, Kraftort schwebt,
// Erobertes trägt Fetzen. Dazu Nachtbild und Rechenzeit. EPOCH=stamm|mittel|neu
import { soll, wait } from './lib.mjs';
export const query = `?start=${process.env.EPOCH || 'stamm'}`;

export default async function (page, v, shot) {
  if (!v.isMobile) return 'nur Handy-Format';
  await page.setViewportSize({ width: 375, height: 667 }); const ev = (f, a) => page.evaluate(f, a);
  const at = await ev(async () => {
    const g = window.__game, st = g.state, me = st.cults[0], { addBuilding } = await import('./src/core/buildings.js'), { terrainAt, T } = await import('./src/core/world.js');
    st.time = 400; st.phase = 0.22; st.next = { kind: 'pilger', at: 1e9, sid: null, x: null, y: null, ready: false }; me.tier = 2; me.recruitAt = 1e9; me.commandmentsOffered = 9; me.offerings = 640; me.followers = 90; g.meta.tipsOff = true;
    // Freies Land in Ortsnähe suchen
    const s = st.settlements[st.startSettlement]; s.pop = s.cap = 150; s.f[0] = 90; s.faith[0] = 90; let best = null;
    for (let r = 170; r < 700 && !best; r += 30) for (let k = 0; k < 24; k++) { const x = s.x + Math.cos(k / 24 * 6.28) * r, y = s.y + Math.sin(k / 24 * 6.28) * r; if (x < 300 || y < 300 || x > 2700 || y > 2700) continue; let ok = true; for (let i = -2; i <= 2 && ok; i++) for (let j = -3; j <= 3 && ok; j++) { const t = terrainAt(st.seed, x + i * 60, y + j * 60); if (t === T.WATER || t === T.FOREST) ok = false; } if (ok && st.settlements.every((o) => Math.hypot(o.x - x, o.y - y) > 130)) { best = { x, y }; break; } }
    const c = best || { x: s.x + 200, y: s.y }; s.x = c.x; s.y = c.y - 9999; s.y = c.y;   // der Ort rückt in die Mitte, damit Besucher einen Weg haben
    const types = ['altar', 'tempel', 'statue', 'warte', 'speicher', 'herberge', 'heilhaus', 'schule'], bs = [];
    types.forEach((t, k) => { const a = k / 8 * 6.283 - 1.2, b = addBuilding(st, 0, t, c.x + Math.cos(a) * 128, c.y + Math.sin(a) * 175, {}); b.done = 0; b.level = k % 3; b.kraft = t === 'heilhaus'; if (t === 'herberge') b.was = 1; bs.push(b); });
    me.disciples = [0, 1, 2].map((k) => ({ id: 900 + k, name: `J${k}`, trait: 'heiler', sid: null, bid: null, x: c.x, y: c.y + 300, doubt: 0 })); me.leader.x = c.x; me.leader.y = c.y + 60; const L = st.cults[1].leader; L.x = c.x + 330; L.y = c.y + 40; L.dead = 0;
    g.hud.queue = []; for (let i = 0; i < 5; i++) g.hud.skipBanner(); g.cam.follow = false; return { c, warte: bs.find((b) => b.type === 'warte').id };
  });
  const look = async (x, y, zoom, phase, name, ms = 1500) => { await ev(([x, y, z, p]) => { const g = window.__game; g.cam.x = x; g.cam.y = y; g.cam.zoom = z; g.state.phase = p; g.state.decision = null; g.hud.skipBanner(); g.act('close-panel'); }, [x, y, zoom, phase]); await wait(page, ms); if (name) await shot(name); };
  const { c } = at; await look(c.x, c.y, 0.9, 0.22, 'tag'); await look(c.x + 70, c.y - 90, 1.6, 0.22, 'nah-1'); await look(c.x + 70, c.y + 120, 1.6, 0.22, 'nah-2'); await look(c.x - 80, c.y + 110, 1.6, 0.22, 'nah-3'); await look(c.x - 80, c.y - 90, 1.6, 0.22, 'nah-4'); await look(c.x, c.y, 0.9, 0.75, 'nacht');
  const ms = await ev(async () => { const { drawBuildingLive } = await import('./src/render/structures.js'), g = window.__game, x = document.createElement('canvas').getContext('2d'); x.setTransform(2, 0, 0, 2, 0, 0); const t0 = performance.now(); for (let i = 0; i < 100; i++) for (const b of g.state.buildings) drawBuildingLive(x, g.state, b, i / 60, 0); return (performance.now() - t0) / 100; });
  soll(ms < 2.5, `Bewegliche Teile kosten ${ms.toFixed(2)} ms je Bild`);
  return `acht Gebäude, bewegliche Teile ${ms.toFixed(2)} ms je Bild OK`;
}
