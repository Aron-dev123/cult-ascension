// Das Gedächtnis der Runde: echte Taten, daraus Beinamen und die Legende am Ende.
//
// state.deeds: [{ id, what, who: cid|null, wen: cid|null, sid, sid2, name?, n?, t, told }], höchstens TALE.deeds
// state.tale: Notizen aller Geschichten-Module (Würfel, Zeitpunkte, was schon erzählt wurde). Reines JSON.
// Der eigene Würfel state.tale.rng hält Texte aus dem Spiel-Zufall heraus.
import { TIERS } from './config.js';
import { hash2, pick } from './rng.js';
import { LEGEND, fill } from './data/stories.js';

export const TALE = {
  deeds: 48,             // so viele Taten merkt sich das Land
  recent: 10,            // die jüngsten werden nie vergessen
  rumorGap: [45, 90], rumorFirst: 60, rumorRetry: 20, rumors: 12,
  repeat: 1200,          // Sekunden, in denen kein Text zweimal fällt
  fresh: 300,            // so lange ist eine Tat ein Gerücht wert
  deedShare: 0.75,       // Anteil der Gerüchte über Taten (sonst über die Lage)
  sayGap: 40, sayKeep: 25, sayIdle: 130, sayFrom: 90,
  nameEvery: 30, nameHold: 240, nameLead: 1.3,
};

// Gewicht einer Tat: Was wichtig ist, bleibt länger im Gedächtnis und kommt eher in die Legende.
export const DEEDS = {
  vollendet: 10, erhebung: 8, gescheitert: 8, sieg: 8, niederlage: 7, verrat: 7, findelkind: 6, spaltung: 6, skandal: 5, tempel: 4, aufstieg: 4,
  thron: 4, zorn: 4, wegbruch: 4, heilung: 5, gekniffen: 4, erloschen: 4, fluechtlinge: 4, falscher: 4, streit: 3, beruhigt: 4, aufgegeben: 4,
  schildkroete: 5, papierwal: 5, brief: 5, singstein: 4, doppelgaenger: 5, scherenkind: 5, tuer: 5, vogelscheuche: 4, wolke: 4, huhn: 4,
  fest: 3, pakt: 3, freibrief: 3, abwerbung: 3, ueberlaufen: 3, abgewehrt: 2, weihe: 2, fund: 1,
};

// Entscheidungen, die als Tat zählen: `${kind}.${option}` → Tat
const CHOICES = {
  'findelkind.aufnehmen': 'findelkind', 'findelkind.dorf': 'findelkind', 'fluechtlinge.aufnehmen': 'fluechtlinge', 'fluechtlinge.verteilen': 'fluechtlinge',
  'falscher.entlarven': 'falscher', 'streit.schlichten': 'streit', 'streit.vergleich': 'streit',
};

// Notizen anlegen; auch für ältere Spielstände, die sie noch nicht haben.
export function taleOf(state) {
  state.deeds ||= [];
  state.rumors ||= [];
  state.wonder ??= null;
  state.tale ||= {
    rng: (state.seed ^ 0x51a7e) | 0, n: 0, heard: 0, seen: null, count: {}, used: {}, last: {},
    rumorAt: state.time + TALE.rumorFirst, sayAt: state.time + TALE.sayFrom, spoke: state.time, speak: null,
    wonderAt: null, bag: [], names: {}, nameAt: state.time + TALE.nameEvery,
  };
  return state.tale;
}

export function noteDeed(state, { what, who = null, wen = null, sid = null, sid2 = null, ...more }) {
  const weight = DEEDS[what];
  if (!weight) return null;
  const tale = taleOf(state);
  const d = { id: ++tale.n, what, who, wen, sid, sid2, ...more, t: state.time, told: 0 };
  state.deeds.push(d);
  if (who !== null) { const c = (tale.count[who] ||= {}); c[what] = (c[what] || 0) + 1; }
  if (state.deeds.length > TALE.deeds) {
    // Vergessen wird das Unwichtigste, bei Gleichstand das Älteste; Taten des Spielers zählen doppelt
    let k = 0, low = Infinity;
    for (let i = 0; i < state.deeds.length - TALE.recent; i++) {
      const o = state.deeds[i], v = DEEDS[o.what] * (o.who === 0 || o.wen === 0 ? 2 : 1);
      if (v < low) { low = v; k = i; }
    }
    state.deeds.splice(k, 1);
  }
  return d;
}

// Haken für events.js: Eine Entscheidung ist gefallen.
export const noteChoice = (state, cid, kind, option, sid = null) => noteDeed(state, { what: CHOICES[`${kind}.${option}`], who: cid, sid });

const placeName = (state, sid) => (sid === null || sid === undefined ? null : state.settlements[sid]?.name ?? null);

// Platzhalter einer Tat; was unbekannt ist, bleibt null.
export function deedVals(state, d) {
  const name = (cid) => (cid === null || cid === undefined ? null : state.cults[cid]?.leaderName ?? null);
  return {
    ort: placeName(state, d.sid), ort2: placeName(state, d.sid2), wer: name(d.who),
    wen: d.wen === 0 ? 'dich' : name(d.wen), wem: d.wen === 0 ? 'dir' : name(d.wen),
    stufe: d.what === 'aufstieg' ? TIERS[d.n].name : null, name: d.name ?? null,
  };
}

export const fits = (text, vals) => (text.match(/\{(\w+)\}/g) || []).every((m) => vals[m.slice(1, -1)] != null);

// ---------- Legende ----------

// Wie ging es aus? 'sieg' | 'gott' | 'duell' | 'leer' | 'offen'
function ending(state) {
  const me = state.cults[0];
  if (state.won) return 'sieg';
  if (state.outcome !== 'lose') return 'offen';
  if (state.cults.some((c) => !c.isPlayer && c.tier >= TIERS.length - 1)) return 'gott';
  return me.followers < 0.5 ? 'leer' : 'duell';
}

// Sätze der Legende, 4 bis 7. Ändert nichts am Spielstand und fällt bei gleichem Stand gleich aus.
export function legendLines(state) {
  const me = state.cults[0], end = ending(state);
  const choose = (list, salt) => list[Math.floor(hash2(state.seed, salt, 71) * list.length)];
  const base = { gott: me.god, min: Math.max(2, Math.round((state.wonAt ?? state.time) / 60)), wer: state.cults.find((c) => !c.isPlayer && c.tier >= TIERS.length - 1)?.leaderName ?? null };
  const lines = [fill(choose(LEGEND.anfang[state.epoch], 1), { ...base, ort: placeName(state, state.startSettlement) ?? state.settlements[0].name })];

  // Je Art höchstens eine Tat, die gewichtigsten zuerst, erzählt in der richtigen Reihenfolge
  const picks = [], kinds = new Set();
  for (const d of [...(state.deeds || [])].sort((a, b) => storyWeight(b) - storyWeight(a) || b.id - a.id)) {
    const s = sentence(state, d);
    if (!s || kinds.has(s.kind)) continue;
    kinds.add(s.kind);
    picks.push({ ...s, id: d.id });
    if (picks.length === 4) break;
  }
  picks.sort((a, b) => a.id - b.id);
  if (picks.length) lines.push(...picks.map((p) => p.text)); else lines.push(choose(LEGEND.leer, 2));
  lines.push(fill(choose(LEGEND.ende[end], 3), base));
  const nick = epithet(state, 0);
  lines.push(nick ? fill(choose(LEGEND.beiname, 4), { beiname: nick }) : choose(LEGEND.schluss[state.epoch], 5));
  return lines;
}

export const legend = (state) => legendLines(state).join(' ');

const storyWeight = (d) => DEEDS[d.what] * (d.who === 0 || d.wen === 0 ? 2 : 1);

function sentence(state, d) {
  const mine = d.who === 0, vals = deedVals(state, d);
  let kind = d.what, list = null;
  if (mine) list = LEGEND.taten[kind];
  else if (d.wen === 0 && kind === 'verrat') { kind = 'verraten'; vals.wen = vals.wem = vals.wer; list = LEGEND.taten.verraten; }
  else if (d.who !== null && d.wen !== 0) { list = LEGEND.rivale[kind]; kind = `rivale.${kind}`; }
  const ok = (list || []).filter((t) => fits(t, vals));
  return ok.length ? { kind, text: fill(ok[Math.floor(hash2(state.seed, d.id, 72) * ok.length)], vals) } : null;
}

// ---------- Beinamen ----------
// score: 0 = passt nicht. Je höher, desto eher bleibt der Name hängen.

const n = (c, k, tale) => tale.count[c.id]?.[k] || 0;
const from = (v, min, scale = min) => (v >= min ? 1 + (v - min) / scale : 0);

export const EPITHETS = [
  { id: 'oben', text: 'mit dem Platz ganz oben', score: (s, c) => (c.tier >= TIERS.length - 1 ? 99 : 0) },
  { id: 'stuerze', text: 'mit den drei Stürzen', score: (s, c) => from(c.stats.deaths, 3, 1) * 2.2 },
  { id: 'narbe', text: 'mit der Narbe vom letzten Mal', score: (s, c) => (c.stats.deaths > 0 && c.stats.deaths < 3 ? 1.1 : 0) },
  { id: 'faust', text: 'mit dem letzten Wort', score: (s, c) => from(c.stats.duels, 2, 1) * 1.8 },
  { id: 'wetter', text: 'mit dem eigenen Wetter', score: (s, c, t) => from(n(c, 'zorn', t), 4) * 1.4 },
  { id: 'finger', text: 'mit den gekreuzten Fingern', score: (s, c, t) => from(n(c, 'verrat', t), 1) * 1.7 },
  { id: 'handschlag', text: 'mit den vielen Handschlägen', score: (s, c) => from(c.stats.pacts, 4) },
  { id: 'tisch', text: 'mit dem langen Tisch', score: (s, c) => from(c.stats.feasts, 4) * 1.1 },
  { id: 'scheunen', text: { stamm: 'mit den vollen Gruben', mittel: 'mit den vollen Scheunen', neu: 'mit dem vollen Konto' }, score: (s, c) => from(c.offerings, 500) },
  { id: 'baustelle', text: 'mit der ewigen Baustelle', score: (s, c) => from(c.stats.built, 28) },
  { id: 'wege', text: 'mit den vielen Wegen', score: (s, c) => from(c.stats.maxNet, 7, 5) * 1.2 },
  { id: 'haende', text: 'mit den warmen Händen', score: (s, c, t) => from(n(c, 'heilung', t), 2) * 1.5 },
  { id: 'saege', text: 'mit der Säge im Gepäck', score: (s, c, t) => from(n(c, 'wegbruch', t), 2) * 1.5 },
  { id: 'leiter', text: 'mit der zu kurzen Leiter', score: (s, c, t) => from(n(c, 'gescheitert', t), 1) * 1.6 },
  { id: 'termin', text: 'mit dem dringenden Termin', score: (s, c, t) => from(n(c, 'gekniffen', t), 1) * 1.5 },
  { id: 'geliehen', text: 'mit der geliehenen Gemeinde', score: (s, c) => from(c.stats.stolen || 0, 120) * 1.1 },
  { id: 'schlagzeile', text: 'mit den falschen Schlagzeilen', score: (s, c, t) => from(n(c, 'skandal', t), 1) * 1.4 },
  { id: 'kanal', text: 'mit dem Dauersignal', score: (s, c) => from(c.stats.broadcasts, 12) },
  { id: 'gabe', text: 'mit der offenen Hand', score: (s, c) => from(c.stats.gifts, 9) },
  { id: 'kind', text: 'mit dem Kind auf dem Arm', score: (s, c, t) => from(n(c, 'findelkind', t), 1) * 1.3 },
  { id: 'kroete', text: 'mit der Schildkröte', score: (s, c, t) => (n(c, 'schildkroete', t) ? 1.35 : 0) },
  { id: 'huhn', text: 'mit dem klugen Huhn', score: (s, c, t) => (n(c, 'huhn', t) ? 1.25 : 0) },
];

const nickText = (state, id) => { const e = EPITHETS.find((o) => o.id === id); return !e ? '' : typeof e.text === 'string' ? e.text : e.text[state.epoch]; };

// Beiname eines Kults, z. B. „mit den vollen Scheunen", oder '' solange nichts auffällt. Passt hinter jeden Namen.
export const epithet = (state, cid) => nickText(state, state.tale?.names[cid]?.id);

// Selten neu vergeben: frühestens nach nameHold, und nur, wenn der neue Name deutlich besser passt.
export function tickEpithets(state) {
  const tale = taleOf(state);
  if (state.time < tale.nameAt) return;
  tale.nameAt = state.time + TALE.nameEvery;
  for (const c of state.cults) {
    if (!c.alive) continue;
    const now = tale.names[c.id];
    if (now && state.time - now.t < TALE.nameHold) continue;
    let best = null, bv = 0, cur = 0;
    for (const e of EPITHETS) {
      const v = e.score(state, c, tale);
      if (v > bv) { bv = v; best = e.id; }
      if (e.id === now?.id) cur = v;
    }
    if (!best || best === now?.id || bv < cur * TALE.nameLead) continue;
    tale.names[c.id] = { id: best, t: state.time };
    state.fx.push({ type: 'epithet', cid: c.id, text: nickText(state, best), name: `${c.leaderName} ${nickText(state, best)}` });
  }
}

// ---------- Auswahl ohne Wiederholung ----------

// Texte, die länger als TALE.repeat her sind, dürfen wieder fallen.
export function prune(state) {
  const { used } = taleOf(state);
  for (const id in used) if (state.time - used[id] >= TALE.repeat) delete used[id];
}

// Zufälliger Eintrag, der in letzter Zeit nicht dran war; null, wenn alle verbraucht sind.
export function pickFresh(state, list, idOf) {
  const tale = taleOf(state), open = list.filter((o) => tale.used[idOf(o)] === undefined);
  if (!open.length) return null;
  const o = pick(tale, open);
  tale.used[idOf(o)] = state.time;
  return o;
}
