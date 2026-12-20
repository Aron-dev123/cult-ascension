// Neuer Spielstand und Hilfsfunktionen zum Lesen des Zustands.
import { WORLD, START, FAITH, TIERS } from './config.js';
import { generateWorld } from './world.js';
import { rand, int, pick, shuffle, seedFromString } from './rng.js';
import { EPOCHS, PLAYER_CULT } from './data/epochs.js';
import { PERSONALITY_IDS, DIFFICULTY } from './data/personalities.js';
import { applyBlessings } from './meta.js';

export const PLAYER = 0;
export const CULT_COLORS = ['#ffcf4a', '#e2474b', '#3fc1c9', '#a46bf5', '#6fcf5b', '#ff8a3d', '#f06bb4'];

function settlementName(st, epoch, used) {
  const parts = EPOCHS[epoch].settlementParts;
  for (let i = 0; i < 50; i++) {
    const n = parts.map((p) => pick(st, p)).join('').replace(/-$/, '');
    if (!used.has(n) && n.length > 2) { used.add(n); return n; }
  }
  return `Ort ${used.size + 1}`;
}

export function makeSigil(st) {
  return { rays: int(st, 0, 7), shape: int(st, 0, 3), rot: rand(st) * Math.PI, ring: rand(st) < 0.6 };
}

export function makeCult(st, id, opts) {
  return {
    id,
    name: opts.name,
    god: opts.god,
    godGen: opts.godGen,
    leaderName: opts.leaderName,
    color: opts.color,
    sigil: makeSigil(st),
    isPlayer: !!opts.isPlayer,
    personality: opts.personality || null,
    incomeMult: opts.incomeMult ?? 1,
    ai: opts.isPlayer ? null : { think: 0, pactOffer: 0 },
    alive: true,
    tier: 0,
    offerings: START.offerings,
    influence: START.influence,
    followers: 0,
    cd: {},
    lives: opts.lives ?? 0,
    duelReady: 0,         // Zeitpunkt, ab dem wieder Duelle möglich sind
    pacts: {},
    stats: { converted: 0, gods: 0 },
    leader: { x: opts.x, y: opts.y, task: null, channel: 0, dead: 0, face: 1 },
  };
}

export function newGame({ seed = Date.now() >>> 0, epoch = 'stamm', difficulty = 'normal', blessings = [] } = {}) {
  if (typeof seed === 'string') seed = seedFromString(seed);
  const st = { rng: seed | 0 };
  const gen = generateWorld(st, seed);
  const used = new Set();

  const state = {
    version: 1,
    seed,
    epoch,
    difficulty,
    time: 0,
    econT: 0,
    rng: st.rng,
    nextId: 1,
    kraftorte: gen.kraftorte,
    settlements: gen.settlements.map((s, i) => ({
      id: i, name: settlementName(st, epoch, used),
      x: s.x, y: s.y, size: s.size, pop: s.pop, cap: s.cap,
      f: {}, faith: {}, fatigue: {}, plague: 0, heresy: {},
    })),
    cults: [],
    buildings: [],
    wanderers: [],
    log: [],
    fx: [],      // Effekt-Warteschlange für Darstellung und Ton (nicht gespeichert)
    outcome: null,
  };
  state.rng = st.rng;

  // Startort: kleiner oder mittlerer Ort möglichst nah an der Kartenmitte.
  const c = WORLD.size / 2;
  const byCenter = (a, b) => Math.hypot(a.x - c, a.y - c) - Math.hypot(b.x - c, b.y - c);
  const start = [...state.settlements].sort((a, b) => (a.size === 2) - (b.size === 2) || byCenter(a, b))[0];
  const tpl = PLAYER_CULT[epoch];
  const player = makeCult(state, PLAYER, {
    name: `Kult ${tpl.godGen}`,
    god: tpl.god, godGen: tpl.godGen, leaderName: tpl.leader, color: CULT_COLORS[0],
    isPlayer: true, lives: 2, x: start.x + 40, y: start.y + 30,
  });
  applyBlessings(player, blessings);
  state.cults.push(player);
  addFollowers(start, PLAYER, START.followers);
  state.startSettlement = start.id;
  addRivals(state, start);
  return state;
}

// Rivalen starten möglichst weit von dir und voneinander entfernt.
function addRivals(state, start) {
  const diff = DIFFICULTY[state.difficulty];
  const ep = EPOCHS[state.epoch];
  const personalities = shuffle(state, [...PERSONALITY_IDS]);
  const leaders = shuffle(state, [...ep.leaders]);
  const gods = shuffle(state, [...ep.gods]);
  const taken = [start];
  for (let i = 0; i < diff.rivals; i++) {
    const home = state.settlements
      .filter((s) => !taken.includes(s) && s.size < 2)
      .sort((a, b) => minDist(b, taken) - minDist(a, taken))[0];
    taken.push(home);
    const [god, godGen] = gods[i % gods.length];
    const cult = makeCult(state, state.cults.length, {
      name: pick(state, ep.cultForms).replace('{g}', godGen),
      god, godGen, leaderName: leaders[i % leaders.length], color: CULT_COLORS[state.cults.length],
      personality: personalities[i % personalities.length], incomeMult: diff.income, lives: diff.aiLives,
      x: home.x + 40, y: home.y - 30,
    });
    state.cults.push(cult);
    addFollowers(home, cult.id, START.followers);
  }
}

const minDist = (s, list) => Math.min(...list.map((o) => Math.hypot(o.x - s.x, o.y - s.y)));

// Ketzerei: ein Teil der Anhänger spaltet sich als eigener KI-Kult ab.
export function createSplinter(state, parent, s) {
  const used = new Set(state.cults.filter((c) => c.alive).map((c) => c.color));
  const color = CULT_COLORS.find((c) => !used.has(c));
  if (!color) return null;
  const ep = EPOCHS[state.epoch];
  const leaderName = pick(state, ep.leaders.filter((n) => !state.cults.some((c) => c.leaderName === n))) || 'Abtrünniger';
  const cult = makeCult(state, state.cults.length, {
    name: `Abtrünnige ${parent.isPlayer ? 'deines Kults' : parent.godGen}`,
    god: `${parent.god} (wahre Lehre)`, godGen: parent.godGen,
    leaderName, color, personality: pick(state, ['eiferer', 'intrigant']),
    incomeMult: DIFFICULTY[state.difficulty].income, x: s.x + 30, y: s.y + 30,
  });
  cult.ai.grudge = parent.id;
  state.cults.push(cult);
  const moved = s.f[parent.id] * 0.5;
  s.f[parent.id] -= moved;
  addFollowers(s, cult.id, moved);
  s.faith[cult.id] = 70;
  return cult;
}

export function addFollowers(s, cid, n) {
  s.f[cid] = (s.f[cid] || 0) + n;
  if (s.faith[cid] === undefined) s.faith[cid] = FAITH.start;
}

export function unaffiliated(s) {
  let sum = 0;
  for (const k in s.f) sum += s.f[k];
  return Math.max(0, s.pop - sum);
}

export function followersOf(state, cid) {
  let n = 0;
  for (const s of state.settlements) n += s.f[cid] || 0;
  return n;
}

export const tierOf = (cult) => TIERS[cult.tier];
export const nextTier = (cult) => TIERS[cult.tier + 1] || null;

export function nearestSettlement(state, x, y, filter = () => true) {
  let best = null, bd = Infinity;
  for (const s of state.settlements) {
    if (!filter(s)) continue;
    const d = Math.hypot(s.x - x, s.y - y);
    if (d < bd) { bd = d; best = s; }
  }
  return best;
}

export function logMsg(state, text, kind = 'info') {
  state.log.push({ t: state.time, text, kind });
  if (state.log.length > 40) state.log.shift();
  state.fx.push({ type: 'toast', text, kind });
}
