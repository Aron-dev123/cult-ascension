// DOM-Oberfläche: Kopfzeile, Meldungen, Infofeld, Vollbild-Ebenen.
import { TIERS } from '../core/config.js';
import { unaffiliated } from '../core/state.js';

const $ = (id) => document.getElementById(id);
const SIZE_NAMES = ['Weiler', 'Dorf', 'Stadt'];
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const fmt = (n) => (n >= 10000 ? `${(n / 1000).toFixed(0)}k` : n >= 1000 ? `${(n / 1000).toFixed(1)}k` : `${Math.floor(n)}`);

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
    $('tier-name').textContent = tier.name;
    if (next) {
      const k = (me.followers - tier.at) / (next.at - tier.at);
      $('tier-fill').style.width = `${Math.max(0, Math.min(1, k)) * 100}%`;
      $('tier-next').textContent = `${next.name} ab ${next.at}`;
    } else {
      $('tier-fill').style.width = '100%';
      $('tier-next').textContent = 'Höchste Stufe';
    }
    $('b-speed').textContent = ui.paused ? '❚❚' : `${ui.speed}×`;
    $('b-preach').disabled = me.leader.dead > 0;
  }

  toast(text, kind = 'info') {
    const box = $('toasts');
    const el = document.createElement('div');
    el.className = `toast ${kind}`;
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
    p.innerHTML = `<button class="close" data-act="close-panel" aria-label="Schließen">×</button>${html}`;
    p.classList.remove('hidden');
    this.panelKey = key;
  }

  hidePanel() {
    $('panel').classList.add('hidden');
    this.panelKey = null;
  }

  overlay(html) {
    const o = $('overlay');
    o.innerHTML = html;
    o.classList.remove('hidden');
  }

  closeOverlay() { $('overlay').classList.add('hidden'); }

  get overlayOpen() { return !$('overlay').classList.contains('hidden'); }
}

export function sharesHtml(state, s) {
  const pop = Math.max(1, s.pop);
  const parts = [];
  const legend = [];
  for (const k in s.f) {
    if (s.f[k] < 0.5) continue;
    const c = state.cults[k];
    parts.push(`<div style="width:${(s.f[k] / pop) * 100}%;background:${c.color}"></div>`);
    legend.push(`<span style="--c:${c.color}">${c.isPlayer ? 'Du' : esc(c.leaderName)} ${Math.floor(s.f[k])}</span>`);
  }
  legend.push(`<span style="--c:rgba(255,255,255,0.35)">Ungebunden ${Math.floor(unaffiliated(s))}</span>`);
  return `<div class="shares">${parts.join('')}</div><div class="legend">${legend.join('')}</div>`;
}

export function settlementPanel(state, s) {
  const mine = s.f[0] || 0;
  const faith = s.faith[0];
  const fatigue = s.fatigue[0] || 0;
  const busy = state.cults[0].leader.task?.kind === 'preach' && state.cults[0].leader.task.sid === s.id;
  return `
    <h3>${esc(s.name)}</h3>
    <div class="sub">${SIZE_NAMES[s.size]} · ${Math.floor(s.pop)} Bewohner</div>
    ${sharesHtml(state, s)}
    ${mine >= 0.5 ? `<div class="stat"><span>Glaube deiner Anhänger</span><span>${Math.round(faith)}</span></div>` : ''}
    ${s.plague > 0 ? `<div class="note" style="color:var(--bad)">Seuche! Die Bevölkerung schrumpft.</div>` : ''}
    ${fatigue >= 1 ? `<div class="note">Die Leute sind deiner Predigten müde (Wirkung ÷${(1 + fatigue).toFixed(1)}).</div>` : ''}
    <div class="row">
      <button class="btn primary" data-act="preach-here" data-sid="${s.id}" ${busy ? 'disabled' : ''}>${busy ? 'Predigt läuft …' : 'Hingehen &amp; predigen'}</button>
    </div>`;
}
