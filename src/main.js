// Einstieg: verbindet Logik, Darstellung und Oberfläche und treibt die Schleife.
import { SIM } from './core/config.js';
import { newGame, nearestSettlement, PLAYER } from './core/state.js';
import { step } from './core/sim.js';
import { commandMove, commandPreach } from './core/actions.js';
import { makeCamera, toWorld, clampCamera } from './render/camera.js';
import { Renderer } from './render/renderer.js';
import { SETTLEMENT_RADIUS } from './render/sprites.js';
import { attachInput } from './ui/input.js';
import { Hud } from './ui/hud.js';
import { settlementPanel, buildMenuPanel, buildPlacePanel, buildingPanel } from './ui/panels.js';
import { build, upgrade } from './core/buildings.js';

const canvas = document.getElementById('game');
const cam = makeCamera();
const renderer = new Renderer(canvas);
// Oberflächenzustand: gewählter Ort/Gebäude, Baumenü, Bauvorschau, Tempo
const ui = { selected: null, selBuilding: null, buildMenu: false, build: null, speed: 1, paused: false };
let state = null;
let hud = null;
let panelHold = false;

function startGame(opts) {
  state = newGame(opts);
  document.body.dataset.epoch = state.epoch;
  renderer.setWorld(state);
  clearSelection();
  const L = state.cults[PLAYER].leader;
  cam.x = L.x; cam.y = L.y; cam.zoom = window.innerWidth < 700 ? 0.75 : 0.9;
  clampCamera(cam);
  hud.hidePanel();
  hud.toast('Tippe auf einen Ort, um dort zu predigen. Wanderer (weiß) bekehrst du im Vorbeigehen.', 'info');
}

function clearSelection() {
  ui.selected = null;
  ui.selBuilding = null;
  ui.buildMenu = false;
  ui.build = null;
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
      commandPreach(state, PLAYER, s.id);
      break;
    }
    case 'preach-here':
      commandPreach(state, PLAYER, +data.sid);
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
      if (build(state, PLAYER, ui.build.type, ui.build.x, ui.build.y)) ui.build = null;
      break;
    case 'upgrade': {
      const b = state.buildings.find((o) => o.id === +data.id);
      if (b) upgrade(state, PLAYER, b);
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
      hud.overlay(`<div class="card"><h2>Pause</h2>
        <p>Seed der Karte: <b>${state.seed}</b></p>
        <div class="row"><button class="btn primary" data-act="resume">Weiter</button></div>
        <div class="row"><button class="btn" data-act="new-game">Neues Spiel</button></div></div>`);
      break;
    case 'resume':
      ui.paused = !!ui.pausedBefore;
      hud.closeOverlay();
      break;
    case 'new-game':
      hud.closeOverlay();
      ui.paused = false;
      startGame({});
      break;
  }
}

// Tippen auf die Karte: Ort wählen bzw. dort predigen, sonst hinlaufen.
function onTap(sx, sy) {
  if (hud.overlayOpen) return;
  const [wx, wy] = toWorld(cam, sx, sy);
  if (ui.build) { ui.build.x = wx; ui.build.y = wy; return; }
  const tol = 18 / cam.zoom;
  const b = state.buildings.find((o) => Math.hypot(o.x - wx, o.y - wy) <= (o.type === 'tempel' ? 38 : 20) + tol);
  if (b) {
    clearSelection();
    ui.selBuilding = b.id;
    return;
  }
  const s = state.settlements.find((o) => Math.hypot(o.x - wx, o.y - wy) <= SETTLEMENT_RADIUS[o.size] + tol);
  if (s) {
    if (ui.selected === s.id) commandPreach(state, PLAYER, s.id);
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
  if (hud.overlayOpen) { if (k === 'escape') onAction('resume', {}); return; }
  if (k === ' ') { e.preventDefault(); ui.paused = !ui.paused; }
  else if (k === 'p') onAction('preach', {});
  else if (k === 'c') onAction('center', {});
  else if (k === '+' || k === '=') cam.zoom = Math.min(1.8, cam.zoom * 1.15);
  else if (k === '-') cam.zoom = Math.max(0.22, cam.zoom / 1.15);
  else if (k === 'escape') onAction('close-panel', {});
}

// Das Infofeld zeigt, was gerade im Fokus ist (Bauvorschau vor Gebäude vor Ort).
function refreshPanel() {
  const selB = state.buildings.find((b) => b.id === ui.selBuilding);
  if (ui.build) hud.showPanel('place', buildPlacePanel(state, ui.build));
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
  const updateKeys = attachInput(canvas, cam, { onTap, onKey });
  startGame({});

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
    for (const e of state.fx) if (e.type === 'toast') hud.toast(e.text, e.kind);
    state.fx.length = 0;

    updateKeys(dt);
    if (cam.follow) {
      const L = state.cults[PLAYER].leader;
      cam.x += (L.x - cam.x) * Math.min(1, dt * 6);
      cam.y += (L.y - cam.y) * Math.min(1, dt * 6);
      clampCamera(cam);
    }
    renderer.draw(state, cam, ui, now / 1000, dt);

    uiT += dt;
    if (uiT > 0.2) {
      uiT = 0;
      hud.update(state, ui);
      if (!panelHold) refreshPanel();
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

init();

// Zugriff für automatische Browsertests (tools/shots.mjs)
window.__game = { get state() { return state; }, cam, ui };
