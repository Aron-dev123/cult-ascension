import { test } from 'node:test';
import assert from 'node:assert/strict';
import { doPreach, preachPlan, canPreach, convertWanderer } from '../src/core/actions.js';
import { build, buildCost, siteInfo, upgradeCost, destroyBuilding, coverage } from '../src/core/buildings.js';
import { holdFeast, stealFactor, addCommandment, knowsNumbers } from '../src/core/doctrine.js';
import { pactCost, makePact, proposePact } from '../src/core/diplomacy.js';
import { powerCost, usePower } from '../src/core/powers.js';
import { choose } from '../src/core/decisions.js';
import { killGod } from '../src/core/duel.js';
import { split } from '../src/core/faith.js';
import { claimNeed } from '../src/core/rise.js';
import { leaderSpeed } from '../src/core/sim.js';
import { COMMANDMENT_IDS } from '../src/core/data/doctrines.js';
import { EPOCHS } from '../src/core/data/epochs.js';
import { calm, econ, own, near } from './helfer/spiel.mjs';

const mixed = (opts, mine = 40, theirs = 60) => {
  const st = calm(opts), s = st.settlements[st.startSettlement];
  s.pop = s.cap = 200; s.f = { 0: mine, 1: theirs }; s.faith = { 0: 40, 1: 40 };
  st.cults[1].doctrine = 'glut'; st.cults[1].followers = theirs;
  return { st, s, me: st.cults[0] };
};
const spot = (st, s, cid = 0) => { for (let a = 0; a < 6.3; a += 0.1) { const x = s.x + Math.cos(a) * 80, y = s.y + Math.sin(a) * 80; if (siteInfo(st, x, y, cid).ok) return [x, y]; } throw new Error('kein Platz'); };

test('Wurzel: billiger bauen, langsamer gehen, geweihte Orte wehren halb ab', () => {
  const { st, s, me } = mixed({ doctrine: 'wurzel' });
  assert.equal(buildCost(st, 0, 'tempel'), 64);
  assert.ok(near(leaderSpeed(st, me), 170 * 0.88));
  assert.equal(stealFactor(st, s, 0, 1), 1);
  s.holy = 0;
  assert.equal(stealFactor(st, s, 0, 1), 0.5);
});

test('Glut: Predigt 10 % stärker und wirbt doppelt ab, Zorn billiger, Glaube sinkt schneller', () => {
  const steal = (d) => { const { st, s } = mixed({ doctrine: d }); return preachPlan(st, 0, s).steals[1]; };
  assert.ok(near(steal('glut') / steal('wurzel'), 2.2));
  assert.equal(powerCost(mixed({ doctrine: 'glut' }).st, 0, 'zorn'), 126);
  const drop = (d) => { const { st, s } = mixed({ doctrine: d }, 30); s.faith[0] = 95; econ(st, 5); return 95 - s.faith[0]; };
  assert.ok(near(drop('glut') / drop('weg'), 1.15));
});

test('Glut: Jede Predigt sät Zweifel bei Rivalen am Ort, Schutz hilft auch dagegen', () => {
  const doubt = (d, change = () => {}) => { const { st, s } = mixed({ doctrine: d }); change(st, s); const f = s.faith[1]; doPreach(st, 0, s); return f - s.faith[1]; };
  assert.equal(doubt('glut'), 8);
  assert.equal(doubt('weg'), 0);
  assert.equal(doubt('glut', (st, s) => { st.cults[1].doctrine = 'wurzel'; s.holy = 1; }), 4, 'geweihter Ort der Wurzel');
  assert.equal(doubt('glut', (st, s) => { st.cults[1].doctrine = 'schleier'; s.faith[1] = 80; }), 0, 'Schleier mit festem Glauben');
});

test('Weg: Etwa jeder zweite bekehrte Wanderer bringt genau einen Begleiter mit', () => {
  const { st } = mixed({ doctrine: 'weg' });
  for (let i = 0; i < 200; i++) {
    const w = { id: 5000 + i, x: 1500, y: 1500, cid: null, target: 0, face: 1, kind: 'wanderer', n: 1, inn: null };
    st.wanderers.push(w);
    convertWanderer(st, 0, w);
  }
  const extra = st.wanderers.filter((o) => o.kind === 'begleiter').length;
  assert.ok(extra > 70 && extra < 130, `${extra} Begleiter`);
  assert.ok(st.wanderers.every((o) => o.cid === 0));
});

test('Fest: nur mit der Lehre, Glaube +25, Ermüdung weg, mehr Mundpropaganda', () => {
  assert.equal(holdFeast(mixed({ doctrine: 'weg' }).st, 0, 18).ok, false);
  const { st, s, me } = mixed({ doctrine: 'fest' });
  me.offerings = 50; s.fatigue[0] = 3;
  assert.ok(holdFeast(st, 0, s.id).ok);
  assert.equal(me.offerings, 25);
  assert.equal(s.faith[0], 65);
  assert.equal(s.fatigue[0], 0);
  assert.match(holdFeast(st, 0, s.id).reason, /gefeiert/);
});

test('Schleier: niemand wirbt bei festem Glauben ab, Zahlen bleiben verborgen', () => {
  const { st, s } = mixed({ doctrine: 'schleier' });
  assert.equal(stealFactor(st, s, 0, 1), 1);
  s.faith[0] = 65;
  assert.equal(stealFactor(st, s, 0, 1), 0);
  assert.equal(knowsNumbers(st, 1, 0), false);
  assert.equal(knowsNumbers(st, 0, 0), true);
});

test('Waage: Predigt stiehlt nur halb, Pakte halb so teuer, doppelt so lang und einträglich', () => {
  const { st, s, me } = mixed({ doctrine: 'waage' });
  const plain = mixed({ doctrine: 'wurzel' });
  assert.ok(near(preachPlan(st, 0, s).steals[1] / preachPlan(plain.st, 0, plain.s).steals[1], 0.5));
  assert.equal(pactCost(st, 0), 20);
  makePact(st, 0, 1);
  assert.equal(me.pacts[1], st.time + 360);
  s.f[0] = 0; s.f[1] = 0; me.offerings = st.cults[1].offerings = 0;
  econ(st, 10);
  assert.ok(near(me.offerings, 5) && st.cults[1].offerings >= 4.99);
  assert.equal(proposePact(st, 0, 1), null, 'besteht schon');
});

test('Gebotswahl: drei verschiedene, Wahl gilt, KI wählt selbst, Ablauf nimmt die Vorgabe', () => {
  const st = calm(), s = st.settlements[st.startSettlement];
  own(st, s, 0, 60); own(st, st.settlements[st.cults[1].heart], 1, 60);
  econ(st, 0.5);
  assert.equal(st.cults[1].commandments.length, 1);
  const d = st.decision;
  assert.equal(d.kind, 'gebot');
  assert.equal(new Set(d.options.map((o) => o.id)).size, 3);
  assert.equal(choose(st, 'gibtsnicht').ok, false);
  assert.ok(choose(st, d.options[1].id).ok);
  assert.deepEqual(st.cults[0].commandments, [d.options[1].id]);
  econ(st, 0.5);
  assert.equal(st.decision.kind, 'juenger', 'danach kommt der freie Jüngerplatz dran');
  const fallback = st.decision.fallback;
  econ(st, 91);
  assert.equal(st.cults[0].disciples[0].trait, fallback);
  st.cults[0].tier = 0;
  econ(st, 1);
  assert.equal(st.cults[0].commandmentsOffered, 1, 'nach einem Tod kein zweites Gebot für dieselbe Stufe');
});

test('Segen „viertes" zeigt vier Gebote', () => {
  const st = calm({ blessings: ['viertes'] });
  own(st, st.settlements[st.startSettlement], 0, 60);
  econ(st, 0.5);
  assert.equal(st.decision.options.length, 4);
});

test('Gebote ändern Regeln', () => {
  const withC = (id, opts) => { const m = mixed({ doctrine: 'glut', ...opts }); if (id) assert.ok(addCommandment(m.st, m.me, id)); return m; };
  assert.ok(near(doPreach(withC('schweigen').st, 0, withC('schweigen').s) > 0, true));
  { const { st, s } = withC('schweigen'); assert.equal(stealFactor(st, s, 0, 1), 0.5); }
  { const { st, s, me } = withC('bauen'); me.offerings = 500; const b = build(st, 0, 'altar', ...spot(st, s)); assert.equal(b.done - st.time, 4); assert.equal(upgradeCost(b, st), 39); assert.equal(upgradeCost(b), 60); }
  assert.equal(claimNeed(withC('zaehlen').me), 370);
  assert.equal(claimNeed(withC(null).me), 420);
  { const { st, s } = withC('erinnern'); st.cults[0].tier = 1; killGod(st, 1, 0); assert.ok(near(s.f[0], 40 * (1 - 0.65 / 2))); }
  { const { st, s, me } = withC('zweifeln'); s.f[0] = 60; const sp = split(st, me, s); assert.ok(me.pacts[sp.id] > st.time); assert.equal(sp.ai.grudge, undefined); }
  { const { st, s, me } = withC('wandern'); me.heart = s.id; s.f[0] = 150; econ(st, 41); const p = st.wanderers.find((w) => w.kind === 'pilger'); assert.ok(p && p.cid === 0 && p.target !== s.id); }
  assert.equal(addCommandment(withC('teilen').st, withC('teilen').me, 'quatsch'), false);
  assert.equal(COMMANDMENT_IDS.length, 10);
});

test('Gebot „fürchten": billiger, aber jeder Einsatz kostet überall Glauben', () => {
  const { st, s, me } = mixed({ doctrine: 'weg' });
  addCommandment(st, me, 'fuerchten');
  me.tier = 2; me.influence = 500; s.f[1] = 60;
  assert.equal(powerCost(st, 0, 'zorn'), 117);
  me.leader.x = s.x; me.leader.y = s.y;
  const before = s.faith[0];
  assert.ok(usePower(st, 0, 'zorn', { x: s.x, y: s.y }));
  assert.equal(s.faith[0], before + 5 - 4, 'Zuschauer +5, Furcht −4');
});

test('Gebot „erinnern": Ruinen wirken halb weiter; „wachen": erster Zorn prallt ab', () => {
  const { st, s, me } = mixed({ doctrine: 'glut' });
  me.offerings = 500;
  const b = build(st, 0, 'altar', ...spot(st, s));
  b.done = 0;
  const full = coverage(st)[s.id][0].altar;
  addCommandment(st, me, 'wachen');
  s.faith[0] = 70;
  const foe = st.cults[1];
  foe.tier = 2; foe.influence = 999; foe.leader.x = b.x; foe.leader.y = b.y;
  assert.ok(usePower(st, 1, 'zorn', b));
  assert.equal(st.buildings.length, 1, 'gerettet');
  foe.cd = {};
  usePower(st, 1, 'zorn', b);
  assert.equal(st.buildings.length, 0, 'der zweite trifft');
  assert.equal(coverage(st)[s.id][0], undefined);
  addCommandment(st, me, 'erinnern');
  assert.ok(near(coverage(st)[s.id][0].altar, full / 2));
  destroyBuilding(st, { ...b, id: 1 }, 1);
  st.time += 181;
  assert.equal(coverage(st)[s.id][0], undefined, 'nach 180 s ist auch die Ruine fort');
});

test('Pakt und Schleier über dem Ort verbieten fremde Predigt, mit Begründung', () => {
  const { st, s } = mixed({ doctrine: 'glut' });
  assert.ok(canPreach(st, 0, s.id).ok);
  s.veil = { cid: 1, until: st.time + 10 };
  assert.match(canPreach(st, 0, s.id).reason, new RegExp(EPOCHS[st.epoch].powers.schleier.name));
  s.veil = null;
  makePact(st, 0, 1);
  assert.match(canPreach(st, 0, s.id).reason, /Paktpartner/);
});
