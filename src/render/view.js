// Lesebrille der Grafik: übersetzt den Spielzustand (Vertrag: PLAN.md Abschnitt 4) in das,
// was gezeichnet wird. Fehlt ein Feld, gibt es einen stillen Ersatzwert; nichts hier ändert den Zustand.
import * as core from '../core/clock.js';
import { dayState, lightAt } from './light.js';

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

// ---------- Zeit ----------
// Die Uhr der Spiellogik bestimmt, wann Nacht ist. useClock(null) schaltet auf die einfache Uhr nach state.time zurück.
let clock = core;
export const useClock = (c) => { clock = c; };

export const eclipseOn = (state) => (state.eclipse || 0) > state.time;
export const longNight = (state) => state.cults.some((c) => c.alive && c.rise && c.rise.act === 2);

// { phase 0..1, night 0..1, dusk 0..1, disc 0..1 = Finsternis oder lange Nacht, long }
export function skyOf(state) {
  const own = clock && state.phase !== undefined, d = own ? lightAt(clock.dayPhase(state)) : dayState(state.time), long = longNight(state), dark = eclipseOn(state) || long;
  const night = own ? clamp01(clock.nightness(state)) : dark ? 1 : d.night;
  return { phase: d.phase, night, dusk: d.dusk * (1 - night), disc: dark ? 1 : 0, long };
}
export const nightnessOf = (state) => skyOf(state).night;

// ---------- Zoomstufen (STYLE.md 12) ----------
export const levelOf = (zoom) => (zoom < 0.45 ? 'weit' : zoom < 1.15 ? 'mittel' : 'nah');

// ---------- Orte ----------
export const holyOf = (s) => s.holy ?? null;                       // Kultnummer oder null
export const isHoly = (s, cid) => s.holy !== undefined && s.holy !== null && s.holy === cid;
export const veilOf = (state, s) => (s.veil && s.veil.until > state.time ? s.veil.cid : null);
export const hasVeil = (state, s) => veilOf(state, s) !== null;
export const isLit = (state, s) => (s.lit || 0) > state.time;
export const isFeast = (state, s) => (s.feast || 0) > state.time;
export const isRiot = (state, s) => (s.riot || 0) > state.time;
export const hasBounty = (state, s) => (s.bounty || 0) > state.time;
export function heartOf(state, cult) { const h = cult.heart; return h === undefined || h === null || !state.settlements[h] ? null : h; }
export const heartCults = (state, sid) => state.cults.filter((c) => c.alive && c.heart === sid);

// Anteile als ganze Stanzfelder: [[cid | null, felder], …], größter Kult zuerst, Ungebundene zuletzt.
// Jeder Kult ab 2 % behält mindestens ein Feld; die Summe ist immer n.
export function shareSlots(s, n) {
  const pop = Math.max(1, s.pop), list = [];
  for (const k in s.f) if (s.f[k] / pop >= 0.02) list.push([+k, s.f[k] / pop]);
  if (!list.length) return [];
  list.sort((a, b) => b[1] - a[1]);
  const out = list.map(([c, f]) => [c, Math.max(1, Math.round(f * n))]);
  let used = out.reduce((a, b) => a + b[1], 0);
  while (used > n) { const big = out.reduce((a, b) => (b[1] > a[1] ? b : a)); big[1]--; used--; }
  if (used < n) out.push([null, n - used]);
  return out;
}

// ---------- Wege und Pilgernetz ----------
export const roadsOf = (state) => (Array.isArray(state.roads) && state.roads.length ? state.roads : null);
// Dauerhafte Straßen: ohne die Abkürzungen des Scherenkinds, die marvels.js selbst zeichnet
export const fixedRoads = (state) => roadsOf(state)?.filter((r) => !r.cutout) ?? null;
export const roadCut = (state, r) => (r?.cut || 0) > state.time;
export const HEAL = 90;  // so lange bleibt der Flicken auf einem geheilten Weg sichtbar
export const roadHealed = (state, r) => !!r?.cut && r.cut <= state.time && state.time - r.cut < HEAL;

// Straßen des Netzes eines Kults, zum Herzort gerichtet: [{ id, flip }]; flip = die Strecke läuft von b nach a.
// Rechnet nur neu, wenn sich Netz, Herzort oder Schnitte ändern.
const nets = new WeakMap();
export function netRoads(state, cult) {
  const roads = roadsOf(state), heart = heartOf(state, cult), net = cult.net;
  if (!cult.alive || !roads || heart === null || !Array.isArray(net) || net.length < 2) return [];
  let cuts = 7; for (const r of roads) if (r.cut > state.time) cuts = (cuts * 31 + r.id + 1) | 0;
  const sig = `${heart}|${net.join()}|${cuts}|${cult.doctrine || ''}`, hit = nets.get(cult);
  if (hit && hit.sig === sig) return hit.list;
  const inside = new Set(net), seen = new Set([heart]), queue = [heart], list = [], links = new Map();
  const link = (a, b, id, flip) => { if (!links.has(a)) links.set(a, []); links.get(a).push({ to: b, id, flip }); };
  for (const r of roads) if (!roadCut(state, r)) { link(r.a, r.b, r.id, true); link(r.b, r.a, r.id, false); }
  while (queue.length) {
    const u = queue.shift();
    for (const e of links.get(u) || []) {
      if (seen.has(e.to)) continue;
      if (inside.has(e.to)) { seen.add(e.to); queue.push(e.to); list.push({ id: e.id, flip: e.flip }); continue; }
      // Lehre des Weges: das Netz springt über einen ungeweihten Ort
      if (cult.doctrine === 'weg') for (const q of links.get(e.to) || []) if (inside.has(q.to) && !seen.has(q.to)) { seen.add(q.to); queue.push(q.to); if (!list.some((o) => o.id === e.id)) list.push({ id: e.id, flip: e.flip }); list.push({ id: q.id, flip: q.flip }); }
    }
  }
  nets.set(cult, { sig, list });
  return list;
}

// ---------- Erhebung und Spuren ----------
export function risesOf(state) {
  const out = [];
  for (const cult of state.cults) {
    if (!cult.alive || !cult.rise) continue;
    const b = state.buildings.find((o) => o.id === cult.rise.bid) || state.buildings.find((o) => o.type === 'thron' && o.cid === cult.id);
    const at = b || state.kraftorte?.[0] || cult.leader;
    out.push({ cult, p: Math.max(0, Math.min(100, cult.rise.p || 0)), act: cult.rise.act || 0, x: at.x, y: at.y });
  }
  return out;
}
export const scarsOf = (state) => (Array.isArray(state.scars) ? state.scars : null);

// Ort eines Effekts; die Logik darf x/y weglassen und nur Ort, Bauwerk, Straße oder Kult nennen
export function placeOf(state, e) {
  if (e.x !== undefined && e.y !== undefined) return e;
  const s = e.sid !== undefined && e.sid !== null ? state.settlements[e.sid] : null;
  if (s) return s;
  const b = e.bid !== undefined ? state.buildings.find((o) => o.id === e.bid) : null;
  if (b) return b;
  const r = e.rid !== undefined ? roadsOf(state)?.find((o) => o.id === e.rid) : null;
  if (r) return { x: (r.ax + 2 * r.cx + r.bx) / 4, y: (r.ay + 2 * r.cy + r.by) / 4 };
  const c = e.cid !== undefined && e.cid !== null ? state.cults[e.cid] : null;
  return c ? c.leader : null;
}
