import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame } from '../src/core/state.js';
import { econTick } from '../src/core/sim.js';
import { canPreachAt } from '../src/core/actions.js';
import { makePact, hasPact, tickDiplomacy } from '../src/core/diplomacy.js';
import { PERSONALITIES, PERSONALITY_IDS, DIFFICULTY } from '../src/core/data/personalities.js';
import { DOCTRINES, COMMANDMENTS } from '../src/core/data/doctrines.js';
import { TRAIT_IDS } from '../src/core/data/traits.js';
import { BUILDING_TYPES } from '../src/core/buildings.js';
import { POWER_IDS } from '../src/core/powers.js';
import { offerCommandments } from '../src/core/doctrine.js';
import { intentText, throneOf, riseStatus } from '../src/core/info.js';
import { calm, run, ready, rising, own, fxOf } from './helfer/spiel.mjs';

test('Schwierigkeit bestimmt die Zahl der Rivalen', () => {
  assert.equal(newGame({ seed: 1, difficulty: 'leicht' }).cults.length, 3);
  assert.equal(newGame({ seed: 1, difficulty: 'normal' }).cults.length, 4);
  assert.equal(newGame({ seed: 1, difficulty: 'schwer' }).cults.length, 5);
});

test('KI-Kulte wachsen, bauen und bleiben im gültigen Zustand', () => {
  const st = newGame({ seed: 31 });
  run(st, 240);
  for (const c of st.cults.filter((o) => !o.isPlayer && o.alive)) {
    assert.ok(c.followers > 20, `${c.personality}: ${c.followers.toFixed(0)}`);
    assert.ok(Number.isFinite(c.offerings) && Number.isFinite(c.influence));
  }
  assert.ok(st.buildings.some((b) => b.cid !== 0), 'KI hat gebaut');
});

test('Pakt verbietet Predigten in der Hochburg des Partners', () => {
  const st = newGame({ seed: 32 });
  const home = st.settlements.find((s) => s.f[1] > 0);
  home.f[1] = 30;
  assert.ok(canPreachAt(st, 0, home.id));
  makePact(st, 0, 1);
  assert.ok(hasPact(st, 0, 1));
  assert.equal(canPreachAt(st, 0, home.id), false);
});

test('Geplanter Verrat bricht den Pakt', () => {
  const st = newGame({ seed: 33 });
  makePact(st, 0, 1);
  st.cults[1].ai.betray = { target: 0, at: st.time + 1 };
  st.time += 2;
  tickDiplomacy(st);
  assert.equal(hasPact(st, 0, 1), false);
  assert.equal(st.cults[1].ai.grudge, 0);
});

test('Ketzerei spaltet eine schwache große Gemeinde ab', () => {
  const st = newGame({ seed: 34 });
  const s = st.settlements[st.startSettlement];
  s.pop = 200; s.cap = 200; s.f[0] = 80; s.faith[0] = 10;
  const n = st.cults.length;
  for (let i = 0; i < 60; i++) { s.faith[0] = 10; econTick(st, 0.5); }
  assert.equal(st.cults.length, n + 1);
  const splinter = st.cults[n];
  assert.ok(s.f[splinter.id] > 20);
  run(st, 30);   // Splitterkult wird von der KI gesteuert, ohne Fehler
});

// ---------- Erhebung der KI ----------

// Ein Rivale mit vollem Anspruch, der ab jetzt selbst denkt; alle anderen schlafen.
function claimant(opts, personality = 'baumeister') {
  const st = calm(opts), c = st.cults[1];
  Object.assign(c, { personality, doctrine: PERSONALITIES[personality].doctrine });
  ready(st, 1);
  c.ai.think = 0;
  return { st, c };
}

test('KI erhebt sich erst nach ihrer Mindestzeit, dann mit Thron, Ansage und Absicht', () => {
  const { st, c } = claimant({});
  const from = DIFFICULTY.normal.riseFrom / PERSONALITIES[c.personality].rise;
  st.time = from - 60;
  run(st, 30);
  assert.equal(throneOf(st, 1), null, 'noch zu früh');
  st.time = from + 1;
  run(st, 90);
  assert.ok(throneOf(st, 1), 'Thron steht');
  assert.ok(c.rise, 'die Erhebung läuft');
  assert.equal(c.ai.intent.kind, 'erheben');
  assert.equal(intentText(st, c), 'Hält den Thron');
  assert.equal(fxOf(st, 'rise')[0].cid, 1);
});

test('Ungestört wird die KI Gott, und du verlierst', () => {
  const { st, c } = claimant({});
  st.time = 40 * 60;
  run(st, 12 * 60);
  assert.equal(st.outcome, 'lose');
  assert.equal(c.tier, 3);
  assert.deepEqual([fxOf(st, 'defeat')[0].reason, fxOf(st, 'defeat')[0].cid], ['rise', 1]);
});

test('Rivalen stören deine Erhebung ab den Zeichen, aber nie mehr als erlaubt zugleich', () => {
  const st = calm(), me = (rising(st, 0), st.cults[0]);
  st.time = 1500;
  me.rise.p = 40; me.rise.act = 1;
  for (const c of st.cults.slice(1)) { own(st, st.settlements[c.heart], c.id, 40); c.ai.think = 0; }
  let most = 0, seen = false;
  run(st, 200, () => {
    me.rise.p = 40; me.leader.dead = 0; me.followers = 600;
    const coming = st.cults.filter((c) => c.ai?.disturb);
    most = Math.max(most, coming.length);
    if (coming.some((c) => c.ai.intent.kind === 'stoeren' && /deine Erhebung/.test(intentText(st, c))) && riseStatus(st, 0).disturb) seen = true;
  });
  assert.ok(seen, 'jemand steht am Thron und stört');
  assert.ok(most >= 1 && most <= DIFFICULTY.normal.disturbers, `${most} Störer`);
});

test('Gleicher Seed, gleicher Verlauf: auch mit denkender KI und Erhebung', () => {
  const play = () => { const { st } = claimant({ seed: 77 }); for (const c of st.cults.slice(1)) c.ai.think = 0; st.time = 30 * 60; run(st, 300); return st; };
  const a = play(), b = play();
  assert.ok(a.cults[1].rise || a.cults[1].tier === 3, 'die Erhebung war dabei');
  assert.equal(JSON.stringify(a), JSON.stringify(b));
});

// ---------- Wesen ----------

test('Jede Persönlichkeit hat eine gültige Lieblingslehre und gültige Vorlieben', () => {
  const known = { commandments: Object.keys(COMMANDMENTS), buildings: BUILDING_TYPES, powers: POWER_IDS, traits: TRAIT_IDS };
  for (const id of PERSONALITY_IDS) {
    const P = PERSONALITIES[id];
    assert.ok(DOCTRINES[P.doctrine], id);
    for (const key in known) assert.ok(P[key].length && P[key].every((k) => known[key].includes(k)), `${id}: ${key}`);
  }
  assert.equal(new Set(PERSONALITY_IDS.map((id) => PERSONALITIES[id].doctrine)).size, Object.keys(DOCTRINES).length, 'jede Lehre hat einen Rivalen');
  for (let seed = 1; seed < 12; seed++) for (const c of newGame({ seed, difficulty: 'schwer' }).cults.slice(1)) assert.equal(c.doctrine, PERSONALITIES[c.personality].doctrine);
});

test('KI wählt ihr Gebot nach Vorliebe', () => {
  for (const id of PERSONALITY_IDS) {
    const st = calm({ seed: 7 }), c = st.cults[1], likes = PERSONALITIES[id].commandments;
    c.personality = id;
    // Von drei gezogenen gewinnt das beliebteste. Fünf von zehn sind beliebt, also klappt es in 92 % der Fälle.
    let liked = 0;
    for (let i = 0; i < 100; i++) { c.commandments = []; offerCommandments(st, c); if (likes.includes(c.commandments[0])) liked++; }
    assert.ok(liked > 80, `${id}: ${liked} von 100`);
  }
});

test('Jeder Rivale zeigt jederzeit eine lesbare Absicht, und sie passt zu seinem Wesen', () => {
  const seen = {};
  for (const seed of [3, 8, 15]) {
    const st = newGame({ seed, difficulty: 'schwer' });
    for (let i = 0; i < 480; i++) {
      run(st, 1);
      for (const c of st.cults.slice(1)) {
        if (!c.alive) continue;
        assert.ok(intentText(st, c).length > 5 && !/undefined|null/.test(intentText(st, c)), `${c.personality}: ${JSON.stringify(c.ai.intent)}`);
        ((seen[c.personality] ||= {})[c.ai.intent.kind] ||= 0);
        seen[c.personality][c.ai.intent.kind]++;
      }
    }
  }
  const share = (p, kind) => (seen[p]?.[kind] || 0) / Object.values(seen[p] || { x: 1 }).reduce((a, b) => a + b, 0);
  assert.ok(share('eiferer', 'abwerben') > share('wanderer', 'abwerben'), `Eiferer ${share('eiferer', 'abwerben')}, Wanderprediger ${share('wanderer', 'abwerben')}`);
});
