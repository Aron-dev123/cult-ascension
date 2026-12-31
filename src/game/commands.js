// Was Knöpfe und Tasten auslösen. Jeder Eintrag: (g, data) => void. g ist das Spiel aus main.js.
import { DIPLO, POWERS, META } from '../core/config.js';
import { EPOCHS } from '../core/data/epochs.js';
import { nearest, PLAYER } from '../core/state.js';
import { commandMove, commandPreach, canPreach } from '../core/actions.js';
import { build, upgrade, canBuild, buildCost, dealFor, siteInfo, reach, isUnlocked } from '../core/buildings.js';
import { usePower, canUse, aim, POWER_IDS } from '../core/powers.js';
import { roadPoint } from '../core/world.js';
import { startRise } from '../core/rise.js';
import { proposePact, makePact, renouncePact } from '../core/diplomacy.js';
import { startDuel, duelMove, finishDuel, declineChallenge, canChallenge } from '../core/duel.js';
import { lightFire, giveGift, broadcast } from '../core/epochrules.js';
import { holdFeast } from '../core/doctrine.js';
import { setHeart } from '../core/network.js';
import { sendDisciple } from '../core/disciples.js';
import { choose } from '../core/decisions.js';
import { buyBlessing, equipBlessing, unequipBlessing, unlockedDoctrines } from '../core/meta.js';
import { duelPreview, clashTime } from '../ui/duelui.js';
import { dismissHint } from '../ui/tutorial.js';
import { savePrefs, buzz } from '../ui/prefs.js';
import { rollSigil, rollNames, saveDraft, loadDraft } from '../ui/founding.js';

const num = (v) => (v === undefined ? null : +v);

export function clearSelection(ui) { Object.assign(ui, { selected: null, selBuilding: null, selLeader: null, sheet: null, build: null, target: null, send: null, pickFor: null }); ui.open.clear(); }
const openSheet = (g, name) => { const was = g.ui.sheet === name; clearSelection(g.ui); if (!was) { g.ui.sheet = name; g.sound.play('page'); } };
const fail = (g, r) => { if (r.ok) return false; g.say(r.reason, 'bad'); g.sound.play('error'); return true; };

export function preachAt(g, sid) {
  const c = canPreach(g.state, PLAYER, sid);
  if (g.state.cults[PLAYER].leader.dead > 0) g.say('Du kehrst erst zurück, dann kannst du predigen.', 'warn');
  else if (!fail(g, c) && commandPreach(g.state, PLAYER, sid)) g.sound.play('press');
}

// Ein brauchbarer Bauplatz als Vorschlag, damit „Hier bauen" sofort geht
function goodSpot(g, type) {
  const { state, ui } = g, L = state.cults[PLAYER].leader;
  if (type === 'thron') {
    const k = [...state.kraftorte].sort((a, b) => Math.hypot(a.x - L.x, a.y - L.y) - Math.hypot(b.x - L.x, b.y - L.y));
    return k.find((o) => canBuild(state, PLAYER, 'thron', o.x, o.y).ok) || k[0];
  }
  const s = ui.selected !== null ? state.settlements[ui.selected] : nearest(state.settlements.filter((o) => (o.f[0] || 0) >= 1), L);
  if (!s) return L;
  // Reicht es nur mit Nachlass (eigene Ruine, Baumeister), dann gleich dorthin
  const deal = dealFor(state, PLAYER, type); if (deal && state.cults[PLAYER].offerings < buildCost(state, PLAYER, type) && canBuild(state, PLAYER, type, deal.x, deal.y).ok) return { x: deal.x, y: deal.y };
  let best = null, top = -1;
  for (const r of [84, 112, 150]) for (let a = 0; a < 6.2; a += 0.52) {
    const x = s.x + Math.cos(a + 0.6) * r, y = s.y + Math.sin(a + 0.6) * r, i = siteInfo(state, x, y, PLAYER);
    if (!i.ok) continue;
    const v = reach(state, { type, x, y, level: 0, kraft: i.kraft, hill: i.hill }).reduce((m, h) => m + h.w * ((h.s.f[0] || 0) + 4), 0);
    if (v > top) { top = v; best = { x, y }; }
  }
  return best || s;
}

// Wunder: „vision" wirkt sofort, alle anderen brauchen ein Ziel. Vorgeschlagen wird das nächste gültige.
export function cast(g, id, at = null) {
  const { state, ui } = g, u = canUse(state, PLAYER, id);
  if (fail(g, u)) return;
  if (id === 'vision') { usePower(state, PLAYER, id); clearSelection(ui); g.cam.follow = true; return; }
  const L = state.cults[PLAYER].leader, list = at ? [at] : id === 'wegbruch' ? state.roads.map((r) => roadPoint(r, 0.5)) : id === 'zorn' ? [...state.buildings.filter((b) => b.cid !== PLAYER), ...state.settlements] : [...state.settlements];
  if (ui.selected !== null && !at) list.unshift(state.settlements[ui.selected]);
  const first = list[0] === state.settlements[ui.selected] && aim(state, PLAYER, id, list[0].x, list[0].y).ok ? list[0] : null;
  const p = first || list.filter((o) => aim(state, PLAYER, id, o.x, o.y).ok).sort((a, b) => Math.hypot(a.x - L.x, a.y - L.y) - Math.hypot(b.x - L.x, b.y - L.y))[0] || { x: L.x, y: L.y - Math.min(200, POWERS[id].range * 0.5) };
  clearSelection(ui);
  ui.target = { id, x: p.x, y: p.y };
  g.focus(p.x, p.y);
}

function founding(g, step) { g.draft ||= loadDraft(); g.step = step; g.showFounding(); }
const redraft = (fn) => (g, d) => { fn(g.draft, d, g); saveDraft(g.draft); g.sound.play('tap'); g.showFounding(); };

function duelStep(g, move) {
  const r = duelMove(g.state, move);
  if (fail(g, r)) return;
  g.persist();
  if (r.divine || r.otherDivine) g.sound.play('goettlich');
  if (r.result !== 'bereit') { g.sound.play(r.result === 'sieg' ? 'hit' : r.result === 'niederlage' ? 'hurt' : 'clash'); buzz(g.prefs, r.result === 'niederlage' ? 110 : 45); }
  g.showDuel(true);
  clearTimeout(g.duelT); g.duelT = setTimeout(() => { if (g.state.duel) g.showDuel(false); }, clashTime(g.state.duel));
}

export const COMMANDS = {
  // Leiste und Kopf
  blocked: (g, d) => { g.say(d.why.endsWith('.') ? d.why : `${d.why}.`, 'warn'); g.sound.play('error'); },
  me: (g) => { openSheet(g, 'me'); if (g.ui.sheet) { g.cam.follow = true; g.ui.fresh.me.clear(); } },
  center: (g) => { g.cam.follow = true; g.glide = null; },
  preach: (g) => {
    const L = g.state.cults[PLAYER].leader, s = g.ui.selected !== null ? g.state.settlements[g.ui.selected] : nearest(g.state.settlements, L);
    clearSelection(g.ui); g.ui.selected = s.id; preachAt(g, s.id);
  },
  build: (g) => openSheet(g, 'build'),
  powers: (g) => openSheet(g, 'powers'),
  cults: (g) => openSheet(g, 'cults'),
  res: (g, d) => { g.hud.toggleNote(g.state, d.what); g.sound.play('tap'); },
  speed: (g) => { const u = g.ui; if (u.paused) { u.paused = false; u.speed = 1; } else if (u.speed < 3) u.speed++; else u.paused = true; g.sound.play('tick'); },
  toggle: (g, d) => { const o = g.ui.open; if (o.has(d.id)) o.delete(d.id); else o.add(d.id); g.sound.play('tap'); },
  'close-panel': (g) => { clearSelection(g.ui); g.ui.fresh.buildings.clear(); g.ui.fresh.powers.clear(); },
  goto: (g, d) => { g.focus(+d.x, +d.y); g.sound.play('tap'); },
  'coach-x': (g) => { if (dismissHint(g.state, g.test ? null : g.prefs.learned)) g.say('Hinweis weggelegt. Alle abschalten kannst du unter Menü, Optionen.', 'info', 'tipps'); savePrefs(g.prefs); g.sound.play('page'); },
  'coach-go': (g) => { const t = g.coach.tip; if (t?.at && !g.coach.el) g.focus(t.at.x, t.at.y); },

  // Ort
  'preach-here': (g, d) => preachAt(g, +d.sid),
  fire: (g, d) => fail(g, lightFire(g.state, PLAYER, +d.sid)),
  gift: (g, d) => fail(g, giveGift(g.state, PLAYER, +d.sid)),
  broadcast: (g, d) => fail(g, broadcast(g.state, PLAYER, +d.sid)),
  feast: (g, d) => fail(g, holdFeast(g.state, PLAYER, +d.sid)),
  heart: (g, d) => { if (!fail(g, setHeart(g.state, PLAYER, +d.sid))) { g.say(`${g.state.settlements[+d.sid].name} ist jetzt dein Herzort.`, 'good', 'herz'); g.sound.play('netlink'); } },

  // Jünger
  'send-pick': (g, d) => { const free = g.state.cults[PLAYER].disciples.filter((o) => o.sid !== +d.sid); if (free.length === 1) COMMANDS.send(g, { did: free[0].id, sid: d.sid }); else g.ui.pickFor = +d.sid; },
  'send-back': (g) => { g.ui.pickFor = null; },
  'send-start': (g, d) => { clearSelection(g.ui); g.ui.send = +d.did; },
  'send-cancel': (g) => clearSelection(g.ui),
  'send-home': (g, d) => { sendDisciple(g.state, PLAYER, +d.did, null); clearSelection(g.ui); },
  send: (g, d) => {
    const dis = g.state.cults[PLAYER].disciples.find((o) => o.id === +d.did), to = num(d.sid);
    if (!dis || fail(g, sendDisciple(g.state, PLAYER, dis.id, to))) return;
    g.say(`${dis.name} bricht auf ${g.state.settlements[to] ? `nach ${g.state.settlements[to].name}` : 'zu deinem Thron'}.`, 'good', dis.trait); g.ui.pickFor = null; g.ui.send = null;
  },
  'throne-guard': (g, d) => { const me = g.state.cults[PLAYER], best = me.disciples.find((o) => o.trait === 'waechter') || me.disciples.find((o) => o.sid === null) || me.disciples[0]; if (best) COMMANDS.send(g, { did: best.id, sid: d.id }); },

  // Bauen
  'build-pick': (g, d) => {
    const p = goodSpot(g, d.type);
    g.ui.fresh.buildings.delete(d.type); clearSelection(g.ui); g.ui.build = { type: d.type, x: p.x, y: p.y }; g.focus(p.x, p.y); g.sound.play('page');
  },
  'build-cancel': (g) => { g.ui.build = null; g.ui.sheet = 'build'; },
  'build-confirm': (g) => {
    const b = g.ui.build, made = build(g.state, PLAYER, b.type, b.x, b.y);
    if (!made) { fail(g, canBuild(g.state, PLAYER, b.type, b.x, b.y)); return; }
    clearSelection(g.ui); g.ui.selBuilding = made.id; buzz(g.prefs, 20);
    if (b.type === 'thron') g.say('Dein Thron wächst. Geh hin und beginne die Erhebung.', 'good', 'thron');
  },
  upgrade: (g, d) => { const b = g.state.buildings.find((o) => o.id === +d.id); if (b && upgrade(g.state, PLAYER, b)) g.say(`${EPOCHS[g.state.epoch].upgrades[b.level - 1]} angebracht.`, 'good', 'ausbau'); },
  rise: (g) => fail(g, startRise(g.state, PLAYER)),
  'go-throne': (g, d) => { const b = g.state.buildings.find((o) => o.id === +d.id); if (b) { commandMove(g.state, PLAYER, b.x + 46, b.y + 30); g.cam.follow = true; g.sound.play('press'); } },
  'show-throne': (g, d) => { const b = g.state.buildings.find((o) => o.id === +d.id); if (b) g.focus(b.x, b.y); },

  // Wunder
  power: (g, d) => { g.ui.fresh.powers.delete(d.id); cast(g, d.id); },
  'zorn-here': (g, d) => { const b = g.state.buildings.find((o) => o.id === +d.id); if (b) cast(g, 'zorn', { x: b.x, y: b.y }); },
  'target-cancel': (g) => { g.ui.target = null; g.ui.sheet = 'powers'; },
  'target-confirm': (g) => { const t = g.ui.target; if (usePower(g.state, PLAYER, t.id, t)) { clearSelection(g.ui); return; } const a = aim(g.state, PLAYER, t.id, t.x, t.y); fail(g, a.ok ? canUse(g.state, PLAYER, t.id) : a); },

  // Rivalen
  leader: (g, d) => { clearSelection(g.ui); g.ui.selLeader = +d.id; g.sound.play('page'); },
  'show-cult': (g, d) => { const L = g.state.cults[+d.id].leader; g.focus(L.x, L.y); },
  'go-leader': (g, d) => { const L = g.state.cults[+d.id].leader; commandMove(g.state, PLAYER, L.x, L.y); g.cam.follow = true; g.sound.play('press'); },
  'offer-pact': (g, d) => { const c = g.state.cults[+d.id], yes = proposePact(g.state, PLAYER, c.id); if (yes !== null) g.say(yes ? `${c.leaderName} nimmt den Pakt an.` : `${c.leaderName} lehnt ab. Der Einfluss ist verloren.`, yes ? 'good' : 'bad', 'pakt'); },
  'break-pact': (g, d) => { const c = g.state.cults[+d.id]; renouncePact(g.state, PLAYER, c.id); g.say(`Du brichst den Pakt mit ${c.leaderName}. Glaube −${DIPLO.breakFaith}.`, 'warn', 'pakt'); },
  'pact-yes': (g) => { const o = g.state.pactOffer; g.state.pactOffer = null; if (o) { makePact(g.state, o.from, PLAYER); g.say(`Pakt mit ${g.state.cults[o.from].leaderName} geschlossen.`, 'good', 'pakt'); } },
  'pact-no': (g) => { g.state.pactOffer = null; },

  // Entscheidungen
  choose: (g, d) => { if (!fail(g, choose(g.state, d.id))) g.sound.play('press'); },
  slim: (g) => { g.ui.slim = g.state.decision?.id ?? null; g.sound.play('page'); },
  unslim: (g) => { g.ui.slim = null; g.sound.play('page'); },

  // Duell
  challenge: (g, d) => { if (!fail(g, canChallenge(g.state, PLAYER, +d.id))) g.hud.overlay(duelPreview(g.state, +d.id, false), { cls: 'fight' }); },
  'duel-cancel': (g) => g.hud.closeOverlay(),
  'duel-decline': (g) => { declineChallenge(g.state); g.hud.closeOverlay(); },
  'duel-start': (g, d) => {
    const stand = g.state.challenge?.stand;
    if (!startDuel(g.state, PLAYER, +d.id)) { g.state.challenge = null; g.hud.closeOverlay(); g.say('Das Duell kommt nicht zustande.', 'bad'); return; }
    g.state.challenge = null; if (stand) g.sound.play('riseAct');
    clearSelection(g.ui); g.persist();   // Duelle sind verbindlich: Neuladen setzt sie fort
    g.showDuel(false);
  },
  'duel-move': (g, d) => duelStep(g, d.move),
  'duel-finish': (g) => {
    clearTimeout(g.duelT); const d = g.state.duel, w = finishDuel(g.state);
    g.hud.closeOverlay();
    if (w === PLAYER) { g.sound.play('victory'); g.hud.banner('Sieg', `${g.state.cults[d.b].leaderName} ist gefallen.`); }
  },

  // Gründung
  'menu-new': (g) => { g.draft = loadDraft(); founding(g, 1); },
  'found-step': (g, d) => { g.sound.play('page'); founding(g, +d.step); },
  'found-go': (g) => { saveDraft(g.draft); g.startDraft(); },
  'pick-epoch': redraft((o, d) => { o.daily = false; o.epoch = d.epoch; o.startSid = null; }),
  'pick-diff': redraft((o, d) => { o.difficulty = d.diff; }),
  'pick-daily': redraft((o) => { o.daily = !o.daily; o.startSid = null; }),
  'pick-color': redraft((o, d) => { o.cult.color = d.color; }),
  'pick-shape': redraft((o, d) => { o.cult.sigil.shape = +d.shape; }),
  rays: redraft((o, d) => { o.cult.sigil.rays = (o.cult.sigil.rays + +d.d + 8) % 8; }),
  ring: redraft((o) => { o.cult.sigil.ring = !o.cult.sigil.ring; }),
  'roll-sigil': redraft((o) => rollSigil(o)),
  'roll-names': redraft((o) => rollNames(o)),
  'pick-doc': redraft((o, d, g) => { if (unlockedDoctrines(g.meta).includes(d.doc)) o.doctrine = d.doc; }),
  omen: (g, d) => {
    const o = g.draft.omens;
    if (!o.includes(d.id) && o.length >= META.omenMax) { g.say(`Höchstens ${META.omenMax} Omen.`, 'warn'); return; }
    g.draft.omens = o.includes(d.id) ? o.filter((i) => i !== d.id) : [...o, d.id]; saveDraft(g.draft); g.sound.play('tap'); g.showFounding();
  },
  'start-sid': redraft((o, d) => { o.startSid = +d.sid; }),

  // Rahmen
  title: (g) => g.showTitle(),
  page: (g, d) => { g.sound.play('page'); g.showPage(d.page); },
  menu: (g) => g.pause(),
  resume: (g) => g.resume(),
  'to-title': (g) => { g.persist(); g.showTitle(); },
  continue: (g) => g.continueGame(),
  'win-continue': (g) => g.hud.closeOverlay(),
  'buy-blessing': (g, d) => { if (buyBlessing(g.meta, d.id)) { g.sound.play('unlock'); if (!g.saveMeta()) g.say('Speichern nicht möglich: Der Segen gilt nur bis zum Neuladen.', 'bad'); } g.showPage('segen'); },
  equip: (g, d) => {
    const r = g.meta.equipped.includes(d.id) ? unequipBlessing(g.meta, d.id) : equipBlessing(g.meta, d.id);
    if (!fail(g, r)) { g.saveMeta(); g.sound.play('press'); }
    if (g.page) g.showPage(g.page); else g.showFounding();
  },
  sound: (g, d) => { const s = g.sound; if (d.id === 'master') s.setMuted(!s.muted); else if (s.muted) {   // alles steht sichtbar auf aus: Nur das Angetippte geht an
      for (const k of ['music', 'ambience', 'sfx']) s.setSetting(k, k === d.id); s.setMuted(false);
    } else s.setSetting(d.id, !s.settings[d.id]);
    s.play('press'); g.showPage('einstellungen'); },
  pref: (g, d) => { g.prefs[d.id] = !g.prefs[d.id]; savePrefs(g.prefs); buzz(g.prefs, 30); g.sound.play('press'); g.showPage('einstellungen'); },
  // Wieder eingeschaltet, beginnen die Hinweise von vorn (Erledigtes überspringen sie selbst)
  tips: (g) => { g.meta.tipsOff = !g.meta.tipsOff; if (!g.meta.tipsOff) { g.prefs.learned = {}; savePrefs(g.prefs); if (g.resumable) g.state.tut = null; } g.saveMeta(); g.sound.play('press'); g.showPage('einstellungen'); },
};

// Texteingaben der Gründung
export function onInput(g, d) {
  const o = g.draft; if (!o) return;
  if (d.name === 'seed') { o.seed = d.value; o.startSid = null; } else if (d.name === 'rot') { o.cult.sigil.rot = +d.value; g.showFounding(); } else {
    o.cult[d.name] = d.value.trim(); if (d.name === 'god') o.cult.godGen = '';
  }
  saveDraft(o);
}

// ---------- Tastatur ----------
const press = (sel) => { const b = [...document.querySelectorAll(sel)].find((o) => o.offsetParent !== null); if (b) b.click(); return !!b; };
export function onKey(g, k, e) {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  const { ui, state, hud } = g, n = +k;
  const act = (a, d = {}) => g.act(a, d);
  if (hud.overlayOpen) {
    if (k === 'escape') press('#overlay [data-act="resume"]') || press('#overlay [data-act="duel-cancel"]') || press('#overlay [data-act="duel-decline"]') || press('#overlay .bhead .back');
    else if (k === 'enter') { if (e.target.tagName !== 'BUTTON') press('#overlay .btn.primary'); } else if (n >= 1 && n <= 4 && state.duel) press(`#overlay .moves > :nth-child(${n}), #overlay .divine:nth-of-type(1)`) ;
    return;
  }
  if (state.decision && ui.slim !== state.decision.id && n >= 1 && n <= state.decision.options.length) { act('choose', { id: state.decision.options[n - 1].id }); return; }
  if (k === ' ') { e.preventDefault(); ui.paused = !ui.paused; } else if (k === 't') act('speed');
  else if (k === 'p') act('preach'); else if (k === 'c') act('center'); else if (k === 'i') act('me'); else if (k === 'b') act('build'); else if (k === 'v') act('powers'); else if (k === 'k') act('cults');
  else if (k === 'enter') { if (e.target.tagName !== 'BUTTON') press('#panel .btn.primary'); }   // sonst löst der Browser den Knopf mit Fokus selbst aus
  else if (k === 'n') press('#panel [data-act="fire"], #panel [data-act="gift"], #panel [data-act="broadcast"]');
  else if (k === 'f') press('#panel [data-act="feast"]'); else if (k === 'h') press('#panel [data-act="heart"]'); else if (k === 'u') press('#panel [data-act="upgrade"]');
  else if (k === 'j') press('#panel [data-act="send-pick"]') || act('me'); else if (k === 'x') press('#panel [data-act="challenge"]'); else if (k === 'e') press('#panel [data-act="rise"]');
  else if (k === 'escape') act(ui.build ? 'build-cancel' : ui.target ? 'target-cancel' : g.hud.panelKey ? 'close-panel' : 'menu');
  else if (n >= 1 && n <= 8) { if (ui.sheet === 'build') press(`#panel .item:nth-child(${n}) .price`); else { const id = POWER_IDS.filter((o) => isUnlocked(state.cults[PLAYER], 'powers', o))[n - 1]; if (id) act('power', { id }); } }
}
