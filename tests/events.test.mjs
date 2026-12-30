import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fire, eventsOf, scenesOf } from '../src/core/events.js';
import { choose, ask } from '../src/core/decisions.js';
import { addBuilding } from '../src/core/buildings.js';
import { addCommandment } from '../src/core/doctrine.js';
import { addDisciple } from '../src/core/disciples.js';
import { powerCost, usePower } from '../src/core/powers.js';
import { EVENTS } from '../src/core/config.js';
import { serialize, deserialize } from '../src/core/save.js';
import { isNight } from '../src/core/clock.js';
import { calm, econ, run, own, fxOf, near } from './helfer/spiel.mjs';

const setup = (opts) => {
  const st = calm(opts), s = st.settlements[st.startSettlement], me = st.cults[0];
  own(st, s, 0, 30, 60, false);
  s.pop = s.cap = 100;
  me.offerings = me.influence = 200;
  st.time = 200;
  return { st, s, me };
};

test('Je Epoche 9 Weltereignisse und 7 Entscheidungen, alle auslösbar und lesbar', () => {
  const kinds = new Set();
  for (const epoch of ['stamm', 'mittel', 'neu']) {
    assert.equal(eventsOf(epoch).length, 9);
    assert.equal(scenesOf(epoch).length, 7);
    for (const kind of [...eventsOf(epoch), ...scenesOf(epoch)]) {
      const { st } = setup({ epoch });
      own(st, st.settlements[st.cults[1].heart], 1, 20, 60, false);
      fire(st, kind);
      kinds.add(kind);
      for (const l of st.log) assert.ok(!/undefined|NaN|\{/.test(l.text), l.text);
      if (!scenesOf(epoch).includes(kind)) continue;
      const d = st.decision;
      assert.equal(d.kind, kind);
      assert.equal(d.options.length, 2);
      assert.ok(d.options.some((o) => o.id === d.fallback && !o.cost), 'vorsichtige Wahl kostet nichts');
      assert.ok(!/undefined|NaN|\{/.test(d.text + d.options.map((o) => o.label + o.hint).join()), d.text);
      econ(st, 1);
    }
  }
  assert.equal(kinds.size, 20, '18 Ereignisse, davon Epochenereignis und Epochenszene in je drei Fassungen');
});

test('Entscheidung: Folge tritt ein, Kosten werden abgezogen, zu teuer ist gesperrt', () => {
  const { st, s, me } = setup();
  fire(st, 'findelkind');
  assert.match(st.decision.options[0].hint, /Kostet 20 Opfergaben/);
  me.offerings = 5;
  assert.equal(choose(st, 'aufnehmen').ok, false);
  me.offerings = 50;
  const f = s.faith[0];
  assert.ok(choose(st, 'aufnehmen').ok);
  assert.equal(me.offerings, 30);
  assert.equal(s.faith[0], f + 18);
  assert.equal(choose(st, 'aufnehmen').ok, false);
});

test('Nach 30 s gilt die vorsichtige Wahl', () => {
  const { st, s } = setup();
  fire(st, 'fluechtlinge');
  s.faith[0] = 60;
  econ(st, 29);
  assert.ok(st.decision);
  const f = s.faith[0];
  econ(st, 2);
  assert.equal(st.decision, null);
  assert.ok(s.faith[0] < f - 5);
});

test('Lehre der Waage sieht einen dritten Weg', () => {
  for (const epoch of ['stamm', 'mittel', 'neu']) for (const kind of scenesOf(epoch)) {
    const { st } = setup({ epoch, doctrine: 'waage' });
    own(st, st.settlements[st.cults[1].heart], 1, 20, 60, false);
    fire(st, kind);
    const third = st.decision.options[2];
    assert.ok(third && choose(st, third.id).ok, kind);
  }
});

test('KI-Kulte entscheiden sofort', () => {
  const { st } = setup();
  const c = st.cults[1], s = st.settlements[c.heart];
  own(st, s, 1, 30, 50, false);
  c.personality = 'baumeister'; c.offerings = 100;
  fire(st, 'findelkind');
  assert.equal(c.offerings, 80);
  assert.equal(s.faith[1], 68);
});

test('Entscheidungen stehen Schlange, Dringendes drängt sich vor', () => {
  const { st } = setup();
  const d = (kind) => ({ kind, title: kind, text: '', options: [{ id: 'a', label: 'a', hint: '', ok: true }], fallback: 'a' });
  ask(st, d('eins')); ask(st, d('zwei')); ask(st, d('drei'), { urgent: true });
  assert.equal(st.decision.kind, 'drei');
  choose(st, 'a');
  assert.equal(st.decision.kind, 'eins');
  choose(st, 'a');
  assert.equal(st.decision.kind, 'zwei');
  assert.equal(st.decision.until, st.time + 30);
});

test('Schaden kündigt sich an; „deuter" zeigt alles früher', () => {
  const { st } = setup();
  st.next = { kind: 'duerre', at: st.time + 12, sid: null, x: null, y: null, ready: false };
  econ(st, 1);
  assert.equal(st.forecast, null);
  econ(st, 2);
  assert.equal(st.forecast.kind, 'duerre');
  assert.ok(st.log.some((l) => l.text.startsWith('Vorzeichen: Dürre')));
  econ(st, 10);
  assert.equal(st.forecast, null);
  const b = setup({ blessings: ['deuter'] }).st;
  b.next = { kind: 'komet', at: b.time + 15, sid: null, x: null, y: null, ready: false };
  econ(b, 1);
  assert.equal(b.forecast.kind, 'komet');
});

test('Das Ereignis Fest schmückt den Ort, ohne ein laufendes Kultfest zu verdrängen', () => {
  const { st, s } = setup();
  fire(st, 'fest', { sid: s.id });
  assert.equal(s.feast, st.time + EVENTS.festTime);
  assert.equal(s.feastBy, null);
  s.feast = st.time + 60; s.feastBy = 0;
  fire(st, 'fest', { sid: s.id });
  assert.equal(s.feast, st.time + 60);
  assert.equal(s.feastBy, 0);
});

test('Dürre trifft alle, ein Speicher schützt', () => {
  const { st, s, me } = setup();
  st.cults[1].offerings = 100;
  addBuilding(st, 0, 'speicher', s.x + 70, s.y, {}).done = 0;
  fire(st, 'duerre');
  assert.equal(me.offerings, 200);
  assert.equal(st.cults[1].offerings, 80);
});

test('Dürre steht im Spielstand und endet nach einem Regenwunder früher, außer in der Neuzeit', () => {
  for (const epoch of ['mittel', 'neu']) {
    const { st, s, me } = setup({ epoch });
    fire(st, 'duerre');
    assert.equal(st.drought.until, st.time + EVENTS.droughtTime);
    const again = deserialize(serialize(st));
    assert.deepEqual(again.drought, st.drought);
    me.influence = 999; me.unlocked.powers = ['zeichen'];
    usePower(st, 0, 'zeichen', { x: s.x, y: s.y });
    assert.equal(st.drought.until, st.time + (epoch === 'neu' ? EVENTS.droughtTime : EVENTS.spellEnds));
    assert.equal(st.wet, epoch === 'neu' ? 0 : st.time + EVENTS.spell);
  }
});

test('Finsternis: 45 s Nacht, Wunder kosten die Hälfte', () => {
  const { st } = setup();
  fire(st, 'finsternis');
  run(st, 8);
  assert.ok(isNight(st));
  assert.equal(powerCost(st, 0, 'vision'), 15);
  run(st, 40);
  assert.equal(isNight(st), false);
  assert.equal(powerCost(st, 0, 'vision'), 30);
});

test('Fundort: Wer zuerst da ist, bekommt ihn; Händler meldet ihn früher', () => {
  const { st, s, me } = setup();
  fire(st, 'fund', { sid: null, x: s.x, y: s.y });
  const before = me.offerings + me.influence;
  me.leader.x = s.x + 200; me.leader.y = s.y;
  run(st, 1);
  assert.ok(st.spot);
  me.leader.x = s.x; me.leader.y = s.y;
  run(st, 0.1);
  assert.equal(st.spot, null);
  assert.ok(me.offerings + me.influence >= before + 50);
  assert.equal(fxOf(st, 'spotTaken')[0].cid, 0);
  const d = addDisciple(st, me, 'haendler'); d.sid = s.id;
  st.next = { kind: 'fund', at: st.time + 18, sid: null, x: null, y: null, ready: false };
  econ(st, 0.5);
  assert.equal(st.forecast.kind, 'fund');
  const { x, y } = st.forecast;
  econ(st, 18);
  assert.deepEqual([st.spot.x, st.spot.y], [x, y], 'genau dort, wo angekündigt');
});

test('Aufstand: hingehen beruhigt, wegbleiben kostet jeden Fünften', () => {
  const go = (there) => {
    const { st, s, me } = setup();
    s.faith[0] = 30;
    fire(st, 'aufstand', { sid: s.id });
    assert.equal(s.riotCid, 0);
    me.leader.x = there ? s.x + 50 : 0; me.leader.y = s.y;
    const n = s.f[0];
    econ(st, 41);
    assert.equal(s.riot, 0);
    return s.f[0] / n;
  };
  assert.ok(go(true) > 0.95);
  assert.ok(near(go(false), 0.8, 0.05));
});

test('Gebot „heilen": Seuche halb so lang, danach neue Bewohner; Heilhaus verhindert sie ganz', () => {
  const { st, s, me } = setup();
  addCommandment(st, me, 'heilen');
  s.cap = 1;
  fire(st, 'plague', { sid: s.id });
  econ(st, 44);
  assert.ok(s.plague > 0);
  const p = s.pop;
  econ(st, 2);
  assert.equal(s.plague, 0);
  assert.ok(s.pop > p * 1.07);
  addBuilding(st, 0, 'heilhaus', s.x + 80, s.y, {}).done = 0;
  fire(st, 'plague', { sid: s.id });
  assert.equal(s.plague, 0);
});
