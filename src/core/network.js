// Weihe und Pilgernetz: Welche Orte sind geweiht, welche hängen am Herzort?
import { HOLY } from './config.js';
import { logMsg } from './state.js';
import { variants } from './rumors.js';

// ---------- Weihe ----------

function tickHoly(state, s, dt) {
  for (const k in s.f) {
    const cid = +k;
    const share = s.f[k] / Math.max(1, s.pop);
    if (s.holy === cid) {
      if (share < HOLY.loseShare || s.faith[k] < HOLY.loseFaith) unhallow(state, s);
      continue;
    }
    const good = share >= HOLY.share && s.faith[k] >= HOLY.faith && state.cults[cid].alive;
    const t = Math.max(0, (s.holyT[k] || 0) + (good ? dt : -dt));
    if (t >= HOLY.time) hallow(state, s, cid);
    else if (t > 0) s.holyT[k] = t;
    else delete s.holyT[k];
  }
}

function hallow(state, s, cid) {
  if (s.holy !== null) unhallow(state, s);
  s.holy = cid;
  delete s.holyT[cid];
  state.fx.push({ type: 'holy', cid, sid: s.id, x: s.x, y: s.y });
  if (cid === 0) logMsg(state, variants('geweiht', state, { s: s.name }), 'good');
}

export function unhallow(state, s) {
  const cid = s.holy;
  s.holy = null;
  state.fx.push({ type: 'unholy', cid, sid: s.id, x: s.x, y: s.y });
  if (cid === 0) logMsg(state, variants('entweiht', state, { s: s.name }), 'bad');
}

export const holyPlaces = (state, cid) => state.settlements.filter((s) => s.holy === cid);

// Was fehlt diesem Ort noch zur Weihe? { holy, share, faith, progress 0..1, ok: läuft die Zeit? }
export function holyStatus(state, s, cid) {
  const share = (s.f[cid] || 0) / Math.max(1, s.pop), faith = s.faith[cid] ?? 0;
  return { holy: s.holy === cid, share, faith, progress: s.holy === cid ? 1 : (s.holyT[cid] || 0) / HOLY.time, ok: share >= HOLY.share && faith >= HOLY.faith };
}

// ---------- Herzort ----------

export function canSetHeart(state, cid, sid) {
  const c = state.cults[cid], s = state.settlements[sid];
  if (!s || s.holy !== cid) return { ok: false, reason: 'Der Herzort muss dir geweiht sein' };
  if (c.heart === sid) return { ok: false, reason: 'Hier schlägt dein Herz schon' };
  if (c.heartReady > state.time) return { ok: false, reason: `Das Herz ist gerade erst umgezogen (${Math.ceil(c.heartReady - state.time)} s)` };
  return { ok: true };
}

export function setHeart(state, cid, sid) {
  const check = canSetHeart(state, cid, sid);
  if (!check.ok) return check;
  const c = state.cults[cid];
  c.heart = sid;
  c.heartReady = state.time + HOLY.heartCooldown;
  updateNet(state, c);
  return { ok: true };
}

// KI: Herz ist der größte geweihte Ort, mit etwas Trägheit gegen ständiges Umziehen
function aiHeart(state, c) {
  const places = holyPlaces(state, c.id);
  if (!places.length) return;
  const best = places.reduce((a, b) => (b.f[c.id] > a.f[c.id] ? b : a));
  const now = state.settlements[c.heart];
  if (!now || now.holy !== c.id || best.f[c.id] > now.f[c.id] * HOLY.aiHeartLead) c.heart = best.id;
}

// ---------- Pilgernetz ----------

export const isCut = (state, r) => r.cut > state.time;

// Breitensuche vom Herzort über unbeschädigte Straßen und eigene geweihte Orte.
// Die Lehre des Weges darf dabei je einen Ort überspringen, der niemandem geweiht ist.
export function findNet(state, cult) {
  const heart = state.settlements[cult.heart];
  if (!heart || heart.holy !== cult.id) return [];
  const links = state.settlements.map(() => []);
  for (const r of state.roads) if (!isCut(state, r)) { links[r.a].push(r.b); links[r.b].push(r.a); }
  const seen = new Set([heart.id]), todo = [heart.id];
  const visit = (id) => { if (!seen.has(id)) { seen.add(id); todo.push(id); } };
  while (todo.length) {
    for (const n of links[todo.pop()]) {
      const holy = state.settlements[n].holy;
      if (holy === cult.id) visit(n);
      else if (holy === null && cult.doctrine === 'weg') for (const m of links[n]) if (state.settlements[m].holy === cult.id) visit(m);
    }
  }
  return [...seen].sort((a, b) => a - b);
}

export function updateNet(state, cult) {
  const net = findNet(state, cult);
  for (const sid of net) {
    if (cult.net.includes(sid)) continue;
    const s = state.settlements[sid];
    state.fx.push({ type: 'netlink', cid: cult.id, sid, x: s.x, y: s.y });
  }
  const lost = cult.net.filter((sid) => !net.includes(sid) && state.settlements[sid].holy === cult.id).length;
  if (lost && cult.isPlayer) logMsg(state, lost === 1 ? 'Ein geweihter Ort hat die Verbindung zum Pilgernetz verloren.' : `${lost} geweihte Orte haben die Verbindung zum Pilgernetz verloren.`, 'bad');
  cult.net = net;
  cult.stats.maxNet = Math.max(cult.stats.maxNet, net.length);
}

export const inNet = (cult, sid) => cult.net.includes(sid);

// Straßen, auf denen gerade Pilger dieses Kults unterwegs sind (für die Darstellung)
export function netRoads(state, cid) {
  const c = state.cults[cid];
  return state.roads.filter((r) => !isCut(state, r) && inNet(c, r.a) && inNet(c, r.b));
}

export function tickNetwork(state, dt) {
  for (const s of state.settlements) tickHoly(state, s, dt);
  for (const c of state.cults) {
    if (!c.alive) continue;
    if (!c.isPlayer) aiHeart(state, c);
    updateNet(state, c);
  }
}
