// Einstieg: verbindet Logik, Darstellung und Oberfläche und treibt die Schleife.
import { SIM, TIERS, POWERS, DUEL, DIPLO } from './core/config.js';
import { EPOCHS, EPOCH_IDS } from './core/data/epochs.js';
import { usePower, canUse } from './core/powers.js';
import { Sfx } from './ui/audio.js';
import { newGame, nearestSettlement, PLAYER } from './core/state.js';
import { step } from './core/sim.js';
import { commandMove, commandPreach } from './core/actions.js';
import { makeCamera, toWorld, clampCamera, ZOOM_MIN, ZOOM_MAX } from './render/camera.js';
import { Renderer } from './render/renderer.js';
import { SETTLEMENT_RADIUS } from './render/sprites.js';
import { attachInput } from './ui/input.js';
import { Hud } from './ui/hud.js';
import { settlementPanel, buildMenuPanel, buildPlacePanel, buildingPanel, powersPanel, targetPanel, cultsPanel, leaderPanel } from './ui/panels.js';
import { proposePact, makePact, renouncePact } from './core/diplomacy.js';
import { startDuel, playRound, finishDuel, declineChallenge, canChallenge } from './core/duel.js';
import { duelPreview, duelScreen } from './ui/duelui.js';
import { build, upgrade } from './core/buildings.js';
import { saveGame, loadGame, clearSave } from './core/save.js';
import { titleScreen, newGameScreen, blessingsScreen } from './ui/menu.js';
import { loadMeta, saveMeta, awardRelics, buyBlessing } from './core/meta.js';
import { seedFromString } from './core/rng.js';
import { tutorialTick } from './ui/tutorial.js';

const canvas = document.getElementById('game');
const cam = makeCamera();
const renderer = new Renderer(canvas);
// Oberflächenzustand: gewählter Ort/Gebäude, Baumenü, Bauvorschau, Tempo
const ui = { selected: null, selBuilding: null, selLeader: null, buildMenu: false, build: null, powersMenu: false, cultsMenu: false, target: null, speed: 1, paused: false };
const sfx = new Sfx();
let state = null;
let hud = null;
let panelHold = false;
const SAVE_EVERY = 15;   // Sekunden Echtzeit zwischen automatischen Speicherungen
const menu = { epoch: 'stamm', difficulty: 'normal', seed: '' };
const meta = loadMeta();
let started = false;    // false solange nur das Titelbild über einer Vorschau-Welt liegt
let resumable = false;  // ein echtes Spiel (gestartet oder geladen) liegt hinter dem Menü
let testMode = false;   // ?start=: nie speichern, echter Spielstand bleibt unberührt

function startGame(opts) {
  setWorld(newGame(opts));
  started = resumable = true;
  ui.pausedBefore = false;
  if (!testMode && !saveGame(state)) hud.toast('Speichern ist in diesem Browser nicht möglich.', 'bad');
}

function setWorld(st) {
  state = st;
  document.body.dataset.epoch = state.epoch;
  renderer.setWorld(state);
  clearSelection();
  const L = state.cults[PLAYER].leader;
  cam.x = L.x; cam.y = L.y; cam.zoom = window.innerWidth < 700 ? 0.75 : 0.9;
  clampCamera(cam);
  hud.hidePanel();
}

function persist() {
  if (started && !testMode && !state.outcome) saveGame(state);
}

function readSeed() {
  const v = document.getElementById('seed')?.value.trim() ?? '';
  menu.seed = v;
  return v === '' ? undefined : (Number.isFinite(+v) ? (+v >>> 0) : seedFromString(v));
}

function clearSelection() {
  ui.selected = null;
  ui.selBuilding = null;
  ui.buildMenu = false;
  ui.build = null;
  ui.powersMenu = false;
  ui.cultsMenu = false;
  ui.selLeader = null;
  ui.target = null;
}

function onAction(act, data) {
  const me = state.cults[PLAYER];
  switch (act) {
    case 'center':
      cam.follow = true;
      break;
    case 'preach': {
      const s = ui.selected !== null ? state.settlements[ui.selected]
        : nearestSettlement(state, me.leader.x, me.leader.y);
      ui.selected = s.id;
      preachAt(s.id);
      break;
    }
    case 'preach-here':
      preachAt(+data.sid);
      break;
    case 'close-panel':
      clearSelection();
      hud.hidePanel();
      break;
    case 'build':
      clearSelection();
      ui.buildMenu = true;
      break;
    case 'build-pick':
      ui.buildMenu = false;
      ui.build = { type: data.type, x: cam.x, y: cam.y };
      break;
    case 'build-cancel':
      ui.build = null;
      break;
    case 'build-confirm':
      if (build(state, PLAYER, ui.build.type, ui.build.x, ui.build.y)) {
        hud.toast(`${EPOCHS[state.epoch].buildings[ui.build.type].name} errichtet.`, 'good');
        ui.build = null;
      }
      break;
    case 'powers':
      if (me.tier < 1) { hud.toast(`Wunder gibt es ab ${TIERS[1].name} (${TIERS[1].at} Anhänger).`); break; }
      clearSelection();
      ui.powersMenu = true;
      break;
    case 'power':
      castOrTarget(data.id);
      break;
    case 'target-cancel':
      ui.target = null;
      break;
    case 'target-confirm': {
      if (usePower(state, PLAYER, ui.target.id, ui.target)) { ui.target = null; break; }
      const check = canUse(state, PLAYER, ui.target.id);
      hud.toast(check.ok ? 'Hier gibt es kein Ziel für dieses Wunder.' : check.reason, 'bad');
      break;
    }
    case 'cults':
      clearSelection();
      ui.cultsMenu = true;
      break;
    case 'show-cult': {
      const L = state.cults[+data.id].leader;
      cam.follow = false; cam.x = L.x; cam.y = L.y; clampCamera(cam);
      break;
    }
    case 'offer-pact': {
      const c = state.cults[+data.id];
      const yes = proposePact(state, PLAYER, c.id);
      if (yes === null) break;
      hud.toast(yes ? `${c.leaderName} nimmt den Pakt an.` : `${c.leaderName} lehnt ab. Der Einfluss ist verloren.`, yes ? 'good' : 'bad');
      break;
    }
    case 'break-pact': {
      const c = state.cults[+data.id];
      renouncePact(state, PLAYER, c.id);
      hud.toast(`Du brichst den Pakt mit ${c.leaderName}. Deine Anhänger zweifeln (Glaube −${DIPLO.breakFaith}).`, 'warn');
      break;
    }
    case 'pact-yes':
    case 'pact-no': {
      const o = state.pactOffer;
      state.pactOffer = null;
      if (o && act === 'pact-yes') { makePact(state, o.from, PLAYER); hud.toast(`Pakt mit ${state.cults[o.from].leaderName} geschlossen.`, 'good'); }
      break;
    }
    case 'challenge': {
      const check = canChallenge(state, PLAYER, +data.id);
      if (!check.ok) { hud.toast(check.reason, 'bad'); break; }
      hud.overlay(duelPreview(state, +data.id, false));
      break;
    }
    case 'duel-cancel':
      hud.closeOverlay();
      break;
    case 'duel-decline':
      declineChallenge(state);
      hud.closeOverlay();
      break;
    case 'duel-start': {
      state.challenge = null;
      if (!startDuel(state, PLAYER, +data.id)) { hud.closeOverlay(); hud.toast('Das Duell kommt nicht zustande.', 'bad'); break; }
      clearSelection();
      persist();   // Duelle sind verbindlich: Neuladen setzt sie fort
      hud.overlay(duelScreen(state));
      break;
    }
    case 'duel-move': {
      const r = playRound(state, data.move);
      if (!r) break;
      persist();
      sfx.play(r.result === 'sieg' ? 'hit' : r.result === 'niederlage' ? 'hurt' : 'clash');
      hud.overlay(duelScreen(state));
      if (r.result === 'niederlage') document.querySelector('#overlay .card')?.classList.add('shake');
      break;
    }
    case 'duel-finish': {
      const d = state.duel;
      const w = finishDuel(state);
      hud.closeOverlay();
      if (w === PLAYER) { sfx.play('victory'); hud.banner('Sieg!', `${state.cults[d.b].leaderName} ist gefallen`); }
      break;
    }
    case 'restart':
    case 'menu-new':
      hud.overlay(newGameScreen(menu));
      break;
    case 'menu-back':
      readSeed();
      hud.overlay(titleScreen(resumable && !state.outcome ? state : null, meta));
      break;
    case 'pick-epoch':
      readSeed();
      menu.epoch = data.epoch;
      document.body.dataset.epoch = menu.epoch;
      hud.overlay(newGameScreen(menu));
      break;
    case 'pick-diff':
      readSeed();
      menu.difficulty = data.diff;
      hud.overlay(newGameScreen(menu));
      break;
    case 'menu-start': {
      const seed = readSeed();
      hud.closeOverlay();
      ui.paused = false;
      startGame({ epoch: menu.epoch, difficulty: menu.difficulty, seed, blessings: meta.owned });
      break;
    }
    case 'explain':
      hud.toast(EXPLAIN[data.what], 'info');
      break;
    case 'tips-off':
      meta.tipsOff = true;
      saveMeta(meta);
      break;
    case 'tips':
      meta.tipsOff = !meta.tipsOff;
      saveMeta(meta);
      pauseMenu();
      break;
    case 'blessings':
      hud.overlay(blessingsScreen(meta));
      break;
    case 'buy-blessing':
      if (buyBlessing(meta, data.id)) {
        sfx.play('ascend');
        if (!saveMeta(meta)) hud.toast('Speichern nicht möglich: Der Segen gilt nur bis zum Neuladen.', 'bad');
      }
      hud.overlay(blessingsScreen(meta));
      break;
    case 'continue':
      hud.closeOverlay();
      started = true;
      ui.paused = !!ui.pausedBefore;
      break;
    case 'win-continue':
      hud.closeOverlay();
      break;
    case 'mute':
      sfx.setMuted(!sfx.muted);
      pauseMenu();
      break;
    case 'upgrade': {
      const b = state.buildings.find((o) => o.id === +data.id);
      if (b && upgrade(state, PLAYER, b)) hud.toast(`${EPOCHS[state.epoch].upgrades[b.level - 1]} angebracht.`, 'good');
      break;
    }
    case 'speed':
      if (ui.paused) { ui.paused = false; ui.speed = 1; }
      else if (ui.speed < 3) ui.speed++;
      else ui.paused = true;
      break;
    case 'menu':
      ui.pausedBefore = ui.paused;
      ui.paused = true;
      pauseMenu();
      break;
    case 'resume':
      ui.paused = !!ui.pausedBefore;
      hud.closeOverlay();
      break;
  }
}

// Tippen auf die Karte: Ort wählen bzw. dort predigen, sonst hinlaufen.
function onTap(sx, sy) {
  if (hud.overlayOpen) return;
  const [wx, wy] = toWorld(cam, sx, sy);
  sfx.play('tap');
  if (ui.build) { ui.build.x = wx; ui.build.y = wy; return; }
  if (ui.target) { ui.target.x = wx; ui.target.y = wy; return; }
  const rival = state.cults.find((c) => !c.isPlayer && c.alive && c.leader.dead <= 0 && Math.hypot(c.leader.x - wx, c.leader.y - wy) <= 16 + tol0(cam));
  if (rival) { clearSelection(); ui.selLeader = rival.id; return; }
  const tol = 18 / cam.zoom;
  const b = state.buildings.find((o) => Math.hypot(o.x - wx, o.y - wy) <= (o.type === 'tempel' ? 38 : 20) + tol);
  if (b) {
    clearSelection();
    ui.selBuilding = b.id;
    return;
  }
  const s = state.settlements.find((o) => Math.hypot(o.x - wx, o.y - wy) <= SETTLEMENT_RADIUS[o.size] + tol);
  if (s) {
    if (ui.selected === s.id) preachAt(s.id);
    clearSelection();
    ui.selected = s.id;
    return;
  }
  clearSelection();
  hud.hidePanel();
  commandMove(state, PLAYER, wx, wy);
  renderer.marker = { x: wx, y: wy, t: performance.now() / 1000 };
}

function onKey(k, e) {
  if (e.repeat) return;
  // Escape schließt nur die Pause, nicht Menüs oder Ergebnis-Karten
  if (hud.overlayOpen) { if (k === 'escape' && document.querySelector('#overlay [data-act="resume"]')) onAction('resume', {}); return; }
  if (k === ' ') { e.preventDefault(); ui.paused = !ui.paused; }
  else if (k === 'p') onAction('preach', {});
  else if (k === 'c') onAction('center', {});
  else if (k === '+' || k === '=') cam.zoom = Math.min(ZOOM_MAX, cam.zoom * 1.15);
  else if (k === '-') cam.zoom = Math.max(ZOOM_MIN, cam.zoom / 1.15);
  else if (k === 'escape') onAction('close-panel', {});
  else if (k === '1') castOrTarget('vision');
  else if (k === '2') castOrTarget('zeichen');
  else if (k === '3') castOrTarget('zorn');
}

const tol0 = (c) => 14 / c.zoom;

// Offenbarung wirkt sofort, die anderen Wunder brauchen ein Ziel.
function castOrTarget(id) {
  const check = canUse(state, PLAYER, id);
  if (!check.ok) { hud.toast(check.reason, 'bad'); return; }
  if (id === 'vision') { usePower(state, PLAYER, id); clearSelection(); return; }
  const L = state.cults[PLAYER].leader;
  clearSelection();
  ui.target = { id, x: L.x, y: L.y - Math.min(200, POWERS[id].range * 0.5) };
}

// Effekte der Logik: Ton, Banner, Meldungen
function handleFx() {
  for (const e of state.fx) {
    if (e.type === 'toast') { hud.toast(e.text, e.kind); if (e.kind === 'bad') sfx.play('bad'); }
    else if (e.type === 'convert' && e.cid === PLAYER) sfx.play('convert');
    else if (e.type === 'preach' && e.cid === PLAYER) sfx.play('preach');
    else if (e.type === 'build' && e.cid === PLAYER) sfx.play('build');
    else if (e.type === 'power') {
      sfx.play(e.id);
      if (e.cid === PLAYER && e.gained >= 0.5) {
        hud.toast(`${EPOCHS[state.epoch].powers[e.id].name}: +${Math.round(e.gained)} Anhänger${e.boosted ? ' (Zuschauer-Bonus ×1,5)' : ''}`, 'good');
      }
    }
    else if (e.type === 'destroy') sfx.play('destroy');
    else if (e.type === 'event') sfx.play('event');
    else if (e.type === 'betray' && e.target === PLAYER) sfx.play('bad');
    else if (e.type === 'schism') sfx.play('bad');
    else if (e.type === 'ascend' && e.cid === PLAYER) {
      sfx.play('ascend');
      const tier = TIERS[e.tier];
      const names = Object.keys(POWERS).filter((k) => POWERS[k].tier === e.tier).map((k) => EPOCHS[state.epoch].powers[k].name);
      const news = names.length ? [`${names.length > 1 ? 'Neue Wunder' : 'Neues Wunder'}: ${names.join(' und ')}`] : [];
      if (e.tier === DUEL.minTier) news.push('Duelle möglich');
      hud.banner(tier.name, news.join(' · '));
    } else if (e.type === 'death' && e.cid === PLAYER) {
      sfx.play('hurt');
    } else if (e.type === 'defeat') {
      sfx.play('bad');
      clearSave();
      showDefeat(e.reason);
    } else if (e.type === 'victory') {
      sfx.play('victory');
      showVictory();
    }
  }
}

// Antippen der Anzeigen oben erklärt sie
const EXPLAIN = {
  followers: 'Anhänger: Menschen, die an dich glauben. Mehr Anhänger bringen Opfergaben, Einfluss, Macht im Duell und den Aufstieg.',
  offerings: 'Opfergaben: Damit baust du Heiligtümer und stattest sie aus. Sie kommen von deinen Anhängern und Tempeln.',
  influence: 'Einfluss: Bezahlt Wunder und Pakte. Er wächst mit gläubigen Anhängern und Statuen.',
  lives: 'Seelenfunken: Fällst du im Duell, verbrennt einer und du kehrst zurück. Ohne Seelenfunken ist ein Tod das Ende.',
};

function preachAt(sid) {
  if (state.cults[PLAYER].leader.dead > 0) hud.toast('Du kehrst erst zurück, dann kannst du predigen.', 'warn');
  else if (!commandPreach(state, PLAYER, sid)) hud.toast('Hier hat dein Paktpartner die Mehrheit. Der Pakt verbietet dir das Predigen.', 'warn');
}

function pauseMenu() {
  hud.overlay(`<div class="card sheet"><h2>Pause</h2>
    <p>Seed der Karte: <b>${state.seed}</b></p>
    <div class="row"><button class="btn primary" data-act="resume">Weiter</button></div>
    <div class="row"><button class="btn" data-act="mute">Ton: ${sfx.muted ? 'aus' : 'an'}</button>
    <button class="btn" data-act="tips">Tipps: ${meta.tipsOff ? 'aus' : 'an'}</button></div>
    <div class="row"><button class="btn" data-act="menu-new">Neues Spiel</button></div>
    <p class="fine">Das Spiel speichert automatisch.</p>
    <p class="fine keys">Tastatur: Ziehen oder WASD bewegt die Karte, Mausrad zoomt · P predigen · C zum Anführer · 1/2/3 Wunder · Leertaste Pause · Esc schließen</p></div>`);
  persist();
}

function endRun() {
  const n = awardRelics(state, meta);
  if (!testMode) saveMeta(meta);
  persist();   // nach einem Sieg sofort, damit Neuladen ihn nicht wiederholt
  return n > 0 ? `<p class="relics">+${n} Reliquien (jetzt ${meta.relics}). Im Hauptmenü kannst du dafür dauerhafte Segen erwerben.</p>` : '';
}

function showDefeat(reason) {
  const me = state.cults[PLAYER];
  const min = Math.floor(state.time / 60);
  hud.overlay(`<div class="card sheet"><h1>Dein Kult ist erloschen</h1>
    <p>${reason === 'duel' ? 'Du bist ohne Seelenfunken gefallen. Niemand ruft deinen Namen mehr.' : 'Deine letzten Anhänger haben sich abgewandt.'}</p>
    <p>${min} Minuten, Stufe zuletzt: ${TIERS[me.tier].name}, ${Math.round(me.stats.converted)} Bekehrte, ${me.stats.gods} besiegte Götter.</p>
    ${endRun()}
    <div class="row"><button class="btn primary" data-act="restart">Neues Spiel</button></div></div>`);
}

function showVictory() {
  const me = state.cults[PLAYER];
  const min = Math.floor(state.time / 60);
  hud.overlay(`<div class="card sheet"><h1>Du bist ein Gott!</h1>
    <p>${Math.floor(me.followers)} Anhänger beten dich an. Nach ${min} Minuten ist dein Name in jedem Ort bekannt.</p>
    ${endRun()}
    <div class="row"><button class="btn primary" data-act="win-continue">Weiterspielen</button>
    <button class="btn" data-act="menu-new">Neues Spiel</button></div></div>`);
}

// Das Infofeld zeigt, was gerade im Fokus ist (Bauvorschau vor Gebäude vor Ort).
function refreshPanel() {
  const selB = state.buildings.find((b) => b.id === ui.selBuilding);
  hud.showOffer(state);
  if (ui.target) hud.showPanel('target', targetPanel(state, ui.target));
  else if (ui.cultsMenu) hud.showPanel('cults', cultsPanel(state));
  else if (ui.selLeader !== null && state.cults[ui.selLeader].alive) hud.showPanel(`l${ui.selLeader}`, leaderPanel(state, state.cults[ui.selLeader]));
  else if (ui.powersMenu) hud.showPanel('powers', powersPanel(state));
  else if (ui.build) hud.showPanel('place', buildPlacePanel(state, ui.build));
  else if (ui.buildMenu) hud.showPanel('buildmenu', buildMenuPanel(state));
  else if (selB) hud.showPanel(`b${selB.id}`, buildingPanel(state, selB));
  else if (ui.selected !== null) hud.showPanel(`s${ui.selected}`, settlementPanel(state, state.settlements[ui.selected]));
  else hud.hidePanel();
}

function init() {
  hud = new Hud(onAction);
  const panel = document.getElementById('panel');
  panel.addEventListener('pointerdown', () => { panelHold = true; });
  for (const ev of ['pointerup', 'pointercancel']) window.addEventListener(ev, () => { panelHold = false; });
  renderer.resize(cam);
  window.addEventListener('resize', () => { renderer.resize(cam); clampCamera(cam); });
  const updateKeys = attachInput(canvas, cam, { onTap, onKey, onInteract: () => sfx.unlock() });
  window.addEventListener('keydown', () => sfx.unlock(), { once: true });
  // Gespeichertes Spiel im Hintergrund zeigen, sonst eine ruhende Vorschau-Welt.
  // ?start=<epoche> überspringt das Menü (für automatische Tests).
  const quick = new URLSearchParams(location.search).get('start');
  if (quick) {
    testMode = true;
    startGame({ epoch: EPOCH_IDS.includes(quick) ? quick : 'stamm', seed: 4242 });
  } else {
    let saved = loadGame();
    resumable = !!saved;
    try { setWorld(saved ?? newGame({ epoch: menu.epoch })); } catch {
      // Unbrauchbarer Spielstand: verwerfen statt das Spiel dauerhaft zu blockieren
      clearSave();
      saved = null;
      resumable = false;
      setWorld(newGame({ epoch: menu.epoch }));
    }
    hud.overlay(titleScreen(saved, meta));
  }
  let saveT = 0;
  document.addEventListener('visibilitychange', () => { if (document.hidden) persist(); });
  window.addEventListener('pagehide', persist);

  let last = performance.now();
  let acc = 0;
  let uiT = 0;
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (!ui.paused && !hud.overlayOpen) {
      acc += dt * ui.speed;
      while (acc >= SIM.dt) { step(state, SIM.dt); acc -= SIM.dt; }
    }
    // Effekte der Logik abholen
    renderer.consumeFx(state);
    handleFx();
    state.fx.length = 0;

    updateKeys(dt);
    if (cam.follow) {
      const L = state.cults[PLAYER].leader;
      cam.x += (L.x - cam.x) * Math.min(1, dt * 6);
      cam.y += (L.y - cam.y) * Math.min(1, dt * 6);
      clampCamera(cam);
    }
    // Herausforderung einer KI: sofort als Dialog, das Spiel ruht solange
    if (state.challenge && !hud.overlayOpen && !state.outcome) hud.overlay(duelPreview(state, state.challenge.from, true));
    if (state.duel && !hud.overlayOpen) hud.overlay(duelScreen(state));
    // Das Titelbild deckt alles ab: die Karte dahinter braucht dann keine Rechenzeit
    if (!document.body.classList.contains('titled')) renderer.draw(state, cam, ui, now / 1000, dt);

    saveT += dt;
    if (saveT > SAVE_EVERY) { saveT = 0; if (!hud.overlayOpen) persist(); }
    uiT += dt;
    if (uiT > 0.2) {
      uiT = 0;
      hud.update(state, ui);
      hud.coach(meta.tipsOff || hud.overlayOpen ? null : tutorialTick(state, ui));
      if (!panelHold) refreshPanel();
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

init();

// Zugriff für automatische Browsertests (tools/shots.mjs)
window.__game = { get state() { return state; }, cam, ui, renderer };
