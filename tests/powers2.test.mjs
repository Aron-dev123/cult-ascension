import { test } from 'node:test';
import assert from 'node:assert/strict';
import { usePower, canUse, aim, POWER_IDS } from '../src/core/powers.js';
import { canPreachAt } from '../src/core/actions.js';
import { stealFactor } from '../src/core/doctrine.js';
import { addBuilding, build, canBuild, buildCost, destroyBuilding, BUILDING_TYPES } from '../src/core/buildings.js';
import { cutPoint, cutSlow } from '../src/core/movement.js';
import { updateNet } from '../src/core/network.js';
import { nextUnlock, seesIntent, intentText, isShy } from '../src/core/info.js';
import { addDisciple } from '../src/core/disciples.js';
import { calm, econ, run, own, near, fxOf, cluster } from './helfer/spiel.mjs';

const god = (opts) => {
  const st = calm({ doctrine: 'weg', ...opts }), s = st.settlements[st.startSettlement], me = st.cults[0];
  own(st, s, 0, 60, 60, false);
  s.pop = s.cap = 200;
  me.tier = 3; me.influence = 5000; me.offerings = 5000; me.leader.x = s.x; me.leader.y = s.y; me.commandmentsOffered = 3; me.recruitAt = 1e9;
  return { st, s, me };
};

test('Acht Wunder schalten sich nach Anhängern frei und bleiben frei', () => {
  const st = calm(), me = st.cults[0], s = st.settlements[st.startSettlement];
  assert.equal(POWER_IDS.length, 8);
  assert.equal(nextUnlock(st, 0).id, 'statue');
  own(st, s, 0, 95, 80, false);
  econ(st, 1);
  assert.deepEqual(me.unlocked.powers, ['vision', 'fuelle']);
  assert.ok(fxOf(st, 'unlock').some((e) => e.cid === 0 && e.id === 'herberge'));
  me.influence = 500;
  assert.equal(canUse(st, 0, 'schleier').reason, 'Erst ab 150 Anhängern');
  s.f[0] = 45; me.tier = 0;
  econ(st, 1);
  assert.ok(canUse(st, 0, 'fuelle').ok, 'einmal frei bleibt frei');
  assert.equal(nextUnlock(st, 0).id, 'schleier');
});

test('Fülle: dreifache Opfergaben nur für dich, 8 % mehr Bewohner', () => {
  const income = (use) => { const { st, s, me } = god(); if (use) { assert.ok(usePower(st, 0, 'fuelle', s)); assert.ok(near(s.pop, 216)); } const o = me.offerings; econ(st, 1); return me.offerings - o; };
  assert.ok(near(income(true) / income(false), 3, 0.05));
  const { st } = god();
  const far = st.settlements.find((o) => !o.f[0] && Math.hypot(o.x - st.cults[0].leader.x, o.y - st.cults[0].leader.y) < 600);
  assert.equal(aim(st, 0, 'fuelle', far.x, far.y).reason, 'Dort hast du keine Anhänger');
});

test('Schleier: keine fremde Predigt, kein Abwerben, Glaube fällt nicht, Zwietracht prallt ab', () => {
  const { st, s } = god();
  s.f[1] = 20; s.faith[1] = 50; s.faith[0] = 95;
  assert.ok(usePower(st, 0, 'schleier', s));
  assert.equal(canPreachAt(st, 1, s.id), false);
  assert.ok(canPreachAt(st, 0, s.id));
  assert.equal(stealFactor(st, s, 0, 1), 0);
  econ(st, 10);
  assert.equal(s.faith[0], 95);
  Object.assign(st.cults[1], { tier: 3, influence: 999 }); Object.assign(st.cults[1].leader, { x: s.x, y: s.y });
  assert.equal(aim(st, 1, 'zwietracht', s.x, s.y).ok, false);
  st.time += 61;
  assert.ok(canPreachAt(st, 1, s.id));
  assert.ok(aim(st, 1, 'zwietracht', s.x, s.y).ok);
});

test('Ruf: Menschen und Wanderer ziehen in den Zielort, niemand geht verloren', () => {
  const { st, s } = god();
  const all = () => st.settlements.reduce((a, o) => a + o.pop, 0) + st.wanderers.reduce((a, w) => a + w.n, 0);
  st.wanderers.push({ id: 9000, x: s.x + 300, y: s.y, cid: null, target: 0, face: 1, kind: 'wanderer', n: 1, inn: null });
  const total = all(), pop = s.pop;
  assert.ok(usePower(st, 0, 'ruf', s));
  assert.ok(near(all(), total));
  assert.ok(st.wanderers.length >= 3 && st.wanderers.every((w) => w.target === s.id));
  st.cults[0].leader.x = 0;
  run(st, 30);
  assert.ok(s.pop > pop + 5, `${pop} → ${s.pop}`);
});

test('Zwietracht: Glaube −35, große Gemeinde mit wankendem Glauben spaltet sich sofort', () => {
  const { st, s } = god();
  s.f[1] = 70; s.faith[1] = 60;
  const n = st.cults.length;
  assert.ok(usePower(st, 0, 'zwietracht', s));
  assert.equal(s.faith[1], 25);
  assert.equal(st.cults.length, n + 1);
  assert.ok(near(s.f[1], 35));
});

test('Wegbruch: trennt das Netz, bremst Anführer, eine Warte fängt ihn ab', () => {
  const { st, me } = god();
  const foe = st.cults[1], [a, b] = cluster(st, foe.heart, 2);
  own(st, a, 1, 50); own(st, b, 1, 50);
  const r = st.roads.find((o) => [o.a, o.b].includes(a.id) && [o.a, o.b].includes(b.id));
  const p = cutPoint(r);
  me.leader.x = p.x; me.leader.y = p.y;
  // andere Wege zwischen beiden kappen, damit nur dieser zählt
  for (const o of st.roads) if (o !== r) o.cut = 1e9;
  updateNet(st, foe);
  assert.equal(foe.net.length, 2);
  const w = addBuilding(st, 1, 'warte', p.x + 50, p.y, {}); w.done = 0;
  assert.ok(usePower(st, 0, 'wegbruch', p));
  assert.equal(foe.net.length, 2, 'abgefangen');
  assert.equal(w.guard, st.time + 120);
  me.cd = {};
  assert.ok(usePower(st, 0, 'wegbruch', p));
  assert.equal(foe.net.length, 1);
  assert.ok(cutSlow(st, p.x, p.y) < 1);
  st.time += 91; econ(st, 0.5);
  assert.equal(foe.net.length, 2);
});

test('Zorn auf einen Ort ohne Gebäude reißt ein Viertel an dich, Paktpartner bleiben verschont', () => {
  const { st, s, me } = god();
  s.f[1] = 40;
  assert.ok(usePower(st, 0, 'zorn', s));
  assert.ok(near(s.f[1], 40 * (1 - 0.25 * 1.5)));
  me.cd = {}; me.pacts[1] = st.time + 100;
  assert.equal(usePower(st, 0, 'zorn', s), false);
  assert.equal(aim(st, 0, 'zorn', s.x + 5000, s.y).reason, 'Zu weit weg von dir');
});

test('Alle acht Gebäude: Freischaltung, Bauzeit, Wirkung erst danach', () => {
  const { st, s, me } = god();
  assert.equal(BUILDING_TYPES.length, 8);
  me.tier = 0; me.followers = 5;
  assert.equal(canBuild(st, 0, 'schule', s.x + 80, s.y).reason, 'Erst ab 180 Anhängern');
  me.tier = 3;
  let n = 0;
  for (const type of BUILDING_TYPES) for (let i = 0; i < 90 && n < BUILDING_TYPES.length; i++) {
    const r = 80 + Math.floor(i / 30) * 65, b = build(st, 0, type, s.x + Math.cos(i * 0.21) * r, s.y + Math.sin(i * 0.21) * r);
    if (b) { n++; assert.ok(b.done > st.time + 7 && b.done <= st.time + 20); break; }
  }
  assert.equal(n, 8);
  econ(st, 21);
});

test('Herberge zieht Wanderer an, bekehrt sie und lässt Orte größer werden', () => {
  const { st, s } = god({ doctrine: 'glut' });
  const b = addBuilding(st, 0, 'herberge', s.x + 90, s.y, {}); b.done = 0;
  st.cults[0].leader.x = 0;
  const w = { id: 9000, x: b.x + 350, y: b.y, cid: null, target: 0, face: 1, kind: 'wanderer', n: 1, inn: null };
  st.wanderers.push(w);
  run(st, 8);
  assert.equal(w.cid, 0);
  s.pop = s.cap;
  econ(st, 20);
  assert.ok(s.pop > s.cap);
});

test('Speicher zahlt je Ort im Netz, der zweite nur halb; Segen Grundstein und Narben', () => {
  const income = (n) => { const { st, s, me } = god(); me.net = [1, 2, 3, 4]; for (let i = 0; i < n; i++) addBuilding(st, 0, 'speicher', 60 * i, 0, {}).done = 0; const o = me.offerings; st.settlements.forEach((x) => { x.holy = null; }); econ(st, 0.5); return me.offerings - o + (s ? 0 : 0); };
  const one = income(1) - income(0), two = income(2) - income(0);
  assert.ok(near(one, 0.24) && near(two, 0.36), `${one} ${two}`);
  const { st, s, me } = god({ blessings: ['grundstein', 'narben'] });
  assert.equal(buildCost(st, 0, 'tempel'), 0);
  let b = null;
  for (let a = 0; a < 6.3 && !b; a += 0.2) b = build(st, 0, 'tempel', s.x + Math.cos(a) * 85, s.y + Math.sin(a) * 85);
  assert.equal(me.offerings, 5000);
  assert.equal(buildCost(st, 0, 'tempel'), 104, 'der zweite Tempel kostet 30 % mehr');
  destroyBuilding(st, b, 1);
  assert.equal(buildCost(st, 0, 'tempel', b.x, b.y), 40);
  build(st, 0, 'tempel', b.x, b.y);
  assert.ok(!st.scars.some((r) => r.kind === 'ruin'));
});

test('Absichten: nur mit Warte, Späher oder Spitzel sichtbar, Text ohne Lücken', () => {
  const { st, me } = god();
  const L = st.cults[1].leader;
  assert.equal(seesIntent(st, 0, 1), false);
  const d = addDisciple(st, me, 'spaeher'); d.x = L.x; d.y = L.y + 600;
  assert.ok(seesIntent(st, 0, 1));
  me.disciples = [];
  addBuilding(st, 0, 'warte', L.x, L.y + 900, {}).done = 0;
  assert.ok(seesIntent(st, 0, 1));
  for (const kind of ['predigen', 'abwerben', 'wandern', 'bauen', 'wunder', 'staerken', 'aufstand', 'fund', 'thron', 'erheben', 'stoeren', 'duell', 'warten']) {
    st.cults[1].ai.intent = { kind, sid: 2, cid: 0, bid: 1 };
    assert.ok(!/undefined|null/.test(intentText(st, st.cults[1])) && intentText(st, st.cults[1]).length > 5, kind);
  }
  assert.equal(isShy(calm({ blessings: ['unscheinbar'] }), 0), true);
});
