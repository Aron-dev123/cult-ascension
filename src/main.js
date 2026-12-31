// Einstieg: verbindet Logik, Darstellung und Oberfläche und treibt die Schleife.
import { SIM, TOWN_RADIUS } from './core/config.js';
import { EPOCH_IDS } from './core/data/epochs.js';
import { newGame, PLAYER } from './core/state.js';
import { step } from './core/sim.js';
import { commandMove } from './core/actions.js';
import { nightness } from './core/clock.js';
import { terrainAt, T } from './core/world.js';
import { saveGame, loadGame, clearSave, claimLegacy } from './core/save.js';
import { loadMeta, saveMeta, finishRun, checkTrials } from './core/meta.js';
import { makeCamera, toWorld, clampCamera } from './render/camera.js';
import { Renderer } from './render/renderer.js';
import { leaderSpot } from './render/leaders.js';
import { Sound, motifFromSigil } from './ui/audio.js';
import { attachInput } from './ui/input.js';
import { $ } from './ui/dom.js';
import { mountIcons } from './ui/icons.js';
import { Hud } from './ui/hud.js';
import { Flags } from './ui/flags.js';
import { Bubbles } from './ui/bubbles.js';
import { mountTouch } from './ui/touch.js';
import { Coach } from './ui/coach.js';
import { riseBar } from './ui/risebar.js';
import { showDecision, pausesGame } from './ui/cards.js';
import { townCard } from './ui/town.js';
import { buildSheet, placeStrip, buildingCard } from './ui/build.js';
import { wonderSheet, targetStrip } from './ui/wonders.js';
import { cultsSheet, leaderCard } from './ui/cults.js';
import { meSheet, sendStrip } from './ui/me.js';
import { duelPreview, duelScreen } from './ui/duelui.js';
import { loadDraft, foundStep1, foundStep2, foundStep3, toOptions } from './ui/founding.js';
import { titleScreen, blessingsPage, trialsPage, hallPage, guidePage, settingsPage, pauseScreen, endScreen, legacyScreen } from './ui/meta.js';
import { tutorialTick } from './ui/tutorial.js';
import { loadPrefs, applyPrefs, savePrefs } from './ui/prefs.js';
import { cultSigil } from './ui/sigil.js';
import { COMMANDS, clearSelection, preachAt, onKey, onInput } from './game/commands.js';
import { handleFx, feedSound } from './game/fx.js';

const SAVE_EVERY = 15;                    // Sekunden Echtzeit zwischen automatischen Speicherungen
const query = new URLSearchParams(location.search);

const g = {
  state: null, cam: makeCamera(), renderer: new Renderer($('game')), sound: new Sound(), meta: loadMeta(), prefs: loadPrefs(),
  // Oberflächenzustand: offene Karte, Auswahl, Bau- und Zielvorschau, Tempo
  ui: { sheet: null, selected: null, selBuilding: null, selLeader: null, build: null, target: null, send: null, pickFor: null, open: new Set(), fresh: { buildings: new Set(), powers: new Set(), me: new Set() }, slim: null, speed: 1, paused: false },
  hud: null, flags: new Flags(), bubbles: new Bubbles(), coach: new Coach(), glide: null, motif: null, draft: null, step: 1, page: null,
  started: false,     // false, solange nur das Titelbild über einer Vorschau-Welt liegt
  resumable: false,   // ein echtes Spiel (gestartet oder geladen) liegt hinter dem Menü
  test: false,        // ?start=: nie speichern, echter Spielstand bleibt unberührt

  say: (text, kind, ic) => g.hud.toast(text, kind, ic, true),
  act(name, data = {}, el = null) { COMMANDS[name]?.(g, data, el); refresh(); },
  // Kamera sanft so schieben, dass die Stelle mitten in der freien Kartenfläche steht
  focus(x, y) { g.cam.follow = false; g.glide = { x, y }; g.area = null; },
  persist() { if (g.started && !g.test && !g.state.outcome) saveGame(g.state); },
  saveMeta: () => g.test || saveMeta(g.meta),

  start(opts) {
    g.setWorld(newGame(opts));
    g.started = g.resumable = true; g.ui.paused = g.wasPaused = false;
    if (!g.test && !saveGame(g.state)) g.say('Speichern ist in diesem Browser nicht möglich.', 'bad');
  },
  setWorld(st) {
    g.state = st; g.motif = motifFromSigil(st.cults[PLAYER].sigil, st.seed);
    document.body.dataset.epoch = st.epoch;
    g.renderer.setWorld(st); g.hud.last = {}; g.hud.queue = []; g.hud.banners.length = 0;
    clearSelection(g.ui); for (const s of Object.values(g.ui.fresh)) s.clear();
    const L = st.cults[PLAYER].leader;
    g.bubbles.clear(); g.hud.hidePanel(); $('hud').classList.remove('hidden');
    // Der Anführer steht mitten in der freien Kartenfläche, nicht unter Kopf oder Leiste
    const zoom = window.innerWidth < 700 ? 0.75 : 0.9, a = g.hud.freeArea();
    Object.assign(g.cam, { zoom, x: L.x - ((a.x0 + a.x1) / 2 - g.cam.w / 2) / zoom, y: L.y - ((a.y0 + a.y1) / 2 - g.cam.h / 2) / zoom, follow: false }); g.glide = null;
    clampCamera(g.cam);
  },
  // Was von der Karte frei zu sehen ist: für Sprechblasen und Fahnen
  view: () => ({ cam: g.cam, area: g.area || (g.area = g.hud.freeArea()), cards: [g.coach.stack, g.coach.band], labels: g.renderer.labels }),
  startDraft() {
    const o = toOptions(g.draft, g.meta); g.hud.closeOverlay(); g.start(o); g.sound.play('ascend');
    const me = g.state.cults[PLAYER];
    g.hud.banner(me.name, 'Drei Leute glauben dir. Mach mehr daraus, bis du ein Gott bist.', cultSigil(me, 0, { spin: true }));
  },
  // Nächster Hinweis des Tutorials. Gelernt ist, was einmal zu sehen war oder getan wurde (nicht im Testzugang).
  hint() {
    const { state, ui, hud, prefs } = g, off = g.meta.tipsOff || !g.started || hud.overlayOpen || hud.banners.length > 0 || pausesGame(state) || state.pactOffer;
    if (off) return null;
    const learned = g.test ? null : prefs.learned, n = learned && Object.keys(learned).length, tip = tutorialTick(state, ui, { learned, visible: !!g.coach.tip });
    if (learned && Object.keys(learned).length !== n) savePrefs(prefs);
    return tip;
  },

  // ---------- Vollbilder ----------
  showTitle() { g.page = null; g.started = false; g.hud.overlay(titleScreen(g.resumable && !g.state.outcome ? g.state : null, g.meta, (g.draft = loadDraft())), { cls: 'full', cult: titleCult() }); },
  showFounding() { g.page = null; document.body.dataset.epoch = g.draft.epoch; g.hud.overlay([foundStep1, foundStep2, foundStep3][g.step - 1](g.draft, g.meta), { cls: 'night' }); },
  showPage(id) {
    g.page = id;
    const inGame = g.started && !g.state.outcome && (id === 'einstellungen' || id === 'anleitung');
    g.hud.overlay(id === 'segen' ? blessingsPage(g.meta) : id === 'pruefungen' ? trialsPage(g.meta) : id === 'buch' ? hallPage(g.meta) : id === 'anleitung' ? guidePage(inGame ? g.state.epoch : null) : settingsPage(g.sound, g.prefs, g.meta, inGame), { cls: 'night' });
  },
  showDuel(clash) { g.hud.overlay(duelScreen(g.state, clash), { cls: 'fight' }); },
  pause() { if (!g.hud.overlayOpen) g.wasPaused = g.ui.paused; g.page = null; g.hud.overlay(pauseScreen(g.state), { cls: 'dim' }); g.persist(); },
  resume() { g.ui.paused = !!g.wasPaused; g.hud.closeOverlay(); },
  continueGame() { g.hud.closeOverlay(); g.started = true; g.ui.paused = false; document.body.dataset.epoch = g.state.epoch; },
  // Rundenende: Reliquien, Prüfungen, Buch der Götter, dann die Schlussszene
  finish(how) {
    const before = g.state.relicsAwarded || 0, run = finishRun(g.state, g.meta);
    g.saveMeta();
    if (how.won) g.persist(); else if (!g.test) clearSave();   // nach einem Sieg sofort sichern, damit Neuladen ihn nicht wiederholt
    g.hud.overlay(endScreen(g.state, g.meta, run, before, how), { cls: 'night' });
  },
};
const titleCult = () => { const c = g.resumable ? g.state.cults[0] : g.draft.cult; return { color: c.color, doctrine: g.resumable ? c.doctrine : g.draft.doctrine, sigil: c.sigil }; };

// ---------- Karte antippen ----------
function onTap(sx, sy, at) {
  if (g.hud.overlayOpen || pausesGame(g.state) || g.hud.echo(sx, sy, at)) return;
  const { state, cam, ui } = g, [x, y] = toWorld(cam, sx, sy);
  g.sound.play('tap');
  if (ui.build || ui.target) { Object.assign(ui.build || ui.target, { x, y }); refresh(); return; }
  // Getroffen ist, was dem Finger am nächsten liegt. Kleines bekommt Spielraum, aber höchstens 26 Einheiten: Sonst schluckt weit
  // herausgezoomt ein Heiligtum den Tipp auf den Ort daneben. Bei Gleichstand geht das Kleinere vor
  const away = (o, r, slack = 0) => Math.max(0, Math.hypot(o.x - x, o.y - y) - r - slack), slack = Math.min(18 / cam.zoom, 26);
  const best = (list, off) => list.filter((o) => off(o) <= 18 / cam.zoom).sort((p, q) => off(p) - off(q) || Math.hypot(p.x - x, p.y - y) - Math.hypot(q.x - x, q.y - y))[0];
  const offS = (o) => away(o, TOWN_RADIUS[o.size]), offB = (o) => away(o, o.type === 'tempel' || o.type === 'thron' ? 38 : 20, slack), offL = (o) => away(o, 14, slack);
  const s = best(state.settlements, offS), house = best(state.buildings, offB), b = house && (!s || offB(house) <= offS(s)) ? house : undefined;
  if (ui.send !== null) {
    const to = b?.type === 'thron' && b.cid === PLAYER ? b.id : s?.id;
    if (to === undefined) g.say('Tippe auf einen Ort oder deinen Thron.', 'warn'); else g.act('send', { did: ui.send, sid: to });
    return;
  }
  // Zu einem Rivalen gehört auch sein Namensstreifen. Wer genau darauf tippt, meint ihn, egal was darunter liegt
  const offF = (o) => { const d = g.renderer.labels.gap(o.c.id, x, y, cam.zoom); return d === 0 ? -1 : Math.min(offL(o), Math.max(0, d - 8) / cam.zoom); };
  const foe = best(state.cults.filter((c) => !c.isPlayer && c.alive && c.leader.dead <= 0).map((c) => ({ ...leaderSpot(c), c })), offF);
  const rival = foe && offF(foe) <= Math.min(b ? offB(b) : Infinity, s ? offS(s) : Infinity) ? foe.c : undefined;
  const again = s && ui.selected === s.id;
  clearSelection(ui);
  if (rival) ui.selLeader = rival.id;
  else if (b) ui.selBuilding = b.id;
  else if (s) { ui.selected = s.id; if (again) preachAt(g, s.id); }
  else { commandMove(state, PLAYER, x, y); g.renderer.marker = { x, y, t: performance.now() / 1000 }; }
  refresh();
  // Verdeckt die Karte das Angetippte, rückt es ins freie Feld
  const o = (rival && foe) || b || s;
  if (o) { const a = g.hud.freeArea(), px = (o.x - cam.x) * cam.zoom + cam.w / 2, py = (o.y - cam.y) * cam.zoom + cam.h / 2; if (py > a.y1 - 50 || py < a.y0 + 50 || px > a.x1 - 30 || px < a.x0 + 20) g.focus(o.x, o.y); }
}

// ---------- Oberfläche auffrischen ----------
let held = false;   // Finger liegt auf einer Karte: nichts unter ihm austauschen
function refresh() {
  const { state, ui, hud } = g;
  if (!state) return;
  hud.update(state, ui); hud.showOffer(state); riseBar(state); showDecision(state, ui, hud.banners.length > 0);
  if (held) return;
  const b = state.buildings.find((o) => o.id === ui.selBuilding), foe = ui.selLeader !== null && state.cults[ui.selLeader];
  if (ui.target) hud.showPanel('target', targetStrip(state, ui.target));
  else if (ui.build) hud.showPanel('place', placeStrip(state, ui.build));
  else if (ui.send !== null) hud.showPanel('send', sendStrip(state, ui.send));
  else if (ui.sheet === 'build') hud.showPanel('build', buildSheet(state, ui));
  else if (ui.sheet === 'powers') hud.showPanel('powers', wonderSheet(state, ui));
  else if (ui.sheet === 'cults') hud.showPanel('cults', cultsSheet(state));
  else if (ui.sheet === 'me') hud.showPanel('me', meSheet(state, ui));
  else if (foe && foe.alive) hud.showPanel(`l${foe.id}`, leaderCard(state, foe, ui));
  else if (b) hud.showPanel(`b${b.id}`, buildingCard(state, b));
  else if (ui.selected !== null) hud.showPanel(`s${ui.selected}`, townCard(state, state.settlements[ui.selected], ui));
  else hud.hidePanel();
}

function moveCamera(dt) {
  const { cam } = g;
  if (!g.glide && !cam.follow) return;
  const p = cam.follow ? g.state.cults[PLAYER].leader : g.glide, a = g.area || (g.area = g.hud.freeArea()), k = Math.min(1, dt * 7);
  const tx = p.x - ((a.x0 + a.x1) / 2 - cam.w / 2) / cam.zoom, ty = p.y - ((a.y0 + a.y1) / 2 - cam.h / 2) / cam.zoom, ox = cam.x, oy = cam.y;
  cam.x += (tx - cam.x) * k; cam.y += (ty - cam.y) * k; clampCamera(cam);
  if (g.glide && Math.hypot(cam.x - ox, cam.y - oy) < 0.12) g.glide = null;
}

function init() {
  mountIcons(); applyPrefs(g.prefs); mountTouch(g.prefs);
  const { cam, renderer, sound, ui } = g;
  const hud = (g.hud = new Hud((act, data, el) => (act === 'input' ? onInput(g, data) : g.act(act, data, el))));
  for (const id of ['panel', 'decision']) $(id).addEventListener('pointerdown', () => { held = true; });
  for (const ev of ['pointerup', 'pointercancel']) window.addEventListener(ev, () => { held = false; }, true);
  renderer.resize(cam);
  window.addEventListener('resize', () => { renderer.resize(cam); clampCamera(cam); g.area = null; });
  const updateKeys = attachInput($('game'), cam, { onTap, onKey: (k, e) => onKey(g, k, e), onInteract: () => { g.glide = null; } });
  for (const ev of ['pointerdown', 'keydown']) window.addEventListener(ev, () => { sound.unlock(); hud.skipBanner(); }, { capture: true });
  // Gespeichertes Spiel im Hintergrund zeigen, sonst eine ruhende Vorschau-Welt.
  // ?start=<epoche>[&lehre=<id>] überspringt das Menü (für automatische Tests).
  const quick = query.get('start');
  if (quick) { g.test = true; g.start({ epoch: EPOCH_IDS.includes(quick) ? quick : 'stamm', seed: 4242, doctrine: query.get('lehre') || 'wurzel' }); } else {
    let saved = loadGame(), old = null;
    if (saved?.legacy) { old = claimLegacy(g.meta); saved = null; }
    g.resumable = !!saved;
    try { g.setWorld(saved ?? newGame({ epoch: loadDraft().epoch })); } catch {
      // Unbrauchbarer Spielstand: verwerfen statt das Spiel dauerhaft zu blockieren
      clearSave(); g.resumable = false; g.setWorld(newGame({}));
    }
    if (old === null) g.showTitle(); else hud.overlay(legacyScreen(old), { cls: 'night' });
  }
  document.addEventListener('toggle', (e) => { if (e.target.open) e.target.scrollIntoView({ block: 'start' }); }, true);   // Aufgeklapptes ganz zeigen
  document.addEventListener('visibilitychange', () => { if (document.hidden) g.persist(); });
  window.addEventListener('pagehide', g.persist);
  loop(updateKeys);
}

function loop(updateKeys) {
  const { cam, renderer, hud, ui } = g;
  let last = performance.now(), acc = 0, uiT = 1, saveT = 0, soundT = 0, trialT = 0, broken = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - last) / 1000), { state } = g;
    last = now;
    if (!ui.paused && !hud.overlayOpen && !pausesGame(state)) {
      acc += dt * ui.speed;
      while (acc >= SIM.dt) { step(state, SIM.dt); acc -= SIM.dt; if (pausesGame(state)) { acc = 0; break; } }
    }
    renderer.consumeFx(state); handleFx(g); state.fx.length = 0;
    updateKeys(dt); moveCamera(dt);
    // Herausforderung und Duell melden sich sofort als Bühne, das Spiel ruht solange
    if (!hud.overlayOpen && !state.outcome) { if (state.duel) g.showDuel(false); else if (state.challenge) { g.sound.play('decision'); hud.overlay(duelPreview(state, state.challenge.from, true), { cls: 'fight' }); } }
    // Vollbilder decken die Karte ab: Sie braucht dann keine Rechenzeit
    if (!document.body.classList.contains('titled')) { try { renderer.draw(state, cam, ui, now / 1000, dt); broken = 0; } catch (e) { if (!broken++) console.error('Zeichnen', e); } }
    if (!hud.overlayOpen) { g.coach.place(cam, g.area || (g.area = hud.freeArea())); g.bubbles.update(g.view()); }

    saveT += dt; uiT += dt; soundT += dt; trialT += dt;
    if (saveT > SAVE_EVERY) { saveT = 0; if (!hud.overlayOpen) g.persist(); }
    if (soundT > 0.5) { soundT = 0; feedSound(g, !g.started || document.body.classList.contains('titled'), nightness, terrainAt, T); }
    if (uiT > 0.2) {
      uiT = 0; refresh(); g.area = hud.freeArea();
      g.coach.show(g.hint(), hud.shown.length > 0);
      const t = g.coach.tip; g.flags.update(state, cam, g.area, t?.at && !g.coach.el ? t.at : null, [g.coach.stack, g.coach.band], ui.selected);
    }
    if (trialT > 4 && g.started && !hud.overlayOpen) {
      trialT = 0;
      for (const t of checkTrials(state, g.meta)) { g.saveMeta(); g.say(`Prüfung bestanden: ${t.name}. +${t.relics} Reliquien`, 'good', 'pruefung'); g.sound.play('unlock'); }
    }
  }
  requestAnimationFrame(frame);
}

init();

// Zugriff für automatische Browsertests (tools/shots.mjs)
window.__game = { get state() { return g.state; }, cam: g.cam, ui: g.ui, renderer: g.renderer, meta: g.meta, prefs: g.prefs, act: g.act, coach: g.coach, sound: g.sound, hud: g.hud };
