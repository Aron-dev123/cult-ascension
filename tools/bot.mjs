// Balancing: ein Bot spielt viele Runden gegen die KI, verteilt auf Threads.
//   node tools/bot.mjs [Epochen] [Seeds] [Schwierigkeit] [Profil] [--ab=1] [--lehre=weg|alle] [--setze=BUILD.altar.cost=30,…] [--kurz]
//   Epochen stamm,mittel,neu · Profil aktiv | normal | passiv · --ab: erster Seed
// Ohne --lehre wechselt die Lehre des Bots von Seed zu Seed durch alle sechs.
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { cpus } from 'node:os';
import { fileURLToPath } from 'node:url';
import * as CONFIG from '../src/core/config.js';
import { DIFFICULTY, PERSONALITIES } from '../src/core/data/personalities.js';
import { DOCTRINE_IDS } from '../src/core/data/doctrines.js';
import { newGame } from '../src/core/state.js';
import { step } from '../src/core/sim.js';
import { BUILDING_TYPES } from '../src/core/buildings.js';
import { POWER_IDS } from '../src/core/powers.js';
import { riseClaim } from '../src/core/rise.js';
import { makeBot, play } from './botspieler.mjs';

const MARKS = [5, 10, 15, 20, 30], LIMIT = 60;

function override(list) {
  for (const o of list) {
    const [path, value] = o.split('='), keys = path.split('.'), last = keys.pop();
    let at = { ...CONFIG, DIFFICULTY, PERSONALITIES };
    for (const k of keys) at = at[k];
    if (at?.[last] === undefined) throw new Error(`Unbekannte Zahl: ${path}`);
    at[last] = JSON.parse(value);
  }
}

// Eine Runde. Rückgabe: alles, was die Auswertung braucht (reines JSON)
export function round({ epoch, seed, difficulty, profile, doctrine }) {
  const st = newGame({ seed: seed * 977, epoch, difficulty, doctrine });
  const bot = makeBot(profile, seed), me = st.cults[0];
  const r = { epoch, seed, doctrine, curve: [], seen: null, end: 'offen', min: LIMIT, by: null, risesFoe: 0, risesMe: 0, rises: [], needF: null, needN: null };
  const built = {}, foeBuilt = {}, stats = {};
  let steps = 0, ms = 0;
  while (st.time < LIMIT * 60 && !st.won && !st.outcome) {
    play(st, bot);
    const t = performance.now();
    step(st);
    ms += performance.now() - t;
    steps++;
    for (const e of st.fx) {
      if (e.type === 'build' && e.cid === 0) { const b = st.buildings.at(-1); if (b.cid === 0 && b.born >= st.time - 1.2 && b.id !== built.last) { built[b.type] = (built[b.type] || 0) + 1; built.last = b.id; } }
      if (e.type === 'riseEnd' && !e.won) { const x = r.rises.findLast((o) => o.cid === e.cid && !o.end); if (x) { x.end = st.time / 60; x.why = e.reason; } }
      if (e.type === 'rise') { r.rises.push({ cid: e.cid, from: st.time / 60, peak: 0 }); if (e.cid === 0) r.risesMe++; else r.risesFoe++; r.firstRise ??= { min: st.time / 60, me: e.cid === 0 }; }
      if (e.type === 'defeat') { r.end = e.reason; if (e.cid) r.by = st.cults[e.cid].personality; }
    }
    st.fx.length = 0;
    if (steps % 300 === 0) {
      for (const x of r.rises) if (!x.end) x.peak = Math.max(x.peak, st.cults[x.cid].rise?.p || 0);
      const items = riseClaim(st, 0).items;
      if (items[1].ok) r.needF ??= st.time / 60;
      if (items[2].ok) r.needN ??= st.time / 60;
    }
    const m = MARKS[r.curve.length];
    if (m && st.time >= m * 60) r.curve.push({ f: me.followers, off: me.offerings, inf: me.influence, foe: Math.max(...st.cults.slice(1).map((c) => (c.alive ? c.followers : 0))), net: me.net.length });
    if (!r.seen && st.time >= 600) r.seen = { b: me.unlocked.buildings.length - 2, p: me.unlocked.powers.length, g: me.commandments.length };
  }
  if (st.won) r.end = 'sieg';
  r.min = st.time / 60;
  delete built.last;
  r.built = built;
  r.powers = { ...me.stats.powers };
  r.disciples = me.stats.maxDisciples; r.net = me.stats.maxNet; r.deaths = me.stats.deaths; r.kills = me.stats.duels; r.pacts = me.stats.pacts; r.gebote = me.commandments;
  r.ms = ms / steps;
  r.foes = st.cults.slice(1).map((c) => ({ p: c.personality, alive: c.alive, f: c.followers, n: st.buildings.filter((b) => b.cid === c.id).length, powers: c.stats.powers, duels: c.stats.duels, pacts: c.stats.pacts, net: c.stats.maxNet, conv: c.stats.converted, stolen: c.stats.stolen || 0, off: c.offerings, inf: c.influence }));
  return r;
}

const mean = (list) => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : 0);
const median = (list) => { const s = [...list].sort((a, b) => a - b); return s.length ? (s[(s.length - 1) >> 1] + s[s.length >> 1]) / 2 : NaN; };
const pc = (n, of) => `${Math.round((100 * n) / Math.max(1, of))} %`;
const fix = (v, d = 1) => (Number.isFinite(v) ? v.toFixed(d) : '–');
const count = (list) => { const o = {}; for (const k of list) o[k] = (o[k] || 0) + 1; return Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(', ') || '–'; };

function report(list, name, brief) {
  const wins = list.filter((r) => r.end === 'sieg').map((r) => r.min).sort((a, b) => a - b), n = list.length;
  const lost = list.filter((r) => !['sieg', 'offen'].includes(r.end));
  console.log(`\n${name}: Siege ${wins.length}/${n} (${pc(wins.length, n)}), Median ${fix(median(wins))} min | Niederlagen ${lost.length} (${count(lost.map((r) => r.end))}, Median ${fix(median(lost.map((r) => r.min)))} min) | offen ${n - wins.length - lost.length}`);
  if (brief) return;
  console.log(`  Minuten bis zum Sieg: ${wins.map((w) => w.toFixed(0)).join(' ') || '–'}`);
  console.log(`  Gott wurde: ${count(lost.filter((r) => r.by).map((r) => r.by))} | Erhebungen: du ${fix(mean(list.map((r) => r.risesMe)))}, Rivalen ${fix(mean(list.map((r) => r.risesFoe)))} | erste Erhebung Minute ${fix(median(list.filter((r) => r.firstRise).map((r) => r.firstRise.min)))}`);
  const ends = (mine) => { const x = list.flatMap((r) => r.rises.filter((o) => (o.cid === 0) === mine)); return `${x.length} (vollendet oder offen ${x.filter((o) => !o.end).length}, höchster Stand der gescheiterten ${fix(median(x.filter((o) => o.end).map((o) => o.peak)), 0)})`; };
  const need = (key) => `${fix(median(list.filter((r) => r[key]).map((r) => r[key])))} (${pc(list.filter((r) => r[key]).length, n)})`;
  console.log(`  Dein Anspruch: Anhänger ab Minute ${need('needF')}, Netz ab ${need('needN')} | eigene Erhebungen ${ends(true)} | fremde ${ends(false)}`);
  const per = (key, ids) => ids.map((id) => `${id} ${fix(mean(list.map((r) => r[key][id] || 0)))}`).join(', ');
  console.log(`  Gebaut: ${per('built', BUILDING_TYPES)}`);
  console.log(`  Wunder: ${per('powers', POWER_IDS)}`);
  console.log(`  Jünger ${fix(mean(list.map((r) => r.disciples)))}, größtes Netz ${fix(mean(list.map((r) => r.net)))}, Duellsiege ${fix(mean(list.map((r) => r.kills)))}, Tode ${fix(mean(list.map((r) => r.deaths)))}, Pakte ${fix(mean(list.map((r) => r.pacts)))} | nach 10 min neu: Gebäude ${fix(mean(list.filter((r) => r.seen).map((r) => r.seen.b)))}, Wunder ${fix(mean(list.filter((r) => r.seen).map((r) => r.seen.p)))}, Gebote ${fix(mean(list.filter((r) => r.seen).map((r) => r.seen.g)))}`);
  MARKS.forEach((m, i) => {
    const at = list.map((r) => r.curve[i]).filter(Boolean);
    if (at.length) console.log(`  ${String(m).padStart(2)} min: Anhänger ${fix(mean(at.map((c) => c.f)), 0).padStart(4)}, Opfergaben ${fix(mean(at.map((c) => c.off)), 0).padStart(5)}, Einfluss ${fix(mean(at.map((c) => c.inf)), 0).padStart(5)}, Netz ${fix(mean(at.map((c) => c.net)))}, stärkster Rivale ${fix(mean(at.map((c) => c.foe)), 0)}`);
  });
  console.log(`  Schritt ${fix(mean(list.map((r) => r.ms)), 4)} ms`);
}

function byGroup(list, title, key) {
  console.log(`\n${title}`);
  for (const id of [...new Set(list.flatMap(key))].sort()) {
    const g = list.filter((r) => key(r).includes(id)), w = g.filter((r) => r.end === 'sieg');
    console.log(`  ${id.padEnd(11)} ${String(w.length).padStart(3)}/${String(g.length).padEnd(3)} ${pc(w.length, g.length).padStart(5)}  Median ${fix(median(w.map((r) => r.min)))} min`);
  }
}

function rivals(list) {
  const all = list.flatMap((r) => r.foes.map((f) => ({ ...f, god: r.by === f.p })));
  console.log('\nRivalen (Mittel je Runde)');
  for (const p in PERSONALITIES) {
    const g = all.filter((f) => f.p === p);
    if (!g.length) continue;
    const m = (fn) => fix(mean(g.map(fn)));
    const w = {};
    for (const f of g) for (const k in f.powers) w[k] = (w[k] || 0) + f.powers[k] / g.length;
    console.log(`  ${p.padEnd(11)} n ${String(g.length).padStart(3)} lebt ${pc(g.filter((f) => f.alive).length, g.length)} Gott ${pc(g.filter((f) => f.god).length, g.length)} | Anhänger ${m((f) => f.f)} Bauten ${m((f) => f.n)} Netz ${m((f) => f.net)} Duelle ${m((f) => f.duels)} Pakte ${m((f) => f.pacts)} geraubt ${pc(mean(g.map((f) => f.stolen / Math.max(1, f.conv))) * 100, 100)} Kasse ${m((f) => f.off)}/${m((f) => f.inf)} | ${Object.entries(w).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${fix(v)}`).join(' ')}`);
  }
}

async function main() {
  const flags = Object.fromEntries(process.argv.slice(2).filter((a) => a.startsWith('--')).map((a) => { const i = a.indexOf('='); return i < 0 ? [a.slice(2), true] : [a.slice(2, i), a.slice(i + 1)]; }));
  const [epochs = 'stamm,mittel,neu', seeds = '8', difficulty = 'normal', profile = 'aktiv'] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
  const from = +(flags.ab || 1), jobs = [];
  for (const epoch of epochs.split(',')) for (let i = 0; i < +seeds; i++) {
    const seed = from + i, all = flags.lehre === 'alle' ? DOCTRINE_IDS : [DOCTRINE_IDS.includes(flags.lehre) ? flags.lehre : DOCTRINE_IDS[seed % 6]];
    for (const doctrine of all) jobs.push({ epoch, seed, difficulty, profile, doctrine });
  }
  const set = flags.setze ? flags.setze.split(',') : [], done = [], t0 = Date.now(), total = jobs.length;
  const failed = [];
  await Promise.all(Array.from({ length: Math.min(+process.env.KERNE || 8, cpus().length, jobs.length) }, () => new Promise((end) => {
    const w = new Worker(fileURLToPath(import.meta.url), { workerData: { set } });
    const next = () => { const j = jobs.shift(); if (j) w.postMessage(j); else w.terminate().then(end); };
    w.on('message', (r) => { if (r.error) failed.push(r); else done.push(r); next(); });
    w.on('error', (e) => { failed.push({ error: String(e.stack || e) }); end(); });
    next();
  })));
  console.log(`${total} Runden, ${difficulty}, Bot ${profile}, ${((Date.now() - t0) / 1000).toFixed(0)} s${set.length ? `, ${set.join(' ')}` : ''}`);
  for (const epoch of epochs.split(',')) report(done.filter((r) => r.epoch === epoch), epoch, flags.kurz);
  if (epochs.includes(',')) report(done, 'gesamt', true);
  byGroup(done, 'Nach Lehre', (r) => [r.doctrine]);
  if (!flags.kurz) { byGroup(done, 'Nach Gebot', (r) => r.gebote); rivals(done); }
  for (const f of failed.slice(0, 5)) console.error('Fehler:', f.error);
}

if (isMainThread) main();
else {
  override(workerData.set);
  parentPort.on('message', (job) => { try { parentPort.postMessage(round(job)); } catch (e) { parentPort.postMessage({ error: `${JSON.stringify(job)} ${e.stack}` }); } });
}
