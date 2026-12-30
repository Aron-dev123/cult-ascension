// Ereignisse: Welt, Orte und Entscheidungen. Texte in data/events.js, Zahlen in config.js.
//
// Das nächste Ereignis steht schon fest (state.next), damit Schaden sich ankündigen kann.
// state.forecast zeigt es, sobald es sichtbar sein darf.
import { EVENTS, EVENT_WEIGHTS, SCENE, COMMANDMENT, DISCIPLE, WORLD } from './config.js';
import { EVENT_NAME, DECISION_TEXT } from './data/events.js';
import { PERSONALITIES } from './data/personalities.js';
import { terrainAt, T } from './world.js';
import { rand, range, pick } from './rng.js';
import { logMsg, addFollowers, addFaith, addFaithEverywhere, unaffiliated, dominantCult } from './state.js';
import { ask, OUTCOMES } from './decisions.js';
import { hasBlessing } from './meta.js';
import { hasCommandment, stealFactor } from './doctrine.js';
import { hasAide, aidePower } from './disciples.js';
import { hasDone, coverage } from './buildings.js';
import { inPreachRange } from './actions.js';
import { tournament, addFavour, updateCharter, addScandal } from './epochrules.js';
import { variants, eventTexts, noteChoice } from './rumors.js';

const HARMFUL = ['plague', 'duerre', 'aufstand', 'wolfswinter'];
const EPOCH_EVENT = { stamm: 'wolfswinter', mittel: 'turnier', neu: 'trend' };
const EPOCH_SCENE = { stamm: 'stammesrat', mittel: 'ratsherr', neu: 'talkshow' };
const COMMON_SCENES = ['findelkind', 'streit', 'falscher', 'fluechtlinge', 'ueberlaeufer', 'traum'];

export const scenesOf = (epoch) => [...COMMON_SCENES, EPOCH_SCENE[epoch]];
export const eventsOf = (epoch) => ['plague', 'fest', 'pilger', 'komet', 'duerre', 'finsternis', 'fund', 'aufstand', EPOCH_EVENT[epoch]];

// ---------- Planung und Vorhersage ----------

function drawKind(state) {
  const total = Object.values(EVENT_WEIGHTS).reduce((a, b) => a + b, 0);
  let r = rand(state) * total, group = 'fest';
  for (const g in EVENT_WEIGHTS) { r -= EVENT_WEIGHTS[g]; if (r <= 0) { group = g; break; } }
  if (group === 'epoche') return EPOCH_EVENT[state.epoch];
  return group === 'wahl' ? pick(state, scenesOf(state.epoch)) : group;
}

export function scheduleNext(state) {
  const gap = range(state, EVENTS.minGap, EVENTS.maxGap) * (state.omens.includes('unruhe') ? EVENTS.unrest : 1);
  const at = state.next ? state.time + gap : Math.max(EVENTS.first, gap);
  let kind = drawKind(state);
  if (kind === state.next?.kind) kind = drawKind(state);   // selten zweimal dasselbe hintereinander
  state.next = { kind, at, sid: null, x: null, y: null, ready: false };
}

// Wie viele Sekunden vorher darf der Spieler es sehen?
function lead(state, kind) {
  const me = state.cults[0];
  let t = HARMFUL.includes(kind) ? EVENTS.warn : 0;
  if (hasBlessing(me, 'deuter')) t += EVENTS.deuter;
  if (kind === 'fund' && hasAide(me, 'haendler')) t += DISCIPLE.haendler.early;
  return t;
}

// Ort des Ereignisses festlegen, kurz bevor es sichtbar wird
function prepare(state) {
  const n = state.next;
  n.ready = true;
  let s = null;
  if (n.kind === 'plague') s = pick(state, state.settlements.filter((o) => o.pop > 30 && o.plague <= 0)) || null;
  else if (n.kind === 'fest') s = pick(state, state.settlements);
  else if (n.kind === 'aufstand') s = riotPlace(state);
  else if (n.kind === 'fund') Object.assign(n, landSpot(state));
  if (!s && (n.kind === 'plague' || n.kind === 'aufstand')) { n.kind = 'pilger'; return; }
  if (s) { n.sid = s.id; n.x = s.x; n.y = s.y; }
}

function landSpot(state) {
  const m = WORLD.edgeMargin;
  for (let i = 0; i < 40; i++) {
    const x = range(state, m, WORLD.size - m), y = range(state, m, WORLD.size - m);
    if (terrainAt(state.seed, x, y) !== T.WATER) return { x, y };
  }
  return { x: state.kraftorte[0].x, y: state.kraftorte[0].y };
}

// Größter Ort, dessen stärkste Gemeinde kaum noch glaubt
function riotPlace(state) {
  return state.settlements
    .filter((s) => { const c = dominantCult(s); return c !== null && s.f[c] >= 5 && s.faith[c] < EVENTS.riotFaith && !s.riot; })
    .sort((a, b) => b.pop - a.pop)[0] || null;
}

export function tickEvents(state, dt) {
  for (const s of state.settlements) { tickPlague(state, s, dt); tickRiot(state, s); }
  if (state.spot && state.time >= state.spot.until) state.spot = null;
  if (!state.next) scheduleNext(state);
  const n = state.next;
  const seen = lead(state, n.kind);
  if (!n.ready && state.time >= n.at - seen) prepare(state);
  if (n.ready && !state.forecast && state.time < n.at && lead(state, n.kind) > 0) {
    state.forecast = { kind: n.kind, name: EVENT_NAME[n.kind], at: n.at, sid: n.sid, x: n.x, y: n.y };
    if (HARMFUL.includes(n.kind)) logMsg(state, `Vorzeichen: ${EVENT_NAME[n.kind]}${n.sid !== null ? ` in ${state.settlements[n.sid].name}` : ''} in ${Math.ceil(n.at - state.time)} s.`, 'warn');
  }
  if (state.time < n.at) return;
  state.forecast = null;
  scheduleNext(state);
  fire(state, n.kind, n);
}

// ---------- Welt und Orte ----------

const happen = (state, kind, text, tone = 'info', at = {}) => {
  logMsg(state, text, tone);
  state.fx.push({ type: 'event', kind, ...at });
};

const WORLD_EVENT = {
  plague(state, tx, s) {
    s ||= pick(state, state.settlements.filter((o) => o.pop > 30 && o.plague <= 0));
    if (!s) return;
    if (plagueProof(state, s)) { happen(state, 'fest', `${s.name} bleibt von der Seuche verschont. Gute Pflege!`, 'good', { x: s.x, y: s.y }); return; }
    s.plague = EVENTS.plagueDuration;
    happen(state, 'plague', tx.plague(s.name), 'warn', { x: s.x, y: s.y });
  },
  fest(state, tx, s) {
    s ||= pick(state, state.settlements);
    for (const c in s.faith) addFaith(s, c, 20);
    for (const c in s.fatigue) s.fatigue[c] = 0;
    // Nur Schmuck: Ohne Gastgeber (feastBy) wirkt das Fest nicht weiter. Ein laufendes Kultfest bleibt bestehen.
    if (!(s.feast > state.time)) { s.feast = state.time + EVENTS.festTime; s.feastBy = null; }
    happen(state, 'fest', tx.fest(s.name), 'info', { x: s.x, y: s.y });
  },
  pilger(state, tx) {
    const from = pick(state, state.settlements);
    for (let i = 0; i < 6; i++) newWanderer(state, from, pick(state, state.settlements), null, 'pilger');
    happen(state, 'pilger', tx.pilger);
  },
  // Aufgestiegene profitieren, Unbekannte verlieren an Glaubwürdigkeit
  komet(state, tx) {
    for (const s of state.settlements) for (const c in s.faith) addFaith(s, c, state.cults[c].tier >= 1 ? 8 : -8);
    happen(state, 'komet', tx.komet);
  },
  duerre(state, tx) {
    for (const c of state.cults) if (!hasDone(state, c.id, 'speicher')) c.offerings *= 1 - EVENTS.drought;
    state.drought = { from: state.time, until: state.time + EVENTS.droughtTime };
    const safe = hasDone(state, 0, 'speicher');
    happen(state, 'duerre', tx.duerre + (safe ? ' Deine Speicher sind voll.' : ''), safe ? 'info' : 'warn');
  },
  finsternis(state, tx) {
    state.eclipseFrom = state.time;
    state.eclipse = state.time + EVENTS.eclipse;
    state.fx.push({ type: 'eclipse', until: state.eclipse });
    happen(state, 'finsternis', tx.finsternis);
  },
  fund(state, tx, s, n) {
    const { x, y } = n?.x != null ? n : landSpot(state);
    state.spot = { x, y, kind: rand(state) < 0.5 ? 'gaben' : 'einfluss', until: state.time + EVENTS.spotTime };
    state.fx.push({ type: 'spot', kind: state.spot.kind, x, y });
    happen(state, 'fund', tx.fund, 'info', { x, y });
  },
  aufstand(state, tx, s) {
    s ||= riotPlace(state);
    if (!s) return;
    s.riot = state.time + EVENTS.riotTime;
    s.riotCid = dominantCult(s);
    const mine = s.riotCid === 0;
    happen(state, 'aufstand', tx.aufstand(s.name) + (mine ? ` Geh in ${EVENTS.riotTime} s hin, sonst verlierst du dort jeden Fünften!` : ''), mine ? 'bad' : 'info', { x: s.x, y: s.y });
  },
  wolfswinter(state, tx) { state.winter = state.time + EVENTS.winterTime; happen(state, 'wolfswinter', tx.wolfswinter, 'warn'); },
  turnier(state, tx) { happen(state, 'turnier', tx.turnier); tournament(state); },
  trend(state, tx) { state.trend = state.time + EVENTS.trendTime; happen(state, 'trend', tx.trend, 'good'); },
};

// Ereignis sofort auslösen (auch für Tests). n: vorbereiteter Ort {sid, x, y}
export function fire(state, kind, n = null) {
  if (WORLD_EVENT[kind]) WORLD_EVENT[kind](state, eventTexts(state), n?.sid != null ? state.settlements[n.sid] : null, n);
  else if (SCENES[kind]) fireScene(state, kind);
}

function newWanderer(state, from, to, cid, kind, n = 1) {
  state.wanderers.push({ id: state.nextId++, x: from.x + range(state, -40, 40), y: from.y + range(state, -40, 40), cid, target: to.id, face: 1, kind, n, inn: null });
}

// Heilhaus in Reichweite oder ein Heiler am Ort halten Seuchen fern
export function plagueProof(state, s) {
  const cov = coverage(state, s)[s.id];
  return Object.values(cov).some((c) => c.heilhaus > 0) || state.cults.some((c) => c.alive && aidePower(state, c, s.id, 'heiler') > 0);
}

function tickPlague(state, s, dt) {
  if (s.plague <= 0) return;
  const top = dominantCult(s);
  const healer = top !== null && hasCommandment(state.cults[top], 'heilen');
  s.plague = Math.max(0, s.plague - dt * (healer ? COMMANDMENT.healTime : 1));
  // Verlust trifft alle Gruppen anteilig
  const k = EVENTS.plagueLoss * dt;
  for (const c in s.f) s.f[c] *= 1 - k;
  s.pop *= 1 - k;
  for (const c in s.faith) addFaith(s, c, -EVENTS.plagueFaith * dt);
  if (s.plague > 0) return;
  if (healer) s.pop *= 1 + COMMANDMENT.healPop;
}

// Aufstand: Kommt der Anführer der stärksten Gemeinde rechtzeitig, beruhigt sich alles.
function tickRiot(state, s) {
  if (!s.riot) return;
  const c = state.cults[s.riotCid], L = c.leader;
  const calm = c.alive && L.dead <= 0 && inPreachRange(L, s);
  if (!calm && state.time < s.riot) return;
  s.riot = 0;
  s.riotCid = null;
  if (calm) {
    addFaith(s, c.id, EVENTS.riotCalm);
    if (c.isPlayer) logMsg(state, variants('ruhe', state, { s: s.name }), 'good');
  } else if (s.f[c.id]) {
    s.f[c.id] *= 1 - EVENTS.riotLoss;
    if (c.isPlayer) logMsg(state, variants('aufruhr', state, { s: s.name }), 'bad');
  }
}

// Fundort: Wer zuerst da ist, bekommt ihn. Läuft in jedem Schritt.
export function tickSpot(state) {
  const p = state.spot;
  if (!p) return;
  for (const c of state.cults) {
    if (!c.alive || c.leader.dead > 0 || Math.hypot(c.leader.x - p.x, c.leader.y - p.y) > EVENTS.spotRange) continue;
    const n = p.kind === 'gaben' ? EVENTS.spotOfferings : EVENTS.spotInfluence;
    if (p.kind === 'gaben') c.offerings += n; else c.influence += n;
    state.spot = null;
    state.fx.push({ type: 'spotTaken', cid: c.id, kind: p.kind, n, x: p.x, y: p.y });
    logMsg(state, variants(c.isPlayer ? 'fundDu' : 'fundAndere', state, { n, was: p.kind === 'gaben' ? 'Opfergaben' : 'Einfluss', wer: c.leaderName }), c.isPlayer ? 'good' : 'info');
    return;
  }
}

// ---------- Entscheidungen ----------
// Jede Szene liefert Titel, Ort und Möglichkeiten: { id, label, hint, cost?, mood, waage?, run }
// mood ('mild' | 'hart' | 'schlau') passt zur Persönlichkeit der KI; die Möglichkeit ohne
// Kosten ist die vorsichtige Wahl. waage: nur für die Lehre der Waage sichtbar.

const pc = (v) => `${Math.round(v * 100)} %`;

const biggest = (state, c, n = 1) => state.settlements.filter((s) => (s.f[c.id] || 0) >= 1).sort((a, b) => b.f[c.id] - a.f[c.id]).slice(0, n);

function win(state, c, s, share) {
  const n = unaffiliated(s) * share;
  addFollowers(s, c.id, n);
  c.stats.converted += n;
  if (n >= 0.5) state.fx.push({ type: 'convert', x: s.x, y: s.y, cid: c.id, n });
}

const winBig = (state, c, places, share) => { for (const s of biggest(state, c, places)) win(state, c, s, share); };

function refugees(state, c, s, people) {
  for (let i = 0; i < people; i++) newWanderer(state, { x: s.x + range(state, -120, 120), y: s.y + 130 }, s, c.id, 'fluechtling');
}

const SCENES = {
  findelkind: { title: 'Findelkind', options: (state, c, s, q = SCENE.findelkind) => [
    { id: 'aufnehmen', label: 'Aufnehmen', hint: `Glaube in ${s.name} +${q.faith}`, cost: { offerings: q.offerings }, mood: 'mild', run: () => addFaith(s, c.id, q.faith) },
    { id: 'weitergeben', label: 'Bei Nachbarn abgeben', hint: `Glaube in ${s.name} −${q.refuse}`, mood: 'hart', run: () => addFaith(s, c.id, -q.refuse) },
    { id: 'dorf', label: 'Das ganze Dorf erzieht es', hint: `Glaube +${q.waage.faith}, Einfluss +${q.waage.influence}`, cost: { offerings: q.waage.offerings }, waage: true, mood: 'schlau', run: () => { addFaith(s, c.id, q.waage.faith); c.influence += q.waage.influence; } },
  ] },
  streit: { title: 'Streit', options: (state, c, s, q = SCENE.streit) => [
    { id: 'schlichten', label: 'Schlichten', hint: `Glaube in ${s.name} +${q.faith}`, cost: { influence: q.influence }, mood: 'mild', run: () => addFaith(s, c.id, q.faith) },
    { id: 'urteilen', label: 'Einer Seite recht geben', hint: `Bekehrt ${pc(q.win)} der Ungebundenen, Glaube −${q.lose}`, mood: 'hart', run: () => { win(state, c, s, q.win); addFaith(s, c.id, -q.lose); } },
    { id: 'vergleich', label: 'Ein Vergleich', hint: `Bekehrt ${pc(q.waage.win)}, Glaube +${q.waage.faith}`, waage: true, mood: 'schlau', run: () => { win(state, c, s, q.waage.win); addFaith(s, c.id, q.waage.faith); } },
  ] },
  falscher: { title: 'Falscher Prophet', options: (state, c, s, q = SCENE.falscher) => [
    { id: 'entlarven', label: 'Öffentlich entlarven', hint: `Bekehrt ${pc(q.win)} der Ungebundenen, Glaube +${q.faith}`, cost: { influence: q.influence }, mood: 'hart', run: () => { win(state, c, s, q.win); addFaith(s, c.id, q.faith); } },
    { id: 'dulden', label: 'Reden lassen', hint: `Er wirbt ${pc(q.dulden)} für dich, aber Glaube −${q.lose}`, mood: 'mild', run: () => { win(state, c, s, q.dulden); addFaith(s, c.id, -q.lose); } },
    { id: 'anstellen', label: 'Anstellen', hint: `Er wirbt ${pc(q.waage.win)} für dich, ohne Ärger`, cost: { offerings: q.waage.offerings }, waage: true, mood: 'schlau', run: () => win(state, c, s, q.waage.win) },
  ] },
  fluechtlinge: { title: 'Flüchtlinge', options: (state, c, s, q = SCENE.fluechtlinge) => [
    { id: 'aufnehmen', label: 'Aufnehmen', hint: `${q.people} neue Anhänger ziehen nach ${s.name}`, cost: { offerings: q.offerings }, mood: 'mild', run: () => refugees(state, c, s, q.people) },
    { id: 'abweisen', label: 'Weiterschicken', hint: `Glaube in ${s.name} −${q.refuse}`, mood: 'hart', run: () => addFaith(s, c.id, -q.refuse) },
    { id: 'verteilen', label: 'Auf Nachbarn verteilen', hint: `${q.waage.people} neue Anhänger`, cost: { offerings: q.waage.offerings }, waage: true, mood: 'schlau', run: () => refugees(state, c, s, q.waage.people) },
  ] },
  ueberlaeufer: { title: 'Überläufer', rival: true, options: (state, c, s, q = SCENE.ueberlaeufer, r) => [
    { id: 'aufnehmen', label: 'Aufnehmen und ausfragen', hint: `Bis zu ${pc(q.take)} der Anhänger von ${r.leaderName} laufen über, ${r.leaderName} grollt dir`, mood: 'hart', run: () => {
      for (const o of state.settlements) {
        const n = (o.f[r.id] || 0) * q.take * stealFactor(state, o, r.id, c.id);
        if (n > 0) { o.f[r.id] -= n; addFollowers(o, c.id, n); }
      }
      if (r.ai) r.ai.grudge = c.id;
    } },
    { id: 'heimschicken', label: 'Höflich heimschicken', hint: `Man spricht über deinen Anstand: Einfluss +${q.influence}`, mood: 'mild', run: () => { c.influence += q.influence; } },
    { id: 'spitzel', label: 'Mit Auftrag zurückschicken', hint: `Du siehst ${q.waage.spy / 60} Minuten lang, was ${r.leaderName} vorhat, Einfluss +${q.waage.influence}`, waage: true, mood: 'schlau', run: () => { c.influence += q.waage.influence; (c.spies ||= {})[r.id] = state.time + q.waage.spy; } },
  ] },
  traum: { title: 'Ein Traum', options: (state, c, s, q = SCENE.traum) => [
    { id: 'macht', label: '„Er kündet von meiner Macht."', hint: `Einfluss +${q.influence}, Glaube überall −${q.doubt}`, mood: 'hart', run: () => { c.influence += q.influence; addFaithEverywhere(state, c.id, -q.doubt); } },
    { id: 'trost', label: '„Er kündet von Trost."', hint: `Glaube überall +${q.faith}`, mood: 'mild', run: () => addFaithEverywhere(state, c.id, q.faith) },
    { id: 'beides', label: '„Von beidem. Träume sind so."', hint: `Einfluss +${q.waage.influence}, Glaube überall +${q.waage.faith}`, waage: true, mood: 'schlau', run: () => { c.influence += q.waage.influence; addFaithEverywhere(state, c.id, q.waage.faith); } },
  ] },
  stammesrat: { title: 'Der Stammesrat', options: (state, c, s, q = SCENE.rat) => [
    { id: 'teilen', label: 'Vorräte teilen', hint: `Bekehrt ${pc(q.win)} der Ungebundenen in deinen ${q.places} größten Orten`, cost: { offerings: q.offerings }, mood: 'mild', run: () => winBig(state, c, q.places, q.win) },
    { id: 'schweigen', label: 'Drei Tage zurückschweigen', hint: `Glaube in ${s.name} −${q.refuse}`, mood: 'hart', run: () => addFaith(s, c.id, -q.refuse) },
    { id: 'tauschen', label: 'Geschichten gegen Korn', hint: `Bekehrt ${pc(q.waage.win)} in deinen ${q.places} größten Orten`, cost: { offerings: q.waage.offerings }, waage: true, mood: 'schlau', run: () => winBig(state, c, q.places, q.waage.win) },
  ] },
  ratsherr: { title: 'Der Ratsherr', lord: true, options: (state, c, s, q = SCENE.ratsherr) => {
    const favour = (d) => { addFavour(s.lord, c.id, d); updateCharter(state, s); };
    return [
      { id: 'zahlen', label: 'Die „Gebühr" zahlen', hint: `Gunst bei ${s.lord.name} +${q.favour}`, cost: { offerings: q.offerings }, mood: 'mild', run: () => favour(q.favour) },
      { id: 'ablehnen', label: 'Empört ablehnen', hint: `Gunst bei ${s.lord.name} −${q.refuse}`, mood: 'hart', run: () => favour(-q.refuse) },
      { id: 'gefallen', label: 'Einen Gefallen anbieten', hint: `Gunst bei ${s.lord.name} +${q.waage.favour}`, cost: { influence: q.waage.influence }, waage: true, mood: 'schlau', run: () => favour(q.waage.favour) },
    ];
  } },
  talkshow: { title: 'Die Talkshow', options: (state, c, s, q = SCENE.talkshow) => [
    { id: 'auftreten', label: 'Aufs Sofa setzen', hint: `Bekehrt ${pc(q.win)} der Ungebundenen in deinen ${q.places} größten Orten, Skandal +${q.scandal}`, mood: 'hart', run: () => { winBig(state, c, q.places, q.win); addScandal(state, c.id, q.scandal); } },
    { id: 'absagen', label: 'Absagen (Migräne)', hint: `Skandal −${q.calm}`, mood: 'mild', run: () => { c.scandal = Math.max(0, c.scandal - q.calm); } },
    { id: 'schriftlich', label: 'Schriftlich antworten', hint: `Bekehrt ${pc(q.waage.win)}, Skandal +${q.waage.scandal}`, waage: true, mood: 'schlau', run: () => { winBig(state, c, q.places, q.waage.win); addScandal(state, c.id, q.waage.scandal); } },
  ] },
};

const CAUTIOUS = { findelkind: 'weitergeben', streit: 'urteilen', falscher: 'dulden', fluechtlinge: 'abweisen', ueberlaeufer: 'heimschicken', traum: 'trost', stammesrat: 'schweigen', ratsherr: 'ablehnen', talkshow: 'absagen' };

const canPay = (c, cost) => (c.offerings >= (cost?.offerings || 0)) && (c.influence >= (cost?.influence || 0));

// Szene für einen Kult aufstellen: Ort und Gegenüber auslosen. null = passt gerade nicht.
function stage(state, c, kind) {
  if (state.time < EVENTS.decisionFrom || c.followers < EVENTS.decisionFollowers || c.leader.dead > 0) return null;
  const scene = SCENES[kind];
  const s = scene.lord
    ? state.settlements.filter((o) => o.lord).sort((a, b) => (b.lord.favour[c.id] || 0) - (a.lord.favour[c.id] || 0) || a.id - b.id)[0]
    : pick(state, biggest(state, c, 4));
  const r = scene.rival ? pick(state, state.cults.filter((o) => o.alive && o !== c && o.followers >= 5)) : null;
  if (!s || (scene.rival && !r)) return null;
  return { sid: s.id, rid: r?.id ?? null };
}

function optionsOf(state, cid, kind, data) {
  const c = state.cults[cid];
  return SCENES[kind].options(state, c, state.settlements[data.sid], undefined, data.rid !== null ? state.cults[data.rid] : null)
    .filter((o) => !o.waage || c.doctrine === 'waage');
}

const costText = (cost) => (cost ? `Kostet ${[cost.offerings && `${cost.offerings} Opfergaben`, cost.influence && `${cost.influence} Einfluss`].filter(Boolean).join(' und ')}. ` : '');

// Eine Szene betrifft alle Kulte: Der Spieler entscheidet selbst, die KI sofort nach ihrem Wesen.
function fireScene(state, kind) {
  for (const c of state.cults) {
    if (!c.alive) continue;
    const data = stage(state, c, kind);
    if (!data) continue;
    const options = optionsOf(state, c.id, kind, data);
    if (!c.isPlayer) {
      const mood = PERSONALITIES[c.personality].mood;
      const o = options.find((q) => q.mood === mood && canPay(c, q.cost)) || options.find((q) => q.id === CAUTIOUS[kind]);
      resolve(state, c.id, kind, data, o.id);
      continue;
    }
    const text = DECISION_TEXT[kind][state.epoch].replace('{s}', state.settlements[data.sid].name).replace('{r}', data.rid !== null ? state.cults[data.rid].leaderName : '');
    ask(state, {
      kind, title: SCENES[kind].title, text, sid: data.sid, data, fallback: CAUTIOUS[kind],
      options: options.map((o) => ({ id: o.id, label: o.label, hint: costText(o.cost) + o.hint, cost: o.cost || null, ok: canPay(c, o.cost) })),
    });
  }
}

function resolve(state, cid, kind, data, optionId) {
  const c = state.cults[cid];
  if (data.rid !== null && !state.cults[data.rid].alive) return;   // das Gegenüber gibt es nicht mehr
  const o = optionsOf(state, cid, kind, data).find((q) => q.id === optionId);
  if (!o || !canPay(c, o.cost)) return;
  c.offerings -= o.cost?.offerings || 0;
  c.influence -= o.cost?.influence || 0;
  o.run();
  noteChoice(state, cid, kind, optionId, data.sid);
}

for (const kind in SCENES) OUTCOMES[kind] = (state, cid, d, optionId) => resolve(state, cid, kind, d.data, optionId);
