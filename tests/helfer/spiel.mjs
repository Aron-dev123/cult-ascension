// Gemeinsame Handgriffe der Tests: Spielstände in Form bringen, Zeit laufen lassen.
import { newGame } from '../../src/core/state.js';
import { step, econTick } from '../../src/core/sim.js';
import { updateNet } from '../../src/core/network.js';
import { buildThrone, startRise } from '../../src/core/rise.js';

export const near = (a, b, eps = 0.01) => Math.abs(a - b) < eps;
export const fxOf = (st, type) => st.fx.filter((e) => e.type === type);

// Keine Zufallsereignisse, keine KI-Züge: So prüft ein Test nur, was er prüfen will.
export function calm(opts = {}) {
  const st = newGame({ seed: 4242, ...opts });
  st.next = { kind: 'komet', at: 1e9, sid: null, x: null, y: null, ready: true };
  for (const c of st.cults) if (c.ai) c.ai.think = 1e9;
  st.wanderers.length = 0;
  return st;
}

export const run = (st, sec, fn) => { for (let i = 0; i < sec * 30 && !st.outcome; i++) { fn?.(st, i); step(st); } };
export const econ = (st, sec) => { for (let i = 0; i < sec * 2; i++) { st.time += 0.5; econTick(st, 0.5); } };

// Ort fest in die Hand eines Kults geben
export function own(st, s, cid, n, faith = 80, holy = true) {
  s.pop = Math.max(s.pop, n * 1.2); s.cap = Math.max(s.cap, s.pop);
  for (const k in s.f) if (+k !== cid) { delete s.f[k]; delete s.faith[k]; }
  s.f[cid] = n; s.faith[cid] = faith;
  if (holy) s.holy = cid;
  st.cults[cid].followers = st.settlements.reduce((a, o) => a + (o.f[cid] || 0), 0);
}

// Zusammenhängende Orte ab dem Herzort, über Straßen eingesammelt
export function cluster(st, sid, n) {
  const got = [sid];
  for (const id of got) for (const r of st.roads) {
    const o = r.a === id ? r.b : r.b === id ? r.a : null;
    if (o !== null && !got.includes(o) && got.length < n) got.push(o);
  }
  return got.map((i) => st.settlements[i]);
}

// Kult mit vollem Anspruch: Halbgott, Netz aus fünf Orten, reichlich Mittel
export function ready(st, cid, each = 120) {
  const c = st.cults[cid];
  const taken = (s) => s.holy !== null && s.holy !== cid;
  const start = taken(st.settlements[c.heart]) ? st.settlements.find((s) => !taken(s)).id : c.heart;
  c.heart = start;
  for (const s of cluster(st, start, 5)) if (!taken(s)) own(st, s, cid, each);
  c.tier = 2; c.commandmentsOffered = 2; c.offerings = 1000; c.influence = 1000;
  updateNet(st, c);
  return c;
}

export function throne(st, cid) {
  const c = st.cults[cid];
  for (const k of st.kraftorte) {
    const r = buildThrone(st, cid, k.x, k.y);
    if (!r.ok) continue;
    r.building.done = st.time;
    c.leader.x = r.building.x; c.leader.y = r.building.y; c.leader.task = null; c.leader.dead = 0;
    return r.building;
  }
  throw new Error('kein Thronplatz');
}

export function rising(st, cid) {
  ready(st, cid);
  const b = throne(st, cid);
  const r = startRise(st, cid);
  if (!r.ok) throw new Error(r.reason);
  return b;
}

export const memory = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) }; };
