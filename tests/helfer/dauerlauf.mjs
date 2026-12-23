// Dauerlauf: 20 Spielminuten mit zufälligen Befehlen, danach und unterwegs alles auf Sinn prüfen.
import assert from 'node:assert/strict';
import { newGame } from '../../src/core/state.js';
import { step } from '../../src/core/sim.js';
import { randomCommand } from './zufall.mjs';
import { DOCTRINE_IDS } from '../../src/core/data/doctrines.js';

export function inspect(st, where) {
  const ok = (v, what) => assert.ok(Number.isFinite(v) && v >= 0, `${where}: ${what} = ${v}`);
  for (const s of st.settlements) {
    ok(s.pop, `${s.name} pop`);
    assert.ok(s.pop > 0, `${where}: ${s.name} ist leer`);
    let sum = 0;
    for (const k in s.f) { ok(s.f[k], `${s.name} f${k}`); sum += s.f[k]; assert.ok(s.faith[k] >= 0 && s.faith[k] <= 100, `${where}: Glaube ${k} = ${s.faith[k]}`); }
    assert.ok(sum <= s.pop + 1e-6, `${where}: ${s.name} hat mehr Anhänger (${sum}) als Bewohner (${s.pop})`);
    if (s.holy !== null) assert.ok(st.cults[s.holy].alive, `${where}: tote Weihe`);
  }
  for (const c of st.cults) {
    ok(c.offerings, `Opfergaben ${c.id}`); ok(c.influence, `Einfluss ${c.id}`); ok(c.scandal, `Skandal ${c.id}`);
    ok(c.leader.x, 'x'); ok(c.leader.y, 'y');
    assert.ok(c.disciples.length <= 5, `${where}: ${c.disciples.length} Jünger`);
    if (c.rise) { ok(c.rise.p, 'Erhebung'); assert.ok(c.alive && c.rise.p <= 100 && st.buildings.some((b) => b.id === c.rise.bid), `${where}: Erhebung ohne Thron`); }
    if (!c.alive) assert.ok(!c.disciples.length && !c.net.length && !st.buildings.some((b) => b.cid === c.id), `${where}: Reste von Kult ${c.id}`);
  }
  for (const w of st.wanderers) { ok(w.n, 'Wanderer'); assert.ok(st.settlements[w.target]); }
  assert.ok(st.wanderers.length < 400, `${where}: ${st.wanderers.length} Wanderer`);
}

// rich: alle Kulte starten als Halbgötter mit vollen Kassen, damit auch das Finale drankommt
export function fuzz(epoch, seed, { rich = false, all = false, minutes = 20 } = {}) {
  const st = newGame({ seed, epoch, difficulty: ['leicht', 'normal', 'schwer'][seed % 3], doctrine: DOCTRINE_IDS[seed % 6], omens: seed % 2 ? ['unruhe'] : [] });
  const dice = { rng: seed * 31 };
  if (rich) for (const c of st.cults) { c.tier = 2; c.offerings = c.influence = 3000; }
  let ms = 0;
  for (let i = 0; i < minutes * 1800 && !st.outcome; i++) {
    if (i % 15 === 0) for (const c of st.cults) if (c.alive && (all || c.isPlayer)) randomCommand(st, c.id, dice);
    if (rich && i % 9000 === 0) for (const c of st.cults) if (c.alive) { c.offerings += 500; c.influence += 500; }
    const t = performance.now();
    step(st);
    ms += performance.now() - t;
    st.fx.length = 0;
    if (i % 900 === 0) inspect(st, `${epoch} ${seed} bei ${Math.round(st.time)} s`);
  }
  inspect(st, `${epoch} ${seed} am Ende`);
  return { st, ms: ms / (st.time * 30) };
}
