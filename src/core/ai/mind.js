// Gemeinsames Handwerkszeug der KI: Überblick, Absichten, Angriffsregeln, Ankündigungen.
//
// Gedächtnis eines KI-Kults ist cult.ai (reines JSON, liegt im Spielstand):
//   think, pactOffer, intent, grudge, betray, riseRest          (auch von anderen Modulen benutzt)
//   camp { sid, until }       bleibt eine Weile bei einem Ort
//   wish, nope {type: time}   worauf gespart wird, was gerade keinen Platz findet
//   plot { id, x, y, sid, cid, at }   angekündigter Angriff mit einem Wunder
//   disturb, disturbRest, hunt, lastChallenge, sendAt, warnAt
import { AI, BUILD, LEADER, RISE } from '../config.js';
import { DIFFICULTY } from '../data/personalities.js';
import { dist, logMsg } from '../state.js';
import { commandMove } from '../actions.js';
import { hasPact } from '../diplomacy.js';
import { mult, knowsNumbers } from '../doctrine.js';
import { isShy } from '../info.js';
import { riseClaim, throneOf } from '../rise.js';

export const intend = (c, kind, more = {}) => { if (c.ai) c.ai.intent = { kind, ...more }; };

// Vorliebe aus einer geordneten Liste: vorn 1,5, hinten 0,7, nicht genannt AI.unloved
export const like = (list, id) => { const i = list.indexOf(id); return i < 0 ? AI.unloved : 1.5 - (0.8 * i) / Math.max(1, list.length - 1); };

export const speedOf = (c) => LEADER.speed * mult(c, 'leaderSpeed');

export function goTo(state, c, p, near) {
  if (dist(c.leader, p) > near) commandMove(state, c.id, p.x, p.y);
  else c.leader.task = null;
}

// ---------- Wen darf man angreifen? ----------

// Hat es dieser KI-Kult gerade auf Kult cid abgesehen?
const HOSTILE = ['abwerben', 'stoeren', 'duell', 'angriff'];
export const targets = (c, cid) => !!c.ai && HOSTILE.includes(c.ai.intent?.kind) && c.ai.intent.cid === cid;

// Dich lässt die KI in den ersten Minuten in Ruhe, danach fallen nie alle zugleich über dich her.
function mayAttack(state, c, cid) {
  const o = state.cults[cid];
  if (cid === c.id || !o.alive || hasPact(state, c.id, cid) || isShy(state, cid)) return false;
  if (!o.isPlayer) return true;
  if (state.time < AI.grace && c.ai?.grudge !== cid) return false;
  if (targets(c, cid) || o.rise) return true;
  let n = 0;
  for (const k of state.cults) if (k.alive && k !== c && targets(k, cid)) n++;
  return n < DIFFICULTY[state.difficulty].gang;
}

// Drohung für dich sichtbar machen, ohne das Protokoll zu fluten
export function warnPlayer(state, c, text) {
  if (!c.ai || state.time < (c.ai.warnAt || 0)) return;
  if (state.cults.some((o) => o.ai && (o.ai.warnAt || 0) > state.time + AI.warnGap - AI.warnPause)) return;
  c.ai.warnAt = state.time + AI.warnGap;
  logMsg(state, text, 'warn');
}

// ---------- Überblick, einmal je Denkpause ----------

export function survey(state, c, mem = c.ai) {
  const own = state.settlements.filter((s) => (s.f[c.id] || 0) >= 3).sort((a, b) => b.f[c.id] - a.f[c.id]);
  // Stärkster Rivale, soweit man seine Zahlen kennt
  let top = null;
  for (const o of state.cults) {
    if (!o.alive || o === c || !knowsNumbers(state, c.id, o.id)) continue;
    if (!top || o.followers > top.followers) top = o;
  }
  const linked = new Set();
  for (const r of state.roads) {
    if (c.net.includes(r.a)) linked.add(r.b);
    if (c.net.includes(r.b)) linked.add(r.a);
  }
  const may = {};
  for (const o of state.cults) may[o.id] = mayAttack(state, c, o.id);
  const throne = throneOf(state, c.id);
  const claim = riseClaim(state, c.id);
  // Wie nah ist der Anspruch? Ab da wird für den Thron gespart (die KI erst kurz vor ihrer Mindestzeit).
  const early = c.ai && state.time < DIFFICULTY[state.difficulty].riseFrom * 0.9;
  const near = !early && c.tier === 2 && !throne && !c.rise && claim.items[1].have >= claim.items[1].need * AI.saveFrom && claim.items[2].have >= RISE.places - 1;
  // Fremde Erhebung, gegen die jetzt alles zählt: Dann wird Einfluss für den Zorn aufgehoben
  const siege = state.cults.find((o) => may[o.id] && o.rise?.act >= 1) || null;
  // Fehlt nur noch das Netz, zählen Nachbarorte doppelt
  const link = !claim.items[2].ok && claim.items[1].have > claim.items[1].need * 0.6 ? 2.2 : 1.4;
  return { mem, siege, link, own, places: own.filter((s) => s.f[c.id] >= 8).length, top, linked, may, throne, claim, saving: near };
}

// Was für den Thron zurückgelegt bleibt
export const keepOfferings = (V) => (V.saving ? BUILD.thron.cost : 0);
export const keepInfluence = (V) => (V.saving ? BUILD.thron.costInfluence : 0);

// Wie viele geweihte Orte verliert ein Netz, wenn dieser Ort oder diese Straße ausfällt?
export function netLoss(state, cult, { sid = null, rid = null }) {
  const net = cult.net;
  if (net.length < 2) return 0;
  if (sid === cult.heart) return net.length - 1;
  const seen = new Set([cult.heart]), todo = [cult.heart];
  while (todo.length) {
    const at = todo.pop();
    for (const r of state.roads) {
      if (r.id === rid || r.cut > state.time || (r.a !== at && r.b !== at)) continue;
      const n = r.a === at ? r.b : r.a;
      if (n === sid || seen.has(n) || !net.includes(n)) continue;
      seen.add(n); todo.push(n);
    }
  }
  return net.length - seen.size - (sid !== null && net.includes(sid) ? 1 : 0);
}
