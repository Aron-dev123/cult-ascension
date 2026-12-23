// DOM-Oberfläche: Kopfzeile, Meldungen, Infofeld, Vollbild-Ebenen.
import { TIERS } from '../core/config.js';
import { applySkin, drawEmblem } from './skin.js';
import { mountTitle, unmountTitle } from './title.js';

const $ = (id) => document.getElementById(id);
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const fmt = (n) => (n >= 10000 ? `${(n / 1000).toFixed(0)}k` : n >= 1000 ? `${(n / 1000).toFixed(1)}k` : `${Math.floor(n)}`);

// Oberfläche leuchtet immer in der Farbe des Spielerkults
const SKIN_CULT = { id: 0, color: '#ffcf4a', sigil: { rays: 5, shape: 0, rot: 0.2, ring: true } };

export class Hud {
  constructor(onAction) {
    this.onAction = onAction;
    this.last = {};
    this.panelKey = null;
    $('hud').classList.remove('hidden');
    // Alle Knöpfe mit data-act laufen über eine Stelle
    document.body.addEventListener('click', (e) => {
      const b = e.target.closest('[data-act]');
      if (b && !b.disabled) onAction(b.dataset.act, b.dataset);
    });
    for (const [id, act] of [['b-center', 'center'], ['b-preach', 'preach'], ['b-build', 'build'], ['b-powers', 'powers'], ['b-cults', 'cults'], ['b-speed', 'speed'], ['b-menu', 'menu']]) {
      $(id).addEventListener('click', () => onAction(act, {}));
    }
  }

  setChip(id, value) {
    const v = fmt(value);
    if (this.last[id] === v) return;
    const el = $(id);
    el.querySelector('b').textContent = v;
    if (this.last[id] !== undefined && value > (this.last[id + 'n'] ?? 0)) {
      el.classList.remove('pulse'); void el.offsetWidth; el.classList.add('pulse');
    }
    this.last[id] = v;
    this.last[id + 'n'] = value;
  }

  update(state, ui) {
    const me = state.cults[0];
    this.setChip('r-followers', me.followers);
    this.setChip('r-offerings', me.offerings);
    this.setChip('r-influence', me.influence);
    const tier = TIERS[me.tier], next = TIERS[me.tier + 1];
    applySkin(state.epoch, SKIN_CULT);
    $('tier-label').textContent = tier.name;
    const k = next ? Math.max(0, Math.min(1, (me.followers - tier.at) / (next.at - tier.at))) : 1, ek = `${Math.round(k * 24)}|${me.lives}|${me.color}`;
    if (this.last.emblem !== ek) { this.last.emblem = ek; drawEmblem($('emblem'), me, k, me.lives); }
    if (next) {
      $('tier-next').textContent = me.leader.dead > 0 ? `Wiederkehr in ${Math.ceil(me.leader.dead)} s` : `${next.name} ab ${next.at}`;
    } else {
      $('tier-next').textContent = 'Höchste Stufe';
    }
    $('b-speed').firstElementChild.className = `pi pi-${ui.paused ? 'pause' : `tempo${ui.speed}`}`;
    for (const [id, on] of [['b-build', ui.buildMenu || ui.build], ['b-powers', ui.powersMenu || ui.target], ['b-cults', ui.cultsMenu]]) $(id).classList.toggle('on', !!on);
    $('b-preach').disabled = me.leader.dead > 0;
    $('b-powers').classList.toggle('locked', me.tier < 1);
  }

  banner(big, small) {
    const el = $('banner');
    el.innerHTML = `<div class="band"></div><div class="big">${esc(big)}</div><div class="small">${esc(small)}</div>`;
    el.classList.remove('hidden', 'show'); void el.offsetWidth; el.classList.add('show');
  }

  // Tutorial-Hinweis oben; target = Knopf, der pulsiert
  coach(tip) {
    const el = $('coach');
    const key = tip ? tip.key : -1;
    if (this.coachKey === key) return;
    this.coachKey = key;
    document.querySelectorAll('.act.hint').forEach((b) => b.classList.remove('hint'));
    el.hidden = !tip;
    if (!tip) return;
    el.innerHTML = `<div>${tip.text}</div><button data-act="tips-off" aria-label="Tipps ausblenden"><i class="pi pi-zu"></i></button>`;
    if (tip.target) $(tip.target).classList.add('hint');
  }

  toast(text, kind = 'info') {
    const box = $('toasts');
    const el = document.createElement('div');
    el.className = `toast sheet ${kind}`;
    el.textContent = text;
    box.appendChild(el);
    while (box.children.length > 3) box.firstChild.remove();
    setTimeout(() => el.classList.add('out'), 3200);
    setTimeout(() => el.remove(), 3700);
  }

  showPanel(key, html) {
    const p = $('panel');
    if (this.panelKey === key && p.dataset.html === html) return;
    p.dataset.html = html;
    p.innerHTML = `<button class="close" data-act="close-panel" aria-label="Schließen"><i class="pi pi-zu"></i></button><div class="scroll">${html}</div>`;
    p.classList.remove('hidden');
    this.panelKey = key;
  }

  // Paktangebot einer KI (oben, damit es das Infofeld nicht verdrängt)
  showOffer(state) {
    const el = $('offer');
    const o = state.pactOffer;
    if (!o || state.time > o.until || !state.cults[o.from].alive) { el.classList.add('hidden'); el.dataset.from = ''; return; }
    if (el.dataset.from === String(o.from)) return;
    const c = state.cults[o.from];
    el.dataset.from = o.from;
    el.innerHTML = `<div><span class="dot" style="background:${c.color}"></span> <b>${esc(c.leaderName)}</b> bietet dir einen Pakt an (3 Minuten Frieden).</div>
      <div class="row"><button class="btn" data-act="pact-no">Ablehnen</button><button class="btn primary" data-act="pact-yes">Annehmen</button></div>`;
    el.classList.remove('hidden');
  }

  hidePanel() {
    $('panel').classList.add('hidden');
    this.panelKey = null;
  }

  overlay(html) {
    const o = $('overlay');
    o.innerHTML = html;
    o.classList.remove('hidden');
    applySkin(document.body.dataset.epoch, SKIN_CULT);
    const scene = $('title-scene');
    o.classList.toggle('full', !!scene);
    document.body.classList.toggle('titled', !!scene);
    if (scene) mountTitle(scene, document.body.dataset.epoch); else unmountTitle();
  }

  closeOverlay() { $('overlay').classList.add('hidden'); document.body.classList.remove('titled'); unmountTitle(); }

  get overlayOpen() { return !$('overlay').classList.contains('hidden'); }
}

