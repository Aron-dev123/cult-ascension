// Menschen auf der Karte: Alltag in den Orten und die Wanderer dazwischen. Die Figuren selbst zeichnet figures.js.
// Reine Darstellung, nichts davon steht im Spielstand. Jeder Ort im Bild führt eine kleine Schar (Crowd):
//   Ground    begehbarer Grund: Häuser, Wasser, Bauwerke und Bäume sperren, Wege werden darum herum gesucht
//   Stellen   wo man etwas tun kann: haus, platz, frei, wiese, tor, feld, wasser und die Werkstücke des Orts
//   ALLTAG    je Epoche Abläufe aus Schritten [wohin, Haltung unterwegs, Haltung dort, Sekunden]; 'drin' = im Haus
//   ANLAESSE  was den Alltag unterbricht: Schreck, Predigt, Wunder, Anführer, Andacht, Gruß. Neue Anlässe nur dort eintragen.
//             Nachts schlafen die meisten oder sitzen ums Licht. Dazu Flucht vor Seuche und Aufstand, Tanz beim Fest und Streit an der Grenze zweier Kulte
//   Unterwegs Pilgerzüge auf den Straßen des Netzes (drawPilgrims) und die Wanderer des Spielstands (drawWanderer)
// Anhänger suchen Stellen im Sektor ihres Kults; zu Platz, Tor, Feld und Wasser gehen sie und kommen zurück.
import { hash2 } from '../core/rng.js';
import { unaffiliated } from '../core/state.js';
import { sectorAt } from './territory.js';
import { figureSprite, folkFrame, variantOf, workpiece, kiteSprite, ballSprite, speechSprite, raftSprite, STEPS, WORK_FRAMES } from './figures.js';
import * as villages from './villages.js';
import { land, listen } from './scenery.js';
import { FOOTPRINT } from './structures.js';
import { preachPlan } from '../core/actions.js';
import { LEADER, TOWN_RADIUS } from '../core/config.js';
import { isLit } from '../core/epochrules.js';
import { glow } from './light.js';
import { LIGHT, cultLight, rgba } from './palette.js';
import { HOLE_KIND, patternOf } from './patterns.js';
import { netRoads, isRiot, isFeast } from './view.js';

export const figure = (epoch, color, night) => figureSprite(epoch, 0, 'raise', 0, color, night, 5);
const MOST = 90;                                          // Menschen je Bild
const PACE = { walk: 12, carry: 10, haul: 10.5, push: 9, roll: 11, run: 27, flee: 30, bundle: 12, cart: 9, lamp: 13 };   // Einheiten je Sekunde
const STRIDE = { walk: 1.85, carry: 1.7, haul: 1.8, push: 1.8, roll: 1.85, run: 2.7, flee: 3, bundle: 1.85, cart: 1.8, lamp: 1.9 };   // Weg je Einzelbild: Füße rutschen nicht
// Bauwerke liegen im Standbild unter den Menschen: Wer dahinter stünde, stünde auf dem Dach. HOCH = Höhe der Silhouette bei Stufe 3,
// Türme sind über dem Sockel schmal. inside: wie tief ein Punkt in der Silhouette liegt (negativ = daneben)
const HOCH = { altar: 46, tempel: 53, statue: 73, herberge: 45, heilhaus: 41, warte: 79, speicher: 42, schule: 49 }, TURM = new Set(['statue', 'warte']);
function inside(b, x, y) {
  const f = FOOTPRINT[b.type] ?? 24, l = b.level ?? 0, k = 0.94 + l * 0.12, dy = y - b.y, up = b.type === 'thron' ? 62 : (HOCH[b.type] ?? 50) * (0.66 + l * 0.17);
  return Math.min((TURM.has(b.type) && dy < -f * 0.8 ? 19 : f * k + 3) - Math.abs(x - b.x), dy + up, f * 0.62 * k + 4 - dy);
}
// Wege, die über ein Bauwerk führen (Wanderer, Pilgerzüge): Dahinter ist man nicht zu sehen
const seenAt = (state, x, y) => state.buildings.reduce((a, b) => { const vorn = b.y + (FOOTPRINT[b.type] ?? 24) * 0.5; return y > vorn || Math.abs(x - b.x) > 62 ? a : Math.min(a, 1 - clamp01(Math.min(inside(b, x, y), vorn - y) / 6)); }, 1);
const planOf = (state, s) => (villages.settle ? villages.settle(state, s) : villages.layoutOf(s));   // settle liest zuvor die Lage am Weg und am Wasser
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v), dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// ---------- Alltag ----------
const PLAUSCH = ['stand', 'wave', 'stand', 'point', 'stand'];
// w = wie beliebt, max = höchstens so viele zugleich, los = Schritte
export const ALLTAG = {
  stamm: [
    { id: 'hacken', w: 3, max: 3, los: [['feld', 'walk', 'hoe', 10], ['haus', 'carry', 'drin', 2.4]] },
    { id: 'fischen', w: 4, max: 2, los: [['wasser', 'walk', 'fish', 16], ['haus', 'carry', 'drin', 2.4]] },
    { id: 'feuer', w: 4, max: 1, los: [['feuer', 'walk', 'stoke', 11]] },
    { id: 'holz', w: 3, max: 1, los: [['holz', 'walk', 'chop', 10], ['haus', 'carry', 'drin', 2]] },
    { id: 'trommel', w: 3, max: 1, los: [['trommel', 'walk', 'drum', 13]] },
    { id: 'wasser', w: 2, max: 2, los: [['haus', 'walk', 'drin', 1.4], ['platz', 'haul', 'stand', 2], ['haus', 'haul', 'drin', 2]] },
    { id: 'tragen', w: 2, max: 2, los: [['tor', 'walk', 'stand', 1.5], ['haus', 'carry', 'drin', 2.4]] },
    { id: 'plausch', w: 3, max: 4, los: [['platz', 'walk', PLAUSCH, 9]] },
    { id: 'rast', w: 1.5, max: 2, los: [['frei', 'walk', 'sit', 9]] },
  ],
  mittel: [
    { id: 'haemmern', w: 4, max: 1, los: [['amboss', 'walk', 'hammer', 11]] },
    { id: 'fegen', w: 3, max: 2, los: [['frei', 'walk', 'sweep', 9]] },
    { id: 'karre', w: 4, max: 1, los: [['haus', 'walk', 'drin', 1.6], ['tor', 'push', 'push', 2.5], ['haus', 'push', 'drin', 2]] },
    { id: 'korn', w: 4, max: 3, los: [['feld', 'walk', 'reap', 11], ['haus', 'carry', 'drin', 2.4]] },
    { id: 'korb', w: 3, max: 2, los: [['haus', 'walk', 'drin', 1.4], ['platz', 'carry', 'carry', 2.5], ['haus', 'carry', 'drin', 2]] },
    { id: 'brunnen', w: 2, max: 1, los: [['platz', 'walk', 'bow', 3], ['haus', 'haul', 'drin', 2]] },
    { id: 'fischen', w: 3, max: 2, los: [['wasser', 'walk', 'fish', 16], ['haus', 'walk', 'drin', 2]] },
    { id: 'holz', w: 2, max: 1, los: [['holz', 'walk', 'chop', 9]] },
    { id: 'fass', w: 2, max: 1, los: [['trommel', 'walk', 'drum', 11]] },
    { id: 'plausch', w: 2.5, max: 4, los: [['platz', 'walk', PLAUSCH, 9]] },
  ],
  neu: [
    { id: 'telefon', w: 4, max: 2, los: [['frei', 'walk', 'phone', 9]] },
    { id: 'koffer', w: 3.5, max: 2, los: [['haus', 'walk', 'drin', 1.6], ['tor', 'roll', 'stand', 0.4], ['haus', 'roll', 'drin', 2]] },
    { id: 'fegen', w: 3, max: 1, los: [['frei', 'walk', 'sweep', 9]] },
    { id: 'liefern', w: 4, max: 2, los: [['tor', 'walk', 'stand', 0.6], ['haus', 'carry', 'drin', 1.4]] },
    { id: 'sackkarre', w: 2.5, max: 1, los: [['haus', 'walk', 'drin', 1.6], ['tor', 'push', 'push', 1.6], ['haus', 'push', 'drin', 2]] },
    { id: 'werkzeug', w: 4, max: 1, los: [['haus', 'walk', 'drin', 1.4], ['kasten', 'haul', 'repair', 12], ['haus', 'haul', 'drin', 2]] },
    { id: 'werkbank', w: 2.5, max: 1, los: [['holz', 'walk', 'hammer', 9]] },
    { id: 'garten', w: 2, max: 2, los: [['feld', 'walk', 'hoe', 8]] },
    { id: 'eimertrommel', w: 2, max: 1, los: [['trommel', 'walk', 'drum', 12]] },
    { id: 'fischen', w: 2, max: 1, los: [['wasser', 'walk', 'fish', 16]] },
    { id: 'plausch', w: 2.5, max: 4, los: [['platz', 'walk', PLAUSCH, 8]] },
  ],
};
const HEIM = { id: 'heim', los: [['haus', 'walk', 'drin', 1]] };
// Bei Dürre wird nicht geerntet: Wasser schleppen, am Beet knien, um Regen bitten
for (const l of Object.values(ALLTAG)) l.push({ id: 'giessen', w: 4, max: 2, duerr: true, los: [['haus', 'walk', 'drin', 1.4], ['feld', 'haul', 'bow', 7], ['haus', 'haul', 'drin', 2]] }, { id: 'bitten', w: 3, max: 2, duerr: true, los: [['feld', 'walk', ['stand', 'raise', 'raise', 'stand', 'bow'], 9]] });
const WACH = new Set(['plausch', 'rast', 'brunnen', 'telefon', 'feuer', 'hocken']);   // was Wache auch nachts tun
export const SPIEL = [
  { id: 'drachen', w: 4, max: 1, los: [['wiese', 'run', 'kite', 20]] },
  { id: 'toben', w: 3, max: 9, los: [['frei', 'run', 'stand', 0.5], ['frei', 'run', 'wave', 0.9], ['frei', 'run', 'stand', 0.4], ['frei', 'run', 'raise', 1.2]] },
  { id: 'hocken', w: 0.8, max: 1, los: [['frei', 'run', 'sit', 5]] },
];
// Werkstücke, die fest im Ort stehen. dx, dy: wo der Mensch daneben steht
const PIECES = { stamm: ['feuer', 'trommel', 'holz'], mittel: ['amboss', 'trommel', 'holz'], neu: ['kasten', 'holz', 'trommel'] };
const BESIDE = { feuer: [12, 0.4], holz: [11.5, 0.6], amboss: [10.5, 0.4], kasten: [12.5, 1], trommel: [0, -1.8] };

// ---------- Anlässe: gehen dem Alltag vor, der erste passende gilt ----------
//   da(town, state, now) Angaben zum Anlass oder null; dreimal je Sekunde gefragt. town.merk ist das Gedächtnis des Orts
//   wer(p, o)            betrifft es diesen Menschen? p.cid = Kult oder null, p.kind = Kind
//   wohin(p, o, town)    Ziel in Ortskoordinaten { x, y } oder null (bleiben, wo man ist)
//   mit, tut(p, o, t)    Haltung unterwegs und am Ziel;  blick(p, o) = x-Wert, zu dem man schaut
//   eile                 Faktor auf das Tempo;  ab(p) = Verzögerung in Sekunden, damit nicht alle zugleich losgehen
//   tut bekommt als viertes den Ort (town.dt = Sekunden dieses Bilds): So kann ein Anlass seine Leute selbst bewegen
//   kurz                 nur innehalten: Weg und Arbeit gehen danach weiter; statt wohin zählt dann nur tut und blick
const local = (o, s) => ({ x: o.x - s.x, y: o.y - s.y }), alive = (c) => c.alive && c.leader.dead <= 0;
const once = (p, key, find) => { if (p.wegen !== key) { p.wegen = key; p.fest = find(); } return p.fest; };   // Ziel nur einmal je Ereignis bestimmen
// Wunder mithören: die letzten Treffer je Zeichenfläche, Zeit in Bildsekunden
const HARM = new Set(['zorn', 'wegbruch', 'zwietracht']), heard = new WeakMap();
function wonders(renderer) {
  let l = heard.get(renderer); if (l) return l; heard.set(renderer, (l = []));
  listen(renderer, (e) => { if (e.type !== 'power' || e.x === undefined) return; l.push({ id: e.id, x: e.x, y: e.y, cid: e.cid, r: e.radius ?? 120, at: renderer.t ?? 0, harm: HARM.has(e.id) }); if (l.length > 6) l.shift(); }); return l;
}
const hitNear = (town, now, harm, age) => wonders(town.renderer).findLast((e) => e.harm === harm && now - e.at < age && now >= e.at && dist(e, town.s) < town.ground.R + (harm ? 60 : e.r * 0.8)) ?? null;
// Halbkreis um einen Punkt, offen vom Ort weg: freie Plätze, vorderste Reihe zuerst
function halfRing(town, L, n) {
  const out = [], a0 = Math.atan2(-L.y, -L.x); for (let row = 0; row < 5 && out.length < n; row++) { const r = 43 + row * 11, m = Math.floor((2.7 * r) / 11.5); for (let k = 0; k <= m && out.length < n; k++) { const a = a0 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * (11.5 / r) + (row % 2 ? 5.7 / r : 0), q = { x: L.x + Math.cos(a) * r, y: L.y + 5 + Math.sin(a) * r * 0.92, row }; if (town.ground.stand(q.x, q.y) && out.every((o) => dist(o, q) > 9)) out.push(q); } } return out;
}
const SIDES = [0.05, 3.09, 0.5, 2.64, -0.42, 3.56];         // neben dem Anführer: nicht hinter seinem Schein, nicht auf seinem Namen
export const ANLAESSE = [
  // M3 Zorn, Wegbruch, Zwietracht: weg vom Einschlag, dann aus sicherer Entfernung hinzeigen
  {
    id: 'schreck', mit: 'flee', da(town, state, now) { const e = hitNear(town, now, true, 8); return e && { e, at: local(e, town.s) }; },
    wer: (p, o) => dist(p, o.at) < 95 || p.wegen === o.e,
    wohin: (p, o, town) => once(p, o.e, () => {
      const a0 = Math.atan2(p.y - o.at.y, p.x - o.at.x), l = 100 + hash2(p.seed, 2, 71) * 25; let best = null, far = dist(p, o.at) + 8;
      for (const u of [0, 0.4, -0.4, 0.8, -0.8, 1.3, -1.3, 1.9, -1.9]) for (const k of [1, 0.75]) { const q = { x: o.at.x + Math.cos(a0 + u) * l * k, y: o.at.y + Math.sin(a0 + u) * l * k }, d = dist(q, o.at) - Math.abs(u) * 14; if (d > far && town.ground.stand(q.x, q.y)) { far = d; best = q; } }
      return best;
    }),
    tut: (p, o, t) => ['point', 'stand', 'point', 'raise'][Math.floor(t * 0.7 + p.seed) & 3], blick: (p, o) => o.at.x, ab: (p) => hash2(p.seed, 4, 71) * 0.35,
  },
  // M7 Seuche und Aufstand: Die meisten rennen zum Tor hinaus und verschwinden auf der Straße. Nach einer Weile kommt der Nächste
  // aus einem Haus, damit die Flucht sichtbar bleibt. Beim Aufstand drängen sich Anhänger des betroffenen Kults auf dem Platz
  {
    id: 'flucht', mit: 'flee',
    da: (town, state) => (isRiot(state, town.s) ? { art: 'aufstand', cid: town.s.riotCid } : town.s.plague > 0 ? { art: 'seuche' } : null),
    wer(p, o) { const h = hash2(p.seed, 2, 81); return !p.gast && (o.art === 'seuche' ? h < 0.75 : true); },
    bleibt: (p, o) => o.art === 'aufstand' && !p.kind && hash2(p.seed, 3, 81) < (p.cid === o.cid ? 0.75 : 0.25),
    wohin(p, o, town) {
      if (this.bleibt(p, o)) return once(p, 'pulk' + o.art, () => { const g = town.ground, b = town.lay.places?.aufruhr ?? g.town, l = dist(b, g.town) || 1, c = { x: b.x + ((g.town.x - b.x) / l) * Math.min(l, 17), y: b.y + ((g.town.y - b.y) / l) * Math.min(l, 17) }; for (let k = 0; k < 24; k++) { const a = p.nr * 2.4 + k * 0.8, r = 4 + (p.nr % 4) * 5 + k * 0.9, q = { x: c.x + Math.cos(a) * r, y: c.y + 4 + Math.sin(a) * r * 0.7 }; if (g.stand(q.x, q.y, k < 12 ? 4 : 6)) return q; } return g.beside(c.x, c.y); });
      return once(p, 'tor' + p.turn, () => {
        const g = town.ground, tore = town.stations.filter((q) => q.art === 'tor').sort((a, b) => dist(a, p) - dist(b, p)), q = tore[Math.floor(hash2(p.seed, p.turn, 82) * Math.min(3, tore.length))]; if (!q) return null; const a = Math.atan2(q.y, q.x); let far = q;
        for (let r = Math.hypot(q.x, q.y); r < g.R + 54; r += 6) for (const u of [0, 0.12, -0.12]) { const c = { x: Math.cos(a + u) * r, y: Math.sin(a + u) * r }; if (g.open(c.x, c.y, 3)) far = c; } return far;
      });
    },
    tut(p, o, t, town) {
      if (this.bleibt(p, o)) return ['raise', 'scold', 'raise', 'throw'][Math.floor(t * 0.6 + p.seed) & 3];
      if (!p.fest || dist(p, p.fest) > 15) return 'stand'; p.fort ||= t; if (t > p.fort + 5 + hash2(p.seed, p.turn, 83) * 9 && !land.calm) town.indoors(p, t); return 'stand';
    },
    blick: (p, o) => (p.fort ? p.x * 2 : 0), ab: (p) => hash2(p.seed, 4, 81) ** 2 * 7,
  },
  // M2 Predigt: Halbkreis zum Ort hin. Wer kommt, steht einmal fest; wie viele, sagt die Wirkung aus der Logik
  {
    id: 'predigt', mit: 'walk', eile: 2.5,
    da(town, state, now) {
      const { s, merk } = town, c = state.cults.find((o) => alive(o) && o.leader.task?.kind === 'preach' && o.leader.task.sid === s.id && dist(o.leader, s) < LEADER.preachRange + 150); let m = merk.predigt;
      if (c) {
        // Noch unterwegs? Dann sammelt man sich schon dort, wo er stehen bleiben wird
        let L = local(c.leader, s); const d = Math.hypot(L.x, L.y) || 1, k = d > LEADER.preachRange ? (LEADER.preachRange * 0.55) / d : 1; L = { x: L.x * k, y: L.y * k };
        if (!m || m.cid !== c.id || dist(m.L, L) > 14) {
          const q = Math.min(1, preachPlan(state, c.id, s).total / (Math.max(20, s.pop) * 0.03)), rows = halfRing(town, L, 3 + Math.round(q * 14)), can = town.folk.filter((p) => !p.weg && !p.gast);
          can.sort((a, b) => hash2(a.seed, 6, 72) + (a.cid !== null && a.cid !== c.id ? 0.6 : 0) - hash2(b.seed, 6, 72) - (b.cid !== null && b.cid !== c.id ? 0.6 : 0)); can.length = Math.min(can.length, rows.length, Math.max(2, Math.round(can.length * (0.3 + q * 0.6))));
          // Zieht die Predigt mehr Leute an, als gerade draußen sind, kommen Zuhörer aus den Häusern dazu
          const inn = Math.max(1, s.pop - (s.f[c.id] ?? 0)) / Math.max(1, s.pop); for (let k = 0; can.length < rows.length && k < 9; k++) { const p = town.guest(L, hash2(s.id * 31 + k, Math.floor(now), 77) < inn && preachPlan(state, c.id, s).free > 0 ? null : c.id, now, k); if (!p) break; can.push(p); }
          const seat = new Map(); for (const q of rows) { let i = 0; for (let k = 1; k < can.length; k++) if (dist(can[k], q) < dist(can[i], q)) i = k; if (can.length) seat.set(can.splice(i, 1)[0], q); }
          m = merk.predigt = { cid: c.id, L, seat, n: seat.size, rows };
        }
        m.until = now + 4.5; m.redet = c.leader.channel > 0; m.jubel = false;
      } else if (m) { m.jubel ||= m.redet; if (!m.jubel || now > m.until) m = merk.predigt = null; }
      return m;
    },
    wer: (p, o) => o.seat.has(p), wohin: (p, o) => o.seat.get(p), blick: (p, o) => o.L.x, ab: (p) => hash2(p.seed, 7, 72) * 0.5,
    tut(p, o, t) { const q = o.seat.get(p); if (o.jubel) return p.cid === null || p.cid === o.cid ? 'raise' : 'stand'; if (q.y > o.L.y + 12) return 'back'; if (q.row === 0 && (p.kind || hash2(p.seed, 8, 72) < 0.3)) return 'sit'; return p.cid === o.cid && Math.floor(t * 0.6 + p.seed) % 4 === 0 ? 'raise' : 'stand'; },
  },
  // M3 übrige Wunder: ein Teil läuft herbei, alle heben die Arme; Rivalenanhänger zeigen nur hin
  {
    id: 'wunder', mit: 'run', da(town, state, now) { const e = hitNear(town, now, false, 7); return e && { e, at: local(e, town.s) }; }, wer: () => true,
    wohin: (p, o, town) => once(p, o.e, () => { if (hash2(p.seed, 2, 73) > 0.6 && dist(p, o.at) > 34) return null; for (let k = 0; k < 9; k++) { const a = p.nr * 2.4 + k * 0.7, r = 40 + (p.nr % 3) * 9 + k * 2, q = { x: o.at.x + Math.cos(a) * r, y: o.at.y + 4 + Math.sin(a) * r * 0.85 }; if (town.ground.stand(q.x, q.y)) return q; } return null; }),
    tut: (p, o, t) => (p.cid === null || p.cid === o.e.cid ? (Math.floor(t * 0.8 + p.seed) % 5 ? 'raise' : 'wave') : Math.floor(t * 0.5 + p.seed) & 1 ? 'point' : 'stand'), blick: (p, o) => o.at.x, ab: (p) => 0.15 + hash2(p.seed, 4, 73) * 0.7,
  },
  // M7 Fest: Tanzkreis auf dem Platz, ringsum wird geklatscht; ein Viertel geht weiter seiner Arbeit nach
  {
    id: 'fest', mit: 'walk', eile: 2.1,
    da(town, state, now) {
      if (!isFeast(state, town.s)) { town.merk.tanz = null; return null; } let m = town.merk.tanz;
      if (!m || m.lay !== town.lay) {
        const g = town.ground, best = town.lay.places?.tanz ?? { ...g.town, r: 13 };
        const can = town.folk.filter((p) => !p.weg && !p.gast).sort((a, b) => dist(a, best) + hash2(a.seed, 5, 84) * 25 - dist(b, best) - hash2(b.seed, 5, 84) * 25), n = Math.min(9, Math.floor((best.r * 5.6) / 9), Math.ceil(can.length * 0.6)), seat = new Map(can.slice(0, n).map((p, k) => [p, k]));
        const rest = can.slice(n, n + Math.ceil(can.length * 0.25)), rim = new Map(); rest.forEach((p, k) => { for (let i = 0; i < 9; i++) { const a = k * 2.2 + i * 0.7, q = { x: best.x + Math.cos(a) * (best.r + 12 + i), y: best.y + Math.sin(a) * (best.r + 11 + i) * 0.85 }; if (g.stand(q.x, q.y)) { rim.set(p, q); break; } } });
        m = town.merk.tanz = { ...best, n, seat, rim, lay: town.lay };
      }
      return m;
    },
    platz(p, o, t) { const turn = land.calm ? 0 : Math.sin(t * 0.21) * 4, a = (o.seat.get(p) / o.n) * 6.283 + turn; return { x: o.x + Math.cos(a) * o.r, y: o.y + Math.sin(a) * o.r * 0.8 }; },
    wer: (p, o) => o.seat.has(p) || o.rim.has(p),
    wohin(p, o, town) { if (o.rim.has(p)) return o.rim.get(p); if (p.tanzt === o) return null; const q = this.platz(p, o, town.last); if (dist(p, q) < 18) { p.tanzt = o; p.path = null; if (p.st === 'geht') p.st = 'tut'; return null; } return q; },
    tut(p, o, t, town) { if (o.rim.has(p)) return Math.floor(t * 0.7 + p.seed) % 3 ? 'raise' : 'wave'; if (p.tanzt !== o) return 'stand'; const q = this.platz(p, o, t), d = dist(p, q), k = d ? Math.min(1, (26 * town.dt) / d) : 0; p.x += (q.x - p.x) * k; p.y += (q.y - p.y) * k; return 'dance'; },
    blick: (p, o) => o.x, ab: (p) => hash2(p.seed, 6, 84),
  },
  // M12 Nacht: Am Abend geht einer nach dem anderen heim, im selben Takt, in dem villages.js die Fenster schaltet. In hellen Orten
  // (Nachtfeuer, eigene Feuerstelle) sitzen die meisten ums Licht. Ein paar bleiben wach und tragen Laternen
  {
    id: 'nacht', mit: 'walk', genau: 3,
    da(town, state, now) {
      const { s, merk, ground: g } = town, ph = (state.phase ?? 0.25) + hash2(s.id, 6, 82) * 0.035; if (ph < 0.51 || ph > 0.975) { merk.nacht = null; return null; }
      let top = null; for (const c in s.f) if (s.f[c] >= 1 && state.cults[c] && (top === null || s.f[c] > s.f[top])) top = c; const hell = isLit(state, s, top === null ? -1 : +top), lvl = villages.lifeOf?.(state, s).fenster ?? 4;
      let m = merk.nacht; const key = `${hell}|${s.lit > state.time}|${town.sig}`; if (!m || m.key !== key || m.lay !== town.lay) m = merk.nacht = { key, lay: town.lay, hell, seat: new Map(), slots: hell ? this.slots(town, state) : [] };
      m.lvl = lvl; m.share = (hell ? (ph < 0.585 ? 0 : 0.2) : [0, 0.25, 0.5, 0.75, 0.9][lvl]) * clamp01((0.975 - ph) / 0.05);
      for (const [p] of m.seat) if (p.weg || this.schlaeft(p, m)) m.seat.delete(p);
      if (hell && ph > 0.55) for (const p of town.folk) if (!p.weg && !p.gast && !m.seat.has(p) && !this.schlaeft(p, m) && hash2(p.seed, 3, 96) < 0.88) { const used = new Set(m.seat.values()), q = m.slots.find((o) => !used.has(o)); if (q) m.seat.set(p, q); }
      for (const p of town.folk) if (p.st === 'drin' && p.until === Infinity && !this.schlaeft(p, m)) p.until = now + hash2(p.seed, 4, 96) * 4;
      return m;
    },
    schlaeft: (p, o) => !p.gast && hash2(p.seed, 2, 96) * (p.kind ? 0.7 : 1) < o.share,
    // Sitzplätze, eine Runde nach der anderen: erst um das Licht auf dem Platz, dann an Feuerstellen, zuletzt an den Nachtfeuern am Rand
    slots(town, state) {
      const { s, ground: g, lay } = town, R = g.R, light = []; if (s.lit > state.time) for (let k = 0, rim = lay.rim ?? [], n = rim.length > 1 ? Math.min(4, rim.length) : 4; k < n; k++) { const a = rim.length > 1 ? rim[k] : -0.42 + (k / 3) * (Math.PI + 0.84); light.push({ x: Math.cos(a) * (R + 27), y: Math.sin(a) * (R + 27) + 5, r: 22 }); }
      for (const b of state.buildings) if (b.type === 'altar' && !(b.done > state.time) && dist(b, s) < R + 75) light.push({ ...local(b, s), r: (FOOTPRINT.altar ?? 22) + 7 }); for (const q of town.pieces) if (q.stueck === 'feuer') light.push({ x: q.x, y: q.y - 1, r: 13 }); light.push({ x: g.town.x, y: g.town.y - 9, r: 15 });
      const out = []; for (const [i, L] of light.reverse().entries()) for (let k = 0; k < 6; k++) { const a = 1.57 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.86, q = { x: L.x + Math.cos(a) * L.r * 1.1, y: L.y + Math.sin(a) * L.r * 0.85, L, k, i }; if (g.stand(q.x, q.y, 6) && out.every((o) => dist(o, q) > 9)) out.push(q); } return out;
    },
    wer(p, o) { return this.schlaeft(p, o) || o.seat.has(p); },
    bett: (p, town) => once(p, 'bett', () => { const l = town.stations.filter((q) => q.art === 'haus').sort((a, b) => dist(a, p) + (town.mine(p, a) ? 0 : 60) - dist(b, p) - (town.mine(p, b) ? 0 : 60)); return l[Math.floor(hash2(p.seed, 5, 96) * Math.min(3, l.length))] ?? null; }),
    wohin(p, o, town) { return this.schlaeft(p, o) ? this.bett(p, town) : o.seat.get(p) ?? null; },
    blick: (p, o) => o.seat.get(p)?.L.x, ab: (p) => hash2(p.seed, 6, 96) * 6,
    tut(p, o, t, town) {
      if (this.schlaeft(p, o)) { const q = this.bett(p, town); if (q && dist(p, q) < 6) this.hinein(p, q); return 'stand'; } const q = o.seat.get(p); if (!q || dist(p, q) > 8) return 'stand';
      return q.k === 2 ? ['stand', 'point', 'stand', 'raise', 'wave'][Math.floor(t * 0.4 + p.seed) % 5] : hash2(p.seed, 7, 96) < 0.2 && q.k > 2 ? 'sleep' : 'sit';
    },
    hinein(p, q, ganz) { p.tuer = q.door; p.until = Infinity; p.path = null; if (ganz || land.calm) { p.x = q.x; p.y = q.y; p.zu = 1; p.st = 'drin'; } else p.st = 'rein'; },
    // Kommt der Ort erst nachts ins Bild, liegen und sitzen alle schon
    sofort(p, o, town) { p.ab = 0; const q = this.wohin(p, o, town); if (!q) return; if (this.schlaeft(p, o)) this.hinein(p, q, true); else { p.x = q.x; p.y = q.y; p.path = null; p.zu = 0; p.st = 'tut'; } },
  },
  {
    id: 'anfuehrer', mit: 'run', eile: 1.25,
    da(town, state) { const { s, ground } = town, list = state.cults.filter((c) => alive(c) && dist(c.leader, s) < ground.R + 78); return list.length ? { list, s } : null; },
    leader: (p, o) => (p.cid === null ? o.list[0] : o.list.find((c) => c.id === p.cid)),
    wer(p, o) { return p.kind && !!this.leader(p, o); },
    wohin(p, o, town) { const L = this.leader(p, o).leader, lx = L.x - o.s.x, ly = L.y - o.s.y; for (let k = 0; k < 6; k++) { const a = SIDES[(p.nr + k) % 6], r = 43 + (p.nr % 3) * 6, q = { x: lx + Math.cos(a) * r, y: ly + 4 + Math.sin(a) * r }; if (town.ground.stand(q.x, q.y)) return q; } const g = town.ground, k = g.nearest(lx, ly, (i) => { if (g.reach[i] !== 1 || g.cost[i] > 2) return false; const q = g.at(i); return Math.hypot(q.x - lx, q.y - ly) > 40 + (p.nr % 3) * 6 && !g.ring(q.x, q.y); }); return k < 0 ? null : g.at(k); },
    tut: (p, o, t) => ['wave', 'raise', 'wave', 'stand'][Math.floor(t * 0.5 + p.seed) & 3],
    blick(p, o) { return this.leader(p, o).leader.x - o.s.x; },
    ab: (p) => 0.2 + hash2(p.seed, 3, 41) * 0.7,
  },
  // M6 Streit: In umkämpften Orten treffen sich zwei bis vier Leute an der Fuge zwischen zwei Sektoren, schimpfen und werfen Papier
  {
    id: 'streit', mit: 'walk', eile: 1.3, genau: 3,
    da(town, state, now) {
      const { merk } = town, { parts } = town.info; let m = merk.streit; if (m && (now > m.bis || [...m.wer.keys()].some((p) => p.weg || p.ruf?.def.id !== 'streit' && now > m.seit + 1))) m = merk.streit = null;
      if (m) { if (!m.los && [...m.wer].every(([p, q]) => dist(p, q) < 5 && p.st === 'tut')) { m.los = now; m.bis = now + 7 + hash2(town.s.id, Math.floor(now), 91) * 4; } return m; }
      if (land.calm || parts.length < 2 || now < (merk.ruhe ?? 0)) return null; const k = Math.floor(now * 3), i = Math.floor(hash2(town.s.id, k, 92) * parts.length), a = parts[i], b = parts[(i + parts.length - 1) % parts.length], even = Math.min(a.share, b.share) / Math.max(a.share, b.share);
      merk.ruhe = now + 1.5; if (even < 0.2 || hash2(town.s.id, k, 93) > 0.25 + even * 0.6) return null;
      // Stelle an der Fuge, an der zu beiden Seiten Platz ist; a.a0 ist der Winkel zwischen b (davor) und a (danach)
      const g = town.ground, c = Math.cos(a.a0), n = Math.sin(a.a0), side = -n || 1; let at = null, low = 1e9; for (let u = 0.3; u < 1.5; u += 0.12) for (const e of [0, 6, -6, 12, -12]) { const q = { x: c * g.R * u - n * e, y: n * g.R * u + c * e }, w = Math.abs(e) * 0.03 + Math.abs(u - 0.6); if (w < low && g.stand(q.x - 13, q.y) && g.stand(q.x + 13, q.y) && g.open(q.x, q.y, 6)) { low = w; at = q; } } if (!at) return null;
      const free = (cid) => town.folk.filter((p) => p.cid === cid && !p.weg && !p.gast && !p.kind && !p.ruf && !p.zu).sort((x, y) => dist(x, at) - dist(y, at)), A = free(a.cid), B = free(b.cid); if (!A.length || !B.length) return null;
      const s = side > 0 ? 1 : -1, two = Math.min(A.length, B.length) > 2 && even > 0.5 ? 2 : 1, wer = new Map(); for (let j = 0; j < two; j++) { wer.set(A[j], { x: at.x + s * (13 + j * 7), y: at.y + j * 7 - (two - 1) * 2 }); wer.set(B[j], { x: at.x - s * (13 + j * 7), y: at.y + j * 7 - (two - 1) * 2 }); }
      merk.ruhe = now + 14 + hash2(town.s.id, k, 94) * 10; return (merk.streit = { wer, at, los: 0, seit: now, bis: now + 14 });
    },
    wer: (p, o) => o.wer.has(p), wohin: (p, o) => o.wer.get(p), blick: (p, o) => o.at.x,
    // Wer gerade redet, wechselt; die anderen werfen oder stampfen
    tut(p, o, t) { if (!o.los) return 'stand'; const i = [...o.wer.keys()].indexOf(p), n = o.wer.size, u = Math.floor((t - o.los) / 1.5); return u % n === i ? 'scold' : (u + i) % 2 ? 'throw' : hash2(p.seed, u, 95) < 0.5 ? 'point' : 'stand'; },
  },
  // M4 Andacht: Gläubige gehen zu einem Heiligtum ihres Kults und verneigen sich davor; je fester der Glaube, desto öfter und mehr
  {
    id: 'andacht', mit: 'walk',
    da(town, state, now) {
      const { s, ground: g, merk } = town, on = (merk.andacht ??= new Map()); for (const [p, m] of on) if (p.weg || p.cid !== m.b.cid || now > m.from + 30 || (m.knie && now > m.knie + m.lang) || !state.buildings.includes(m.b)) on.delete(p);
      if (now < (merk.beten ?? 0) || land.calm) return on.size ? on : null; merk.beten = now + 1.6;
      for (const b of state.buildings) {
        const d = dist(b, s); if (b.done > state.time || d > g.R + 125) continue; const faith = s.faith[b.cid] ?? 0, own = town.folk.filter((p) => p.cid === b.cid && !p.weg), here = [...on.values()].filter((m) => m.b === b), most = Math.min(4, Math.ceil(own.length * (faith / 100) * 0.45));
        if (here.length >= most || hash2(b.id, Math.floor(now * 5), 74) > 0.1 + (faith / 100) * 0.7) continue;
        const p = own.filter((o) => !o.kind && !o.ruf && o.st === 'tut' && (!o.act || o.k === 0) && !on.has(o)).sort((x, y) => dist(x, local(b, s)) - dist(y, local(b, s)))[Math.floor(hash2(b.id, Math.floor(now), 75) * 3)]; if (!p) continue;
        // Platz vor dem Heiligtum auf der Seite des Orts; ist es zu weit draußen, vom Ortsrand aus
        const at = local(b, s), a0 = Math.atan2(-at.y, -at.x), f = (FOOTPRINT[b.type] ?? 26) + 8; let q = null;
        for (let k = 0; k < 24 && !q; k++) { const a = a0 + [0.45, -0.45, 0.95, -0.95][k % 4], r = f + Math.floor(k / 4) * 13, c = { x: at.x + Math.cos(a) * r, y: at.y + 6 + Math.sin(a) * r }; if (g.stand(c.x, c.y) && here.every((m) => dist(m.q, c) > 10)) q = c; }
        if (q) on.set(p, { b, q, x: at.x, from: now, knie: 0, lang: 5 + (faith / 100) * 4 });
      }
      return on.size ? on : null;
    },
    wer: (p, o) => o.has(p), wohin: (p, o) => o.get(p)?.q ?? null, blick: (p, o) => o.get(p)?.x,
    tut(p, o, t) { const m = o.get(p); if (m && !m.knie && dist(p, m.q) < 15) m.knie = t; return m?.knie ? 'bow' : 'stand'; },
  },
  // M13 Gruß: Wer den eigenen Anführer kommen sieht, winkt; Anhänger anderer Kulte kehren ihm den Rücken zu. Einmal je Begegnung
  {
    id: 'gruss', kurz: true,
    da(town, state, now) {
      const near = state.cults.filter((c) => alive(c) && dist(c.leader, town.s) < town.ground.R + 110), on = (town.merk.gruss ??= new Map());
      for (const p of town.folk) {
        const m = on.get(p), c = p.cid === null ? null : near.filter((o) => dist(local(o.leader, town.s), p) < (m?.cid === o.id ? 105 : 72)).sort((a, b) => dist(local(a.leader, town.s), p) - dist(local(b.leader, town.s), p))[0]; if (!c) { on.delete(p); continue; }
        if (m?.cid === c.id) { m.x = c.leader.x - town.s.x; if (c.id === p.cid && now > m.until + 16) m.until = now + 2.2; continue; } on.set(p, { cid: c.id, own: c.id === p.cid, x: c.leader.x - town.s.x, until: now + 2.6 + hash2(p.seed, 9, 76) * 1.8, now });
      }
      return { on, now };
    },
    wer: (p, o) => o.now < (o.on.get(p)?.until ?? 0), tut: (p, o) => (o.on.get(p)?.own ? 'wave' : 'back'), blick: (p, o) => o.on.get(p)?.x,
  },
];

// ---------- Begehbarer Grund ----------
const CELL = 7, WALL = 9;                                // Kosten je Feld: 1 frei, 2 abseits, 5 eng (Dachkante, Baum, fern jeder freien Stelle), 9 gesperrt
const G = new Float32Array(3600), FROM = new Int16Array(3600), DONE = new Uint8Array(3600);
class Ground {
  constructor(state, s, lay, T) {
    const R = this.R = TOWN_RADIUS[s.size], pl = lay.places ?? {}, far = [...(pl.felder ?? []), ...(pl.tore ?? []), pl.wasser].filter(Boolean);
    const H = this.H = Math.min(200, Math.max(R + 58, ...far.map((q) => Math.max(Math.abs(q.x), Math.abs(q.y)) + 26))), n = this.n = Math.ceil((2 * H) / CELL), cost = this.cost = new Uint8Array(n * n);
    this.T = T; this.s = s; this.lay = lay; this.town = pl.platz ?? { x: 0, y: 0 };
    const w = pl.wasser, l = w ? Math.hypot(w.x, w.y) : 0; this.bay = l && l < R + 10 ? { x: w.x / l, y: w.y / l, c: l + 3 } : null;   // Hafen: hinter der Uferstelle ist Wasser, auch auf dem Ortsbogen
    const dabei = (b) => Math.hypot(b.x - s.x, b.y - s.y) < H * 1.5, bauten = state.buildings.filter(dabei), kraft = state.kraftorte.filter(dabei);
    const acre = (pl.felder ?? []).filter((q) => q.w);
    const heap = isRiot(state, s) && lay.riot ? [...lay.riot.sperren.map((o) => ({ x: o.x, y: o.y, w: 13 * (o.k ?? 1) + 2 })), ...(lay.riot.karren ? [{ ...lay.riot.karren, w: 11 }] : [])] : [];   // Barrikaden und umgestürzte Karren
    const trees = this.trees(H), rs = T.roads.near(s.x - H, s.y - H, s.x + H, s.y + H), spots = lay.spots, N = n + 1, wet = new Uint8Array(N * N), near = R < 50 ? 85 : 110;
    const m = lay.mark, box = lay.town?.box, mark = m && box ? { x: m.x, y: m.y, w: box.w - 1, up: box.up, dn: box.dn } : null; this.mark = mark;   // Wahrzeichen sperrt, falls der Grundriss es verrät
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = i * CELL - H, y = j * CELL - H; wet[j * N + i] = this.wet(x, y) ? 1 : 0; }   // Ecken: Ufer wird nirgends angeschnitten
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * CELL - H, y = (j + 0.5) * CELL - H, d = Math.hypot(x, y); let c = 1;
      if (wet[j * N + i] || wet[j * N + i + 1] || wet[j * N + N + i] || wet[j * N + N + i + 1]) c = WALL;
      else if (d > R + 6) {
        if (bauten.some((b) => inside(b, s.x + x, s.y + y) > 0) || kraft.some((k) => (k.x - s.x - x) ** 2 + (k.y - s.y - y) ** 2 < 1936)) c = WALL;
        else if (d > R + 24) { c = T.roads.dist(s.x + x, s.y + y, rs) < 12 ? 1 : 2; if (trees.some((q) => Math.abs(q.x - x) < q.r + 3 && y - q.y > -q.r * 2.2 && y < q.y + 3)) c = 5; }
      } else if (!spots.some((q) => (q.x - x) ** 2 + (q.y - y) ** 2 < near)) c = 5;
      if (mark && Math.abs(x - mark.x) < mark.w && y > mark.y - mark.up - 1 && y < mark.y + mark.dn) c = WALL;
      if (acre.some((o) => Math.abs(x - o.x) < o.w && Math.abs(y - o.y) < o.h + 1)) c = Math.max(c, 5);
      if (heap.some((o) => Math.abs(x - o.x) < o.w && y > o.y - 11 && y < o.y + 4)) c = WALL;
      for (const h of lay.houses) { const dx = Math.abs(x - h.x), dy = y - h.y; if (dx < h.r * 0.82 + 1.5 && dy > -h.r * 1.15 && dy < h.r * 0.4 + 2) { c = WALL; break; } if (dx < h.r * 1.08 + 3 && dy > -h.r * 1.8 && dy < h.r * 0.62 + 4) c = Math.max(c, 5); }
      cost[j * n + i] = c;
    }
    // Nur was vom Platz aus zu Fuß erreichbar ist, zählt
    const reach = this.reach = new Uint8Array(n * n), first = this.nearest(this.town.x, this.town.y, (k) => cost[k] < 4), list = first < 0 ? [] : [first]; if (first >= 0) reach[first] = 1;
    while (list.length) { const k = list.pop(), i = k % n; for (const [d, ok] of [[-1, i > 0], [1, i < n - 1], [-n, k >= n], [n, k < n * n - n]]) if (ok && !reach[k + d] && cost[k + d] < WALL) { reach[k + d] = 1; list.push(k + d); } }
  }
  wet(x, y) { const d = Math.hypot(x, y), b = this.bay; return b && d < this.R + 1 ? x * b.x + y * b.y > b.c : d > this.R + 3 && this.T.sheetAt(this.s.x + x, this.s.y + y) < 2; }
  trees(H) { const { T, s } = this, out = []; for (let bj = Math.floor((s.y - H) / 300); bj <= Math.floor((s.y + H) / 300); bj++) for (let bi = Math.floor((s.x - H) / 300); bi <= Math.floor((s.x + H) / 300); bi++) if (bi >= 0 && bj >= 0) for (const [x, y, size, set] of T.block(bi, bj)) if ((set === 'tree' || set === 'rock') && Math.abs(x - s.x) < H && Math.abs(y - s.y) < H) out.push({ x: x - s.x, y: y - s.y, r: (set === 'tree' ? 9 : 6) * size }); return out; }
  cell(x, y) { const i = Math.floor((x + this.H) / CELL), j = Math.floor((y + this.H) / CELL); return i < 0 || j < 0 || i >= this.n || j >= this.n ? -1 : j * this.n + i; }
  open(x, y, most = 4) { const k = this.cell(x, y); return k >= 0 && this.reach[k] === 1 && this.cost[k] < most; }
  // Zählring um den Ortsplatz (territory.js): Wer hier stehen bliebe, verdeckte mit Füßen oder Leib den Stand. Darüber gehen darf man
  ring(x, y) { const on = (d) => d > this.R + 5 && d < this.R + 21; return on(Math.hypot(x, y)) || on(Math.hypot(x, y - 9)); }
  stand(x, y, most) { return this.open(x, y, most) && !this.ring(x, y); }
  beside(x, y) { const k = this.nearest(x, y, (i) => { if (this.reach[i] !== 1) return false; const q = this.at(i); return !this.ring(q.x, q.y); }); return k < 0 ? null : this.at(k); }
  at(k) { return { x: ((k % this.n) + 0.5) * CELL - this.H, y: (Math.floor(k / this.n) + 0.5) * CELL - this.H }; }
  nearest(x, y, ok) { let best = -1, d0 = 1e9; for (let k = 0; k < this.cost.length; k++) { if (!ok(k)) continue; const q = this.at(k), d = (q.x - x) ** 2 + (q.y - y) ** 2; if (d < d0) { d0 = d; best = k; } } return best; }
  clear(a, b) { const l = dist(a, b), n = Math.ceil(l / 3); for (let k = 1; k < n; k++) { const c = this.cell(a.x + ((b.x - a.x) * k) / n, a.y + ((b.y - a.y) * k) / n); if (c < 0 || this.cost[c] > 2) return false; } return true; }
  // Wegpunkte von a nach b (ohne a): gerade, wenn frei, sonst um die Häuser herum
  route(a, b) {
    if (this.clear(a, b)) return [{ x: b.x, y: b.y }];
    const { n, cost, reach } = this, ok = (k) => reach[k] === 1, snap = (q) => { const k = this.cell(q.x, q.y); return k >= 0 && ok(k) ? k : this.nearest(q.x, q.y, ok); }, from = snap(a), to = snap(b), N = n * n; if (from < 0 || to < 0) return [{ x: b.x, y: b.y }];
    G.fill(1e9, 0, N); DONE.fill(0, 0, N); G[from] = 0; FROM[from] = -1; const heap = [from], tx = to % n, ty = Math.floor(to / n), est = (k) => Math.hypot((k % n) - tx, Math.floor(k / n) - ty);
    while (heap.length) {
      let m = 0, f0 = 1e9; for (let q = 0; q < heap.length; q++) { const f = G[heap[q]] + est(heap[q]); if (f < f0) { f0 = f; m = q; } }
      const k = heap[m]; heap[m] = heap[heap.length - 1]; heap.pop(); if (k === to) break; if (DONE[k]) continue; DONE[k] = 1;
      const i = k % n, j = Math.floor(k / n);
      for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { if (!(u || v) || i + u < 0 || j + v < 0 || i + u >= n || j + v >= n) continue; const e = k + v * n + u; if (DONE[e] || !reach[e] || (u && v && (cost[k + u] === WALL || cost[k + v * n] === WALL))) continue; const g = G[k] + (u && v ? 1.41 : 1) * cost[e]; if (g < G[e]) { G[e] = g; FROM[e] = k; heap.push(e); } }
    }
    const raw = []; for (let k = to; k >= 0 && k !== from; k = FROM[k]) raw.unshift(this.at(k)); raw.push({ x: b.x, y: b.y });
    // Überflüssige Knicke auslassen
    const out = []; let here = a; for (let i = 0; i < raw.length;) { let j = Math.min(raw.length - 1, i + 14); while (j > i && !this.clear(here, raw[j])) j--; here = raw[j]; out.push(here); i = j + 1; }
    return out;
  }
}

// ---------- Schar eines Orts ----------
export class Crowd {
  constructor(s) { this.s = s; this.folk = []; this.count = {}; this.drawn = []; this.next = 0; this.last = -9; this.calls = []; this.merk = {}; }
  // Grundriss oder Bauwerke haben sich geändert: Grund und Stellen neu bestimmen, wer unterwegs ist, sucht neu
  settle(state, T, lay) {
    const { s } = this, g = this.ground = new Ground(state, s, lay, T), R = g.R, pl = lay.places ?? {}, ep = state.epoch, list = this.stations = [];
    const add = (art, x, y, o) => { if (g.open(x, y, WALL) && (art === 'haus' || !g.ring(x, y))) list.push({ art, x, y, a: Math.atan2(y, x), by: null, dir: 0, ...o }); };
    for (const h of lay.houses) add('haus', h.x + h.r * 0.12, h.y + h.r * 0.62 + 5, { door: { x: h.x + h.r * 0.12, y: h.y + h.r * 0.45 } });
    const c = g.town, cr = pl.platz ? 13 : 18; for (let k = 0; k < 12; k++) { const a = (k / 12) * 6.283, x = c.x + Math.cos(a) * cr, y = c.y + Math.sin(a) * cr * 0.84; if (g.open(x, y)) add('platz', x, y, { dir: Math.cos(a) > 0 ? -1 : 1 }); }
    for (const q of lay.spots) { const d = Math.hypot(q.x, q.y); if (d < R + 1 && g.open(q.x, q.y, 3)) add('frei', q.x, q.y); }
    const tore = pl.tore?.length ? pl.tore : this.gates(state, R), felder = pl.felder?.length ? pl.felder : this.meadows(tore, R);
    // Wiese am Ortsrand, seitlich und oben: Dort stört ein Drachen weder Häuser noch Ortsschild
    for (let k = 0; k < 14; k++) { const a = Math.PI - 0.2 + (k / 13) * (Math.PI + 0.4), x = Math.cos(a) * (R + 30), y = Math.sin(a) * (R + 26); if (Math.abs(x) > 34 && g.open(x, y, 3) && !felder.some((q) => dist(q, { x, y }) < 21) && !lay.houses.some((h) => dist(h, { x, y }) < h.r + 13)) add('wiese', x, y); }
    // Am Tor steht man draußen vor dem Zählring; ist dort kein Platz, drinnen
    for (const q of tore) { const l = Math.hypot(q.x, q.y) || 1; for (const [dx, dy] of [[0, 0], [-8, 5], [9, 3]]) for (const r of [24, 28, 32, 37, 43, -4, -9]) { const x = (q.x / l) * (R + r) + dx, y = (q.y / l) * (R + r) + dy; if (g.stand(x, y)) { add('tor', x, y); break; } } }
    for (const q of felder) for (const [dx, dy] of [[-(q.w ?? 9) - 3, 1.5], [(q.w ?? 9) + 3, 2.5], [-4, (q.h ?? 3) + 5]]) if (g.open(q.x + dx, q.y + dy, WALL)) add('feld', q.x + dx, q.y + dy, { dir: dx > 0 ? -1 : 1 });
    if (pl.wasser !== null) this.shore(g, R, pl.wasser);
    this.pieces = this.furnish(ep, g, R, lay); if (!pl.felder?.length) this.beds = felder.map((q, k) => ({ stueck: 'beet', x: q.x, y: q.y, dir: k % 2 ? -1 : 1 })); else this.beds = []; for (const q of this.pieces) { const [dx, dy] = BESIDE[q.stueck]; add(q.stueck, q.x - dx * q.dir, q.y + dy, { dir: q.dir }); }
    for (const p of this.folk) { this.leave(p); if (p.zu <= 0) { if (!g.stand(p.x, p.y, WALL)) Object.assign(p, g.beside(p.x, p.y)); p.st = 'tut'; p.pose = 'stand'; p.until = this.last + hash2(p.seed, p.turn, 67) * 2; } else p.st = 'drin'; }
    this.lay = lay; this.sig = this.solid(state);
  }
  solid(state) { const { s } = this; let n = isRiot(state, s) ? 1 : 0; for (const b of state.buildings) if (Math.abs(b.x - s.x) < 170 && Math.abs(b.y - s.y) < 170) n = (n * 31 + b.id * 4 + (b.level ?? 0) + 1) | 0; return n; }
  // Wo Straßen den Ort verlassen
  gates(state, R) { const { s } = this, out = []; for (const r of state.roads ?? []) { if (r.a !== s.id && r.b !== s.id) continue; const dx = r.cx - s.x, dy = r.cy - s.y, l = Math.hypot(dx, dy) || 1; out.push({ x: (dx / l) * (R + 16), y: (dy / l) * (R + 16) }); } return out; }
  // Eigene Beete, solange der Grundriss keine Felder nennt; nicht unter dem Ortsschild
  meadows(tore, R) { const out = []; for (let k = 0; k < 9 && out.length < 2; k++) { const a = this.s.id * 1.7 + k * 2.1, q = { x: Math.cos(a) * (R + 32), y: Math.sin(a) * (R + 30) }; if (q.y > -R * 0.35 && this.ground.open(q.x, q.y, 3) && tore.every((o) => dist(o, q) > 26)) out.push(q); } return out; }
  // Ufer: Hier steht man trocken, und die Angel reicht nach links oder rechts ins Wasser
  shore(g, R, near) {
    const c = near ?? { x: 0, y: 0 }, found = [];
    for (let k = 0; k < g.cost.length; k++) { if (!g.reach[k] || g.cost[k] > 5) continue; const q = g.at(k); if (g.ring(q.x, q.y) || (!g.bay && Math.hypot(q.x, q.y) < R - 4)) continue; for (const d of [-1, 1]) { let x = q.x; for (let i = 0; i < 6 && !g.wet(x + d * 3, q.y); i++) x += d * 1.5; if (g.wet(x + d * 15, q.y) && g.wet(x + d * 18, q.y + 2) && Math.abs(x - q.x) < 8) found.push({ x, y: q.y, dir: d, l: dist(q, c) + Math.abs(q.y - c.y) * 0.3 }); } }
    // Hafen: Stellen entlang der Kaikante
    const b = g.bay; if (b) for (let t = -R; t <= R; t += 7) { const x = b.x * (b.c - 3.5) - b.y * t, y = b.y * (b.c - 3.5) + b.x * t; if (Math.hypot(x, y) > R - 5 || !g.stand(x, y, WALL)) continue; for (const d of [-1, 1]) if (g.wet(x + d * 15, y + 2) && Math.hypot(x + d * 15, y + 2) < R) found.push({ x, y, dir: d, l: Math.abs(t) * 0.5 - 20 }); }
    found.sort((a, b) => a.l - b.l); const out = []; for (const q of found) if (out.length < 4 && out.every((o) => dist(o, q) > 15)) { out.push(q); this.stations.push({ art: 'wasser', x: q.x, y: q.y, a: Math.atan2(q.y, q.x), by: null, dir: q.dir, wurf: Math.hypot(q.x + q.dir * 16, q.y + 3) }); }
  }
  // Werkstücke auf freie Stellen verteilen, möglichst weit auseinander
  furnish(ep, g, R, lay) {
    const out = [], doors = this.stations.filter((q) => q.art === 'haus'), kinds = PIECES[ep], n = this.s.size ? 3 : 2;
    for (let k = 0; k < n; k++) {
      const kind = kinds[this.s.size ? k : (k + (k ? this.s.id % 2 : 0)) % 3], [dx] = BESIDE[kind]; let best = null, most = 5;
      for (const q of lay.spots) { const d = Math.hypot(q.x, q.y); if (d > R - 5 || dist(q, g.town) < 21 || (g.mark && Math.abs(q.x - g.mark.x) < g.mark.w + 9 && q.y > g.mark.y - g.mark.up - 5 && q.y < g.mark.y + g.mark.dn + 8)) continue; for (const dir of [1, -1]) { if (!g.open(q.x, q.y, 3) || !g.stand(q.x - dx * dir, q.y) || !g.open(q.x - dx * dir * 0.5, q.y)) continue; const room = Math.min(26, ...out.map((o) => dist(o, q)), ...doors.map((o) => dist(o, q) * 1.6)) + hash2(this.s.id, q.x * 7 | 0, k) * 6; if (room > most) { most = room; best = { stueck: kind, x: q.x, y: q.y, dir }; } } }
      if (best) { out.push(best); const c = g.cell(best.x, best.y); g.cost[c] = Math.max(g.cost[c], 4); }
    }
    return out;
  }

  // ---------- Wer lebt hier? ----------
  // Zahlen je Gruppe nachführen: Übertritte klappen den Umhang um (M11), einer nach dem anderen; wer dazukommt, tritt aus einem Haus
  turn(p, cid, now, quiet) { p.von = now < p.wende ? p.von : p.cid; p.cid = cid; if (quiet) { p.wende = -9; return; } this.merk.wende = Math.min(now + 6, Math.max(now, this.merk.wende ?? 0) + 0.34); p.wende = this.merk.wende; }
  census(info, now, fresh, quiet = fresh) {
    const { s, folk } = this, want = new Map(); for (const p of info.parts) want.set(p.cid, Math.min(12, Math.ceil(s.f[p.cid] / 5))); want.set(null, Math.min(6, Math.ceil(unaffiliated(s) / 9)));
    const have = new Map(); for (const p of folk) if (!p.weg && !p.gast) have.set(p.cid, (have.get(p.cid) ?? 0) + 1);
    for (const [cid, n] of have) for (let over = n - (want.get(cid) ?? 0); over > 0; over--) {
      const p = folk.findLast((o) => !o.weg && !o.gast && o.cid === cid && o.zu <= 0 && !o.fort) ?? folk.findLast((o) => !o.weg && !o.gast && o.cid === cid), to = [...want].find(([c, w]) => c !== cid && w > (have.get(c) ?? 0)); have.set(cid, have.get(cid) - 1);
      if (to) { this.turn(p, to[0], now, quiet); have.set(to[0], (have.get(to[0]) ?? 0) + 1); } else p.weg = now;
    }
    for (const [cid, n] of want) for (let i = have.get(cid) ?? 0; i < n; i++) this.join(cid, i, now, fresh);
    const rank = new Map(); for (const p of folk) { if (p.gast) continue; const i = rank.get(p.cid) ?? 0; p.rang = i; p.schar = want.get(p.cid) ?? 1; rank.set(p.cid, i + 1); }
  }
  join(cid, i, now, fresh) {
    const seed = this.s.id * 53 + i * 7 + (cid ?? 9) * 3 + (fresh ? 0 : Math.floor(now) * 11), v = variantOf(seed), kind = this.folk.filter((o) => o.cid === cid && o.kind && !o.weg).length < Math.floor((i + 3) / 5);
    const p = { seed, nr: this.folk.length, cid, kind, v: kind ? v - (v % 5) + 2 : v % 5 === 2 ? v - 2 : v, x: 0, y: 0, st: 'tut', pose: 'stand', act: null, k: 0, turn: 0, ziel: null, path: null, go: hash2(seed, 1, 9) * 20, flip: hash2(seed, 3, 8) < 0.5, tempo: (0.86 + hash2(seed, 7, 8) * 0.28) * (v % 5 === 3 && !kind ? 0.72 : 1), until: 0, a: fresh ? 1 : 0, zu: 0, klapp: -9, wende: -9, ruf: null };
    const door = this.pick(p, 'haus') ?? this.stations[0]; if (door) { p.x = door.x; p.y = door.y; } this.folk.push(p);
    p.tuer = door?.door ?? null; if (!fresh) { p.st = 'drin'; p.zu = 1; p.until = now + hash2(seed, 5, 5) * 2; return; }
    // Erster Blick auf den Ort: Alle sind schon mitten in etwas
    this.choose(p, now); if (!p.act) { if (this.onRing(p)) Object.assign(p, this.ground.beside(p.x, p.y)); return; } p.k = Math.floor(hash2(seed, 8, 3) * p.act.los.length); const at = this.pick(p, p.act.los[p.k][0]); if (!at) return;
    this.take(p, at); p.x = at.x; p.y = at.y; this.arrive(p, now); p.until = now + hash2(seed, 9, 3) * p.act.los[p.k][3];
    if (p.st === 'rein') { p.st = 'drin'; p.zu = 1; } else if (hash2(seed, 10, 3) < 0.5 && !land.calm) { this.advance(p, now); if (p.st === 'geht') this.walk(p, hash2(seed, 11, 3) * 5, now); if (p.st === 'rein') { p.st = 'drin'; p.zu = 1; } }
  }

  // Gast eines Anlasses: tritt aus einem nahen Haus, zählt nicht zur Schar und geht danach wieder hinein
  guest(at, cid, now, k) {
    const doors = this.stations.filter((q) => q.art === 'haus').sort((a, b) => dist(a, at) - dist(b, at)), door = doors[k % Math.min(4, doors.length)]; if (!door) return null; const n = this.folk.length; this.join(cid, n, now, false); const p = this.folk[n];
    Object.assign(p, { gast: true, seed: p.seed + k * 97, kind: false, v: p.v % 5 === 2 ? p.v - 1 : p.v, x: door.x, y: door.y, tuer: door.door, until: now, a: 1, rang: 0, schar: 1 }); return p;
  }
  home(p, now) { const doors = this.stations.filter((q) => q.art === 'haus').sort((a, b) => dist(a, p) - dist(b, p)); if (!doors.length) { p.weg = now; return; } this.leave(p); p.act = HEIM; this.count.heim = (this.count.heim ?? 0) + 1; p.k = 0; this.take(p, doors[0]); this.start(p, doors[0], 'walk', now); }

  // ---------- Entscheiden ----------
  mine(p, q) { const { parts } = this.info; return p.cid === null || !parts.length || sectorAt(parts, q.a).cid === p.cid; }
  // Gerade benutzbar? Das Papier eines Kultgebiets deckt Wasser zu, und ein Drachen steht mit dem Wind vom Ort weg
  fit(p, q) { return (!q.by || q.by === p) && (q.art !== 'wiese' || q.x * land.dir > 0) && (!q.wurf || q.wurf < this.ground.R + 1 || q.wurf > this.info.r + 6); }
  // Freie Stelle einer Art: im eigenen Sektor, sonst (nur bei gemeinsamen Orten) die nächste zum Sektor
  pick(p, art) {
    const own = [], all = []; for (const q of this.stations) if (q.art === art && q !== p.ziel && this.fit(p, q)) { all.push(q); if (this.mine(p, q)) own.push(q); }
    if (own.length) { const lone = own.filter((q) => !this.folk.some((o) => o !== p && o.ziel && dist(o.ziel, q) < 11)), l = lone.length ? lone : own; return l[Math.floor(hash2(p.seed, p.turn * 8 + p.k, 61) * l.length)]; }
    if (!all.length || art === 'frei' || art in BESIDE) return null; const part = this.info.parts.find((o) => o.cid === p.cid), m = part ? (part.a0 + part.a1) / 2 : 0; return all.reduce((a, b) => (Math.cos(b.a - m) > Math.cos(a.a - m) ? b : a));
  }
  take(p, q) { this.free(p); p.ziel = q; if (q.art && q.art !== 'haus') q.by = p; }
  free(p) { if (p.ziel?.by === p) p.ziel.by = null; p.ziel = null; }
  leave(p) { this.free(p); if (p.act) { this.count[p.act.id]--; p.act = null; } p.path = null; }
  // Nächste Beschäftigung: was beliebt ist und gerade zu selten vorkommt
  choose(p, now) {
    const was = p.act; this.leave(p); p.turn++; let best = null, low = 1e9; const list = p.kind ? SPIEL : ALLTAG[this.ep];
    const nacht = this.merk.nacht;
    for (let k = 0; k < list.length; k++) { const o = list[k], n = this.count[o.id] ?? 0; if (nacht ? !WACH.has(o.id) || (o.id === 'feuer' && !nacht.hell) : o.duerr ? !this.duerr : this.duerr && o.los.some((q) => q[0] === 'feld')) continue; if (n >= o.max || (o.id === 'drachen' && (land.storm > 0.4 || land.rain > 0.5 || hash2(p.seed, p.turn, 66) > 0.4))) continue; const u = (n + 0.15 + hash2(p.seed + p.turn * 31, k, 62) + (o === was ? 0.8 : 0)) / o.w; if (u < low && this.stations.some((q) => q.art === (o.los[0][0] === 'haus' ? o.los[1][0] : o.los[0][0]) && this.fit(p, q) && (this.mine(p, q) || !(q.art === 'frei' || q.art in BESIDE)))) { low = u; best = o; } }
    p.act = best; p.k = 0; if (best) this.count[best.id] = (this.count[best.id] ?? 0) + 1; else p.until = now + 2;
  }
  // Nächster Schritt des Ablaufs. Wege zu suchen kostet, deshalb nur wenige je Bild
  advance(p, now) {
    if (paths.left <= 0) { p.until = now + 0.05; return; } paths.left--; if (p.gast) { this.home(p, now); return; }
    if (p.act && p.k + 1 < p.act.los.length) p.k++; else this.choose(p, now); if (!p.act) { this.aside(p, now); return; }
    const to = this.pick(p, p.act.los[p.k][0]); if (!to) { this.leave(p); p.until = now + 1 + hash2(p.seed, p.turn, 63); p.turn++; this.aside(p, now); return; }
    this.take(p, to); this.start(p, to, p.act.los[p.k][1], now);
  }
  start(p, to, mit, now) { if (p.st !== 'geht' || p.mit !== mit) p.klapp = now; p.path = this.ground.route(p, to); p.i = 0; p.st = 'geht'; p.mit = mit; }
  arrive(p, now) {
    const step = p.act?.los[p.k], q = p.ziel; p.path = null; p.klapp = now; if (!step) { p.st = 'tut'; p.pose = 'stand'; p.until = now; return; }
    p.until = now + step[3] * (0.75 + hash2(p.seed, p.turn, 64) * 0.5);
    if (step[2] === 'drin') { p.st = 'rein'; p.tuer = q.door ?? null; } else { p.st = 'tut'; p.pose = step[2]; if (q.dir) p.flip = q.dir < 0; }
  }

  // ---------- Bewegen ----------
  walk(p, sec, now) {
    let left = sec * (PACE[p.mit] ?? 12) * p.tempo * (p.ruf?.def.eile ?? 1);
    while (left > 0 && p.path) { const q = p.path[p.i], dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy); if (Math.abs(dx) > d * 0.25 && d > 0.4) p.flip = dx < 0; if (d > left) { p.x += (dx / d) * left; p.y += (dy / d) * left; p.go += left; return; } p.x = q.x; p.y = q.y; p.go += d; left -= d; if (++p.i >= p.path.length) { if (p.ruf) { p.path = null; p.st = 'tut'; p.klapp = now; } else this.arrive(p, now); } }
  }
  indoors(p, now) { const doors = this.stations.filter((q) => q.art === 'haus'), d = doors[Math.floor(hash2(p.seed, ++p.turn, 85) * doors.length)]; p.fort = 0; if (!d) return; p.x = d.x; p.y = d.y; p.tuer = d.door; p.st = 'drin'; p.zu = 1; p.until = now + 0.5; p.neu = 0; }   // unbemerkt ins Haus versetzen
  onRing(p) { return this.ground.ring(p.x, p.y); }
  aside(p, now) { p.pose = 'stand'; const q = this.onRing(p) && this.ground.beside(p.x, p.y); if (q) this.start(p, q, 'walk', now); }   // nichts zu tun: wenigstens vom Zählring herunter
  jump(p, q, now) { p.x = q.x; p.y = q.y; p.a = 0; p.path = null; p.klapp = now - 9; }   // ohne Bewegung: woanders neu einblenden
  // Anlass verfolgen: Ziel ab und zu neu bestimmen, wenn es sich bewegt
  heed(p, now, t) {
    const { def, o } = p.ruf; if (now < p.ab) return; if (now > p.neu) {
      const q = def.wohin(p, o, this) ?? (p.st !== 'geht' && !p.tanzt && this.onRing(p) ? this.ground.beside(p.x, p.y) : null); if (paths.left > 0 || land.calm) p.neu = now + 0.4;
      if (q && dist(q, p.path ? p.path[p.path.length - 1] : p) > (p.path ? 9 : this.onRing(p) ? 1 : def.genau ?? 14)) { if (land.calm) this.jump(p, q, now); else if (paths.left > 0) { paths.left--; this.start(p, q, def.mit, now); } }
    }
    if (p.st !== 'geht') { p.pose = def.tut(p, o, t, this); const x = def.blick?.(p, o); if (x !== undefined) p.flip = x < p.x; }
  }
  listen(state, now) {
    this.calls = []; for (const def of ANLAESSE) { const o = def.da(this, state, now); if (o) this.calls.push({ def, o }); }
    for (const p of this.folk) {
      const c = this.calls.find((q) => !q.def.kurz && q.def.wer(p, q.o)) ?? null, k = c ? null : this.calls.find((q) => q.def.kurz && q.def.wer(p, q.o)); p.halt = k && (p.st === 'tut' || (p.st === 'geht' && p.mit === 'walk')) && p.pose !== 'kite' && !this.onRing(p) ? k : null;
      if (c && p.ruf?.def === c.def) { p.ruf.o = c.o; continue; } if (!c && !p.ruf) continue;
      this.leave(p); p.fort = 0; p.tanzt = null; p.ruf = c ? { ...c } : null; if (p.st === 'geht') { p.st = 'tut'; p.pose = 'stand'; } const eilt = this.onRing(p); if (c) { p.ab = now + (eilt ? 0 : c.def.ab?.(p) ?? 0); p.neu = 0; p.until = Math.min(p.until, p.ab); } else p.until = eilt ? now : now + 0.3 + hash2(p.seed, p.turn, 65) * 1.2;
    }
  }
  update(state, info, now, renderer) {
    const { s } = this, away = now - this.last > 3; let fresh = this.last < 0 || now < this.last; const dt = this.dt = fresh ? 0 : Math.min(0.1, now - this.last), lay = planOf(state, s); if (now < this.last) this.merk = {}; this.last = now; this.ep = state.epoch; this.info = info; this.renderer = renderer;
    if (this.lay !== lay || this.T !== renderer.terrain || (now > this.next && this.sig !== this.solid(state))) {
      if (away) { this.folk.length = 0; this.count = {}; this.merk = {}; fresh = true; paths.left = 40; }   // lange nicht gesehen und umgebaut: alle sind wieder mitten in etwas
      this.T = renderer.terrain; this.settle(state, this.T, lay);
    }
    if (now > this.next || fresh) { this.next = now + 0.33; this.duerr = state.drought?.until > state.time; this.census(info, now, fresh || !this.folk.length, fresh || away); this.listen(state, now); if (fresh || away) for (const p of this.folk) p.ruf?.def.sofort?.(p, p.ruf.o, this); }
    for (let i = this.folk.length - 1; i >= 0; i--) {
      const p = this.folk[i], calm = land.calm; if (p.weg) { p.a -= dt * 2.2; if (p.a <= 0) { this.leave(p); this.folk.splice(i, 1); } continue; }
      // Haus: hineinklappen, drinnen warten, mit dem nächsten Weg in der Hand herausklappen
      if (calm && p.zu > 0 && p.until !== Infinity) { p.zu = 0; p.st = 'tut'; p.pose = 'stand'; }
      if (p.st === 'rein') { p.zu = clamp01(p.zu + dt * 3); if (p.zu >= 1) p.st = 'drin'; continue; }
      if (p.st === 'drin') { if (p.gast && !p.ruf) { p.weg = now; p.a = 0; continue; } if (now < p.until) continue; if (p.ruf) { p.st = 'raus'; p.mit = 'walk'; } else { this.advance(p, now); if (p.st === 'geht') p.st = 'raus'; } continue; }
      if (p.st === 'raus') { p.zu = clamp01(p.zu - dt * 3); if (p.zu <= 0) { p.st = p.path ? 'geht' : 'tut'; p.klapp = now - 9; } continue; }
      // Bekehrt: kurz stehen bleiben, umklappen, Arme hoch
      p.kehrt = now >= p.wende && now < p.wende + 1.8 && !p.ruf && !(p.st === 'geht' && this.onRing(p)); if (p.kehrt) continue;
      if (p.halt) { const x = p.halt.def.blick(p, p.halt.o); if (x !== undefined) p.flip = x < p.x; continue; }
      if (p.ruf) this.heed(p, now, now); else if (calm) { if (p.st === 'geht') { this.jump(p, p.path[p.path.length - 1], now); this.arrive(p, now); if (p.st === 'rein') { p.st = 'tut'; p.pose = 'stand'; } } continue; }
      if (p.st === 'geht') { if (!p.wartet) this.walk(p, dt, now); } else if (!p.ruf && now >= p.until) this.advance(p, now);
    }
    return dt;
  }
}

const crowds = new WeakMap();                              // Scharen hängen an den Orten des Spielstands und verschwinden mit ihnen
export const paths = { left: 0 };                        // so viele Wege darf das laufende Bild noch suchen
// Haltung, die gerade an der Reihe ist: Reihen wechseln mit der Bilduhr
export const poseOf = (p, t) => (Array.isArray(p.pose) ? p.pose[Math.floor(t * 0.45 + p.seed * 0.37) % p.pose.length] : p.pose);
export const crowdOf = (s) => crowds.get(s) ?? null;
const sizeAt = (z) => 0.92 - 0.14 * clamp01((z - 0.9) / 0.8);   // nah etwas kleiner, damit Häuser größer wirken als Leute
let frameAt = -1, shown = 0, opened = 0;
export function drawPeople(ctx, state, s, look, t, night, info) {
  if (frameAt !== t) { frameAt = t; shown = opened = 0; paths.left = 3; }
  let c = crowds.get(s); if (!c) crowds.set(s, (c = new Crowd(s))); const first = c.last < 0; if (first) { if (opened++) return; if (!c.lay) { c.T = info.renderer.terrain; c.settle(state, c.T, planOf(state, s)); return; } paths.left = 40; }   // je Bild höchstens ein neuer Ort: erst der Grund, dann die Leute
  const dt = c.update(state, look, t, info.renderer); if (first) paths.left = 0;
  // Von weiter weg weniger Leute: Gesten sollen einzeln lesbar bleiben
  const z = info.zoom, share = (0.45 + 0.55 * clamp01((z - 0.5) / 0.7)) * (info.lowFx ? 0.6 : 1), size = sizeAt(z), dark = night > 0.5, ep = state.epoch, res = info.k > 2.4 ? 3.6 : 2.6, list = c.drawn; list.length = 0;
  for (const p of c.folk) { const on = p.weg || (p.fort ? false : ['predigt', 'fest', 'streit', 'flucht'].includes(p.ruf?.def.id) && !info.lowFx) || (!p.fort && p.rang < Math.max(1, Math.ceil(p.schar * share))) || (p.act?.id === 'drachen' && !info.lowFx); if (!p.weg) p.a = clamp01(p.a + (on ? dt : -dt) * 3); if (p.a > 0.02 && p.zu < 1 && shown < MOST) { shown++; list.push(p); } }
  for (const q of c.pieces) list.push(q);
  list.sort((a, b) => a.y - b.y); for (const q of c.beds) workpiece(ep, 'beet', 0, dark, res).put(ctx, s.x + q.x, s.y + q.y, 1, q.dir < 0);
  let kites = null;
  for (const p of list) {
    if (p.stueck) {
      const out = p.stueck === 'feuer' && c.merk.nacht && !c.merk.nacht.hell && c.merk.nacht.lvl > 2, still = land.calm || out || p.stueck !== 'feuer'; workpiece(ep, out ? 'glut' : p.stueck, still ? 0 : Math.floor(t * 6 + p.x) % WORK_FRAMES.feuer, dark, res).put(ctx, s.x + p.x, s.y + p.y, size, p.dir < 0);
      if (p.stueck === 'feuer' && !out) { ctx.globalCompositeOperation = 'lighter'; glow(ctx, s.x + p.x, s.y + p.y - 5, still ? 17 : 17 + Math.sin(t * 9 + p.x) * 1.6, LIGHT.ember, 0.3 + night * 0.45); ctx.globalCompositeOperation = 'source-over'; } continue;
    }
    const turn = t - p.wende, cid = turn < 0 ? p.von : p.cid, go = !p.halt && !p.kehrt && (p.st === 'geht' || p.st === 'raus'), pose = p.kehrt ? (turn < 0.9 || p.cid === null ? 'stand' : 'raise') : p.halt ? p.halt.def.tut(p, p.halt.o, t) : go ? (night > 0.6 && p.mit === 'walk' && !p.kind && !(p.ruf && p.ruf.def.id !== 'nacht') && p.seed % 5 < 3 ? 'lamp' : p.mit) : poseOf(p, t), steps = STEPS.has(pose);
    const f = land.calm ? 0 : steps ? (p.st === 'geht' ? Math.floor(p.go / STRIDE[pose]) & 3 : 0) : folkFrame(pose, t, p.seed), e = figureSprite(ep, p.v, pose, f, cid === null ? null : state.cults[cid].color, dark, res); p.wartet = go && !STEPS.has(e.pose);
    // Papier klappt: durch die Tür schmal werden, bei jeder neuen Haltung kurz wenden
    const u = p.zu, q = 1 - 0.55 * clamp01(1 - (t - p.klapp) / 0.16), w = (1 - u) * q; let x = s.x + p.x, y = s.y + p.y - 5.6 * size; if (u > 0 && p.tuer) { x += (p.tuer.x - p.x) * u; y += (p.tuer.y - p.y) * u; }
    if (p.a < 1) ctx.globalAlpha = p.a; if (w < 1) { ctx.transform(w, 0, 0, 1, x * (1 - w), 0); e.put(ctx, x, y, size, p.flip); ctx.transform(1 / w, 0, 0, 1, x * (1 - 1 / w), 0); } else if (turn >= 0 && turn < 0.9 && !land.calm) unfold(ctx, figureSprite(ep, p.v, pose, f, p.von === null ? null : state.cults[p.von]?.color ?? null, dark, res), e, x, y, size, p.flip, turn / 0.9, cid === null ? null : state.cults[cid].color); else e.put(ctx, x, y, size, p.flip); ctx.globalAlpha = 1;
    if (pose === 'lamp' && u < 0.5) shine(ctx, s.x + p.x, s.y + p.y, p.flip, size, cid === null ? LIGHT.lamp : cultLight(state.cults[cid].color).warm, night * p.a);
    if (pose === 'kite' && !info.lowFx) (kites ??= []).push(p);
  }
  if (c.merk.streit?.los) drawQuarrel(ctx, state, s, c.merk.streit, t, dark, info, res, size);
  if (kites) for (const p of kites) drawKite(ctx, state, s, p, t, dark, info, res, size);
}

// Der Umhang klappt vom Saum her um: unterhalb der Falz schon das neue Papier, darüber noch das alte, an der Falz steht der Bogen hoch
export function unfold(ctx, was, e, x, y, size, flip, u, color) {
  const k = u * u * (3 - 2 * u), line = y + (7.5 - 12.3 * k) * size, w = 5.4 * size, h = Math.sin(k * Math.PI) * 3.8 * size, L = cultLight(color ?? '#b9a98f');
  ctx.save(); ctx.beginPath(); ctx.rect(x - 34, y - 34, 68, line - y + 34); ctx.clip(); was.put(ctx, x, y, size, flip); ctx.restore(); ctx.save(); ctx.beginPath(); ctx.rect(x - 34, line, 68, 40); ctx.clip(); e.put(ctx, x, y, size, flip); ctx.restore();
  if (h < 0.4) return; for (const [d, c] of [[0.6, rgba(L.cut, 0.55)], [0, color ? L.core : '#d9cdb8']]) { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(x - w + d, line + d); ctx.lineTo(x - w - h * 0.35 + d, line - h + d); ctx.lineTo(x + w + h * 0.35 + d, line - h + d); ctx.lineTo(x + w + d, line + d); ctx.fill(); } if (!color) return;
  ctx.globalCompositeOperation = 'lighter'; glow(ctx, x, line, 15 * size, L.warm, 0.7 * Math.sin(k * Math.PI)); ctx.globalCompositeOperation = 'source-over';
}
// Papierkugeln fliegen im Bogen über die Fuge, über dem, der schimpft, klappt eine Blase mit dem Lochzeichen seines Kults auf
function drawQuarrel(ctx, state, s, m, t, dark, info, res, size) {
  const list = [...m.wer.keys()], n = list.length, age = t - m.los, turn = Math.floor(age / 1.5), u = (age % 1.5) / 1.5, p = list[turn % n], c = state.cults[p?.cid]; if (land.calm || age < 0) return;
  list.forEach((q, i) => { if ((turn + i) % 2 === 0 || turn % n === i) return; const foe = list.find((o) => o.cid !== q.cid), v = (u - 0.35) / 0.5; if (v < 0 || v > 1 || !foe) return; const x0 = q.x + (foe.x > q.x ? 5 : -5), x = x0 + (foe.x - x0) * v, y = q.y - 13 + (foe.y - q.y) * v - Math.sin(v * Math.PI) * 13 + v * 4; ctx.save(); ctx.translate(s.x + x, s.y + y); ctx.rotate(v * 7); ballSprite(dark, res).put(ctx, 0, 0, size); ctx.restore(); });
  if (!c) return; const k = Math.min(1, u * 7, (1 - u) * 9) * size * Math.max(1, 0.85 / info.zoom); if (k < 0.05) return; ctx.save(); ctx.translate(s.x + p.x, s.y + p.y - 21 * size); ctx.rotate(Math.sin(t * 9) * 0.05); ctx.scale(k, k); speechSprite(c.color, HOLE_KIND[patternOf(c)], dark, res).put(ctx, 0, 0); ctx.restore();
}

// Der Drachen steigt beim Ankommen auf und sinkt, bevor das Kind weiterläuft; er steht im Wind der Wetterlage
function drawKite(ctx, state, s, p, t, dark, info, res, size) {
  const up = clamp01((t - p.klapp) / 2.2) * clamp01((p.until - t) / 1.4), k = up * up * (3 - 2 * up), d = land.dir >= 0 ? 1 : -1, calm = land.calm, w = 0.4 + land.wind; if (k < 0.03) return;
  const hx = s.x + p.x + (p.flip ? -3.7 : 3.7) * size, hy = s.y + p.y - 11.8 * size, sway = calm ? 0 : Math.sin(t * 1.3 + p.seed) * 5 * w, x = hx + d * (6 + 20 * k) + sway, y = hy - 6 - 36 * k + (calm ? 0 : Math.sin(t * 2.1 + p.seed * 2) * 2.6 * w);
  ctx.strokeStyle = rgba(dark ? info.pal.paper : info.pal.shade, 0.6); ctx.lineWidth = 0.55; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.quadraticCurveTo((hx + x) / 2 + d * 3, (hy + y) / 2 + 8 * k, x, y); ctx.stroke();
  const q = k * 0.4 + 0.6; ctx.save(); ctx.globalAlpha = p.a; ctx.translate(x, y); ctx.rotate(calm ? 0 : Math.sin(t * 1.7 + p.seed) * 0.22); ctx.scale(q * d, q); kiteSprite(state.epoch, p.seed, dark, res).put(ctx, 0, 0); ctx.restore();
}

// ---------- Unterwegs ----------
// M5 Pilgerzüge: Gläubige aus den äußeren Orten eines Netzes ziehen hintereinander am Straßenrand zum Herzort. In den Orten
// dazwischen kehren sie ein (blenden am Ortsrand aus und wieder ein). Je fester der Glaube im Netz, desto länger der Zug.
const trains = new WeakMap(), GAP = 11.5;
function wayTo(T, state, net, pick) {
  const step = new Map(), into = new Set(); for (const e of net) { const r = T.roads.byId.get(e.id); if (!r) continue; const from = e.flip ? r.b : r.a, to = e.flip ? r.a : r.b; step.set(from, { r, flip: e.flip, to }); into.add(to); }
  const ends = [...step.keys()].filter((k) => !into.has(k)); if (!ends.length) return null; let at = ends[Math.floor(pick * ends.length) % ends.length]; const pts = [];
  for (let guard = 0; step.has(at) && guard < 24; guard++) {
    const { r, flip, to } = step.get(at), n = r.pts.length, ends = [state.settlements[r.a], state.settlements[r.b]];
    for (let k = 0; k < n; k++) {
      const i = flip ? n - 1 - k : k, p = r.pts[i], q = r.pts[clampTo(i + (flip ? -1 : 1), n)], w = r.pts[clampTo(i + (flip ? 1 : -1), n)], dx = q[0] - w[0], dy = q[1] - w[1], l = Math.hypot(dx, dy) || 1, off = r.spans.some(([u, v]) => i >= u && i <= v) ? 3 : T.roads.w + 3.4;
      const rim = Math.min(...ends.map((o) => Math.hypot(o.x - p[0], o.y - p[1]) - TOWN_RADIUS[o.size] - 5)); pts.push({ x: p[0] - (dy / l) * off, y: p[1] + (dx / l) * off, a: clamp01(rim / 12) });
    }
    at = to;
  }
  let len = 0; pts.forEach((p, i) => { if (i) len += dist(p, pts[i - 1]); p.s = len; }); return { pts, len };
}
const clampTo = (i, n) => Math.max(0, Math.min(n - 1, i));
function onWay({ pts }, s) { let lo = 0, hi = pts.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (pts[m].s > s) hi = m; else lo = m; } const p = pts[lo], q = pts[hi], u = clamp01((s - p.s) / (q.s - p.s || 1)); return { x: p.x + (q.x - p.x) * u, y: p.y + (q.y - p.y) * u, a: p.a + (q.a - p.a) * u, left: q.x < p.x }; }
export function drawPilgrims(ctx, state, info) {
  const { renderer, view: v, t } = info, T = renderer.terrain; let all = trains.get(renderer); if (!all || all.T !== T) trains.set(renderer, (all = { T, t, list: new Map() })); const dt = land.calm ? 0 : Math.min(0.1, Math.max(0, t - all.t)); all.t = t;
  const list = [], size = sizeAt(info.zoom), dark = info.night > 0.5, res = info.k > 2.4 ? 3.6 : 2.6;
  for (const c of state.cults) {
    const net = netRoads(state, c); if (!net.length) { all.list.delete(c.id); continue; }
    let m = all.list.get(c.id); if (!m || m.net !== net) all.list.set(c.id, (m = { net, faith: c.net.reduce((a, i) => a + (state.settlements[i]?.faith[c.id] ?? 0), 0) / c.net.length, go: Array.from({ length: Math.min(info.lowFx ? 1 : 3, 1 + Math.floor(net.length / 2)) }, (_, k) => ({ k, trip: k, s: -1, way: null })) }));
    const n = info.lowFx ? 3 : 3 + Math.round(clamp01(m.faith / 100) * 3);
    for (const g of m.go) {
      if (!g.way) { g.way = wayTo(T, state, net, hash2(state.seed + c.id, g.trip, 101)); if (!g.way) continue; g.s = g.s < 0 ? hash2(state.seed + c.id, g.k, 102) * g.way.len : 0; } g.s += 13 * dt;
      if (g.s > g.way.len + n * GAP) { g.trip += 7; g.way = null; g.s = 0; continue; }
      for (let i = 0; i < n; i++) { const s = g.s - i * GAP; if (s < 0 || s > g.way.len) continue; const p = onWay(g.way, s); if (p.a < 0.03 || p.x < v.x0 || p.x > v.x1 || p.y < v.y0 || p.y > v.y1 || list.length >= 24) continue; const a = p.a * seenAt(state, p.x, p.y); if (a > 0.03) list.push(Object.assign(p, { a, i, s, c, v: variantOf(c.id * 31 + g.k * 7 + i * 13 + g.trip) })); }
    }
  }
  list.sort((a, b) => a.y - b.y); for (const p of list) { const pose = p.i % 3 === 2 ? 'walk' : 'lamp'; ctx.globalAlpha = p.a; figureSprite(state.epoch, p.v, pose, land.calm ? 0 : Math.floor(p.s / STRIDE[pose] + p.i) & 3, p.c.color, dark, res).put(ctx, p.x, p.y - 5.6 * size, size, p.left); if (pose === 'lamp' && info.night > 0.2) shine(ctx, p.x, p.y, p.left, size, cultLight(p.c.color).warm, info.night * p.a); } ctx.globalAlpha = 1;
  return list;
}
const shine = (ctx, x, y, left, size, color, a) => { ctx.globalCompositeOperation = 'lighter'; glow(ctx, x + (left ? -11.5 : 11.5) * size, y - 13.4 * size, 15, color, 0.75 * a); ctx.globalCompositeOperation = 'source-over'; };

// M10 Wanderer des Spielstands: Bündel oder Koffer, Pilger mit Laterne, Flüchtlinge mit Karren. Ihr Weg führt geradeaus; über offenes
// Wasser setzen sie mit Floß, Kahn oder Zeitungsboot über. Brücken und das Papier eines Kultgebiets tragen sie zu Fuß
const gait = new WeakMap();
function afloat(w, state, info) {
  const { renderer } = info, T = renderer.terrain; if (T.sheetAt(w.x, w.y + 3) >= 2 || T.roadDist(w.x, w.y) < 8) return false;
  for (const s of state.settlements) { const d = dist(s, w); if (d > 210) continue; const L = renderer.territory.look(state, s, info.t); if (d < TOWN_RADIUS[s.size] + 8 || (L.parts.length && d < L.r * 0.96)) return false; } return true;
}
const LOAD = { wanderer: (w, ep) => (ep === 'neu' && w.id % 2 ? 'roll' : 'bundle'), pilger: () => 'lamp', fluechtling: (w) => ['cart', 'bundle', 'carry'][w.id % 3], begleiter: () => 'walk' };
export function drawWanderer(ctx, w, state, pal, t, night, info) {
  let m = gait.get(w); if (!m) gait.set(w, (m = { x: w.x, y: w.y, go: w.id * 3, dx: w.face < 0 ? -1 : 1, dy: 0, wet: afloat(w, state, info), at: -9, next: t + (w.id % 7) * 0.03, cid: w.cid, von: null, wende: -9 }));
  if (m.cid !== w.cid) { m.von = m.cid; m.cid = w.cid; m.wende = t; }
  const dx = w.x - m.x, dy = w.y - m.y, d = Math.hypot(dx, dy); if (d > 0.01) { m.go += Math.min(d, 6); m.x = w.x; m.y = w.y; m.dx += (dx / d - m.dx) * 0.2; m.dy += (dy / d - m.dy) * 0.2; }
  if (t > m.next || t < m.next - 1) { m.next = t + 0.2; const wet = afloat(w, state, info); if (wet !== m.wet) { m.wet = wet; m.at = t; } }
  const color = w.cid === null ? null : state.cults[w.cid].color, dark = night > 0.5, res = info.k > 2.4 ? 3.6 : 2.6, size = sizeAt(info.zoom) * 1.1, left = w.face < 0, load = (LOAD[w.kind] ?? LOAD.wanderer)(w, state.epoch);
  const put = (x, y, pose, v, i) => { const a = seenAt(state, x, y); if (a < 0.03) return; ctx.globalAlpha = a; figureSprite(state.epoch, v, pose, STEPS.has(pose) && !land.calm ? Math.floor(m.go / 4.2 + i * 1.7) & 3 : 0, color, dark, res).put(ctx, x, y - 5.6 * size, size, left); ctx.globalAlpha = 1; };
  if (m.wet) {
    const bob = land.calm ? 0 : Math.sin(t * 2 + w.id), y = w.y + bob * 0.7, back = left ? 1 : -1, k = size; ctx.save(); ctx.translate(w.x, y); ctx.rotate(bob * 0.05); ctx.scale(1 - 0.7 * clamp01(1 - (t - m.at) / 0.22), 1);
    ctx.strokeStyle = rgba('#ffffff', dark ? 0.35 : 0.7); ctx.lineWidth = 1.1; ctx.beginPath(); ctx.ellipse(0, 3.4 * k, (17 + bob) * k, 3.6 * k, 0, 0.15, Math.PI - 0.15); if (!land.calm) { ctx.moveTo(back * 18 * k, 3 * k); ctx.lineTo(back * 25 * k, 1.4 * k); ctx.moveTo(back * 18 * k, 5 * k); ctx.lineTo(back * 24 * k, 7 * k); } ctx.stroke();
    figureSprite(state.epoch, variantOf(w.id * 13), 'sit', 0, color, dark, res).put(ctx, 0, -7.4 * k, k, left); raftSprite(state.epoch, dark, res).put(ctx, 0, 0, k); ctx.restore(); return;
  }
  // Eine Gruppe (n Köpfe) zieht bis zu zwei Begleiter hinter sich her
  for (let i = Math.min(2, (w.n ?? 1) - 1); i > 0; i--) put(w.x - m.dx * 13 * i - m.dy * (i & 1 ? 3 : -3), w.y - m.dy * 11 * i + (i & 1 ? 3 : -2), i & 1 ? 'walk' : 'bundle', variantOf(w.id * 13 + i * 5), i);
  const turn = (t - m.wende) / 0.9; if (turn >= 0 && turn < 1 && !land.calm) { const f = Math.floor(m.go / 4.2) & 3, v = variantOf(w.id * 13); unfold(ctx, figureSprite(state.epoch, v, load, f, m.von === null ? null : state.cults[m.von].color, dark, res), figureSprite(state.epoch, v, load, f, color, dark, res), w.x, w.y - 5.6 * size, size, left, turn, color); } else put(w.x, w.y, load, variantOf(w.id * 13), 0); if (load === 'lamp' && night > 0.2) shine(ctx, w.x, w.y, left, size, color ? cultLight(color).warm : LIGHT.lamp, night * seenAt(state, w.x, w.y));
}
